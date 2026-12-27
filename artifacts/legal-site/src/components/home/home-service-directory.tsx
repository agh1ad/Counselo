import { useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Link } from "wouter";
import { ArrowRight, BriefcaseBusiness, Building2, Check, ChevronDown, FilePenLine, Gavel, Handshake, House, IdCard, Landmark, UsersRound, type LucideIcon } from "lucide-react";
import { getServicesForRegion, type Region } from "@workspace/api-zod/browser";
import { regions } from "./home-regions";
import "./home-service-directory.css";

type Example = { slug: string; icon: LucideIcon; en: string; ar: string };
const examples: Record<Region, Example[]> = {
  sa: [
    { slug: "employment-law", icon: Handshake, en: "Unpaid wages, dismissal and end-of-service benefits", ar: "الأجور المتأخرة والفصل ومكافأة نهاية الخدمة" },
    { slug: "business-law", icon: BriefcaseBusiness, en: "Unpaid invoices and disputes with suppliers", ar: "الفواتير غير المسددة والنزاعات مع المورّدين" },
    { slug: "contracts", icon: FilePenLine, en: "Review a contract or resolve a breach", ar: "مراجعة عقد قبل توقيعه أو معالجة الإخلال بشروطه" },
    { slug: "enforcement", icon: Gavel, en: "Enforce a judgment or collect on a promissory note", ar: "تنفيذ حكم قضائي أو تحصيل قيمة سند لأمر" },
    { slug: "family-law", icon: UsersRound, en: "Divorce, child custody and maintenance", ar: "الطلاق وحضانة الأطفال والنفقة" },
  ],
  syr: [
    { slug: "real-estate", icon: House, en: "Check ownership, register a sale or dispute a lease", ar: "التحقق من الملكية وتسجيل البيع ومنازعات الإيجار" },
    { slug: "family-law", icon: UsersRound, en: "Marriage registration, divorce and custody", ar: "تثبيت الزواج والطلاق والحضانة" },
    { slug: "civil-procedure", icon: Landmark, en: "File a claim, respond to a notice or appeal a ruling", ar: "رفع دعوى أو الرد على تبليغ أو الطعن في حكم" },
    { slug: "enforcement", icon: Gavel, en: "Recover a debt or enforce a court judgment", ar: "تحصيل دين أو تنفيذ حكم قضائي" },
    { slug: "employment-law", icon: Handshake, en: "Employment contracts, unpaid wages and dismissal", ar: "عقود العمل والأجور المتأخرة والتسريح من العمل" },
  ],
  uae: [
    { slug: "corporate-commercial", icon: Building2, en: "Set up a company or resolve a shareholder dispute", ar: "تأسيس شركة أو حلّ نزاع بين الشركاء" },
    { slug: "real-estate-construction", icon: House, en: "Rental disputes, eviction and construction claims", ar: "نزاعات الإيجار والإخلاء ومطالبات المقاولات" },
    { slug: "employment-labour", icon: Handshake, en: "Unpaid salaries, resignation and work permits", ar: "الرواتب المتأخرة والاستقالة وتصاريح العمل" },
    { slug: "immigration-residency", icon: IdCard, en: "Entry permits, residency and visa cancellation", ar: "أذونات الدخول والإقامة وإلغاء التأشيرات" },
    { slug: "commercial-contracts", icon: FilePenLine, en: "Supply agreements, late deliveries and payment claims", ar: "عقود التوريد وتأخر التسليم والمطالبات المالية" },
  ],
};

const countries = regions.map(({ id, flag }) => {
  const services = getServicesForRegion(id).filter(service => service.kind !== "priority-intake");
  const featured = examples[id].map(example => ({
    ...example, service: services.find(service => service.slug === example.slug)!,
  }));
  const other = services.filter(service => !featured.some(item => item.slug === service.slug));
  return { id, flag, featured, other, count: services.length };
});

export function HomeServiceDirectory({ isArabic }: { isArabic: boolean }) {
  const [selected, setSelected] = useState<Region>("sa");
  const visibleCount = useIsMobile() ? 3 : 5;
  const names = isArabic ? { sa: "السعودية", syr: "سوريا", uae: "الإمارات" }
    : { sa: "Saudi Arabia", syr: "Syria", uae: "UAE" };
  const prefix = (id: Region) => `/${id}${isArabic ? "/ar" : ""}/services`;
  return (
    <section className="country-services" aria-labelledby="all-practices-title" dir={isArabic ? "rtl" : "ltr"}>
      <div className="service-scene">
        {countries.map(({ id }) => (
          <img key={id} src={`/images/optimized/home-services-${id}.webp`} alt="" loading="lazy"
            className="service-scene__city" data-active={selected === id} width="960" height="1200" />
        ))}
        <fieldset>
          <legend>{isArabic ? "اختر الدولة" : "Choose a country"}</legend>
          <div className="service-choices">
            {countries.map(({ id, flag }) => (
              <label key={id}>
                <input type="radio" name="service-country" value={id} checked={selected === id}
                  aria-controls={`services-${id}`} onChange={event => {
                    setSelected(id);
                    const slide = event.currentTarget.closest(".services-chapter");
                    if (slide && slide.getBoundingClientRect().top < 0) slide.scrollIntoView();
                  }} />
                <img src={flag} alt="" width="30" height="20" />
                <span>{names[id]}</span>
                <Check aria-hidden="true" size={20} />
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="service-menu">
        <p className="service-menu__label" role="status">
          {isArabic ? `الخدمات القانونية في ${names[selected]}` : `Legal services in ${selected === "uae" ? "the UAE" : names[selected]}`}
        </p>
        <h2 id="all-practices-title">{isArabic ? "كيف يمكننا مساعدتك؟" : "How can we help?"}</h2>
        {countries.map(({ id, featured, other, count }) => (
          <div key={id} hidden={selected !== id} id={`services-${id}`} className="service-menu__panel">
            <ul>
              {featured.slice(0, visibleCount).map(({ slug, icon: Icon, ar, en, service }) => (
                <li key={slug}>
                  <Link href={`${prefix(id)}/${slug}`}>
                    <Icon aria-hidden="true" size={27} strokeWidth={1.5} />
                    <span>
                      <strong>{isArabic ? service.titleAr : slug === "corporate-commercial" ? "Company Formation & Ownership" : service.titleEn}</strong>
                      <span>{isArabic ? ar : en}</span>
                    </span>
                    <ArrowRight aria-hidden="true" size={19} />
                  </Link>
                </li>
              ))}
            </ul>
            <details key={selected} onToggle={event => {
              const details = event.currentTarget;
              if (!details.open) {
                details.closest(".services-chapter")?.scrollIntoView();
              } else if (details.getBoundingClientRect().top > window.innerHeight * .6) {
                details.querySelector("summary")?.scrollIntoView({ block: "center" });
              }
            }}>
              <summary>
                {isArabic ? `جميع المجالات (${count})` : `All ${count} practice areas`}
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <ul>
                {[...featured.slice(visibleCount).map(item => item.service), ...other].map(service => (
                  <li key={service.slug}>
                    <Link href={`${prefix(id)}/${service.slug}`}>
                      {isArabic ? service.titleAr : service.titleEn}
                      <ArrowRight aria-hidden="true" size={17} />
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
            <Link href={prefix(id)} className="service-menu__directory">
              {isArabic ? "دليل الخدمات" : "Service directory"}<ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
