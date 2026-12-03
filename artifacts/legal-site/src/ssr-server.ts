import { pagePublicationCards, readPublicationCards } from "./lib/publication-cards.js";
export { readPublicationCards };
import { buildFileHeaders } from "@workspace/api-zod/build-file-cache";
import { displaysPublicationCards, loadRenderedRoutes } from "@workspace/api-zod/rendered-routes";
import { migratedPublicPageRedirect, isRetiredPublicPath, retiredPageHtml, RETIRED_RESPONSE_HEADERS } from "@workspace/api-zod";
import { routeToFlatFilename, type LegalUpdate, type LegalUpdatesData, legalUpdatesData } from "@workspace/api-zod";
/**
 * Production SSR server for the legal-site artifact.
 *
 * Articles, work samples and the pages that list them render the current
 * published CMS data on request. Public redirects resolve to the canonical
 * URL before static assets are served. Remaining known pages are served
 * from the release's prerendered files, and unknown routes return HTTP 404.
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";
import compression from "compression";
import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { RenderResult } from "./entry-server.js";
import { compactWorkSamplesForDiscovery, type WorkSamplePublic } from "./lib/work-samples.js";
import { repairPublicBlogPost } from "../../api-server/src/lib/public-blog-repairs.js";
import { repairPublicWorkSample } from "../../api-server/src/lib/public-work-repairs.js";
import { canonicalHostRedirect } from "./lib/canonical-host.js";
import { LEGAL_PROBLEM_REDIRECTS } from "./lib/legal-problem-pages.js";
import { resolveBlogRoute } from "./lib/blog-route-policy.js";
import { publicDocumentProxy } from "./lib/public-document-proxy.js";
import {
  blogPath,
  blogLanguageAlternates,
  canonicalPublicUrl,
  breadcrumbSchema,
  breadcrumbNavHtml,
  publicationTrail,
  ARTICLE_CONTEXT,
  WORK_CONTEXT,
  workAttachmentPath,
  articleModifiedAt,
  workModifiedAt,
  buildDiscoveryFeed,
  PUBLIC_CACHE_POLICY,
  buildDynamicSitemap,
  LEGACY_REDIRECTS,
  LEGACY_BLOG_REDIRECTS,
  LEGACY_SEARCH_REDIRECTS,
  assignArticleProvenance,
  articleProvenanceSchema,
  BLOG_SOCIAL_IMAGE,
  buildBlogSocialMetaTags,
  COUNSELO_BRAND,
  COUNSELO_ENTITY_IDS,

  type BlogLanguage,
} from "@workspace/api-zod";
import { limitSeoTitle, normalizeSeoDescription } from "./lib/seo-title.js";
import { appendHydrationData } from "./lib/ssr-hydration.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Paths are relative to the compiled server location: dist/ssr-server.mjs
// dist/
//   public/           ← static client bundle + prerendered HTML
//     __pages/        ← flat prerendered HTML files
//     index.html      ← prerendered homepage / SPA shell
//   server/
//     entry-server.js ← SSR bundle (used for on-demand rendering)
const publicDir = resolve(__dirname, "public");
const fileHeaders = buildFileHeaders(publicDir);
const pagesDir = resolve(publicDir, "__pages");
const indexHtml = resolve(publicDir, "index.html");
const shellHtml = resolve(__dirname, "ssr-template.html");
const ssrBundle = resolve(__dirname, "server/entry-server.js");

const PORT = parseInt(process.env.PORT ?? "24438", 10);

// API server port — the SSR server fetches blog post data directly from the
// API so it can build accurate meta tags without React async data fetching.
const apiOrigin = (
  process.env.API_ORIGIN ??
  (process.env.NODE_ENV === "production"
    ? "https://counselo-legal.com"
    : `http://localhost:${process.env.API_PORT ?? "8080"}`)
).replace(/\/$/, "");

// ---------------------------------------------------------------------------
// Blog post type (mirrors ApiPost in blog-post.tsx)
// ---------------------------------------------------------------------------

interface ApiPost {
  id: number;
  slug: string;
  date: string;
  titleEn: string;
  titleAr: string;
  excerptEn: string;
  excerptAr: string;
  seoTitleEn?: string;
  seoTitleAr?: string;
  seoDescriptionEn?: string;
  seoDescriptionAr?: string;
  bodyEn?: string;
  bodyAr?: string;
  contentEn?: Array<{ body?: string }>;
  contentAr?: Array<{ body?: string }>;
  categoryEn: string;
  categoryAr: string;
  readTime: number;
  published: boolean;
  updatedAt?: string;
  bilingual?: boolean;
  relatedServiceSlugs?: string[];
}

interface ApiWorkSample {
  slug: string;
  date: string;
  updatedAt?: string | null;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  workTypeEn: string;
  workTypeAr: string;
  jurisdictionEn: string;
  jurisdictionAr: string;
  seoTitleEn: string;
  seoTitleAr: string;
  seoDescriptionEn: string;
  seoDescriptionAr: string;
  fileMimeType: string;
  fileSize: number;
  documentLanguage?: string;
  documentEdition?: string;
  documentEditionPublishedAt?: string;
  documentTextUrl?: string;
  published: boolean;
  hasFile?: boolean;
}

// ---------------------------------------------------------------------------
// Meta tag helpers
// ---------------------------------------------------------------------------

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function fetchDiscoveryPosts(): Promise<ApiPost[]> {
  const res = await fetch(`${apiOrigin}/api/blog/posts/discovery`, { signal: AbortSignal.timeout(5_000) });
  if (!res.ok) throw new Error("Blog discovery unavailable");
  return ((await res.json()) as ApiPost[]).map(repairPublicBlogPost).map(toDiscoveryPost);
}

async function fetchDiscoveryWork(): Promise<WorkSamplePublic[]> {
  const res = await fetch(`${apiOrigin}/api/work`, { signal: AbortSignal.timeout(5_000) });
  if (!res.ok) throw new Error("Work discovery unavailable");
  return ((await res.json()) as WorkSamplePublic[]).map(repairPublicWorkSample);
}

async function fetchDiscoveryInventory(): Promise<{ posts: ApiPost[]; samples: WorkSamplePublic[] }> {
  const [posts, samples] = await Promise.all([fetchDiscoveryPosts(), fetchDiscoveryWork()]);
  return { posts, samples };
}

function toDiscoveryPost(post: ApiPost): ApiPost {
  const {
    bodyEn: _bodyEn,
    bodyAr: _bodyAr,
    seoTitleEn: _seoTitleEn,
    seoTitleAr: _seoTitleAr,
    seoDescriptionEn: _seoDescriptionEn,
    seoDescriptionAr: _seoDescriptionAr,
    ...discoveryPost
  } = post;
  return discoveryPost;
}

function discoveryFeed(posts: ApiPost[], samples: WorkSamplePublic[]): string {
  return buildDiscoveryFeed(posts, samples);
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** XSS-safe JSON serialisation for inline <script> tags. */
function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

