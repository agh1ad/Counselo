import { saudiServiceExample } from "./saudi-service-examples";
import { saudiMatterSearch } from "./saudi-matter-search";
import assert from "node:assert/strict";
import test from "node:test";
import { getServicesForRegion } from "@workspace/api-zod/browser";
import { getLegalProblemPages } from "./legal-problem-pages";
import { saudiServiceBrief } from "./saudi-service-briefs";
import { servicePageCopy } from "./experience-page-copy";
import { serviceSearchCopy } from "./search-intent-copy";
import { saudiServiceSearch } from "./saudi-service-search";

test("every registered Saudi practice has equivalent bilingual review guidance", () => {
  for (const service of getServicesForRegion("sa").filter(item => item.kind !== "priority-intake")) {
    const ar = saudiServiceBrief("sa", service.slug, "ar");
    const en = saudiServiceBrief("sa", service.slug, "en");
    assert.ok(ar && en, `Missing Saudi practice: ${service.slug}`);
    assert.equal(ar.intro, saudiServiceSearch(service.slug, "ar")?.intro);
    assert.equal(en.intro, saudiServiceSearch(service.slug, "en")?.intro);
    assert.deepEqual(ar.choices.map(item => item.path), en.choices.map(item => item.path), service.slug);
  }
});

test("the medical page shows patient records and representation in its introduction and retains the priced search snippet", () => {
  for (const language of ["ar", "en"] as const) {
    const slug = "medical-malpractice";
    const meta = serviceSearchCopy(slug, "sa", language)!;
    const hero = servicePageCopy("sa", slug, language, []).hero;
    assert.equal(hero, meta.summary);
    assert.equal(hero, saudiServiceBrief("sa", slug, language)?.intro);
    assert.match(hero, language === "ar" ? /ملفك الطبي.*شكوى.*نمثّلك/ : /treatment records.*complaint.*represent you/);
    assert.doesNotMatch(hero, /500|مجان|\bfree\b/i);
    assert.match(meta.description, /500/);
  }
});

test("Saudi review choices resolve to registered service or problem owners", () => {
  const services = getServicesForRegion("sa");
  const owners = new Set([
    ...services.map(service => service.slug),
    ...getLegalProblemPages("sa").map(problem => `${problem.parentServiceSlug}/${problem.slug}`),
  ]);
  for (const service of services) for (const language of ["ar", "en"] as const) {
    for (const choice of saudiServiceBrief("sa", service.slug, language)?.choices ?? []) {
      assert.ok(owners.has(choice.path), `Unregistered choice: ${choice.path}`);
    }
  }
});

test("Saudi briefs do not appear on another jurisdiction or replace urgent intake", () => {
  for (const service of getServicesForRegion("sa")) {
    assert.equal(saudiServiceBrief("syr", service.slug, "ar"), undefined);
    assert.equal(saudiServiceBrief("uae", service.slug, "en"), undefined);
  }
  assert.equal(saudiServiceBrief("sa", "urgent-legal-assistance", "en"), undefined);
});

test("Saudi examples lead to published bilingual matters and remain jurisdiction specific", () => {
  const labels = new Set<string>();
  for (const service of ["insurance-law", "contracts", "employment-law", "medical-malpractice", "banking-finance", "enforcement"]) {
    const pages = getLegalProblemPages("sa", service);
    for (const lang of ["ar", "en"] as const) {
      const item = saudiServiceExample("sa", service, lang)!;
      assert.ok(pages.some(page => page.slug === item.slug), service);
      assert.equal(item.slug, saudiServiceExample("sa", service, "en")?.slug);
      assert.equal(labels.has(item.link), false);
      labels.add(item.link);
      assert.equal(saudiServiceExample("syr", service, lang), undefined);
      assert.equal(saudiServiceExample("uae", service, lang), undefined);
      const copy = serviceSearchCopy(service, "sa", lang)!;
      assert.notEqual(copy.summary, copy.description);
      assert.equal(servicePageCopy("sa", service, lang, []).hero, copy.summary);
    }
  }
  for (const lang of ["ar", "en"] as const) {
    const matter = saudiMatterSearch("sa", "enforcement", "unpaid-invoices-and-payment-claims", lang)!;
    assert.match(matter.label, lang === "ar" ? /فواتير/ : /Unpaid invoice lawyer/);
    assert.ok(getLegalProblemPages("sa").some(page => page.parentServiceSlug + "/" + page.slug === matter.next));
  }
});

test("Saudi medical guidance distinguishes missing records from a delayed result", () => {
  const service = "medical-malpractice";
  const pages = getLegalProblemPages("sa", service);
  for (const lang of ["ar", "en"] as const) {
    const item = saudiServiceExample("sa", service, lang)!;
    assert.equal(item.slug, "medical-record-access-dispute");
    assert.ok(item.followUp);
    assert.equal(item.followUp.slug, "misdiagnosis-and-delayed-diagnosis");
    assert.ok(pages.some(page => page.slug === item.followUp?.slug));
    assert.match(item.followUp.detail, lang === "ar" ? /الخبير الطبي/ : /medical expert/);
  }
  assert.equal(saudiServiceExample("sa", "enforcement", "en")?.followUp, undefined);
});

test("Saudi pre-signature review and both employment routes have distinct bilingual guidance", () => {
  for (const lang of ["ar", "en"] as const) {
    const supply = saudiServiceExample("sa", "contracts", lang)!;
    const employment = saudiServiceExample("sa", "employment-law", lang)!;
    assert.equal(supply.slug, "contract-drafting-and-review");
    assert.match(supply.detail, lang === "ar" ? /أمر الشراء/ : /purchase order/);
    assert.equal(employment.slug, "employment-settlement-and-final-dues-calculation");
    assert.match(employment.detail, lang === "ar" ? /سجل الإجازات/ : /leave record/);
    assert.ok(employment.followUp);
    assert.equal(employment.followUp.slug, "delayed-or-unpaid-salary");
    const salary = employment.followUp;
    assert.ok(getLegalProblemPages("sa", "employment-law").some(page => page.slug === salary.slug));
    assert.match(salary.detail, lang === "ar" ? /لكل شهر/ : /each month/);
  }
});
