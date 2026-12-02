import { Link, useParams } from "wouter";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { SEOHead } from "@/components/seo/SEOHead";
import { useLanguage } from "@/contexts/LanguageContext";
import { useRegion } from "@/contexts/RegionContext";
import {
  getUaeService,
  UAE_CATEGORIES,
  UAE_SERVICES,
  type UaeLegalService,
} from "@/data/uae-legal-services";
import { COUNSELO_ENTITY_IDS, regionalContactPath } from "@workspace/api-zod/browser";


const copy = {
  en: {
    eyebrow: "UAE LAW · ONLINE LEGAL GUIDANCE",
    hero: "UAE legal guidance, without the office visit.",
    heroBody:
      "Clear, confidential legal support for people and businesses across the Emirates—grounded in the applicable federal, emirate-level and free-zone framework.",
    start: "Start a consultation",
    explore: "Explore legal services",
    trust: "Arabic & English · Confidential · Lawyer-led · UAE-focused",
    choose: "Tell us where to begin",
    chooseBody: "Select the area closest to your matter. We will confirm scope, jurisdiction and the appropriate next step before work begins.",
    select: "Select a legal area",
    servicesEyebrow: "COMPLETE UAE COVERAGE",
    servicesTitle: "Legal services built around the UAE system.",
    servicesBody: "From formation and contracts to family, courts and regulated sectors, each service starts with the governing jurisdiction and competent authority.",
    all: "All services",
    view: "View service",
    processEyebrow: "A CLEAR DIGITAL PROCESS",
    processTitle: "From question to legal direction.",
    jurisdictionEyebrow: "JURISDICTION MATTERS",
    jurisdictionTitle: "One country. Several legal environments.",
    jurisdictionBody: "We identify whether a matter belongs under federal or local rules, a mainland authority, a free zone, DIFC or ADGM before recommending a route.",
    steps: [
      ["01", "Describe the matter", "Share the facts, documents and deadline through a secure online channel."],
      ["02", "We identify the framework", "We assess emirate, authority, applicable law and forum."],
      ["03", "Scope and fee confirmed", "You receive a clear scope, deliverable and fee before legal work starts."],
      ["04", "Receive practical guidance", "Get a structured analysis, recommended steps and follow-up options."],
    ],
  },
  ar: {
    eyebrow: "قانون الإمارات · إرشاد قانوني عن بُعد",
    hero: "إرشاد قانوني إماراتي، دون زيارة المكتب.",
    heroBody:
      "دعم قانوني واضح وسري للأفراد والأعمال في جميع الإمارات، وفق الإطار الاتحادي والمحلي وأنظمة المناطق الحرة المنطبقة.",
    start: "ابدأ استشارتك",
    explore: "استكشف الخدمات القانونية",
    trust: "العربية والإنجليزية · سري · بإشراف قانوني · مختص بالإمارات",
    choose: "أخبرنا من أين نبدأ",
    chooseBody: "اختر المجال الأقرب لمسألتك. نؤكد النطاق والاختصاص والخطوة المناسبة قبل بدء العمل.",
    select: "اختر المجال القانوني",
    servicesEyebrow: "تغطية قانونية شاملة في الإمارات",
    servicesTitle: "خدمات مبنية حول النظام القانوني الإماراتي.",
    servicesBody: "من التأسيس والعقود إلى الأسرة والمحاكم والقطاعات المنظمة، تبدأ كل خدمة بتحديد الاختصاص والجهة المختصة.",
    all: "جميع الخدمات",
    view: "عرض الخدمة",
    processEyebrow: "مسار رقمي واضح",
    processTitle: "من السؤال إلى التوجيه القانوني.",
    jurisdictionEyebrow: "الاختصاص مهم",
    jurisdictionTitle: "دولة واحدة وبيئات قانونية متعددة.",
    jurisdictionBody: "نحدد ما إذا كانت المسألة تخضع لقواعد اتحادية أو محلية، أو لجهة في البرّ الرئيسي أو منطقة حرة أو مركز دبي المالي أو أبوظبي العالمي قبل التوصية بالمسار.",
    steps: [
      ["٠١", "صف المسألة", "شارك الوقائع والوثائق والموعد عبر قناة إلكترونية آمنة."],
      ["٠٢", "نحدد الإطار", "نقيّم الإمارة والجهة والقانون الواجب التطبيق والمنتدى المختص."],
      ["٠٣", "تأكيد النطاق والأتعاب", "تتلقى نطاقاً واضحاً ومخرجاً متوقعاً وأتعاباً قبل بدء العمل."],
      ["٠٤", "استلم توجيهاً عملياً", "تحصل على تحليل منظم وخطوات موصى بها وخيارات المتابعة."],
    ],
  },
} as const;

