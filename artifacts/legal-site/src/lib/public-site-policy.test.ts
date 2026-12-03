import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import {
  blogLanguageAlternates,
  blogPath,
  buildDiscoveryFeed,
  buildDynamicSitemap,
  buildWorkDocumentSitemapEntries,
  buildHreflangLinks,
  COUNTRY_PAGE_REDIRECTS,
  getAlternateLanguagePath,
  getPublicRouteInventory,
  hasQualityBilingualBlogContent,
  containsPublishingPlaceholder,
  safeSeoTitle,
  PUBLIC_CACHE_POLICY,
  staticFileCacheControl,
  routeToFlatFilename,
} from "@workspace/api-zod";

const matrix = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "../../../../docs/canonical-url-matrix.json"), "utf8"),
) as { pageTypes: Array<{ id: string; paths: string[]; indexable: boolean; pages?: string[] }> };

function matchesTemplate(route: string, template: string, pages: string[] = []): boolean {
  const expected = template.split("/");
  const actual = route.split("/");
  return expected.length === actual.length && expected.every((segment, index) => {
    if (segment === "{region}") return ["sa", "syr", "uae"].includes(actual[index]);
    if (segment === "{page}") return pages.includes(actual[index]);
    if (segment === "{serviceSlug}" || segment === "{slug}") return Boolean(actual[index]);
    return segment === actual[index];
  });
}

test("the shared route inventory contains every region and language", () => {
  const routes = getPublicRouteInventory();
  for (const route of [
    "/sa/services/family-law",
    "/sa/ar/services/family-law",
    "/syr/services/civil-law",
    "/syr/ar/services/civil-law",
    "/uae/services/corporate-commercial",
    "/uae/ar/services/corporate-commercial",
    "/blog",
    "/blog/ar",
    "/contact",
    "/ar/contact",
    "/privacy-and-terms",
    "/ar/privacy-and-terms",
    "/about",
    "/ar/about",
    "/legal-library",
    "/ar/legal-library",
    "/our-work",
    "/ar/our-work",
  ]) {
    assert.ok(routes.includes(route), `missing route ${route}`);
  }
  assert.equal(new Set(routes).size, routes.length, "route inventory contains duplicates");
});

test("consolidated pages have one canonical owner and a reversible language switch", () => {
  const paths = new Set(getPublicRouteInventory());
  assert.equal(Object.keys(COUNTRY_PAGE_REDIRECTS).length, 18);
  for (const [source, target] of Object.entries(COUNTRY_PAGE_REDIRECTS)) {
    assert.equal(paths.has(source), false, source);
    assert.ok(paths.has(target), target);
  }
  for (const path of paths) {
    const alternate = getAlternateLanguagePath(path);
    assert.ok(paths.has(alternate), `${path} switched to missing route ${alternate}`);
    assert.equal(getAlternateLanguagePath(alternate), path);
  }
  assert.equal(getAlternateLanguagePath("/contact?service=contracts&region=syr#details"), "/ar/contact?service=contracts&region=syr#details");
  assert.equal(getAlternateLanguagePath("/blog/ar/article?utm_source=mail"), "/blog/en/article?utm_source=mail");
  for (const region of ["sa", "syr", "uae"]) {
    const pair = [`/${region}/services`, `/${region}/ar/services`];
    const alternates = buildHreflangLinks(pair[0]);
    assert.deepEqual(alternates, buildHreflangLinks(pair[1]));
    assert.deepEqual(alternates.map(link => new URL(link.split("|")[1]).pathname), [...pair, pair[0]]);
  }
});

