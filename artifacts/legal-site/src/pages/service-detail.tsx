import { breadcrumbSchema, jurisdictionCrumb, siteHomeCrumb, regionalContactPath } from "@workspace/api-zod/browser";
import { ServiceExperience, ServiceContact } from "@/components/legal/service-experience";
import { servicePageCopy } from "@/lib/experience-page-copy";
import { SAUDI_FAMILY_COVERAGE_SOURCES } from "@/components/legal/saudi-family-service-content";
import { serviceLegalOverview } from "@/lib/service-legal-overviews";
import { serviceFrameworkSources } from "@/lib/service-framework-sources";
import { serviceSearchCopy } from "@/lib/search-intent-copy";
import { saudiServiceSearch } from "@/lib/saudi-service-search";
import { useParams, Link } from "wouter";
import { MessageSquareText, Phone } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useRegion } from "@/contexts/RegionContext";
import { ServiceCover, ServicePresentation } from "@/components/legal/service-presentation";
import { SEOHead } from "@/components/seo/SEOHead";
import { SYR_SEO_DATA } from "@/lib/seo-data-syr";
import { BILINGUAL_SERVICE_COVERAGE } from "@/lib/service-intake-content";
import { LatestContentCarousels } from "@/components/content/latest-content-carousels";
import { getRegionalLegalSources } from "@/lib/regional-legal-sources";
import { sourceBackedSearchGuidance } from "@/lib/source-backed-search-guidance";
import { getLegalProblemPages } from "@/lib/legal-problem-pages";
import { COUNSELO_ENTITY_IDS, getConsultationPrice } from "@workspace/api-zod/browser";
import { SaudiDiscussionLink } from "@/components/legal/saudi-discussion-link";
import { ConsultationPriceCard, consultationPriceLabel } from "@/components/legal/consultation-price";
import { consultationSchema } from "@/lib/consultation-schema";

function truncateMeta(value: string, maxLength = 158): string {
  if (value.length <= maxLength) return value;
  const shortened = value.slice(0, maxLength - 1);
  const boundary = shortened.lastIndexOf(" ");
  return `${shortened.slice(0, boundary > 110 ? boundary : shortened.length).replace(/[،,;:]$/, "")}.`;
}


