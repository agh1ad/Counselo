import { useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight, BadgeDollarSign, Banknote, BookOpen, BriefcaseBusiness, Building2,
  ChevronDown, CircleHelp, Clock3, FileCheck2, Gavel, Globe2, Handshake, House,
  IdCard, Landmark, Laptop, Scale, ScrollText, Shield, ShieldCheck, Ship,
  ShoppingBag, Stethoscope, Users, type LucideIcon,
} from "lucide-react";
import { CONSULTATION_SCOPE, getConsultationPrice, getServicesForRegion } from "@workspace/api-zod/browser";
import { consultationPriceLabel } from "@/components/legal/consultation-price";
import { useLanguage } from "@/contexts/LanguageContext";
import { useRegion } from "@/contexts/RegionContext";

const topics = {
  all: ["All practice areas", "جميع المجالات"],
  personal: ["Personal & family", "الأفراد والأسرة"],
  property: ["Work & property", "العمل والعقارات"],
  business: ["Business & contracts", "الأعمال والعقود"],
  disputes: ["Disputes & courts", "المنازعات والمحاكم"],
  finance: ["Finance & tax", "المال والضرائب"],
} as const;
type Topic = keyof typeof topics;

type Practice = { topic: Exclude<Topic, "all">; icon: LucideIcon; en: string; ar: string };
const practiceExamples: Record<string, Practice> = {
  "family-law": { topic: "personal", icon: Users, en: "Prepare a settlement or address a dispute over child support", ar: "صياغة اتفاق أسري أو معالجة نزاع على نفقة الأطفال" },
  "wills-estates": { topic: "personal", icon: ScrollText, en: "Review a will or identify assets and beneficiaries", ar: "مراجعة وصية وحصر أموال التركة وتحديد المستفيدين" },
  "medical-malpractice": { topic: "personal", icon: Stethoscope, en: "Review treatment records and evidence of harm", ar: "مراجعة ملف العلاج وأدلة الضرر الطبي" },
  "immigration-residency": { topic: "personal", icon: IdCard, en: "Entry permits, sponsorship and residency status", ar: "أذونات الدخول والكفالة ووضع الإقامة" },
  "consumer-ecommerce": { topic: "personal", icon: ShoppingBag, en: "Defective products, refunds and online purchases", ar: "المنتجات المعيبة واسترداد الثمن والمشتريات الإلكترونية" },
  "real-estate": { topic: "property", icon: House, en: "Ownership, leases, handover and eviction", ar: "الملكية والإيجار وتسليم العقار والإخلاء" },
  "employment-law": { topic: "property", icon: Handshake, en: "Unpaid wages, termination and final settlements", ar: "الأجور المتأخرة وإنهاء العمل وتسوية المستحقات" },
  "business-law": { topic: "business", icon: BriefcaseBusiness, en: "Unpaid invoices, supply agreements and agency disputes", ar: "الفواتير غير المسددة وعقود التوريد ونزاعات الوكالات" },
  "companies-law": { topic: "business", icon: Building2, en: "Shareholder agreements, ownership changes and governance", ar: "اتفاقيات الشركاء وتغيير الملكية وحوكمة الشركات" },
  "foreign-investment": { topic: "business", icon: Globe2, en: "Market entry, ownership structures and licences", ar: "دخول السوق وهيكل الملكية وتراخيص الاستثمار" },
  contracts: { topic: "business", icon: FileCheck2, en: "Review payment, delivery and termination terms before signing", ar: "مراجعة شروط الدفع والتسليم والإنهاء قبل التوقيع" },
  "intellectual-property": { topic: "business", icon: BookOpen, en: "Registration, licensing and infringement claims", ar: "تسجيل الحقوق والتراخيص ودعاوى التعدّي" },
  "maritime-aviation-transport": { topic: "business", icon: Ship, en: "Cargo loss, delayed deliveries and carrier liability", ar: "فقدان البضائع وتأخر التسليم ومسؤولية الناقل" },
  "administrative-law": { topic: "disputes", icon: Landmark, en: "Government decisions, grievances and appeals", ar: "القرارات الإدارية والتظلّمات والطعون" },
  arbitration: { topic: "disputes", icon: Scale, en: "Arbitration clauses, hearings and enforcement of awards", ar: "شروط التحكيم والجلسات وتنفيذ أحكام التحكيم" },
  enforcement: { topic: "disputes", icon: Gavel, en: "Recover debts and enforce judgments or promissory notes", ar: "تحصيل الديون وتنفيذ الأحكام والسندات لأمر" },
  "criminal-law": { topic: "disputes", icon: Shield, en: "Summonses, investigations and defence at trial", ar: "الاستدعاء والتحقيق والدفاع أمام المحكمة" },
  "civil-law": { topic: "disputes", icon: Scale, en: "Disputed payments, property rights and compensation", ar: "المبالغ المتنازع عليها وحقوق الملكية والتعويض" },
  "civil-procedure": { topic: "disputes", icon: FileCheck2, en: "Filing a claim, serving notice and appealing a judgment", ar: "رفع الدعوى والتبليغ والطعن بالأحكام" },
  "criminal-procedure": { topic: "disputes", icon: Gavel, en: "Detention, trial records and appeal procedures", ar: "التوقيف ومحاضر المحاكمة وإجراءات الطعن" },
  "cyber-law": { topic: "disputes", icon: Laptop, en: "Impersonation, online blackmail and digital evidence", ar: "انتحال الهوية والابتزاز الإلكتروني والأدلة الرقمية" },
  "banking-finance": { topic: "finance", icon: Banknote, en: "Disputed transactions, loan repayments and guarantees", ar: "العمليات المصرفية المتنازع عليها وأقساط التمويل والضمانات" },
  "tax-zakat": { topic: "finance", icon: BadgeDollarSign, en: "Check an assessment or challenge a penalty", ar: "مراجعة الربط الضريبي أو الاعتراض على غرامة" },
  "insurance-law": { topic: "finance", icon: ShieldCheck, en: "Compare a refusal or settlement offer with your policy", ar: "مقارنة خطاب الرفض أو عرض التسوية ببنود الوثيقة" },
  "insolvency-restructuring": { topic: "finance", icon: Landmark, en: "Creditor claims, restructuring and bankruptcy proceedings", ar: "مطالبات الدائنين وإعادة الهيكلة وإجراءات الإفلاس" },
};
const localExamples: Record<string, Practice> = {
  "corporate-commercial": { topic: "business", icon: Building2, en: "Draft company articles or negotiate a partner’s exit", ar: "صياغة عقد التأسيس أو التفاوض على خروج شريك" },
  "real-estate-construction": { topic: "property", icon: House, en: "Review an eviction notice or a delayed handover", ar: "مراجعة إنذار بالإخلاء أو تأخّر في تسليم عقار" },
  "technology-data-protection": { topic: "business", icon: Laptop, en: "Technology contracts, personal data and digital evidence", ar: "عقود التقنية والبيانات الشخصية والأدلة الرقمية" },
};