type FetchResult =
  | { status: "found"; post: ApiPost }
  | { status: "notfound" }
  | { status: "error" };

async function fetchBlogPost(slug: string): Promise<FetchResult> {
  try {
    const res = await fetch(
      `${apiOrigin}/api/blog/posts/${encodeURIComponent(slug)}`,
    );
    if (res.status === 404) return { status: "notfound" };
    if (!res.ok) return { status: "error" };
    const post = repairPublicBlogPost((await res.json()) as ApiPost);
    return { status: "found", post };
  } catch {
    return { status: "error" };
  }
}

function buildBlogHtml(slug: string, post: ApiPost): string {
  return buildBlogHtmlFromTemplate(readFileSync(shellHtml, "utf-8"), slug, post);
}

export function buildBlogHtmlFromTemplate(
  template: string, slug: string, post: ApiPost,
  language: BlogLanguage = post.titleAr?.trim() && !post.titleEn?.trim() ? "ar" : "en",
): string {
  const isArabicPost = language === "ar";
  const editorialTitle = isArabicPost ? post.titleAr : post.titleEn;
  const alternateTitle = isArabicPost ? post.titleEn : post.titleAr;
  const primaryTitle = (isArabicPost ? post.seoTitleAr : post.seoTitleEn) || editorialTitle ||
    (isArabicPost ? post.seoTitleEn : post.seoTitleAr) || alternateTitle;
  const pageTitle = editorialTitle || alternateTitle || primaryTitle;
  const primaryDesc = normalizeSeoDescription(
    (isArabicPost ? post.seoDescriptionAr : post.seoDescriptionEn) ||
    (isArabicPost ? post.excerptAr : post.excerptEn) ||
    stripHtml((isArabicPost ? post.bodyAr : post.bodyEn) || "") ||
    (isArabicPost ? post.seoDescriptionEn : post.seoDescriptionAr) ||
    (isArabicPost ? post.excerptEn : post.excerptAr) ||
    stripHtml((isArabicPost ? post.bodyEn : post.bodyAr) || ""),
  );
  const path = blogPath(slug, language);
  const canonical = canonicalPublicUrl(path);
  const trail = publicationTrail(language, "articles", { name: pageTitle, path });
  const brand = COUNSELO_BRAND[language];
  const brandedTitle = limitSeoTitle(
    primaryTitle.endsWith(brand) ? primaryTitle : `${primaryTitle.replace(/\s*\|\s*(?:CounselO|كاونسلو)$/i, "")} | ${brand}`,
  );
  const provenance = assignArticleProvenance(post, language);
  const provenanceSchema = articleProvenanceSchema(provenance, canonical, language);

  const articleSchema = safeJson({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: primaryTitle,
    description: primaryDesc,
    inLanguage: isArabicPost ? "ar" : "en",
    datePublished: post.date,
    dateModified: articleModifiedAt(ARTICLE_CONTEXT[post.slug]?.editorialUpdatedAt, post.updatedAt, post.date),
    ...provenanceSchema,
    image: {
      "@type": "ImageObject",
      url: BLOG_SOCIAL_IMAGE.url,
      width: BLOG_SOCIAL_IMAGE.width,
      height: BLOG_SOCIAL_IMAGE.height,
    },
  });

  const headTags = [
    `<title data-rh="true">${escapeHtml(brandedTitle)}</title>`,
    `<meta data-rh="true" name="description" content="${escapeHtml(primaryDesc)}">`,
    buildBlogSocialMetaTags({
      title: primaryTitle,
      description: primaryDesc,
      canonical,
      language,
      authorUrl: provenanceSchema.author.url,
    }),
    `<link data-rh="true" rel="canonical" href="${escapeHtml(canonical)}">`,
    ...blogLanguageAlternates(slug).map(([lang, url]) => `<link data-rh="true" rel="alternate" hreflang="${lang}" href="${escapeHtml(url)}">`),
    `<script data-rh="true" type="application/ld+json">${articleSchema}</script>`,
    `<script data-rh="true" type="application/ld+json">${safeJson(breadcrumbSchema(trail))}</script>`,
  ].join("\n");

  return appendHydrationData(template
    .replace(/<html\b[^>]*>/i, `<html lang="${isArabicPost ? "ar" : "en"}" dir="${isArabicPost ? "rtl" : "ltr"}">`)
    .replace("<!--app-head-->", () => headTags)
    .replace(/<div id="root"><\/div>/, () => `<div id="root" data-ssr="true">${breadcrumbNavHtml(trail, language, escapeHtml)}<h1>${escapeHtml(pageTitle)}</h1></div>`),
    `<script>window.__SSR_POST__=${safeJson(post)};</script>`);
}

