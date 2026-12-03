import { buildFileHeaders } from "@workspace/api-zod/build-file-cache";
import { displaysPublicationCards, loadRenderedRoutes } from "@workspace/api-zod/rendered-routes";
import { publishedBlogCards, serializePublicBlogPost } from "./routes/blog.js";
import { publishedWorkCards } from "./routes/work.js";
import { breadcrumbSchema, publicationTrail, breadcrumbNavHtml, CMS_LAYOUT_BODY, CMS_LAYOUT_SLUG, COUNSELO_CONTACT_PATHS, regionalContactPath } from "@workspace/api-zod";
import { workAttachmentPath, publicWorkDocumentTextPath, selectPublicTestimonials } from "@workspace/api-zod";
import express, { type Express, type Request, type Response } from "express";
import { blogPostsTable, workSamplesTable } from "@workspace/db";
import {
  publishedBlogBySlug,
  publishedBlogs,
  publishedWorkBySlug,
  publishedWorkSummaries,
} from "./lib/published-content.js";
import * as fs from "fs";
import * as path from "path";
import * as http from "http";
import { logger } from "./lib/logger.js";
import { repairPublicBlogPost } from "./lib/public-blog-repairs.js";
import { repairPublicWorkSample } from "./lib/public-work-repairs.js";
import { publicWorkDocumentMetadata } from "./lib/work-document-revisions.js";
import { prerenderedRedirect } from "./lib/prerendered-redirect.js";
import { renderPublicBlogBody } from "./lib/public-blog-body.js";
import {
  LEGACY_BLOG_REDIRECTS,
  LEGACY_SEARCH_REDIRECTS,
  buildDiscoveryFeed,
  buildDynamicSitemap,
  buildBlogHtmlMetadata,
  buildWorkHtmlMetadata,
  articleJurisdictionLabel,
  articleContextRegion,
  ARTICLE_LINK_LABELS,
  articleModifiedAt,
  ARTICLE_CONTEXT,
  WORK_CONTEXT,
  WORK_PUBLICATION_COPY,
  SAUDI_PUBLICATION_CONTACT,
  PORTFOLIO_PAGE_COPY,
  workJurisdictionRegion,
  WORK_READER_GUIDANCE,
  workModifiedAt,
  getServiceDefinition,
  assignArticleProvenance,
  articleProvenanceSchema,
  confirmedArticleReviewDate,
  blogLanguageAlternates,
  blogPath,
  hasQualityBilingualBlogContent,
  localizeArticleProvenanceUrl,
  buildNotFoundHtml,
  LEGACY_REDIRECTS,
  PUBLIC_CACHE_POLICY,
  routeToFlatFilename,
  COUNSELO_ENTITY_IDS,
  COUNSELO_BRAND,
  COUNSELO_PLATFORM_POSITIONING,
  COUNSELO_SERVICE_COUNTRY_COUNT,
  COUNSELO_SERVICE_LANGUAGE_COUNT,
  countPublishedPortfolio,
  portfolioCapabilities,
  BLOG_SOCIAL_IMAGE,
  BLOG_REVIEWER_ATTRIBUTION,
  articleReviewerProfileUrl,
  buildBlogSocialMetaTags,
  safeSeoTitle,
} from "@workspace/api-zod";

const BASE_URL = "https://counselo-legal.com";

// In production, the process runs from workspace root.
// In dev, pnpm runs the script from the package dir (artifacts/api-server/).
// Try both so the path resolves correctly in both environments.
function findLegalDist(): string {
  const fromRoot = path.join(process.cwd(), "artifacts/legal-site/dist/public");
  if (fs.existsSync(path.join(fromRoot, "index.html"))) return fromRoot;
  // dev: CWD is artifacts/api-server/, so go up two levels to workspace root
  return path.resolve(process.cwd(), "../../artifacts/legal-site/dist/public");
}
const LEGAL_DIST = findLegalDist();
const fileHeaders = buildFileHeaders(LEGAL_DIST);
const LEGAL_TEMPLATE = path.resolve(LEGAL_DIST, "../ssr-template.html");
const DEFAULT_OG_IMAGE = BLOG_SOCIAL_IMAGE.url;

let indexHtmlCache: string | null = null;
let shellHtmlCache: string | null = null;

function getIndexHtml(): string | null {
  if (indexHtmlCache !== null) return indexHtmlCache;
  try {
    const content = fs.readFileSync(
      path.join(LEGAL_DIST, "index.html"),
      "utf-8",
    );
    indexHtmlCache = content;
    return indexHtmlCache;
  } catch {
    return null; // Don't cache null — retry on next request
  }
}

function getShellHtml(): string | null {
  if (shellHtmlCache !== null) return shellHtmlCache;
  try {
    shellHtmlCache = fs.readFileSync(LEGAL_TEMPLATE, "utf-8");
    return shellHtmlCache;
  } catch {
    return null;
  }
}

let cmsLayouts: Record<string, string> | undefined;

