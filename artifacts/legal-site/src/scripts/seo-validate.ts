/**
 * seo-validate.ts
 * Run: pnpm --filter @workspace/legal-site run seo:validate
 *
 * Reads all prerendered HTML files under dist/public and validates each page
 * against a set of SEO rules. Writes:
 *   - seo-validation-report.md   (human-readable summary)
 *   - seo-validation-report.json (machine-readable full detail)
 */

import { getAlternateLanguagePath } from "@workspace/api-zod/browser";
import { jurisdictionEditorialContent, jurisdictionAdviceForContaminationCheck } from "../lib/jurisdiction-audit-content";
import { readJsonLd, auditStructuredData, schemaTypes as typesOfSchema } from "../lib/structured-data-audit";
import { siteSectionMeta } from "../lib/site-section-meta";
import { homepageContent } from "../components/home/homepage-content";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { schemaNodes, validateSchemaSemantics } from "../lib/schema-semantics";
import { saudiTermsOutsideJurisdictionBoundaries } from "../lib/jurisdiction-copy-check";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, "../../dist/public");
const PAGES = path.join(DIST, "__pages");
const BASE = "https://counselo-legal.com";

// ── helpers ─────────────────────────────────────────────────────────────────

function decode(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function meta(html: string, attr: string, name: string): string {
  for (const pat of [
    new RegExp(
      `<meta\\b[^>]*\\b${attr}="${escapeRe(name)}"[^>]*\\bcontent="([^"]*)"`,
      "i",
    ),
    new RegExp(
      `<meta\\b[^>]*\\bcontent="([^"]*)"[^>]*\\b${attr}="${escapeRe(name)}"`,
      "i",
    ),
  ]) {
    const m = html.match(pat);
    if (m) return decode(m[1]);
  }
  return "";
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function title(html: string): string {
  const m = html.match(/<title\b[^>]*>([^<]+)<\/title>/i);
  return m ? decode(m[1].trim()) : "";
}

function canonical(html: string): string {
  const m =
    html.match(/<link\b[^>]*\brel="canonical"[^>]*\bhref="([^"]*)"/i) ||
    html.match(/<link\b[^>]*\bhref="([^"]*)"[^>]*\brel="canonical"/i);
  return m ? m[1] : "";
}

function hreflangTags(html: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /<link\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const attrs = m[1];
    if (!/rel="alternate"/i.test(attrs)) continue;
    const lang = attrs.match(/hrefLang="([^"]*)"/i)?.[1];
    const href = attrs.match(/href="([^"]*)"/i)?.[1];
    if (lang && href) out[lang] = href;
  }
  return out;
}

function h1s(html: string): string[] {
  const re = /<h1\b[^>]*>(.*?)<\/h1>/gis;
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    out.push(decode(m[1].replace(/<[^>]+>/g, "").trim()));
  }
  return out;
}

function imagesWithoutAlt(html: string): number {
  let count = 0;
  const re = /<img\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    if (!/\balt="/i.test(m[1])) count++;
  }
  return count;
}

function internalLinksFromBody(html: string): string[] {
  const body = html
    .replace(/<header\b[^>]*class="[^"]*\bcounselo-header\b[^"]*"[^>]*>[\s\S]*?<\/header>/gi, "")
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, "")
    .replace(/<footer\b[\s\S]*?<\/footer>/gi, "");
  const re = /<a\b[^>]*\bhref="(\/[^"]*)"/gi;
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) out.push(m[1]);
  return out;
}

function visibleText(html: string): string {
  return decode(html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " "));
}

// ── rule engine ──────────────────────────────────────────────────────────────

type Severity = "error" | "warn" | "info";

interface Issue {
  severity: Severity;
  rule: string;
  detail: string;
}

interface PageResult {
  file: string;
  route: string;
  isRedirect: boolean;
  redirectTo?: string;
  title: string;
  description: string;
  issues: Issue[];
  schemaTypes: string[];
  hreflangCount: number;
  internalLinkCount: number;
  hreflangs: Record<string, string>;
  internalLinks: string[];
}

