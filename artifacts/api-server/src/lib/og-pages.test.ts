import assert from "node:assert/strict";
import test from "node:test";
import type { BlogPost } from "@workspace/db";
import {
  ABDULLAH_PROFILE_PATHS,
  OMAR_ABDULLAH_PROFILE_PATHS,
  BLOG_REVIEWER_ATTRIBUTION,
  BLOG_SOCIAL_IMAGE,
  COUNSELO_ENTITY_IDS,
  ENTITY_BASE_URL,
  OMAR_OFFICIAL_PROFILE_URL,
  articleAuthorFields,
  articleLegalReviewFields,
  blogPath,
} from "@workspace/api-zod";

// Importing the production route module also initializes the lazy database
// pool. No connection is made by this pure renderer test, but the module still
// requires a syntactically valid URL at startup.
process.env.DATABASE_URL ??= "postgresql://test:test@127.0.0.1:5432/counselo_renderer_test";
const { buildDynamicBlogHtml, buildDynamicBlogIndex } = await import("../og-pages.js");

const FUTURE_SLUG = "future-post-published-after-the-last-deployment";

const futurePost = {
  id: 999_999,
  slug: FUTURE_SLUG,
  date: "2035-01-15",
  categoryEn: "Contracts",
  categoryAr: "العقود",
  readTime: 6,
  titleEn: "A Future Contract Article Published Without a Rebuild",
  titleAr: "مقال مستقبلي عن العقود يُنشر دون إعادة بناء الموقع",
  excerptEn: "This synthetic future article proves that database publications receive complete social metadata without being part of the prerender inventory.",
  excerptAr: "يثبت هذا المقال المستقبلي التجريبي أن المنشورات الجديدة تحصل على بيانات المشاركة كاملة دون أن تكون ضمن قائمة البناء المسبق.",
  seoTitleEn: "Future Contract Article Without a Rebuild",
  seoTitleAr: "مقال عقود مستقبلي دون إعادة بناء",
  seoDescriptionEn: "A future database post must receive its canonical URL, reviewer attribution, and large social image dynamically on its first request.",
  seoDescriptionAr: "يجب أن يحصل أي مقال مستقبلي من قاعدة البيانات على رابطه الأساسي واسم المراجع وصورة المشاركة ديناميكيًا من أول طلب.",
  bodyEn: "<p>Complete English article content.</p>",
  bodyAr: "<p>محتوى المقال العربي الكامل.</p>",
  contentEn: [],
  contentAr: [],
  relatedServiceSlugs: [],
  relatedBlogSlugs: [],
  relatedWorkSlugs: [],
  contentType: "professional-commentary",
  aiLinksAssignedAt: null,
  primaryAuthorName: "CounselO Legal Team",
  primaryAuthorNameAr: "فريق كاونسلو",
  primaryAuthorUrl: "/sa/about",
  legalReviewerName: "stale value that must not control attribution",
  legalReviewerNameAr: "قيمة قديمة يجب ألا تتحكم في اسم المراجع",
  legalReviewerUrl: "/sa/about",
  jurisdiction: "sa",
  applicableLaw: "",
  applicableLawAr: "",
  sources: [],
  keyLegalUpdateNote: "",
  keyLegalUpdateNoteAr: "",
  contentMethodology: "",
  contentMethodologyAr: "",
  lastSubstantiveReviewAt: "2035-01-15",
  correctionUrl: "/sa/contact?subject=article-correction",
  published: true,
  createdAt: new Date("2035-01-15T00:00:00.000Z"),
  updatedAt: new Date("2035-01-15T00:00:00.000Z"),
} satisfies BlogPost;

const shell = "<!doctype html><html><head><!--app-head--></head><body><div id=\"root\"></div></body></html>";