// ---------------------------------------------------------------------------
// Work sample fetching and HTML building
// ---------------------------------------------------------------------------

type FetchWorkResult =
  | { status: "found"; sample: ApiWorkSample }
  | { status: "notfound" }
  | { status: "error" };

async function fetchWorkSample(slug: string): Promise<FetchWorkResult> {
  try {
    const res = await fetch(`${apiOrigin}/api/work/${encodeURIComponent(slug)}`);
    if (res.status === 404) return { status: "notfound" };
    if (!res.ok) return { status: "error" };
    const sample = repairPublicWorkSample((await res.json()) as ApiWorkSample);
    return { status: "found", sample };
  } catch {
    return { status: "error" };
  }
}

/**
 * Pure routing decision for work sample language handling.
 * Determines whether to serve the page, redirect to the other language, or 404.
 * Exported for testing without I/O.
 */
export function resolveWorkLanguage(
  sample: ApiWorkSample | null,
  language: "ar" | "en",
): { action: "serve" } | { action: "redirect"; to: string } | { action: "notfound" } {
  if (!sample) return { action: "notfound" };
  // Arabic URL requested but record has no Arabic title — redirect to English
  if (language === "ar" && !sample.titleAr && sample.titleEn) {
    return { action: "redirect", to: `/our-work/${encodeURIComponent(sample.slug)}` };
  }
  // English URL requested but record has no English title — redirect to Arabic
  if (language === "en" && !sample.titleEn && sample.titleAr) {
    return { action: "redirect", to: `/ar/our-work/${encodeURIComponent(sample.slug)}` };
  }
  return { action: "serve" };
}

/**
 * Pure HTML builder — accepts the shell template string so this function can
 * be unit-tested without filesystem access.
 *
 * Produces HTML with:
 *   - Correct lang/dir attributes on <html>
 *   - robots: index, follow
 *   - Self-canonical
 *   - hreflang (en + ar if bilingual, x-default otherwise)
 *   - Open Graph tags
 *   - CreativeWork JSON-LD
 *   - BreadcrumbList JSON-LD
 *   - window.__SSR_WORK__ bootstrap data for React hydration
 */
