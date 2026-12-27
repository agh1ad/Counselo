import { Link } from "wouter";
import { ArrowLeft, ArrowRight, ArrowDown, UsersRound, Scale, House, BriefcaseBusiness } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { SiteBreadcrumbs } from "@/components/seo/site-breadcrumbs";
import { SEOHead } from "@/components/seo/SEOHead";
import { breadcrumbSchema, siteHomeCrumb, COUNSELO_ABOUT_PATHS, COUNSELO_CONTACT_PATHS, COUNSELO_PRIVACY_TERMS_PATHS, COUNSELO_ORGANIZATION, COUNSELO_WEBSITE, OMAR_AL_BAGHDADI, OMAR_PORTRAIT, COOPERATING_OFFICES, COUNSELO_ENTITY_IDS, ENTITY_BASE_URL } from "@workspace/api-zod/browser";
import { globalAboutContent, aboutRegions, GLOBAL_ABOUT_JURISDICTIONS as countries } from "@/components/about/global-about-content";
import { GlobalTeamDirectory } from "@/components/about/global-team-directory";
import { EngagementStandards } from "@/components/legal/engagement-standards";
import { AboutFounder } from "@/components/about/about-founder";
import { PlatformFacts } from "@/components/legal/platform-facts";
import { ChapterImage, ChapterNavigation } from "@/components/home/chapter-navigation";
import { usePresentationMotion } from "@/components/home/presentation-motion";
import { TeamDirectoryFlag } from "@/components/about/team-directory-entries";
import "@/components/home/chapters.css";
import "@/components/about/global-about.css";
import "@/components/about/about.css";

const serviceIcons = [UsersRound, House, BriefcaseBusiness, Scale];
const chapters = [
  ["overview", "About CounselO", "عن كاونسلو"],
  ["approach", "How we work", "كيف نعمل"],
  ["founder", "Our founder", "مؤسس كاونسلو"],
  ["team-office", "Our legal teams", "فرقنا القانونية"],
  ["about-services", "Our services", "خدماتنا"],
  ["published-work", "Published work", "أعمالنا المنشورة"],
  ["faq", "Common questions", "الأسئلة الشائعة"],
] as const;

