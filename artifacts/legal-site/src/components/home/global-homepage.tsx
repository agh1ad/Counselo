import { useEffect } from "react";
import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { ArrowDown, ArrowRight, Mail, MessageCircle, Phone, Globe2, MonitorSmartphone, Clock3, MessagesSquare } from "lucide-react";
import { canonicalPublicUrl, jurisdictionCrumb, UAE_SYRIA_CONSULTATION_PATHS, COOPERATING_OFFICES, COUNSELO_ABOUT_PATHS, COUNSELO_CONTACT_PATHS, COUNSELO_BRAND, COUNSELO_ENTITY_IDS, COUNSELO_ORGANIZATION, COUNSELO_WEBSITE, OMAR_AL_BAGHDADI } from "@workspace/api-zod/browser";
import { PracticeDirectory } from "./practice-directory";
import { LatestContentCarousels } from "@/components/content/latest-content-carousels";
import { homepageContent } from "./homepage-content";
import { homepagePresentation } from "./homepage-presentation";
import { PublishedWorkEvidence } from "./published-work-evidence";
import { ChapterImage, ChapterNavigation } from "./chapter-navigation";
import "./homepage.css";
import "./homepage-refined.css";
import "./chapters.css";

const regions = [
  { id: "sa", flag: "/images/optimized/saudi-arabia-flag.webp" },
  { id: "syr", flag: "/images/optimized/syria-flag.webp" },
  { id: "uae", flag: "/images/optimized/uae-flag.svg" },
] as const;
const strengthIcons = [MonitorSmartphone, Clock3, MessagesSquare, Globe2];

