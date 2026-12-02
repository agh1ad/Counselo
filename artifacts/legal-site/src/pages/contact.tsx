import { ConsultationSteps } from "@/components/contact/consultation-steps";
import { urgentPath } from "@/lib/urgent-legal-assistance";
import { Link, useSearch } from "wouter";
import { useEffect, useState } from "react";
import { Clock, Mail, Phone, MessageCircle, ArrowRight } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { aboutRegions } from "@/components/about/about-content";
import { COUNSELO_CONTACT_PATHS, COUNSELO_ENTITY_IDS, COUNSELO_ORGANIZATION, ENTITY_BASE_URL, regionalContactPath, type Region, CONSULTATION_SCOPE, UAE_SYRIA_CONSULTATION_PATHS } from "@workspace/api-zod/browser";
import { latestPageUpdate } from "@/lib/site-content-dates";
import { SEOHead } from "@/components/seo/SEOHead";
import { getDirectContactDetails } from "@/lib/contact-direct-links";

const countries = ["sa", "syr", "uae"] as const;

export default function Contact() {
  const { t, isRTL } = useLanguage();
  const language = isRTL ? "ar" : "en";
  const search = useSearch();
  const c = t.contact;
  const pagePath = COUNSELO_CONTACT_PATHS[language];
  const pageUrl = ENTITY_BASE_URL + pagePath;
  const description = isRTL
    ? "تواصل مع فريق كاونسلو عبر واتساب أو البريد الإلكتروني أو الهاتف بشأن الاستشارات والعقود والمنازعات والتمثيل القانوني في السعودية وسوريا والإمارات."
    : "Contact CounselO by WhatsApp, email or phone for legal advice, contracts, disputes and representation in Saudi Arabia, Syria and the United Arab Emirates.";
  // Prerendered pages have no query string. Resolve regional intake after hydration.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  const requestedRegion = hydrated ? new URLSearchParams(search).get("region") : null;
  const region = countries.find(country => country === requestedRegion);
  const regionPrefix = (country: Region) => `/${country}${isRTL ? "/ar" : ""}`;
  const countryName = (country: Region) => country === "uae" && !isRTL ? "United Arab Emirates" : aboutRegions[country][language].country;
  const details = getDirectContactDetails(region, hydrated ? search : "", isRTL);
  const isConsultation = Boolean(details.consultationPrice);
  const representationQuery = new URLSearchParams({ region: "sa", work: "representation" });
  if (details.selectedService) representationQuery.set("service", details.selectedService);
  if (details.topicSlug) representationQuery.set("problem", details.topicSlug);
  useEffect(() => {
    if (!hydrated || window.location.hash !== "#consultation-request") return;
    const frame = window.requestAnimationFrame(() => {
      const contact = document.getElementById("consultation-request");
      contact?.scrollIntoView({ block: "start" });
      contact?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [hydrated, search]);

  return (
    <div className="counselo-editorial-page legal-intake-page w-full bg-background min-h-screen">
      <SEOHead
        heroArtwork="platform"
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
            "spatialCoverage": ["Saudi Arabia", "Syria", "United Arab Emirates"].map(name => ({ "@type": "Country", name })),
            "inLanguage": language,
            "dateModified": latestPageUpdate(pagePath, "2026-12-03"),
            "name": isRTL ? "تواصل مع كاونسلو" : "Contact CounselO Legal",
            "description": description,
            "url": pageUrl,
          },
          { "@context": "https://schema.org", ...COUNSELO_ORGANIZATION },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": isRTL ? "الرئيسية" : "Home", "item": ENTITY_BASE_URL + (isRTL ? "/ar" : "/") },
              { "@type": "ListItem", "position": 2, "name": isRTL ? "اتصل بنا" : "Contact", "item": pageUrl },
            ],
          },
        ]}
      />

      <section className="premium-page-hero py-24 lg:py-28 border-b border-[#d4af60]/20">
        <div className="premium-content-shell text-center">
          <h1 className="text-5xl md:text-6xl font-serif font-bold text-white mb-6">{isRTL ? "تواصل مع كاونسلو" : "Contact CounselO Legal"}</h1>
          <div className="premium-hero-rule mx-auto mb-8" />
          <p className="text-xl text-white/75 max-w-2xl mx-auto leading-relaxed">{isRTL
            ? "راسل فريقنا بالعربية أو الإنجليزية. اذكر الدولة المعنيّة، وموضوع العقد أو النزاع، وما تودّ أن نساعدك فيه، وأي موعد جلسة أو مهلة قريبة."
            : "Tell us which country your matter concerns, the contract or dispute involved, what you need from us and any hearing date or deadline. You can write in Arabic or English."}</p>
          <a href="#consultation-request" className="mt-7 inline-flex min-h-11 items-center gap-3 bg-[#d4af60] px-5 py-3 font-semibold text-[#003d22] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
            {isRTL ? "تواصل مباشرة مع فريقنا" : "Contact our team directly"}<ArrowRight size={18} className="rtl:rotate-180" aria-hidden="true" />
          </a>
        </div>
      </section>

      <section id="consultation-request" tabIndex={-1} aria-labelledby="consultation-request-heading" className="scroll-mt-28 bg-background py-14 lg:py-20" data-selected-service={details.selectedService || undefined}>
        <div className="premium-content-shell grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="min-w-0 lg:col-span-8">
            <h2 id="consultation-request-heading" className="mb-4 text-3xl font-serif font-bold text-foreground">{isRTL ? "ابدأ الحديث مع فريق كاونسلو" : "Speak directly with CounselO"}</h2>
            <p className="mb-6 max-w-3xl text-muted-foreground leading-8">{region === "sa"
              ? (isRTL ? "التواصل الأولي مجاني لشرح حالتك وتحديد الأسئلة القانونية. نوضح لك أتعاب الاستشارة إذا طلبت رأياً قانونياً بشأن هذه الأسئلة. ونتفق معك على نطاق أي صياغة أو تفاوض أو تمثيل وأتعابه قبل البدء." : "The first discussion is free while we hear your situation and identify your legal questions. If you ask for a legal opinion, we explain the consultation fee. We agree the scope and fees for drafting, negotiation or representation with you before starting.")
              : isRTL
              ? "تواصل عبر واتساب أو البريد الإلكتروني أو الهاتف. شارك تفاصيل مسألتك والمستندات ذات الصلة مع فريقنا مباشرة."
              : "Contact us by WhatsApp, email or phone. Share your matter and relevant documents directly with our team."}</p>

            <div aria-live="polite">
              {region && <p className="mb-4 font-semibold">{countryName(region)}</p>}
              {details.representationRequested && <p className="mb-5 border-s-2 border-[#b4924a] ps-4 font-semibold text-foreground">{isRTL ? "طلب توكيل كاونسلو لتمثيلك" : "Request for CounselO to represent you"}</p>}
              {details.selectedField && <div className="mb-5 border-s-2 border-[#b4924a] ps-4">
                <p className="text-sm text-muted-foreground">{isRTL ? "المجال القانوني" : "Legal field"}</p>
                <p className="font-semibold text-foreground">{details.selectedField}</p>
                {details.topicTitle && <p className="mt-1 text-foreground/80">{details.topicTitle}</p>}
              </div>}
              {details.consultationPrice && <div className="mb-6 border border-primary/20 bg-primary/5 p-5" data-consultation-category={details.consultationPrice.id} data-consultation-price={details.consultationPrice.amount} data-consultation-currency={details.consultationPrice.currency}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-semibold text-foreground">{isRTL ? "استشارة قانونية مكتوبة أونلاين" : "Written online legal consultation"}</p>
                  <p className="text-xl font-bold text-primary"><bdi>{details.priceLabel}</bdi></p>
                </div>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{CONSULTATION_SCOPE[isRTL ? "ar" : "en"]}</p>
              </div>}
              {region && details.urgentSelected && <div className="mb-6 border-s-2 border-[#b4924a] bg-primary/5 p-5">
                <p className="text-sm leading-7 text-muted-foreground">{isRTL
                  ? "لإعداد مذكرة أو لائحة دعوى أو تدقيق عقد بصورة عاجلة، نؤكد التوافر ونتفق على الأتعاب بحسب العمل والموعد المطلوب قبل السداد."
                  : "For urgent memoranda, claim drafting or contract review, we confirm availability and agree fees for the work and deadline before payment."}</p>
                <Link href={urgentPath(isRTL, region)} className="mt-2 inline-block font-semibold text-primary underline underline-offset-4">{isRTL ? "تفاصيل المساعدة القانونية العاجلة" : "Urgent legal assistance details"}</Link>
              </div>}
            </div>

            <div className="flex flex-wrap gap-3">
              <a href={details.whatsappUrl} target="_blank" rel="noopener noreferrer" data-cta="whatsapp" data-conversion-position="contact-direct" data-region={region} data-lang={isRTL ? "ar" : "en"} className="inline-flex min-h-12 items-center justify-center gap-3 bg-primary px-5 py-3 font-semibold text-white hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                <MessageCircle size={20} aria-hidden="true" />{isRTL ? "تواصل عبر واتساب" : "Chat on WhatsApp"}
              </a>
              <a href={details.emailUrl} data-cta="email" data-conversion-position="contact-direct" data-region={region} data-lang={isRTL ? "ar" : "en"} className="inline-flex min-h-12 items-center justify-center gap-3 border border-primary px-5 py-3 font-semibold text-primary hover:bg-primary/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                <Mail size={20} aria-hidden="true" />{isRTL ? "راسلنا بالبريد الإلكتروني" : "Email our team"}
              </a>
              <a href={details.phoneUrl} data-cta="phone" data-conversion-position="contact-direct" data-region={region} data-lang={isRTL ? "ar" : "en"} className="inline-flex min-h-12 items-center justify-center gap-3 px-5 py-3 font-semibold text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                <Phone size={19} aria-hidden="true" />{isRTL ? "اتصل بنا" : "Call us"}
              </a>
            </div>
            {region !== "sa" && !isConsultation && <p className="mt-5 max-w-3xl text-sm leading-7 text-muted-foreground">{isRTL
              ? "للاستشارات الأونلاين رسوم ثابتة منشورة. ويتولى فريق كاونسلو نفسه الصياغة والتمثيل وسائر الأعمال القانونية بأتعاب نتفق عليها قبل البدء."
              : "Online consultations have published fixed fees. The same CounselO team handles drafting, representation and other legal work at fees agreed before work begins."}</p>}
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {region === "sa" && !details.representationRequested && !details.urgentSelected && <Link href={`${pagePath}?${representationQuery}#consultation-request`} className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4">{isRTL ? "اطلب توكيل كاونسلو في قضيتك" : "Ask CounselO to represent you"}</Link>}
              <Link href={UAE_SYRIA_CONSULTATION_PATHS[language]} className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4">{isRTL ? "استشارة قانونية بين الإمارات وسوريا" : "UAE–Syria legal consultation"}</Link>
            </div>
            <h3 className="mt-8 text-xl font-semibold">{isRTL ? "خدماتنا وطرق التواصل حسب الدولة" : "Services and enquiries by country"}</h3>
            <div className="mt-3 divide-y divide-border">{countries.map(country => <div key={country} className="py-4">
              <h4 className="font-semibold">{countryName(country)}</h4>
              {country === "sa" && <p className="mt-1 text-sm leading-7">{isRTL ? "التواصل الأولي لتحديد أسئلتك القانونية مجاني. نؤكد الأتعاب قبل تقديم الاستشارة المكتوبة أو مباشرة التمثيل أمام المحاكم السعودية." : "The first discussion to identify your Saudi legal questions is free. We confirm fees before providing a written opinion or representing you in court."}</p>}
              <div className="flex flex-wrap gap-x-5 text-sm">
                <Link href={`${regionalContactPath(country, language)}#consultation-request`} className="inline-flex min-h-11 items-center font-semibold text-primary underline">{isRTL ? `تواصل بشأن مسألة في ${countryName(country)}` : `Discuss a matter in ${country === "uae" ? "the UAE" : countryName(country)}`}</Link>
                <Link href={`${regionPrefix(country)}/services`} className="inline-flex min-h-11 items-center text-primary underline">{isRTL ? "الخدمات وأسعار الاستشارات" : "Services and consultation fees"}</Link>
                <Link href={`${regionPrefix(country)}/privacy-policy`} className="inline-flex min-h-11 items-center text-muted-foreground underline">{isRTL ? "سياسة الخصوصية" : "Privacy policy"}</Link>
              </div>
            </div>)}
            </div>
          </div>

          <aside className="min-w-0 border-t border-border pt-8 lg:col-span-4 lg:border-s lg:border-t-0 lg:ps-8 lg:pt-0" aria-labelledby="contact-details-heading">
            <h2 id="contact-details-heading" className="mb-6 text-2xl font-serif font-bold text-foreground">{isRTL ? "بيانات التواصل" : "Contact details"}</h2>
            <dl className="space-y-6">
              {[
                { Icon: Phone, label: isRTL ? "الهاتف وواتساب لجميع الدول" : "Phone and WhatsApp for all three countries", value: c.firmDetails.phone, href: details.phoneUrl },
                { Icon: Mail, label: c.firmDetails.emailTitle, value: c.firmDetails.email, href: details.emailUrl },
                { Icon: Clock, label: c.firmDetails.hoursTitle, value: c.firmDetails.hours, href: undefined },
              ].map(({ Icon, label, value, href }) => <div key={label} className="flex items-start gap-3">
                <Icon className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="font-medium text-foreground">{label}</dt>
                  <dd className="mt-1 text-muted-foreground leading-7">{href
                    ? <a href={href} className="break-all underline underline-offset-4" dir="ltr">{value}</a>
                    : <span className="whitespace-pre-line">{value}</span>}</dd>
                </div>
              </div>)}
            </dl>
          </aside>
        </div>
      </section>

      <ConsultationSteps isArabic={isRTL} isConsultation={isConsultation} />
    </div>
  );
}
