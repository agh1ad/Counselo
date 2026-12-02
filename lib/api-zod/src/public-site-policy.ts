import { getServicesForRegion, type Region } from "./region-services";
import { ARTICLE_CONTEXT, articleModifiedAt } from "./article-context";
import { workModifiedAt } from "./work-context";
import { REGIONAL_SEO_REGISTRY } from "./regional-seo";
import { COUNSELO_ABOUT_PATHS, COUNSELO_CONTACT_PATHS, COUNSELO_PRIVACY_TERMS_PATHS } from "./brand";
import { publicWorkDocumentPath, type WorkDocumentMetadata } from "./public-work-documents";

// Used only in server-generated layouts for live CMS publications.
export const CMS_LAYOUT_SLUG = "counselo-cms-slug-placeholder";
export const CMS_LAYOUT_BODY = "__COUNSELO_CMS_ARTICLE_OR_COLLECTION__";

export const PUBLIC_BASE_URL = "https://counselo-legal.com";

export const UAE_SYRIA_CONSULTATION_PATHS = {
  en: "/uae-syria-legal-consultation",
  ar: "/ar/uae-syria-legal-consultation",
} as const;

export const ABDULLAH_PROFILE_PATHS = {
  en: "/sa/about/abdullah-al-anzi",
  ar: "/sa/ar/about/abdullah-al-anzi",
} as const;

export const BAGHDADI_LAW_PROFILE_PATHS = {
  en: "/syr/about/baghdadi-law",
  ar: "/syr/ar/about/baghdadi-law",
} as const;

export const BAGHDADI_LAW_PROFILE_ALTERNATES = [
  { hrefLang: "en-SY", href: BAGHDADI_LAW_PROFILE_PATHS.en },
  { hrefLang: "ar-SY", href: BAGHDADI_LAW_PROFILE_PATHS.ar },
  { hrefLang: "x-default", href: BAGHDADI_LAW_PROFILE_PATHS.en },
];

export const OMAR_ABDULLAH_PROFILE_PATHS = {
  en: "/syr/about/omar-al-abdullah",
  ar: "/syr/ar/about/omar-al-abdullah",
} as const;

export const OMAR_ABDULLAH_PROFILE_ALTERNATES = [
  { hrefLang: "en-SY", href: OMAR_ABDULLAH_PROFILE_PATHS.en },
  { hrefLang: "ar-SY", href: OMAR_ABDULLAH_PROFILE_PATHS.ar },
  { hrefLang: "x-default", href: OMAR_ABDULLAH_PROFILE_PATHS.en },
];

export const ABDULLAH_PROFILE_ALTERNATES = [
  { hrefLang: "en-SA", href: ABDULLAH_PROFILE_PATHS.en },
  { hrefLang: "ar-SA", href: ABDULLAH_PROFILE_PATHS.ar },
  { hrefLang: "x-default", href: ABDULLAH_PROFILE_PATHS.en },
];

export const PUBLIC_CACHE_POLICY = {
  immutableAsset: "public, max-age=31536000, immutable",
  crawlControl: "public, max-age=3600, must-revalidate",
  prerenderedHtml: "public, max-age=300, must-revalidate",
  // CMS-backed HTML, sitemaps, and feeds must never reuse a pre-publication
  // response. This also prevents an edge from retaining a transient 404 for a
  // newly published blog or work URL.
  dynamicHtml: "no-store",
  redirect: "public, max-age=86400",
  notFound: "no-store",
} as const;

export const PUBLIC_REGION_PREFIXES = REGIONAL_SEO_REGISTRY.flatMap((entry) => [
  entry.pathPrefix,
  `${entry.pathPrefix}/ar`,
]) as readonly string[];

const REGION_PREFIX_PATTERN = REGIONAL_SEO_REGISTRY.map((entry) => entry.region).join("|");

export const LEGACY_REDIRECTS = {
  regionalBlog: ["/sa/blog", "/syr/blog", "/uae/blog"],
  regionalArabicBlog: ["/ar/blog", "/sa/ar/blog", "/syr/ar/blog", "/uae/ar/blog"],
  regionalWork: ["/sa/our-work", "/syr/our-work", "/uae/our-work"],
  regionalArabicWork: ["/sa/ar/our-work", "/syr/ar/our-work", "/uae/ar/our-work"],
} as const;