export default function ServiceDetail() {
  const params = useParams();
  const id = params.id as string;
  const { t, isRTL } = useLanguage();
  const { region, regionPrefix } = useRegion();
  const sd = t.serviceDetail;
  const data = sd.services[id as keyof typeof sd.services];

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <div className="text-center">
          <h1 className="text-4xl font-serif mb-4">{sd.notFound}</h1>
          <Link href={`${regionPrefix}/services`} className="text-primary hover:underline">{sd.notFoundLink}</Link>
        </div>
      </div>
    );
  }

  const isSyr = region === "syr";
  const isUae = region === "uae";
  const syrSeo = isSyr ? SYR_SEO_DATA[id] : undefined;

  const d = data as Record<string, unknown>;
  const dataSeoTitle   = typeof d.seoTitle      === "string" ? d.seoTitle      : null;
  const dataSeoKeywords = typeof d.seoKeywords === "string" ? d.seoKeywords : null;
  const uaeArabicSeoTitle = id === "consumer-ecommerce"
    ? "التجارة الإلكترونية وحماية المستهلك"
    : id === "tax-vat"
      ? "ضريبة الشركات والقيمة المضافة"
      : data.title;

  const lang = isRTL ? "ar" : "en";
  const searchCopy = serviceSearchCopy(id, region, lang);
  const saudiSearch = region === "sa" ? saudiServiceSearch(id, lang) : undefined;
  const seoTitle = saudiSearch && searchCopy ? searchCopy.title : isUae
    ? (isRTL
      ? `${uaeArabicSeoTitle} | الإمارات`
      : `${data.title} | UAE`)
    : isRTL
    ? (syrSeo
        ? `${data.title} في سوريا | استشارة قانونية أونلاين | كاونسلو`
        : `${data.title} في ${isUae ? "الإمارات" : "السعودية"} | استشارة قانونية أونلاين | كاونسلو`)
    : (isSyr
        ? (dataSeoTitle ?? `${data.title} Lawyer in Syria | Online Legal Consultation | CounselO Legal`)
        : `${data.title} Lawyer in ${isUae ? "the UAE" : "Saudi Arabia"} | Online Legal Consultation | CounselO Legal`);

  const seoKeywords = saudiSearch ? saudiSearch.searches.join(", ") : isUae && dataSeoKeywords
    ? dataSeoKeywords
    : isRTL
      ? (syrSeo?.kwAr ?? `${data.title} محامي ${isSyr ? "سوريا" : "المملكة العربية السعودية"}, استشارة قانونية أونلاين`)
      : (syrSeo?.kw ?? `${data.title} lawyer ${isSyr ? "Syria" : "Saudi Arabia"}, online legal consultation`);

  const isJurisdictionSafe = (value: string) => {
    if (isUae) return !/(Saudi|KSA|SAMA|ZATCA|MISA|SAIP|Vision 2030|Syria|Syrian|السعود|ساما|هيئة الزكاة|سوريا|السوري)/i.test(value);
    if (isSyr) return !/(Saudi|KSA|SAMA|CMA|ZATCA|MISA|SAIP|CITC|Vision 2030|UAE|Emirates|DIFC|ADGM|السعود|ساما|هيئة الزكاة|الإمارات|مركز دبي المالي|أبوظبي العالمي)/i.test(value);
    return true;
  };
  const displayCovers = (!isUae && BILINGUAL_SERVICE_COVERAGE[id] ? BILINGUAL_SERVICE_COVERAGE[id][lang] : data.covers).filter(isJurisdictionSafe);
  const pageCopy = servicePageCopy(region, id, lang, displayCovers, serviceLegalOverview(region, id, lang));
  const seoDesc = saudiSearch?.description ?? truncateMeta(pageCopy.hero);
  const countryName = isRTL ? (isSyr ? "سوريا" : isUae ? "الإمارات" : "السعودية") : (isSyr ? "Syria" : isUae ? "the UAE" : "Saudi Arabia");
  const problemPages = getLegalProblemPages(region, id);
  const frameworkSources = serviceFrameworkSources(region, id);
  const canonicalPath = `/services/${id}`;
  const langSeg = isRTL ? "/ar" : "";
  const regionSeg = `/${region}`;
  const canonicalUrlFull = `https://counselo-legal.com${regionSeg}${langSeg}${canonicalPath}`;
  const trail = [
    siteHomeCrumb(lang),
    jurisdictionCrumb(region, lang),
    { name: data.title, path: regionPrefix + canonicalPath },
  ];
  const inLanguage = isRTL ? (isSyr ? "ar-SY" : isUae ? "ar-AE" : "ar-SA") : (isSyr ? "en-SY" : isUae ? "en-AE" : "en-SA");
  const legalSources = [...new Map([
    ...frameworkSources,
    ...getRegionalLegalSources(region, id),
    ...sourceBackedSearchGuidance(region, id).flatMap(item => item.sources),
  ].map(source => [source.href, source])).values()];
  const consultationPrice = getConsultationPrice(region, id);
  const whatsappMessage = consultationPrice
    ? (isRTL ? `مرحباً كاونسلو، أود طلب استشارة قانونية مكتوبة أونلاين بشأن ${consultationPrice.titleAr} في ${countryName} بسعر ${consultationPriceLabel(consultationPrice, true)}، مع المناقشة والأسئلة ضمن موضوع الاستشارة.` : `Hello CounselO, I would like a written online legal consultation about ${consultationPrice.titleEn} in ${countryName} at ${consultationPriceLabel(consultationPrice, false)}, including discussion and questions on the consultation topic.`)
    : (isRTL ? `مرحباً كاونسلو، أحتاج إلى مراجعة بخصوص خدمة ${data.title} في ${countryName}.` : `Hello CounselO Legal, I need a review concerning ${data.title} in ${countryName}.`);
  const whatsappUrl = `https://wa.me/966594850247?text=${encodeURIComponent(whatsappMessage)}`;
  const serviceContactHref = `${regionalContactPath(region, isRTL ? "ar" : "en")}&service=${id}${consultationPrice ? `&consultation=${consultationPrice.id}` : ""}#consultation-request`;
  const legalSupportHref = `${regionalContactPath(region, isRTL ? "ar" : "en")}&service=${id}#consultation-request`;
  const legalSupportWhatsappUrl = `https://wa.me/966594850247?text=${encodeURIComponent(isRTL
    ? `مرحباً كاونسلو، أحتاج إلى دعم قانوني بشأن ${consultationPrice?.titleAr ?? data.title} في ${countryName}. أود مناقشة مسألتي وما أحتاج إليه من مشورة أو صياغة أو تمثيل مع فريقكم.`
    : `Hello CounselO, I need legal support with ${consultationPrice?.titleEn ?? data.title} in ${countryName}. I would like to discuss my matter and the advice, drafting or representation I need with your team.`)}`;

  const schemas: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      "@id": `https://counselo-legal.com/#${region}-service-${id}`,
      "name": isRTL ? `${data.title} — كاونسلو` : `${data.title} — CounselO Legal`,
      "description": seoDesc,
      "url": canonicalUrlFull,
      "areaServed": { "@type": "Country", "name": isSyr ? "Syria" : isUae ? "United Arab Emirates" : "Saudi Arabia" },
      "availableChannel": {
        "@type": "ServiceChannel",
        "serviceUrl": canonicalUrlFull,
        "availableLanguage": ["Arabic", "English"],
      },
      "serviceType": data.title,
      "provider": { "@id": COUNSELO_ENTITY_IDS.organization },
    },
    breadcrumbSchema(trail),
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${canonicalUrlFull}#webpage`,
      "isPartOf": { "@id": `https://counselo-legal.com${regionPrefix}/services#webpage` },
      "breadcrumb": { "@id": `${canonicalUrlFull}#breadcrumb` },
      "mainEntity": { "@id": `https://counselo-legal.com/#${region}-service-${id}` },
      "url": canonicalUrlFull,
      "name": seoTitle,
      "description": seoDesc,
      "inLanguage": inLanguage,
      "citation": [...new Set([...legalSources.map(source => source.href), ...(region === "sa" && id === "family-law" ? SAUDI_FAMILY_COVERAGE_SOURCES : [])])],
      "publisher": {
        "@id": COUNSELO_ENTITY_IDS.organization,
        "name": "CounselO Legal",
        "url": "https://counselo-legal.com",
      },
    },
  ];
  if (consultationPrice) schemas.push(consultationSchema(consultationPrice, isRTL, canonicalUrlFull, serviceContactHref, data.title));

  return (
    <ServicePresentation issues={problemPages.length > 0}>
      <SEOHead
        title={seoTitle}
        description={seoDesc}
        canonical={canonicalPath}
        keywords={seoKeywords}
        schema={schemas}
        ogType="website"
      />

      <section className="service-detail-hero">
        <ServiceCover service={id} trail={trail} title={searchCopy?.heading ?? data.title} summary={pageCopy.hero} issues={problemPages.length > 0} />
        <div id="consultation-options" className="practice-options practice-shell" data-region={region}>
          <div className="practice-options__heading">
            <h2>{isRTL ? "خيارات الاستشارة" : "Consultation options"}</h2>
            {region === "sa" && consultationPrice && <Link className="practice-book" href={serviceContactHref} data-cta="contact" data-region={region} data-lang={lang} data-conversion-position="service-written">
              {isRTL ? "اطلب استشارة مكتوبة" : "Request written advice"}
            </Link>}
          </div>
          {consultationPrice && <ConsultationPriceCard price={consultationPrice} isArabic={isRTL} />}
          {region === "sa" ? <SaudiDiscussionLink href={legalSupportHref} isArabic={isRTL} position="service-hero" /> : <>
            <div className="practice-actions">
              <Link href={serviceContactHref} data-cta="contact" data-conversion-position="service-hero" data-region={region} data-lang={isRTL ? "ar" : "en"} className="inline-flex items-center gap-2 bg-[#d5ae5d] px-5 py-3 font-bold text-[#0d3e2a] transition-colors hover:bg-[#e0bd73]">
                <MessageSquareText size={18} /> {consultationPrice ? (isRTL ? "اطلب استشارتك أونلاين" : "Request your online consultation") : (isRTL ? "أرسل المسألة للمراجعة" : "Send your matter for review")}
              </Link>
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" data-cta="whatsapp" data-conversion-position="service-hero" data-region={region} data-lang={isRTL ? "ar" : "en"} className="inline-flex items-center gap-2 border border-white/45 px-5 py-3 font-semibold text-white transition-colors hover:bg-white/10">
                <Phone size={18} /> WhatsApp
              </a>
            </div>
            <p className="practice-instructions">{consultationPrice ? (isRTL ? "أرسل تفاصيل مسألتك والمستندات ذات الصلة وأي موعد قريب لبدء استشارتك بالسعر المعلن." : "Send your matter details, relevant documents and any approaching deadline to start your consultation at the published fee.") : (isRTL ? "اذكر الدولة وأي ميعاد قريب والنتيجة المطلوبة. نؤكد النطاق والرسوم قبل بدء العمل المدفوع." : "State the jurisdiction, any urgent date and the outcome you need. Scope and fee are confirmed before paid work begins.")}</p>
          </>}
        </div>
      </section>
      <ServiceExperience copy={pageCopy} isArabic={isRTL} region={region} service={id} contactHref={legalSupportHref} problems={problemPages} officialReference={region === "sa" ? frameworkSources[0] : undefined} />
      <ServiceContact copy={pageCopy} isArabic={isRTL} region={region} contactHref={legalSupportHref} whatsappHref={legalSupportWhatsappUrl} />
      <div id="service-reading"><LatestContentCarousels isArabic={isRTL} region={region} serviceSlug={id} /></div>
    </ServicePresentation>
  );
}