function liveCmsPage(shell: string | null, language: "en" | "ar", head: string, body: string, collection: string, slug?: string): string {
  // These are rendered from the same React shell as the prerendered pages.
  // Keep CMS reads fresh without loading a second frontend renderer per process.
  const layoutsFile = path.resolve(LEGAL_DIST, "../server/cms-layouts.json");
  if (!cmsLayouts && fs.existsSync(layoutsFile)) cmsLayouts = JSON.parse(fs.readFileSync(layoutsFile, "utf8"));
  const layout = cmsLayouts?.[slug ? `${collection}/${CMS_LAYOUT_SLUG}` : collection];
  const content = layout
    ? layout.replaceAll(CMS_LAYOUT_SLUG, () => esc(encodeURIComponent(slug ?? "")))
        .replace(CMS_LAYOUT_BODY, () => body.replace(/^<main>|<\/main>$/g, ""))
    : body;
  const template = shell ?? '<!doctype html><html><head><!--app-head--></head><body><div id="root"></div></body></html>';
  // Match the prerendered head so SEOHead can retire this page’s metadata after React commits.
  const managedHead = head.replace(/<title>|<meta (?:name|property)="[^"]+"[^>]*>|<link rel="(?:canonical|alternate)"[^>]*>|<script type="application\/ld\+json">/g,
    tag => tag.slice(0, -1) + ' data-rh="true">');
  return template.replace(/<html\b[^>]*>/i, `<html lang="${language}" dir="${language === "ar" ? "rtl" : "ltr"}">`)
    .replace("<!--app-head-->", () => managedHead)
    .replace(/<div id="root"><\/div>/, () => `<div id="root">${content}</div>`);
}

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildOgHtml(
  title: string,
  description: string,
  url: string,
  lang: string,
): string {
  const locale = lang === "ar" ? "ar_SA" : "en_US";
  // Include the canonical here so the static HTML served to crawlers has the
  // correct canonical. Without this, the prerendered index.html canonical
  // (https://counselo-legal.com/) would conflict with og:url, causing
  // "Multiple conflicting canonical URLs" in Google Search Console.
  const ogTags = `\n    <title>${esc(title)}</title>
    <link rel="canonical" href="${esc(url)}" />
    <meta name="description" content="${esc(description)}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:image" content="${DEFAULT_OG_IMAGE}" />
    <meta property="og:image:alt" content="${esc(title)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="${lang === "ar" ? COUNSELO_BRAND.designationAr : COUNSELO_BRAND.en}" />
    <meta property="og:locale" content="${locale}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${DEFAULT_OG_IMAGE}" />
    <meta name="twitter:image:alt" content="${esc(title)}" />`;

  const indexHtml = getIndexHtml();
  if (!indexHtml) {
    return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="UTF-8" />${ogTags}</head><body><div id="root"></div></body></html>`;
  }

  // Strip the prerendered root canonical from index.html — it belongs to the
  // region-picker page ("/"), not to this CMS blog post. We inject the correct
  // canonical above via ogTags, so removing the stale one prevents both the
  // static-HTML conflict Google sees and the client-side duplicate after hydration.
  const stripped = indexHtml.replace(/<link[^>]*\brel=["']canonical["'][^>]*\/?>/gi, "");

  // Inject page-specific tags immediately after <head>. Crawlers that use the
  // first occurrence of each og:* / canonical take the injected values.
  return stripped.replace("<head>", `<head>${ogTags}`);
}

function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function normalizeDescription(primary: string, fallback: string): string {
  const combined = primary.trim().length >= 80
    ? primary.trim()
    : `${primary.trim()} ${fallback.trim()}`.trim();
  if (combined.length <= 170) return combined;
  return `${combined.slice(0, 167).replace(/\s+\S*$/, "").trimEnd()}…`;
}

export function buildDynamicBlogHtml(
  post: typeof blogPostsTable.$inferSelect,
  requestedLanguage: "en" | "ar",
  shellOverride?: string | null,
): string {
  const isArabicPost = requestedLanguage === "ar";
  const siteName = COUNSELO_BRAND[requestedLanguage];
  const title = isArabicPost
    ? safeSeoTitle(post.seoTitleAr, post.titleAr) || safeSeoTitle(post.seoTitleEn, post.titleEn) || siteName
    : safeSeoTitle(post.seoTitleEn, post.titleEn) || safeSeoTitle(post.seoTitleAr, post.titleAr) || siteName;
  const postTitle = (isArabicPost ? post.titleAr : post.titleEn) || title;
  const brandedTitle = title.endsWith(siteName) ? title : `${title} | ${siteName}`;
  const description = normalizeDescription(
    isArabicPost ? post.seoDescriptionAr || post.seoDescriptionEn || "" : post.seoDescriptionEn || post.seoDescriptionAr || "",
    isArabicPost ? post.excerptAr || post.excerptEn || "Online legal guidance from CounselO Legal." : post.excerptEn || post.excerptAr || "Online legal guidance from CounselO Legal.",
  );
  const metadata = buildBlogHtmlMetadata({
    slug: post.slug,
    title,
    description,
    language: isArabicPost ? "ar" : "en",
  });
  const canonical = metadata.canonical;
  const languageAlternates = blogLanguageAlternates(post.slug)
    .map(([language, target]) => `<link rel="alternate" hreflang="${language}" href="${target}">`)
    .join("");
  const provenance = assignArticleProvenance(post, requestedLanguage);
  const reviewerAttribution = isArabicPost ? BLOG_REVIEWER_ATTRIBUTION.ar : BLOG_REVIEWER_ATTRIBUTION.en;
  const contentType = post.contentType ?? "professional-commentary";
  const articleRegion = articleContextRegion(post);
  const correctionDate = ARTICLE_CONTEXT[post.slug]?.editorialUpdatedAt;
  const editorialUpdatedAt = correctionDate ? articleModifiedAt(correctionDate, post.updatedAt, post.date) : undefined;
  const contentUpdatedAt = editorialUpdatedAt ?? articleModifiedAt(post.updatedAt, post.date) ?? post.date;
  const reviewDate = confirmedArticleReviewDate(post, correctionDate);
  const provenanceSchema = articleProvenanceSchema(provenance, canonical, requestedLanguage, reviewDate);
  const authorByline = isArabicPost ? provenance.primaryAuthorNameAr : provenance.primaryAuthorName;
  const correctionUrl = localizeArticleProvenanceUrl(post.correctionUrl || provenance.correctionUrl, articleRegion, requestedLanguage, "correction");
  // Tests pass a minimal shell so the future-post contract is validated
  // without depending on whichever posts happened to exist at build time.
  // Production deliberately loads only the generic SSR template/index shell;
  // all article-specific metadata below comes from the live database record.
  const shell = shellOverride === undefined
    ? getShellHtml() ?? getIndexHtml()
    : shellOverride;
  const articleSchema = safeJson({
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${canonical}#article`,
    headline: title,
    description,
    inLanguage: isArabicPost ? "ar" : "en",
    datePublished: post.date,
    dateModified: contentUpdatedAt,
    ...provenanceSchema,
    isPartOf: { "@id": `${BASE_URL}${isArabicPost ? "/blog/ar" : "/blog"}#collection` },
    image: {
      "@type": "ImageObject",
      url: BLOG_SOCIAL_IMAGE.url,
      width: BLOG_SOCIAL_IMAGE.width,
      height: BLOG_SOCIAL_IMAGE.height,
    },
    ...(contentType === "legal-guidance" && articleRegion ? {
      citation: provenance.sources.map((source) => source.href),
      about: {
        "@type": "Thing",
        name: isArabicPost ? `القانون في ${articleJurisdictionLabel(articleRegion, true)}` : `Law in ${articleRegion === "uae" ? "the UAE" : articleJurisdictionLabel(articleRegion)}`,
      },
    } : {}),
  });
  const trail = publicationTrail(requestedLanguage, "articles", { name: postTitle, path: blogPath(post.slug, requestedLanguage) });
  const articleBreadcrumbs = safeJson(breadcrumbSchema(trail));
  const head = `<title>${esc(brandedTitle)}</title>
    <meta name="description" content="${esc(description.slice(0, 170))}">
    <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">
    <link rel="canonical" href="${esc(canonical)}">${languageAlternates}
    ${buildBlogSocialMetaTags({
      title,
      description: description.slice(0, 170),
      canonical,
      language: isArabicPost ? "ar" : "en",
      authorUrl: provenanceSchema.author.url,
      reviewerName: reviewDate ? reviewerAttribution : undefined,
    })}
    <script type="application/ld+json">${articleSchema}</script><script type="application/ld+json">${articleBreadcrumbs}</script>
    <script>window.__SSR_POST__=${safeJson(post)};</script>`;
  const reviewerLabel = reviewDate ? isArabicPost ? "تمت المراجعة بواسطة" : "Reviewed by" : isArabicPost ? "القيادة القانونية" : "Legal leadership";
  const reviewedDateHtml = reviewDate ? `<p>${isArabicPost ? "آخر مراجعة قانونية" : "Last legal review"}: ${esc(reviewDate)}</p>` : "";
  const legalFields = contentType === "legal-guidance" && provenance.jurisdiction
    ? `<p>${isArabicPost ? "الاختصاص" : "Jurisdiction"}: ${esc(articleJurisdictionLabel(provenance.jurisdiction, isArabicPost))}</p><p>${isArabicPost ? "القانون المنطبق" : "Applicable law"}: ${esc(isArabicPost ? provenance.applicableLawAr : provenance.applicableLaw)}</p><p>${isArabicPost ? "المصادر والاقتباسات" : "Sources and citations"}: ${provenance.sources.map((source) => `<a href="${esc(source.href)}">${esc(isArabicPost ? source.titleAr : source.titleEn)}</a>`).join(" · ")}</p>`
    : "";
  const body = `<article>${breadcrumbNavHtml(trail, requestedLanguage, esc)}<h1>${esc(postTitle)}</h1><p>${esc(description)}</p><section aria-labelledby="article-provenance-heading"><h2 id="article-provenance-heading">${contentType === "legal-guidance" ? (isArabicPost ? "بيانات المراجعة والمصادر" : "Review and source information") : (isArabicPost ? "بيانات المقال التحريري" : "Editorial information")}</h2><p>${isArabicPost ? "كتب بواسطة" : "Written by"}: <a rel="author" href="${esc(provenance.primaryAuthorUrl)}">${esc(authorByline)}</a></p><p>${reviewerLabel}: <a href="${articleReviewerProfileUrl(requestedLanguage)}">${esc(reviewerAttribution)}</a></p>${legalFields}<p>${isArabicPost ? "تاريخ النشر" : "Publication date"}: ${esc(post.date)}</p><p>${isArabicPost ? "تحديث المحتوى" : "Content updated"}: ${esc(contentUpdatedAt.slice(0, 10))}</p>${reviewedDateHtml}<p>${esc(isArabicPost ? provenance.keyLegalUpdateNoteAr : provenance.keyLegalUpdateNote)}</p><p>${esc(isArabicPost ? provenance.contentMethodologyAr : provenance.contentMethodology)}</p><p>${isArabicPost ? "هذا المقال لأغراض توعوية ولا يشكل مشورة قانونية." : "This article is informational only and is not legal advice."} <a href="${esc(correctionUrl)}">${isArabicPost ? "الإبلاغ عن تصحيح" : "Report a correction"}</a></p></section></article>`;
  const relatedArticles = (ARTICLE_CONTEXT[post.slug]?.relatedBlogSlugs ?? []).flatMap(slug => {
    const label = ARTICLE_LINK_LABELS[slug];
    return label ? [`<li><a href="${esc(blogPath(slug, requestedLanguage))}">${esc(label[requestedLanguage])}</a></li>`] : [];
  });
  const articleContext = ARTICLE_CONTEXT[post.slug];
  const saudiService = articleRegion === "sa" ? post.relatedServiceSlugs?.map(slug => getServiceDefinition(slug, "sa")).find(Boolean) : undefined;
  const relatedCases = (articleContext?.relatedWorkSlugs ?? (saudiService ? post.relatedWorkSlugs : []) ?? []).flatMap(slug => {
    const context = WORK_CONTEXT[slug];
    if (!articleContext && (!saudiService || context?.region !== "sa" || !context.relatedServiceSlugs.includes(saudiService.slug))) return [];
    return context ? [`<li><a href="${isArabicPost ? "/ar" : ""}/our-work/${esc(slug)}">${esc(isArabicPost ? context.titleAr : context.titleEn)}</a></li>`] : [];
  });
  const service = articleContext?.region ? getServiceDefinition(articleContext.serviceSlug, articleContext.region) : saudiService;
  const serviceLink = service && articleRegion ? `<li><a href="/${articleRegion}${isArabicPost ? "/ar" : ""}/services/${esc(service.slug)}">${esc(isArabicPost ? service.titleAr : service.titleEn)}</a></li>` : "";
  relatedArticles.push(...relatedCases, ...(serviceLink ? [serviceLink] : []));
  const relatedSection = relatedArticles.length ? `<nav aria-label="${isArabicPost ? "قراءات مرتبطة" : "Related reading"}"><h2>${isArabicPost ? "قراءات مرتبطة" : "Related reading"}</h2><ul>${relatedArticles.join("")}</ul></nav>` : "";
  const bodyWithArticle = body.replace("</article>", () => `<div id="article-content">${renderPublicBlogBody(post, requestedLanguage)}</div>${relatedSection}</article>`);
  return liveCmsPage(shell, requestedLanguage, head, bodyWithArticle, `/blog/${requestedLanguage}`, post.slug);
}

