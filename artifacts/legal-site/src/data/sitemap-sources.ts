import { ABDULLAH_PROFILE_PATHS, BAGHDADI_LAW_PROFILE_PATHS, COUNSELO_ABOUT_PATHS, COUNSELO_CONTACT_PATHS, COUNSELO_PRIVACY_TERMS_PATHS, OMAR_ABDULLAH_PROFILE_PATHS, UAE_SYRIA_CONSULTATION_PATHS } from "@workspace/api-zod";

export const BASE_URL = "https://counselo-legal.com";
export const TODAY = new Date().toISOString().slice(0, 10);

type CorePage = {
  path: string;
  changefreq: string;
  priority: string;
  isRoot?: boolean;
};

const CORE_PAGES_EN: CorePage[] = [
  ...Object.values(UAE_SYRIA_CONSULTATION_PATHS).map((path) => ({ path, changefreq: "monthly", priority: "0.8", isRoot: true })),
  { path: "/urgent-legal-assistance", changefreq: "monthly", priority: "0.9", isRoot: true },
  { path: "/ar/urgent-legal-assistance", changefreq: "monthly", priority: "0.9", isRoot: true },
  { path: "", changefreq: "weekly", priority: "1.0", isRoot: true },
  { path: "/ar", changefreq: "weekly", priority: "1.0", isRoot: true },
  ...Object.values(COUNSELO_CONTACT_PATHS).map((path) => ({ path, changefreq: "monthly", priority: "0.8", isRoot: true })),
  ...Object.values(COUNSELO_ABOUT_PATHS).map((path) => ({ path, changefreq: "monthly", priority: "0.8", isRoot: true })),
  ...Object.values(COUNSELO_PRIVACY_TERMS_PATHS).map(path => ({ path, changefreq: "yearly", priority: "0.4", isRoot: true })),
  ...Object.values(ABDULLAH_PROFILE_PATHS).map(path => ({ path, changefreq: "monthly", priority: "0.7", isRoot: true })),
  ...Object.values(OMAR_ABDULLAH_PROFILE_PATHS).map(path => ({ path, changefreq: "monthly", priority: "0.7", isRoot: true })),
  ...Object.values(BAGHDADI_LAW_PROFILE_PATHS).map(path => ({ path, changefreq: "monthly", priority: "0.7", isRoot: true })),
  { path: "/sa/services", changefreq: "monthly", priority: "0.9" },
  { path: "/syr/services", changefreq: "monthly", priority: "0.9" },
  { path: "/uae/services", changefreq: "monthly", priority: "0.9" },
] as const;

/**
 * The blog index remains region-agnostic at /blog. Individual posts use
 * /blog/en/:slug and /blog/ar/:slug only after both versions meet the bilingual quality gate;
 * eligible posts use reciprocal /blog/en/:slug and /blog/ar/:slug URLs.
 */
export const BLOG_BASE_PATH = "/blog";
export const LEGAL_LIBRARY_BASE_PATH = "/legal-library";
export const WORK_BASE_PATH = "/our-work";

// Arabic is a real URL segment (e.g. "/sa/ar/services"), not a client-only
// toggle — every English core page gets a matching "/ar" sitemap entry so
// Arabic content is indexed as its own distinct, crawlable URL.
export const CORE_PAGES = [
  ...CORE_PAGES_EN,
  ...CORE_PAGES_EN.filter((p) => !p.isRoot).map((p) => ({
    ...p,
    path: p.path.replace(/^\/(sa|syr|uae)/, "/$1/ar"),
  })),
] as const;
