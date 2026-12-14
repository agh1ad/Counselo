import assert from "node:assert/strict";
import test from "node:test";
import { googleFeedXml, newGoogleFeed, notifyGoogleHub } from "../scripts/google-change-feed.ts";
import { readSearchUrl } from "../scripts/search-read.ts";

const origin = "https://counselo-legal.com";
const topic = origin + "/search-updates.xml";
const rss = (xml: string) => new Response(xml, { headers: { "Content-Type": "application/rss+xml" } });
const xmlAt = (day: string) => googleFeedXml({ ...newGoogleFeed(), updated: day + "T12:00:00Z" });

test("production reads recover from a temporary outage without following redirects or replaying writes", async () => {
  const waits: number[] = [];
  const signals = new Set<AbortSignal>();
  const response = await readSearchUrl(origin, { redirect: "manual" }, 1000, async (url, options) => {
    assert.equal(url, origin);
    assert.equal(options?.method, "GET");
    assert.equal(options.redirect, "manual");
    assert.ok(options.signal);
    signals.add(options.signal);
    if (signals.size === 1) return new Response(null, { status: 503, headers: { "Retry-After": "6" } });
    if (signals.size === 2) throw new TypeError("fetch failed");
    return new Response(null, { status: 301, headers: { Location: "/ar" } });
  }, async ms => { waits.push(ms); });
  assert.equal(response.status, 301);
  assert.deepEqual(waits, [6000, 4000]);
});

test("persistent errors stay visible, missing pages and long backoffs are not retried", async () => {
  for (const [status, calls] of [[503, 3], [404, 1], [410, 1], [429, 1]]) {
    let count = 0;
    const response = await readSearchUrl(origin, {}, 1000, async () => {
      count++;
      return new Response(null, { status, headers: status === 429 ? { "Retry-After": "120" } : {} });
    }, async () => {});
    assert.equal(response.status, status);
    assert.equal(count, calls);
  }
});

test("wait for a stale public RSS cache before a single WebSub notification", async () => {
  const expected = xmlAt("2026-12-14");
  const waits: number[] = [];
  let reads = 0, posts = 0;
  const digest = await notifyGoogleHub(expected, "", async (url, options) => {
    if (url === topic) return rss(++reads === 1 ? xmlAt("2026-12-13") : expected);
    assert.equal(options?.method, "POST");
    assert.equal(reads, 2);
    posts++;
    return new Response(null, { status: 204 });
  }, async ms => { waits.push(ms); });
  assert.equal(posts, 1);
  assert.deepEqual(waits, [35000]);
  assert.match(digest!, /^[a-f0-9]{64}$/);
});

test("stale, superseded and conflicting RSS never generate a WebSub receipt", async () => {
  const expected = xmlAt("2026-12-14");
  for (const [body, polls] of [[xmlAt("2026-12-13"), 4], [xmlAt("2026-12-15"), 1], [expected + " ", 1]] as const) {
    let count = 0;
    await assert.rejects(notifyGoogleHub(expected, "", async url => {
      assert.equal(url, topic);
      count++;
      return rss(body);
    }, async () => {}), /does not match/);
    assert.equal(count, polls);
  }
});
