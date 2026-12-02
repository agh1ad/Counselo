import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HelmetProvider } from "react-helmet-async";
import { Router } from "wouter";
import { COUNSELO_PRIVACY_TERMS_PATHS, ENTITY_BASE_URL } from "@workspace/api-zod/browser";
import PrivacyAndTerms from "../pages/privacy-and-terms";
import { LanguageContext, type Translations } from "../contexts/LanguageContextCore";
import { RegionProvider } from "../contexts/RegionContext";
import { privacyContent } from "../components/legal/privacy-content";
import { termsContent } from "../components/legal/terms-content";

test("shared policy SSR renders the complete bilingual policies and direct fragment targets", () => {
  for (const lang of ["ar", "en"] as const) {
    const isRTL = lang === "ar";
    const path = COUNSELO_PRIVACY_TERMS_PATHS[lang];
    const html = renderToStaticMarkup(createElement(HelmetProvider, {}, createElement(Router, { ssrPath: path }, createElement(
      RegionProvider, {}, createElement(LanguageContext.Provider, { value: { lang, isRTL, t: {} as Translations, toggleLang() {} } }, createElement(PrivacyAndTerms)),
    ))));
    const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
    assert.equal((body.match(/<h1\b/g) ?? []).length, 1);
    assert.ok(body.includes(`rel="canonical" href="${ENTITY_BASE_URL}${path}"`));
    for (const locale of ["ar", "en"] as const) {
      assert.ok(body.includes(`hrefLang="${locale}" href="${ENTITY_BASE_URL}${COUNSELO_PRIVACY_TERMS_PATHS[locale]}"`));
    }
    const privacy = privacyContent[lang];
    const terms = termsContent[lang];
    assert.equal(privacy.sections.length, 12);
    assert.equal(terms.steps.length, 4);
    assert.equal(terms.terms.length, 5);
    const fragments = ["privacy", "terms", "terms-process", "terms-general", ...privacy.sections.map((_, i) => `privacy-section-${i + 1}`)];
    for (const id of fragments) {
      assert.equal(body.split(`id="${id}"`).length - 1, 1, id);
      assert.ok(body.includes(`href="#${id}"`), id);
    }
    for (const value of ["PDPL", "Resend", "Google Tag Manager", "info@counselo-legal.com", isRTL ? "مركز دبي المالي العالمي" : "DIFC", isRTL ? "سوق أبوظبي العالمي" : "ADGM", terms.uaeHeading]) assert.ok(body.includes(value), value);
    assert.ok(body.includes(`dir="${isRTL ? "rtl" : "ltr"}"`));
    for (const region of ["sa", "syr", "uae"]) {
      assert.ok(body.includes(`href="/${region}${isRTL ? "/ar" : ""}/services#complete-service-directory"`));
    }
  }
});