test("shared canonical, hreflang, cache, and prerender policies are deterministic", () => {
  assert.equal(routeToFlatFilename("/uae/ar/services/corporate-commercial"), "uae-ar-services-corporate-commercial.html");
  assert.deepEqual(buildHreflangLinks("/"), buildHreflangLinks("/ar"));
  assert.ok(buildHreflangLinks("/").includes("ar|https://counselo-legal.com/ar"));
  assert.ok(buildHreflangLinks("/").includes("en|https://counselo-legal.com/"));
  assert.deepEqual(buildHreflangLinks("/about"), [
    "en|https://counselo-legal.com/about",
    "ar|https://counselo-legal.com/ar/about",
    "x-default|https://counselo-legal.com/about",
  ]);
  assert.deepEqual(buildHreflangLinks("/about"), buildHreflangLinks("/ar/about"));
  assert.ok(buildHreflangLinks("/uae/services/corporate-commercial").some((link) => link.startsWith("en-AE|")));
  assert.ok(buildHreflangLinks("/sa/services/real-estate").some((link) => link.startsWith("ar-SA|")));
  for (const stableUrl of ["sitemap-core.xml", "sitemap-sa-services.xml", "robots.txt", "llms.txt", "search-freshness.json", "verification.txt", "og-image.png", "__pages/blog.html", "assets/index.js"]) {
    assert.equal(staticFileCacheControl(stableUrl), "public, no-cache, must-revalidate", stableUrl);
  }
  assert.equal(staticFileCacheControl("assets/index-B5R_u3Tq.js"), "public, max-age=31536000, immutable");
  assert.equal(PUBLIC_CACHE_POLICY.redirect, "public, no-cache, must-revalidate");
  assert.equal(PUBLIC_CACHE_POLICY.dynamicHtml, "no-store");
  assert.equal(PUBLIC_CACHE_POLICY.notFound, "no-store");
});

test("the UAE–Syria consultation has one shared bilingual route pair", () => {
  const pair = ["/uae-syria-legal-consultation", "/ar/uae-syria-legal-consultation"];
  const [en, ar] = pair;
  for (const path of pair) {
    assert.ok(getPublicRouteInventory().includes(path));
    assert.deepEqual(buildHreflangLinks(path), [
      `en|https://counselo-legal.com${en}`,
      `ar|https://counselo-legal.com${ar}`,
      `x-default|https://counselo-legal.com${en}`,
    ]);
  }
});

test("each law firm has one English and Arabic profile URL in its jurisdiction", () => {
  const inventory = getPublicRouteInventory();
  for (const [region, code, slug] of [["sa", "SA", "abdullah-al-anzi"], ["syr", "SY", "omar-al-abdullah"], ["syr", "SY", "baghdadi-law"]]) {
    const english = `/${region}/about/${slug}`;
    const arabic = `/${region}/ar/about/${slug}`;
    assert.deepEqual(inventory.filter(path => path.endsWith("/" + slug)), [english, arabic]);
    for (const path of [english, arabic]) {
      assert.deepEqual(buildHreflangLinks(path), [
        `en-${code}|https://counselo-legal.com${english}`,
        `ar-${code}|https://counselo-legal.com${arabic}`,
        `x-default|https://counselo-legal.com${english}`,
      ]);
    }
  }
});

test("regional service alternatives are reciprocal when UAE shares a route slug", () => {
  for (const slug of ["banking-finance", "intellectual-property"]) {
    const sa = buildHreflangLinks(`/sa/services/${slug}`);
    assert.deepEqual(sa, buildHreflangLinks(`/syr/ar/services/${slug}`));
    assert.ok(!sa.some(value => value.includes("/uae/")));
    const uae = buildHreflangLinks(`/uae/services/${slug}`);
    assert.deepEqual(uae, buildHreflangLinks(`/uae/ar/services/${slug}`));
    for (const links of [sa, uae]) {
      const fallback = links.find(link => link.startsWith("x-default|"))!.split("|")[1];
      assert.ok(links.some(link => link.startsWith("en-") && link.endsWith("|" + fallback)));
    }
    assert.ok(!uae.some(value => value.includes("/sa/") || value.includes("/syr/")));
  }
});

test("the checked-in canonical URL matrix covers the generated public inventory", () => {
  const requiredPageTypes = [
    "global-home",
    "brand-about",
    "saudi-law-firm-profile",
    "syrian-law-firm-profile",
    "global-contact",
    "privacy-and-terms",
    "services-index",
    "urgent-assistance",
    "service-detail",
    "blog-index",
    "blog-detail-bilingual",
    "cross-border-consultation",
    "legal-library-index",
    "work-index",
    "work-detail",
    "legacy-redirect",
    "not-found",
  ];
  assert.deepEqual(
    [...matrix.pageTypes.map((pageType) => pageType.id)].sort(),
    [...requiredPageTypes].sort(),
  );

  for (const route of getPublicRouteInventory()) {
    assert.ok(
      matrix.pageTypes.some((pageType) =>
        pageType.indexable && pageType.paths.some((template) => matchesTemplate(route, template, pageType.pages)),
      ),
      `No canonical URL matrix entry covers ${route}`,
    );
  }
});