export function buildWorkHtmlFromTemplate(
  template: string,
  sample: ApiWorkSample,
  language: "en" | "ar",
): string {
  sample = repairPublicWorkSample(sample);
  const isArabic = language === "ar";
  const BASE = "https://counselo-legal.com";

  const title = limitSeoTitle(
    ((isArabic
      ? sample.seoTitleAr || sample.titleAr
      : sample.seoTitleEn || sample.titleEn) ||
      sample.titleAr ||
      sample.titleEn),
  );

  const description = normalizeSeoDescription(
    (isArabic
      ? sample.seoDescriptionAr || sample.summaryAr
      : sample.seoDescriptionEn || sample.summaryEn) ||
      sample.summaryAr ||
      sample.summaryEn,
  );

  const basePath = isArabic ? "/ar/our-work" : "/our-work";
  const path = `${basePath}/${sample.slug}`;
  const canonical = canonicalPublicUrl(path);
  const pageTitle = (isArabic ? sample.titleAr : sample.titleEn) || title;
  const trail = publicationTrail(language, "work", { name: pageTitle, path });
  const englishUrl = `${BASE}/our-work/${sample.slug}`;
  const arabicUrl = `${BASE}/ar/our-work/${sample.slug}`;
  const fileUrl = `${BASE}${workAttachmentPath(sample)}`;

  const hreflangLinks =
    sample.titleEn && sample.titleAr
      ? [
          `<link data-rh="true" rel="alternate" hreflang="en" href="${escapeHtml(englishUrl)}">`,
          `<link data-rh="true" rel="alternate" hreflang="ar" href="${escapeHtml(arabicUrl)}">`,
          `<link data-rh="true" rel="alternate" hreflang="x-default" href="${escapeHtml(englishUrl)}">`,
        ].join("\n")
      : `<link data-rh="true" rel="alternate" hreflang="x-default" href="${escapeHtml(canonical)}">`;

  const workSchema = safeJson({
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
    genre: ["Legal case study", isArabic ? sample.workTypeAr || sample.workTypeEn : sample.workTypeEn || sample.workTypeAr].filter(Boolean),
    contentLocation: isArabic ? sample.jurisdictionAr || sample.jurisdictionEn : sample.jurisdictionEn || sample.jurisdictionAr,
    isAccessibleForFree: true,
    conditionsOfAccess: isArabic
      ? "دراسة مهنية منقحة منشورة مع حماية سرية العملاء"
      : "Published redacted professional case study with client confidentiality protected",
    creator: {
      "@type": WORK_CONTEXT[sample.slug]?.creator === "baghdadi-law" ? "LegalService" : "Organization",
      "@id": WORK_CONTEXT[sample.slug]?.creator === "baghdadi-law" ? COUNSELO_ENTITY_IDS.alBaghdadiOffice : COUNSELO_ENTITY_IDS.organization,
      name: WORK_CONTEXT[sample.slug]?.creator === "baghdadi-law" ? "Baghdadi Law" : "CounselO Legal",
      url: WORK_CONTEXT[sample.slug]?.creator === "baghdadi-law" ? "https://www.baghdadilaw.co/" : BASE,
    },
    publisher: { "@id": COUNSELO_ENTITY_IDS.organization },
    isPartOf: { "@id": `${BASE}${basePath}#webpage` },
    encoding: sample.fileSize > 0 ? {
      "@type": "MediaObject",
      name: title,
      contentUrl: fileUrl,
      encodingFormat: sample.fileMimeType,
      inLanguage: sample.documentLanguage,
      dateModified: sample.documentEditionPublishedAt,
      creator: { "@id": WORK_CONTEXT[sample.slug]?.creator === "baghdadi-law" ? COUNSELO_ENTITY_IDS.alBaghdadiOffice : COUNSELO_ENTITY_IDS.organization },
      publisher: { "@id": COUNSELO_ENTITY_IDS.organization },
    } : undefined,
  });

  const headTags = [
    `<title data-rh="true">${escapeHtml(title)}</title>`,
    `<meta data-rh="true" name="description" content="${escapeHtml(description.slice(0, 170))}" >`,
    `<meta data-rh="true" name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">`,
    `<link data-rh="true" rel="canonical" href="${escapeHtml(canonical)}">`,
    hreflangLinks,
    `<meta data-rh="true" property="og:type" content="article">`,
    `<meta data-rh="true" property="og:title" content="${escapeHtml(title)}">`,
    `<meta data-rh="true" property="og:description" content="${escapeHtml(description.slice(0, 170))}">`,
    `<meta data-rh="true" property="og:url" content="${escapeHtml(canonical)}">`,
    `<meta data-rh="true" property="og:locale" content="${isArabic ? "ar_SA" : "en_US"}">`,
    `<meta data-rh="true" property="og:image" content="${BASE}/og-image.png">`,
    `<meta data-rh="true" property="og:image:alt" content="${escapeHtml(title)}">`,
    `<meta data-rh="true" name="twitter:card" content="summary_large_image">`,
    `<meta data-rh="true" name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta data-rh="true" name="twitter:description" content="${escapeHtml(description.slice(0, 170))}">`,
    `<meta data-rh="true" name="twitter:image" content="${BASE}/og-image.png">`,
    `<meta data-rh="true" name="twitter:image:alt" content="${escapeHtml(title)}">`,
    `<script data-rh="true" type="application/ld+json">${workSchema}</script>`,
    `<script data-rh="true" type="application/ld+json">${safeJson(breadcrumbSchema(trail))}</script>`,
  ].join("\n");

  return appendHydrationData(template
    .replace(/<html\b[^>]*>/i, `<html lang="${language}" dir="${isArabic ? "rtl" : "ltr"}">`)
    .replace("<!--app-head-->", () => headTags)
    .replace(/<div id="root"><\/div>/, () => `<div id="root" data-ssr="true">${breadcrumbNavHtml(trail, language, escapeHtml)}<h1>${escapeHtml(pageTitle)}</h1></div>`),
    `<script>window.__SSR_WORK__=${safeJson(sample)};</script>`);
}

