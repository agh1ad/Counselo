import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { containsPublishingPlaceholder, hasQualityBilingualBlogContent } from "@workspace/api-zod";
import { repairPublicBlogPost } from "./public-blog-repairs.js";

test("repairs the verified contract-interpretation placeholder article", () => {
  const post = repairPublicBlogPost({
    slug: "contract-interpretation-syrian-courts",
    titleEn: "Contract Interpretation Before Syrian Courts",
    titleAr: "تفسير العقود أمام القضاء السوري",
    excerptEn: "How Syrian courts interpret disputed contract wording.",
    excerptAr: "كيف تفسر المحاكم السورية عبارات العقد المتنازع عليها.",
    seoTitleEn: "Contract Interpretation Before Syrian Courts",
    seoTitleAr: "تفسير العقود أمام القضاء السوري",
    seoDescriptionEn: "A practical review of contract interpretation rules, evidence, good faith and commercial custom before Syrian courts.",
    seoDescriptionAr: "مراجعة عملية لقواعد تفسير العقود والأدلة وحسن النية والعرف التجاري أمام المحاكم السورية.",
    bodyEn: "English legal text. English legal text.",
    bodyAr: "مقال عربي مستقل وكامل عن قواعد تفسير العقود أمام القضاء السوري والأدلة التي يعتمدها القاضي.",
    contentEn: [],
    contentAr: [],
  });
  assert.equal(containsPublishingPlaceholder(post.bodyEn), false);
  assert.match(post.bodyEn ?? "", /parties’ true common intention/);
  assert.equal(post.seoTitleEn, "Contract Interpretation Before Syrian Courts");
  assert.equal(hasQualityBilingualBlogContent(post), true);
});

test("disambiguates the verified duplicate Arabic contractual-liability title", () => {
  const post = repairPublicBlogPost({
    slug: "contractual-liability-in-commercial-transactions",
    seoTitleAr: "المسؤولية العقدية في المعاملات التجارية",
  });
  assert.equal(post.seoTitleAr, "المسؤولية العقدية في المعاملات التجارية: دليل عملي");
});

test("gives the duplicate liability article its own bilingual evidence intent without changing its URL", () => {
  const input = JSON.parse(readFileSync(new URL("./__fixtures__/legacy-liability-article.json", import.meta.url), "utf8"));
  const fixed = repairPublicBlogPost(input);
  assert.equal(fixed.slug, input.slug);
  assert.match(fixed.titleEn, /Proving Commercial Contract Breach/);
  assert.match(fixed.titleAr, /إثبات الإخلال/);
  assert.match(fixed.bodyEn, /not automatically net lost profit/);
  assert.match(fixed.bodyAr, /ليس تلقائياً صافي الربح الفائت/);
  assert.match(fixed.bodyEn, /href="\/contact\?region=sa"/);
  assert.match(fixed.bodyAr, /href="\/ar\/contact\?region=sa"/);
  assert.deepEqual(repairPublicBlogPost(fixed), fixed);
});

test("full-body legacy repairs preserve later substantive CMS edits", () => {
  for (const slug of ["almswwlyh-alaqdyh-fy-almaamlat-altjaryh", "contract-interpretation-syrian-courts"]) {
    const post = { slug, titleEn: "Author’s revised guide", titleAr: "الدليل المعدل", bodyEn: "<p>A later substantive article written in the CMS.</p>", bodyAr: "<p>مقال لاحق مستقل كتبه المؤلف في نظام النشر.</p>" };
    const fixed = repairPublicBlogPost(post);
    assert.equal(fixed.bodyEn, post.bodyEn);
    assert.equal(fixed.bodyAr, post.bodyAr);
    assert.equal(fixed.titleEn, post.titleEn);
  }
});

test("bibliography links become crawlable without nesting an existing anchor", () => {
  const url = "https://www.wipo.int/wipolex/ar/legislation/details/10917";
  const result = repairPublicBlogPost({ slug: "unrelated-bibliography", bodyEn: `<p>Source: ${url}</p><p><a href="${url}">${url}</a></p>` });
  assert.equal((result.bodyEn.match(/<a href=/g) ?? []).length, 2);
  assert.doesNotMatch(result.bodyEn, /<a[^>]*><a/);
  assert.deepEqual(repairPublicBlogPost(result), result);
});


