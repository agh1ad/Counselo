import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  getLegalProblemLanguageAlternates,
  getLegalProblemPages,
  getLegalProblemPaths,
  getRelatedLegalProblemPages,
  getTopicalLegalProblemPages,
  legalProblemPath,
  LEGAL_PROBLEM_REDIRECTS,
} from "./legal-problem-pages.js";
import { getServicesForRegion } from "@workspace/api-zod";
import { SAUDI_MATTER_CONNECTIONS } from "./saudi-matter-connections.js";

test("reviewed Saudi matter links use existing bilingual destinations and add at most one next question", () => {
  const pages = getLegalProblemPages("sa");
  const byPath = new Map(pages.map(page => [page.parentServiceSlug + "/" + page.slug, page]));
  const rendered = readFileSync(new URL("../pages/legal-problem-detail.tsx", import.meta.url), "utf8");
  assert.match(rendered, /legalProblemPath\(region, isRTL \? "ar" : "en", matter.parentServiceSlug, matter.slug\)/);
  for (const [source, [practice, slug]] of Object.entries(SAUDI_MATTER_CONNECTIONS)) {
    const page = byPath.get(source);
    const target = byPath.get(practice + "/" + slug);
    assert.ok(page && target, `Dangling matter connection: ${source} → ${practice}/${slug}`);
    assert.notEqual(page, target);
    const links = getTopicalLegalProblemPages(page);
    assert.ok(links.includes(target), source);
    assert.equal(new Set(links).size, links.length, source);
    assert.ok(links.length <= 4, source);
    assert.ok(target.titleEn && target.titleAr, source);
  }
});

test("problem-page registry covers every served region and language", () => {
  for (const region of ["sa", "syr", "uae"] as const) {
    const pages = getLegalProblemPages(region);
    assert.ok(pages.length > 0, `${region} has no legal problem pages`);
    assert.ok(pages.every((page) => page.titleEn && page.titleAr && page.documentsEn.length > 0 && page.documentsAr.length > 0));
    assert.ok(pages.every((page) => page.overview.en.length > 120 && page.overview.ar.length > 120));
    assert.ok(pages.every((page) => page.heroSummary.en.length >= 80 && page.heroSummary.en.length <= 320));
    assert.ok(pages.every((page) => page.heroSummary.ar.length >= 70 && page.heroSummary.ar.length <= 320));
    assert.ok(pages.every((page) => page.atAGlance.en.length === 3 && page.atAGlance.ar.length === 3));
    assert.ok(pages.every((page) => page.keyQuestions.en.length >= 5 && page.keyQuestions.ar.length >= 5));
    assert.ok(pages.every((page) => page.deliverables.en.length >= 5 && page.process.en.length === 4 && page.process.ar.length === 4));
    assert.ok(pages.every((page) => page.experience.en.length > 120 && page.faqs.en.length >= 5 && page.faqs.ar.length >= 5));
    const minimum = region === "sa" ? 2 : 12;
    assert.ok(pages.every((page) => page.searchVariantsEn.length >= minimum && page.searchVariantsAr.length >= minimum));
    assert.ok(pages.every((page) => page.legalAccuracy.reviewedAt === "2026-09-05"));
    assert.ok(pages.every((page) => page.legalAccuracy.status === "framework-verified-matter-review-required"));
    assert.ok(pages.every((page) => page.legalAccuracy.checks.en.length === 3 && page.legalAccuracy.checks.ar.length === 3));
    assert.ok(pages.every((page) => page.legalAccuracy.intakeChecklist.en.length === 4 && page.legalAccuracy.intakeChecklist.ar.length === 4));
    assert.deepEqual(
      new Set(pages.map((page) => page.parentServiceSlug)),
      new Set(getServicesForRegion(region).filter(service => service.kind !== "priority-intake").map((service) => service.slug)),
      `${region} service catalogue is missing problem pages`,
    );
    for (const page of pages) {
      assert.equal(
        legalProblemPath(region, "en", page.parentServiceSlug, page.slug),
        `/${region}/services/${page.parentServiceSlug}/${page.slug}`,
      );
      assert.equal(
        legalProblemPath(region, "ar", page.parentServiceSlug, page.slug),
        `/${region}/ar/services/${page.parentServiceSlug}/${page.slug}`,
      );
    }
  }
});