function buildWorkHtml(sample: ApiWorkSample, language: "en" | "ar"): string {
  return buildWorkHtmlFromTemplate(readFileSync(shellHtml, "utf-8"), sample, language);
}

// ---------------------------------------------------------------------------
// SSR helpers (mirrors prerender.ts — kept local to avoid a shared bundle dep)
// ---------------------------------------------------------------------------

function addDataRh(head: string): string {
  return head
    .replace(/<(title|script|style|noscript)(\s|>)/gi, '<$1 data-rh="true"$2')
    .replace(/<(meta|link|base)(\s)/gi, '<$1 data-rh="true"$2');
}

function unescapeHeadEntities(head: string): string {
  return head
    .replace(
      /(<title[^>]*>)([^<]*?)(<\/title>)/g,
      (_, open, text, close) =>
        `${open}${text.replace(/&amp;/g, "&").replace(/&#x27;/g, "'")}${close}`,
    )
    .replace(
      /(<meta\b[^>]+\bcontent=")([^"]*?)(")/g,
      (_, pre, val, post) =>
        `${pre}${val.replace(/&amp;/g, "&").replace(/&#x27;/g, "'")}${post}`,
    );
}

function htmlTag(route: string): string {
  const isArabic = route.includes("/ar/") || route.endsWith("/ar");
  return isArabic ? '<html lang="ar" dir="rtl">' : '<html lang="en" dir="ltr">';
}

// ---------------------------------------------------------------------------
// On-demand SSR for routes with no prerendered file
// ---------------------------------------------------------------------------

let _render: ((url: string, posts?: ApiPost[], samples?: WorkSamplePublic[], updates?: LegalUpdatesData | LegalUpdate[]) => RenderResult) | null = null;

async function ssrRender(
  url: string,
  posts: ApiPost[] = [],
  samples: WorkSamplePublic[] = [],
  updates: LegalUpdatesData | LegalUpdate[] = [],
): Promise<string> {
  if (!_render) {
    const mod = (await import(ssrBundle)) as {
      render: (url: string, posts?: ApiPost[], samples?: WorkSamplePublic[], updates?: LegalUpdatesData | LegalUpdate[]) => RenderResult;
    };
    _render = mod.render;
  }

  const template = readFileSync(shellHtml, "utf-8");
  const { head, body } = _render(url, posts, samples, updates);
  const discoveryWorkSamples = compactWorkSamplesForDiscovery(samples);
  const blogSlug = url.match(/^\/blog\/(?:en|ar)\/([^/?]+)$/)?.[1];
  const workSlug = url.match(/^\/(?:ar\/)?our-work\/([^/?]+)$/)?.[1];
  const detailPost = blogSlug ? posts.find(post => post.slug === decodeURIComponent(blogSlug)) : undefined;
  const detailWork = workSlug ? samples.find(sample => sample.slug === decodeURIComponent(workSlug)) : undefined;
  const detailData = `${detailPost ? `window.__SSR_POST__=${safeJson(detailPost)};` : ""}${detailWork ? `window.__SSR_WORK__=${safeJson(detailWork)};` : ""}`;
  const discoveryData = `<script>window.__SSR_LEGAL_UPDATES__=${safeJson(legalUpdatesData(url, updates))};${detailData}window.__SSR_POSTS__=${safeJson(posts)};window.__SSR_WORK_SAMPLES__=${safeJson(discoveryWorkSamples)};</script>`;

  return appendHydrationData(template
    .replace('<html lang="en">', htmlTag(url))
    .replace("<!--app-head-->", () => unescapeHeadEntities(addDataRh(head)))
    .replace(
      /<div id="root"><\/div>/,
      () => `<div id="root" data-ssr="true" data-ssr-url="${url}">${body}</div>`,
    ), discoveryData);
}

// ---------------------------------------------------------------------------
// Server
// ---------------------------------------------------------------------------

// Shared by the standalone renderer and the Replit API entry point.
export function renderDiscoveryPage(route: string, posts: ApiPost[], samples: WorkSamplePublic[]) {
  const cards = pagePublicationCards(route, posts, samples);
  return ssrRender(route, cards.posts, cards.samples);
}

