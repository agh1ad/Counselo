/** Reconcile the deployed site with the last acknowledged production observation. */
import { readSearchUrl } from "./search-read.ts";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { dirname } from "node:path";
import { loadGoogleFeed, pruneGoogleFeed, recordGoogleChange, saveGoogleFeed, type GoogleFeed } from "./google-change-feed.ts";
import { pathToFileURL } from "node:url";
import { semanticPageFingerprint } from "./search-fingerprint.ts";
import { indexNowPage, stableJson } from "./indexnow-page.ts";

const ORIGIN = "https://counselo-legal.com";
const KEY = "611ed21ca6ffe639fa0e476e8ea1aedb9df6601ed775825f6aa2d75da664ab5a";
const CHILDREN = ["core", "sa-services", "syr-services", "uae-services", "blog", "work"];
const PAGE_HASH = /^[a-f0-9]{64}$/;
type Release = {
  version: number; pages: Record<string, string>; redirects: Record<string, string>; discovery: string[];
  indexNow?: { version: number; build: string; pages: Record<string, string> };
};
type Signal = {
  checksum: string; lastmod: string; destination?: string; expectedStaticHash?: string; pageHash?: string;
  html?: boolean; enhancedRelease?: boolean; expectedIndexNowHash?: string;
};
type Observation = { digest: string; indexNowDigest?: string; title?: string };
type Receipt = Observation & { checksum: string; lastmod: string; pageHash?: string };
export type State = Record<string, Receipt>;
const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");

function sameSitePath(url: string): string {
  const parsed = new URL(url, ORIGIN);
  if (parsed.origin !== ORIGIN || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error("Invalid production URL: " + url);
  }
  return parsed.pathname;
}

async function get(path: string): Promise<Response> {
  return readSearchUrl(ORIGIN + sameSitePath(path), { redirect: "manual",
    headers: { "Cache-Control": "no-cache", "User-Agent": "CounselO-SearchFreshness/1.0" } }, 30_000);
}

class PublicHttpError extends Error {
  readonly path: string;
  readonly status: number;
  constructor(path: string, status: number) {
    super(path + " returned HTTP " + status);
    this.path = path;
    this.status = status;
  }
}

async function documentText(path: string): Promise<string> {
  const response = await get(path);
  if (response.status !== 200) throw new PublicHttpError(path, response.status);
  return response.text();
}

export function sitemapEntries(xml: string): Map<string, string> {
  if (!/<urlset\b[^>]*>[\s\S]*<\/urlset>/.test(xml)) throw new Error("Invalid child sitemap");
  const entries = new Map<string, string>();
  for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (!loc?.startsWith(ORIGIN + "/")) throw new Error("Invalid sitemap location");
    const path = sameSitePath(loc);
    if (entries.has(path)) throw new Error("Duplicate sitemap entry: " + path);
    entries.set(path, block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? "");
  }
  return entries;
}

export async function productionSignals(read = documentText): Promise<Record<string, Signal>> {
  const index = await read("/sitemap.xml");
  const children = [...index.matchAll(/<sitemap>\s*<loc>([^<]+)<\/loc>/g)].map(([, url]) => sameSitePath(url));
  for (const name of CHILDREN) if (!children.includes("/sitemap-" + name + ".xml")) throw new Error("Missing child sitemap: " + name);
  const release: Release = JSON.parse(await read("/search-freshness.json"));
  if (release.version !== 1 || !PAGE_HASH.test(release.pages["/"]) || !PAGE_HASH.test(release.pages["/ar"]) ||
      !Array.isArray(release.discovery) || !release.redirects) throw new Error("Incomplete public release manifest");
  const enhanced = release.indexNow;
  if (enhanced !== undefined && (enhanced?.version !== 2 || !enhanced.build || !enhanced.pages ||
      Object.keys(release.pages).some(path => !path.startsWith("/documents/") && !PAGE_HASH.test(enhanced.pages[path] ?? "")))) {
    throw new Error("Incomplete IndexNow fingerprints in the public release manifest");
  }
  const maps = await Promise.all(children.map(async path => ({ path, entries: sitemapEntries(await read(path)) })));
  const publicationDates = maps.filter(m => /^\/sitemap-(?:blog|work)\.xml$/.test(m.path))
    .flatMap(m => [...m.entries]).sort(([a], [b]) => a.localeCompare(b));
  // A related record or a same-timestamp CMS edit can change another page's HTML.
  const publicRecords = enhanced ? await Promise.all(["/api/blog/posts", "/api/work"].map(async path => {
    const records: unknown = JSON.parse(await read(path));
    if (!Array.isArray(records) || records.some(record => !record || typeof record.slug !== "string")) {
      throw new Error("Invalid public inventory: " + path);
    }
    return hash(stableJson(records));
  })) : [];
  const publications = hash(JSON.stringify(enhanced ? [enhanced.build, publicationDates, publicRecords] : publicationDates));
  const result: Record<string, Signal> = {};
  const discovery = new Set(release.discovery);
  const work = maps.find(map => map.path === "/sitemap-work.xml")!.entries;
  for (const map of maps) for (const [path, lastmod] of map.entries) {
    if (result[path]) throw new Error("URL appears in multiple sitemaps: " + path);
    const pageHash = release.pages[path];
    const cms = /^\/(?:blog(?:\/|$)|(?:ar\/)?our-work(?:\/|$)|documents\/)/.test(path);
    const html = !path.startsWith("/documents/");
    const dynamic = discovery.has(path) || (cms && html);
    if (!cms && !PAGE_HASH.test(pageHash ?? "")) throw new Error("Missing release fingerprint: " + path);
    const signals = [pageHash ?? "", lastmod, (enhanced ? dynamic : discovery.has(path)) ? publications : ""];
    if (enhanced && html) signals.push(enhanced.pages[path] ?? "");
    // The public PDF URL uses the work slug regardless of its uploaded filename.
    // An edit prompts a byte check without claiming an unverified PDF modification date.
    const pdfSlug = /^\/documents\/([a-z0-9-]+)\.pdf$/.exec(path)?.[1];
    if (pdfSlug) signals.push(work.get("/our-work/" + pdfSlug) ?? "", work.get("/ar/our-work/" + pdfSlug) ?? "");
    result[path] = {
      checksum: hash(JSON.stringify(signals)),
      lastmod, html, enhancedRelease: !!enhanced, pageHash: cms ? undefined : pageHash,
      expectedStaticHash: html && !dynamic ? pageHash : undefined,
      expectedIndexNowHash: html && !dynamic ? enhanced?.pages[path] : undefined,
    };
  }
  if (!result["/"] || !result["/ar"]) throw new Error("Both homepages must be in the public sitemap");
  for (const [source, destination] of Object.entries(release.redirects)) {
    const path = sameSitePath(source);
    sameSitePath(destination.split("#")[0]);
    if (result[path]) throw new Error("Redirect source is in the sitemap: " + path);
    result[path] = { checksum: "redirect:" + destination, lastmod: "", destination };
  }
  return result;
}