function useUaeCopy() {
  const { lang, isRTL } = useLanguage();
  return { lang, isRTL, c: copy[lang] };
}

function Arrow({ rtl }: { rtl: boolean }) {
  return rtl ? <ArrowLeft aria-hidden="true" /> : <ArrowRight aria-hidden="true" />;
}

function LegalServiceSchema({ service, lang }: { service: UaeLegalService; lang: "en" | "ar" }) {
  const { regionPrefix } = useRegion();
  return (
    <SEOHead
      title={service.title[lang]}
      description={service.overview[lang]}
      canonical={`/services/${service.slug}`}
      keywords={`${service.title[lang]}, UAE law, UAE lawyer, online legal consultation UAE, CounselO Legal`}
      schema={[
        {
          "@context": "https://schema.org",
          "@type": "Service",
          "@id": `https://counselo-legal.com/#uae-service-${service.slug}`,
          name: service.title[lang],
          description: service.overview[lang],
          url: `https://counselo-legal.com${regionPrefix}/services/${service.slug}`,
          areaServed: { "@type": "Country", name: "United Arab Emirates" },
          provider: { "@id": COUNSELO_ENTITY_IDS.organization },
          availableChannel: {
            "@type": "ServiceChannel",
            serviceUrl: `https://counselo-legal.com${regionPrefix}/services/${service.slug}`,
            availableLanguage: ["Arabic", "English"],
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: lang === "ar" ? "الرئيسية" : "Home", item: `https://counselo-legal.com${lang === "ar" ? "/ar" : "/"}` },
            { "@type": "ListItem", position: 2, name: lang === "ar" ? "الخدمات" : "Services", item: `https://counselo-legal.com${regionPrefix}/services` },
            { "@type": "ListItem", position: 3, name: service.title[lang] },
          ],
        },
      ]}
    />
  );
}

export function UaeServices() {
  const { lang, isRTL, c } = useUaeCopy();
  const { regionPrefix } = useRegion();
  return (
    <div className="uae-site uae-inner">
      <SEOHead title={lang === "ar" ? "جميع الخدمات القانونية في الإمارات" : "All UAE Legal Services"} description={c.servicesBody} canonical="/services" keywords="UAE legal services, UAE lawyer online, Dubai law firm, Abu Dhabi legal advice" schema={[{ "@context": "https://schema.org", "@type": "CollectionPage", name: c.servicesTitle, url: `https://counselo-legal.com${regionPrefix}/services` }, { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: lang === "ar" ? "الرئيسية" : "Home", item: `https://counselo-legal.com${lang === "ar" ? "/ar" : "/"}` }, { "@type": "ListItem", position: 2, name: lang === "ar" ? "الخدمات" : "Services" }] }]} />
      <header className="uae-inner-hero"><div className="uae-shell"><p className="uae-eyebrow">{c.servicesEyebrow}</p><h1>{lang === "ar" ? "جميع الخدمات القانونية في الإمارات" : "All UAE legal services"}</h1><p>{c.servicesBody}</p></div></header>
      <div className="uae-shell uae-all-services">
        {(Object.keys(UAE_CATEGORIES) as Array<keyof typeof UAE_CATEGORIES>).map((category) => (
          <section key={category}><h2>{UAE_CATEGORIES[category][lang]}</h2><div className="uae-service-list">{UAE_SERVICES.filter((service) => service.category === category).map((service, index) => <Link key={service.slug} href={`${regionPrefix}/services/${service.slug}`} className="uae-service-row"><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{service.title[lang]}</h3><p>{service.short[lang]}</p></div><Arrow rtl={isRTL} /></Link>)}</div></section>
        ))}
      </div>
    </div>
  );
}

