import { LibraryBrowser } from "@/components/library/library-browser";
import { breadcrumbSchema, publicationTrail } from "@workspace/api-zod/browser";
import { COUNSELO_CONTACT_PATHS } from "@workspace/api-zod/browser";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/contexts/LanguageContext";
import { SEOHead } from "@/components/seo/SEOHead";
import { COUNSELO_ENTITY_IDS } from "@workspace/api-zod/browser";
import { fetchPublicJson } from "@/lib/public-api";
import { blogPath } from "@workspace/api-zod/browser";

interface ApiPost {
  id: number;
  slug: string;
  date: string;
  categoryEn: string;
  categoryAr: string;
  readTime: number;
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
  published: boolean;
  relatedServiceSlugs?: string[];
  relatedBlogSlugs?: string[];
  relatedWorkSlugs?: string[];
}

declare global {
  interface Window {
    __SSR_POSTS__?: ApiPost[];
  }
}

export default function Blog() {
  const { lang, isRTL } = useLanguage();
  const articlePath = (post: ApiPost) =>
    blogPath(post.slug, lang === "ar" ? "ar" : "en");

  const postQuery = useQuery<ApiPost[]>({
    queryKey: ["blog-posts"],
    queryFn: () => fetchPublicJson<ApiPost[]>("/api/blog/posts/discovery"),
    // Render the deployment snapshot immediately, but do not let it suppress
    // the live request for posts published after that deployment.
    initialData: () =>
      typeof window !== "undefined" ? window.__SSR_POSTS__ : undefined,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  const posts = postQuery.data ?? [];
  const trail = publicationTrail(lang, "articles");
  return (
    <div className="legal-journal-page publication-page" dir={isRTL ? "rtl" : "ltr"}>
      <SEOHead
        title={
          isRTL
            ? "مقالات قانونية وأدلة عملية | كاونسلو"
            : "Legal articles and practical guides | CounselO Legal"
        }
        description={
          isRTL
            ? "منصة كاونسلو المشتركة لمقالات قانونية وأدلة عملية حول قوانين السعودية وسوريا والإمارات، مع تحديد الاختصاص القانوني لكل مقال بوضوح."
            : "CounselO Legal's shared publication for legal articles and guides covering Saudi, Syrian and UAE law, with each article's jurisdiction clearly identified."
        }
        canonical={isRTL ? "/blog/ar" : "/blog"}
        noRegionPrefix
        sharedLanguageAlternates={{ en: "/blog", ar: "/blog/ar", xDefault: "/blog" }}
        keywords={
          isRTL
            ? "رؤى قانونية, مقالات قانونية, قانون الإمارات, القانون السعودي, القانون السوري, قانون العمل, القانون التجاري, كاونسلو"
            : "global legal insights, Saudi law articles, Syrian law articles, UAE law articles, employment law, commercial law, CounselO Legal"
        }
        schema={[
          {
            "@context": "https://schema.org",
            "@type": ["CollectionPage", "Blog"],
            "@id": `https://counselo-legal.com${isRTL ? "/blog/ar" : "/blog"}#collection`,
            name: isRTL ? "مقالات قانونية من كاونسلو" : "CounselO Legal Articles",
            description: isRTL
              ? "مقالات قانونية وأدلة عملية تغطي قوانين السعودية وسوريا والإمارات"
              : "A shared legal publication covering Saudi, Syrian and UAE law",
            url: `https://counselo-legal.com${isRTL ? "/blog/ar" : "/blog"}`,
            isPartOf: { "@id": `https://counselo-legal.com${isRTL ? "/ar" : ""}/legal-library#webpage` },
            breadcrumb: { "@id": `https://counselo-legal.com${isRTL ? "/blog/ar" : "/blog"}#breadcrumb` },
            publisher: {
              "@type": "Organization",
              "@id": COUNSELO_ENTITY_IDS.organization,
              name: "CounselO Legal",
              alternateName: "كاونسلو",
              url: "https://counselo-legal.com",
            },
            inLanguage: isRTL ? "ar" : "en",
          },
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            "@id": `https://counselo-legal.com${isRTL ? "/blog/ar" : "/blog"}#item-list`,
            name: isRTL ? "مقالات كاونسلو" : "CounselO Legal articles",
            url: `https://counselo-legal.com${isRTL ? "/blog/ar" : "/blog"}`,
            itemListElement: posts.slice(0, 50).map((post, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: isRTL ? post.titleAr || post.titleEn : post.titleEn || post.titleAr,
              url: `https://counselo-legal.com${articlePath(post)}`,
            })),
          },
          breadcrumbSchema(trail),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: isRTL ? "مقالات المدونة القانونية" : "Legal Blog Articles",
            numberOfItems: posts.length,
            itemListElement: posts.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: isRTL ? (p.titleAr || p.titleEn) : (p.titleEn || p.titleAr),
              url: `https://counselo-legal.com${articlePath(p)}`,
            })),
          },
        ]}
      />

      <LibraryBrowser posts={postQuery} lang={lang} />
      <section className="journal-contact">
        <img className="publication-scene" alt="" loading="lazy" src="/images/optimized/contact-office-1672.webp"
          srcSet="/images/optimized/contact-office-860.webp 860w, /images/optimized/contact-office-1672.webp 1672w" sizes="100vw" />
        <div className="library-shell">
          <h2>{isRTL ? "ناقش مسألتك مع فريقنا القانوني" : "Discuss your matter with our legal team"}</h2>
          <Link href={COUNSELO_CONTACT_PATHS[lang]}>{isRTL ? "تواصل معنا" : "Contact us"}<ArrowRight size={18} className="library-arrow" /></Link>
        </div>
      </section>
    </div>
  );
}
