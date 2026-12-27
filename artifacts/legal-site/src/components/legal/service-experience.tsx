import { Fragment } from "react";
import { Link } from "wouter";
import { ArrowRight, Phone, Mail, UsersRound, MonitorSmartphone, Languages, ShieldCheck, ClipboardCheck, MessagesSquare, MessageCircle } from "lucide-react";
import { CONSULTATION_SCOPE, type Region } from "@workspace/api-zod/browser";
import { saudiMatterSearch } from "@/lib/saudi-matter-search";
import { saudiServiceExample } from "@/lib/saudi-service-examples";
import { saudiServiceBrief } from "@/lib/saudi-service-briefs";
import type { LegalSource } from "@/lib/regional-legal-sources";
import { legalProblemPath } from "@/lib/legal-problem-pages";
import { saudiFamilyServiceCopy, FAMILY_PROBLEM_GROUPS } from "./saudi-family-service-content";
import "./service-experience.css";

export type ExperienceCopy = {
  heading: string;
  introduction: string;
  experience: string;
  invitation: string;
  contact: string;
  coverageTitle: string;
  coverageIntro?: string;
  coverage: readonly { title: string; text?: string }[];
  contactTitle: string;
  contactText: string;
};
type Problem = { slug: string; titleEn: string; titleAr: string };
const reasonIcons = [UsersRound, MonitorSmartphone, Languages, ShieldCheck, ClipboardCheck, MessagesSquare];

export function CounselOFeatures({ isArabic, fixedConsultation = false }: { isArabic: boolean; fixedConsultation?: boolean }) {
  const c = saudiFamilyServiceCopy[isArabic ? "ar" : "en"];
  const reasons = c.reasons.map((reason, index) => {
    if (!fixedConsultation) return reason;
    if (index === 4) return isArabic
      ? { title: "سعر ثابت للاستشارة", text: "سعر معلن للاستشارة المكتوبة أونلاين، ويتولى فريق كاونسلو نفسه التمثيل القانوني بأتعاب مستقلة نتفق عليها عند طلبه." }
      : { title: "Fixed consultation prices", text: "A published fee for written online advice. The same CounselO team handles representation at separate fees agreed when requested." };
    if (index === 5) return isArabic
      ? { title: "المناقشة والأسئلة مشمولة", text: "ناقش الاستشارة المكتوبة مع فريقنا واطرح أسئلتك ضمن موضوعها، ضمن السعر المعلن." }
      : { title: "Discussion and questions included", text: "Discuss your written advice with our team and ask questions on the same topic, included in the published fee." };
    return reason;
  });
  return <section id="service-legal-checks" className="legal-experience-reasons" aria-labelledby="service-legal-checks-heading">
    <h2 id="service-legal-checks-heading">{c.reasonsTitle}</h2>
    <p className="legal-experience-reasons__intro">{c.reasonsIntro}</p>
    <div className="legal-experience-reasons__grid">{reasons.map((reason, index) => {
      const Icon = reasonIcons[index];
      return <article key={reason.title}><Icon size={27} strokeWidth={1.7} aria-hidden="true" /><h3>{reason.title}</h3><p>{reason.text}</p></article>;
    })}</div>
  </section>;
}

