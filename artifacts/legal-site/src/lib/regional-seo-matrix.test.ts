import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { saudiMatterSearch } from "./saudi-matter-search.js";
import { serviceSearchCopy } from "./search-intent-copy.js";
import { saudiServiceSearch } from "./saudi-service-search.js";
import {
  getRegionalSeoMatrix,
  getRegionalSeoMatrixSummary,
} from "./regional-seo-matrix.js";
import {
  getRegionalSeoRegion,
  getRegionalSeoServices,
  REGIONAL_SEO_INTENTS,
  REGIONAL_SEO_REGISTRY,
} from "@workspace/api-zod";

const checkedInMatrix = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "../../../../docs/regional-seo-keyword-content-matrix.json"), "utf8"),
) as { summary: ReturnType<typeof getRegionalSeoMatrixSummary>; rows: unknown[] };

test("every live region has a complete registry contract", () => {
  assert.deepEqual(
    REGIONAL_SEO_REGISTRY.map((entry) => entry.region).sort(),
    ["sa", "syr", "uae"],
  );
  for (const entry of REGIONAL_SEO_REGISTRY) {
    assert.deepEqual(entry.languages, ["en", "ar"]);
    assert.ok(entry.serviceSlugs.length > 0);
    assert.equal(entry.indexablePageTypes.length, 5);
    assert.deepEqual(entry.conversionPageTypes, ["conversion"]);
    assert.equal(getRegionalSeoRegion(entry.region).pathPrefix, entry.pathPrefix);
  }
  assert.equal(REGIONAL_SEO_INTENTS.length, 6);
});

test("Saudi practice owners publish their researched subject and unique bilingual lead", () => {
  const rows = getRegionalSeoMatrix("sa").filter(row => row.intent === "service");
  const currentSnapshot = checkedInMatrix.rows as typeof rows;
  const searchTerms = new Set<string>();
  for (const row of rows) {
    assert.deepEqual(currentSnapshot.find(entry => entry.pathEn === row.pathEn && entry.intent === "service"), row);
    for (const lang of ["ar", "en"] as const) {
      const subject = saudiServiceSearch(row.slug, lang)!;
      const rendered = serviceSearchCopy(row.slug, "sa", lang)!;
      assert.equal(rendered.label, subject.label);
      assert.equal(rendered.heading, subject.heading);
      assert.equal(rendered.description, subject.description);
      assert.ok(subject.description.length <= 170, `Saudi snippet would be cut mid-sentence: ${row.slug}/${lang}`);
      if (lang === "en") assert.match(subject.description, /represent|defence|defense|file|draft|pursue/iu);
      const terms = lang === "ar" ? [row.keywordAr, ...row.keywordVariantsAr] : [row.keywordEn, ...row.keywordVariantsEn];
      assert.deepEqual(terms, subject.searches);
      for (const term of terms) {
        const key = term.toLowerCase();
        assert.ok(!searchTerms.has(key), `Overlapping Saudi service search: ${term}`);
        searchTerms.add(key);
      }
    }
  }
});

test("keyword/content matrix covers every service, problem, language, and conversion route", () => {
  const matrix = getRegionalSeoMatrix();
  const summary = getRegionalSeoMatrixSummary();
  assert.deepEqual(checkedInMatrix.summary, summary);
  assert.equal(checkedInMatrix.rows.length, matrix.length);
  assert.equal(summary.regions.length, 3);
  assert.equal(summary.englishUrls, summary.arabicUrls);
  assert.ok(summary.serviceRows > 0);
  assert.ok(summary.problemRows > 0);
  assert.equal(summary.conversionRows, summary.serviceRows);
  assert.equal(new Set(matrix.map((row) => `${row.region}:${row.intent}:${row.pathEn}`)).size, matrix.length);

  for (const region of ["sa", "syr", "uae"] as const) {
    const serviceSlugs = getRegionalSeoServices(region).map((service) => service.slug);
    const rows = matrix.filter((row) => row.region === region);
    for (const slug of serviceSlugs) {
      assert.ok(rows.some((row) => row.intent === "service" && row.serviceSlug === slug));
      assert.ok(rows.some((row) => row.intent === "conversion" && row.serviceSlug === slug));
    }
    for (const row of rows) {
      if (row.intent === "conversion") {
        assert.equal(row.pathEn, `/contact?region=${region}&service=${row.serviceSlug}`);
        assert.equal(row.pathAr, `/ar/contact?region=${region}&service=${row.serviceSlug}`);
      } else {
        assert.match(row.pathEn, new RegExp(`^/${region}/`));
        assert.match(row.pathAr, new RegExp(`^/${region}/ar/`));
      }
      assert.ok(row.keywordEn.trim());
      assert.ok(row.keywordAr.trim());
      const minimum = region !== "sa" && row.intent === "problem" ? 12 : 2;
      assert.ok(row.keywordVariantsEn.length >= minimum, row.pathEn);
      assert.ok(row.keywordVariantsAr.length >= minimum, row.pathAr);
      assert.ok(row.contentBrief.trim());
    }
  }
});

test("overlapping Saudi procurement and partner pages target different questions at existing URLs", () => {
  const issues = [
    ["administrative-law", "public-procurement-disputes", /before you bid/, /قبل تقديم العرض/],
    ["business-law", "government-tender-dispute", /bid your company submitted/, /بعد تقديمه/],
    ["administrative-law", "public-procurement-dispute", /bid excluded/, /استُبعد عرضك/],
    ["business-law", "shareholder-and-partner-dispute", /partner contributed/, /الأرباح/],
    ["companies-law", "shareholder-and-partner-disputes", /disputed vote/, /احتساب الأصوات/],
  ] as const;
  const rows = getRegionalSeoMatrix("sa");
  const terms = new Set<string>();
  for (const [service, issue, englishIntent, arabicIntent] of issues) {
    const row = rows.find(item => item.serviceSlug === service && item.slug === issue && item.intent === "problem")!;
    for (const lang of ["en", "ar"] as const) {
      const search = saudiMatterSearch("sa", service, issue, lang)!;
      const variants = lang === "en" ? row.keywordVariantsEn : row.keywordVariantsAr;
      assert.deepEqual(variants, [search.label, search.question]);
      assert.match(search.intro, lang === "en" ? englishIntent : arabicIntent);
      assert.ok(search.work);
      for (const term of variants) {
        assert.ok(!terms.has(term), term);
        terms.add(term);
      }
      assert.equal(saudiMatterSearch("syr", service, issue, lang), undefined);
      assert.equal(saudiMatterSearch("uae", service, issue, lang), undefined);
    }
  }
});