// Both production entry points must agree on when a crawler can index the complete page.
export async function sendPublicationPage(
  res: Response, route: string,
  cards: { posts: ApiPost[] | null; samples: WorkSamplePublic[] | null },
  detail: { post?: ApiPost; work?: WorkSamplePublic } = {},
) {
  if (!cards.posts || !cards.samples) {
    if (["/blog", "/blog/ar", "/our-work", "/ar/our-work", "/legal-library", "/ar/legal-library"].includes(route)) {
      return sendContentUnavailable(res, route.includes("/ar"));
    }
    // Keep the verified primary content and links readable during a sustained outage.
    res.status(503).set("Retry-After", "60");
  }
  const { post, work } = detail;
  const posts = cards.posts ?? [];
  const samples = cards.samples ?? [];
  const html = await renderDiscoveryPage(
    route,
    post ? [post, ...posts.filter(card => card.slug !== post.slug)] : posts,
    work ? [work, ...samples.filter(card => card.slug !== work.slug)] : samples,
  );
  return res.type("html").set("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml).send(html);
}

const routeIndex = existsSync(resolve(__dirname, "audit-route-inventory.json")) ? loadRenderedRoutes(__dirname) : undefined;
const app = express();

app.disable("x-powered-by");
app.use((req, res, next) => {
  if (!isRetiredPublicPath(req.path)) return next();
  res.status(410).set(RETIRED_RESPONSE_HEADERS).send(retiredPageHtml(req.path));
});
app.use((req, res, next) => {
  const migrated = ["GET", "HEAD"].includes(req.method) ? migratedPublicPageRedirect(req.originalUrl) : undefined;
  const destination = canonicalHostRedirect(
    req.get("host"),
    req.get("x-forwarded-host"),
    migrated ?? req.originalUrl,
  );
  if (migrated) return res.set("Cache-Control", PUBLIC_CACHE_POLICY.redirect).redirect(301, destination ?? migrated);
  if (destination) return res.set("Cache-Control", PUBLIC_CACHE_POLICY.redirect).redirect(308, destination);
  next();
});
app.use((req, res, next) => {
  if (!["GET", "HEAD"].includes(req.method)) return next();
  const target = routeIndex?.alias(req.path);
  if (target) return res.set("Cache-Control", PUBLIC_CACHE_POLICY.redirect).redirect(301, target + req.originalUrl.slice(req.path.length));
  next();
});
app.use(compression());
app.use((req, res, next) => {
  const destination = LEGAL_PROBLEM_REDIRECTS[req.path.replace(/\/+$/, "")];
  if (destination) return res.set("Cache-Control", PUBLIC_CACHE_POLICY.redirect).redirect(301, destination);
  next();
});
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  next();
});

// Keep discovery surfaces database-backed even when this standalone SSR
// process is the production entry point.
app.use("/documents", publicDocumentProxy(apiOrigin));

app.get("/search-updates.xml", async (_req, res) => {
  try {
    const upstream = await fetch(apiOrigin + "/api/search-updates.xml", { redirect: "error", signal: AbortSignal.timeout(12_000) });
    if (!upstream.ok || !upstream.headers.get("content-type")?.includes("application/rss+xml")) throw new Error("Feed unavailable");
    const link = upstream.headers.get("link");
    if (link) res.setHeader("Link", link);
    res.type("application/rss+xml").set("Cache-Control", "public, no-cache, must-revalidate").send(await upstream.text());
  } catch {
    res.status(503).set("Cache-Control", "no-store").set("Retry-After", "60").type("text/plain").send("Feed temporarily unavailable");
  }
});

// The index and regional children are immutable within a release. The CMS
// children must be rebuilt from the matching live collection on each request.
app.get(["/sitemap-blog.xml", "/sitemap-work.xml"], async (req, res) => {
  res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
  try {
    const file = req.path === "/sitemap-blog.xml" ? "sitemap-blog.xml" : "sitemap-work.xml";
    const base = readFileSync(resolve(publicDir, file), "utf-8");
    const xml = file === "sitemap-blog.xml"
      ? buildDynamicSitemap(base, await fetchDiscoveryPosts(), [])
      : buildDynamicSitemap(base, [], await fetchDiscoveryWork());
    res.type("application/xml").send(xml);
  } catch {
    res.setHeader("Retry-After", "60");
    res.status(503).type("text/plain").send("Sitemap temporarily unavailable");
  }
});

app.get("/feed.xml", async (_req, res) => {
  try {
    const { posts, samples } = await fetchDiscoveryInventory();
    res.type("application/rss+xml").setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
    res.send(discoveryFeed(posts, samples));
  } catch {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Retry-After", "60");
    res.status(503).type("text/plain").send("Feed temporarily unavailable");
  }
});

// 1. Static assets — JS, CSS, images, fonts, robots.txt, sitemap.xml, etc.
//    index:false so we handle "/" ourselves (with the prerendered HTML).
app.use(
  express.static(publicDir, {
    index: false,
    lastModified: false,
    setHeaders(res: Response, filePath: string) {
      for (const [key, value] of Object.entries(fileHeaders(filePath))) res.setHeader(key, value);
    },
  }),
);

