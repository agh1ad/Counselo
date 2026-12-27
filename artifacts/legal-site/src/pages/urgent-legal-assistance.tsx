import { breadcrumbSchema, jurisdictionCrumb, siteHomeCrumb, regionalContactPath } from "@workspace/api-zod/browser";
import { ServiceExperience, ServiceContact } from "@/components/legal/service-experience";
import { servicePageCopy } from "@/lib/experience-page-copy";
import { serviceSearchCopy } from "@/lib/search-intent-copy";
import { Helmet } from "react-helmet-async";
import { Link, useLocation } from "wouter";
import { ArrowUpRight, Clock3, Mail, MessageCircle } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useRegion } from "@/contexts/RegionContext";
import { ServiceCover, ServicePresentation } from "@/components/legal/service-presentation";
import { SEOHead } from "@/components/seo/SEOHead";
import { COUNSELO_ENTITY_IDS, buildHreflangLinks } from "@workspace/api-zod/browser";
import { urgentContactLinks, saudiUrgentCopy, urgentJurisdictions, urgentPath } from "@/lib/urgent-legal-assistance";
import "./urgent-legal-assistance.css";

export default function UrgentLegalAssistance() {
  const { isRTL, lang } = useLanguage();
  const { region, regionPrefix } = useRegion();
  const [location] = useLocation();
  const regional = /^\/(sa|syr|uae)\//.test(location);
  const regionalSearch = regional ? serviceSearchCopy("urgent-legal-assistance", region, lang) : undefined;
  const saudiSearch = region === "sa" ? regionalSearch : undefined;
  const c = saudiUrgentCopy[lang];
  const jurisdiction = urgentJurisdictions[region][lang];
  const path = urgentPath(isRTL, regional ? region : undefined);
  const url = `https://counselo-legal.com${path}`;
  const title = saudiSearch?.heading ?? (regional ? `${c.title} ${isRTL ? "في" : "in"} ${jurisdiction[0]}` : c.title);
  const trail = [
    siteHomeCrumb(lang),
    ...(regional ? [jurisdictionCrumb(region, lang)] : []),
    { name: regionalSearch?.label ?? c.title, path },
  ];
  const description = saudiSearch?.description ?? (isRTL
    ? `اطلب ${c.title}${regional ? ` في ${jurisdiction[0]}` : " لأي اختصاص"}: إعداد مذكرة قانونية أو لائحة دعوى وتدقيق عقد أو اتفاقية. أرسل المستندات والموعد عبر واتساب أو البريد.`
    : `Request urgent legal assistance${regional ? ` in ${jurisdiction[0]}` : " for any jurisdiction"}: legal memoranda, statements of claim and existing contract review. Send documents via WhatsApp or email.`);
  const contacts = urgentContactLinks(isRTL, regional ? jurisdiction[0] : undefined);
  const alternates = buildHreflangLinks(path).filter(value => !value.startsWith("x-default|")).map(value => {
    const [hrefLang, href] = value.split("|");
    return { hrefLang, href };
  });
  const schema = [
    {
      "@context": "https://schema.org", "@type": "WebPage", "@id": `${url}#webpage`,
      name: title, description, url, inLanguage: lang,
      isPartOf: { "@id": regional ? `https://counselo-legal.com${regionPrefix}/services#webpage` : COUNSELO_ENTITY_IDS.website },
      breadcrumb: { "@id": `${url}#breadcrumb` }, mainEntity: { "@id": `${url}#service` },
    },
    { "@context": "https://schema.org", "@type": "Service", "@id": `${url}#service`, name: title, description: `${c.intro} ${c.timing} ${c.availability}`, url, serviceType: c.title, provider: { "@id": COUNSELO_ENTITY_IDS.organization }, availableChannel: [{ "@type": "ServiceChannel", serviceUrl: contacts.whatsapp, availableLanguage: ["Arabic", "English"] }] },
    breadcrumbSchema(trail),
  ];
  const actions = <div className="urgent-actions">
    <a href={contacts.whatsapp} target="_blank" rel="noopener noreferrer" data-cta="whatsapp" data-conversion-position="urgent-service" className="urgent-button"><MessageCircle aria-hidden="true" />{c.whatsapp}</a>
    <a href={contacts.email} data-cta="email" data-conversion-position="urgent-service" className="urgent-button urgent-button-secondary"><Mail aria-hidden="true" />{c.email}</a>
  </div>;

  const pageCopy = {
    ...servicePageCopy(region, "urgent-legal-assistance", lang, [], undefined),
    coverageTitle: c.scopeTitle,
    coverageIntro: isRTL ? "حدد المستند المطلوب وموعده. نؤكد قبول العمل ونطاقه وأتعابه وموعد تسليمه قبل السداد." : "Specify the document and deadline. We confirm acceptance, scope, fees and delivery time before payment.",
    coverage: c.services.map(([title, text]) => ({ title, text })),
    contact: isRTL ? "أرسل طلبك العاجل" : "Send your urgent request",
    contactTitle: isRTL ? "ضع طلبك العاجل بين يدي فريقنا." : "Bring your urgent request to our team.",
    contactText: isRTL ? "اذكر المطلوب والموعد مع الساعة والمنطقة الزمنية. نراجع المستندات ونؤكد إمكانية التنفيذ والتسليم." : "Tell us the work required and your deadline, including the time and time zone. We review the documents and confirm availability and delivery.",
  };
  if (!regional) {
    pageCopy.introduction = isRTL ? `يعدّ فريق كاونسلو المذكرات القانونية ولوائح الدعاوى ومراجعات العقود العاجلة أونلاين، مستنداً إلى خبرة الفريق في الصياغة القانونية وفحص المستندات والتحضير للإجراءات. حدد الدولة والجهة المعنية ليقيّم الفريق طلبك وفق اختصاصه.` : `CounselO’s experienced legal team prepares urgent legal memoranda, statements of claim and contract reviews online, drawing on the team’s experience in legal drafting, document analysis and procedural preparation. Tell us the country and authority involved so we can assess your request in its jurisdiction.`;
  }
  pageCopy.invitation = isRTL ? "تواصل مع فريقنا لتقييم المستند المطلوب وموعده بسرعة. تشمل الخدمة العاجلة بهدف التسليم خلال ثلاث ساعات المستند أو مراجعة العقد القائم المتفق عليها. وإذا احتجت إلى الإيداع لدى المحكمة أو حضور الجلسات أو متابعة المواعيد، يتولى محامو فريقنا المرخصون محلياً ذلك بعد الاتفاق معك على النطاق والأتعاب والوقت اللازم." : "Contact our team for a prompt assessment of the document and deadline. The three-hour urgent package covers the agreed document or review of an existing contract. If you need court filing, hearing attendance or deadline management, our locally licensed team lawyers handle that work after we agree its scope, fees and timing with you.";
  const contactHref = regional ? `${regionalContactPath(region, isRTL ? "ar" : "en")}&service=urgent-legal-assistance#consultation-request` : contacts.email;

  return <ServicePresentation urgent>
    <Helmet>{regional && <meta name="geo.region" content={{ sa: "SA", syr: "SY", uae: "AE" }[region]} />}</Helmet>
    <SEOHead title={regionalSearch?.title ?? (isRTL ? "صياغة مذكرات قانونية ومراجعة عقود عاجلة" : "Urgent legal drafting and contract review")} description={description} canonical={path} noRegionPrefix
      contentLanguage={lang} regionalLanguageAlternates={alternates}
      sharedLanguageAlternates={{ en: urgentPath(false), ar: urgentPath(true), xDefault: urgentPath(false) }}
      ogImageAlt={isRTL ? "كاونسلو — المساعدة القانونية العاجلة" : "CounselO Legal — Urgent Legal Assistance"}
      keywords={isRTL ? "مساعدة قانونية عاجلة، إعداد مذكرة قانونية، إعداد لائحة دعوى، تدقيق عقد، تدقيق اتفاقية" : "urgent legal assistance, urgent contract review, agreement review, legal memorandum, statement of claim"}
      schema={schema} />
    <ServiceCover service="urgent-legal-assistance" trail={trail} title={title} summary={saudiSearch?.summary ?? pageCopy.hero} />
    <section className="urgent-request practice-shell" id="consultation-options" aria-labelledby="urgent-request-title">
      <div>
        <h2 id="urgent-request-title">{isRTL ? "لنبدأ بما تحتاجه الآن" : "Tell us what you need now"}</h2>
        <p>{isRTL ? "المسألة، المستندات، والموعد المطلوب. نؤكد معك الخطوة التالية." : "Your matter, your documents, your deadline. We will confirm the next step with you."}</p>
        {actions}
        <p>{isRTL ? "إرسال الرسالة لا يعني قبول الطلب ولا يبدأ به هدف التسليم. نؤكد القبول والأتعاب والموعد قبل الدفع." : "Sending a message does not mean acceptance or start the delivery target. We confirm acceptance, fees and timing before payment."}</p>
      </div>
      <div>
        <h2><Clock3 aria-hidden="true" />{isRTL ? "هدف التسليم خلال ٣ ساعات" : "Target delivery within 3 hours"}</h2>
        <p>{isRTL ? "بعد قبول الطلب واكتمال المستندات وتأكيد السداد." : "After acceptance, complete documents and confirmed payment."}</p>
        <p>{c.availability}</p>
        {saudiSearch && <p>{isRTL
          ? "المناقشة الأولى مجانية لتحديد المطلوب والأسئلة القانونية. نؤكد أتعاب المشورة أو الصياغة قبل البدء، ويتولى محامو كاونسلو المرخّصون في السعودية الإيداع والتمثيل وفق نطاق العمل المتفق عليه."
          : "The initial discussion is free so we can identify your legal questions and the document you need. We agree fees before advising or drafting. CounselO’s Saudi-licensed lawyers handle filing and representation within the agreed scope."}</p>}
      </div>
      {!regional && <nav className="urgent-jurisdictions" aria-label={isRTL ? "اختر دولة المسألة" : "Choose the country for your matter"}>
        {(["sa", "syr", "uae"] as const).map(r => <Link key={r} href={urgentPath(isRTL, r)}><span>{urgentJurisdictions[r][lang][0]}</span><ArrowUpRight aria-hidden="true" /></Link>)}
      </nav>}
    </section>
    <ServiceExperience copy={pageCopy} isArabic={isRTL} region={region} service="urgent-legal-assistance" contactHref={contactHref} />
    <ServiceContact copy={pageCopy} isArabic={isRTL} region={region} contactHref={contactHref} whatsappHref={contacts.whatsapp} />
  </ServicePresentation>;
}