export function UaeServiceDetail() {
  const { id = "" } = useParams();
  const { lang, isRTL } = useUaeCopy();
  const { regionPrefix } = useRegion();
  const service = getUaeService(id);
  if (!service) return <div className="uae-site uae-not-found"><h1>{lang === "ar" ? "الخدمة غير موجودة" : "Service not found"}</h1><Link href={`${regionPrefix}/services`}>{lang === "ar" ? "جميع الخدمات" : "All services"}</Link></div>;
  const related = UAE_SERVICES.filter((item) => item.category === service.category && item.slug !== service.slug).slice(0, 3);
  return (
    <article className="uae-site uae-detail">
      <LegalServiceSchema service={service} lang={lang} />
      <header className="uae-detail-hero"><div className="uae-shell"><Link href={`${regionPrefix}/services`} className="uae-back"><Arrow rtl={!isRTL} />{lang === "ar" ? "جميع الخدمات" : "All services"}</Link><p className="uae-eyebrow">{UAE_CATEGORIES[service.category][lang]} · UAE</p><h1>{service.title[lang]}</h1><p>{service.short[lang]}</p></div></header>
      <div className="uae-shell uae-detail-grid">
        <main><section><h2>{lang === "ar" ? "كيف نساعد" : "How we help"}</h2><p>{service.overview[lang]}</p></section><section><h2>{lang === "ar" ? "ما تغطيه الخدمة" : "What this service covers"}</h2><ul className="uae-check-list">{service.covers[lang].map((item) => <li key={item}><Check />{item}</li>)}</ul></section><section><h2>{lang === "ar" ? "مفاهيم قانونية رئيسية" : "Key UAE legal concepts"}</h2><ul className="uae-concepts">{service.concepts[lang].map((item) => <li key={item}>{item}</li>)}</ul></section><section><h2>{lang === "ar" ? "خدمات مرتبطة" : "Related legal services"}</h2><div className="uae-related-links">{related.map((item) => <Link key={item.slug} href={`${regionPrefix}/services/${item.slug}`}>{item.title[lang]}<Arrow rtl={isRTL} /></Link>)}<Link href={lang === "ar" ? "/blog/ar" : "/blog"}>{lang === "ar" ? "مركز كاونسلو للمعرفة القانونية" : "CounselO Legal knowledge centre"}<Arrow rtl={isRTL} /></Link></div></section></main>
        <aside><p className="uae-eyebrow">{lang === "ar" ? "مصدر رسمي" : "OFFICIAL SOURCE"}</p><a href={service.authority.href} target="_blank" rel="noreferrer">{service.authority[lang]}<ExternalLink /></a><hr/><h2>{lang === "ar" ? "ناقش مسألتك بسرية" : "Discuss your matter confidentially"}</h2><p>{lang === "ar" ? "نؤكد الاختصاص والنطاق والخطوة التالية قبل بدء العمل." : "We confirm jurisdiction, scope and the next step before work begins."}</p><Link href={`${regionalContactPath("uae", lang)}&service=${service.slug}`} className="uae-btn uae-btn-primary">{lang === "ar" ? "ابدأ الاستشارة" : "Start a consultation"}<Arrow rtl={isRTL} /></Link></aside>
      </div>
      <section className="uae-trust-band" aria-labelledby="trust-signals-heading"><div className="uae-shell"><div><p className="uae-eyebrow">{lang === "ar" ? "الثقة والشفافية" : "TRUST & TRANSPARENCY"}</p><h2 id="trust-signals-heading">{lang === "ar" ? "نطاق واضح قبل بدء العمل." : "A clear scope before work begins."}</h2></div><ul><li><ShieldCheck />{lang === "ar" ? "تواصل سري" : "Confidential communication"}</li><li><Check />{lang === "ar" ? "تأكيد الاختصاص" : "Jurisdiction confirmed"}</li><li><Check />{lang === "ar" ? "نطاق وأتعاب مسبقة" : "Scope and fee agreed in advance"}</li></ul></div></section>
    </article>
  );
}

const staticCopy = {
  about: {
    en: ["About CounselO Legal UAE", "Legal direction begins with the correct jurisdiction.", "CounselO’s team provides legal advice, drafting and representation in the UAE. We identify the emirate, authority and governing framework, then manage the agreed legal work with you.", "We support individuals, founders, investors and established businesses across corporate, personal, contentious and regulated-sector matters. Our UAE-licensed team lawyers handle court representation and attendance and guide you through any required notarisation, keeping your matter with one team."],
    ar: ["عن كاونسلو في الإمارات", "يبدأ التوجيه القانوني بتحديد الاختصاص الصحيح.", "يقدم فريق كاونسلو الاستشارة والصياغة والتمثيل القانوني في الإمارات. نحدد الإمارة والجهة والإطار القانوني المختص، ثم نتولى معك العمل القانوني المتفق عليه.", "ندعم الأفراد والمؤسسين والمستثمرين والشركات في المسائل المؤسسية والشخصية والنزاعات والقطاعات المنظمة. ويتولى محامو فريقنا المرخصون في الإمارات التمثيل والحضور، ويرشدونك إلى أي توثيق مطلوب، لتبقى مسألتك مع فريق واحد."],
  },
  vision: {
    en: ["Our UAE vision", "Make jurisdiction-specific legal guidance easier to access.", "Legal information should be clear enough to act on and precise enough to respect the forum that will apply it. Our UAE platform combines bilingual access, structured intake and service pages grounded in real UAE legal concepts.", "The aim is not to replace fact-specific advice. It is to help every client reach the right question, documents, authority and next step faster."],
    ar: ["رؤيتنا في الإمارات", "تسهيل الوصول إلى توجيه قانوني محدد بالاختصاص.", "يجب أن تكون المعلومة القانونية واضحة بما يكفي للعمل ودقيقة بما يكفي لاحترام الجهة التي ستطبقها. تجمع منصتنا الإماراتية بين الوصول باللغتين والاستقبال المنظم وصفحات خدمات مبنية على مفاهيم قانونية إماراتية حقيقية.", "الهدف ليس استبدال المشورة المرتبطة بالوقائع، بل مساعدة كل عميل على الوصول أسرع إلى السؤال والوثائق والجهة والخطوة التالية الصحيحة."],
  },
} as const;

