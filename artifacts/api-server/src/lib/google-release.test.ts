import assert from "node:assert/strict";
import test from "node:test";
import { googleReleaseCheck, googleReleaseDigest } from "./google-release.js";

const digest = (c: string) => c.repeat(64);
const initial = () => ({
  google: { version: 1 }, indexNow: { version: 2, build: "first", pages: { "/ar": digest("a"), "/": digest("b") } },
  pages: { "/": digest("1"), "/documents/public.pdf": digest("c") },
  redirects: { "/old": "/ar" }, staticDates: { "/ar": "2026-12-01" },
});
type Receipt = { generation: number | string; digest: string; lease?: string; expires?: number };
function memoryStore() {
  let entry: Receipt = { generation: 0, digest: "" };
  return {
    read: async () => ({ ...entry }),
    async write(prev: Receipt, hash: string, lease?: string) {
      assert.equal(prev.generation, entry.generation, "superseded receipt");
      entry = { generation: Number(entry.generation) + 1, digest: hash, lease, expires: lease ? Date.now() + 90_000 : 0 };
    },
  };
}

function fixture() {
  const site = { manifest: initial(), tag: "one", feedStatus: 200, reads: 0 };
  const ask: typeof fetch = async (url, options) => {
    if (String(url).endsWith("search-freshness.json")) {
      if (new Headers(options?.headers).get("if-none-match") === site.tag) return new Response(null, { status: 304 });
      return Response.json(site.manifest, { headers: { etag: site.tag } });
    }
    assert.equal(String(url), "https://counselo-legal.com/search-updates.xml");
    site.reads++;
    return new Response('<rss><channel><atom:link rel="self" href="https://counselo-legal.com/search-updates.xml"/><atom:link rel="hub" href="https://pubsubhubbub.appspot.com/"/></channel></rss>',
      { status: site.feedStatus, headers: { "content-type": "application/rss+xml" } });
  };
  return { site, ask };
}

test("only published page, PDF, date and redirect changes alter the Google release fingerprint", () => {
  const source = initial();
  const expected = googleReleaseDigest(source);
  assert.equal(googleReleaseDigest({ ...source, indexNow: { ...source.indexNow, build: "later", pages: { "/": digest("b"), "/ar": digest("a") } } }), expected);
  assert.notEqual(googleReleaseDigest({ ...source, indexNow: { ...source.indexNow, pages: { ...source.indexNow.pages, "/ar": digest("f") } } }), expected);
  assert.notEqual(googleReleaseDigest({ ...source, pages: { ...source.pages, "/documents/public.pdf": digest("d") } }), expected);
  assert.notEqual(googleReleaseDigest({ ...source, staticDates: { "/ar": "2026-12-02" } }), expected);
  assert.notEqual(googleReleaseDigest({ ...source, redirects: {"/old":"/"} }), expected);
  assert.throws(() => googleReleaseDigest({ ...source, google: undefined }));
});

test("a rolling deployment waits for the live manifest and handles unhealthy feeds, retries, restarts and rollbacks", async () => {
  const { site, ask } = fixture();
  const store = memoryStore();
  let puts = 0, fail = true;
  const send = async () => { if (fail) throw Error("Google HTTP 429"); puts++; };
  const check = googleReleaseCheck(store, send, ask);
  site.manifest.google.version = 0;
  await assert.rejects(check());
  assert.equal(puts, 0);
  site.manifest.google.version = 1;
  await assert.rejects(check(), /429/);
  assert.equal((await store.read()).digest, "");
  fail = false;
  site.feedStatus = 503;
  await assert.rejects(check(), /503/);
  assert.equal(puts, 1);
  site.feedStatus = 200;
  await check();
  assert.equal(puts, 1);
  const reads = site.reads;
  await check();
  assert.equal(site.reads, reads, "304 skips further work");
  await googleReleaseCheck(store, send, ask)();
  assert.equal(puts, 1, "the accepted receipt survives a cold start");
  site.tag = "two";
  site.manifest.indexNow.pages["/ar"] = digest("e");
  await check();
  site.tag = "three";
  site.manifest = initial();
  await check();
  assert.equal(puts, 3);
});

test("two Replit processes suppress a simultaneous Google release submission", async () => {
  const { ask } = fixture(), store = memoryStore();
  let complete!: () => void;
  let began!: () => void;
  const started = new Promise<void>(resolve => { began = resolve; });
  let puts = 0;
  const send = async () => { puts++; began(); await new Promise<void>(resolve => { complete = resolve; }); };
  const first = googleReleaseCheck(store, send, ask)();
  await started;
  await assert.rejects(googleReleaseCheck(store, send, ask)(), /in progress/);
  complete(); await first;
  await googleReleaseCheck(store, send, ask)();
  assert.equal(puts, 1);
});