export function buildDynamicBlogIndex(
  posts: Array<typeof blogPostsTable.$inferSelect>,
  language: "en" | "ar",
  template?: string,
): string {
  const isArabic = language === "ar";
  const visiblePosts = posts.map(repairPublicBlogPost).filter(hasQualityBilingualBlogContent);
  const discoveryPosts = visiblePosts.map((post) => ({
    id: post.id,
    slug: post.slug,
    date: post.date,
    updatedAt: post.updatedAt,
    categoryEn: post.categoryEn,
    categoryAr: post.categoryAr,
    readTime: post.readTime,
    titleEn: post.titleEn,
    titleAr: post.titleAr,
    excerptEn: post.excerptEn,
    excerptAr: post.excerptAr,
    seoTitleEn: post.seoTitleEn,
    seoTitleAr: post.seoTitleAr,
    seoDescriptionEn: post.seoDescriptionEn,
    seoDescriptionAr: post.seoDescriptionAr,
    relatedServiceSlugs: post.relatedServiceSlugs,
    relatedBlogSlugs: post.relatedBlogSlugs,
    relatedWorkSlugs: post.relatedWorkSlugs,
    published: true,
    bilingual: true,
  }));
  const shell = template ?? getShellHtml() ?? getIndexHtml();
  const title = isArabic
    ? "مقالات قانونية وأدلة عملية | كاونسلو"
    : "Legal articles and practical guides | CounselO Legal";
  const description = isArabic
    ? "منصة كاونسلو المشتركة لمقالات قانونية وأدلة عملية حول قوانين السعودية وسوريا والإمارات، مع تحديد الاختصاص القانوني لكل مقال بوضوح."
    : "CounselO Legal's shared publication for legal articles and guides covering Saudi, Syrian and UAE law, with each article's jurisdiction clearly identified.";
  const canonical = `${BASE_URL}${isArabic ? "/blog/ar" : "/blog"}`;
  const collection = safeJson({
    "@context": "https://schema.org",
    "@type": ["CollectionPage", "Blog"],
    "@id": `${canonical}#collection`,
    name: isArabic ? "مقالات قانونية من كاونسلو" : "CounselO Legal Articles",
    description,
    url: canonical,
    inLanguage: language,
    isPartOf: { "@id": `${BASE_URL}${isArabic ? "/ar" : ""}/legal-library#webpage` },
    breadcrumb: { "@id": `${canonical}#breadcrumb` },
  });
  const itemList = safeJson({
    "@context": "https://schema.org",
    "@type": "ItemList",
    numberOfItems: visiblePosts.length,
    itemListElement: visiblePosts.map((post, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: isArabic ? post.titleAr : post.titleEn,
      url: `${BASE_URL}${blogPath(post.slug, language)}`,
    })),
  });
  const trail = publicationTrail(language, "articles");
  const indexBreadcrumbs = safeJson(breadcrumbSchema(trail));
  const head = `<title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}"><meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
    <link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="en" href="${BASE_URL}/blog"><link rel="alternate" hreflang="ar" href="${BASE_URL}/blog/ar"><link rel="alternate" hreflang="x-default" href="${BASE_URL}/blog"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${DEFAULT_OG_IMAGE}"><meta property="og:image:alt" content="${esc(title)}"><meta property="og:locale" content="${isArabic ? "ar_SA" : "en_US"}">
    <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${DEFAULT_OG_IMAGE}"><meta name="twitter:image:alt" content="${esc(title)}">
    <script type="application/ld+json">${collection}</script><script type="application/ld+json">${itemList}</script><script type="application/ld+json">${indexBreadcrumbs}</script><script>window.__SSR_POSTS__=${safeJson(discoveryPosts)};</script>`;
  const links = visiblePosts
    .map(
      (post) =>
        `<article><h2><a href="${blogPath(encodeURIComponent(post.slug), language)}">${esc(isArabic ? post.titleAr : post.titleEn)}</a></h2><p>${esc(isArabic ? post.excerptAr : post.excerptEn)}</p></article>`,
    )
    .join("");
  const body = `<main>${breadcrumbNavHtml(trail, language, esc)}<h1>${isArabic ? "مقالات قانونية وأدلة عملية" : "Legal articles and practical guides"}</h1>${links}</main>`;
  return liveCmsPage(shell, language, head, body, isArabic ? "/blog/ar" : "/blog");
}

