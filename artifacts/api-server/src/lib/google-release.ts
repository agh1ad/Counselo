import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { replitCacheBucket } from "./publication-cache.js";
import { googleSubmissionQueue, submitGoogleReleaseSitemap } from "./google-indexing.js";
import { GOOGLE_FEED_HUB, GOOGLE_UPDATES_URL } from "./google-updates-feed.js";

const ORIGIN = "https://counselo-legal.com";
const MANIFEST = ORIGIN + "/search-freshness.json";
const RECEIPT = "counselo/google-search/v1/release";
const hashes = z.record(z.string(), z.string().regex(/^[0-9a-f]{64}$/));
const release = z.object({
  google: z.object({ version: z.literal(1) }),
  indexNow: z.object({ version: z.literal(2), pages: hashes }),
  pages: hashes,
  redirects: z.record(z.string(), z.string()),
  staticDates: z.record(z.string(), z.string()),
});

type Receipt = { generation: string | number; digest: string; lease?: string; expires?: number };
type ReceiptStore = {
  read(): Promise<Receipt>;
  write(previous: Receipt, digest: string, lease?: string): Promise<void>;
};

export function googleReleaseDigest(value: unknown): string {
  const current = release.parse(value);
  if (!current.indexNow.pages["/"] || !current.indexNow.pages["/ar"]) throw new Error("Missing bilingual public release");
  const sorted = (map: Record<string, string>) => Object.keys(map).sort().map(key => [key, map[key]]);
  const pdfs = sorted(current.pages).filter(([path]) => path.startsWith("/documents/"));
  return createHash("sha256").update(JSON.stringify([
    sorted(current.indexNow.pages), pdfs, sorted(current.redirects), sorted(current.staticDates),
  ])).digest("hex");
}

function releaseStore(bucketId: string): ReceiptStore {
  const file = replitCacheBucket(bucketId).file(RECEIPT);
  return {
    async read() {
      try {
        const [meta] = await file.getMetadata();
        if (!meta.generation) throw new Error("Missing Google notification receipt generation");
        return {
          generation: meta.generation,
          digest: String(meta.metadata?.digest ?? ""),
          lease: String(meta.metadata?.lease ?? ""),
          expires: Number(meta.metadata?.expires ?? 0),
        };
      } catch (err) {
        if ((err as { code?: number }).code === 404) return { generation: 0, digest: "" };
        throw new Error("Reading Google release receipt failed (storage status " + ((err as { code?: number }).code ?? "unavailable") + ")");
      }
    },
    async write(previous, digest, lease) {
      // A slow Autoscale instance must never replace a newer acknowledgement.
      try {
        await file.save(digest, {
          resumable: false,
          preconditionOpts: { ifGenerationMatch: previous.generation },
          metadata: {
            contentType: "text/plain",
            metadata: { digest, lease: lease ?? "", expires: lease ? String(Date.now() + 90_000) : "0" },
          },
        });
      } catch (err) {
        throw new Error("Writing Google release receipt failed (storage status " + ((err as { code?: number }).code ?? "unavailable") + ")");
      }
    },
  };
}

export function googleReleaseCheck(store: ReceiptStore, notify = submitGoogleReleaseSitemap, request = fetch) {
  let acknowledgedTag = "";
  return async () => {
    const revision = await request(MANIFEST, {
      headers: acknowledgedTag ? { "If-None-Match": acknowledgedTag } : {},
      redirect: "error", signal: AbortSignal.timeout(15_000),
    });
    if (acknowledgedTag && revision.status === 304) return;
    if (!revision.ok) throw new Error("Public release manifest HTTP " + revision.status);
    const digest = googleReleaseDigest(await revision.json());
    const before = await store.read();
    if (before.digest !== digest) {
      if (before.lease && (before.expires ?? 0) > Date.now()) throw new Error("Google release notification is already in progress");
      const lease = randomUUID();
      await store.write(before, before.digest, lease);
      const claim = await store.read();
      if (claim.lease !== lease) throw new Error("Google release notification lease changed");
      try {
        await notify();
      } catch (error) {
        await store.write(claim, before.digest);
        throw error;
      }
      await store.write(claim, digest);
    }

    // Reading the canonical feed also starts its independent Search Console registration.
    const feed = await request(GOOGLE_UPDATES_URL, { redirect: "error", signal: AbortSignal.timeout(15_000) });
    if (!feed.ok || !feed.headers.get("content-type")?.includes("application/rss+xml")) {
      throw new Error("Public Google updates feed HTTP " + feed.status);
    }
    const xml = await feed.text();
    if (!xml.includes('rel="self" href="' + GOOGLE_UPDATES_URL + '"') || !xml.includes('rel="hub" href="' + GOOGLE_FEED_HUB + '"')) {
      throw new Error("Missing public Google feed discovery links");
    }
    acknowledgedTag = revision.headers.get("etag") ?? "";
  };
}

let nextCheck = 0;
let checkPublishedRelease: ReturnType<typeof googleReleaseCheck> | undefined;
const queueReleaseCheck = googleSubmissionQueue(async () => {
  const bucket = process.env.PUBLIC_RESPONSE_CACHE_BUCKET_ID?.trim();
  if (!bucket) return;
  checkPublishedRelease ??= googleReleaseCheck(releaseStore(bucket));
  await checkPublishedRelease();
});

/** A cold start can precede cutover. The first canonical request also schedules a check. */
export function observeGoogleRelease(onStartup = false) {
  if (process.env.NODE_ENV !== "production" || !process.env.GOOGLE_INDEXING_SA_KEY) return;
  if (!onStartup) {
    const now = Date.now();
    if (now < nextCheck) return;
    nextCheck = now + 5 * 60_000;
  }
  queueReleaseCheck();
}
