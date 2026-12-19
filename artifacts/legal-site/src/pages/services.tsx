import { consultationPreparation } from "@/lib/consultation-preparation";
import { regionalServiceDirectoryEntity, breadcrumbSchema, jurisdictionCrumb, siteHomeCrumb, regionalContactPath, COUNSELO_ABOUT_PATHS, ENTITY_BASE_URL, COUNSELO_ORGANIZATION, OMAR_AL_BAGHDADI } from "@workspace/api-zod/browser";
import { serviceExperience } from "@/lib/service-experience-content";
import { searchIntentMeta } from "@/lib/search-intent-copy";
import { serviceDirectoryContent } from "@/components/home/service-directory-content";
import { LatestContentCarousels } from "@/components/content/latest-content-carousels";
import { homepageContent } from "@/components/home/homepage-content";
import * as m from "framer-motion/m";
import { Link } from "wouter";
import {
  ArrowRight,
  BadgeDollarSign,
  Banknote,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  FileCheck2,
  Gavel,
  Globe2,
  Handshake,
  HeartHandshake,
  Home as HomeIcon,
  Landmark,
  Laptop,
  Scale,
  Shield,
  ShieldCheck,
  Stethoscope,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { COUNSELO_ENTITY_IDS, getConsultationPrice, CONSULTATION_SCOPE } from "@workspace/api-zod/browser";
import { consultationPriceLabel } from "@/components/legal/consultation-price";
import { useRegion } from "@/contexts/RegionContext";
import { SiteBreadcrumbs } from "@/components/seo/site-breadcrumbs";
import { SEOHead } from "@/components/seo/SEOHead";

import "./services-directory.css";

const serviceIcons: Record<string, LucideIcon> = {
  "family-law": Users,
  "business-law": BriefcaseBusiness,
  "real-estate": HomeIcon,
  "employment-law": Handshake,
  "foreign-investment": Globe2,
  "administrative-law": Landmark,
  arbitration: Scale,
  enforcement: Gavel,
  "companies-law": Building2,
  contracts: FileCheck2,
  "criminal-law": Shield,
  "banking-finance": Banknote,
  "intellectual-property": BookOpen,
  "tax-zakat": BadgeDollarSign,
  "cyber-law": Laptop,
  "medical-malpractice": Stethoscope,
  "insurance-law": ShieldCheck,
};

export default function Services() {
  const { t, isRTL } = useLanguage();
  const { region, regionPrefix } = useRegion();
  const s = t.services;
  const copy = serviceDirectoryContent[region][isRTL ? "ar" : "en"];
  const common = homepageContent[isRTL ? "ar" : "en"];

  const country = region === "uae"
    ? (isRTL ? "الإمارات العربية المتحدة" : "the United Arab Emirates")
    : region === "syr" ? (isRTL ? "سوريا" : "Syria") : (isRTL ? "السعودية" : "Saudi Arabia");
  const areaCount = s.items.length;
  const directoryPrices = s.items.flatMap(service => {
    const price = getConsultationPrice(region, service.id);
    return price ? [price] : [];
  });
  const serviceIndexById = new Map(s.items.map((item, index) => [item.id, index]));
  const itemsPerColumn = Math.ceil(areaCount / 3);
  const serviceColumns = Array.from({ length: 3 }, (_, column) =>
    s.items.slice(column * itemsPerColumn, (column + 1) * itemsPerColumn),
  ).filter((column) => column.length > 0);

  const language = isRTL ? "ar" : "en";
  const preparation = consultationPreparation(region, language);
  const trail = [siteHomeCrumb(language), jurisdictionCrumb(region, language)];
  const contact = regionalContactPath(region, language);
  const directoryMeta = searchIntentMeta(`${regionPrefix}/services`)!;
  const seoTitle = directoryMeta.title;
  const seoDesc = directoryMeta.description;

  const baseUrl = `https://counselo-legal.com/${region}${isRTL ? "/ar" : ""}`;
  const servicesSchema = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${baseUrl}/services#webpage`,
      "description": seoDesc,
      "isPartOf": { "@id": COUNSELO_ENTITY_IDS.website },
      "breadcrumb": { "@id": `${baseUrl}/services#breadcrumb` },
      "mainEntity": { "@id": `${baseUrl}/services#service-list` },
      "name": seoTitle,
      "inLanguage": isRTL ? "ar" : "en",
      "url": `${baseUrl}/services`,
      "about": { "@id": `https://counselo-legal.com/#${region}-service-directory` },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "@id": `${baseUrl}/services#service-list`,
      "name": region === "uae"
        ? (isRTL ? `${areaCount} خدمة قانونية — كاونسلو في الإمارات` : `${areaCount} Legal Services — CounselO Legal UAE`)
        : region === "syr"
        ? (isRTL ? `${areaCount} خدمة قانونية — كاونسلو في سوريا` : `${areaCount} Legal Services — CounselO Legal Syria`)
        : (isRTL ? `${areaCount} خدمة قانونية — كاونسلو في السعودية` : `${areaCount} Legal Services — CounselO Legal Saudi Arabia`),
      "url": `${baseUrl}/services`,
      "numberOfItems": areaCount,
      "itemListElement": s.items.map((item, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "name": item.title,
        "url": `${baseUrl}/services/${item.id}`,
      })),
    },
    { "@context": "https://schema.org", ...regionalServiceDirectoryEntity(region, isRTL ? "ar" : "en", isRTL ? "الخدمات القانونية من كاونسلو" : "CounselO Legal services", seoDesc, s.items) },
    { "@context": "https://schema.org", ...COUNSELO_ORGANIZATION },
    { "@context": "https://schema.org", ...OMAR_AL_BAGHDADI },
    breadcrumbSchema(trail),
    {
      "@context": "https://schema.org",
      "@type": "OfferCatalog",
      "@id": `${baseUrl}/services#consultation-offers`,
      "name": isRTL ? `أسعار الاستشارات القانونية أونلاين في ${country}` : `Online legal consultation prices in ${country}`,
      "description": CONSULTATION_SCOPE[isRTL ? "ar" : "en"],
      "itemListElement": directoryPrices.map(price => ({
        "@type": "Offer",
        "price": price.amount,
        "priceCurrency": price.currency,
        "url": `${ENTITY_BASE_URL}${contact}&consultation=${price.id}#consultation-request`,
        "description": CONSULTATION_SCOPE[isRTL ? "ar" : "en"],
        "itemOffered": {
          "@type": "Service",
          "name": isRTL ? `استشارة قانونية مكتوبة أونلاين: ${price.titleAr}` : `Written online legal consultation: ${price.titleEn}`,
          "provider": { "@id": COUNSELO_ENTITY_IDS.organization },
          "areaServed": { "@type": "Country", "name": { sa: "Saudi Arabia", syr: "Syria", uae: "United Arab Emirates" }[region] },
        },
      })),
    },
  ];

  return (
    <div className="counselo-editorial-page services-directory-page w-full bg-background min-h-screen">
      <SEOHead
        title={seoTitle}
        description={seoDesc}
        canonical="/services"
        preferPageMetadata
        schema={servicesSchema}
      />
      <section id="services-introduction" className={`services-directory-hero premium-page-hero py-20 lg:py-28 services-directory-hero--strong`}>
        <div className="premium-content-shell relative z-10">
          <SiteBreadcrumbs trail={trail} lang={language} className="mb-9 text-white/80" />
          <m.div initial={false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="max-w-3xl">
            <h1 id={`${region}-reference-title`} className="mb-7 font-serif text-5xl font-medium leading-[0.98] tracking-[-0.035em] text-white md:text-7xl">
              {isRTL ? `الخدمات القانونية في ${country}` : `Legal services in ${country}`}
            </h1>
            {copy.introLead && <p id="sa-home-introduction-title" className="services-directory-lead">{copy.introLead}</p>}
            <p className="max-w-2xl text-lg leading-relaxed text-white/75 md:text-xl">{copy.intro}</p>
          </m.div>
        </div>
      </section>

      <section id="complete-service-directory" aria-labelledby="all-practices-title" className="scroll-mt-28 bg-white py-14 lg:py-20">
        <div className="premium-content-shell">
          <h2 id="all-practices-title" className="font-serif text-3xl mb-6">{isRTL ? "الخدمات وأسعار الاستشارات" : "Practice areas and consultation fees"}</h2>
          <div className="services-editorial-directory grid lg:grid-cols-3">
            {serviceColumns.map((column, columnIndex) => (
              <div key={columnIndex} className="services-directory-column">
                {column.map((service) => {
                  const index = serviceIndexById.get(service.id) ?? 0;
                  const Icon = serviceIcons[service.id] ?? Gavel;
                  const consultationPrice = getConsultationPrice(region, service.id);
                  return (
                    <m.article
                      key={service.id}
                      initial={false}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: Math.min((index % itemsPerColumn) * 0.04, 0.18) }}
                      className="group relative border-b border-[#0d4a31]/14 py-7 lg:min-h-[11.75rem]"
                    >
                      <Link
                        href={`${regionPrefix}/services/${service.id}`}
                        aria-label={`${s.explorePrefix}${service.title}`}
                        className="grid h-full grid-cols-[3.25rem_1fr_auto] items-start gap-x-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b4924a]"
                      >
                        <span className="flex h-12 w-12 items-center justify-center border border-[#0d4a31]/15 bg-[#eef4f0] text-[#0d4a31] transition-colors group-hover:border-[#b4924a]/60 group-hover:bg-[#e7f0ea]">
                          <Icon className="h-5 w-5" strokeWidth={1.45} />
                        </span>
                        <div>
                          <h3 className="mb-2 block font-serif text-xl font-semibold leading-tight text-[#173f2f] transition-colors group-hover:text-[#0d4a31]">
                            <span className="me-2 text-base font-normal text-[#866523]">{String(index + 1).padStart(2, "0")}.</span>
                            {service.title}
                          </h3>
                          <span className="line-clamp-3 block text-sm leading-6 text-[#52675e]">
                            {region === "sa" ? service.longDesc : serviceExperience(region, service.id, isRTL ? "ar" : "en").hero}
                          </span>
                          {consultationPrice && <span className="mt-3 block text-sm font-semibold text-[#0d4a31]">{isRTL ? "الاستشارة أونلاين: " : "Online consultation: "}<bdi>{consultationPriceLabel(consultationPrice, isRTL)}</bdi></span>}
                          {service.id === "urgent-legal-assistance" && <span className="mt-3 block text-sm font-semibold text-[#0d4a31]">{isRTL ? "تُحدَّد الأتعاب بحسب الحالة" : "Fees depend on the case"}</span>}
                        </div>
                        <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#b4924a] transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                      </Link>
                    </m.article>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>
      {region === "sa" && (
        <section id="payment-and-coverage" aria-labelledby="payment-coverage-heading" className="border-t border-border py-12">
          <div className="premium-content-shell">
            <h2 id="payment-coverage-heading" className="font-serif text-3xl mb-7">
              {isRTL ? "كيف أرتّب مستندات المطالبة قبل الاستشارة؟" : "Which records should I prepare for a claim?"}
            </h2>
            <div className="grid gap-8 md:grid-cols-2">
              <article className="border-s border-border ps-5">
                <h3 className="font-semibold text-xl">{isRTL ? "سلّمت البضاعة وخصم العميل جزءاً من الفاتورة. كيف أحدّد الرصيد؟" : "My customer paid only part of a supply invoice. How do I show the balance?"}</h3>
                <p className="mt-3 mb-4 leading-8">{isRTL
                  ? "اربط كل فاتورة بأمر الشراء وإيصال التسليم. دوّن ما قبضته وما اتفقتما على خصمه، وافصل أي خصم تعترض عليه. إذا قال العميل إنّه أعاد جزءاً من البضاعة، فطابق إشعار الإرجاع بالكميات المسلّمة."
                  : "Match each invoice to the purchase order and signed delivery note. List payments and agreed credits separately from disputed deductions. If the buyer says goods were returned, compare the return note with the quantities delivered."}</p>
                <Link className="font-semibold text-primary underline underline-offset-4" href={`${regionPrefix}/services/business-law/unpaid-business-invoices`}>
                  {isRTL ? "مراجعة فواتير التوريد غير المسددة" : "Review unpaid business invoices"}
                </Link>
              </article>
              <article className="border-s border-border ps-5">
                <h3 className="font-semibold text-xl">{isRTL ? "رفضت شركة التأمين المطالبة استناداً إلى استثناء. ماذا أراجع؟" : "My insurer cited an exclusion. What should I check?"}</h3>
                <p className="mt-3 mb-4 leading-8">{isRTL
                  ? "حدّد البند الذي يشير إليه خطاب الرفض في نسخة الوثيقة السارية يوم الحادث. راجع أي ملحق عدّل التغطية، ثم قارن وصف الحادث في الخطاب بما ورد في التقرير. سجّل موضع الاختلاف وأرفق ما يؤيده."
                  : "Find the clause quoted in the denial letter in the policy in force on the date of the incident. Check whether an endorsement changed that clause. Compare the insurer’s account with the incident report and mark any difference the records can clarify."}</p>
                <Link className="font-semibold text-primary underline underline-offset-4" href={`${regionPrefix}/services/insurance-law/coverage-and-policy-interpretation`}>
                  {isRTL ? "تفسير وثيقة التأمين وحدود التغطية" : "Check policy wording and coverage"}
                </Link>
              </article>
            </div>
          </div>
        </section>
      )}

      {region === "sa" && (
        <section id="civil-procedure" aria-labelledby="civil-procedure-heading" className="scroll-mt-28 bg-background py-10">
          <div className="premium-content-shell">
            <h2 id="civil-procedure-heading" className="font-serif text-3xl mb-4">
              {isRTL ? "إجراءات الدعوى المدنية في السعودية" : "Civil procedure in Saudi Arabia"}
            </h2>
            <p className="max-w-3xl leading-8">
              {isRTL
                ? "حدّد مرحلة النزاع قبل اختيار الاستشارة. عند إعداد مطالبة تعاقدية، رتّب العقد والمراسلات وإثبات الدفع بحسب التاريخ. إذا وصلك تبليغ، احتفظ بنسخته وتاريخ استلامه وموعد الجلسة. وإذا صدر حكم، جهّز نسخة الحكم وبيانات طلب التنفيذ إن وُجد."
                : "Choose the stage of your dispute. For a contract claim, put the agreement, correspondence and payment records in date order. If you received a court notice, keep a copy with the date of receipt and the hearing date. If you have a judgment, prepare a copy and any enforcement application details."}
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-3 font-semibold text-[#0d4a31] underline underline-offset-4">
              <li><Link href={`${regionPrefix}/services/contracts/contract-evidence-and-electronic-messages`}>{isRTL ? "إثبات المطالبة التعاقدية" : "Evidence for a contract claim"}</Link></li>
              <li><Link href={`${regionPrefix}/services/urgent-legal-assistance`}>{isRTL ? "مراجعة تبليغ أو موعد قريب" : "Review an urgent notice or hearing date"}</Link></li>
              <li><Link href={`${regionPrefix}/services/enforcement/enforcement-of-court-judgments`}>{isRTL ? "تنفيذ حكم قضائي" : "Enforce a court judgment"}</Link></li>
            </ul>
          </div>
        </section>
      )}
      {copy.framework && <section id="service-legal-checks" aria-labelledby="service-legal-checks-heading" className="border-y border-border bg-background py-12">
        <div className="premium-content-shell">
          <h2 id="service-legal-checks-heading" className="font-serif text-3xl mb-7">{copy.framework}</h2>
          <dl className="grid gap-7 lg:grid-cols-3">
            {copy.points.map(([title, body]) => <div key={title}>
              <dt className="mb-2 font-semibold">{title}</dt>
              <dd className="leading-7 text-muted-foreground">{body}</dd>
            </div>)}
          </dl>
          <p className="mt-7 max-w-3xl leading-7">{copy.preparation}</p>
          {region === "syr" && <p className="mt-4 max-w-3xl leading-7">{isRTL
            ? "إذا كنت تراجع صفقة تجارية، ندرس شروط الدفع والتسليم والضمانات وآلية حل النزاع قبل التوقيع. "
            : "Before you sign a commercial agreement, our team can review payment terms, delivery obligations, guarantees and dispute resolution. "}
            <Link className="font-semibold text-primary underline underline-offset-4" href={`${regionPrefix}/services/contracts/contract-drafting-and-review`}>{isRTL ? "مراجعة وصياغة العقود التجارية في سوريا" : "Commercial contract drafting and review in Syria"}</Link>
          </p>}
          <Link className="mt-4 inline-flex min-h-11 items-center text-primary underline underline-offset-4" href={`${COUNSELO_ABOUT_PATHS[language]}#about-country-${region}`}>{isRTL ? `تعرّف على فريقنا القانوني في ${country}` : `Meet our legal team in ${country}`}</Link>
        </div>
      </section>}
      {preparation.length > 0 && (
        <section id="consultation-preparation" aria-labelledby="consultation-preparation-title" className="scroll-mt-28 bg-background py-10">
          <div className="premium-content-shell">
            <h2 id="consultation-preparation-title" className="font-serif text-3xl mb-7">
              {region === "sa"
                ? (isRTL ? "كيف أستعد لاستشارة سعودية عن بُعد من داخل المملكة أو خارجها؟" : "Preparing for a Saudi legal consultation from home or abroad")
                : (isRTL ? "استشارات للسوريين المغتربين بشأن الوكالات والتركات والعقود" : "Powers of attorney, estates and contracts for Syrians abroad")}
            </h2>
            <dl className="grid gap-7 lg:grid-cols-3">
              {preparation.map(({ path, question, answer, label }) => (
                <div key={path}>
                  <dt className="mb-2 font-semibold">{question}</dt>
                  <dd className="leading-7 text-muted-foreground">
                    <p>{answer}</p>
                    <Link className="mt-2 inline-flex min-h-11 items-center text-primary underline underline-offset-4" href={`${regionPrefix}/services/${path}`}>{label}</Link>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}
      <LatestContentCarousels isArabic={isRTL} region={region} />
      <section id="services-final-cta" className="bg-[#073d2b] py-14 lg:py-20 text-white" aria-labelledby="services-final-title">
        <div className="premium-content-shell">
          <h2 id="services-final-title" className="font-serif text-3xl md:text-4xl mb-5"><span id="regional-cta-heading">{isRTL ? `تحدث مع فريقنا بشأن مسألتك في ${country}` : `Speak to our team about your matter in ${country}`}</span></h2>
          <p className="max-w-3xl text-white/80 leading-8 mb-6">{region === "sa" ? (isRTL ? "هل ترغب في توكيل كاونسلو في دعوى أو مفاوضات؟ أخبرنا بالنتيجة التي تريدها وأي موعد قريب لنحدّد معك العمل المطلوب وأتعابه." : "Would you like CounselO to act for you in a claim or negotiation? Tell us what you want to achieve and any deadline so we can agree the work and fees.") : common.contactText}</p>
          <Link href={region === "sa" ? `${contact}&work=representation#consultation-request` : contact} data-cta="contact" data-conversion-position="services-final" data-region={region} data-lang={isRTL ? "ar" : "en"} className="inline-flex min-h-12 items-center justify-center gap-3 bg-[#d4ae5f] px-6 py-3 font-semibold text-[#073d2b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">{region === "sa" ? (isRTL ? "اطلب تمثيلاً قانونياً" : "Request legal representation") : common.primary}<ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /></Link>
          {region !== "sa" && <p className="mt-5 max-w-3xl text-sm leading-7 text-white/75">{CONSULTATION_SCOPE[isRTL ? "ar" : "en"]}</p>}
        </div>
      </section>
    </div>
  );
}