type PublicWorkSample = Omit<typeof workSamplesTable.$inferSelect, "fileData" | "confidentialityConfirmed"> & {
  sourceFileSHA256?: string | null;
  documentEdition?: string;
  documentEditionPublishedAt?: string;
  documentTextUrl?: string;
};

function publicWorkBootstrap(sample: PublicWorkSample) {
  return {
    ...publicWorkDocumentMetadata(sample),
    hasFile: sample.fileSize > 0,
    // Match the public JSON boundary: editorial evidence references are
    // internal even when the corresponding testimonial is published.
    testimonials: selectPublicTestimonials(sample.testimonials),
  };
}

function workSocialMeta(title: string, description: string, canonical: string, language: "en" | "ar", type: "article" | "website"): string {
  return [
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(canonical)}">`,
    `<meta property="og:site_name" content="${language === "ar" ? COUNSELO_BRAND.designationAr : COUNSELO_BRAND.en}">`,
    `<meta property="og:locale" content="${language === "ar" ? "ar_SA" : "en_US"}">`,
    `<meta property="og:image" content="${DEFAULT_OG_IMAGE}">`,
    `<meta property="og:image:alt" content="${esc(title)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${DEFAULT_OG_IMAGE}">`,
    `<meta name="twitter:image:alt" content="${esc(title)}">`,
  ].join("\n");
}