test("summary repairs complete legacy snippets and preserve later field edits", () => {
  const input = { slug: "Penalty-clause-in-saudi", excerptEn: "A penalty clause is not merely an additional contract term.", excerptAr: "الشرط الجزائي ليس مجرد بند إضافي في العقد" };
  const fixed = repairPublicBlogPost(input);
  assert.match(fixed.excerptEn, /judicial adjustment/);
  assert.match(fixed.excerptAr, /التعديل القضائي/);
  assert.deepEqual(repairPublicBlogPost(fixed), fixed);
  const authored = { ...input, excerptEn: "An updated author-written summary.", excerptAr: "ملخص جديد كتبه المؤلف." };
  assert.equal(repairPublicBlogPost(authored).excerptEn, authored.excerptEn);
  assert.equal(repairPublicBlogPost(authored).excerptAr, authored.excerptAr);
  const title = { slug: "contractual-liability-in-commercial-transactions", seoTitleAr: "عنوان جديد كتبه المؤلف" };
  assert.equal(repairPublicBlogPost(title).seoTitleAr, title.seoTitleAr);
});

test("legacy CMS brands normalize in published copy while names, evidence and consultation products retain their meaning", () => {
  const stored = {
    slug: "unchanged-article-id",
    titleAr: "مقال من كاونسلو للاستشارات القانونية",
    bodyAr: '<p>نشرته كاونسلو القانونية.</p><blockquote>كاونسلو القانونية</blockquote><a href="/archive/old">فريق كاونسلو&nbsp;للاستشارات القانونية</a>',
    bodyEn: "<p><strong>CounselO Legal Consultancy</strong></p><p>Prepared by: CounselO Legal Consulting Team</p><p>Prepared by: CounselO Legal Consultancy Team</p><p>CounselO Legal consultation fees</p>",
    seoTitleAr: "العقود | كاونسلو القانونية",
    contentMethodologyAr: "راجعت كاونسلو للاستشارات القانونية النص.",
    primaryAuthorName: "Al-Baghdadi Law Firm", primaryAuthorNameAr: "البغدادي للمحاماة", primaryAuthorUrl: "https://www.baghdadilaw.co/",
  };
  const result = repairPublicBlogPost(stored);
  assert.equal(result.titleAr, "مقال من كاونسلو");
  assert.equal(result.bodyAr, '<p>نشرته كاونسلو.</p><blockquote>كاونسلو القانونية</blockquote><a href="/archive/old">فريق كاونسلو</a>');
  assert.equal(result.bodyEn, "<p><strong>CounselO Legal</strong></p><p>Prepared by: CounselO Legal Team</p><p>Prepared by: CounselO Legal Team</p><p>CounselO Legal consultation fees</p>");
  assert.equal(result.seoTitleAr, "العقود | كاونسلو");
  assert.equal(result.contentMethodologyAr, "راجعت كاونسلو النص.");
  assert.equal(result.primaryAuthorNameAr, stored.primaryAuthorNameAr);
  assert.equal(result.primaryAuthorUrl, stored.primaryAuthorUrl);
  assert.equal(result.slug, stored.slug);
  assert.deepEqual(repairPublicBlogPost(result), result);
  assert.equal(stored.titleAr, "مقال من كاونسلو للاستشارات القانونية");
});

test("stored editorial links resolve directly without changing office profiles or external links", () => {
  const article = repairPublicBlogPost({
    slug: "existing-article",
    bodyEn: '<a href="https://counselo-legal.com/syr/">Services</a> <a href="/sa/about/abdullah-al-anzi">Profile</a>',
    bodyAr: '<a href="/syr/ar/contact?service=contracts&amp;utm_source=blog">تواصل</a> <a href="https://example.com/syr/ar/about">مصدر</a>',
  });
  assert.equal(article.bodyEn, '<a href="/syr/services">Services</a> <a href="/sa/about/abdullah-al-anzi">Profile</a>');
  assert.equal(article.bodyAr, '<a href="/ar/contact?service=contracts&amp;utm_source=blog&amp;region=syr">تواصل</a> <a href="https://example.com/syr/ar/about">مصدر</a>');
});

test("CMS policy links reach the matching section and language directly", () => {
  const article = repairPublicBlogPost({
    slug: "existing-policy-references",
    bodyEn: '<a href="/sa/terms-of-service?utm_source=article">Terms</a> <a href="https://example.com/privacy-policy">Source</a>',
    bodyAr: '<a href="https://counselo-legal.com/syr/ar/privacy-policy">الخصوصية</a>',
  });
  assert.equal(article.bodyEn, '<a href="/privacy-and-terms?utm_source=article#terms">Terms</a> <a href="https://example.com/privacy-policy">Source</a>');
  assert.equal(article.bodyAr, '<a href="/ar/privacy-and-terms#privacy">الخصوصية</a>');
});