export function PracticeBrowser() {
  const { t, isRTL } = useLanguage();
  const { region, regionPrefix } = useRegion();
  const [topic, setTopic] = useState<Topic>("all");
  const lang = isRTL ? "ar" : "en";
  const definitions = getServicesForRegion(region);
  const urgent = t.services.items.find(service => service.id === "urgent-legal-assistance");
  const services = t.services.items.filter(service => service !== urgent).map(service => {
    const definition = definitions.find(item => item.slug === service.id);
    const example = localExamples[service.id] ?? practiceExamples[definition?.clusterSlug ?? service.id];
    const price = getConsultationPrice(region, service.id);
    return { service, example, price };
  });
  const label = (key: Topic) => topics[key][isRTL ? 1 : 0];
  const choices = (Object.keys(topics) as Topic[]).map(key => ({
    key, count: services.filter(item => key === "all" || item.example?.topic === key).length,
  })).filter(item => item.count);
  const visible = services.filter(item => topic === "all" || item.example?.topic === topic);
  const browse = isRTL ? "تصفّح بحسب الموضوع" : "Browse by topic";

  function choose(key: Topic) {
    setTopic(key);
    const anchor = document.getElementById("complete-service-directory");
    if (anchor && anchor.getBoundingClientRect().top < 76) anchor.scrollIntoView({ block: "start" });
  }

  return (
    <section id="complete-service-directory" aria-labelledby="all-practices-title">
      <div className="directory-shell directory-layout">
        <aside className="directory-rail" aria-label={browse}>
          <div className="directory-topics" role="group" aria-label={browse}>
            <p>{browse}</p>
            {choices.map(({ key, count }) => (
              <button type="button" key={key} onClick={() => choose(key)} aria-pressed={topic === key} aria-controls="directory-list">
                {label(key)}<span>{count}</span>
              </button>
            ))}
          </div>
          <label className="directory-pick">
            <span className="sr-only">{browse}</span>
            <select value={topic} onChange={event => choose(event.target.value as Topic)} aria-controls="directory-list">
              {choices.map(({ key, count }) => <option key={key} value={key}>{label(key)} ({count})</option>)}
            </select>
            <ChevronDown size={18} aria-hidden="true" />
          </label>
          {urgent && (
            <Link className="directory-urgent" href={`${regionPrefix}/services/${urgent.id}`}>
              <Clock3 size={21} aria-hidden="true" />
              <span><strong>{isRTL ? "مساعدة قانونية عاجلة" : "Urgent legal help"}</strong>
                <small>{isRTL ? "صياغة أو مراجعة قبل موعد قريب. تُحدّد الأتعاب بحسب الحالة." : "Drafting or review before a deadline. Fees depend on the case."}</small>
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          )}
        </aside>
        <div className="directory-results">
          <header>
            <h2 id="all-practices-title">{isRTL ? "المجالات القانونية" : "Practice areas"}</h2>
            <details className="directory-fee">
              <summary>{isRTL ? "أتعاب الاستشارة المكتوبة" : "Written consultation fees"}<CircleHelp size={17} aria-hidden="true" /></summary>
              <p>{region === "sa" && (isRTL ? "المناقشة الأولى لتحديد أسئلتك القانونية مجانية. " : "The initial discussion to identify your legal questions is free. ")}{CONSULTATION_SCOPE[lang]}</p>
            </details>
          </header>
          <span className="sr-only" role="status">{label(topic)} ({visible.length})</span>
          <ul id="directory-list" key={topic}>
            {visible.map(({ service, example, price }) => {
              const Icon = example?.icon ?? Scale;
              return (
                <li key={service.id}>
                  <Link href={`${regionPrefix}/services/${service.id}`}>
                    <Icon className="directory-icon" size={26} strokeWidth={1.5} aria-hidden="true" />
                    <div><h3>{service.title}</h3>{example && <p>{example[lang]}</p>}</div>
                    {price && <span className="directory-price"><span className="sr-only">{isRTL ? "أتعاب الاستشارة المكتوبة " : "Written consultation fee "}</span><bdi>{consultationPriceLabel(price, isRTL)}</bdi></span>}
                    <ArrowRight className="directory-arrow" size={19} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