export function UaeLegalNotice({ kind }: { kind: "terms-of-service" | "privacy-policy" }) {
  const { lang } = useUaeCopy();
  const privacy = kind === "privacy-policy";
  const title = lang === "ar" ? (privacy ? "سياسة الخصوصية" : "شروط الخدمة") : (privacy ? "Privacy policy" : "Terms of service");
  const intro = lang === "ar" ? (privacy ? "توضح هذه السياسة كيفية التعامل مع بيانات التواصل والوثائق المرسلة عبر منصتنا القانونية." : "تنظم هذه الشروط استخدام منصة كاونسلو وطلب الخدمات القانونية لمسائل الإمارات، وتوضح حدود المعلومات العامة ونطاق بدء العلاقة المهنية.") : (privacy ? "This policy explains how contact details and documents submitted through our legal platform are handled." : "These terms govern use of CounselO Legal and requests for legal services concerning UAE matters.");
  const sections = privacy
    ? (lang === "ar" ? [["البيانات التي نجمعها", "قد تشمل بيانات الاتصال ووصف المسألة والوثائق التي تختار إرسالها وبيانات تقنية محدودة لازمة للأمان والتشغيل."], ["الغرض والاحتفاظ", "نستخدم البيانات لتقييم الطلب والتواصل وتقديم الخدمة والوفاء بالالتزامات القانونية. نحتفظ بها فقط بالقدر اللازم للغرض والالتزامات المنطبقة."], ["المشاركة والأمان", "لا نبيع بياناتك. قد تُشارك فقط مع مزودي خدمة ضروريين أو مهنيين مرخصين ضمن نطاقك أو عندما يقتضي القانون."]] : [["Data we collect", "This may include contact details, your description of the matter, documents you choose to send and limited technical data needed for security and operation."], ["Purpose and retention", "We use data to assess requests, communicate, deliver services and meet legal obligations. It is retained only as needed for those purposes and applicable duties."], ["Sharing and security", "We do not sell personal data. It is shared only with necessary service providers, appropriately licensed professionals within your scope, or where law requires."]])
    : (lang === "ar" ? [["لا تنشأ علاقة بمجرد التصفح", "المعلومات العامة لا تُعد رأياً قانونياً، ولا تنشأ علاقة مهنية حتى قبول نطاق مكتوب وتأكيده."], ["تحديد الاختصاص", "تعتمد المشورة على الوقائع والإمارة والجهة والقانون والمنتدى. تقع على العميل مسؤولية تقديم معلومات دقيقة وكاملة."], ["المهنيون المحليون", "يتولى محامو فريقنا المرخصون في الإمارات التمثيل والحضور ضمن العمل المتفق عليه، مع تأكيد النطاق والأتعاب والتفويض قبل مباشرة العمل."]] : [["No engagement from browsing", "General information is not legal advice, and no professional engagement exists until a written scope is accepted and confirmed."], ["Jurisdiction and facts", "Advice depends on facts, emirate, authority, governing law and forum. Clients are responsible for providing accurate and complete information."], ["Locally licensed professionals", "Our UAE-licensed team lawyers handle local representation and attendance within the agreed work. We confirm the scope, fees and authorisation before acting."]]);
  const { regionPrefix } = useRegion();
  return <article className="uae-site uae-static"><SEOHead title={title} description={intro} canonical={`/${kind}`} schema={[{ "@context": "https://schema.org", "@type": "WebPage", name: title, description: intro, url: `https://counselo-legal.com${regionPrefix}/${kind}` }, { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: lang === "ar" ? "الرئيسية" : "Home", item: `https://counselo-legal.com${lang === "ar" ? "/ar" : "/"}` }, { "@type": "ListItem", position: 2, name: title }] }]} /><header className="uae-inner-hero"><div className="uae-shell"><p className="uae-eyebrow">{lang === "ar" ? "كاونسلو — الإمارات" : "CounselO Legal UAE"}</p><h1>{title}</h1><p>{intro}</p></div></header><div className="uae-shell uae-policy">{sections.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}</div></article>;
}
