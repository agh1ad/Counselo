import { createHash, createSign } from "node:crypto";
import { GOOGLE_FEED_HUB, GOOGLE_UPDATES_URL } from "./google-updates-feed.js";
import { logger } from "./logger.js";

const BASE = "https://counselo-legal.com";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_SEARCH_CONSOLE_API = "https://www.googleapis.com/webmasters/v3";
const DEFAULT_SITE_URL = `${BASE}/`;
const DEFAULT_SITEMAP_URL = `${BASE}/sitemap.xml`;
const SITEMAP_PATHS = [
  "/sitemap.xml",
  "/sitemap-core.xml",
  "/sitemap-uae-services.xml",
  "/sitemap-sa-services.xml",
  "/sitemap-syr-services.xml",
  "/sitemap-blog.xml",
  "/sitemap-work.xml",
  "/feed.xml",
] as const;
type GoogleServiceAccount = {
  client_email: string;
  private_key: string;
};

export function googleSitemapUrls(sitemapUrl = DEFAULT_SITEMAP_URL): string[] {
  const origin = new URL(sitemapUrl).origin;
  return [...new Set([sitemapUrl, ...SITEMAP_PATHS.map((path) => `${origin}${path}`)])];
}

function base64Url(value: string | Buffer): string {
  return Buffer.from(value)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function googleSitemapConfig(): {
  key: GoogleServiceAccount;
  siteUrl: string;
  sitemapUrls: string[];
} | undefined {
  const raw = process.env.GOOGLE_INDEXING_SA_KEY?.trim();
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Partial<GoogleServiceAccount>;
    if (
      typeof parsed.client_email !== "string" ||
      typeof parsed.private_key !== "string" ||
      !parsed.private_key.includes("PRIVATE KEY")
    ) {
      throw new Error("Google service-account key is missing client_email or private_key");
    }
    const sitemapUrl = process.env.GOOGLE_SEARCH_CONSOLE_SITEMAP_URL?.trim() || DEFAULT_SITEMAP_URL;
    return {
      key: { client_email: parsed.client_email, private_key: parsed.private_key },
      siteUrl: process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL?.trim() || DEFAULT_SITE_URL,
      sitemapUrls: googleSitemapUrls(sitemapUrl),
    };
  } catch (err) {
    logger.warn({ err }, "[google] Search Console key is invalid; sitemap submission skipped");
    return undefined;
  }
}

type Config = NonNullable<ReturnType<typeof googleSitemapConfig>>;

async function searchConsoleAccess(key: GoogleServiceAccount) {
  const iat = Math.floor(Date.now() / 1000);
  const unsigned = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." + base64Url(JSON.stringify({
    iss: key.client_email, scope: "https://www.googleapis.com/auth/webmasters", aud: GOOGLE_TOKEN_URL, iat, exp: iat + 3600,
  }));
  const assertion = unsigned + "." + base64Url(createSign("RSA-SHA256").update(unsigned).sign(key.private_key));
  const response = await fetch(GOOGLE_TOKEN_URL, { method: "POST", signal: AbortSignal.timeout(15_000),
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }) });
  if (!response.ok) throw new Error("Google OAuth HTTP " + response.status);
  const { access_token } = await response.json() as { access_token?: string };
  if (!access_token) throw new Error("Missing Google access token");
  return { Authorization: "Bearer " + access_token };
}

function sitemapResource(config: Config, url: string) {
  return GOOGLE_SEARCH_CONSOLE_API + "/sites/" + encodeURIComponent(config.siteUrl) + "/sitemaps/" + encodeURIComponent(url);
}

