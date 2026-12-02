import { Link } from "wouter";
import { COUNSELO_CONTACT_PATHS, COUNSELO_ENTITY_IDS, COUNSELO_PRIVACY_TERMS_PATHS, ENTITY_BASE_URL } from "@workspace/api-zod/browser";
import { SEOHead } from "@/components/seo/SEOHead";
import { privacyContent } from "@/components/legal/privacy-content";
import { termsContent } from "@/components/legal/terms-content";
import { useLanguage } from "@/contexts/LanguageContext";

export default function PrivacyAndTerms() {
  const { lang, isRTL } = useLanguage();
  const privacy = privacyContent[lang];
  const terms = termsContent[lang];
  const path = COUNSELO_PRIVACY_TERMS_PATHS[lang];
  const url = ENTITY_BASE_URL + path;
  const title = isRTL ? "سياسة الخصوصية وشروط الخدمة" : "Privacy Policy and Terms of Service";
  const description = isRTL
    ? "تعرّف على كيفية تعامل كاونسلو مع معلوماتك، وعلى شروط الاستشارة والدفع والتفويض والتمثيل في المسائل القانونية في السعودية وسوريا والإمارات."
    : "Read how CounselO handles your personal information and the terms for consultations, payment and legal representation in Saudi Arabia, Syria and the UAE.";
  const countries = isRTL ? ["السعودية", "سوريا", "الإمارات"] : ["Saudi Arabia", "Syria", "United Arab Emirates"];
  const contactPath = COUNSELO_CONTACT_PATHS[lang];

  return <div className="counselo-editorial-page legal-document-page w-full bg-background min-h-screen" dir={isRTL ? "rtl" : "ltr"}>
    <SEOHead heroArtwork="platform" title={title} description={description} canonical={path} noRegionPrefix
      preferPageMetadata contentLanguage={lang} sharedLanguageAlternates={COUNSELO_PRIVACY_TERMS_PATHS} schema={[
        {
          "@context": "https://schema.org", "@type": "WebPage", "@id": url + "#webpage", url, name: title, description,
          inLanguage: lang, dateModified: "2026-12-03", isPartOf: { "@id": COUNSELO_ENTITY_IDS.website },
          publisher: { "@id": COUNSELO_ENTITY_IDS.organization },
          breadcrumb: { "@id": url + "#breadcrumb" },
          hasPart: [{ "@type": "WebPageElement", "@id": url + "#privacy", name: privacy.heading }, { "@type": "WebPageElement", "@id": url + "#terms", name: terms.heading }],
        },
        {
          "@context": "https://schema.org", "@type": "BreadcrumbList", "@id": url + "#breadcrumb",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: isRTL ? "الرئيسية" : "Home", item: ENTITY_BASE_URL + (isRTL ? "/ar" : "/") },
            { "@type": "ListItem", position: 2, name: title, item: url },
          ],
        },
      ]} />
    <header className="premium-page-hero py-16 px-4">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-4xl md:text-5xl font-serif font-bold leading-tight text-white">{title}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/85">{description}</p>
        <p className="mt-4 text-sm text-white/80">{privacy.lastUpdated}</p>
      </div>
    </header>
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-8 lg:py-16">
      <nav aria-label={isRTL ? "محتويات الصفحة" : "Page contents"} className="policy-contents">
        <div className="policy-contents-panel">
          <a className="font-semibold text-primary" href="#privacy">{privacy.heading}</a>
          <details>
            <summary className="text-sm text-muted-foreground">{isRTL ? "بنود سياسة الخصوصية" : "Privacy policy sections"}</summary>
            <ol className="max-h-[45vh] overflow-y-auto">{privacy.sections.map((section, index) => <li key={section.title}>
              <a className="text-sm text-muted-foreground hover:text-primary" href={`#privacy-section-${index + 1}`}>{section.title}</a>
            </li>)}</ol>
          </details>
          <a className="font-semibold text-primary" href="#terms">{terms.heading}</a>
          <ul>
            <li><a className="text-sm text-muted-foreground" href="#terms-process">{terms.processHeading}</a></li>
            <li><a className="text-sm text-muted-foreground" href="#terms-general">{terms.termsHeading}</a></li>
          </ul>
        </div>
      </nav>
      <div className="min-w-0">
        <section id="privacy" aria-labelledby="privacy-heading" className="scroll-mt-28">
          <h2 id="privacy-heading" className="font-serif text-3xl font-bold">{privacy.heading}</h2>
          <p className="mt-4 leading-8">{privacy.subheading}</p>
          {privacy.sections.map((section, index) => <section id={`privacy-section-${index + 1}`} key={section.title} className="scroll-mt-28 border-b border-border py-7">
            <h3 className="text-xl font-semibold">{section.title}</h3>
            <p className="mt-3 leading-7">{section.content}</p>
            {"frameworks" in section && <>
              <dl className="my-4 space-y-3">{section.frameworks.map(([country, framework]) =>
                <div key={country}><dt className="font-semibold">{country}</dt><dd>{framework}</dd></div>)}</dl>
              <p>{section.basis}</p>
            </>}
            {"list" in section && <ul className="mt-3 list-disc space-y-2 ps-5 leading-7">{section.list.map(item => <li key={item}>{item}</li>)}</ul>}
          </section>)}
          <h3 className="mt-8 text-xl font-semibold">{privacy.contactHeading}</h3>
          <p className="mt-3 leading-7">{privacy.contactDesc}</p>
          <Link href={contactPath} className="inline-flex min-h-11 items-center font-semibold text-primary underline">{privacy.contactBtn}</Link>
        </section>
        <section id="terms" aria-labelledby="terms-heading" className="mt-16 scroll-mt-28 border-t border-border pt-8">
          <h2 id="terms-heading" className="font-serif text-3xl font-bold">{terms.heading}</h2>
          <p className="mt-4 leading-8">{terms.subheading}</p>
          <section id="terms-process" className="mt-8 scroll-mt-28">
            <h3 className="font-serif text-2xl font-semibold">{terms.processHeading}</h3>
            <ol className="mt-5 space-y-5">{terms.steps.map(step => <li key={step.title} className="border-s-4 border-primary ps-4">
              <h4 className="font-semibold">{step.title}</h4><p className="mt-2 leading-7">{step.desc}</p>
            </li>)}</ol>
          </section>
          <section id="terms-general" className="mt-8 scroll-mt-28">
            <h3 className="font-serif text-2xl font-semibold">{terms.termsHeading}</h3>
            {terms.terms.map(term => <div key={term.title} className="mt-5">
              <h4 className="font-semibold">{term.title}</h4><p className="mt-2 leading-7">{term.desc}</p>
            </div>)}
            <h4 className="mt-5 font-semibold">{terms.uaeHeading}</h4><p className="mt-2 leading-7">{terms.uaeScope}</p>
          </section>
          <div className="mt-10 border-t border-border pt-6">
            <h3 className="text-xl font-semibold">{isRTL ? "الخدمات وأسعار الاستشارات" : "Services and consultation fees"}</h3>
            <p className="mt-3 leading-7">{terms.ctaDesc}</p>
            <ul className="flex flex-wrap gap-x-6">{(["sa", "syr", "uae"] as const).map((region, index) =>
              <li key={region}><Link className="inline-flex min-h-11 items-center text-primary underline" href={`/${region}${isRTL ? "/ar" : ""}/services#complete-service-directory`}>{countries[index]}</Link></li>)}</ul>
            <div className="flex flex-wrap gap-x-6 text-primary">
              <Link href={contactPath} className="inline-flex min-h-11 items-center font-semibold underline">{terms.ctaBtn}</Link>
              <a className="inline-flex min-h-11 items-center underline" href="https://wa.me/966594850247">{isRTL ? "واتساب" : "WhatsApp"} <bdi className="ms-1">+966 59 485 0247</bdi></a>
              <a className="inline-flex min-h-11 items-center underline" href="mailto:info@counselo-legal.com"><bdi>info@counselo-legal.com</bdi></a>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>;
}