export function buildDynamicWorkHtml(sample: PublicWorkSample, language: "en" | "ar", template?: string): string {
  sample = repairPublicWorkSample(publicWorkDocumentMetadata(sample));
  const isArabic = language === "ar";
  const localized = (en: string, ar: string) => isArabic ? ar || en : en || ar;
  const context = WORK_CONTEXT[sample.slug];
  const copy = WORK_PUBLICATION_COPY[language];
  const creator = context?.creator === "baghdadi-law"
    ? { "@type": "LegalService", "@id": COUNSELO_ENTITY_IDS.alBaghdadiOffice, name: "Baghdadi Law", alternateName: "البغدادي للمحاماة", url: "https://www.baghdadilaw.co" }
    : { "@type": "Organization", "@id": COUNSELO_ENTITY_IDS.organization, name: "CounselO Legal", alternateName: "كاونسلو", url: BASE_URL };
  const region = context ? context.region : workJurisdictionRegion(sample.jurisdictionEn, sample.jurisdictionAr);
  const enquiry = region === "sa" ? SAUDI_PUBLICATION_CONTACT[language] : copy;
  const relatedServices = region ? (context?.relatedServiceSlugs ?? sample.relatedServiceSlugs ?? []).flatMap(slug => {
    const service = getServiceDefinition(slug, region);
    return service ? [service] : [];
  }).slice(0, 2) : [];
  const workType = localized(sample.workTypeEn, sample.workTypeAr);
  const jurisdiction = localized(sample.jurisdictionEn, sample.jurisdictionAr);
  const title = (isArabic ? sample.seoTitleAr || sample.titleAr : sample.seoTitleEn || sample.titleEn) || sample.titleAr || sample.titleEn;
  const description = normalizeDescription(
    (isArabic ? sample.seoDescriptionAr || sample.summaryAr : sample.seoDescriptionEn || sample.summaryEn) || sample.summaryAr || sample.summaryEn,
    sample.summaryEn || sample.summaryAr,
  );
  const basePath = isArabic ? "/ar/our-work" : "/our-work";
  const metadata = buildWorkHtmlMetadata({ slug: sample.slug, title, description, language });
  const canonical = metadata.canonical;
  const englishUrl = `${BASE_URL}/our-work/${sample.slug}`;
  const arabicUrl = `${BASE_URL}/ar/our-work/${sample.slug}`;
  const fileUrl = `${BASE_URL}${workAttachmentPath(sample)}`;
  const textPath = publicWorkDocumentTextPath(sample);
  const shell = template ?? getShellHtml() ?? getIndexHtml();
  const schema = safeJson({
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": `${canonical}#work-sample`,
    mainEntityOfPage: { "@type": "WebPage", "@id": `${canonical}#webpage`, breadcrumb: { "@id": `${canonical}#breadcrumb` } },
    name: title,
    headline: title,
    description,
    url: canonical,
    dateCreated: sample.date,
    dateModified: workModifiedAt(sample.slug, sample.updatedAt, sample.date),
    inLanguage: language,
    genre: ["Legal case study", workType].filter(Boolean),
    contentLocation: jurisdiction,
    about: relatedServices[0]
      ? { "@type": "Service", name: localized(relatedServices[0].titleEn, relatedServices[0].titleAr), url: `${BASE_URL}/${region}${isArabic ? "/ar" : ""}/services/${relatedServices[0].slug}` }
      : { "@type": "Thing", name: jurisdiction },
    keywords: [workType, jurisdiction, relatedServices[0] && localized(relatedServices[0].titleEn, relatedServices[0].titleAr), "legal case study"].filter(Boolean),
    creator,
    publisher: { "@id": COUNSELO_ENTITY_IDS.organization },
    isPartOf: { "@id": `${BASE_URL}${basePath}#webpage` },
    encoding: sample.fileSize > 0 ? {
      "@type": "MediaObject",
      name: title,
      contentUrl: fileUrl,
      encodingFormat: sample.fileMimeType,
      contentSize: String(sample.fileSize),
      inLanguage: sample.documentLanguage === "bilingual" ? ["ar", "en"] : sample.documentLanguage,
      dateModified: sample.documentEditionPublishedAt,
      creator: { "@id": creator["@id"] },
      publisher: { "@id": COUNSELO_ENTITY_IDS.organization },
    } : undefined,
  });
  const trail = publicationTrail(language, "work", { name: localized(sample.titleEn, sample.titleAr), path: `${basePath}/${sample.slug}` });
  const breadcrumbs = safeJson(breadcrumbSchema(trail));
  const head = `<title>${esc(title)}</title>
    <meta name="description" content="${esc(description.slice(0, 170))}"><meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
    <link rel="canonical" href="${canonical}">${sample.titleEn && sample.titleAr ? `<link rel="alternate" hreflang="en" href="${englishUrl}"><link rel="alternate" hreflang="ar" href="${arabicUrl}">` : ""}<link rel="alternate" hreflang="x-default" href="${sample.titleEn ? englishUrl : arabicUrl}">
    ${workSocialMeta(title, description.slice(0, 170), canonical, language, "article")}
    <script type="application/ld+json">${schema}</script><script type="application/ld+json">${breadcrumbs}</script>
    <script>window.__SSR_WORK__=${safeJson(publicWorkBootstrap(sample))};</script>`;
  const outcome = localized(sample.outcomeEn, sample.outcomeAr);
  const resultSection = outcome.trim() ? `<section><h2>${esc(copy.outcome)}</h2><p style="white-space:pre-line">${esc(outcome)}</p></section>` : "";
  const sections = [
    [copy.matter, localized(sample.challengeEn, sample.challengeAr)],
    [copy.approach, localized(sample.approachEn, sample.approachAr)],
  ].filter(([, value]) => value.trim()).map(([heading, value]) => `<section><h2>${esc(heading)}</h2><p style="white-space:pre-line">${esc(value)}</p></section>`).join("");
  const evidenceNote = context?.evidenceNote ? `<section><h2>${esc(copy.resultContext)}</h2><p>${esc(context.evidenceNote[language])}</p></section>` : "";
  const readerGuidance = (WORK_READER_GUIDANCE[sample.slug]?.[language] ?? []).map(answer => `<section><h2>${esc(answer.q)}</h2><p>${esc(answer.a)}</p></section>`).join("");
  const serviceLinks = relatedServices.map(service => `<li><a href="/${region}${isArabic ? "/ar" : ""}/services/${esc(service.slug)}">${esc(localized(service.titleEn, service.titleAr))}</a></li>`);
  const articleLinks = (context?.relatedBlogSlugs ?? []).flatMap(slug => {
    const label = ARTICLE_LINK_LABELS[slug];
    return label ? [`<li><a href="${esc(blogPath(slug, language))}">${esc(label[language])}</a></li>`] : [];
  });
  const workLinks = (context?.relatedWorkSlugs ?? []).flatMap(slug => {
    const related = WORK_CONTEXT[slug];
    return related ? [`<li><a href="${isArabic ? "/ar" : ""}/our-work/${esc(slug)}">${esc(localized(related.titleEn, related.titleAr))}</a></li>`] : [];
  });
  const links = [...serviceLinks, ...articleLinks, ...workLinks];
  const related = links.length ? `<nav aria-label="${isArabic ? "محتوى ذو صلة" : "Related content"}"><h2>${isArabic ? "خدمات ومحتوى ذو صلة" : "Related services and content"}</h2><ul>${links.join("")}</ul></nav>` : "";
  const contactPath = region ? regionalContactPath(region, isArabic ? "ar" : "en") : COUNSELO_CONTACT_PATHS[isArabic ? "ar" : "en"];
  const preparedBy = context?.creator === "baghdadi-law"
    ? `<a href="https://www.baghdadilaw.co">${isArabic ? "البغدادي للمحاماة" : "Baghdadi Law"}</a> · ${esc(copy.memberOffice)}`
    : esc(copy.teamName);
  const attribution = `<p>${esc(copy.publishedBy)}: <a href="${BASE_URL}">${esc(copy.publisherName)}</a></p><p>${esc(copy.preparedBy)}: ${preparedBy}</p>`;
  const updated = context ? `<p>${isArabic ? "تحديث المحتوى" : "Content updated"}: ${esc(workModifiedAt(sample.slug, sample.updatedAt, sample.date)?.slice(0, 10) ?? sample.date)}</p>` : "";
  const textLink = textPath ? `<p><a href="${BASE_URL}${esc(textPath)}">${isArabic ? "قراءة المستند كنص" : "Read document as text"}</a></p>` : "";
  const body = `<main><article>${breadcrumbNavHtml(trail, language, esc)}<h1>${esc(localized(sample.titleEn, sample.titleAr))}</h1>${attribution}${updated}<p>${esc(localized(sample.summaryEn, sample.summaryAr))}</p><p>${esc(localized(sample.workTypeEn, sample.workTypeAr))} · ${esc(localized(sample.jurisdictionEn, sample.jurisdictionAr))}</p>${resultSection}${evidenceNote}${sections}${readerGuidance}<section><h2>${esc(copy.privacy)}</h2><p>${esc(copy.privacyText)}</p></section>${related}<section><h2>${esc(enquiry.ctaTitle)}</h2><p>${esc(enquiry.ctaText)}</p><a href="${contactPath}">${esc(enquiry.cta)}</a></section>${sample.fileSize > 0 ? `<section><h2>${esc(copy.document)}</h2><a href="${fileUrl}">${esc(copy.open)}</a>${textLink}</section>` : ""}</article></main>`;
  return liveCmsPage(shell, language, head, body, basePath, sample.slug);
}

