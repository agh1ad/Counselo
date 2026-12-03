import assert from "node:assert/strict";
import test from "node:test";
import { googleFeedXml, newGoogleFeed, notifyGoogleHub, pruneGoogleFeed, recordGoogleChange } from "../scripts/google-change-feed.ts";
import { reconcile, type State } from "../scripts/indexnow.ts";

const when = "2026-10-12T12:00:00.000Z";
test("Google records verified localized markup edits even when IndexNow rejects the batch", async () => {
  const paths = ["/blog/ar/x", "/blog/en/x"];
  const state: State = Object.fromEntries(paths.map(p => [p, { digest: "text", indexNowDigest: "old", checksum: "old", lastmod: "2026-09-01" }]));
  const signals = Object.fromEntries(paths.map(p => [p, { checksum: "new", lastmod: "2026-09-01", html: true }]));
  const feed = newGoogleFeed();
  const inspect = async (path: string) => ({ digest: "text", indexNowDigest: "changed", title: path.includes("/ar/") ? "أهلًا & خدمات" : "A <service>" });
  const reject = async () => { throw Error("IndexNow 429"); };
  await assert.rejects(reconcile(state, signals, false, inspect, reject, feed, when));
  const xml = googleFeedXml(feed);
  assert.equal(xml.match(/<item>/g)?.length, 2);
  assert.ok(xml.includes("أهلًا &amp; خدمات") && xml.includes("A &lt;service&gt;"));
  assert.ok(!xml.includes("<pubDate>"));
  assert.equal(state[paths[0]].indexNowDigest, "old");
  await reconcile(state, signals, false, inspect, async () => {}, feed, "2026-10-12T13:00:00Z");
  assert.equal(googleFeedXml(feed), xml);
  signals[paths[0]] = { checksum: "latest", html: true, lastmod: "2026-10-13" };
  await reconcile(state, signals, false, inspect, async () => {}, feed, "2026-10-14T00:00:00Z");
  assert.equal(googleFeedXml(feed).match(/<pubDate>/g)?.length, 1);
  assert.match(googleFeedXml(feed), /Tue, 13 Oct 2026/);
  recordGoogleChange(feed, paths[0], { digest: "correction", title: "Current", lastmod: "2026-08-01" },
    true, "2026-10-13", "2026-10-15T00:00:00Z");
  assert.ok(!googleFeedXml(feed).includes("<pubDate>"));
});

test("withdrawals leave the feed, failed inspections preserve it, and unchanged URLs are never added", async () => {
  const feed = newGoogleFeed(), current = { digest: "a", title: "A", lastmod: "" };
  recordGoogleChange(feed, "/about", current, false, "", when);
  assert.equal(feed.updated, null);
  recordGoogleChange(feed, "/ar", current, true, "", when);
  await reconcile({ "/ar": { checksum: "edited", digest: "a", lastmod: "" } }, {}, false,
    async () => { throw Error("HTTP 503"); }, async () => {}, feed);
  assert.ok(feed.entries["/ar"]);
  await reconcile({ "/ar": { checksum: "edited", digest: "a", lastmod: "" } }, {}, false,
    async () => ({ digest: "removed" }), async () => {}, feed);
  assert.deepEqual(feed.entries, {});
  recordGoogleChange(feed, "/about", current, true, "", when);
  const later = "2027-10-12T00:00:00Z";
  pruneGoogleFeed(feed, later);
  assert.ok(feed.entries["/about"]);
  recordGoogleChange(feed, "/ar/about", current, true, "", later);
  pruneGoogleFeed(feed, later);
  assert.deepEqual(Object.keys(feed.entries), ["/ar/about"]);
  assert.throws(() => recordGoogleChange(feed, "//external.example/path", current, true, "", when));
});

test("WebSub accepts only live matching RSS, retries failed broadcasts, and skips an acknowledged revision", async () => {
  const feed = newGoogleFeed();
  recordGoogleChange(feed, "/ar", { digest: "abc", title: "كاونسلو", lastmod: "" }, true, "", when);
  const xml = googleFeedXml(feed); let onscreen = "older"; let hub = 503; let posts = 0;
  const ask: typeof fetch = async (url, opt) => {
    if (String(url).includes("appspot.com")) {
      posts++;
      assert.equal(opt?.method, "POST");
      assert.equal(String(opt?.body), "hub.mode=publish&hub.url=https%3A%2F%2Fcounselo-legal.com%2Fsearch-updates.xml");
      return new Response(null, { status: hub });
    }
    return new Response(onscreen, { headers: { "Content-Type": "application/rss+xml" } });
  };
  await assert.rejects(notifyGoogleHub(xml, "", ask), /does not match/);
  assert.equal(posts, 0);
  onscreen = xml;
  await assert.rejects(notifyGoogleHub(xml, "", ask), /503/);
  hub = 204;
  const receipt = await notifyGoogleHub(xml, "", ask);
  assert.match(receipt!, /^[a-f0-9]{64}$/);
  assert.equal(await notifyGoogleHub(xml, receipt!, ask), undefined);
  assert.equal(posts, 2);
  const waiting: typeof fetch = async url => String(url).endsWith("robots.txt") ? new Response("Sitemap: https://counselo-legal.com/sitemap.xml") : new Response(null, {status:404});
  assert.equal(await notifyGoogleHub(xml, "", waiting), undefined);
});

test("a deployment reverted during an IndexNow outage is picked up by Google even when the original checksum returns", async () => {
  const feed = newGoogleFeed();
  const old = { checksum: "old", html: true, lastmod: "" };
  const state: State = { "/ar": { ...old, digest: "text", indexNowDigest: "first" } };
  await assert.rejects(reconcile(state, {"/ar": {...old, checksum:"new"}}, false,
    async () => ({digest:"text", indexNowDigest:"second"}), async () => { throw Error("429"); }, feed, when));
  assert.deepEqual(feed.recheck, ["/ar"]);
  const result = await reconcile(state, {"/ar":old}, false, async () => ({digest:"text", indexNowDigest:"first"}),
    async () => { throw Error("Unchanged IndexNow receipt should be retained"); }, feed, "2026-10-13T00:00:00Z");
  assert.equal(result.checked, 1);
  assert.equal(feed.entries["/ar"].revision, "first:");
  assert.equal(feed.recheck, undefined);
});