async function putSitemap(resource: string, headers: { Authorization: string }) {
  const response = await fetch(resource, { method: "PUT", headers, signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error("Google sitemap submission returned HTTP " + response.status);
}

async function submitEditorialSitemaps() {
  const config = googleSitemapConfig();
  if (!config) return;
  const headers = await searchConsoleAccess(config.key);
  const results = await Promise.allSettled(config.sitemapUrls.map(url => putSitemap(sitemapResource(config, url), headers)));
  const failed = config.sitemapUrls.filter((_, i) => results[i].status === "rejected");
  if (failed.length) throw new Error("Google rejected sitemap submissions for " + failed.join(", "));
  logger.info({ count: results.length }, "[google] editorial sitemaps submitted to Search Console");
}

// A publish arriving during a request requires another pass. CMS writes never wait for Google.
export function googleSubmissionQueue(send: () => Promise<void>, schedule = (run: () => void, delay: number) => {
  setTimeout(run, delay).unref();
}) {
  let scheduled = false, dirty = false, failures = 0;
  async function drain() {
    dirty = false;
    try {
      await send();
      failures = 0;
    } catch (err) {
      failures++;
      dirty = true;
      logger.warn({ err, failures }, "[google] sitemap notification is pending");
    }
    if (dirty) schedule(() => { void drain(); }, failures ? Math.min(30_000 * 2 ** Math.min(failures - 1, 6), 1_800_000) : 1_000);
    else scheduled = false;
  }
  return () => {
    dirty = true;
    if (scheduled) return;
    scheduled = true;
    schedule(() => { void drain(); }, 1_000);
  };
}

const notifyEditorialSitemaps = googleSubmissionQueue(submitEditorialSitemaps);
let editorialBroadcast = "";
const broadcastEditorialFeed = googleSubmissionQueue(async () => {
  const topic = BASE + "/feed.xml";
  const live = await fetch(topic, { redirect: "error", cache: "no-cache", signal: AbortSignal.timeout(10_000) });
  if (!live.ok || !live.headers.get("content-type")?.includes("application/rss+xml")) throw new Error("Live editorial RSS is unavailable");
  const feed = await live.text();
  if (!feed.includes('rel="hub" href="' + GOOGLE_FEED_HUB + '"') || !feed.includes('rel="self" href="' + topic + '"')) {
    throw new Error("Live editorial feed is awaiting the WebSub release");
  }
  const digest = createHash("sha256").update(feed).digest("hex");
  if (digest === editorialBroadcast) return;
  const receipt = await fetch(GOOGLE_FEED_HUB, { method: "POST", redirect: "error", signal: AbortSignal.timeout(15_000),
    body: new URLSearchParams({ "hub.mode": "publish", "hub.url": topic }) });
  if (!receipt.ok) throw new Error("Google WebSub HTTP " + receipt.status);
  editorialBroadcast = digest;
  logger.info({ status: receipt.status, topic }, "[google] public editorial feed broadcast accepted");
});
export function notifySitemapUpdated(): void {
  notifyEditorialSitemaps();
  if (process.env.NODE_ENV === "production" && (process.env.REPLIT_DEPLOYMENT || process.env.GOOGLE_INDEXING_SA_KEY)) broadcastEditorialFeed();
}

export async function submitGoogleReleaseSitemap() {
  const config = googleSitemapConfig();
  if (!config) throw new Error("Search Console credentials are unavailable");
  const url = config.sitemapUrls[0];
  await putSitemap(sitemapResource(config, url), await searchConsoleAccess(config.key));
  logger.info({ sitemap: url }, "[google] published release sitemap accepted by Search Console");
}

// Google's own receipt survives Autoscale restarts. The verified feed is already public when it is submitted.
export async function submitGoogleFeedIfNew(updated: number): Promise<void> {
  const config = googleSitemapConfig();
  if (!config) throw new Error("Search Console credentials are unavailable");
  const headers = await searchConsoleAccess(config.key);
  const resource = sitemapResource(config, GOOGLE_UPDATES_URL);
  const previous = await fetch(resource, { headers, signal: AbortSignal.timeout(15_000) });
  if (previous.ok) {
    const entry = await previous.json() as { lastSubmitted?: string; errors?: string };
    if (Date.parse(entry.lastSubmitted ?? "") >= updated && Number(entry.errors ?? 0) === 0) return;
  } else if (previous.status !== 404) throw new Error("Google sitemap receipt HTTP " + previous.status);
  await putSitemap(resource, headers);
  logger.info({ sitemap: GOOGLE_UPDATES_URL, updated }, "[google] verified change feed submitted to Search Console");
}

let newestFeed = 0, acknowledgedFeed = 0;
const submitLatestFeed = googleSubmissionQueue(async () => {
  const revision = newestFeed;
  if (revision <= acknowledgedFeed) return;
  await submitGoogleFeedIfNew(revision);
  acknowledgedFeed = revision;
});
export function notifyGoogleFeedServed(updated: number) {
  if (updated <= newestFeed) return;
  newestFeed = updated;
  submitLatestFeed();
}