test("blog language URLs require complete independent translations", () => {
  const complete = {
    titleEn: "English title",
    titleAr: "عنوان عربي",
    excerptEn: "English excerpt",
    excerptAr: "ملخص عربي",
    seoTitleEn: "English SEO title",
    seoTitleAr: "عنوان محرك البحث العربي",
    seoDescriptionEn: "A complete English description for this published article.",
    seoDescriptionAr: "وصف عربي كامل لهذا المقال المنشور.",
    bodyEn: "English article body",
    bodyAr: "محتوى المقال العربي",
  };
  assert.equal(hasQualityBilingualBlogContent(complete), true);
  assert.equal(hasQualityBilingualBlogContent({ ...complete, bodyAr: "" }), false);
  assert.equal(hasQualityBilingualBlogContent({ ...complete, seoTitleAr: complete.seoTitleEn }), false);
  assert.equal(hasQualityBilingualBlogContent({ ...complete, bodyAr: complete.bodyEn }), false);
  assert.equal(hasQualityBilingualBlogContent({ ...complete, bodyEn: "English legal text. English legal text." }), false);
  assert.equal(containsPublishingPlaceholder("<p>Lorem ipsum</p>"), true);
  assert.equal(safeSeoTitle("/blog/broken-title", "Readable article title"), "Readable article title");
  assert.equal(blogPath("contract-guide"), "/blog/en/contract-guide");
  assert.equal(blogPath("contract-guide", "en"), "/blog/en/contract-guide");
  assert.equal(blogPath("contract-guide", "ar"), "/blog/ar/contract-guide");
  assert.deepEqual(blogLanguageAlternates("contract-guide").map(([lang]) => lang), ["en", "ar", "x-default"]);
});

test("dynamic discovery emits both language canonicals and preserves both blog hubs", () => {
  const post = {
    slug: "contract-guide",
    date: "2026-08-17",
    titleEn: "English title",
    titleAr: "عنوان عربي",
    excerptEn: "English excerpt",
    excerptAr: "ملخص عربي",
    seoTitleEn: "English SEO title",
    seoTitleAr: "عنوان محرك البحث العربي",
    seoDescriptionEn: "A complete English description for this published article.",
    seoDescriptionAr: "وصف عربي كامل لهذا المقال المنشور.",
    bodyEn: "English article body",
    bodyAr: "محتوى المقال العربي",
  };
  const base = `<?xml version="1.0"?><urlset><url><loc>https://counselo-legal.com/blog</loc></url><url><loc>https://counselo-legal.com/blog/ar</loc></url><url><loc>https://counselo-legal.com/blog/legacy</loc></url></urlset>`;
  const sitemap = buildDynamicSitemap(base, [post], []);
  assert.match(sitemap, /<loc>https:\/\/counselo-legal\.com\/blog<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/counselo-legal\.com\/blog\/ar<\/loc>/);
  assert.match(sitemap, /\/blog\/en\/contract-guide/);
  assert.match(sitemap, /\/blog\/ar\/contract-guide/);
  assert.doesNotMatch(sitemap, /\/blog\/legacy/);
  const datedBase = base.replace("/blog</loc>", "/blog</loc><lastmod>2026-11-03</lastmod>");
  const datedSitemap = buildDynamicSitemap(datedBase, [post], []);
  const indexEntry = datedSitemap.match(/<url><loc>https:\/\/counselo-legal\.com\/blog<\/loc>[\s\S]*?<\/url>/)?.[0] ?? "";
  assert.doesNotMatch(indexEntry, /<lastmod>/);
  const updatedAt = "2026-12-03T09:07:12.124Z";
  const fresh = buildDynamicSitemap(datedBase, [{ ...post, updatedAt }], []);
  assert.equal(fresh.split(`<lastmod>${updatedAt}</lastmod>`).length - 1, 2);
  assert.equal(buildDynamicSitemap(datedSitemap, [post], []).replace(/>\s*</g, "><"), datedSitemap.replace(/>\s*</g, "><"));
  const feed = buildDiscoveryFeed([post], []);
  assert.match(feed, /rel="self" href="https:\/\/counselo-legal\.com\/feed\.xml"/);
  assert.match(feed, /rel="hub" href="https:\/\/pubsubhubbub\.appspot\.com\/"/);
  assert.match(feed, /\/blog\/en\/contract-guide/);
  assert.match(feed, /\/blog\/ar\/contract-guide/);
});