/** Country corporate pages superseded by the bilingual global site. */
export const COUNTRY_PAGE_REDIRECTS: Readonly<Record<string, string>> = Object.fromEntries(
  PUBLIC_REGION_PREFIXES.flatMap(prefix => {
    const language = prefix.endsWith("/ar") ? "ar" : "en";
    return [
      [prefix, `${prefix}/services`],
      [`${prefix}/about`, COUNSELO_ABOUT_PATHS[language]],
      [`${prefix}/contact`, COUNSELO_CONTACT_PATHS[language]],
    ];
  }),
);

/** Resolve the full request in one hop, including old flat-file and slash variants. */
export function countryPageRedirect(input: string): string | undefined {
  const suffixStart = input.search(/[?#]/);
  const path = (suffixStart < 0 ? input : input.slice(0, suffixStart)).replace(/\/+$/, "");
  const flat = /^\/__pages\/(sa|syr|uae)(-ar)?(?:-(about|contact))?\.html$/i.exec(path);
  const source = (flat ? `/${flat[1]}${flat[2] ? "/ar" : ""}${flat[3] ? `/${flat[3]}` : ""}` : path).toLowerCase();
  const target = COUNTRY_PAGE_REDIRECTS[source];
  if (!target) return undefined;
  const suffix = suffixStart < 0 ? "" : input.slice(suffixStart);
  // Preserve the originating jurisdiction for legacy, service-specific contact links.
  if (source.endsWith("/contact") && /^\?/.test(suffix)) {
    const [search, hash] = suffix.slice(1).split("#", 2);
    const params = new URLSearchParams(search);
    if (["service", "problem", "topic", "work", "consultation"].some(key => params.has(key))) {
      params.set("region", source.split("/")[1]);
      return `${target}?${params}${hash === undefined ? "" : `#${hash}`}`;
    }
  }
  return target + suffix;
}

/** Legacy policy documents share one bilingual destination with two section anchors. */
export const POLICY_PAGE_REDIRECTS: Readonly<Record<string, string>> = Object.fromEntries(
  ["", "/ar", ...PUBLIC_REGION_PREFIXES].flatMap(prefix => {
    const destination = COUNSELO_PRIVACY_TERMS_PATHS[prefix.endsWith("/ar") ? "ar" : "en"];
    return [
      [`${prefix}/privacy-policy`, destination + "#privacy"],
      [`${prefix}/terms-of-service`, destination + "#terms"],
    ];
  }),
);

export function policyPageRedirect(input: string): string | undefined {
  const [resource] = input.split("#", 1);
  const queryStart = resource.indexOf("?");
  const path = (queryStart < 0 ? resource : resource.slice(0, queryStart)).replace(/\/+$/, "").toLowerCase();
  // Both production servers also matched slash/hyphen aliases by the old flat
  // filename and served that same file directly from /__pages/.
  const filename = path.startsWith("/__pages/") ? path.slice("/__pages/".length) : routeToFlatFilename(path);
  const flat = /^(?:(sa|syr|uae)-)?(ar-)?(privacy-policy|terms-of-service)\.html$/.exec(filename);
  if (!flat) return undefined;
  const source = `${flat[1] ? "/" + flat[1] : ""}${flat[2] ? "/ar" : ""}/${flat[3]}`;
  const target = POLICY_PAGE_REDIRECTS[source];
  if (!target || queryStart < 0) return target;
  const [document, section] = target.split("#");
  return `${document}${resource.slice(queryStart)}#${section}`;
}

export function migratedPublicPageRedirect(input: string): string | undefined {
  return countryPageRedirect(input) ?? policyPageRedirect(input);
}

/** Language counterpart for every canonical route, preserving filters and fragments. */
export function getAlternateLanguagePath(input: string): string {
  const suffixStart = input.search(/[?#]/);
  const path = suffixStart < 0 ? input : input.slice(0, suffixStart);
  const suffix = suffixStart < 0 ? "" : input.slice(suffixStart);
  if (path === "/blog") return "/blog/ar" + suffix;
  if (path === "/blog/ar") return "/blog" + suffix;
  if (path.startsWith("/blog/en/")) return path.replace("/blog/en/", "/blog/ar/") + suffix;
  if (path.startsWith("/blog/ar/")) return path.replace("/blog/ar/", "/blog/en/") + suffix;
  const regional = /^\/(sa|syr|uae)(\/ar)?(\/.*)?$/.exec(path);
  if (regional) return `/${regional[1]}${regional[2] ? "" : "/ar"}${regional[3] ?? ""}${suffix}`;
  if (path === "/" || path === "/ar") return (path === "/" ? "/ar" : "/") + suffix;
  return (path.startsWith("/ar/") ? path.slice(3) : "/ar" + path) + suffix;
}

export function routeToFlatFilename(route: string): string {
  return `${route.replace(/^\//, "").replace(/\//g, "-")}.html`;
}

export function toArabicRoute(route: string): string {
  const match = route.match(new RegExp(`^/(${REGION_PREFIX_PATTERN})(.*)$`));
  if (!match) return route;
  return `/${match[1]}/ar${match[2]}`;
}

/** The complete build-time inventory for the public renderer. */
export function getPublicRouteInventory(): string[] {
  const englishRoutes = REGIONAL_SEO_REGISTRY.flatMap(({ region, pathPrefix }) => [
    `${pathPrefix}/services`,
    ...getServicesForRegion(region as Region).map((service) => `${pathPrefix}/services/${service.slug}`),
  ]);
  return [
    "/",
    "/ar",
    ...Object.values(COUNSELO_ABOUT_PATHS),
    ...Object.values(COUNSELO_CONTACT_PATHS),
    ...Object.values(COUNSELO_PRIVACY_TERMS_PATHS),
    ...Object.values(ABDULLAH_PROFILE_PATHS),
    ...Object.values(OMAR_ABDULLAH_PROFILE_PATHS),
    ...Object.values(BAGHDADI_LAW_PROFILE_PATHS),
    ...englishRoutes,
    ...englishRoutes.map(toArabicRoute),
    "/blog",
    "/blog/ar",
    "/legal-library",
    "/ar/legal-library",
    "/urgent-legal-assistance",
    "/ar/urgent-legal-assistance",
    ...Object.values(UAE_SYRIA_CONSULTATION_PATHS),
    "/our-work",
    "/ar/our-work",
  ];
}

export function canonicalPublicUrl(path: string): string {
  return `${PUBLIC_BASE_URL}${path === "/" ? "/" : path}`;
}

export type BlogLanguage = "en" | "ar";

export type BilingualBlogContent = {
  titleEn?: string | null;
  titleAr?: string | null;
  excerptEn?: string | null;
  excerptAr?: string | null;
  seoTitleEn?: string | null;
  seoTitleAr?: string | null;
  seoDescriptionEn?: string | null;
  seoDescriptionAr?: string | null;
  bodyEn?: string | null;
  bodyAr?: string | null;
  contentEn?: Array<{ body?: string | null }> | null;
  contentAr?: Array<{ body?: string | null }> | null;
};

function hasWrittenContent(body: string | null | undefined, sections: Array<{ body?: string | null }> | null | undefined): boolean {
  return Boolean(body?.trim() || sections?.some((section) => section.body?.trim()));
}

function normalizedComparableText(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:nbsp|amp|lt|gt|quot|#39);/gi, " ")
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("en");
}

function normalizedArticleText(
  body: string | null | undefined,
  sections: Array<{ body?: string | null }> | null | undefined,
): string {
  return normalizedComparableText([
    body ?? "",
    ...(sections ?? []).map((section) => section.body ?? ""),
  ].join(" "));
}

const CONTENT_PLACEHOLDER_PATTERNS = [
  /\benglish legal text\b/i,
  /\barabic legal text\b/i,
  /\blorem ipsum\b/i,
  /\b(?:todo|tbd)\b/i,
  /النص القانوني (?:العربي|الإنجليزي)/,
];

export function containsPublishingPlaceholder(value: string | null | undefined): boolean {
  const normalized = normalizedComparableText(value);
  return CONTENT_PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function isRouteLikeSeoTitle(value: string | null | undefined): boolean {
  const title = (value ?? "").trim();
  return /^\/?(?:blog|ar\/blog|our-work)\//i.test(title)
    || /^https?:\/\//i.test(title)
    || (/^\//.test(title) && !/\s/.test(title));
}

export function safeSeoTitle(primary: string | null | undefined, fallback: string | null | undefined): string {
  const preferred = (primary ?? "").trim();
  if (preferred && !isRouteLikeSeoTitle(preferred) && !containsPublishingPlaceholder(preferred)) return preferred;
  return (fallback ?? "").trim();
}

/**
 * Only complete, independently readable translations receive language URLs.
 * This deliberately excludes partial or automatically translated records.
 */
export function hasQualityBilingualBlogContent(post: BilingualBlogContent): boolean {
  const complete = [
    post.titleEn,
    post.titleAr,
    post.excerptEn,
    post.excerptAr,
    post.seoTitleEn,
    post.seoTitleAr,
    post.seoDescriptionEn,
    post.seoDescriptionAr,
  ].every((value) => Boolean(value?.trim()))
    && hasWrittenContent(post.bodyEn, post.contentEn)
    && hasWrittenContent(post.bodyAr, post.contentAr);
  if (!complete) return false;

  const distinctMetadata = [
    [post.titleEn, post.titleAr],
    [post.excerptEn, post.excerptAr],
    [post.seoTitleEn, post.seoTitleAr],
    [post.seoDescriptionEn, post.seoDescriptionAr],
  ].every(([english, arabic]) =>
    normalizedComparableText(english) !== normalizedComparableText(arabic),
  );
  const englishArticle = normalizedArticleText(post.bodyEn, post.contentEn);
  const arabicArticle = normalizedArticleText(post.bodyAr, post.contentAr);
  const englishMetadata = normalizedComparableText([
    post.titleEn,
    post.excerptEn,
    post.seoTitleEn,
    post.seoDescriptionEn,
  ].join(" "));
  const arabicMetadata = normalizedComparableText([
    post.titleAr,
    post.excerptAr,
    post.seoTitleAr,
    post.seoDescriptionAr,
  ].join(" "));
  return distinctMetadata
    && englishArticle !== arabicArticle
    && !containsPublishingPlaceholder(englishArticle)
    && !containsPublishingPlaceholder(arabicArticle)
    && /[a-z]/i.test(`${englishMetadata} ${englishArticle}`)
    && /[\u0600-\u06ff]/u.test(`${arabicMetadata} ${arabicArticle}`);
}

export function blogPath(slug: string, language: BlogLanguage = "en"): string {
  return `/blog/${language}/${slug}`;
}

export function blogLanguageAlternates(slug: string): Array<[string, string]> {
  return [
    ["en", canonicalPublicUrl(blogPath(slug, "en"))],
    ["ar", canonicalPublicUrl(blogPath(slug, "ar"))],
    ["x-default", canonicalPublicUrl(blogPath(slug, "en"))],
  ];
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function dateOnly(value: string | Date | null | undefined): string | undefined {
  if (!value) return undefined;
  return value instanceof Date ? value.toISOString().slice(0, 10) : value.slice(0, 10);
}

function latestDate(values: Array<string | Date | null | undefined>): string | undefined {
  return values.map(dateOnly).filter((value): value is string => Boolean(value)).sort().at(-1);
}

export function buildHreflangLinks(path: string): string[] {
  const profileAlternates = [ABDULLAH_PROFILE_ALTERNATES, OMAR_ABDULLAH_PROFILE_ALTERNATES, BAGHDADI_LAW_PROFILE_ALTERNATES]
    .find(alternates => alternates.some(({ href }) => href === path));
  if (profileAlternates) {
    return profileAlternates.map(({ hrefLang, href }) => `${hrefLang}|${canonicalPublicUrl(href)}`);
  }
  if (/^(?:\/(?:sa|syr|uae)(?:\/ar)?\/services|(?:\/ar)?)\/urgent-legal-assistance$/.test(path)) {
    return [
      ["en", "/urgent-legal-assistance"], ["ar", "/ar/urgent-legal-assistance"],
      ...REGIONAL_SEO_REGISTRY.flatMap(entry => [
        [entry.hreflang.en, `${entry.pathPrefix}/services/urgent-legal-assistance`],
        [entry.hreflang.ar, `${entry.pathPrefix}/ar/services/urgent-legal-assistance`],
      ]),
      ["x-default", "/urgent-legal-assistance"],
    ].map(([language, target]) => `${language}|${canonicalPublicUrl(target)}`);
  }
  if (path === "/" || path === "/ar") {
    return [
      ["x-default", "/"],
      ["en", "/"],
      ["ar", "/ar"],
    ].map(([language, target]) => `${language}|${canonicalPublicUrl(target)}`);
  }
  const sharedPair = [COUNSELO_ABOUT_PATHS, COUNSELO_CONTACT_PATHS, COUNSELO_PRIVACY_TERMS_PATHS, UAE_SYRIA_CONSULTATION_PATHS].find(({ en, ar }) => path === en || path === ar);
  if (sharedPair) {
    return [
      ["en", sharedPair.en],
      ["ar", sharedPair.ar],
      ["x-default", sharedPair.en],
    ].map(([language, target]) => `${language}|${canonicalPublicUrl(target)}`);
  }
  const regionMatch = path.match(new RegExp(`^/(${REGION_PREFIX_PATTERN})(/ar)?(?=/|$)`));
  const currentRegion = regionMatch?.[1] as Region | undefined;
  if (currentRegion && /^\/(?:sa|syr|uae)(?:\/ar)?\/services$/.test(path)) {
    const profile = REGIONAL_SEO_REGISTRY.find(entry => entry.region === currentRegion)!;
    const english = `${profile.pathPrefix}/services`;
    return [
      [profile.hreflang.en, english],
      [profile.hreflang.ar, `${profile.pathPrefix}/ar/services`],
      ["x-default", english],
    ].map(([language, target]) => `${language}|${canonicalPublicUrl(target)}`);
  }
  if (currentRegion === "uae") {
    const basePath = path.replace(/^\/uae(\/ar)?/, "");
    const profile = REGIONAL_SEO_REGISTRY.find((entry) => entry.region === currentRegion)!;
    return [
      [profile.hreflang.en, `/uae${basePath}`],
      [profile.hreflang.ar, `/uae/ar${basePath}`],
      ["x-default", "/"],
    ].map(([language, target]) => `${language}|${canonicalPublicUrl(target)}`);
  }
  const basePath = path.replace(new RegExp(`^/(${REGION_PREFIX_PATTERN})(/ar)?`), "");
  const serviceSlug = path.match(/\/services\/([^/]+)/)?.[1];
  const eligibleRegions = serviceSlug
    ? REGIONAL_SEO_REGISTRY.filter((entry) => entry.region !== "uae" && entry.serviceSlugs.includes(serviceSlug))
    : REGIONAL_SEO_REGISTRY.filter((entry) => entry.region === "sa" || entry.region === "syr");
  return [
    ...eligibleRegions.flatMap((entry) => [
      [entry.hreflang.en, `${entry.pathPrefix}${basePath}`],
      [entry.hreflang.ar, `${entry.pathPrefix}/ar${basePath}`],
    ]),
    ["x-default", "/"],
  ].map(([language, target]) => `${language}|${canonicalPublicUrl(target)}`);
}

export type PublicHtmlMetadata = {
  title: string;
  description: string;
  canonical: string;
  language: "en" | "ar";
};

export function buildBlogHtmlMetadata(input: {
  slug: string;
  title: string;
  description: string;
  language: "en" | "ar";
}): PublicHtmlMetadata {
  return {
    title: input.title,
    description: input.description,
    canonical: canonicalPublicUrl(blogPath(input.slug, input.language)),
    language: input.language,
  };
}

export function buildWorkHtmlMetadata(input: {
  slug: string;
  title: string;
  description: string;
  language: "en" | "ar";
}): PublicHtmlMetadata {
  const basePath = input.language === "ar" ? "/ar/our-work" : "/our-work";
  return {
    title: input.title,
    description: input.description,
    canonical: canonicalPublicUrl(`${basePath}/${input.slug}`),
    language: input.language,
  };
}

export type DiscoveryPost = {
  slug: string;
  titleEn: string;
  titleAr: string;
  excerptEn: string;
  excerptAr: string;
  date: string;
  updatedAt?: string | Date | null;
  seoTitleEn?: string | null;
  seoTitleAr?: string | null;
  seoDescriptionEn?: string | null;
  seoDescriptionAr?: string | null;
  bodyEn?: string | null;
  bodyAr?: string | null;
  contentEn?: Array<{ body?: string | null }> | null;
  contentAr?: Array<{ body?: string | null }> | null;
  bilingual?: boolean;
};

export type DiscoveryWorkSample = {
  slug: string;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  date: string;
  updatedAt?: string | Date | null;
  published?: boolean;
  fileSize?: number;
  fileMimeType?: string;
  documentEditionPublishedAt?: string;
};

/** PDFs have one canonical URL and are not language variants of their HTML case pages. */
export function buildWorkDocumentSitemapEntries(
  samples: Array<Partial<WorkDocumentMetadata> & { slug: string; date?: string }>,
): string[] {
  const entries = new Map<string, string>();
  for (const sample of samples) {
    const path = publicWorkDocumentPath({
      ...sample,
      published: sample.published === true,
      fileSize: sample.fileSize ?? 0,
      fileMimeType: sample.fileMimeType ?? "",
    });
    if (!path) continue;
    const modified = dateOnly(sample.documentEditionPublishedAt) ?? dateOnly(sample.updatedAt) ?? dateOnly(sample.date);
    entries.set(path, `  <url>\n    <loc>${escapeXml(canonicalPublicUrl(path))}</loc>${modified ? `\n    <lastmod>${escapeXml(modified)}</lastmod>` : ""}\n  </url>`);
  }
  return [...entries.values()];
}

function sitemapEntry(url: string, lastmod: string, links: Array<[string, string]>): string {
  return `  <url>\n    <loc>${escapeXml(url)}</loc>\n${links
    .map(([language, target]) => `    <xhtml:link rel="alternate" hreflang="${language}" href="${target}"/>`)
    .join("\n")}\n    <changefreq>monthly</changefreq>\n    <priority>0.75</priority>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n  </url>`;
}

export function buildDynamicSitemap(
  baseXml: string,
  posts: DiscoveryPost[],
  samples: DiscoveryWorkSample[],
): string {
  let xml = baseXml
    .replace(/\s*<url>\s*<loc>https:\/\/counselo-legal\.com\/blog\/([^<]+)<\/loc>[\s\S]*?<\/url>/g, (entry, suffix: string) => suffix === "ar" ? entry : "")
    .replace(/\s*<url>\s*<loc>https:\/\/counselo-legal\.com\/(?:ar\/)?our-work\/[^<]+<\/loc>[\s\S]*?<\/url>/g, "")
    .replace(/\s*<url>\s*<loc>https:\/\/counselo-legal\.com\/documents\/[^<]+<\/loc>[\s\S]*?<\/url>/g, "");
  const publishedSamples = samples.filter(sample => sample.published !== false);
  const bilingualPosts = posts.filter((post) =>
    post.bilingual === true || hasQualityBilingualBlogContent(post),
  );
  const entries = bilingualPosts.flatMap((post) => {
    const modified = dateOnly(articleModifiedAt(ARTICLE_CONTEXT[post.slug]?.editorialUpdatedAt, post.updatedAt, post.date)) ?? post.date;
    const links = blogLanguageAlternates(post.slug);
    return [
      sitemapEntry(canonicalPublicUrl(blogPath(post.slug, "en")), modified, links),
      sitemapEntry(canonicalPublicUrl(blogPath(post.slug, "ar")), modified, links),
    ];
  });
  const workEntries = publishedSamples.flatMap((sample) => {
    const modified = dateOnly(workModifiedAt(sample.slug, sample.updatedAt, sample.date)) ?? sample.date;
    const enPath = `/our-work/${sample.slug}`;
    const arPath = `/ar/our-work/${sample.slug}`;
    if (!sample.titleEn) return [sitemapEntry(canonicalPublicUrl(arPath), modified, [["x-default", canonicalPublicUrl(arPath)] as [string, string]])];
    if (!sample.titleAr) return [sitemapEntry(canonicalPublicUrl(enPath), modified, [["x-default", canonicalPublicUrl(enPath)] as [string, string]])];
    const links: Array<[string, string]> = [["en", canonicalPublicUrl(enPath)], ["ar", canonicalPublicUrl(arPath)], ["x-default", canonicalPublicUrl(enPath)]];
    return [sitemapEntry(canonicalPublicUrl(enPath), modified, links), sitemapEntry(canonicalPublicUrl(arPath), modified, links)];
  });
  const addIndexLastmod = (url: string, date: string | undefined) => {
    if (!date) return;
    xml = xml.replace(/<url>[\s\S]*?<\/url>/g, entry => {
      if (!entry.includes(`<loc>${url}</loc>`)) return entry;
      const previous = [...entry.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(match => match[1]);
      const modified = latestDate([...previous, date]);
      return entry.replace(/\s*<lastmod>[^<]*<\/lastmod>/g, "")
        .replace(/\s*<\/url>/, `\n    <lastmod>${modified}</lastmod>\n  </url>`);
    });
  };
  const latestBlog = latestDate(bilingualPosts.map((post) => articleModifiedAt(ARTICLE_CONTEXT[post.slug]?.editorialUpdatedAt, post.updatedAt, post.date) ?? post.date));
  addIndexLastmod(canonicalPublicUrl("/blog"), latestBlog);
  addIndexLastmod(canonicalPublicUrl("/blog/ar"), latestBlog);
  const latestWork = latestDate(publishedSamples.map((sample) => workModifiedAt(sample.slug, sample.updatedAt, sample.date) ?? sample.date));
  const latestLibrary = latestDate([
    ...bilingualPosts.map((post) => articleModifiedAt(ARTICLE_CONTEXT[post.slug]?.editorialUpdatedAt, post.updatedAt, post.date) ?? post.date),
    ...publishedSamples.map((sample) => workModifiedAt(sample.slug, sample.updatedAt, sample.date) ?? sample.date),
  ]);
  addIndexLastmod(canonicalPublicUrl("/legal-library"), latestLibrary);
  addIndexLastmod(canonicalPublicUrl("/ar/legal-library"), latestLibrary);
  addIndexLastmod(canonicalPublicUrl("/our-work"), latestWork);
  addIndexLastmod(canonicalPublicUrl("/ar/our-work"), latestWork);
  const allEntries = [...entries, ...workEntries, ...buildWorkDocumentSitemapEntries(publishedSamples)];
  return xml.replace("</urlset>", `${allEntries.length ? `\n${allEntries.join("\n")}\n` : ""}</urlset>`);
}

export function buildDiscoveryFeed(
  posts: DiscoveryPost[],
  samples: DiscoveryWorkSample[],
): string {
  const items = [
    ...posts.filter((post) => post.bilingual === true || hasQualityBilingualBlogContent(post)).flatMap((post) => [
      { title: post.titleEn, description: post.excerptEn, url: canonicalPublicUrl(blogPath(post.slug, "en")), modified: articleModifiedAt(ARTICLE_CONTEXT[post.slug]?.editorialUpdatedAt, post.updatedAt, post.date) ?? post.date },
      { title: post.titleAr, description: post.excerptAr, url: canonicalPublicUrl(blogPath(post.slug, "ar")), modified: articleModifiedAt(ARTICLE_CONTEXT[post.slug]?.editorialUpdatedAt, post.updatedAt, post.date) ?? post.date },
    ]),
    ...samples.flatMap((sample) => [
      ...(sample.titleEn ? [{ title: sample.titleEn, description: sample.summaryEn, url: canonicalPublicUrl(`/our-work/${sample.slug}`), modified: workModifiedAt(sample.slug, sample.updatedAt, sample.date) ?? sample.date }] : []),
      ...(sample.titleAr ? [{ title: sample.titleAr, description: sample.summaryAr, url: canonicalPublicUrl(`/ar/our-work/${sample.slug}`), modified: workModifiedAt(sample.slug, sample.updatedAt, sample.date) ?? sample.date }] : []),
    ]),
  ].sort((a, b) => Date.parse(String(b.modified)) - Date.parse(String(a.modified))).slice(0, 50);
  const lastBuildDate = items[0]?.modified ? new Date(items[0].modified).toUTCString() : new Date(0).toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>CounselO Legal Articles and Work</title>\n    <link>${PUBLIC_BASE_URL}/</link>\n    <description>Recently published legal articles and redacted professional work from CounselO Legal.</description>\n    <language>en</language>\n    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>\n${items.map((item) => `    <item>\n      <title>${escapeXml(item.title)}</title>\n      <link>${escapeXml(item.url)}</link>\n      <guid isPermaLink="true">${escapeXml(item.url)}</guid>\n      <description>${escapeXml(item.description)}</description>\n      <pubDate>${escapeXml(new Date(item.modified).toUTCString())}</pubDate>\n    </item>`).join("\n")}\n  </channel>\n</rss>`;
}

export function buildNotFoundHtml(shellHtml?: string, title = "Page Not Found | CounselO Legal"): string {
  const head = `<title>${title}</title><meta name="robots" content="noindex, nofollow">`;
  if (shellHtml) return shellHtml.replace("<!--app-head-->", head);
  return `<!doctype html><html><head>${head}</head><body><h1>Page not found</h1></body></html>`;
}
