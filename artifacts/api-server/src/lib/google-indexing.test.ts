import assert from "node:assert/strict";
import test from "node:test";
import { googleSitemapUrls } from "./google-indexing.js";

test("supports the Google Search Console sitemap submission path", async () => {
  const source = await import("node:fs/promises").then((fs) =>
    fs.readFile(new URL("./google-indexing.ts", import.meta.url), "utf8"),
  );
  assert.match(source, /www\.googleapis\.com\/webmasters\/v3/);
  assert.match(source, /sitemaps/);
  assert.match(source, /GOOGLE_INDEXING_SA_KEY/);
  assert.match(source, /GOOGLE_SEARCH_CONSOLE_SITE_URL/);
});

test("submits the sitemap index and every child sitemap", () => {
  assert.deepEqual(googleSitemapUrls(), [
    "https://counselo-legal.com/sitemap.xml",
    "https://counselo-legal.com/sitemap-core.xml",
    "https://counselo-legal.com/sitemap-uae-services.xml",
    "https://counselo-legal.com/sitemap-sa-services.xml",
    "https://counselo-legal.com/sitemap-syr-services.xml",
    "https://counselo-legal.com/sitemap-blog.xml",
    "https://counselo-legal.com/sitemap-work.xml",
    "https://counselo-legal.com/feed.xml",
  ]);
});

test("serves only the verified RSS and retries a source outage without serving stale XML", async () => {
  const { publishedGoogleFeed, GOOGLE_UPDATES_URL, GOOGLE_FEED_HUB } = await import("./google-updates-feed.js");
  const xml = '<?xml version="1.0"?><rss version="2.0"><channel><atom:link rel="self" href="' + GOOGLE_UPDATES_URL + '"/><atom:link rel="hub" href="' + GOOGLE_FEED_HUB + '"/><lastBuildDate>Thu, 03 Dec 2026 12:00:00 GMT</lastBuildDate></channel></rss>';
  let calls = 0, clock = 0, status = 503, body = xml;
  const read = publishedGoogleFeed(async () => { calls++; return new Response(body, { status }); }, () => clock);
  await assert.rejects(read(), /503/);
  status = 200;
  const [a,b] = await Promise.all([read(), read()]);
  assert.deepEqual(a, b);
  assert.deepEqual(a, { xml, updated: Date.parse("2026-12-03T12:00:00Z") });
  assert.equal(calls, 2);
  assert.equal((await read()).xml, xml);
  clock = 31_000;
  body = "<html>upstream error</html>";
  await assert.rejects(read(), /Invalid verified/);
});

test("CMS writes during an in-flight Google notification are followed by another pass and temporary rejection retries", async () => {
  const { googleSubmissionQueue } = await import("./google-indexing.js");
  const tasks: Array<{ run: () => void; delay: number }> = [];
  let finish!: () => void, calls = 0;
  const notify = googleSubmissionQueue(async () => {
    calls++;
    if (calls === 1) await new Promise<void>(done => { finish = done; });
    if (calls === 2) throw Error("Google HTTP 503");
  }, (run, delay) => tasks.push({run, delay}));
  notify(); notify();
  assert.equal(tasks.length, 1);
  tasks.shift()!.run();
  notify(); finish(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(tasks.length, 1);
  tasks.shift()!.run(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(tasks[0].delay, 30_000);
  tasks.shift()!.run(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls, 3);
  assert.equal(tasks.length, 0);
});

test("Search Console only receives a newer live revision and a rejected PUT remains retryable", async t => {
  const { generateKeyPairSync } = await import("node:crypto");
  const { submitGoogleFeedIfNew } = await import("./google-indexing.js");
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const previous = process.env.GOOGLE_INDEXING_SA_KEY;
  process.env.GOOGLE_INDEXING_SA_KEY = JSON.stringify({ client_email: "fixture@example.test", private_key: privateKey.export({ type:"pkcs8", format:"pem" }) });
  t.after(() => { if (previous === undefined) delete process.env.GOOGLE_INDEXING_SA_KEY; else process.env.GOOGLE_INDEXING_SA_KEY=previous; });
  let recorded = "", status = 429, submitted = 0;
  t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    if (url.includes("oauth2.googleapis.com")) return Response.json({ access_token: "fixture" });
    assert.match(url, /sitemaps\/https%3A%2F%2Fcounselo-legal.com%2Fsearch-updates.xml$/);
    if (options.method === "PUT") { submitted++; return new Response(null, {status}); }
    return recorded ? Response.json({lastSubmitted:recorded,errors:"0"}) : new Response(null,{status:404});
  });
  const date = Date.parse("2026-10-12T10:00:00Z");
  await assert.rejects(submitGoogleFeedIfNew(date), /429/);
  status = 204;
  await submitGoogleFeedIfNew(date);
  recorded = "2026-10-12T10:00:02Z";
  await submitGoogleFeedIfNew(date);
  assert.equal(submitted, 2);
});