function spaShell(title: string, robots: string, fallbackBody = ""): string {
  const template = existsSync(shellHtml)
    ? readFileSync(shellHtml, "utf-8")
    : '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><!--app-head--></head><body><div id="root"></div></body></html>';
  return template
    .replace(
      "<!--app-head-->",
      `<title>${escapeHtml(title)}</title><meta name="robots" content="${robots}">`,
    )
    .replace('<div id="root"></div>', `<div id="root">${fallbackBody}</div>`);
}

// A missing API response is temporary unavailability, not successfully loaded content.
function sendContentUnavailable(res: Response, arabic: boolean) {
  const title = arabic ? "المحتوى غير متاح مؤقتاً" : "Content temporarily unavailable";
  const message = arabic ? "تعذر تحميل المحتوى الآن. يرجى المحاولة مرة أخرى بعد قليل." : "The content could not be loaded. Please try again shortly.";
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Retry-After", "60");
  return res.status(503).type("html").send(
    `<!doctype html><html lang="${arabic ? "ar" : "en"}" dir="${arabic ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} | CounselO Legal</title></head><body><main><h1>${title}</h1><p>${message}</p></main></body></html>`,
  );
}

app.get("/counselo-admin", (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-store");
  res
    .status(200)
    .send(spaShell("CounselO Legal Admin", "noindex, nofollow, noarchive"));
});

app.get("/{*path}", async (req, res, next) => {
  const path = req.path;
  const collection = ["/blog", "/blog/ar", "/our-work", "/ar/our-work"].includes(path);
  if (!collection && !(routeIndex?.canonical.has(path) && displaysPublicationCards(path))) return next();
  const cards = await readPublicationCards(fetchDiscoveryPosts, fetchDiscoveryWork);
  return sendPublicationPage(res, path, cards);
});

// Exact retired routes take precedence over generic regional slug redirects.
for (const [source, destination] of Object.entries({ ...LEGACY_BLOG_REDIRECTS, ...LEGACY_SEARCH_REDIRECTS })) app.get(source, (_req, res) => {
  res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
  return res.redirect(301, destination);
});

// Fallback when the build has no route inventory for the homepage.
app.get("/", (_req: Request, res: Response) => {
  res.sendFile("index.html", { root: publicDir, lastModified: false, headers: fileHeaders(indexHtml) });
});

// Region-prefixed blog URLs are legacy URLs. The blog now has one canonical
// URL space, so return a real permanent redirect instead of a 200 HTML page
// containing a client/meta-refresh redirect. This consolidates link equity and
// prevents crawlers from treating the legacy pages as soft duplicates.
app.get(
  ["/sa/blog", "/syr/blog", "/uae/blog"],
  (_req: Request, res: Response) => {
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    return res.redirect(301, "/blog");
  },
);

app.get(
  ["/sa/ar/blog", "/syr/ar/blog", "/uae/ar/blog", "/ar/blog"],
  (_req: Request, res: Response) => {
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    return res.redirect(301, "/blog/ar");
  },
);

app.get(
  ["/sa/blog/:slug", "/syr/blog/:slug", "/uae/blog/:slug"],
  (req: Request, res: Response) => {
    const slug = encodeURIComponent(String(req.params["slug"] ?? ""));
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    return res.redirect(301, `/blog/en/${slug}`);
  },
);

app.get([...LEGACY_REDIRECTS.regionalWork], (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
  return res.redirect(301, "/our-work");
});

app.get([...LEGACY_REDIRECTS.regionalArabicWork], (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
  return res.redirect(301, "/ar/our-work");
});

app.get(
  ["/sa/our-work/:slug", "/syr/our-work/:slug", "/uae/our-work/:slug"],
  (req: Request, res: Response) => {
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    return res.redirect(301, `/our-work/${encodeURIComponent(String(req.params["slug"] ?? ""))}`);
  },
);

app.get(
  ["/sa/ar/our-work/:slug", "/syr/ar/our-work/:slug", "/uae/ar/our-work/:slug"],
  (req: Request, res: Response) => {
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    return res.redirect(301, `/ar/our-work/${encodeURIComponent(String(req.params["slug"] ?? ""))}`);
  },
);

app.get(
  [
    "/ar/blog/:slug",
    "/sa/ar/blog/:slug",
    "/syr/ar/blog/:slug",
    "/uae/ar/blog/:slug",
  ],
  (req: Request, res: Response) => {
    const slug = encodeURIComponent(String(req.params["slug"] ?? ""));
    res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
    return res.redirect(301, `/blog/ar/${slug}`);
  },
);

