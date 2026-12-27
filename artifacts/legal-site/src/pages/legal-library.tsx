import { breadcrumbSchema, publicationTrail } from "@workspace/api-zod/browser";
import { useQuery } from "@tanstack/react-query";
import { SEOHead } from "@/components/seo/SEOHead";
import { useLanguage } from "@/contexts/LanguageContext";
import { fetchPublicJson } from "@/lib/public-api";
import { type WorkSamplePublic } from "@/lib/work-samples";
import { COUNSELO_ENTITY_IDS } from "@workspace/api-zod/browser";
import type { LibraryPost } from "@/lib/library-catalog";
import { LibraryBrowser } from "@/components/library/library-browser";
import { libraryContent } from "@/components/library/library-content";

export default function LegalLibrary() {
  const { lang, isRTL } = useLanguage();
  const ar = lang === "ar";
  const c = libraryContent[lang];
  const libraryPath = ar ? "/ar/legal-library" : "/legal-library";
  const postQuery = useQuery<LibraryPost[]>({
    queryKey: ["blog-posts"], queryFn: () => fetchPublicJson("/api/blog/posts/discovery"),
    placeholderData: () => typeof window !== "undefined" ? window.__SSR_POSTS__ : undefined,
    staleTime: 0, refetchOnMount: "always",
  });
  const workQuery = useQuery<WorkSamplePublic[]>({
    queryKey: ["work-samples"], queryFn: () => fetchPublicJson("/api/work"),
    placeholderData: () => typeof window !== "undefined" ? window.__SSR_WORK_SAMPLES__ : undefined,
    staleTime: 0, refetchOnMount: "always",
  });
  const trail = publicationTrail(lang, "library");
  const schemas = [{
    "@context": "https://schema.org", "@type": "CollectionPage", "@id": `https://counselo-legal.com${libraryPath}#webpage`,
    name: c.title, description: c.description, url: `https://counselo-legal.com${libraryPath}`, inLanguage: lang,
    isPartOf: { "@id": COUNSELO_ENTITY_IDS.website }, about: { "@id": COUNSELO_ENTITY_IDS.organization },
    breadcrumb: { "@id": `https://counselo-legal.com${libraryPath}#breadcrumb` },
    hasPart: { "@id": `https://counselo-legal.com${ar ? "/blog/ar" : "/blog"}#collection` },
    relatedLink: `https://counselo-legal.com${ar ? "/ar" : ""}/our-work`,
  }, breadcrumbSchema(trail)];

  return <div className="legal-library-page publication-page" dir={isRTL ? "rtl" : "ltr"}>
    <SEOHead title={ar ? "المكتبة القانونية من كاونسلو | مقالات وتحليلات ونماذج أعمال" : "CounselO Legal Library | Articles, Analysis & Work Samples"}
      description={c.description} canonical={libraryPath} noRegionPrefix sharedLanguageAlternates={{ en: "/legal-library", ar: "/ar/legal-library" }} contentLanguage={lang} schema={schemas} />
    <LibraryBrowser lang={lang} posts={postQuery} samples={workQuery} />
    <section id="publishing-standard" className="library-standard library-shell"><h2>{c.standard}</h2><p>{c.standardText}</p></section>
  </div>;
}
