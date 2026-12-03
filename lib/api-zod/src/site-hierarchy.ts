import { canonicalPublicUrl } from "./public-site-policy";
import type { Region } from "./region-services";

export type SiteCrumb = { name: string; path: string };
type Language = "en" | "ar";

export function siteHomeCrumb(lang: Language): SiteCrumb {
  return lang === "ar" ? { name: "الرئيسية", path: "/ar" } : { name: "Home", path: "/" };
}

export function jurisdictionCrumb(region: Region, lang: Language): SiteCrumb {
  const names = {
    sa: { en: "Legal services in Saudi Arabia", ar: "الخدمات القانونية في السعودية" },
    syr: { en: "Legal services in Syria", ar: "الخدمات القانونية في سوريا" },
    uae: { en: "Legal services in the United Arab Emirates", ar: "الخدمات القانونية في الإمارات العربية المتحدة" },
  };
  return { name: names[region][lang], path: `/${region}${lang === "ar" ? "/ar" : ""}/services` };
}

export function publicationTrail(lang: Language, section: "library" | "articles" | "work", detail?: SiteCrumb): SiteCrumb[] {
  const ar = lang === "ar";
  const prefix = ar ? "/ar" : "";
  const trail = [siteHomeCrumb(lang)];
  if (section === "work") {
    trail.push({ name: ar ? "أعمالنا" : "Our Work", path: prefix + "/our-work" });
  } else {
    trail.push({ name: ar ? "المكتبة القانونية" : "Legal Library", path: prefix + "/legal-library" });
    if (section === "articles") trail.push({ name: ar ? "المقالات القانونية" : "Legal Articles", path: ar ? "/blog/ar" : "/blog" });
  }
  if (detail) trail.push(detail);
  return trail;
}

export function breadcrumbSchema(trail: readonly SiteCrumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": canonicalPublicUrl(trail[trail.length - 1].path) + "#breadcrumb",
    itemListElement: trail.map(({ name, path }, index) => ({
      "@type": "ListItem", position: index + 1, name, item: canonicalPublicUrl(path),
    })),
  };
}
