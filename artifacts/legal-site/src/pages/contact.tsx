import { ConsultationSteps } from "@/components/contact/consultation-steps";
import { urgentPath } from "@/lib/urgent-legal-assistance";
import { Link, useSearch } from "wouter";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Clock, Mail, Phone, Plus, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/contexts/LanguageContext";
import { aboutRegions } from "@/components/about/about-content";
import { TeamDirectoryFlag } from "@/components/about/team-directory-entries";
import { breadcrumbSchema, siteHomeCrumb, COUNSELO_CONTACT_PATHS, COUNSELO_ENTITY_IDS, COUNSELO_ORGANIZATION, ENTITY_BASE_URL, type Region, CONSULTATION_SCOPE } from "@workspace/api-zod/browser";
import { SiteBreadcrumbs } from "@/components/seo/site-breadcrumbs";
import { SEOHead } from "@/components/seo/SEOHead";
import { getDirectContactDetails } from "@/lib/contact-direct-links";

const countries = ["sa", "syr", "uae"] as const;

export default function Contact() {
  const { t, isRTL } = useLanguage();
  const language = isRTL ? "ar" : "en";
  const search = useSearch();
  const guide = useRef<HTMLDialogElement>(null);
  const c = t.contact;
  const pagePath = COUNSELO_CONTACT_PATHS[language];
  const trail = [siteHomeCrumb(language), { name: isRTL ? "تواصل معنا" : "Contact Us", path: pagePath }];
  const pageUrl = ENTITY_BASE_URL + pagePath;
  const description = isRTL
    ? "تواصل مع فريق كاونسلو عبر واتساب أو البريد الإلكتروني أو الهاتف بشأن الاستشارات والعقود والمنازعات والتمثيل القانوني في السعودية وسوريا والإمارات."
    : "Contact CounselO by WhatsApp, email or phone for legal advice, contracts, disputes and representation in Saudi Arabia, Syria and the United Arab Emirates.";
  // Prerendered pages have no query string. Resolve regional intake after hydration.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  const requestedRegion = hydrated ? new URLSearchParams(search).get("region") : null;
  const region = countries.find(country => country === requestedRegion);
  const countryName = (country: Region) => country === "uae" && !isRTL ? "UAE" : aboutRegions[country][language].country;
  const details = getDirectContactDetails(region, hydrated ? search : "", isRTL);
  const isConsultation = Boolean(details.consultationPrice);
  const representationQuery = new URLSearchParams({ region: "sa", work: "representation" });
  if (details.selectedService) representationQuery.set("service", details.selectedService);
  if (details.topicSlug) representationQuery.set("problem", details.topicSlug);
  useEffect(() => {
    if (!hydrated) return;
    if (window.location.hash === "#consultation-process") {
      guide.current?.showModal();
      return;
    }
    if (window.location.hash !== "#consultation-request") return;
    const frame = window.requestAnimationFrame(() => {
      const contact = document.getElementById("consultation-request");
      contact?.scrollIntoView({ block: "start" });
      contact?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [hydrated, search]);

  return (
    <div className="contact-page" dir={isRTL ? "rtl" : "ltr"}>
      <SEOHead
        title={isRTL ? "تواصل مع فريق كاونسلو القانوني" : "Contact CounselO Legal"}
        description={description}
        canonical={pagePath}
        noRegionPrefix
        preferPageMetadata
        contentLanguage={language}
        sharedLanguageAlternates={COUNSELO_CONTACT_PATHS}
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "ContactPage",
            "@id": `${pageUrl}#webpage`,
            "mainEntity": { "@id": COUNSELO_ENTITY_IDS.organization },
            breadcrumb: { "@id": pageUrl + "#breadcrumb" },
            "spatialCoverage": ["Saudi Arabia", "Syria", "United Arab Emirates"].map(name => ({ "@type": "Country", name })),
            "inLanguage": language,
            "name": isRTL ? "تواصل مع كاونسلو" : "Contact CounselO Legal",
            "description": description,
            "url": pageUrl,
          },
          { "@context": "https://schema.org", ...COUNSELO_ORGANIZATION },
          breadcrumbSchema(trail),
        ]}
      />

      <section id="consultation-request" tabIndex={-1} aria-labelledby="consultation-request-heading" className="contact-slide"
        data-selected-service={details.selectedService || undefined} data-region={region}>
        <img className="contact-scene" src="/images/optimized/contact-office-1672.webp" alt=""
          width="1672" height="941" fetchPriority="high"
          srcSet="/images/optimized/contact-office-860.webp 860w, /images/optimized/contact-office-1672.webp 1672w"
          sizes="(max-width: 720px) 860px, max(100vw, 165svh)" />
        <div className="contact-shell">
          <SiteBreadcrumbs trail={trail} lang={language} />
          <div className="contact-main">
            <div className="contact-intro">
              <p className="contact-label">{isRTL ? "بالعربية والإنجليزية" : "Arabic & English"}</p>
              <h1 id="consultation-request-heading">{isRTL ? "تواصل مع" : "Contact"}{" "}<span>{isRTL ? "كاونسلو" : "CounselO Legal"}</span></h1>
              <div className="contact-context" aria-live="polite">
                {region && <div className="contact-selection">
                  <TeamDirectoryFlag region={region} />
                  <span>{[countryName(region), details.selectedField, details.topicTitle].filter(Boolean).join(" · ")}</span>
                </div>}
                {details.representationRequested && <p className="contact-representation">{isRTL ? "طلب توكيل كاونسلو لتمثيلك" : "Request for CounselO to represent you"}</p>}
                {details.consultationPrice ? <div className="contact-price" data-consultation-category={details.consultationPrice.id}
                  data-consultation-price={details.consultationPrice.amount} data-consultation-currency={details.consultationPrice.currency}>
                  <strong>{isRTL ? "استشارة قانونية مكتوبة أونلاين" : "Written online legal consultation"} <bdi>{details.priceLabel}</bdi></strong>
                  <p>{isRTL ? "تشمل الأتعاب الرأي القانوني المكتوب ومناقشة أسئلتك في الموضوع نفسه." : "The fee covers written advice and follow-up questions on the same topic."}</p>
                </div> : region && details.urgentSelected ? <>
                  <p>{isRTL
                    ? "اذكر المستند المطلوب والمهلة المتاحة. نؤكد إمكانية إنجاز العمل ونتفق على الأتعاب قبل السداد."
                    : "Tell us which document you need and your deadline. We’ll confirm availability and agree the fee before payment."}</p>
                  <Link href={urgentPath(isRTL, region)} className="contact-inline">{isRTL ? "تفاصيل المساعدة القانونية العاجلة" : "Urgent legal assistance details"}</Link>
                </> : <p>{isRTL
                  ? "أخبرنا بمسألتك، والدولة المعنيّة، وكيف يمكننا مساعدتك. اذكر موعد الجلسة أو أي مهلة قريبة."
                  : "Tell us what happened, which country is involved and how we can help. Include any upcoming hearing or deadline."}</p>}
              </div>
              <button type="button" className="contact-guide-link" aria-haspopup="dialog" aria-controls="contact-guide"
                onClick={() => guide.current?.showModal()}>
                {isRTL ? "خطوات العمل والأتعاب" : "How we work and agree fees"}<Plus size={17} aria-hidden="true" />
              </button>
            </div>

            <div className="contact-panel" aria-labelledby="contact-details-heading" role="group">
              <h2 id="contact-details-heading">{isRTL ? "تحدّث مع فريقنا" : "Speak with our team"}</h2>
              <a href={details.whatsappUrl} target="_blank" rel="noopener noreferrer" data-cta="whatsapp" data-conversion-position="contact-direct"
                data-region={region} data-lang={language} className="contact-channel">
                <FaWhatsapp size={23} aria-hidden="true" />
                <span><small>{isRTL ? "تواصل عبر واتساب" : "Chat on WhatsApp"}</small><bdi dir="ltr">{c.firmDetails.phone}</bdi></span>
                <ArrowUpRight size={19} aria-hidden="true" />
              </a>
              <a href={details.emailUrl} data-cta="email" data-conversion-position="contact-direct"
                data-region={region} data-lang={language} className="contact-channel">
                <Mail size={23} aria-hidden="true" />
                <span><small>{isRTL ? "البريد الإلكتروني" : "Email our team"}</small><bdi dir="ltr">{c.firmDetails.email}</bdi></span>
                <ArrowUpRight size={19} aria-hidden="true" />
              </a>
              <a href={details.phoneUrl} data-cta="phone" data-conversion-position="contact-direct"
                data-region={region} data-lang={language} className="contact-channel">
                <Phone size={22} aria-hidden="true" />
                <span><small>{isRTL ? "اتصل بنا" : "Call us"}</small><bdi dir="ltr">{c.firmDetails.phone}</bdi></span>
                <ArrowUpRight size={19} aria-hidden="true" />
              </a>
              {region === "sa" && !details.urgentSelected && <div className="contact-sa">
                {!isConsultation && <p>{isRTL ? "التواصل الأولي مجاني لتحديد أسئلتك. نوضح أتعاب المشورة القانونية قبل البدء." : "The first discussion is free. We’ll identify your questions and explain the fee before providing legal advice."}</p>}
                {!details.representationRequested && <Link href={pagePath + "?" + representationQuery + "#consultation-request"} className="contact-inline">
                  {isRTL ? "اطلب توكيل كاونسلو في قضيتك" : "Ask CounselO to represent you"}
                </Link>}
              </div>}
            </div>
          </div>

          <div className="contact-base">
            <ul aria-label={isRTL ? "الدول التي نخدمها" : "Countries served"}>
              {countries.map(country => <li key={country}><TeamDirectoryFlag region={country} />{countryName(country)}</li>)}
            </ul>
            <p><Clock size={18} aria-hidden="true" />{c.firmDetails.hours}</p>
          </div>
        </div>
        <dialog id="contact-guide" ref={guide} aria-labelledby="consultation-process-heading">
          <button type="button" className="contact-guide-close" aria-label={isRTL ? "إغلاق" : "Close"} onClick={() => guide.current?.close()}><X size={22} /></button>
          <ConsultationSteps isArabic={isRTL} isConsultation={isConsultation} />
          {isConsultation && <p className="contact-scope">{CONSULTATION_SCOPE[language]}</p>}
        </dialog>
      </section>
    </div>
  );
}