export default function GlobalHomepage({ isArabic = false }: { isArabic?: boolean }) {
  const lang = isArabic ? "ar" : "en";
  const c = {
    ...homepageContent[lang],
    ...homepagePresentation[lang],
    h1: homepageContent[lang].h1.split(" | ").map(part => <span key={part}>{part}{" "}</span>),
  };
  const suffix = isArabic ? "/ar" : "";
  const url = `https://counselo-legal.com${isArabic ? "/ar" : "/"}`;
  const aboutPath = COUNSELO_ABOUT_PATHS[lang];
  const aboutLabel = isArabic ? "عن كاونسلو" : "About CounselO Legal";
  const directories = regions.map(region => ({ ...region, ...jurisdictionCrumb(region.id, lang) }));
  const primaryPaths = [isArabic ? "/ar" : "/", aboutPath, COUNSELO_CONTACT_PATHS[lang],
    ...directories.map(directory => directory.path), suffix + "/legal-library", suffix + "/our-work"];
  const countryLabels = isArabic ? ["السعودية", "سوريا", "الإمارات"] : ["Saudi Arabia", "Syria", "UAE"];
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isArabic ? "rtl" : "ltr";
  }, [lang, isArabic]);
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      { ...COUNSELO_WEBSITE, hasPart: primaryPaths.map(path => ({ "@id": canonicalPublicUrl(path) + "#webpage" })) },
      { ...COUNSELO_ORGANIZATION, description: c.intro },
      ...Object.values(COOPERATING_OFFICES),
      OMAR_AL_BAGHDADI,
      {
        "@type": "WebPage", "@id": `${url}#webpage`, url,
        name: c.title, description: c.description, inLanguage: lang,
        isPartOf: { "@id": COUNSELO_ENTITY_IDS.website },
        about: { "@id": COUNSELO_ENTITY_IDS.organization },
      },
    ],
  };
  const arrow = <ArrowRight aria-hidden="true" className="home-arrow" />;
  return (
    <div className="counselo-home home-refined chapters" dir={isArabic ? "rtl" : "ltr"}>
      <Helmet>
        <html lang={lang} dir={isArabic ? "rtl" : "ltr"} />
        <title>{c.title}</title>
        <meta name="description" content={c.description} />
        <meta
          name="robots"
          content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"
        />
        <link rel="canonical" href={url} />
        <link
          rel="alternate"
          hrefLang="en"
          href="https://counselo-legal.com/"
        />
        <link
          rel="alternate"
          hrefLang="ar"
          href="https://counselo-legal.com/ar"
        />
        <link
          rel="alternate"
          hrefLang="x-default"
          href="https://counselo-legal.com/"
        />
        <meta property="og:title" content={c.title} />
        <meta property="og:description" content={c.description} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={isArabic ? COUNSELO_BRAND.designationAr : COUNSELO_BRAND.en} />
        <meta property="og:url" content={url} />
        <meta property="og:locale" content={isArabic ? "ar_SA" : "en_US"} />
        <meta
          property="og:locale:alternate"
          content={isArabic ? "en_US" : "ar_SA"}
        />
        <meta
          property="og:image"
          content="https://counselo-legal.com/og-image.png"
        />
        <meta property="og:image:alt" content="CounselO Legal كاونسلو" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={c.title} />
        <meta name="twitter:description" content={c.description} />
        <meta
          name="twitter:image"
          content="https://counselo-legal.com/og-image.png"
        />
        <script type="application/ld+json">
          {JSON.stringify(graph).replace(/</g, "\\u003c")}
        </script>
      </Helmet>
      <ChapterNavigation isArabic={isArabic} />
      <section id="welcome" className="chapter opening" aria-labelledby="home-title">
        <ChapterImage scene="justice" />
        <div className="home-container opening-body">
          <h1 id="home-title">{c.h1}</h1>
          <p>{isArabic
            ? "من الاستشارة إلى التمثيل أمام القضاء، يتولى فريقنا مسألتك في السعودية وسوريا والإمارات بالعربية أو الإنجليزية."
            : "From consultation to court representation, our team works with you in Arabic or English across Saudi Arabia, Syria and the UAE."}</p>
          <div className="home-actions">
            <Link className="home-button" href={COUNSELO_CONTACT_PATHS[lang]}>{isArabic ? "ناقش مسألتك معنا" : "Discuss your matter"}{arrow}</Link>
            <a className="home-text-link" href="#services">{c.secondary}</a>
          </div>
        </div>
        <div className="home-container opening-base">
          <nav id="services-by-country" className="chapter-countries" aria-label={c.picker}>
            {directories.map((r, i) => <Link key={r.id} href={r.path} aria-label={r.name}>
              <img src={r.flag} width="27" height="18" alt="" />
              <span>{countryLabels[i]}</span>
            </Link>)}
          </nav>
          <a className="chapter-scroll" href="#about"><ArrowDown size={18} aria-hidden="true" />
            {isArabic ? "مرّر لاستكشاف المزيد" : "Scroll to explore"}
          </a>
        </div>
      </section>
      <section id="about" className="chapter introduction" aria-labelledby="about-title">
        <ChapterImage scene="arches" />
        <div className="home-container">
          <div className="chapter-story">
            <h2 id="about-title">{c.about}</h2>
            <p>{c.intro}</p>
            <details>
              <summary>{c.aboutTextLead}</summary>
              <p>{c.aboutText}</p>
            </details>
            <Link className="home-text-link" href={aboutPath}>{aboutLabel}{arrow}</Link>
          </div>
          <div className="home-strengths">
            {c.strengths.map(([title, detail], i) => {
              const Icon = strengthIcons[i];
              return <div key={title}><Icon size={25} strokeWidth={1.7} aria-hidden="true" /><span><strong>{title}</strong>{detail && <small>{detail}</small>}</span></div>;
            })}
          </div>
        </div>
      </section>
      <div id="services" className="chapter services-chapter">
        <PracticeDirectory isArabic={isArabic} variant="home" />
        <Link className="home-text-link" href={UAE_SYRIA_CONSULTATION_PATHS[lang]}>
          {isArabic ? "استشارة لمسألة بين سوريا والإمارات" : "Consultation for a Syria–UAE matter"}{arrow}
        </Link>
      </div>
      <div id="matters" className="chapter matters-chapter">
        <PublishedWorkEvidence isArabic={isArabic} />
      </div>
      <div id="insights" className="chapter library-chapter">
        <ChapterImage scene="library" />
        <LatestContentCarousels isArabic={isArabic} variant="home" />
      </div>
      <section id="contact" className="chapter home-contact" aria-labelledby="contact-title">
        <ChapterImage scene="pen" />
        <div className="home-container home-contact-grid">
          <div className="home-contact-copy">
            <h2 id="contact-title">{c.contact}</h2>
            <p>{c.contactText}</p>
            <p className="home-contact-note">{c.contactNote}</p>
            <a className="home-text-link underline" href="#services">{c.pricingLink}{arrow}</a>
          </div>
          <div className="home-contact-panel">
            <a className="home-whatsapp" href="https://wa.me/966594850247"><MessageCircle size={26} aria-hidden="true" /><span><strong>{c.whatsapp}</strong><small>{isArabic ? "ابدأ الحديث مع فريقنا القانوني" : "Start a conversation with our legal team"}</small></span>{arrow}</a>
            <div className="home-direct-contacts">
              <a href="mailto:info@counselo-legal.com"><Mail size={20} aria-hidden="true" /><span>{c.email}<strong><bdi>info@counselo-legal.com</bdi></strong></span></a>
              <a href="tel:+966594850247"><Phone size={20} aria-hidden="true" /><span>{c.phone}<strong><bdi>+966 59 485 0247</bdi></strong></span></a>
            </div>
            <div className="home-contact-countries"><Link href={COUNSELO_CONTACT_PATHS[lang]}>{isArabic ? "بيانات التواصل مع كاونسلو" : "CounselO contact details"}{arrow}</Link></div>
          </div>
        </div>
      </section>
    </div>
  );
}