export function buildDynamicWorkIndex(samples: PublicWorkSample[], language: "en" | "ar", template?: string): string {
  samples = samples.filter(sample => sample.published === true).map(sample => publicWorkDocumentMetadata(sample)).map(repairPublicWorkSample);
  const isArabic = language === "ar";
  const copy = PORTFOLIO_PAGE_COPY[language];
  const visibleSamples = samples.filter((sample) => isArabic ? Boolean(sample.titleAr) : Boolean(sample.titleEn));
  const shell = template ?? getShellHtml() ?? getIndexHtml();
  const title = copy.seoTitle;
  const description = copy.seoDescription;
  const canonical = `${BASE_URL}${isArabic ? "/ar/our-work" : "/our-work"}`;
  const introduction = copy.intro;
  const collection = safeJson({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${canonical}#webpage`,
    name: copy.collectionName,
    description: introduction,
    url: canonical,
    inLanguage: language,
    about: { "@id": COUNSELO_ENTITY_IDS.organization },
    publisher: { "@id": COUNSELO_ENTITY_IDS.organization },
    isPartOf: { "@id": `${BASE_URL}/#website` },
    mainEntity: { "@id": `${canonical}#work-list` },
    breadcrumb: { "@id": `${canonical}#breadcrumb` },
  });
  const itemList = safeJson({
    "@context": "https://schema.org", "@type": "ItemList", "@id": `${canonical}#work-list`, numberOfItems: visibleSamples.length,
    itemListElement: visibleSamples.map((sample, index) => ({ "@type": "ListItem", position: index + 1, name: isArabic ? sample.titleAr : sample.titleEn, url: `${canonical}/${sample.slug}`, item: { "@id": `${canonical}/${sample.slug}#work-sample` } })),
  });
  const trail = publicationTrail(language, "work");
  const breadcrumbs = safeJson(breadcrumbSchema(trail));
  const head = `<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large"><link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="en" href="${BASE_URL}/our-work"><link rel="alternate" hreflang="ar" href="${BASE_URL}/ar/our-work"><link rel="alternate" hreflang="x-default" href="${BASE_URL}/our-work">${workSocialMeta(title, description, canonical, language, "website")}<script type="application/ld+json">${collection}</script><script type="application/ld+json">${itemList}</script><script type="application/ld+json">${breadcrumbs}</script><script>window.__SSR_WORK_SAMPLES__=${safeJson(visibleSamples.map(publicWorkBootstrap))};</script>`;
  const countryNamesAr: Record<string, string> = { "Saudi Arabia": "السعودية", Syria: "سوريا", "United Arab Emirates": "الإمارات" };
  const languageNamesAr: Record<string, string> = { Arabic: "العربية", English: "الإنجليزية" };
  const countries = COUNSELO_PLATFORM_POSITIONING.jurisdictions.map(name => isArabic ? countryNamesAr[name] ?? name : name).join(" · ");
  const languages = COUNSELO_PLATFORM_POSITIONING.languages.map(name => isArabic ? languageNamesAr[name] ?? name : name).join(" · ");
  const publishedCount = countPublishedPortfolio(samples);
  const countLabel = publishedCount ? publishedCount.toLocaleString(language) : (isArabic ? "استعرض الأعمال" : "Explore Our Work");
  const facts = `<section aria-labelledby="portfolio-facts-heading"><h2 id="portfolio-facts-heading">${esc(copy.factsTitle)}</h2><dl><div><dt>${esc(copy.workCountLabel)}</dt><dd><a href="${canonical}">${esc(countLabel)}</a></dd><dd>${esc(copy.workCountDetail)}</dd></div><div><dt>${isArabic ? "دول ضمن نطاق خدماتنا" : "Countries served"}</dt><dd>${COUNSELO_SERVICE_COUNTRY_COUNT.toLocaleString(language)}</dd><dd>${esc(countries)}</dd></div><div><dt>${isArabic ? "لغتان لتقديم الخدمة" : "Service languages"}</dt><dd>${COUNSELO_SERVICE_LANGUAGE_COUNT.toLocaleString(language)}</dd><dd>${esc(languages)}</dd></div></dl></section>`;
  const samplesBySlug = new Map(visibleSamples.map(sample => [sample.slug, sample]));
  const availableCapabilities = portfolioCapabilities.filter(item => samplesBySlug.has(item.slug));
  const capabilities = availableCapabilities.length ? `<section aria-labelledby="portfolio-capabilities-heading"><h2 id="portfolio-capabilities-heading">${isArabic ? "قدراتنا القانونية في أعمال منشورة" : "Our capabilities, shown in published work"}</h2><p>${isArabic ? "توضح هذه الأعمال استراتيجية فريقنا ودوره في تحليل المستندات وإدارة المسألة والنتائج التي حققها." : "These publications show our team’s strategy, document analysis, work on the matter and results."}</p>${availableCapabilities.map(item => {
    const content = item[language];
    const sample = samplesBySlug.get(item.slug)!;
    const casePath = `${isArabic ? "/ar" : ""}/our-work/${encodeURIComponent(item.slug)}`;
    const pdfLink = sample.fileSize > 0 && sample.fileMimeType === "application/pdf"
      ? `<a href="${esc(workAttachmentPath(sample))}" target="_blank" rel="noopener noreferrer">${esc(copy.documentLabel)} · ${isArabic ? "PDF بالعربية" : "Arabic PDF"}</a>`
      : "";
    return `<article><h3><a href="${casePath}">${esc(content.title)}</a></h3><p>${esc(content.capability)}</p><dl><div><dt>${isArabic ? "دور كاونسلو" : "CounselO’s role"}</dt><dd>${esc(content.role)}</dd></div><div><dt>${isArabic ? "المستندات التي درسناها" : "Documents examined"}</dt><dd>${esc(content.documents)}</dd></div></dl><p><a href="${casePath}">${isArabic ? "اقرأ دراسة الحالة" : "Read the case study"}</a> ${pdfLink}</p></article>`;
  }).join("")}</section>` : "";
  const workCards = visibleSamples.map(sample => {
    const attribution = WORK_CONTEXT[sample.slug]?.creator === "baghdadi-law" ? copy.memberOfficeAttribution : copy.teamAttribution;
    return `<article><h2><a href="${isArabic ? "/ar" : ""}/our-work/${encodeURIComponent(sample.slug)}">${esc(isArabic ? sample.titleAr : sample.titleEn)}</a></h2><p>${esc(copy.preparedBy)}${esc(attribution)}</p><p>${esc(isArabic ? sample.summaryAr : sample.summaryEn)}</p></article>`;
  }).join("");
  const contactPath = COUNSELO_CONTACT_PATHS[isArabic ? "ar" : "en"];
  const body = `<main>${breadcrumbNavHtml(trail, language, esc)}<p>${esc(copy.eyebrow)}</p><h1>${esc(copy.title)}</h1><p>${esc(introduction)}</p>${facts}${capabilities}${workCards || `<p>${esc(copy.empty)}</p>`}<section><h2>${esc(copy.ctaTitle)}</h2><p>${esc(copy.ctaText)}</p><a href="${contactPath}">${esc(copy.cta)}</a></section></main>`;
  return liveCmsPage(shell, language, head, body, isArabic ? "/ar/our-work" : "/our-work");
}

/**
 * Try to find and return a prerendered HTML file for the given path.
 * Returns the absolute file path if it exists, null otherwise.
 */
function findPrerenderedFile(urlPath: string): string | null {
  const fileName = routeToFlatFilename(urlPath);
  const filePath = path.join(LEGAL_DIST, "__pages", fileName);
  return fs.existsSync(filePath) ? filePath : null;
}

const IS_DEV = process.env.NODE_ENV !== "production";
// Vite dev server port for the legal-site artifact
const VITE_PORT = parseInt(process.env.LEGAL_SITE_DEV_PORT ?? "24438", 10);

/**
 * In development, proxy the request to the Vite dev server so the full
 * HMR / React dev experience is preserved. In production the Vite server
 * does not run — we serve the prerendered files directly.
 */
function proxyToVite(req: Request, res: Response): void {
  const options: http.RequestOptions = {
    hostname: "localhost",
    port: VITE_PORT,
    path: req.url,
    method: req.method,
    headers: { ...req.headers, host: `localhost:${VITE_PORT}` },
  };
  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode ?? 200, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });
  proxyReq.on("error", () => {
    res.status(503).send("Legal-site dev server not ready — is the legal-site workflow running?");
  });
  req.pipe(proxyReq, { end: true });
}

