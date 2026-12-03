import { writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import {
  buildDiscoveryFeed,
  buildDynamicSitemap,
  buildHreflangLinks,
  getServicesForRegion,
} from "@workspace/api-zod";
import { repairPublicBlogPost } from "../../../api-server/src/lib/public-blog-repairs.js";
import { repairPublicWorkSample } from "../../../api-server/src/lib/public-work-repairs.js";
import { getLegalProblemPages, getLegalProblemLanguageAlternates, legalProblemPath } from "../lib/legal-problem-pages.js";
import { loadPublishedBuildInventory } from "./published-build-inventory.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "../..");

const { BASE_URL, CORE_PAGES, BLOG_BASE_PATH, LEGAL_LIBRARY_BASE_PATH, WORK_BASE_PATH } =
  await import("../data/sitemap-sources.js");

const SA_SERVICE_SLUGS: string[] = getServicesForRegion("sa").map((s) => s.slug);
const SYR_SERVICE_SLUGS: string[] = getServicesForRegion("syr").map((s) => s.slug);
const UAE_SERVICE_SLUGS: string[] = getServicesForRegion("uae").map((s) => s.slug);

function sharedHreflang(path: string): string {
  const normalizedPath = path === "" ? "/" : path;
  return buildHreflangLinks(normalizedPath)
    .map((link) => {
      const [language, target] = link.split("|");
      return `    <xhtml:link rel="alternate" hreflang="${language}" href="${target}"/>`;
    })
    .join("\n");
}

function urlEntry(
  path: string,
  changefreq: string,
  priority: string,
  alternates?: Array<{ hrefLang: string; href: string }>,
): string {
  const loc = path === "" ? `${BASE_URL}/` : `${BASE_URL}${path}`;
  return `  <url>
    <loc>${loc}</loc>${corePageImages(path)}
${alternates ? alternates.map(({ hrefLang, href }) => `    <xhtml:link rel="alternate" hreflang="${hrefLang}" href="${href}"/>`).join("\n") : sharedHreflang(path)}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

// Only list images published on these core pages. Other page families keep
// their own imagery; a founder portrait must not become every page's image.
function corePageImages(path: string): string {
  const images: string[] = [];
  if (/^(?:\/?|\/ar|(?:\/ar)?\/about)$/.test(path)) {
    images.push(`${BASE_URL}/logo.png`);
  }
  if (/^(?:\/ar)?\/about$/.test(path)) {
    images.push(`${BASE_URL}/omar-baghdadi.jpg`);
  }
  return images.map(url => `\n    <image:image><image:loc>${url}</image:loc></image:image>`).join("");
}

function urlEntryLanguageVariant(
  fullUrl: string,
  englishUrl: string,
  arabicUrl: string,
  changefreq: string,
  priority: string,
): string {
  return `  <url>
    <loc>${fullUrl}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${englishUrl}"/>
    <xhtml:link rel="alternate" hreflang="ar" href="${arabicUrl}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${englishUrl}"/>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

const entries: string[] = [];
entries.push("  <!-- ===== ROOT & CORE PAGES ===== -->");
for (const page of CORE_PAGES) {
  entries.push(urlEntry(page.path, page.changefreq, page.priority));
}

entries.push("\n  <!-- ===== SA SERVICE PAGES ===== -->");
for (const slug of SA_SERVICE_SLUGS) {
  entries.push(urlEntry(`/sa/services/${slug}`, "monthly", "0.9"));
  entries.push(urlEntry(`/sa/ar/services/${slug}`, "monthly", "0.9"));
}

entries.push("\n  <!-- ===== SYR SERVICE PAGES ===== -->");
for (const slug of SYR_SERVICE_SLUGS) {
  entries.push(urlEntry(`/syr/services/${slug}`, "monthly", "0.9"));
  entries.push(urlEntry(`/syr/ar/services/${slug}`, "monthly", "0.9"));
}

entries.push("\n  <!-- ===== UAE SERVICE PAGES ===== -->");
for (const slug of UAE_SERVICE_SLUGS) {
  entries.push(urlEntry(`/uae/services/${slug}`, "monthly", "0.9"));
  entries.push(urlEntry(`/uae/ar/services/${slug}`, "monthly", "0.9"));
}

entries.push("\n  <!-- ===== LEGAL PROBLEM PAGES ===== -->");
for (const region of ["sa", "syr", "uae"] as const) {
  for (const page of getLegalProblemPages(region)) {
    const enPath = legalProblemPath(region, "en", page.parentServiceSlug, page.slug);
    const arPath = legalProblemPath(region, "ar", page.parentServiceSlug, page.slug);
    const alternates = getLegalProblemLanguageAlternates(page);
    entries.push(urlEntry(enPath, "monthly", "0.8", alternates));
    entries.push(urlEntry(arPath, "monthly", "0.8", alternates));
  }
}

// Blog index — English and Arabic each have their own crawlable URL.
entries.push("\n  <!-- ===== BLOG ===== -->");
const blogIndexEn = `${BASE_URL}${BLOG_BASE_PATH}`;
const blogIndexAr = `${BASE_URL}${BLOG_BASE_PATH}/ar`;
entries.push(urlEntryLanguageVariant(blogIndexEn, blogIndexEn, blogIndexAr, "weekly", "0.8"));
entries.push(urlEntryLanguageVariant(blogIndexAr, blogIndexEn, blogIndexAr, "weekly", "0.8"));

entries.push("\n  <!-- ===== LEGAL LIBRARY ===== -->");
const libraryIndexEn = `${BASE_URL}${LEGAL_LIBRARY_BASE_PATH}`;
const libraryIndexAr = `${BASE_URL}/ar${LEGAL_LIBRARY_BASE_PATH}`;
entries.push(urlEntryLanguageVariant(libraryIndexEn, libraryIndexEn, libraryIndexAr, "weekly", "0.9"));
entries.push(urlEntryLanguageVariant(libraryIndexAr, libraryIndexEn, libraryIndexAr, "weekly", "0.9"));

entries.push("\n  <!-- ===== OUR WORK ===== -->");
const workIndexEn = `${BASE_URL}${WORK_BASE_PATH}`;
const workIndexAr = `${BASE_URL}/ar${WORK_BASE_PATH}`;
entries.push(urlEntryLanguageVariant(workIndexEn, workIndexEn, workIndexAr, "weekly", "0.85"));
entries.push(urlEntryLanguageVariant(workIndexAr, workIndexEn, workIndexAr, "weekly", "0.85"));

// Use the same published-record projections, revision precision, language
// eligibility, PDF rules and feed ordering as the runtime discovery routes.
const BlogRow = z.object({
  slug: z.string(), date: z.string(), updatedAt: z.string().nullish(),
  titleEn: z.string(), titleAr: z.string(), excerptEn: z.string(), excerptAr: z.string(),
  bilingual: z.boolean().optional(),
}).passthrough();
const WorkRow = z.object({
  slug: z.string(), date: z.string(), updatedAt: z.string().nullish(),
  titleEn: z.string(), titleAr: z.string(), summaryEn: z.string(), summaryAr: z.string(),
  published: z.boolean(), fileSize: z.number(), fileMimeType: z.string(),
  documentEditionPublishedAt: z.string().optional(),
}).passthrough();
const blogApiUrl = process.env.BLOG_API_URL?.trim();
const [blogRows, workRows] = await Promise.all([
  loadPublishedBuildInventory("blogs", blogApiUrl ? [blogApiUrl] : [
    `${BASE_URL}/api/blog/posts/discovery`, `${BASE_URL}/api/blog/posts`,
  ]),
  loadPublishedBuildInventory("work", [process.env.WORK_API_URL?.trim() || `${BASE_URL}/api/work`]),
]);
const posts = z.array(BlogRow).parse(blogRows).map(repairPublicBlogPost);
const samples = z.array(WorkRow).parse(workRows).map(repairPublicWorkSample);

function sitemapBucket(url: string): "core" | "uae-services" | "sa-services" | "syr-services" | "blog" | "work" {
  const pathname = new URL(url).pathname;
  if (/^\/uae\/(?:ar\/)?services\//.test(pathname)) return "uae-services";
  if (/^\/sa\/(?:ar\/)?services\//.test(pathname)) return "sa-services";
  if (/^\/syr\/(?:ar\/)?services\//.test(pathname)) return "syr-services";
  if (pathname === "/blog" || pathname.startsWith("/blog/")) return "blog";
  if (pathname === "/our-work" || pathname.startsWith("/our-work/") || pathname === "/ar/our-work" || pathname.startsWith("/ar/our-work/") || pathname.startsWith("/documents/")) return "work";
  return "core";
}

function renderUrlset(urlEntries: string[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"${urlEntries.some(entry => entry.includes("<image:image>")) ? '\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : ""}>

${urlEntries.join("\n")}

</urlset>
`;
}

const buckets: Record<ReturnType<typeof sitemapBucket>, string[]> = {
  core: [],
  "uae-services": [],
  "sa-services": [],
  "syr-services": [],
  blog: [],
  work: [],
};
for (const match of entries.join("\n").matchAll(/<url>[\s\S]*?<\/url>/g)) {
  const loc = match[0].match(/<loc>([^<]+)<\/loc>/)?.[1];
  if (loc) buckets[sitemapBucket(loc)].push(match[0]);
}

const sitemapFiles = [
  ["core", "sitemap-core.xml"],
  ["uae-services", "sitemap-uae-services.xml"],
  ["sa-services", "sitemap-sa-services.xml"],
  ["syr-services", "sitemap-syr-services.xml"],
  ["blog", "sitemap-blog.xml"],
  ["work", "sitemap-work.xml"],
] as const;
for (const [bucket, filename] of sitemapFiles) {
  const base = renderUrlset(buckets[bucket]);
  const xml = bucket === "blog" ? buildDynamicSitemap(base, posts, [])
    : bucket === "work" ? buildDynamicSitemap(base, [], samples) : base;
  writeFileSync(resolve(rootDir, "public", filename), xml, "utf-8");
}


const outPath = resolve(rootDir, "public/sitemap.xml");
const sitemapIndex = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapFiles.map(([, filename]) => `  <sitemap><loc>${BASE_URL}/${filename}</loc></sitemap>`).join("\n")}
</sitemapindex>
`;
writeFileSync(outPath, sitemapIndex, "utf-8");

writeFileSync(resolve(rootDir, "public/feed.xml"), buildDiscoveryFeed(posts, samples), "utf-8");
console.log(
  `[sitemap] wrote index and ${sitemapFiles.length} purpose-specific sitemaps (${SA_SERVICE_SLUGS.length} SA services, ${SYR_SERVICE_SLUGS.length} SYR services, ${UAE_SERVICE_SLUGS.length} UAE services)`,
);
