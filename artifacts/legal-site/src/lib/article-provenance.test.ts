import assert from "node:assert/strict";
import test from "node:test";
import { articleJurisdictionLabel, articleLegalReviewFields, articleProvenanceSchema, assignArticleProvenance, confirmedArticleReviewDate, localizeArticleProvenanceUrl } from "@workspace/api-zod";

test("supplied blank-signature commentary retains supervision and quotation credit without inventing an author", () => {
  const credited = assignArticleProvenance({
    titleAr: "التوقيع على بياض",
    bodyAr: "<p>اقتباس تاريخي للسنهوري</p><p>باشراف المحامون بغدادي</p><p>Baghdadilaw.co</p>",
  });
  assert.equal(credited.primaryAuthorName, "CounselO Legal Team");
  assert.match(credited.contentMethodology, /supervision credit.*Baghdadi/);
  assert.match(credited.contentMethodologyAr, /السنهوري/);
  assert.match(credited.contentMethodology, /does not establish.*current legal review/);
  const uncredited = assignArticleProvenance({ titleAr: "التوقيع على بياض", bodyAr: "<p>شرح مختصر دون نسبة إشراف</p>" });
  assert.doesNotMatch(uncredited.contentMethodology, /supervision credit/);
});

test("articles default to safe professional commentary", () => {
  const provenance = assignArticleProvenance({
    titleEn: "Real estate dispute in Saudi Arabia",
    excerptEn: "A practical guide to Saudi property disputes and official remedies.",
    categoryEn: "Real Estate Law",
    date: "2025-01-10",
  });
  assert.equal(provenance.contentType, "professional-commentary");
  assert.equal(provenance.jurisdiction, undefined);
  assert.equal(provenance.primaryAuthorName, "CounselO Legal Team");
  assert.equal(provenance.primaryAuthorNameAr, "فريق كاونسلو");
  const { author, publisher } = articleProvenanceSchema(provenance, "https://counselo-legal.com/blog/ar/example", "ar");
  assert.equal(author["@id"], publisher["@id"]);
  assert.equal(author.name, publisher.name);
  assert.equal(author.alternateName, provenance.primaryAuthorNameAr);
  assert.equal(provenance.legalReviewerName, "Omar Al-Baghdadi");
  assert.equal(provenance.legalReviewerNameAr, "عمر البغدادي");
  assert.equal(provenance.primaryAuthorUrl, "/about");
  assert.equal(assignArticleProvenance({ titleAr: "اختصاص قضائي" }, "ar").primaryAuthorUrl, "/ar/about");
  assert.equal(provenance.lastSubstantiveReviewAt, "");
  assert.equal(provenance.legalReviewerUrl, "");
  assert.equal(provenance.sources.length, 0);
  assert.ok(provenance.correctionUrl.includes("article-correction"));
});

test("only a valid named review of the current version counts as a legal review", () => {
  const review = articleLegalReviewFields("2026-08-08");
  assert.equal(confirmedArticleReviewDate(review), "2026-08-08");
  assert.equal(confirmedArticleReviewDate(review, "2026-08-09"), undefined);
  assert.equal(confirmedArticleReviewDate({ ...review, legalReviewerUrl: "/sa/about" }), undefined);
  assert.equal(confirmedArticleReviewDate(articleLegalReviewFields("2026-02-30")), undefined);
});

test("legal guidance requires an explicit content type", () => {
  const provenance = assignArticleProvenance({
    contentType: "legal-guidance",
    titleEn: "Real estate dispute in Saudi Arabia",
    relatedServiceSlugs: ["real-estate"],
    date: "2025-01-10",
  });
  assert.equal(provenance.jurisdiction, "sa");
  assert.equal(provenance.sources[0]?.href, "https://rega.gov.sa/");
  assert.equal(provenance.legalReviewerName, "Omar Al-Baghdadi");
});

test("provenance assigns jurisdiction-specific sources and labels", () => {
  const provenance = assignArticleProvenance({
    contentType: "legal-guidance",
    titleEn: "UAE commercial contracts",
    excerptEn: "A guide to commercial contracts in Dubai and Abu Dhabi.",
    categoryEn: "Commercial Law",
    date: "2026-08-08",
  });
  assert.equal(provenance.jurisdiction, "uae");
  assert.equal(articleJurisdictionLabel(provenance.jurisdiction!, false), "United Arab Emirates");
  assert.equal(articleJurisdictionLabel(provenance.jurisdiction!, true), "الإمارات العربية المتحدة");
  assert.ok(provenance.sources.some((source) => source.href.includes("uaelegislation.gov.ae")));
});

test("Saudi topic sources are selected by exact related service slug", () => {
  const intellectualProperty = assignArticleProvenance({
    contentType: "legal-guidance",
    titleEn: "Intellectual property registration in Saudi Arabia",
    relatedServiceSlugs: ["intellectual-property"],
  });
  const realEstate = assignArticleProvenance({
    contentType: "legal-guidance",
    titleEn: "Real estate disputes in Saudi Arabia",
    relatedServiceSlugs: ["real-estate"],
  });
  assert.equal(intellectualProperty.sources[0]?.href, "https://www.saip.gov.sa/");
  assert.equal(realEstate.sources[0]?.href, "https://rega.gov.sa/");
});

test("Syria topic sources are selected by exact related service slug", () => {
  const intellectualProperty = assignArticleProvenance({
    contentType: "legal-guidance",
    titleEn: "Trademark registration in Syria",
    relatedServiceSlugs: ["intellectual-property"],
  });
  const realEstate = assignArticleProvenance({
    contentType: "legal-guidance",
    titleEn: "Property title registration in Syria",
    relatedServiceSlugs: ["real-estate"],
  });
  assert.equal(intellectualProperty.sources[0]?.href, "https://www.parliament.gov.sy/");
  assert.equal(realEstate.sources[0]?.href, "https://www.parliament.gov.sy/");
  assert.notEqual(intellectualProperty.sources[0]?.href, "https://moj.gov.sy/");
});

test("legacy provenance links follow the article jurisdiction and language", () => {
  assert.equal(localizeArticleProvenanceUrl("/about", "uae", "ar", "profile"), "/ar/about");
  assert.equal(
    localizeArticleProvenanceUrl("/contact?subject=article-correction", "syr", "en", "correction"),
    "/contact?subject=article-correction",
  );
  assert.equal(
    localizeArticleProvenanceUrl("https://counselo-legal.com/syr/ar/about#team-office", "syr", "en", "profile"),
    "/about#team-office",
  );
  assert.equal(
    localizeArticleProvenanceUrl("https://example.com/independent-author", "sa", "ar", "profile"),
    "https://example.com/independent-author",
  );
});
