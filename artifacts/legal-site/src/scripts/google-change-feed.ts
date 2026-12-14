import { setTimeout as delay } from "node:timers/promises";
import { readSearchUrl } from "./search-read.ts";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const ORIGIN = "https://counselo-legal.com";
const TOPIC = ORIGIN + "/search-updates.xml";
const HUB = "https://pubsubhubbub.appspot.com/";
const RETENTION = 90 * 24 * 60 * 60 * 1000;

type Entry = { revision: string; title: string; observed: string; modified?: string };
export type GoogleFeed = { version: 1; updated: string | null; entries: Record<string, Entry>; recheck?: string[] };
export const newGoogleFeed = (): GoogleFeed => ({ version: 1, updated: null, entries: {} });

export function recordGoogleChange(feed: GoogleFeed, path: string, current: {
  digest: string; title?: string; lastmod: string;
} | undefined, changed: boolean, previousLastmod: string | undefined, now: string) {
  const url = new URL(path, ORIGIN);
  if (url.origin !== ORIGIN || url.pathname !== path || url.search || url.hash) throw new Error("Invalid Google feed path");
  const prior = feed.entries[path];
  if (!current) {
    if (!prior) return;
    delete feed.entries[path];
  } else {
    const revision = current.digest + ":" + current.lastmod;
    if (prior ? prior.revision === revision : !changed) return;
    // A discovery timestamp is trustworthy for the feed, never for an article's modification date.
    const date = Date.parse(current.lastmod);
    const advanced = !previousLastmod || date > Date.parse(previousLastmod);
    const modified = advanced && date <= Date.parse(now) ? current.lastmod : undefined;
    feed.entries[path] = { revision, title: current.title || path, observed: now, modified };
  }
  feed.updated = now;
}

export function pruneGoogleFeed(feed: GoogleFeed, now: string) {
  // Keep the last verified batch discoverable when the site is quiet.
  if (feed.updated !== now) return;
  const cutoff = Date.parse(now) - RETENTION;
  for (const [path, entry] of Object.entries(feed.entries)) if (Date.parse(entry.observed) < cutoff) delete feed.entries[path];
}

function xml(value: string) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

export function googleFeedXml(feed: GoogleFeed): string {
  const entries = Object.entries(feed.entries).sort(([p, a], [q, b]) => b.observed.localeCompare(a.observed) || p.localeCompare(q, "en"));
  if (entries.length > 50_000) throw new Error("Google feed exceeds the sitemap URL limit");
  const items = entries.map(([path, e]) => {
    const url = xml(ORIGIN + path);
    const date = e.modified ? "<pubDate>" + new Date(e.modified).toUTCString() + "</pubDate>" : "";
    return '    <item><title>' + xml(e.title) + '</title><link>' + url + '</link><guid isPermaLink="true">' +
      url + '</guid>' + date + '<co:revision>' + xml(e.revision) + '</co:revision></item>';
  });
  return ['<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:co="' + ORIGIN + '/ns/search">',
    '  <channel><title>CounselO Legal updates | تحديثات كاونسلو</title><link>' + ORIGIN + '/</link>',
    '    <description>Updated Arabic and English pages on CounselO Legal.</description>',
    '    <atom:link rel="self" href="' + TOPIC + '" type="application/rss+xml"/>',
    '    <atom:link rel="hub" href="' + HUB + '"/>',
    ...(feed.updated ? ['    <lastBuildDate>' + new Date(feed.updated).toUTCString() + '</lastBuildDate>'] : []),
    ...items, '  </channel>', '</rss>', ''].join("\n");
}

export function loadGoogleFeed(dir: string): GoogleFeed {
  const file = join(dir, "google-updates.json");
  if (!existsSync(file)) return newGoogleFeed();
  const feed: GoogleFeed = JSON.parse(readFileSync(file, "utf8"));
  if (feed.version !== 1 || !feed.entries || (feed.updated !== null && !Number.isFinite(Date.parse(feed.updated)))) {
    throw new Error("Invalid Google change feed checkpoint");
  }
  return feed;
}

export function saveGoogleFeed(dir: string, feed: GoogleFeed) {
  const entries = Object.fromEntries(Object.entries(feed.entries).sort(([p], [q]) => p.localeCompare(q, "en")));
  for (const [name, body] of [["google-updates.json", JSON.stringify({ ...feed, entries }) + "\n"], ["google-updates.xml", googleFeedXml(feed)]]) {
    const file = join(dir, name);
    writeFileSync(file + ".tmp", body);
    renameSync(file + ".tmp", file);
  }
}

function buildTime(xml: string) {
  return Date.parse(xml.match(/<lastBuildDate>([^<]+)<\/lastBuildDate>/)?.[1] ?? "");
}

export async function notifyGoogleHub(expected: string, acknowledged: string, request = fetch, pause: (ms: number) => Promise<void> = delay) {
  const digest = createHash("sha256").update(expected).digest("hex");
  if (digest === acknowledged || !expected.includes("<lastBuildDate>")) return;
  const read = (url: string) => readSearchUrl(url, { redirect: "error", cache: "no-cache" }, 20_000, request, pause);
  // The state push precedes propagation through the source cache and the site's 30s RSS cache.
  // Poll only an older copy of our own feed. Never publish an unverified or superseded revision.
  const waits = [35_000, 75_000, 200_000];
  for (let attempt = 0; ; attempt++) {
    const live = await read(TOPIC);
    const rss = live.headers.get("content-type")?.includes("application/rss+xml");
    if (live.status === 404 || (live.ok && !rss)) {
      const robots = await read(ORIGIN + "/robots.txt");
      if (robots.ok && !(await robots.text()).split(/\r?\n/).some(line => line.trim() === "Sitemap: " + TOPIC)) {
        console.log("Google updates feed awaits publication on the canonical domain");
        return;
      }
    }
    const xml = live.ok && rss ? await live.text() : "";
    if (xml === expected) break;
    if (attempt >= waits.length || !xml.includes('rel="self" href="' + TOPIC + '"') ||
        !(buildTime(xml) < buildTime(expected))) {
      throw new Error("Published Google feed does not match the verified checkpoint (HTTP " + live.status + ")");
    }
    await pause(waits[attempt]);
  }
  const receipt = await request(HUB, { method: "POST", redirect: "error", signal: AbortSignal.timeout(20_000),
    body: new URLSearchParams({ "hub.mode": "publish", "hub.url": TOPIC }) });
  if (!receipt.ok) throw new Error("Google WebSub hub returned HTTP " + receipt.status);
  console.log("Google WebSub HTTP %d for %s", receipt.status, TOPIC);
  return digest;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2];
  if (!dir) throw new Error("Pass the production checkpoint directory");
  const receipt = join(dir, "google-websub-receipt.txt");
  const digest = await notifyGoogleHub(readFileSync(join(dir, "google-updates.xml"), "utf8"),
    existsSync(receipt) ? readFileSync(receipt, "utf8").trim() : "");
  if (digest) writeFileSync(receipt, digest + "\n");
}
