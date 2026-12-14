import assert from "node:assert/strict";
import test from "node:test";
import { indexNowPage } from "../scripts/indexnow-page.ts";
import { semanticPageFingerprint } from "../scripts/search-fingerprint.ts";
import { observedDigest, productionSignals, publishedRelease, reconcile, sitemapEntries, type State } from "../scripts/indexnow.ts";

const origin = "https://counselo-legal.com";
const page = '<html><head><title>Service</title><link rel="canonical" href="' + origin + '/"><meta name="description" content="Current advice"><script type="application/ld+json">{"name":"CounselO Legal","dateModified":"2026-01-01"}</script></head><body><main><h1>Service</h1><a href="/about">About</a></main><script>window.data=123</script></body></html>';

test("the original editorial fingerprint stays compatible with previously verified static dates", () => {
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
  assert.deepEqual(await observedDigest("/", new Response(page), signal), { digest: signal.expectedStaticHash, indexNowDigest: indexNowPage(page).digest, title: indexNowPage(page).title });
  await assert.rejects(observedDigest("/ar", new Response(page), signal));
  const withoutDateCheck = { checksum: "release", lastmod: "" };
  const homepage = page.replace(origin + '/"', origin + '"');
  assert.ok((await observedDigest("/", new Response(homepage), withoutDateCheck)).indexNowDigest);
  await assert.rejects(observedDigest("/", new Response(page.replace("</head>", '<meta content="noindex" name="bingbot"></head>')), withoutDateCheck));
  await assert.rejects(observedDigest("/", new Response(page.replace("</head>", '<link rel="canonical" href="/extra"></head>')), withoutDateCheck));
  await assert.rejects(observedDigest("/", new Response(page.replace("Current advice", "Old advice")), signal));
  await assert.rejects(observedDigest("/", new Response(page, {headers: {"X-Robots-Tag": "noindex"}}), signal));
  const redirect = new Response(null, {status: 301, headers: {location: "/contact"}});
  assert.deepEqual(await observedDigest("/sa/contact", redirect, {...signal, destination: "/contact"}), { digest: "redirect:/contact" });
  await assert.rejects(observedDigest("/sa/contact", redirect, {...signal, destination: "/about"}));
  assert.deepEqual(await observedDigest("/withdrawn", new Response(null, {status: 410})), { digest: "removed" });
  await assert.rejects(observedDigest("/withdrawn", new Response(null, {status: 503})));
});

test("production reconciliation retries failed submissions, deduplicates same-day edits and recrawls deleted URLs", async () => {
  const state: State = { "/": {checksum: "previous", digest: "old", lastmod: "2026-10-11"}, "/retired": {checksum: "old", digest: "old", lastmod: ""} };
  const signals = { "/": {checksum: "next", lastmod: "2026-10-11", expectedStaticHash: "new"},
    "/ar": {checksum: "new", lastmod: "", expectedStaticHash: "ar"} };
  const inspect = async (path: string) => ({ digest: path === "/retired" ? "removed" : path === "/" ? "new" : "ar" });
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
  const state: State = { [pdf]: { checksum: before.checksum, ...original, lastmod: "" } };
  const submitted: string[] = [];
  const inspect = async () => observedDigest(pdf, response(body), edited);
  const submit = async (paths: string[]) => { submitted.push(...paths); };
  assert.equal((await reconcile(state, { [pdf]: edited }, false, inspect, submit)).changed, 0);
  body = "%PDF-1.7 replaced";
  const replacement = await at("2026-12-01T12:00:00Z");
  await reconcile(state, { [pdf]: replacement }, false, inspect, submit);
  assert.deepEqual(submitted, [pdf]);
});

const articlePaths = ["/blog/en/example", "/blog/ar/example"];
const staticPaths = ["/contact", "/ar/contact"];
const sitemapNames = ["core", "sa-services", "syr-services", "uae-services", "blog", "work"];