test("published English references use the corresponding English editions without changing intentional language links", () => {
  const cases = [
    ["saudi-cassation-judicial-costs-payment-deadline", "/blog/ar/khta-shkly-wahd-qd-yghlq-bab-alastynaf-balkaml", "One procedural error may close the door to appeal entirely", "/blog/en/khta-shkly-wahd-qd-yghlq-bab-alastynaf-balkaml"],
    ["saudi-franchise-online-orders-territorial-exclusivity", "/ar/our-work/dlyl-alamtyaz-altjary-fy-alsawdyh", "Saudi Franchise Guide", "/our-work/dlyl-alamtyaz-altjary-fy-alsawdyh"],
    ["saudi-medical-malpractice-insurance-defense-costs", "/sa/ar/services/medical-malpractice/medical-negligence-claims", "request a written consultation from CounselO Legal", "/sa/services/medical-malpractice/medical-negligence-claims"],
    ["hl-shml-thdyth-rswm-alarady-albyda-ardk-fy-alryad-thlath-khtwat-qbl-3-dysmbr", "/ar/our-work/nzaa-aqary-hyn-ykwn-dbt-ntaq-alaltzam-aqwa-mn-alinkar", "study of a real estate dispute concerning part of a parent property", "/our-work/nzaa-aqary-hyn-ykwn-dbt-ntaq-alaltzam-aqwa-mn-alinkar"],
    ["hl-shml-thdyth-rswm-alarady-albyda-ardk-fy-alryad-thlath-khtwat-qbl-3-dysmbr", "/sa/ar/contact", "contact the CounselO Legal team in Saudi Arabia", "/contact"],
    ["commercial-claim-readiness-saudi-arabia", "/ar/our-work/darsh-qdyh-qbl-alnzaa", "pre-litigation review of a claim for labor-supply receivables", "/our-work/darsh-qdyh-qbl-alnzaa"],
    ["commercial-claim-readiness-saudi-arabia", "/ar/contact", "Contact CounselO Legal’s team in Saudi Arabia", "/contact"],
  ];
  const suffix = "?source=article&amp;ref=1#example";
  for (const [slug, path, label, destination] of cases) {
    const link = (url: string, text: string, attrs = "") => `<a target="_blank" href="${url}${suffix}"${attrs}>${text}</a>`;
    const canonicalAr = path.replace("/sa/ar/contact", "/ar/contact");
    const untouched = link(canonicalAr, "Read in Arabic") + link(canonicalAr, label, ' hreflang="ar"') + link("https://example.org" + path, label);
    const repaired = repairPublicBlogPost({ slug, bodyEn: link("https://counselo-legal.com" + path, label) + untouched, bodyAr: link(canonicalAr, "النسخة العربية") });
    assert.equal(repaired.bodyEn, link(destination, label) + untouched);
    assert.equal(repaired.bodyAr, link(canonicalAr, "النسخة العربية"));
    assert.deepEqual(repairPublicBlogPost(repaired), repaired);
  }
});

test("legacy URL-shaped CMS titles use the article heading in public discovery and HTML", () => {
  const row = { slug: "contracts", titleEn: "Syrian contracts", titleAr: "العقود السورية",
    seoTitleEn: "/blog/contracts", seoTitleAr: "/blog/العقود", };
  const publicRecord = repairPublicBlogPost(row);
  assert.equal(publicRecord.seoTitleEn, row.titleEn);
  assert.equal(publicRecord.seoTitleAr, row.titleAr);
  assert.equal(row.seoTitleAr, "/blog/العقود");
  assert.equal(repairPublicBlogPost({ ...row, seoTitleEn: "A specific editorial title" }).seoTitleEn, "A specific editorial title");
});

test("short Saudi search titles leave article headlines and later CMS edits intact", () => {
  const ar = { slug: "e-contracts-legal-validity-saudi-arabia", titleAr: "العقود الإلكترونية", seoTitleAr: "حجية العقود الإلكترونية في السعودية | طرق الإثبات أمام القضاء" };
  const en = { slug: "almswwlyh-alaqdyh-fy-almaamlat-altjaryh", titleEn: "Proving Commercial Contract Breach and Loss in Saudi Arabia", seoTitleEn: "" };
  const a = repairPublicBlogPost(ar);
  const b = repairPublicBlogPost(en);
  assert.equal(a.titleAr, ar.titleAr);
  assert.equal(b.titleEn, en.titleEn);
  assert.equal(a.seoTitleAr, "حجية العقود الإلكترونية في السعودية وطرق إثباتها");
  assert.equal(b.seoTitleEn, "Proving Contract Breach and Loss in Saudi Arabia");
  assert.ok((a.seoTitleAr + " | كاونسلو").length < 70);
  assert.ok((b.seoTitleEn + " | CounselO Legal").length < 70);
  assert.equal(repairPublicBlogPost({ ...ar, seoTitleAr: "عنوان محرر" }).seoTitleAr, "عنوان محرر");
  assert.equal(repairPublicBlogPost({ ...en, seoTitleEn: "Revised title" }).seoTitleEn, "Revised title");
  assert.equal(repairPublicBlogPost({ ...ar, slug: "other-article" }).seoTitleAr, ar.seoTitleAr);
});
