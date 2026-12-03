import assert from "node:assert/strict";
import test from "node:test";
import { semanticPageFingerprint } from "../scripts/search-fingerprint.ts";
import { observedDigest, productionSignals, publishedRelease, reconcile, sitemapEntries, type State } from "../scripts/indexnow.ts";

const origin = "https://counselo-legal.com";
const page = '<html><head><title>Service</title><link rel="canonical" href="' + origin + '/"><meta name="description" content="Current advice"><script type="application/ld+json">{"name":"CounselO Legal","dateModified":"2026-01-01"}</script></head><body><main><h1>Service</h1><a href="/about">About</a></main><script>window.data=123</script></body></html>';

test("meaningful page, metadata, JSON-LD and link edits change the fingerprint independently of deploy noise", () => {
  const digest = semanticPageFingerprint(page);
  for (const [old, fresh] of [["Service</h1", "Consultation</h1"], ["Current advice", "Updated description"], ["CounselO Legal", "New entity name"], ["/about", "/contact"]]) {
    assert.notEqual(semanticPageFingerprint(page.replace(old, fresh)), digest);
  }
  assert.equal(semanticPageFingerprint(page.replace("<main>", '<main class="new">').replace("window.data=123", "window.data=456").replace("2026-01-01", "2026-01-02")), digest);
  for (const quoted of [`content="Lawyer's advice"`, `content='The "legal" advice'`]) {
    const document = page.replace('content="Current advice"', quoted);
    assert.notEqual(semanticPageFingerprint(document), semanticPageFingerprint(document.replace("advice", "review")));
  }
  assert.throws(() => semanticPageFingerprint("<html><div id='root'></div></html>"));
});

test("only same-host page locations in a child sitemap are accepted", () => {
  const xml = '<urlset><url><loc>' + origin + '/ar</loc><lastmod>2026-12-03</lastmod></url></urlset>';
  assert.deepEqual([...sitemapEntries(xml)], [["/ar", "2026-12-03"]]);
  assert.throws(() => sitemapEntries(xml.replace(origin, "https://external.example")));
  assert.throws(() => sitemapEntries("<sitemapindex />"));
});

test("checks published canonical, redirects and withdrawal, and retries inconsistent production", async () => {
  const signal = { checksum: "release", lastmod: "2026-12-03", expectedStaticHash: semanticPageFingerprint(page) };
  assert.equal(await observedDigest("/", new Response(page), signal), signal.expectedStaticHash);
  await assert.rejects(observedDigest("/ar", new Response(page), signal));
  await assert.rejects(observedDigest("/", new Response(page.replace("Current advice", "Old advice")), signal));
  await assert.rejects(observedDigest("/", new Response(page, {headers: {"X-Robots-Tag": "noindex"}}), signal));
  const redirect = new Response(null, {status: 301, headers: {location: "/contact"}});
  assert.equal(await observedDigest("/sa/contact", redirect, {...signal, destination: "/contact"}), "redirect:/contact");
  await assert.rejects(observedDigest("/sa/contact", redirect, {...signal, destination: "/about"}));
  assert.equal(await observedDigest("/withdrawn", new Response(null, {status: 410})), "removed");
  await assert.rejects(observedDigest("/withdrawn", new Response(null, {status: 503})));
});

test("production reconciliation retries failed submissions, deduplicates same-day edits and recrawls deleted URLs", async () => {
  const state: State = { "/": {checksum: "previous", digest: "old", lastmod: "2026-10-11"}, "/retired": {checksum: "old", digest: "old", lastmod: ""} };
  const signals = { "/": {checksum: "next", lastmod: "2026-10-11", expectedStaticHash: "new"},
    "/ar": {checksum: "new", lastmod: "", expectedStaticHash: "ar"} };
  const inspect = async (path: string) => path === "/retired" ? "removed" : path === "/" ? "new" : "ar";
  await assert.rejects(reconcile(state, signals, false, inspect, async () => {throw new Error("429");}));
  assert.equal(state["/"].digest, "old");
  assert.ok(state["/retired"]);
  const sent: string[] = [];
  const submit = async (paths: string[]) => {sent.push(...paths);};
  const first = await reconcile(state, signals, false, inspect, submit);
  assert.deepEqual(first.staleDates, ["/"]);
  assert.deepEqual(sent.sort(), ["/", "/ar", "/retired"]);
  assert.equal(state["/retired"], undefined);
  assert.equal((await reconcile(state, signals, false, inspect, submit)).checked, 0);
  assert.equal((await reconcile(state, signals, true, inspect, submit)).changed, 0);
});

test("a pending first deployment waits for its manifest and later disappearance fails the check", async (t) => {
  const children = ["core", "sa-services", "syr-services", "uae-services", "blog", "work"];
  const index = "<sitemapindex>" + children.map(name => `<sitemap><loc>${origin}/sitemap-${name}.xml</loc></sitemap>`).join("") + "</sitemapindex>";
  t.mock.method(globalThis, "fetch", async (url: string) => url.endsWith("/sitemap.xml")
    ? new Response(index) : new Response(null, { status: 404 }));
  assert.equal(await publishedRelease(false), undefined);
  await assert.rejects(publishedRelease(true), /search-freshness.json returned HTTP 404/);
});

test("work revisions recheck undated PDFs by work slug and only changed bytes notify IndexNow", async () => {
  const pdf = "/documents/client-case.pdf";
  const children = ["core", "sa-services", "syr-services", "uae-services", "blog", "work"];
  const release = JSON.stringify({ version: 1, pages: {"/": "a".repeat(64), "/ar": "b".repeat(64)}, redirects: {}, discovery: [] });
  const entry = (path: string, date = "") => `<url><loc>${origin}${path}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}</url>`;
  const at = async (date: string) => (await productionSignals(async path => {
    if (path === "/search-freshness.json") return release;
    if (path === "/sitemap.xml") return "<sitemapindex>" + children.map(name => `<sitemap><loc>${origin}/sitemap-${name}.xml</loc></sitemap>`).join("") + "</sitemapindex>";
    const entries = path === "/sitemap-core.xml" ? entry("/") + entry("/ar") :
      path === "/sitemap-work.xml" ? entry(pdf) + entry("/ar/our-work/client-case", date) : "";
    return "<urlset>" + entries + "</urlset>";
  }))[pdf];
  const before = await at("2026-12-01T09:00:00Z");
  const edited = await at("2026-12-01T11:00:00Z");
  assert.notEqual(before.checksum, edited.checksum);
  assert.equal(edited.lastmod, "");
  const response = (body: string) => new Response(body, {headers: {
    "Content-Type": "application/pdf", Link: `<${origin}${pdf}>; rel="canonical"`,
    "Content-Disposition": 'inline; filename="document-original.pdf"',
  }});
  let body = "%PDF-1.7 original";
  const original = await observedDigest(pdf, response(body), before);
  const state: State = { [pdf]: { checksum: before.checksum, digest: original, lastmod: "" } };
  const submitted: string[] = [];
  const inspect = async () => observedDigest(pdf, response(body), edited);
  const submit = async (paths: string[]) => { submitted.push(...paths); };
  assert.equal((await reconcile(state, { [pdf]: edited }, false, inspect, submit)).changed, 0);
  body = "%PDF-1.7 replaced";
  const replacement = await at("2026-12-01T12:00:00Z");
  await reconcile(state, { [pdf]: replacement }, false, inspect, submit);
  assert.deepEqual(submitted, [pdf]);
});