test("dynamic article index and detail share the visible Legal Library hierarchy in both languages", () => {
  const schemas = (html: string) => [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
  for (const language of ["en", "ar"] as const) {
    const home = `https://counselo-legal.com${language === "ar" ? "/ar" : "/"}`;
    const index = `https://counselo-legal.com${language === "ar" ? "/blog/ar" : "/blog"}`;
    const indexHtml = buildDynamicBlogIndex([], language, shell);
    const heading = language === "ar" ? "مقالات قانونية وأدلة عملية" : "Legal articles and practical guides";
    const brand = language === "ar" ? "كاونسلو" : "CounselO Legal";
    assert.ok(indexHtml.includes(`<title data-rh="true">${heading} | ${brand}</title>`));
    assert.ok(indexHtml.includes(`<h1>${heading}</h1>`));
    assert.ok(indexHtml.includes(`<meta property="og:image:alt" content="${heading} | ${brand}" data-rh="true">`));
    assert.ok(indexHtml.includes(`<meta name="twitter:image:alt" content="${heading} | ${brand}" data-rh="true">`));
    const collectionGraph = schemas(indexHtml);
    const collection = collectionGraph.find(item => item["@type"]?.includes("CollectionPage"));
    assert.equal(collection.description, language === "ar"
      ? "منصة كاونسلو المشتركة لمقالات قانونية وأدلة عملية حول قوانين السعودية وسوريا والإمارات، مع تحديد الاختصاص القانوني لكل مقال بوضوح."
      : "CounselO Legal's shared publication for legal articles and guides covering Saudi, Syrian and UAE law, with each article's jurisdiction clearly identified.");
    const library = "https://counselo-legal.com" + (language === "ar" ? "/ar" : "") + "/legal-library";
    assert.equal(collection.isPartOf["@id"], library + "#webpage");
    assert.deepEqual(collectionGraph.find(item => item["@type"] === "BreadcrumbList").itemListElement.map((item: { item: string }) => item.item), [home, library, index]);
    const articleHtml = buildDynamicBlogHtml(futurePost, language, shell);
    const articleTitle = language === "ar" ? futurePost.titleAr : futurePost.titleEn;
    assert.ok(articleHtml.includes(`<span aria-current="page">${articleTitle}</span>`));
    assert.ok(articleHtml.includes(`<a href="${new URL(library).pathname}">`));
    assert.ok(articleHtml.includes(`<a href="${new URL(index).pathname}">`));
    // React retires the complete previous page head on in-app navigation.
    for (const html of [indexHtml, articleHtml]) {
      const tags: string[] = html.match(/<(?:meta (?:name|property)="[^"]+"|link rel="(?:canonical|alternate)"|script type="application\/ld\+json"|title)[^>]*>/g) ?? [];
      assert.ok(tags.length > 10);
      assert.ok(tags.every(tag => tag.includes('data-rh="true"')));
      assert.doesNotMatch(html, /<script[^>]*data-rh[^>]*>window\.__SSR_/);
    }
    const articleGraph = schemas(articleHtml);
    const article = articleGraph.find(item => item["@type"] === "Article");
    assert.equal(article.author["@id"], article.publisher["@id"]);
    assert.equal(article.author.name, article.publisher.name);
    assert.equal(article.isPartOf["@id"], collection["@id"]);
    assert.deepEqual(articleGraph.find(item => item["@type"] === "BreadcrumbList").itemListElement.map((item: { item: string }) => item.item), [home, library, index, `https://counselo-legal.com${blogPath(FUTURE_SLUG, language)}`]);
  }
});

test("an editorial correction reports modification without inventing professional approval", () => {
  const html = buildDynamicBlogHtml({ ...futurePost, slug: "alsnd-lamr-kadah-dman-mta-ythwl-ala-khtr-tnfydhy", date: "2026-08-20", updatedAt: new Date("2026-08-20"), lastSubstantiveReviewAt: "2026-08-20" }, "en", shell);
  assert.match(html, /Content updated: 2026-12-01/);
  assert.match(html, /Legal leadership/);
  assert.doesNotMatch(html, /name="reviewed-by"|"reviewedBy"|legal article reviewed by/);
});

test("a later CMS edit is not backdated by a historical correction", () => {
  const html = buildDynamicBlogHtml({ ...futurePost, slug: "alsnd-lamr-kadah-dman-mta-ythwl-ala-khtr-tnfydhy" }, "en", shell);
  assert.match(html, /Content updated: 2035-01-15/);
  assert.match(html, /"dateModified":"2035-01-15/);
  assert.match(html, /<nav aria-label="Related reading">/);
  assert.match(html, /href="\/blog\/en\/almswwlyh-alaqdyh-fy-almaamlat-altjaryh"/);
});

for (const language of ["en", "ar"] as const) {
  test(`future ${language} posts receive a byline and social preview without inferring review`, () => {
    const html = buildDynamicBlogHtml(futurePost, language, shell);
    const canonical = `https://counselo-legal.com${blogPath(FUTURE_SLUG, language)}`;
    const reviewer = BLOG_REVIEWER_ATTRIBUTION[language];

    assert.match(html, new RegExp(`<link rel="canonical" href="${canonical}" data-rh="true">`));
    assert.match(html, new RegExp(`<meta property="og:url" content="${canonical}" data-rh="true">`));
    assert.match(html, new RegExp(`<meta property="og:image" content="${BLOG_SOCIAL_IMAGE.url}" data-rh="true">`));
    assert.match(html, /<meta property="og:image:width" content="1200" data-rh="true">/);
    assert.match(html, /<meta property="og:image:height" content="630" data-rh="true">/);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image" data-rh="true">/);
    assert.doesNotMatch(html, /name="reviewed-by"|"reviewedBy"/);
    const aboutPath = language === "ar" ? "/ar/about" : "/about";
    assert.ok(html.includes(`<meta property="article:author" content="https://counselo-legal.com${aboutPath}" data-rh="true">`));
    assert.ok(html.includes(`href="${OMAR_OFFICIAL_PROFILE_URL}${language === "ar" ? "/ar" : ""}">${reviewer}</a>`));
    assert.ok(html.includes(`>${reviewer}</a>`));
    const visibleBody = html.split("<body>")[1].replace(/<script\b[\s\S]*?<\/script>/gi, "");
    assert.ok(visibleBody.includes(language === "ar" ? futurePost.bodyAr : futurePost.bodyEn));
  });
}

test("a named legal review links the professional profile and dates the reviewed WebPage", () => {
  const html = buildDynamicBlogHtml({ ...futurePost, date: "2026-08-21", updatedAt: new Date("2026-08-21"), ...articleLegalReviewFields("2026-08-22") }, "en", shell);
  const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
  const article = schemas.find(node => node["@type"] === "Article");
  assert.equal(article.reviewedBy, undefined);
  assert.equal(article.mainEntityOfPage.reviewedBy.url, OMAR_OFFICIAL_PROFILE_URL);
  assert.equal(article.mainEntityOfPage.lastReviewed, "2026-08-22");
  assert.match(html, /Reviewed by: <a href="https:\/\/omarbaghdadi\.com"/);
  assert.match(html, /Last legal review: 2026-08-22/);
});

test("personal and law firm credits agree in the byline, social tags and article schema", () => {
  const cases = [
    ["abdullah-al-anzi-law-office", "LegalService", COUNSELO_ENTITY_IDS.saudiOffice, ABDULLAH_PROFILE_PATHS, ""],
    ["omar-al-abdullah-law-office", "LegalService", COUNSELO_ENTITY_IDS.syriaAbdullahOffice, OMAR_ABDULLAH_PROFILE_PATHS, ""],
    ["abdullah-al-anzi", "Person", ENTITY_BASE_URL + ABDULLAH_PROFILE_PATHS.en + "#person", ABDULLAH_PROFILE_PATHS, "#lawyer"],
    ["omar-al-abdullah", "Person", COUNSELO_ENTITY_IDS.omarAlAbdullah, OMAR_ABDULLAH_PROFILE_PATHS, "#lawyer"],
    ["omar-al-baghdadi", "Person", COUNSELO_ENTITY_IDS.omar, { en: OMAR_OFFICIAL_PROFILE_URL, ar: OMAR_OFFICIAL_PROFILE_URL + "/ar" }, ""],
  ] as const;
  for (const [id, type, entityId, paths, fragment] of cases) {
    const credit = articleAuthorFields(id);
    for (const language of ["en", "ar"] as const) {
      const profile = paths[language] + fragment;
      const name = language === "ar" ? credit.primaryAuthorNameAr : credit.primaryAuthorName;
      const url = new URL(profile, ENTITY_BASE_URL).href;
      const html = buildDynamicBlogHtml({ ...futurePost, ...credit }, language, shell);
      const article = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
        .map(match => JSON.parse(match[1])).find(node => node["@type"] === "Article");
      assert.equal(article.author["@type"], type);
      assert.equal(article.author["@id"], entityId);
      assert.equal(article.author.name, name);
      assert.equal(article.author.url, url);
      assert.equal(article.publisher["@id"], COUNSELO_ENTITY_IDS.organization);
      assert.ok(html.includes(`<a rel="author" href="${profile}">${name}</a>`));
      assert.ok(html.includes(`<meta property="article:author" content="${url}" data-rh="true">`));
      assert.equal(article.mainEntityOfPage.reviewedBy, undefined);
    }
  }
});

test("route-like legacy SEO titles fall back to the descriptive article title", () => {
  const html = buildDynamicBlogHtml({ ...futurePost, seoTitleEn: `/blog/${FUTURE_SLUG}` }, "en", shell);
  assert.match(html, /<title data-rh="true">A Future Contract Article Published Without a Rebuild \| CounselO Legal<\/title>/);
  assert.doesNotMatch(html, new RegExp(`<title data-rh="true">/blog/${FUTURE_SLUG}`));
});


test("an attributed external original author keeps its own URL and entity while CounselO Legal publishes", () => {
  const post = { ...futurePost,
    titleEn: "Hidden Defects in Contracts and Their Legal Effect",
    bodyEn: "<p>Prepared by Al-Baghdadi Law Firm and published on baghdadilaw.co</p>",
  };
  for (const language of ["en", "ar"] as const) {
    const html = buildDynamicBlogHtml(post, language, shell);
    const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
    const article = schemas.find(node => node["@type"] === "Article");
    assert.ok(article.author.url.startsWith("https://www.baghdadilaw.co"));
    assert.equal(article.author["@id"], "https://www.baghdadilaw.co/#legalservice");
    assert.equal(article.publisher["@id"], "https://counselo-legal.com/#organization");
    assert.doesNotMatch(html, /https:\/\/counselo-legal\.comhttps:/);
  }
});