export default function GlobalAbout() {
  const { enabled, toggle } = usePresentationMotion();
  const { isRTL } = useLanguage();
  const language = isRTL ? "ar" : "en";
  const c = globalAboutContent[language];
  const languagePath = isRTL ? "/ar" : "";
  const pagePath = COUNSELO_ABOUT_PATHS[language];
  const workPath = `${languagePath}/our-work`;
  const url = `${ENTITY_BASE_URL}${pagePath}`;
  const trail = [siteHomeCrumb(language), { name: c.label, path: pagePath }];
  const Arrow = isRTL ? ArrowLeft : ArrowRight;
  const offices = Object.values(COOPERATING_OFFICES);
  const countryName = (country: typeof countries[number]) => country === "uae"
    ? (isRTL ? "الإمارات العربية المتحدة" : "United Arab Emirates")
    : aboutRegions[country][language].country;
  const schema = [
    { "@context": "https://schema.org", ...COUNSELO_ORGANIZATION },
    { "@context": "https://schema.org", ...COUNSELO_WEBSITE },
    { "@context": "https://schema.org", ...OMAR_AL_BAGHDADI },
    ...offices.map(office => ({ "@context": "https://schema.org", ...office })),
    {
      "@context": "https://schema.org", "@type": "AboutPage",
      "@id": `${url}#webpage`, url, name: c.label, description: c.description,
      inLanguage: language,
      isPartOf: { "@id": COUNSELO_ENTITY_IDS.website },
      mainEntity: { "@id": COUNSELO_ENTITY_IDS.organization },
      mentions: offices.map(office => ({ "@id": office["@id"] })),
      primaryImageOfPage: { "@id": OMAR_PORTRAIT["@id"] },
      breadcrumb: { "@id": url + "#breadcrumb" },
    },
    breadcrumbSchema(trail),
    {
      "@context": "https://schema.org", "@type": "FAQPage", "@id": `${url}#faq`,
      inLanguage: language,
      mainEntity: c.faqs.map(faq => ({
        "@type": "Question", name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
  ];

  return <div className="about-platform-page global-about-page chapters" data-motion={enabled ? "on" : "off"} dir={isRTL ? "rtl" : "ltr"}>
    <SEOHead title={isRTL ? "فريق المحامين ومكاتب المحاماة" : "Our lawyers and law offices"} description={c.description} canonical={pagePath} schema={schema}
      noRegionPrefix sharedLanguageAlternates={COUNSELO_ABOUT_PATHS} contentLanguage={language} ogImageUrl={`${ENTITY_BASE_URL}/og-image.png`} />

    <ChapterNavigation chapters={chapters} isArabic={isRTL} enabled={enabled} toggle={toggle} />

    <section id="overview" className="chapter opening about-hero" aria-labelledby="about-title">
      <img className="chapter-image" alt="" width="1672" height="941" fetchPriority="high"
        src="/images/optimized/about-library-1672.webp"
        srcSet="/images/optimized/about-library-860.webp 860w, /images/optimized/about-library-1672.webp 1672w" sizes="(max-width: 700px) 100vw, max(100vw, 165svh)" />
      <div className="about-shell">
        <SiteBreadcrumbs trail={trail} lang={language} />
        <div className="about-hero__copy">
          <h1 id="about-title">{c.heading}</h1>
          <p>{c.lead}</p>
          <div className="about-actions">
            <a href="#team-office" className="about-button">{isRTL ? "تعرّف على الفريق" : "Meet our team"}<Arrow size={18} aria-hidden="true" /></a>
            <a href="#about-services" className="about-text-link">{c.servicesLink}<Arrow size={17} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="opening-base">
          <nav className="chapter-countries" aria-label={c.countriesTitle}>
            {countries.map(region => <a key={region} href={`#about-country-${region}`}>
              <TeamDirectoryFlag region={region} />{region === "uae" ? (isRTL ? "الإمارات" : "UAE") : countryName(region)}
            </a>)}
          </nav>
          <a className="chapter-scroll" href="#approach"><ArrowDown aria-hidden="true" />{isRTL ? "كيف نعمل" : "How we work"}</a>
        </div>
      </div>
    </section>

    <section id="approach" className="chapter about-approach" aria-labelledby="about-platform-heading">
      <ChapterImage scene="pen" />
      <div className="about-shell about-split">
        <header>
          <p className="about-label">{c.platformTitle}</p>
          <h2 id="about-platform-heading">{c.processTitle}</h2>
          <p>{c.introduction}</p>
        </header>
        <div className="about-steps">
          <ol className="about-process">{c.process.map((item, index) => <li key={item.title}>
            <span aria-hidden="true">0{index + 1}</span><div><h3>{item.title}</h3><p>{item.text}</p></div>
          </li>)}</ol>
          <details><summary>{c.standardsTitle}</summary>
            <p>{c.standards}</p><p>{c.privacy}</p>
            <Link href={`${COUNSELO_PRIVACY_TERMS_PATHS[language]}#privacy`} className="about-text-link">{c.privacyLink}<Arrow size={17} aria-hidden="true" /></Link>
          </details>
          <details><summary>{isRTL ? "نطاق العمل والأتعاب" : "Scope and fees"}</summary>
            <EngagementStandards isArabic={isRTL} />
          </details>
        </div>
      </div>
    </section>

    <div className="chapter about-leadership" id="founder">
      <AboutFounder content={c} language={language} />
    </div>

    <GlobalTeamDirectory language={language} motion={enabled} />

    <section id="about-services" className="chapter about-practice" aria-labelledby="about-services-heading">
      <div className="about-shell about-split">
        <header>
          <p className="about-label">{isRTL ? "٢٥ مجالاً قانونياً" : "25 fields of law"}</p>
          <h2 id="about-services-heading">{c.servicesTitle}</h2>
          <p>{c.servicesIntro}</p>
          <nav aria-label={c.countryServicesLink} className="about-country-links">
            <h3>{c.countryServicesLink}</h3>
            {countries.map(country => <Link key={country} href={`/${country}${languagePath}/services`}>
              <TeamDirectoryFlag region={country} />{countryName(country)}<Arrow size={17} aria-hidden="true" />
            </Link>)}
          </nav>
        </header>
        <ul className="about-service-list">{c.services.map((item, index) => {
          const Icon = serviceIcons[index];
          return <li key={item.title}><Icon size={26} strokeWidth={1.5} aria-hidden="true" /><div><h3>{item.title}</h3><p>{item.text}</p></div></li>;
        })}</ul>
      </div>
    </section>

    <section id="published-work" className="chapter about-work" aria-labelledby="about-work-heading">
      <ChapterImage scene="library" />
      <div className="about-shell">
        <p className="about-label">{isRTL ? "أعمالنا المنشورة" : "Published work"}</p>
        <h2 id="about-work-heading">{c.workTitle}</h2>
        <p>{c.workText}</p>
        <Link href={workPath} className="about-button">{c.workLink}<Arrow size={17} aria-hidden="true" /></Link>
        <PlatformFacts isArabic={isRTL} embedded linkWork={false} />
      </div>
    </section>

    <section id="faq" className="chapter about-faq" aria-labelledby="about-faq-heading">
      <div className="about-shell about-split">
        <header>
          <p className="about-label">{isRTL ? "أسئلة شائعة" : "Common questions"}</p>
          <h2 id="about-faq-heading">{c.faqTitle}</h2>
          <Link className="about-button" href={COUNSELO_CONTACT_PATHS[language]}>{c.contact}<Arrow size={17} aria-hidden="true" /></Link>
        </header>
        <div className="about-faq__answers">
          {c.faqs.map(faq => <details key={faq.question}>
            <summary>{faq.question}</summary>
            <p>{faq.answer}</p>
          </details>)}
        </div>
      </div>
    </section>
  </div>;
}