test("work discovery refreshes canonical PDFs and removes withdrawn files without HTML language alternates", () => {
  const sample = { slug: "published-work", titleEn: "Work", titleAr: "عمل", summaryEn: "Summary", summaryAr: "ملخص", date: "2026-11-01", updatedAt: "2026-11-13T10:00:00Z", published: true, fileSize: 123, fileMimeType: "application/pdf" };
  const samples = [sample, { ...sample, slug: "draft-work", published: false }, { ...sample, slug: "removed-file", fileSize: 0 }, { ...sample, slug: "non-pdf", fileMimeType: "text/plain" }];
  const entries = buildWorkDocumentSitemapEntries([...samples, sample]);
  assert.equal(entries.length, 1);
  assert.match(entries[0], /<loc>https:\/\/counselo-legal\.com\/documents\/published-work\.pdf<\/loc>/);
  assert.doesNotMatch(entries[0], /<lastmod>/);
  assert.doesNotMatch(entries[0], /hreflang|xhtml:link/);
  const base = '<urlset><url><loc>https://counselo-legal.com/our-work</loc></url><url><loc>https://counselo-legal.com/documents/withdrawn-work.pdf</loc></url></urlset>';
  const xml = buildDynamicSitemap(base, [], samples);
  assert.doesNotMatch(xml, /withdrawn-work|draft-work/);
  assert.equal((xml.match(/<loc>[^<]*\/documents\//g) ?? []).length, 1);
  assert.match(xml, /\/our-work\/published-work/);
  assert.match(xml, /\/ar\/our-work\/published-work/);
  assert.equal(buildDynamicSitemap(xml, [], samples).replace(/>\s*</g, "><"), xml.replace(/>\s*</g, "><"));
  assert.ok(!getPublicRouteInventory().some(route => route.startsWith("/documents/") || route.endsWith(".pdf")));
});

test("checked-in sitemap index and child files are purpose-separated", () => {
  const publicDir = resolve(import.meta.dirname, "../../public");
  const childFiles = [
    "sitemap-core.xml",
    "sitemap-uae-services.xml",
    "sitemap-sa-services.xml",
    "sitemap-syr-services.xml",
    "sitemap-blog.xml",
    "sitemap-work.xml",
  ];
  const index = readFileSync(resolve(publicDir, "sitemap.xml"), "utf8");
  for (const filename of childFiles) {
    assert.ok(index.includes(`/${filename}`), `sitemap index missing ${filename}`);
    const xml = readFileSync(resolve(publicDir, filename), "utf8");
    assert.match(xml, /<urlset[\s>]/);
    assert.match(xml, /<loc>https:\/\/counselo-legal\.com\//);
  }
  assert.doesNotMatch(readFileSync(resolve(publicDir, "sitemap-core.xml"), "utf8"), /<loc>[^<]*\/services\//);
  assert.doesNotMatch(readFileSync(resolve(publicDir, "sitemap-core.xml"), "utf8"), /\/blog(?:\/|<)/);
  assert.match(readFileSync(resolve(publicDir, "sitemap-uae-services.xml"), "utf8"), /\/uae\/(?:ar\/)?services\//);
  assert.doesNotMatch(readFileSync(resolve(publicDir, "sitemap-uae-services.xml"), "utf8"), /<loc>[^<]*\/sa\/(?:ar\/)?services\//);
  assert.match(readFileSync(resolve(publicDir, "sitemap-blog.xml"), "utf8"), /\/blog(?:\/|<)/);
  assert.match(readFileSync(resolve(publicDir, "sitemap-work.xml"), "utf8"), /\/(?:ar\/)?our-work(?:\/|<)/);
});
