import assert from "node:assert/strict";
import test from "node:test";
import { countPublishedPortfolio } from "./portfolio-facts";

test("portfolio count excludes drafts and deduplicates published records by identity or route", () => {
  assert.equal(countPublishedPortfolio([
    { id: 1, slug: "commercial-contract", published: true },
    { id: "1", slug: "commercial-contract", published: true },
    { id: 1, slug: "renamed-contract", published: true },
    { id: 2, slug: "commercial-contract", published: true },
    { id: 3, slug: "unpublished-draft", published: false },
    { id: 4, slug: "status-not-supplied" },
    { id: 5, slug: "credited-partner-study", published: true, creator: "baghdadi-law" },
    { slug: "legacy-published-study", published: true },
    null,
    { published: true },
  ]), 3);
});

test("unknown or failed inventory is distinct from a successfully loaded empty library", () => {
  assert.equal(countPublishedPortfolio(undefined), undefined);
  assert.equal(countPublishedPortfolio(null), undefined);
  assert.equal(countPublishedPortfolio({ error: "Service unavailable" }), undefined);
  assert.equal(countPublishedPortfolio([]), 0);
  assert.equal(countPublishedPortfolio([{ id: 1, published: false }, { id: 1, published: true }]), 1);
});

test("the bilingual homepage links each matter to the original PDF and distinguishes judicial decisions from advice", async () => {
  const { registerHooks } = await import("node:module");
  const styles = registerHooks({
    load(url, context, next) {
      return url.endsWith(".css") ? { format: "module", source: "", shortCircuit: true } : next(url, context);
    },
  });
  const { PublishedWorkEvidence } = await import("../components/home/published-work-evidence").finally(() => styles.deregister());
  const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { Router } = await import("wouter");
  const slugs = [
    "astratyjyh-kawnslw-lastrdad-sndat-lamr-bqymh-17-mlywn-ryal",
    "kyf-qadt-astratyjyh-kawnslw-ila-rfd-dawa-fskh-aqd-bya-wtawydat-bmlayyn-alryalat",
    "ray-qanwny-fy-tlb-aflas",
  ];
  for (const isArabic of [false, true]) {
    const root = isArabic ? "/ar" : "";
    const markup = renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() },
      createElement(Router, { ssrPath: root || "/" }, createElement(PublishedWorkEvidence, { isArabic }))));
    const cards = Array.from(markup.matchAll(/<article>([\s\S]+?)<\/article>/g), match => match[1]);
    assert.deepEqual(cards.map(card => card.match(/href="([^"]+)"/)?.[1]), slugs.map(slug => `${root}/our-work/${slug}`));
    const documents = Array.from(markup.matchAll(/href="(\/documents\/[^"]+\.pdf)"/g), match => match[1]);
    assert.deepEqual(documents, slugs.map(slug => `/documents/${slug}.pdf`));
    assert.equal(markup.match(/role="tab"/g)?.length, slugs.length);
    assert.equal(markup.match(/aria-selected="true"/g)?.length, 1);
    assert.match(cards[0], isArabic ? /حكم المحكمة/ : /Court decision/);
    assert.match(cards[2], isArabic ? /التوصية/ : /Our recommendation/);
    assert.doesNotMatch(cards[2], /حكم المحكمة|Court decision/);
    assert.match(cards[0], isArabic ? /القيمة الاسمية.*17 مليون/ : /face value of more than SAR 17 million/);
    assert.match(cards[0], /334,143/);
    assert.match(cards[1], isArabic ? /ردّ 3 ملايين ريال وتعويضاً قدره 12 مليون/ : /SAR 3 million refund and SAR 12 million in damages/);
    assert.match(cards[2], isArabic ? /التزامات بنحو 5.53 مليون/ : /SAR 5.53 million in liabilities/);
    assert.match(cards[2], isArabic ? /أوصت الشركة بطلب/ : /recommended applying/);
  }
});

test("Our Work keeps scrolling independent of its bilingual featured case rotation", async () => {
  const { registerHooks } = await import("node:module");
  const styles = registerHooks({
    load(url, context, next) {
      return url.endsWith(".css") ? { format: "module", source: "", shortCircuit: true } : next(url, context);
    },
  });
  const { default: OurWork } = await import("../pages/our-work").finally(() => styles.deregister());
  const { portfolioCapabilities } = await import("../components/work/portfolio-capabilities-data");
  const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");
  const { LanguageContext } = await import("../contexts/LanguageContextCore");
  const { RegionProvider } = await import("../contexts/RegionContext");
  const { HelmetProvider } = await import("react-helmet-async");
  const { createElement: h } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { Router } = await import("wouter");
  for (const lang of ["en", "ar"] as const) {
    const isRTL = lang === "ar";
    const path = isRTL ? "/ar/our-work" : "/our-work";
    const client = new QueryClient();
    const samples = portfolioCapabilities.map((item, index) => ({
      id: index + 1, slug: item.slug, titleEn: item.en.title, titleAr: item.ar.title,
      date: "2026-11-13", published: true, documentLanguage: "ar", fileSize: 100, fileMimeType: "application/pdf",
      jurisdictionEn: "Saudi Arabia", jurisdictionAr: "السعودية",
    }));
    client.setQueryData(["work-samples"], [
      ...samples,
      { ...samples[0], id: 20, slug: "draft-example", published: false },
    ]);
    const value = { lang, isRTL, t: {} as import("../contexts/LanguageContextCore").Translations, toggleLang() {} };
    const html = renderToStaticMarkup(h(QueryClientProvider, { client }, h(HelmetProvider, {},
      h(Router, { ssrPath: path }, h(RegionProvider, {}, h(LanguageContext.Provider, { value }, h(OurWork)))))));
    assert.doesNotMatch(html, /chapter-index|motion-toggle|data-motion="on"|draft-example/);
    assert.match(html, /class="work-playback"/);
    assert.equal(html.match(/role="tab"/g)?.length, 4);
    assert.equal(html.match(/aria-selected="true"/g)?.length, 1);
    for (const { slug } of samples) {
      assert.ok(html.includes('href="' + path + '/' + slug + '"'));
      assert.ok(html.includes('href="/documents/' + slug + '.pdf"'));
    }
    assert.match(html, /id="published-work-library"/);
    assert.match(html, /id="work-search"/);
  }
});