function bilingualSite() {
  const allPaths = ["/", "/ar", ...staticPaths, ...articlePaths, "/blog", "/blog/ar"];
  const render = (path: string) => {
    const ar = path.includes("/ar");
    const label = ar ? "مقال" : "Article";
    return `<html lang="${ar ? "ar" : "en"}"><head><title>${label}</title>
      <meta name="author" content="CounselO"><meta property="og:updated_time" content="2026-01-01">
      <meta property="article:modified_time" content="2026-01-01"><link rel="canonical" href="${origin}${path}">
      <script type="application/ld+json">{"name":"CounselO","nested":{"dateModified":"2026-01-01"}}</script>
      </head><body><main><h1>${label}</h1><time datetime="2026-01-01">1</time>
      ${articlePaths.includes(path) ? `<div class="legal-article-body prose"><p>${label}</p></div>` : ""}
      <section aria-labelledby="related-content-heading"><a href="/first">${label}</a></section></main></body></html>`;
  };
  const html = Object.fromEntries(allPaths.map(path => [path, render(path)]));
  const fixture = {
    html, built: { ...html }, build: "release-one", enhanced: true, records: [{ slug: "example", related: "first" }],
    dates: {} as Record<string, string>, state: {} as State, sent: [] as string[],
  };
  const signals = () => productionSignals(async path => {
    if (path === "/sitemap.xml") return "<sitemapindex>" + sitemapNames.map(name =>
      `<sitemap><loc>${origin}/sitemap-${name}.xml</loc></sitemap>`).join("") + "</sitemapindex>";
    if (path === "/search-freshness.json") {
      const hashes = (fingerprint: (doc: string) => string) => Object.fromEntries(Object.entries(fixture.built).map(([p, doc]) => [p, fingerprint(doc)]));
      return JSON.stringify({ version: 1, pages: hashes(semanticPageFingerprint), redirects: {}, discovery: ["/", "/ar"],
        indexNow: fixture.enhanced ? { version: 2, build: fixture.build, pages: hashes(doc => indexNowPage(doc).digest) } : undefined });
    }
    if (path === "/api/work") return "[]";
    if (path === "/api/blog/posts") return JSON.stringify(fixture.records);
    const entries = allPaths.filter(p => path === (p.startsWith("/blog") ? "/sitemap-blog.xml" : "/sitemap-core.xml"));
    return "<urlset>" + entries.map(p => `<url><loc>${origin}${p}</loc><lastmod>${fixture.dates[p] ?? "2026-01-01"}</lastmod></url>`).join("") + "</urlset>";
  });
  const check = async () => {
    fixture.sent.length = 0;
    const report = await reconcile(fixture.state, await signals(), false,
      (p, s) => observedDigest(p, new Response(fixture.html[p]), s),
      async paths => { fixture.sent.push(...paths.sort()); });
    assert.deepEqual(report.failures, []);
    return report;
  };
  return Object.assign(fixture, { signals, check });
}

test("the scheduled comparison submits each affected language for markup-only edits and acknowledges it once", async () => {
  const site = bilingualSite();
  await site.check();
  const updates = [
    ['datetime="2026-01-01"', 'datetime="2026-01-01T23:00:00Z"'],
    ['name="author" content="CounselO"', 'name="author" content="Reviewer > Editor"'],
    ['property="og:updated_time" content="2026-01-01"', 'property="og:updated_time" content="2026-01-02"'],
    ['property="article:modified_time" content="2026-01-01"', 'property="article:modified_time" content="2026-01-03"'],
    ['"dateModified":"2026-01-01"', '"dateModified":"2026-01-05"'],
    ['"name":"CounselO"', '"name":"CounselO Legal"'],
    ['href="/first"', 'href="/second"'],
    ['<a href="/second">', '<a href="/second" rel="nofollow">'],
  ];
  for (const [old, fresh] of updates) {
    for (const p of staticPaths) {
      assert.ok(site.html[p].includes(old));
      site.built[p] = site.html[p] = site.html[p].replace(old, fresh);
    }
    await site.check();
    assert.deepEqual(site.sent, [...staticPaths].sort(), old);
    assert.equal((await site.check()).checked, 0, old);
  }
  for (const p of staticPaths) site.built[p] = site.html[p] = site.html[p].replace(/<a\b[^>]*>([^<]+)<\/a>/, "<span>$1</span>");
  await site.check();
  assert.deepEqual(site.sent, [...staticPaths].sort());
  site.dates["/contact"] = "2026-01-06";
  await site.check();
  assert.deepEqual(site.sent, ["/contact"]);
});