function validatePage(filepath: string): PageResult {
  const html = fs.readFileSync(filepath, "utf-8");
  const issues: Issue[] = [];

  const isRedirect =
    /http-equiv="refresh"/i.test(html) && /noindex, nofollow/i.test(html);

  if (isRedirect) {
    const redir = html.match(/content="0;\s*url=([^"]+)"/i)?.[1] ?? "";
    const sourceRoute =
      meta(html, "name", "x-source-route") ||
      `/${path.basename(filepath, ".html").replace(/-/g, "/")}`;
    return {
      file: path.relative(DIST, filepath),
      route: sourceRoute,
      isRedirect: true,
      redirectTo: redir,
      title: "",
      description: "",
      issues: [],
      schemaTypes: [],
      hreflangCount: 0,
      internalLinkCount: 0,
      hreflangs: {},
      internalLinks: [],
    };
  }

  const ogUrl = meta(html, "property", "og:url");
  const route = ogUrl ? ogUrl.replace(BASE, "") || "/" : "/";
  const isSyr = route === "/syr" || route.startsWith("/syr/");
  const isUae = route === "/uae" || route.startsWith("/uae/");
  const isSa = route === "/sa" || route.startsWith("/sa/");
  const isSharedWork =
    route === "/legal-library" ||
    route === "/ar/legal-library" ||
    route === "/our-work" ||
    route.startsWith("/our-work/") ||
    route === "/ar/our-work" ||
    route.startsWith("/ar/our-work/");
  const isSingleUrlBlog = route === "/blog" || route.startsWith("/blog/");
  const isAr = route.includes("/ar/") || route.endsWith("/ar");

  // ── core meta ──
  const t = title(html);
  const desc = meta(html, "name", "description");
  const robots = meta(html, "name", "robots");
  const canon = canonical(html);
  if (canon && canon !== `${BASE}${route}`) issues.push({ severity: "error", rule: "canonical-route-mismatch", detail: `Canonical ${canon} differs from page URL ${BASE}${route}` });
  if ([...html.matchAll(/<link\b[^>]*\brel="canonical"/gi)].length !== 1) issues.push({ severity: "error", rule: "canonical-count", detail: "An indexable page must have exactly one canonical link" });
  const ogTitle = meta(html, "property", "og:title");
  const ogDesc = meta(html, "property", "og:description");
  const sectionMeta = route === "/" || route === "/ar" ? homepageContent[isAr ? "ar" : "en"] : siteSectionMeta(route);
  if (sectionMeta && (t !== sectionMeta.title || desc !== sectionMeta.description)) {
    issues.push({ severity: "error", rule: "section-metadata-mismatch", detail: "Rendered section title and description must match the current bilingual page identity" });
  }
  const header = html.match(/<header\b[^>]*>([\s\S]*?)<\/header>/i)?.[1] ?? "";
  if (isSa) {
    if (meta(html, "property", "og:locale") !== (isAr ? "ar_SA" : "en_SA") || meta(html, "property", "og:locale:alternate") !== (isAr ? "en_SA" : "ar_SA")) {
      issues.push({ severity: "error", rule: "saudi-social-locale", detail: "Saudi social metadata must match both regional editions" });
    }
  }
  // Check the public shell on every indexable route, including both language editions.
  const navigation = header.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/i)?.[1] ?? "";
  const langPrefix = isAr ? "/ar" : "";
  const expectedLinks = [langPrefix || "/", ...["about", "our-work", "legal-library", "contact"].map(slug => `${langPrefix}/${slug}`)];
  const actualLinks = [...navigation.matchAll(/<a\b[^>]*\bhref="([^"]*)"/gi)].map(match => decode(match[1]));
  if (JSON.stringify(actualLinks) !== JSON.stringify(expectedLinks)) {
    issues.push({ severity: "error", rule: "section-navigation-hierarchy", detail: `Primary navigation must link to ${expectedLinks.join(", ")} in order; found ${actualLinks.join(", ") || "no links"}` });
  }
  const alternateLanguage = isAr ? "en" : "ar";
  const alternate = getAlternateLanguagePath(route);
  const headIncludesAlternate = Object.entries(hreflangTags(html)).some(([language, href]) =>
    (language === alternateLanguage || language.startsWith(`${alternateLanguage}-`)) && href === BASE + alternate);
  const headerLinks = [...header.matchAll(/<a\b[^>]*>/gi)].map(match => match[0]);
  if (!headIncludesAlternate || !headerLinks.some(link => link.includes(`href="${alternate}"`) && link.toLowerCase().includes(`hreflang="${alternateLanguage}"`))) {
    issues.push({ severity: "error", rule: "language-switch-link", detail: `Server-rendered header must link to the ${alternateLanguage} edition of ${route}` });
  }
  const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i)?.[1] ?? "";
  for (const region of ["sa", "syr", "uae"]) {
    const directory = `/${region}${langPrefix}/services`;
    if (!footer.includes(`href="${directory}"`)) {
      issues.push({ severity: "error", rule: "footer-directory-link", detail: `Shared footer must link to ${directory}` });
    }
  }

  if (!t)
    issues.push({
      severity: "error",
      rule: "title-missing",
      detail: "No <title> tag",
    });
  if (!desc)
    issues.push({
      severity: "error",
      rule: "description-missing",
      detail: "No meta description",
    });
  if (!canon)
    issues.push({
      severity: "error",
      rule: "canonical-missing",
      detail: "No canonical link",
    });
  if (robots && /noindex/i.test(robots))
    issues.push({
      severity: "error",
      rule: "noindexed",
      detail: `robots: ${robots}`,
    });

  // ── title/desc length ──
  const tLen = [...t].length;
  const dLen = [...desc].length;
  if (t && tLen < 20)
    issues.push({
      severity: "warn",
      rule: "title-too-short",
      detail: `${tLen} chars (min 20)`,
    });
  if (t && tLen > 70)
    issues.push({
      severity: "info",
      rule: "title-too-long",
      detail: `${tLen} characters; search results may truncate the title. There is no fixed character limit.`,
    });
  if (desc && dLen < 80)
    issues.push({
      severity: "warn",
      rule: "desc-too-short",
      detail: `${dLen} chars (min 80)`,
    });
  if (desc && dLen > 170)
    issues.push({
      severity: "info",
      rule: "desc-too-long",
      detail: `${dLen} characters; snippet display length varies by query and device.`,
    });
  if (/^\/?(?:blog|ar\/blog|our-work)\//i.test(t) || /^https?:\/\//i.test(t))
    issues.push({
      severity: "error",
      rule: "title-route-like",
      detail: "Title contains a URL or route instead of a descriptive page name",
    });
  if (/\b(?:a|an|and|at|by|for|from|in|of|on|or|the|to|under|with)$/i.test(t.replace(/\s*\|\s*(?:CounselO Legal|كاونسلو)\s*$/i, "")))
    issues.push({
      severity: "error",
      rule: "title-dangling-word",
      detail: "Title ends with an incomplete connector word",
    });
  if (/\b(?:English legal text|Arabic legal text|lorem ipsum|TODO|TBD)\b/i.test(visibleText(html)))
    issues.push({
      severity: "error",
      rule: "publishing-placeholder",
      detail: "Visible page content contains placeholder text",
    });

  // ── OG ──
  if (!ogTitle)
    issues.push({
      severity: "warn",
      rule: "og-title-missing",
      detail: "No og:title",
    });
  if (!ogDesc)
    issues.push({
      severity: "warn",
      rule: "og-desc-missing",
      detail: "No og:description",
    });

  // ── hreflang ──
  const hl = hreflangTags(html);
  const hlCount = Object.keys(hl).length;
  if (route === "/" || route === "/ar") {
    if (hl.en !== `${BASE}/` || hl.ar !== `${BASE}/ar`) issues.push({ severity: "error", rule: "global-home-language-pair", detail: "Global homepages must link to the reciprocal English and Arabic global URLs" });
  }
  if (route === "/about" || route === "/ar/about") {
    if (hl.en !== `${BASE}/about` || hl.ar !== `${BASE}/ar/about` || hl["x-default"] !== `${BASE}/about`) {
      issues.push({ severity: "error", rule: "global-about-language-pair", detail: "The global About pages must identify their reciprocal translations and use the English About page as the fallback" });
    }
  }
  if (hlCount === 0)
    issues.push({
      severity: "error",
      rule: "hreflang-missing",
      detail: "No hreflang links",
    });
  if (!hl["x-default"])
    issues.push({
      severity: "warn",
      rule: "hreflang-no-xdefault",
      detail: "Missing x-default hreflang",
    });

  // ── H1 ──
  const allH1 = h1s(html);
  if (allH1.length === 0)
    issues.push({
      severity: "error",
      rule: "h1-missing",
      detail: "No H1 found",
    });
  if (allH1.length > 1)
    issues.push({
      severity: "warn",
      rule: "h1-multiple",
      detail: `${allH1.length} H1s found`,
    });

  if (/id="common-searches"/.test(html))
    issues.push({
      severity: "error",
      rule: "generated-keyword-list",
      detail: "Replace generated search-phrase lists with substantive answers",
    });

  // ── structured data ──
  const parsedSchemas = readJsonLd(html);
  const sc = parsedSchemas.nodes.map(node => node.value);
  const schemaTypes = [...new Set(sc.flatMap(typesOfSchema))];
  issues.push(...auditStructuredData(parsedSchemas, canon, route).map(issue => ({ ...issue, severity: "error" as const })));
  issues.push(...validateSchemaSemantics(sc, route).map(issue => ({ severity: "error" as const, ...issue })));
  const hasBreadcrumbSchema = schemaTypes.includes("BreadcrumbList");
  if (sc.length === 0)
    issues.push({
      severity: "warn",
      rule: "schema-missing",
      detail: "No JSON-LD schema",
    });
  // A homepage is the root of a breadcrumb trail, so BreadcrumbList adds no
  // navigation value there. Other pages may embed it in their WebPage schema.
  if (route !== "/" && route !== "/ar" && !hasBreadcrumbSchema)
    issues.push({
      severity: "warn",
      rule: "schema-no-breadcrumb",
      detail: "No BreadcrumbList schema",
    });

  // ── images ──
  const noAlt = imagesWithoutAlt(html);
  if (noAlt > 0)
    issues.push({
      severity: "warn",
      rule: "img-missing-alt",
      detail: `${noAlt} image(s) without alt`,
    });

  // ── geo ──
  const geoRegion = meta(html, "name", "geo.region");
  if (!geoRegion && /^(?:\/sa|\/syr|\/uae)(?:\/|$)/.test(route))
    issues.push({
      severity: "warn",
      rule: "geo-region-missing",
      detail: "No geo.region meta",
    });

  // ── Syria-specific ──
  if (isSyr && !isSingleUrlBlog && !isSharedWork) {
    const syrTitle = meta(html, "property", "og:title") + " " + t;
    if (/المملكة/.test(syrTitle))
      issues.push({
        severity: "error",
        rule: "syr-ksa-title-leak",
        detail: `"المملكة" found in title/og:title on Syria page`,
      });
    if (/Saudi Arabia/i.test(t) && !/Syria/i.test(t))
      issues.push({
        severity: "warn",
        rule: "syr-sa-title-en",
        detail: `"Saudi Arabia" in title without "Syria"`,
      });

    const visibleText = jurisdictionAdviceForContaminationCheck(decode(jurisdictionEditorialContent(html)));
    const contamination = saudiTermsOutsideJurisdictionBoundaries(visibleText);
    // The About page deliberately documents the founder's cross-border work.
    // That authority evidence is not an offer of Saudi-only services on Syria URLs.
    const isAboutPage = /^\/syr(?:\/ar)?\/about$/.test(route);
    if (contamination?.length && !isAboutPage)
      issues.push({
        severity: "error",
        rule: "syr-jurisdiction-contamination",
        detail: `Saudi-only terms in visible Syria content: ${[...new Set(contamination)].join(", ")}`,
      });

    if (!hl["en-SY"])
      issues.push({
        severity: "error",
        rule: "syr-hreflang-en-sy-missing",
        detail: "Missing en-SY hreflang",
      });
    if (!hl["ar-SY"])
      issues.push({
        severity: "error",
        rule: "syr-hreflang-ar-sy-missing",
        detail: "Missing ar-SY hreflang",
      });
  }

  // ── SA-specific ──
  if (isSa && !isSingleUrlBlog && !isSharedWork) {
    if (!hl["en-SA"])
      issues.push({
        severity: "error",
        rule: "sa-hreflang-en-sa-missing",
        detail: "Missing en-SA hreflang",
      });
    if (!hl["ar-SA"])
      issues.push({
        severity: "error",
        rule: "sa-hreflang-ar-sa-missing",
        detail: "Missing ar-SA hreflang",
      });
  }

  // ── UAE-specific ──
  if (isUae && !isSingleUrlBlog && !isSharedWork) {
    if (!hl["en-AE"])
      issues.push({
        severity: "error",
        rule: "uae-hreflang-en-ae-missing",
        detail: "Missing en-AE hreflang",
      });
    if (!hl["ar-AE"])
      issues.push({
        severity: "error",
        rule: "uae-hreflang-ar-ae-missing",
        detail: "Missing ar-AE hreflang",
      });
  }

  // A genuinely single-language work record has no invented translation.
  const singleLanguageWork = /^(?:\/ar)?\/our-work\/[^/]+$/.test(route) && hlCount === 1 && hl["x-default"] === canon;
  if (isSharedWork && !singleLanguageWork) {
    if (!hl["en"])
      issues.push({
        severity: "error",
        rule: "work-hreflang-en-missing",
        detail: "Missing English hreflang",
      });
    if (!hl["ar"])
      issues.push({
        severity: "error",
        rule: "work-hreflang-ar-missing",
        detail: "Missing Arabic hreflang",
      });
  }

  const bodyLinks = internalLinksFromBody(html);
  const isProblemPage = /^\/(?:sa|syr|uae)(?:\/ar)?\/services\/[^/]+\/[^/]+$/.test(route);
  if (isProblemPage && !/(CounselO Legal|كاونسلو)/.test(t))
    issues.push({
      severity: "error",
      rule: "problem-title-brand-missing",
      detail: "Problem-page title was truncated before the CounselO Legal brand",
    });
  if (isProblemPage && /\b(?:a|an|and|for|in|of|or|the|to|with)$/i.test(t))
    issues.push({
      severity: "error",
      rule: "problem-title-dangling-word",
      detail: "Problem-page title ends with an incomplete connector word",
    });
  const isArabicRoute = route === "/ar"
    || route.startsWith("/ar/")
    || route === "/blog/ar"
    || route.startsWith("/blog/ar/")
    || /\/(?:sa|syr|uae)\/ar(?:\/|$)/.test(route);
  if (isArabicRoute && bodyLinks.includes("/blog")) {
    issues.push({
      severity: "error",
      rule: "arabic-page-links-english-blog-hub",
      detail: "Arabic page links to the English blog hub instead of /blog/ar",
    });
  }

  // ── blog hubs — must have article links ──
  if (route === "/blog" || route === "/blog/ar") {
    const articleLinks = [...html.matchAll(/<article\b[^>]*class="[^"]*\breading-result\b[^"]*"[^>]*>([\s\S]*?)<\/article>/gi)]
      .flatMap(match => internalLinksFromBody(match[1]))
      .filter(href => new RegExp(`^/blog/${isAr ? "ar" : "en"}/[^/?#]+$`).test(href));
    if (articleLinks.length === 0)
      issues.push({
        severity: "error",
        rule: "blog-hub-no-articles",
        detail: "Blog hub has no crawlable article links",
      });
    else
      issues.push({
        severity: "info",
        rule: "blog-hub-articles",
        detail: `${articleLinks.length} article link(s)`,
      });

    if (!schemaTypes.includes("ItemList"))
      issues.push({
        severity: "warn",
        rule: "blog-hub-no-itemlist",
        detail: "Blog hub missing ItemList schema",
      });
  }

  // ── blog posts — must have Article schema ──
  if (/^\/blog\/(?:en|ar)\/[^/]+$/.test(route)) {
    if (!schemaTypes.includes("Article"))
      issues.push({
        severity: "warn",
        rule: "blog-post-no-article-schema",
        detail: "Blog post missing Article schema",
      });
    const article = sc.find((schema: any) => schema["@type"] === "Article") as { author?: { name?: string; alternateName?: string }; datePublished?: string } | undefined;
    const bodyText = visibleText(html);
    const visibleCredit = [article?.author?.name, article?.author?.alternateName].some((name) => name && bodyText.includes(name));
    if (!article?.author?.name || !visibleCredit || !article.datePublished || !/id="article-provenance-heading"/.test(html))
      issues.push({
        severity: "error",
        rule: "blog-trust-signals-missing",
        detail: "Article needs a visible named author, a publication date and its editorial/source information",
      });
  }

  // Service semantics, including nested matter-page entities, are validated above.
  if (/\/services\/[^/]+$/.test(route)) {
    const hasServiceSchema = schemaTypes.some((t) =>
      /legal|service|organization/i.test(t),
    );
    if (!hasServiceSchema)
      issues.push({
        severity: "warn",
        rule: "service-no-schema",
        detail: "Service page missing LegalService/Service schema",
      });
    if (!/id="service-overview"/.test(html) || !/(?:CounselO|كاونسلو)/.test(visibleText(html)) || !bodyLinks.some(link => /\/contact(?:[?#]|$)/.test(link)))
      issues.push({
        severity: "error",
        rule: "service-trust-signals-missing",
        detail: "Service page needs visible provider/scope information and a consultation destination",
      });
    if (!/href="\/(?:sa|syr|uae)(?:\/ar)?\/services(?:[?#][^"]*)?"/.test(html))
      issues.push({
        severity: "error",
        rule: "service-contextual-links-weak",
        detail: "Service page has no crawlable route to its service directory",
      });
    // Article links are useful only where relevant published material exists;
    // their absence is not a technical defect and must not create filler links.
  }

  return {
    file: path.relative(DIST, filepath),
    route,
    isRedirect: false,
    title: t,
    description: desc,
    issues,
    schemaTypes,
    hreflangCount: hlCount,
    internalLinkCount: bodyLinks.length,
    hreflangs: hl,
    internalLinks: bodyLinks,
  };
}

// ── main ────────────────────────────────────────────────────────────────────

function main() {
  if (!fs.existsSync(DIST)) {
    console.error("❌  dist/public not found — run `pnpm run build` first.");
    process.exit(1);
  }

  const files: string[] = [];
  const rootIndex = path.join(DIST, "index.html");
  if (fs.existsSync(rootIndex)) files.push(rootIndex);
  if (fs.existsSync(PAGES)) {
    for (const f of fs.readdirSync(PAGES).sort()) {
      if (f.endsWith(".html")) files.push(path.join(PAGES, f));
    }
  }
  const auditPages = path.resolve(DIST, "../audit-pages");
  const inventoryFile = path.resolve(DIST, "../audit-route-inventory.json");
  const inventory: { routes: string[] } | null = fs.existsSync(inventoryFile) ? JSON.parse(fs.readFileSync(inventoryFile, "utf8")) : null;
  if (inventory) for (const route of inventory.routes.filter(route => /^(?:\/ar)?\/our-work\/[^/]+$/.test(route))) files.push(path.join(auditPages, `${route.slice(1).replace(/\//g, "-")}.html`));

  const results: PageResult[] = files.map(validatePage);
  const pages = results.filter((r) => !r.isRedirect);
  const redirects = results.filter((r) => r.isRedirect);

  const routeSet = new Set(pages.map((page) => page.route));
  const pagesByRoute = new Map(pages.map(page => [page.route, page]));
  const normalizeInternalRoute = (href: string) => {
    const withoutOrigin = href.replace(/^https:\/\/counselo-legal\.com/, "");
    const clean = withoutOrigin.split(/[?#]/, 1)[0] || "/";
    return clean.length > 1 ? clean.replace(/\/$/, "") : clean;
  };
  const inboundSources = new Map<string, Set<string>>();
  const sitemapAlternates = new Map<string, Record<string, string>>();
  for (const filename of fs.readdirSync(DIST).filter(file => /^sitemap-.*\.xml$/.test(file))) {
    const xml = fs.readFileSync(path.join(DIST, filename), "utf8");
    for (const entry of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
      const loc = entry[1].match(/<loc>(.*?)<\/loc>/)?.[1];
      if (loc) sitemapAlternates.set(normalizeInternalRoute(decode(loc)), hreflangTags(entry[1].replace(/<xhtml:link\b/g, "<link")));
    }
  }
  for (const source of pages) {
    for (const href of source.internalLinks) {
      const target = normalizeInternalRoute(href);
      if (!inboundSources.has(target)) inboundSources.set(target, new Set());
      if (target !== source.route) inboundSources.get(target)?.add(source.route);
    }
  }

  for (const page of pages) {
    const sitemapLinks = sitemapAlternates.get(page.route);
    if (!sitemapLinks) {
      page.issues.push({ severity: "error", rule: "sitemap-page-missing", detail: "Indexable page is missing from the generated sitemaps" });
    } else if (JSON.stringify(Object.entries(sitemapLinks).sort()) !== JSON.stringify(Object.entries(page.hreflangs).sort())) {
      page.issues.push({ severity: "error", rule: "sitemap-hreflang-mismatch", detail: "Sitemap language alternatives differ from the page head" });
    }
    for (const [hrefLang, href] of Object.entries(page.hreflangs)) {
      if (hrefLang === "x-default" || !href.startsWith(BASE)) continue;
      const target = normalizeInternalRoute(href);
      if (!routeSet.has(target)) {
        page.issues.push({
          severity: "error",
          rule: "hreflang-target-missing",
          detail: `${hrefLang} points to a non-rendered route: ${target}`,
        });
      } else if (!Object.values(pagesByRoute.get(target)!.hreflangs).some(url => normalizeInternalRoute(url) === page.route)) {
        page.issues.push({ severity: "error", rule: "hreflang-not-reciprocal", detail: `${hrefLang} target ${target} does not link back to ${page.route}` });
      }
    }
    if (/^\/(?:sa|syr|uae)(?:\/ar)?\/services\/[^/]+\/[^/]+$/.test(page.route)) {
      const inboundCount = inboundSources.get(page.route)?.size ?? 0;
      if (inboundCount === 0) {
        page.issues.push({
          severity: "error",
          rule: "problem-contextual-inbound-links-weak",
          detail: "Problem page is orphaned: no crawlable contextual inbound page",
        });
      }
    }
  }


  for (const [field, read] of [
    ["title", (page: PageResult) => page.title],
    ["description", (page: PageResult) => page.description],
  ] as const) {
    const groups = new Map<string, PageResult[]>();
    for (const page of pages) {
      const locale = page.route === "/ar" || page.route.startsWith("/ar/") || page.route.startsWith("/blog/ar/") || /\/(?:sa|syr|uae)\/ar(?:\/|$)/.test(page.route) ? "ar" : "en";
      const key = `${locale}:${read(page).normalize("NFKC").replace(/\s+/g, " ").trim().toLocaleLowerCase(locale)}`;
      groups.set(key, [...(groups.get(key) ?? []), page]);
    }
    for (const group of groups.values()) {
      if (group.length < 2) continue;
      for (const page of group) {
        page.issues.push({
          severity: "error",
          rule: `duplicate-${field}`,
          detail: `${field} is shared by ${group.length} indexable canonical pages`,
        });
      }
    }
  }

  // ── counts ──
  const errors = pages.flatMap((p) =>
    p.issues.filter((i) => i.severity === "error"),
  );
  const warns = pages.flatMap((p) =>
    p.issues.filter((i) => i.severity === "warn"),
  );
  const infos = pages.flatMap((p) =>
    p.issues.filter((i) => i.severity === "info"),
  );

  const errorPages = pages.filter((p) =>
    p.issues.some((i) => i.severity === "error"),
  );
  const warnPages = pages.filter(
    (p) =>
      p.issues.some((i) => i.severity === "warn") &&
      !p.issues.some((i) => i.severity === "error"),
  );
  const okPages = pages.filter(
    (p) =>
      !p.issues.some((i) => i.severity === "error" || i.severity === "warn"),
  );

  const score = Math.min(errorPages.length || warnPages.length ? 99 : 100, Math.round(
    ((okPages.length + warnPages.length * 0.5) / pages.length) * 100,
  ));

  // ── rule frequency ──
  const ruleCount: Record<string, { errors: number; warns: number }> = {};
  for (const p of pages) {
    for (const issue of p.issues) {
      if (!ruleCount[issue.rule])
        ruleCount[issue.rule] = { errors: 0, warns: 0 };
      if (issue.severity === "error") ruleCount[issue.rule].errors++;
      else if (issue.severity === "warn") ruleCount[issue.rule].warns++;
    }
  }

  // ── markdown report ──
  const now = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";
  const lines: string[] = [];

  lines.push(`# CounselO Legal SEO Validation Report`);
  lines.push(`\n_Generated: ${now}_\n`);
  lines.push(`## Summary\n`);
  lines.push(`| Metric | Value |`);
  lines.push(`|--------|-------|`);
  lines.push(`| Pages validated | ${pages.length} |`);
  lines.push(`| Redirect pages  | ${redirects.length} |`);
  lines.push(`| ✅ Clean pages  | ${okPages.length} |`);
  lines.push(`| ⚠️  Warn-only pages | ${warnPages.length} |`);
  lines.push(`| ❌ Error pages  | ${errorPages.length} |`);
  lines.push(`| Total errors    | ${errors.length} |`);
  lines.push(`| Total warnings  | ${warns.length} |`);
  lines.push(`| SEO score       | **${score}/100** |`);
  lines.push(``);

  if (errors.length === 0) {
    lines.push(
      `> ✅ **No errors found.** All pages pass critical SEO checks.\n`,
    );
  }

  // ── rule summary ──
  const ruleRows = Object.entries(ruleCount)
    .filter(([, v]) => v.errors + v.warns > 0)
    .sort((a, b) => b[1].errors - a[1].errors || b[1].warns - a[1].warns);

  if (ruleRows.length > 0) {
    lines.push(`## Issues by Rule\n`);
    lines.push(`| Rule | Errors | Warnings |`);
    lines.push(`|------|--------|----------|`);
    for (const [rule, counts] of ruleRows) {
      lines.push(
        `| \`${rule}\` | ${counts.errors || "—"} | ${counts.warns || "—"} |`,
      );
    }
    lines.push(``);
  }

  // ── error pages detail ──
  if (errorPages.length > 0) {
    lines.push(`## ❌ Pages with Errors\n`);
    for (const p of errorPages.sort((a, b) => a.route.localeCompare(b.route))) {
      lines.push(`### \`${p.route}\``);
      if (p.title) lines.push(`_Title: ${p.title}_\n`);
      for (const issue of p.issues.filter((i) => i.severity === "error")) {
        lines.push(`- ❌ **${issue.rule}**: ${issue.detail}`);
      }
      for (const issue of p.issues.filter((i) => i.severity === "warn")) {
        lines.push(`- ⚠️  **${issue.rule}**: ${issue.detail}`);
      }
      lines.push(``);
    }
  }

  // ── warn pages detail ──
  if (warnPages.length > 0) {
    lines.push(`## ⚠️  Pages with Warnings Only\n`);
    for (const p of warnPages.sort((a, b) => a.route.localeCompare(b.route))) {
      lines.push(`### \`${p.route}\``);
      if (p.title) lines.push(`_Title: ${p.title}_\n`);
      for (const issue of p.issues.filter((i) => i.severity === "warn")) {
        lines.push(`- ⚠️  **${issue.rule}**: ${issue.detail}`);
      }
      lines.push(``);
    }
  }

  // ── clean pages ──
  if (okPages.length > 0) {
    lines.push(`## ✅ Clean Pages (${okPages.length})\n`);
    for (const p of okPages.sort((a, b) => a.route.localeCompare(b.route))) {
      lines.push(
        `- \`${p.route}\` — schemas: ${p.schemaTypes.join(", ") || "none"}`,
      );
    }
    lines.push(``);
  }

  // ── redirect inventory ──
  if (redirects.length > 0) {
    lines.push(`## 🔀 Redirect Pages (${redirects.length})\n`);
    for (const r of redirects) {
      lines.push(`- \`${r.route}\` → \`${r.redirectTo}\``);
    }
    lines.push(``);
  }

  const mdOut = "seo-validation-report.md";
  const jsonOut = "seo-validation-report.json";

  fs.writeFileSync(mdOut, lines.join("\n"), "utf-8");
  console.log(`📝  ${mdOut}`);

  fs.writeFileSync(
    jsonOut,
    JSON.stringify(
      {
        generatedAt: now,
        summary: {
          pages: pages.length,
          redirects: redirects.length,
          ok: okPages.length,
          warnOnly: warnPages.length,
          errors: errorPages.length,
          totalErrors: errors.length,
          totalWarnings: warns.length,
          score,
        },
        ruleFrequency: ruleCount,
        // Link graphs are used by the cross-page checks above but omitted from
        // the checked-in report to keep it reviewable and avoid duplicating
        // tens of thousands of href values already present in rendered HTML.
        pages: results.map(({ hreflangs: _hreflangs, internalLinks: _internalLinks, ...result }) => result),
      },
      null,
      2,
    ),
    "utf-8",
  );
  console.log(`📊  ${jsonOut}`);

  console.log(`\n${"─".repeat(50)}`);
  console.log(
    `Pages: ${pages.length}  |  ✅ ${okPages.length}  ⚠️  ${warnPages.length}  ❌ ${errorPages.length}`,
  );
  console.log(`Errors: ${errors.length}  Warnings: ${warns.length}`);
  console.log(`Score: ${score}/100`);

  if (errors.length > 0) process.exit(1);
}

main();