// Blog detail handler shared by the bilingual canonicals and legacy redirect URL.
// The sitemap, hreflang, canonical, Open Graph, and Twitter metadata all emit
// /blog/en/:slug and /blog/ar/:slug for complete bilingual articles, so these
// routes must be handled dynamically even when a deployment has no matching
// prerendered file.
async function serveBlogPost(
  req: Request,
  res: Response,
  requestedLanguage?: BlogLanguage,
) {
  const slug = String(req.params["slug"] ?? "");
  // Read the current CMS record even when a build-time snapshot exists.
  const [result, discovery] = await Promise.all([
    fetchBlogPost(slug),
    readPublicationCards(fetchDiscoveryPosts, fetchDiscoveryWork),
  ]);

  if (result.status === "notfound") {
    res.setHeader("Cache-Control", "no-store");
    return res
      .status(404)
      .send(spaShell("Article Not Found | CounselO Legal", "noindex, nofollow"));
  }

  if (result.status === "found") {
    const decision = resolveBlogRoute(result.post, requestedLanguage);
    if (decision.action === "redirect") {
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
      return res.redirect(decision.status, decision.to);
    }
    if (decision.action === "notfound") {
      res.setHeader("Cache-Control", "no-store");
      return res
        .status(404)
        .send(spaShell("Article Not Found | CounselO Legal", "noindex, nofollow"));
    }
    try {
      return await sendPublicationPage(res, decision.route, discovery, { post: result.post });
    } catch (err) {
      console.error(`Failed to build blog HTML for /blog/${slug}:`, err);
    }
  }

  return sendContentUnavailable(res, requestedLanguage === "ar");
}

app.get("/blog/en/:slug", (req, res) => serveBlogPost(req, res, "en"));
app.get("/blog/ar/:slug", (req, res) => serveBlogPost(req, res, "ar"));
app.get("/blog/:slug", (req, res) => serveBlogPost(req, res));

// 3c. "/ar/our-work/:slug" — Arabic work sample detail page.
//     Fetch from the API on every request so newly published records are
//     immediately live without redeployment.
app.get("/ar/our-work/:slug", async (req: Request, res: Response) => {
  const slug = String(req.params["slug"] ?? "");

  const [result, discovery] = await Promise.all([
    fetchWorkSample(slug),
    readPublicationCards(fetchDiscoveryPosts, fetchDiscoveryWork),
  ]);

  if (result.status === "notfound") {
    res.setHeader("Cache-Control", "no-store");
    return res.status(404).send(spaShell("صفحة غير موجودة | كاونسلو", "noindex, nofollow"));
  }

  if (result.status === "found") {
    const decision = resolveWorkLanguage(result.sample, "ar");
    if (decision.action === "redirect") {
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
      return res.redirect(301, decision.to);
    }
    try {
      return await sendPublicationPage(res, `/ar/our-work/${slug}`, discovery, { work: result.sample as WorkSamplePublic });
    } catch (err) {
      console.error(`Failed to build Arabic work HTML for /ar/our-work/${slug}:`, err);
    }
  }

  return sendContentUnavailable(res, true);
});

// 3c. "/our-work/:slug" — English (default-language) work sample detail page.
app.get("/our-work/:slug", async (req: Request, res: Response) => {
  const slug = String(req.params["slug"] ?? "");

  const [result, discovery] = await Promise.all([
    fetchWorkSample(slug),
    readPublicationCards(fetchDiscoveryPosts, fetchDiscoveryWork),
  ]);

  if (result.status === "notfound") {
    res.setHeader("Cache-Control", "no-store");
    return res.status(404).send(spaShell("Work Not Found | CounselO Legal", "noindex, nofollow"));
  }

  if (result.status === "found") {
    const decision = resolveWorkLanguage(result.sample, "en");
    if (decision.action === "redirect") {
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.redirect);
      return res.redirect(301, decision.to);
    }
    try {
      return await sendPublicationPage(res, `/our-work/${slug}`, discovery, { work: result.sample as WorkSamplePublic });
    } catch (err) {
      console.error(`Failed to build English work HTML for /our-work/${slug}:`, err);
    }
  }

  return sendContentUnavailable(res, false);
});

// 4. All other paths — look for a flat prerendered file, otherwise return 404.
app.use((req: Request, res: Response, _next: NextFunction) => {
  const urlPath = req.path;

  // Compute the flat filename: "/sa/services" → "sa-services.html"
  if (urlPath !== "/") {
    const flatFile = `${urlPath.slice(1).replace(/\//g, "-")}.html`;
    const prerendered = resolve(pagesDir, flatFile);
    if (routeIndex?.canonical.has(urlPath) && existsSync(prerendered)) {
      return res.sendFile(flatFile, { root: pagesDir, lastModified: false, headers: fileHeaders(prerendered) });
    }
  }

  // Unknown routes render the client-side 404 page with a real HTTP 404 and
  // no indexable homepage metadata.
  res.setHeader("Cache-Control", "no-store");
  res
    .status(404)
    .send(spaShell(
      "Page Not Found | CounselO Legal",
      "noindex, nofollow",
      '<main><h1>Page not found</h1><p>The requested CounselO Legal page is unavailable.</p><p><a href="/">Return to CounselO Legal</a></p></main>',
    ));
});

// Export app for integration testing. The server only binds a port when this
// file is the process entry point, so importing it in tests is side-effect-free.
export { app };

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Legal site SSR server listening on port ${PORT}`);
  });
}