test("live CMS edits recheck referring pages even when sitemaps and release hashes stay fixed", async () => {
  const site = bilingualSite();
  await site.check();
  const affected = [...articlePaths, "/blog/ar", "/ar"];
  for (const p of affected) site.html[p] = site.html[p].replace('href="/first"', 'href="/reassigned"');
  site.records[0].related = "reassigned";
  const changed = await site.check();
  assert.deepEqual(site.sent, [...affected].sort());
  assert.equal(changed.checked, 6); // Both homepages, collections and article details.
  assert.equal((await site.check()).checked, 0);

  site.build = "release-two";
  site.html["/blog/en/example"] = site.html["/blog/en/example"].replace('datetime="2026-01-01"', 'datetime="2026-01-02"');
  await site.check();
  assert.deepEqual(site.sent, ["/blog/en/example"]);
});

test("markup noise and JSON object reordering do not notify; genuine nested array reordering does", () => {
  const html = bilingualSite().html["/blog/ar/example"];
  const digest = indexNowPage(html).digest;
  const noisy = html.replace("<main>", '<main class="red" data-hydrate="x"><!-- split -->')
    .replace('{"name":"CounselO","nested":{"dateModified":"2026-01-01"}}', '{ "nested": { "dateModified": "2026-01-01" }, "name": "CounselO" }')
    .replace('href="/first"', "href='/first'")
    .replace("</head>", '<link rel="preload" href="/assets/new.js"><script>window.payload=12</script></head>');
  assert.equal(indexNowPage(noisy).digest, digest);
  assert.notEqual(indexNowPage(html.replace('{"dateModified":"2026-01-01"}', '["a","b"]')).digest,
    indexNowPage(html.replace('{"dateModified":"2026-01-01"}', '["b","a"]')).digest);
  assert.notEqual(indexNowPage(html.replace('<time datetime="2026-01-01">1</time>', "1")).digest, digest);
  assert.notEqual(indexNowPage(html.replace("related-content-heading", "other-heading")).digest, digest);
  assert.throws(() => indexNowPage(html.replace('{"dateModified":"2026-01-01"}', "{broken}")), SyntaxError);
});

test("legacy checkpoints seed on the old live build and retain pending pages through a publication or failed verification", async () => {
  const site = bilingualSite();
  site.enhanced = false;
  const legacy = await site.signals();
  for (const [path, signal] of Object.entries(legacy)) site.state[path] = {
    checksum: signal.checksum, digest: semanticPageFingerprint(site.html[path]), lastmod: signal.lastmod,
  };
  const primed = await site.check();
  assert.equal(primed.checked, Object.keys(legacy).length);
  assert.deepEqual(site.sent, []);
  assert.ok(Object.values(site.state).every(r => r.indexNowDigest));
  // A URL missed during migration must keep its one outstanding notification.
  delete site.state["/ar/contact"].indexNowDigest;
  site.enhanced = true;
  site.built["/contact"] = site.built["/contact"].replace('datetime="2026-01-01"', 'datetime="2026-02-01"');
  const before = structuredClone(site.state["/contact"]);
  const signals = await site.signals();
  await assert.rejects(observedDigest("/contact", new Response(site.html["/contact"]), signals["/contact"]), /manifest/);
  await assert.rejects(reconcile(site.state, signals, false, (p, s) => observedDigest(p, new Response(site.html[p]), s),
    async () => { throw new Error("IndexNow 429"); }), /429/);
  assert.deepEqual(site.state["/contact"], before);
  assert.equal(site.state["/ar/contact"].indexNowDigest, undefined);
  site.html["/contact"] = site.built["/contact"];
  await site.check();
  assert.deepEqual(site.sent, [...staticPaths].sort());
  assert.equal((await site.check()).checked, 0);
});

test("a 200 response with an empty article body cannot enter either search notification channel", async () => {
  const site = bilingualSite();
  for (const path of articlePaths) {
    const shell = site.html[path].replace(/<div class="legal-article-body prose">.*?<\/div>/,
      '<div class="legal-article-body"><script>window.post = "text"</script>&nbsp;</div>');
    const signal = { checksum: "edit", lastmod: "", html: true };
    await assert.rejects(observedDigest(path, new Response(shell), signal), /Missing rendered article body/);
    await assert.rejects(observedDigest(path, new Response(shell.replace("legal-article-body", "unrelated")), signal),
      /Missing rendered article body/);
    assert.ok((await observedDigest(path, new Response(site.html[path]), signal)).indexNowDigest);
  }
});