/** Verify each candidate against an ordinary public GET, including crawl directives and its canonical. */
export async function observedDigest(path: string, response: Response, signal?: Signal): Promise<Observation> {
  if ([301, 308].includes(response.status)) {
    if (signal && !signal.destination) throw new Error("Sitemap URL redirected: " + path);
    const location = response.headers.get("location");
    if (!location) throw new Error("Missing redirect destination: " + path);
    const target = new URL(location, ORIGIN + path);
    const destination = sameSitePath(target.origin + target.pathname) + target.hash;
    if (target.search || (signal?.destination && destination !== signal.destination)) throw new Error("Wrong redirect destination: " + path);
    return { digest: "redirect:" + destination };
  }
  if (!signal && [404, 410].includes(response.status)) return { digest: "removed" };
  if (response.status !== 200 || !signal || signal.destination) throw new Error("Unexpected HTTP " + response.status + " on " + path);
  if (/\b(?:none|noindex)\b/i.test(response.headers.get("x-robots-tag") ?? "")) throw new Error("Noindex on " + path);
  if (path.startsWith("/documents/")) {
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!response.headers.get("content-type")?.startsWith("application/pdf") || bytes.subarray(0, 5).toString() !== "%PDF-" ||
        !response.headers.get("link")?.includes("<" + ORIGIN + path + ">")) throw new Error("Invalid public PDF: " + path);
    return { digest: hash(bytes) };
  }
  const html = await response.text();
  const page = indexNowPage(html);
  if (/^\/blog\/(?:en|ar)\/[^/]+$/.test(path) && !page.hasArticleBody) {
    throw new Error("Missing rendered article body: " + path);
  }
  const canonical = page.canonicals[0];
  if (page.canonicals.length !== 1 || !canonical?.startsWith(ORIGIN) || sameSitePath(canonical) !== path || page.robotsBlocked) {
    throw new Error("Incorrect canonical or robots directive: " + path);
  }
  const digest = semanticPageFingerprint(html);
  if ((signal.expectedStaticHash && digest !== signal.expectedStaticHash) ||
      (signal.expectedIndexNowHash && page.digest !== signal.expectedIndexNowHash)) throw new Error("HTML differs from the deployed manifest: " + path);
  return { digest, indexNowDigest: page.digest, title: page.title };
}