export function ServiceExperience({ copy: c, isArabic, region, service, contactHref, officialReference, problems = [] }: {
  copy: ExperienceCopy; isArabic: boolean; region: Region; service: string; contactHref: string; officialReference?: LegalSource; problems?: Problem[];
}) {
  const lang = isArabic ? "ar" : "en";
  const brief = problems.length ? saudiServiceBrief(region, service, lang) : undefined;
  const example = brief && saudiServiceExample(region, service, lang);
  const examples = example ? [example, ...(example.followUp ? [example.followUp] : [])] : [];
  const choiceLabels = new Map(brief?.choices.map(choice => [choice.path, choice.label]));
  const otherChoices = brief?.choices.filter(choice => !problems.some(problem => choice.path === service + "/" + problem.slug)) ?? [];
  const family = region === "sa" && service === "family-law";
  const ContactLink = contactHref.startsWith("/") ? Link : "a";
  const familyCopy = saudiFamilyServiceCopy[isArabic ? "ar" : "en"];
  const groups = family ? FAMILY_PROBLEM_GROUPS.map(slugs => slugs.flatMap(slug => problems.filter(problem => problem.slug === slug))) : [];
  const assigned = new Set(groups.flat().map(problem => problem.slug));
  if (family) groups[3].push(...problems.filter(problem => !assigned.has(problem.slug)));
  const problemLink = (problem: Problem) => <Link href={legalProblemPath(region, isArabic ? "ar" : "en", service, problem.slug)}>
    <span>{choiceLabels.get(service + "/" + problem.slug) ?? saudiMatterSearch(region, service, problem.slug, lang)?.label ?? (isArabic ? problem.titleAr : problem.titleEn)}</span><ArrowRight size={17} aria-hidden="true" />
  </Link>;
  return <div className="legal-experience-content">
    <section id="service-overview" className="legal-experience-introduction" aria-labelledby="service-overview-heading">
      <h2 id="service-overview-heading">{c.heading}</h2>
      <p className="legal-experience-introduction__lead">{c.introduction}</p>
      <p>{c.experience}</p>
      {examples.map(item => problems.some(problem => problem.slug === item.slug) && (
        <Fragment key={item.slug}>
          <h3 className="mt-6 text-xl font-semibold">{item.question}</h3>
          <p>{item.detail}{" "}<Link className="underline underline-offset-4" href={legalProblemPath(region, lang, service, item.slug)}>{item.link}</Link></p>
        </Fragment>
      ))}
      <p>{c.invitation}</p>
      <ContactLink href={contactHref} className="legal-experience-contact" data-cta={contactHref.startsWith("mailto:") ? "email" : "contact"} data-conversion-position="service-introduction" data-region={region} data-lang={isArabic ? "ar" : "en"}>
        {c.contact}<ArrowRight size={18} aria-hidden="true" />
      </ContactLink>
    </section>
    <section id="service-coverage" aria-labelledby="service-covers-heading" className="legal-experience-coverage">
      <h2 id="service-covers-heading">{c.coverageTitle}</h2>
      {c.coverageIntro && <p>{c.coverageIntro}</p>}
      <ul className="legal-experience-coverage__grid speakable-covers">{c.coverage.map(item => <li key={item.title}>
        <h3>{item.title}</h3>{item.text && <p>{item.text}</p>}
      </li>)}</ul>
      {officialReference && <p className="mt-4">{isArabic ? "للاطلاع على المرجع الرسمي، راجع " : "For the official guidance, see "}<a className="underline underline-offset-4" href={officialReference.href}>{officialReference[lang]}</a>.</p>}
    </section>
    <CounselOFeatures isArabic={isArabic} fixedConsultation={service !== "urgent-legal-assistance"} />
    {problems.length > 0 && <section id="service-issues" className="legal-experience-problems" aria-labelledby="common-problems-heading">
      <h2 id="common-problems-heading">{family ? familyCopy.problemsTitle : isArabic ? "اختر المسألة التي تحتاج إلى المساعدة فيها" : "Find support for your specific issue"}</h2>
      <p>{family ? familyCopy.problemsIntro : isArabic ? "استكشف نطاق المراجعة القانونية لكل مسألة، واعرض ملفك على فريقنا للحصول على مشورة مخصصة." : "Explore the legal review available for each issue, then bring your matter to our team for advice tailored to your position."}</p>
      {family ? <div className="legal-experience-problems__grid">{groups.map((group, index) => <div className="legal-experience-problems__group" key={familyCopy.problemGroups[index]}>
        <h3>{familyCopy.problemGroups[index]}</h3><ul>{group.map(problem => <li key={problem.slug}>{problemLink(problem)}</li>)}</ul>
      </div>)}</div> : <ul className="legal-experience-problems__links">{problems.map(problem => <li key={problem.slug}>{problemLink(problem)}</li>)}</ul>}
      {otherChoices.length > 0 && <ul className="legal-experience-problems__links">{otherChoices.map(choice => <li key={choice.path}><Link href={`/sa${isArabic ? "/ar" : ""}/services/${choice.path}`}><span>{choice.label}</span><ArrowRight size={17} aria-hidden="true" /></Link></li>)}</ul>}
    </section>}
  </div>;
}

export function ServiceContact({ copy: c, isArabic, region, contactHref, whatsappHref }: {
  copy: ExperienceCopy; isArabic: boolean; region: Region; contactHref: string; whatsappHref: string;
}) {
  const shared = saudiFamilyServiceCopy[isArabic ? "ar" : "en"];
  const ContactLink = contactHref.startsWith("/") ? Link : "a";
  return <section id="service-contact" className="legal-experience-closing" aria-labelledby="service-contact-heading">
    <div className="legal-experience-closing__copy"><h2 id="service-contact-heading">{c.contactTitle}</h2><p>{c.contactText}</p></div>
    <div className="legal-experience-closing__actions">
      <ContactLink href={contactHref} data-cta={contactHref.startsWith("mailto:") ? "email" : "contact"} data-conversion-position="service-contact" data-region={region} data-lang={isArabic ? "ar" : "en"} className="legal-experience-closing__primary">
        <span>{c.contact}</span><ArrowRight size={18} aria-hidden="true" />
      </ContactLink>
      <a href={whatsappHref} target="_blank" rel="noopener noreferrer" data-cta="whatsapp" data-conversion-position="service-contact" data-region={region} data-lang={isArabic ? "ar" : "en"} className="legal-experience-closing__secondary">
        <MessageCircle size={19} aria-hidden="true" /><span>{shared.contactWhatsApp}</span>
      </a>
    </div>
    <p className="legal-experience-closing__note">{contactHref.includes("consultation=") ? CONSULTATION_SCOPE[isArabic ? "ar" : "en"] : shared.contactNote}</p>
    <div className="legal-experience-direct">
      <a href="tel:+966594850247"><Phone size={17} aria-hidden="true" /><bdi dir="ltr">+966 59 485 0247</bdi></a>
      <a href="mailto:info@counselo-legal.com"><Mail size={17} aria-hidden="true" /><bdi>info@counselo-legal.com</bdi></a>
    </div>
  </section>;
}