export function registerOgPageRoutes(app: Express): void {
  const dist = path.dirname(LEGAL_DIST);
  const routes = fs.existsSync(path.join(dist, "audit-route-inventory.json")) ? loadRenderedRoutes(dist) : undefined;
  async function renderPublishedPage(route: string, res: Response, detail?: {
    post?: ReturnType<typeof serializePublicBlogPost>;
    work?: ReturnType<typeof publicWorkBootstrap>;
  }) {
    const { renderDiscoveryPage } = await import(path.join(dist, "ssr-server.mjs"));
    let cards;
    try {
      cards = await Promise.all([publishedBlogCards(), publishedWorkCards()] as const);
    } catch (err) {
      if (["/blog", "/blog/ar", "/our-work", "/ar/our-work", "/legal-library", "/ar/legal-library"].includes(route)) throw err;
      logger.warn({ err, path: route }, "Publication cards temporarily unavailable");
      res.locals.skipPublicResponseCache = true;
      cards = [[], []] as const;
    }
    const post = detail?.post;
    const work = detail?.work;
    const posts = post ? [post, ...cards[0].filter(card => card.slug !== post.slug)] : cards[0];
    const samples = work ? [work, ...cards[1].filter(card => card.slug !== work.slug)] : cards[1];
    // Match the standalone HTTP renderer's public JSON representation of database timestamps.
    const html = await renderDiscoveryPage(route, JSON.parse(JSON.stringify(posts)), JSON.parse(JSON.stringify(samples)));
    res.type("html").set("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml).send(html);
  }
  app.get("/{*path}", async (req, res, next) => {
    const target = routes?.alias(req.path);
    if (target) return res.set("Cache-Control", PUBLIC_CACHE_POLICY.redirect).redirect(301, target + req.originalUrl.slice(req.path.length));
    if (IS_DEV || !routes?.canonical.has(req.path) || !displaysPublicationCards(req.path)) return next();
    return renderPublishedPage(req.path, res);
  });
  for (const [source, destination] of Object.entries({ ...LEGACY_BLOG_REDIRECTS, ...LEGACY_SEARCH_REDIRECTS })) app.get(source, (_req, res) => {
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    return res.redirect(301, destination);
  });
  // Replit's production server must emit HTTP redirects, not serve a 200 meta refresh.
  const consolidationTargets = new Map<string, string | undefined>();
  app.get(/^\/uae(?:\/ar)?\/services\/[^/]+\/[^/]+$/, (req, res, next) => {
    if (!consolidationTargets.has(req.path)) {
      const file = findPrerenderedFile(req.path);
      consolidationTargets.set(req.path, file ? prerenderedRedirect(fs.readFileSync(file, "utf8"), req.path) : undefined);
    }
    const destination = consolidationTargets.get(req.path);
    if (!destination) return next();
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    res.redirect(301, destination);
  });
  // The index and regional/core child sitemaps are build artifacts. Blog and
  // work child sitemaps stay database-backed so newly published records appear
  // immediately while drafts/unpublished records never leak into discovery.
  app.get("/sitemap.xml", async (_req, res) => {
    try {
      const sitemapIndex = fs.readFileSync(path.join(LEGAL_DIST, "sitemap.xml"), "utf-8");
      res.type("application/xml");
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
      res.send(sitemapIndex);
    } catch (err) {
      logger.error({ err }, "Failed to read sitemap index");
      res.status(503).type("text/plain").send("Sitemap temporarily unavailable");
    }
  });

  app.get(["/sitemap-blog.xml", "/sitemap-work.xml"], async (req, res) => {
    try {
      const filename = req.path.endsWith("blog.xml") ? "sitemap-blog.xml" : "sitemap-work.xml";
      const baseXml = fs.readFileSync(path.join(LEGAL_DIST, filename), "utf-8");
      const posts = await publishedBlogs();
       const samples = await publishedWorkSummaries();
      res.type("application/xml");
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
      res.send(
        buildDynamicSitemap(
          baseXml,
          filename === "sitemap-blog.xml" ? posts.map(repairPublicBlogPost) : [],
          filename === "sitemap-work.xml" ? samples.map(sample => publicWorkDocumentMetadata(sample)).map(repairPublicWorkSample) : [],
        ),
      );
    } catch (err) {
      logger.error({ err }, "Failed to generate live sitemap");
      res.status(503).type("text/plain").send("Sitemap temporarily unavailable");
    }
  });

  // Google accepts RSS 2.0 as a sitemap for recent URLs. This small,
  // database-backed feed makes new articles and work samples discoverable
  // immediately without pretending that unchanged static pages were updated.
  app.get("/feed.xml", async (_req, res) => {
    try {
      const posts = await publishedBlogs();
       const samples = await publishedWorkSummaries();
      res.type("application/rss+xml");
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
      res.send(buildDiscoveryFeed(posts.map(repairPublicBlogPost), samples.map(sample => publicWorkDocumentMetadata(sample)).map(repairPublicWorkSample)));
    } catch (err) {
      logger.error({ err }, "Failed to generate discovery feed");
      res.status(503).type("text/plain").send("Feed temporarily unavailable");
    }
  });

  // Fingerprinted assets remain immutable; crawl-control files must revalidate.
  app.use(
    express.static(LEGAL_DIST, {
      index: false,
      lastModified: false,
      setHeaders(res, filePath) {
        for (const [key, value] of Object.entries(fileHeaders(filePath))) res.setHeader(key, value);
      },
    }),
  );

  app.get("/counselo-admin", (_req, res) => {
    const shell = getShellHtml();
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.notFound);
    res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
    res.status(200).send(
      shell?.replace(
        "<!--app-head-->",
        '<title>CounselO Legal Admin</title><meta name="robots" content="noindex, nofollow, noarchive">',
      ) ?? "<!doctype html><title>CounselO Legal Admin</title><meta name=\"robots\" content=\"noindex,nofollow\">",
    );
  });

  // Legacy regional blog URLs permanently consolidate into the single
  // canonical blog URL space.
  app.get([...LEGACY_REDIRECTS.regionalBlog], (_req, res) => {
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    res.redirect(301, "/blog");
  });
  app.get([...LEGACY_REDIRECTS.regionalArabicBlog], (_req, res) => {
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    res.redirect(301, "/blog/ar");
  });
  app.get(
    ["/sa/blog/:slug", "/syr/blog/:slug", "/uae/blog/:slug"],
    async (req, res) => {
      const slug = String(req.params["slug"] ?? "");
       const post = await publishedBlogBySlug(slug);
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
      // Preserve a published article destination; retired legacy articles
      // consolidate to the blog hub instead of producing a redirect-to-404.
      res.redirect(301, post ? blogPath(encodeURIComponent(slug), "en") : "/blog");
    },
  );
  app.get(
    ["/ar/blog/:slug", "/sa/ar/blog/:slug", "/syr/ar/blog/:slug", "/uae/ar/blog/:slug"],
    async (req, res) => {
      const slug = String(req.params["slug"] ?? "");
       const post = await publishedBlogBySlug(slug);
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
      res.redirect(301, post ? blogPath(encodeURIComponent(slug), "ar") : "/blog/ar");
    },
  );

  app.get([...LEGACY_REDIRECTS.regionalWork], (_req, res) => {
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    res.redirect(301, "/our-work");
  });
  app.get([...LEGACY_REDIRECTS.regionalArabicWork], (_req, res) => {
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    res.redirect(301, "/ar/our-work");
  });
  app.get(["/sa/our-work/:slug", "/syr/our-work/:slug", "/uae/our-work/:slug"], (req, res) => {
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    res.redirect(301, `/our-work/${encodeURIComponent(String(req.params["slug"] ?? ""))}`);
  });
  app.get(["/sa/ar/our-work/:slug", "/syr/ar/our-work/:slug", "/uae/ar/our-work/:slug"], (req, res) => {
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    res.redirect(301, `/ar/our-work/${encodeURIComponent(String(req.params["slug"] ?? ""))}`);
  });

  app.get("/ar/our-work/:slug", async (req, res) => {
     const rawSample = await publishedWorkBySlug(String(req.params["slug"] ?? ""));
    const sample = rawSample ? repairPublicWorkSample(rawSample) : undefined;
    if (!sample) {
      sendNotFound(res);
      return;
    }
    if (!sample.titleAr && sample.titleEn) {
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
      res.redirect(301, `/our-work/${encodeURIComponent(sample.slug)}`);
      return;
    }
    res.type("html");
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
    if (!IS_DEV) return renderPublishedPage(req.path, res, { work: publicWorkBootstrap(sample) });
    res.send(buildDynamicWorkHtml(sample, "ar"));
  });

  app.get("/ar/our-work", async (_req, res) => {
    if (!IS_DEV) return renderPublishedPage("/ar/our-work", res);
     const samples = await publishedWorkSummaries();
    res.type("html");
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
    res.send(buildDynamicWorkIndex(samples, "ar"));
  });

  app.get("/our-work/:slug", async (req, res) => {
     const rawSample = await publishedWorkBySlug(String(req.params["slug"] ?? ""));
    const sample = rawSample ? repairPublicWorkSample(rawSample) : undefined;
    if (!sample) {
      sendNotFound(res);
      return;
    }
    if (!sample.titleEn && sample.titleAr) {
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
      res.redirect(301, `/ar/our-work/${encodeURIComponent(sample.slug)}`);
      return;
    }
    res.type("html");
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
    if (!IS_DEV) return renderPublishedPage(req.path, res, { work: publicWorkBootstrap(sample) });
    res.send(buildDynamicWorkHtml(sample, "en"));
  });

  app.get("/our-work", async (_req, res) => {
    if (!IS_DEV) return renderPublishedPage("/our-work", res);
     const samples = await publishedWorkSummaries();
    res.type("html");
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
    res.send(buildDynamicWorkIndex(samples, "en"));
  });

  app.get("/blog/ar", async (_req, res) => {
    if (!IS_DEV) return renderPublishedPage("/blog/ar", res);
    const posts = await publishedBlogs();
    res.type("html");
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
    res.send(buildDynamicBlogIndex(posts, "ar"));
  });

  app.get(["/blog/en/:slug", "/blog/ar/:slug"], async (req, res) => {
    const slug = String(req.params["slug"] ?? "");
    const language: "en" | "ar" = req.path.startsWith("/blog/ar/") ? "ar" : "en";
     const post = await publishedBlogBySlug(slug);
    const repairedPost = post ? repairPublicBlogPost(post) : undefined;
    if (!repairedPost) {
      sendNotFound(res);
      return;
    }
    if (!hasQualityBilingualBlogContent(repairedPost)) {
      sendNotFound(res);
      return;
    }
    res.type("html");
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
    res.setHeader("X-CounselO-Page-Source", "live-blog-database");
    if (!IS_DEV) return renderPublishedPage(req.path, res, { post: serializePublicBlogPost(repairedPost) });
    res.send(buildDynamicBlogHtml(repairedPost, language));
  });

  app.get("/blog/:slug", async (req, res) => {
    const slug = String(req.params["slug"] ?? "");
     const post = await publishedBlogBySlug(slug);
    const repairedPost = post ? repairPublicBlogPost(post) : undefined;
    if (!repairedPost) {
      sendNotFound(res);
      return;
    }
    if (!hasQualityBilingualBlogContent(repairedPost)) {
      sendNotFound(res);
      return;
    }
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    res.redirect(301, blogPath(repairedPost.slug, "en"));
  });

  app.get("/blog", async (_req, res) => {
    if (!IS_DEV) return renderPublishedPage("/blog", res);
    const posts = await publishedBlogs();
    res.type("html");
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
    res.send(buildDynamicBlogIndex(posts, "en"));
  });

  /**
   * Unified handler for all /sa/* and /syr/* paths.
   *
   * In development: proxy to the Vite dev server (port 24438) so HMR
   * and client-side React work normally.
   *
   * In production — priority order:
   *   1. Serve the prerendered flat file if it exists — it already has
   *      page-specific OG tags injected by the prerender pipeline.
   *   2. For blog post paths: look up the post in the DB and inject OG tags
   *      (handles CMS-created posts that aren't prerendered).
   *   3. Fall back to index.html for any completely unknown path.
   */
  app.get(["/sa{/*path}", "/syr{/*path}"], async (req, res) => {
    // ── Dev mode: proxy to Vite ──────────────────────────────────────────────
    if (IS_DEV) {
      proxyToVite(req, res);
      return;
    }

    const reqPath = req.path;

    // ── 1. Prerendered file ──────────────────────────────────────────────────
    const prerenderedFile = findPrerenderedFile(reqPath);
    if (routes?.canonical.has(reqPath) && prerenderedFile) {
      res.sendFile(path.relative(LEGAL_DIST, prerenderedFile), { root: LEGAL_DIST, lastModified: false, headers: fileHeaders(prerenderedFile) });
      return;
    }

    sendNotFound(res);
  });

  // Root, Arabic picker, blog index, and other known flat prerenders.
  app.get("/{*path}", (req, res) => {
    const reqPath = req.path;
    if (reqPath === "/") {
      const home = path.join(LEGAL_DIST, "index.html");
      res.sendFile("index.html", { root: LEGAL_DIST, lastModified: false, headers: fileHeaders(home) });
      return;
    }
    const prerenderedFile = findPrerenderedFile(reqPath);
    if (routes?.canonical.has(reqPath) && prerenderedFile) {
      res.sendFile(path.relative(LEGAL_DIST, prerenderedFile), { root: LEGAL_DIST, lastModified: false, headers: fileHeaders(prerenderedFile) });
      return;
    }
    sendNotFound(res);
  });
}

function sendNotFound(res: Response): void {
  const shellHtml = getShellHtml();
  res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.notFound);
  res.type("html");
  if (shellHtml) {
    res.status(404).send(buildNotFoundHtml(shellHtml));
  } else {
    res.status(404).send(buildNotFoundHtml());
  }
}