export async function reconcile(
  state: State, signals: Record<string, Signal>, force: boolean,
  inspect: (path: string, signal?: Signal) => Promise<Observation>,
  submit: (paths: string[]) => Promise<void>,
  googleFeed?: GoogleFeed, now = new Date().toISOString(),
) {
  const recheck = new Set(googleFeed?.recheck);
  const candidates = [...new Set([...Object.keys(signals), ...Object.keys(state), ...recheck])]
    .filter(path => force || recheck.has(path) || !signals[path] || signals[path].checksum !== state[path]?.checksum ||
      (signals[path].html && !state[path]?.indexNowDigest));
  const failures: string[] = [], staleDates: string[] = [];
  const pending: { path: string; receipt?: Receipt }[] = [];
  let next = 0;
  const started = now.slice(0, 10);
  await Promise.all(Array.from({ length: Math.min(candidates.length, 6) }, async () => {
    while (next < candidates.length) {
      const path = candidates[next++];
      try {
        const signal = signals[path];
        const observation = await inspect(path, signal);
        const before = state[path];
        const receipt = signal ? { checksum: signal.checksum, digest: observation.digest, indexNowDigest: observation.indexNowDigest, lastmod: signal.lastmod, pageHash: signal.pageHash } : undefined;
        // Seed richer observations on the old live release. If the new release arrives
        // first, an unobserved HTML change cannot safely be acknowledged without a submission.
        const unchanged = observation.indexNowDigest && before?.indexNowDigest
          ? before.indexNowDigest === observation.indexNowDigest
          : before?.digest === observation.digest && !(observation.indexNowDigest && signal?.enhancedRelease);
        const changed = !unchanged || (!!observation.indexNowDigest && before?.lastmod !== signal?.lastmod);
        if (googleFeed) {
          const canonical = signal && !signal.destination ? {
            digest: observation.indexNowDigest ?? observation.digest, title: observation.title, lastmod: signal.lastmod,
          } : undefined;
          recordGoogleChange(googleFeed, path, canonical, changed || recheck.has(path), before?.lastmod, now);
          if (changed) recheck.add(path);
          else recheck.delete(path);
        }
        if (!changed) {
          if (receipt) state[path] = receipt;
          else delete state[path];
        }
        else {
          if (before && receipt && before.digest !== observation.digest && receipt.lastmod && receipt.lastmod === before.lastmod &&
              receipt.lastmod !== started && (signal.expectedStaticHash || (before.pageHash && before.pageHash !== receipt.pageHash))) staleDates.push(path);
          pending.push({ path, receipt });
        }
      } catch (error) { failures.push(String(error)); }
    }
  }));
  const checkpointGoogleRetries = () => {
    if (!googleFeed) return;
    if (recheck.size) googleFeed.recheck = [...recheck].sort();
    else delete googleFeed.recheck;
  };
  checkpointGoogleRetries();
  if (googleFeed) pruneGoogleFeed(googleFeed, now);
  // One request may contain up to 10,000 URLs. Advance the durable cursor only after an accepted batch.
  for (let i = 0; i < pending.length; i += 10_000) {
    const batch = pending.slice(i, i + 10_000);
    await submit(batch.map(item => item.path));
    for (const { path, receipt } of batch) {
      recheck.delete(path);
      if (receipt) state[path] = receipt;
      else delete state[path];
    }
    checkpointGoogleRetries();
  }
  return { checked: candidates.length, changed: pending.length, failures, staleDates };
}

async function submit(paths: string[]) {
  if ((await documentText("/" + KEY + ".txt")).trim() !== KEY) throw new Error("Production IndexNow key does not match");
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(30_000),
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(ORIGIN).host, key: KEY, keyLocation: ORIGIN + "/" + KEY + ".txt",
      urlList: paths.map(path => ORIGIN + sameSitePath(path)) }),
  });
  if (res.status !== 200 && res.status !== 202) throw new Error("IndexNow returned HTTP " + res.status);
  console.log("IndexNow HTTP %d for %d changed URLs", res.status, paths.length);
  for (const path of paths.sort()) console.log("  " + path);
}

export async function publishedRelease(
  releaseSeen: boolean, readSignals = productionSignals,
): Promise<Record<string, Signal> | undefined> {
  try {
    return await readSignals();
  } catch (error) {
    if (!releaseSeen && error instanceof PublicHttpError && error.status === 404 && error.path === "/search-freshness.json") {
      console.log("Waiting for the owner to publish the first freshness manifest. The production baseline is retained.");
      return undefined;
    }
    throw error;
  }
}

async function run() {
  const file = process.argv[2];
  if (!file) throw new Error("Pass the path to the last acknowledged production state");
  const checkpoint: { releaseSeen: boolean; pages: State } = JSON.parse(readFileSync(file, "utf8"));
  const state = checkpoint.pages;
  const googleFeed = loadGoogleFeed(dirname(file));
  if (typeof checkpoint.releaseSeen !== "boolean" || !state?.["/"] || !state["/ar"]) throw new Error("Incomplete production checkpoint");
  const signals = await publishedRelease(checkpoint.releaseSeen);
  if (!signals) return;
  const send = process.argv.includes("--submit");
  try {
    const report = await reconcile(state, signals, process.argv.includes("--all"),
      async (path, signal) => observedDigest(path, await get(path), signal),
      send ? submit : async paths => console.log("Dry run: would submit %d changed URLs", paths.length), googleFeed);
    console.log(JSON.stringify(report, null, 2));
    if (report.failures.length || report.staleDates.length) process.exitCode = 1;
  } finally {
    if (send) {
      writeFileSync(file + ".tmp", JSON.stringify({ releaseSeen: true,
        pages: Object.fromEntries(Object.entries(state).sort(([a], [b]) => a.localeCompare(b))),
      }) + "\n");
      renameSync(file + ".tmp", file);
      saveGoogleFeed(dirname(file), googleFeed);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
