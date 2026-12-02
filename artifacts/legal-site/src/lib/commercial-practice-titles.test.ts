import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { HelmetProvider } from "react-helmet-async";
import { Router } from "wouter";
import { getServicesForRegion } from "@workspace/api-zod/browser";
import { RegionProvider } from "../contexts/RegionContext";
import { LanguageContext, type Translations } from "../contexts/LanguageContextCore";
import { SEOHead } from "../components/seo/SEOHead";
import { serviceSearchCopy, searchIntentMeta } from "./search-intent-copy";
import { commercialPracticeTitle } from "./commercial-practice-titles";

test("every registered bilingual practice landing has an explicit, unique commercial or task-specific title", () => {
  const titles = new Set<string>();
  for (const region of ["sa", "syr", "uae"] as const) {
    for (const lang of ["en", "ar"] as const) {
      for (const service of getServicesForRegion(region)) {
        const route = `/${region}${lang === "ar" ? "/ar" : ""}/services/${service.slug}`;
        const copy = serviceSearchCopy(service.slug, region, lang);
        assert.ok(copy, route);
        if (region !== "sa") assert.equal(commercialPracticeTitle(region, service.slug, lang), copy.title, route);
        const brand = lang === "ar" ? "كاونسلو" : "CounselO Legal";
        assert.ok(copy.title.endsWith(` | ${brand}`), route);
        assert.match(copy.title, lang === "ar" ? /محامي|صياغة|إعداد/ : /lawyer|legal drafting/i, route);
        assert.ok(!titles.has(copy.title.toLowerCase()), route);
        titles.add(copy.title.toLowerCase());
        assert.equal(searchIntentMeta(route)?.title, copy.title, route);
        // Urgent landings use the shared page's explicit metadata prop.
        const urgent = service.slug === "urgent-legal-assistance";
        const html = renderToString(createElement(HelmetProvider, {}, createElement(Router, { ssrPath: route }, createElement(RegionProvider, {},
          createElement(LanguageContext.Provider, { value: { lang, isRTL: lang === "ar", t: {} as Translations, toggleLang() {} } },
            createElement(SEOHead, { title: copy.title, description: copy.description, canonical: urgent ? route : `/services/${service.slug}`, noRegionPrefix: urgent }))))));
        assert.equal(html.match(/<title[^>]*>(.*?)<\/title>/)?.[1]?.replace(/&amp;/g, "&"), copy.title, route);
        assert.ok(html.includes(`rel="canonical" href="https://counselo-legal.com${route}"`), route);
      }
    }
  }
  assert.equal(titles.size, 124);
});

test("Saudi title refinements preserve broad practice ownership and avoid touching child matter metadata", () => {
  for (const [slug, expected] of Object.entries({
    "enforcement": "Debt collection lawyer in Saudi Arabia",
    "administrative-law": "Administrative lawyer in Saudi Arabia",
    "intellectual-property": "Intellectual property lawyer in Saudi Arabia",
    "cyber-law": "Cybercrime lawyer in Saudi Arabia",
  })) {
    assert.equal(serviceSearchCopy(slug, "sa", "en")?.title, `${expected} | CounselO Legal`);
    assert.equal(searchIntentMeta(`/sa/services/${slug}/specific-matter`), undefined);
  }
});