test("problem template uses the approved experience layout without retired sections", () => {
  const template = readFileSync(new URL("../pages/legal-problem-detail.tsx", import.meta.url), "utf8");
  assert.match(template, /problemPageCopy\(page/);
  assert.match(template, /<ServiceExperience/);
  assert.match(template, /<ServiceContact/);
  assert.match(template, /citation.*sources.map/);
  assert.doesNotMatch(template, /service-anchor-link|problem-context|problem-process|problem-documents|problem-faq|FAQPage/);
});

test("every problem page preserves the legal-accuracy and engagement boundary", () => {
  const unsafeOutcomeClaims = /\b(?:we guarantee|guaranteed success|you will win|you are entitled to|will definitely recover)\b/i;
  for (const region of ["sa", "syr", "uae"] as const) {
    for (const page of getLegalProblemPages(region)) {
      const publicCopy = [
        page.overview.en,
        page.overview.ar,
        ...page.keyQuestions.en,
        ...page.keyQuestions.ar,
        ...page.deliverables.en,
        ...page.deliverables.ar,
        ...page.process.en.flatMap((step) => [step.title, step.desc]),
        ...page.process.ar.flatMap((step) => [step.title, step.desc]),
        ...page.faqs.en.flatMap((faq) => [faq.q, faq.a]),
        ...page.faqs.ar.flatMap((faq) => [faq.q, faq.a]),
        page.legalAccuracy.urgentWarning.en,
        page.legalAccuracy.urgentWarning.ar,
        page.legalAccuracy.engagementWarning.en,
        page.legalAccuracy.engagementWarning.ar,
      ].join(" ");
      assert.doesNotMatch(publicCopy, unsafeOutcomeClaims, `${region}/${page.parentServiceSlug}/${page.slug} contains an outcome guarantee`);
      assert.match(page.legalAccuracy.urgentWarning.en, /does not suspend or extend a deadline/i);
      assert.match(page.legalAccuracy.engagementWarning.en, /does not determine entitlement, liability, forum, deadline or outcome/i);
      assert.match(page.legalAccuracy.engagementWarning.en, /does not by itself create an engagement/i);
      assert.ok(page.deliverables.en.some((item) => /potentially applicable framework/i.test(item)));
      assert.ok(page.deliverables.en.some((item) => /within the agreed scope/i.test(item)));
    }
  }
});

test("legal-accuracy checks distinguish Saudi, Syrian and UAE jurisdiction risks", () => {
  const sa = getLegalProblemPages("sa")[0]?.legalAccuracy.checks.en.join(" ") ?? "";
  const syr = getLegalProblemPages("syr")[0]?.legalAccuracy.checks.en.join(" ") ?? "";
  const uae = getLegalProblemPages("uae")[0]?.legalAccuracy.checks.en.join(" ") ?? "";
  assert.match(sa, /nationality, residency, sector/i);
  assert.match(syr, /official publication/i);
  assert.match(uae, /DIFC or ADGM/i);
});

test("problem-page paths are unique and bilingual", () => {
  const paths = getLegalProblemPaths();
  assert.equal(new Set(paths).size, paths.length);
  assert.ok(paths.some((path) => path.startsWith("/uae/services/")));
  assert.ok(paths.some((path) => path.startsWith("/uae/ar/services/")));
  assert.ok(paths.some((path) => path.startsWith("/sa/services/")));
  assert.ok(paths.some((path) => path.startsWith("/syr/ar/services/")));
});

test("search-target refinements preserve published canonical problem paths", () => {
  const cases = [
    ["sa", "administrative-law", "Bid exclusion and tender-award challenge", "public-procurement-dispute"],
    ["sa", "contracts", "Power-of-attorney misuse, rejection or scope dispute", "power-of-attorney-drafting-and-authority-problem"],
    ["syr", "employment-law", "Correction of a work permit or labour record", "work-permit-or-employment-status-problem"],
    ["syr", "insurance-law", "Personal injury compensation for a non-traffic accident", "personal-injury-compensation-after-an-accident"],
  ] as const;
  for (const [region, service, title, slug] of cases) {
    const page = getLegalProblemPages(region, service).find((candidate) => candidate.titleEn === title);
    assert.equal(page?.slug, slug, `${region}/${service} changed the published slug for ${title}`);
  }
});

test("problem hreflang alternates only reference real reciprocal routes", () => {
  const paths = new Set(getLegalProblemPaths().map((path) => `https://counselo-legal.com${path}`));
  for (const region of ["sa", "syr", "uae"] as const) {
    for (const page of getLegalProblemPages(region)) {
      const alternates = getLegalProblemLanguageAlternates(page);
      assert.equal(alternates.length, 3);
      assert.equal(new Set(alternates.map((alternate) => alternate.hrefLang)).size, 3);
      assert.ok(alternates.some((alternate) => alternate.hrefLang === (region === "uae" ? "en-AE" : region === "sa" ? "en-SA" : "en-SY")));
      assert.ok(alternates.some((alternate) => alternate.hrefLang === (region === "uae" ? "ar-AE" : region === "sa" ? "ar-SA" : "ar-SY")));
      assert.equal(alternates.find(({ hrefLang }) => hrefLang === "x-default")?.href, alternates.find(({ hrefLang }) => hrefLang.startsWith("en-"))?.href);
      for (const alternate of alternates) {
        assert.ok(paths.has(alternate.href), `${page.region}/${page.slug} emits missing hreflang ${alternate.href}`);
      }
    }
  }
});

test("related-problem clusters distribute contextual inbound links across every sibling", () => {
  for (const region of ["sa", "syr", "uae"] as const) {
    for (const service of getServicesForRegion(region).filter(service => service.kind !== "priority-intake")) {
      const pages = getLegalProblemPages(region, service.slug);
      const inbound = new Map(pages.map((page) => [page.slug, 0]));
      for (const page of pages) {
        const related = getRelatedLegalProblemPages(page);
        assert.equal(related.length, Math.min(6, pages.length - 1));
        assert.equal(new Set(related.map((item) => item.slug)).size, related.length);
        assert.ok(related.every((item) => item.parentServiceSlug === service.slug && item.slug !== page.slug));
        for (const item of related) inbound.set(item.slug, (inbound.get(item.slug) ?? 0) + 1);
      }
      assert.ok([...inbound.values()].every((count) => count >= Math.min(4, pages.length - 1)), `${region}/${service.slug} has an under-linked problem page`);
    }
  }
});

test("problem inventories do not contain duplicate slugs or duplicate search targets", () => {
  for (const region of ["sa", "syr", "uae"] as const) {
    for (const service of getServicesForRegion(region).filter(service => service.kind !== "priority-intake")) {
      const pages = getLegalProblemPages(region, service.slug);
      assert.ok(pages.length > 0, `${region}/${service.slug} should expose specific legal-matter guidance`);
      assert.equal(new Set(pages.map((page) => page.slug)).size, pages.length, `${region}/${service.slug} has duplicate slugs`);
      const normalizedTitles = pages.map((page) => page.titleEn.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());
      assert.equal(new Set(normalizedTitles).size, normalizedTitles.length, `${region}/${service.slug} has duplicate English problem targets`);
      if (region === "sa") {
        for (const page of pages) {
          assert.ok(page.searchVariantsEn.some(variant => variant.endsWith("?")), page.slug);
          assert.ok(page.searchVariantsAr.some(variant => variant.endsWith("؟")), page.slug);
        }
        continue;
      }
      assert.ok(pages.every((page) => page.searchVariantsEn.some((variant) => variant.includes("lawyer"))), `${region}/${service.slug} is missing lawyer-intent variants`);
      assert.ok(pages.every((page) => page.searchVariantsEn.some((variant) => variant.includes("documents"))), `${region}/${service.slug} is missing document-intent variants`);
      assert.ok(pages.every((page) => page.searchVariantsEn.some((variant) => variant.includes("urgent"))), `${region}/${service.slug} is missing urgent-intent variants`);
    }
  }
});

test("consolidated UAE procedural URLs preserve language and resolve directly to their service", () => {
  const active = new Set(getLegalProblemPaths());
  assert.equal(Object.keys(LEGAL_PROBLEM_REDIRECTS).length, 264);
  for (const [from, to] of Object.entries(LEGAL_PROBLEM_REDIRECTS)) {
    assert.ok(!active.has(from), `${from} remains an indexable duplicate`);
    assert.equal(to, from.slice(0, from.lastIndexOf("/")));
    assert.ok(!LEGAL_PROBLEM_REDIRECTS[to], `${from} has a redirect chain`);
    assert.equal(from.includes("/ar/"), to.includes("/ar/"));
    assert.ok(getServicesForRegion("uae").some(service => to.endsWith(`/services/${service.slug}`)));
  }
});

test("Syria has jurisdiction-specific additions instead of an unchanged Saudi inventory", () => {
  const sa = new Set(getLegalProblemPages("sa").map((page) => `${page.parentServiceSlug}/${page.slug}`));
  const syria = getLegalProblemPages("syr").map((page) => `${page.parentServiceSlug}/${page.slug}`);
  assert.ok(syria.some((key) => !sa.has(key)), "Syria should include Syria-specific problem targets");
});

test("UAE problem titles stay tied to the service instead of using bare generic labels", () => {
  const attachment = getLegalProblemPages("uae", "enforcement-debt-recovery").find(page => page.slug === "service-suspension-and-asset-freezing-request");
  assert.equal(attachment?.titleEn, "Asset-freezing and precautionary-attachment request");
  assert.equal(attachment?.titleAr, "طلب تجميد الأصول والحجز التحفظي");
  const generic = /^(A missed notice, filing, objection or appeal deadline|Unclear allocation between federal|The need to preserve evidence)/i;
  for (const page of getLegalProblemPages("uae")) {
    assert.ok(!generic.test(page.titleEn) || page.titleEn.includes(page.serviceTitleEn), `Generic UAE title leaked into ${page.parentServiceSlug}: ${page.titleEn}`);
    assert.ok(page.overview.en.includes("UAE") || page.overview.en.includes("the UAE"), `${page.slug} is missing UAE context`);
  }
});

test("Syria titles describe the actual issue while preserving published URLs", () => {
  for (const [service, slug, title] of [
    ["employment-law", "sponsorship-transfer-dispute", "Changing employer and employment-record dispute"],
    ["employment-law", "visa-exit-and-re-entry-restriction-affecting-employment", "Travel and entry restrictions affecting employment"],
    ["enforcement", "service-suspension-and-asset-freezing-request", "Asset attachment and protective-measure request"],
    ["real-estate", "property-service-charge-and-maintenance-dispute", "Shared-building expenses and maintenance dispute"],
    ["business-law", "commercial-concealment-dispute", "Disputed business ownership and control"],
  ]) {
    const page = getLegalProblemPages("syr", service).find(page => page.slug === slug);
    assert.equal(page?.titleEn, title);
    assert.equal(page?.intentBriefTitle, title);
    assert.equal(page?.contentUpdatedAt, "2026-09-07");
  }
  assert.equal(getLegalProblemPages("sa", "employment-law").find(page => page.slug === "sponsorship-transfer-dispute")?.titleEn, "Sponsorship transfer dispute");
});

test("every region carries the cross-region lead-gap coverage set", () => {
  const requiredByRegion: Record<"sa" | "syr" | "uae", RegExp[]> = {
    sa: [
      /Legal notice and demand letter/i,
      /Power-of-attorney/i,
      /Document attestation/i,
      /Consumer refund/i,
      /Defective product/i,
      /Employment settlement/i,
      /residency or employment-status/i,
      /Bounced-cheque defence/i,
      /Traffic accident compensation/i,
      /Personal injury compensation/i,
      /Corporate-tax registration/i,
      /VAT invoice/i,
    ],
    syr: [
      /Legal notice and demand letter/i,
      /Power-of-attorney/i,
      /Document attestation/i,
      /Consumer refund/i,
      /Defective product/i,
      /Employment settlement/i,
      /residency or employment-status/i,
      /Bounced-cheque defence/i,
      /Traffic accident compensation/i,
      /Personal injury compensation/i,
      /Corporate-tax registration/i,
      /VAT invoice/i,
    ],
    uae: [
      /Divorce filing/i,
      /Child custody/i,
      /Alimony/i,
      /Dubai tenancy/i,
      /Wrongful termination/i,
      /End-of-service/i,
      /Bounced-cheque defence/i,
      /Corporate-tax registration/i,
      /Emirates ID/i,
      /Visa overstay/i,
    ],
  };
  for (const region of ["sa", "syr", "uae"] as const) {
    const titles = getLegalProblemPages(region).map((page) => page.titleEn);
    for (const pattern of requiredByRegion[region]) {
      assert.ok(titles.some((title) => pattern.test(title)), `${region} is missing lead-gap coverage: ${pattern}`);
    }
  }
});
