import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HelmetProvider } from "react-helmet-async";
import { Router } from "wouter";
import { ABDULLAH_PROFILE_PATHS, COOPERATING_OFFICES, COUNSELO_ENTITY_IDS, OMAR_OFFICIAL_PROFILE_URL, OMAR_PORTRAIT, PUBLIC_BASE_URL } from "@workspace/api-zod/browser";
import { globalAboutContent } from "../components/about/global-about-content";
import { regionalCredentialLookup, syrianPartners } from "../components/about/about-content";
import { LanguageContext, type Translations } from "../contexts/LanguageContextCore";
import { RegionProvider } from "../contexts/RegionContext";
import { readJsonLd, schemaTypes } from "./structured-data-audit";

test("Global About retains the founder, professional credentials, country scope and named firms", async t => {
  // Vite handles stylesheet imports in the app. This test renders the route in Node.
  const styles = registerHooks({
    load(url, context, next) {
      return url.endsWith(".css") ? { format: "module", source: "", shortCircuit: true } : next(url, context);
    },
  });
  const { default: About } = await import("../pages/global-about").finally(() => styles.deregister());
  const officeIds = Object.values(COOPERATING_OFFICES).map(office => office["@id"]);
  for (const lang of ["en", "ar"] as const) {
      const ar = lang === "ar";
      const languagePath = ar ? "/ar" : "";
      const path = languagePath + "/about";
      const copy = globalAboutContent[lang];
      await t.test(path, () => {
        const html = renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(HelmetProvider, {},
          createElement(Router, { ssrPath: path }, createElement(RegionProvider, {},
            createElement(LanguageContext.Provider, { value: { lang, isRTL: ar, t: {} as Translations, toggleLang() {} } },
              createElement(About)))))));
        const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
        const chapters = ["overview", "approach", "founder", "team-office", "about-services", "published-work", "faq"];
        assert.deepEqual([...body.matchAll(/<(?:section|div)\b(?=[^>]*class="chapter )[^>]*\bid="([^"]+)"/g)].map(m => m[1]), chapters);
        const index = body.match(/<nav class="chapter-index"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
        assert.deepEqual([...index.matchAll(/href="#([^"]+)"/g)].map(m => m[1]), chapters);
        assert.match(body, /class="[^"]*global-about-page chapters" data-motion="on"/);
        assert.match(index, /class="motion-toggle"/);
        assert.match(body, /about-library-1672.webp/);
        assert.match(body, /class="chapter-scroll" href="#approach"/);
        assert.ok(body.includes(`dir="${ar ? "rtl" : "ltr"}"`));
        assert.deepEqual([...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map(match => match[1]), [copy.heading]);
        assert.doesNotMatch(body, /about-legal-folio/);
        assert.ok(body.includes(`property="og:image" content="${PUBLIC_BASE_URL}/og-image.png"`));
        const founder = body.match(/<section\b[^>]*class="global-founder"[^>]*>([\s\S]*?)<\/section>/)?.[1];
        assert.ok(founder);
        assert.match(founder, /<figure\b[^>]*class="global-founder__portrait"[^>]*>\s*<img\b[^>]*src="\/omar-baghdadi\.jpg"/);
        assert.ok(founder.includes(`>${copy.founderName}</h2>`));
        assert.ok(founder.includes(`<bdi dir="ltr">${copy.founderYears}</bdi>`));
        assert.ok(founder.includes(copy.founderExperience) && founder.includes("1996"));
        for (const fact of copy.founderFacts) assert.ok(founder.includes(fact.text));
        const team = body.match(/<section\b[^>]*\bid="team-office"[^>]*>([\s\S]*?)<\/section>/)?.[1];
        assert.ok(team?.includes('class="team-directory__register"'));
        assert.ok(body.includes('id="engagement-standards"'));
        assert.ok(body.includes(`>${copy.faqTitle}</h2>`));
        const links = [...body.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(match => match[1]);
        for (const target of ["#team-office", `${languagePath}/our-work`, OMAR_OFFICIAL_PROFILE_URL + languagePath]) assert.ok(links.includes(target), target);
        for (const region of ["sa", "syr", "uae"] as const) {
          const prefix = `/${region}${languagePath}`;
          assert.ok(links.includes(prefix + "/services"));
          assert.ok(links.includes(regionalCredentialLookup[region][lang].directory.url));
          assert.ok(body.includes(`id="about-country-${region}"`));
        }
        assert.ok(body.includes("37/440") && body.includes("4519"));
        for (const anchor of ["privacy", "terms"]) assert.ok(links.includes(`${languagePath}/privacy-and-terms#${anchor}`));
        const firmLinks = links.filter(href => /^\/(?:sa|syr|uae)\/(?:ar\/)?about\//.test(href));
        assert.deepEqual(firmLinks, [ABDULLAH_PROFILE_PATHS[lang], ...syrianPartners[lang].map(firm => firm.profileHref)]);
        const { documents, errors } = readJsonLd(html);
        assert.deepEqual(errors, []);
        const profile = documents.find(node => schemaTypes(node).includes("AboutPage"));
        assert.ok(profile);
        assert.equal(profile.url, PUBLIC_BASE_URL + path);
        assert.deepEqual(profile.mainEntity, { "@id": COUNSELO_ENTITY_IDS.organization });
        assert.deepEqual(profile.primaryImageOfPage, { "@id": OMAR_PORTRAIT["@id"] });
        const renderedOffices = documents.map(node => node["@id"]).filter(id => officeIds.some(expected => id === expected));
        assert.deepEqual(renderedOffices.sort(), officeIds.sort());
        const faq = documents.find(node => node["@type"] === "FAQPage");
        const expectedFaqs = copy.faqs;
        assert.deepEqual(faq?.mainEntity, expectedFaqs.map(({ question, answer }) => {
          assert.ok(body.includes(question) && body.includes(answer));
          return { "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } };
        }));
      });
  }
});

test("Syria About names both existing cooperating offices in English and Arabic", () => {
  assert.deepEqual(syrianPartners.en.map(partner => partner.name), ["Al-Baghdadi Law Firm", "Omar Al-Abdullah Law Office"]);
  assert.deepEqual(syrianPartners.ar.map(partner => partner.name), ["مكتب البغدادي للمحاماة", "مكتب المحامي عمر العبد الله"]);
  assert.deepEqual(syrianPartners.en.map(partner => partner.profileLabel), ["Firm profile", "Firm profile"]);
  assert.deepEqual(syrianPartners.ar.map(partner => partner.profileLabel), ["ملف المكتب", "ملف المكتب"]);
  assert.match(syrianPartners.en[1].licenceLabel, /Omar Al-Abdullah’s lawyer licence.*CounselO Legal/);
  assert.match(syrianPartners.ar[1].licenceLabel, /رخصة المحامي عمر العبد الله.*كاونسلو/);
  assert.match(syrianPartners.en[0].description, /1957.*Mosef and Omar.*regional firm/);
  assert.match(syrianPartners.en[1].description, /Damascus.*lawyers licensed in Syria/);
  assert.match(syrianPartners.ar[0].description, /1957.*مسعف وعمر.*الجيل الثاني/);
  assert.match(syrianPartners.ar[1].description, /دمشق.*المحامين المرخّصين في سوريا/);
  const logoPath = "/images/omar-al-abdullah-law-office.webp";
  assert.equal(syrianPartners.en[1].logo, logoPath);
  assert.equal(syrianPartners.ar[1].logo, logoPath);
  assert.equal(COOPERATING_OFFICES.syriaAbdullah.logo, PUBLIC_BASE_URL + logoPath);
  assert.ok(existsSync(new URL(`../../public${logoPath}`, import.meta.url)));
  assert.equal(syrianPartners.en[1].location, "Damascus, Syria");
  assert.equal(syrianPartners.ar[1].location, "دمشق، سوريا");
});
