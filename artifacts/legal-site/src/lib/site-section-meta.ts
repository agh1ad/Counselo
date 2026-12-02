import { COUNSELO_BRAND } from "@workspace/api-zod/browser";

type Region = "sa" | "syr" | "uae";
type Language = "en" | "ar";
type Section = "home" | "services" | "contact" | "about";

const COUNTRIES: Record<Region, Record<Language, string>> = {
  sa: { en: "Saudi Arabia", ar: "السعودية" },
  syr: { en: "Syria", ar: "سوريا" },
  uae: { en: "the UAE", ar: "الإمارات" },
};

/** Core section identities follow the public navigation; service leaves keep their own metadata. */
export function siteSectionMeta(path: string) {
  const match = path.match(/^\/(sa|syr|uae)(\/ar)?(?:\/(services|contact|about))?$/);
  if (!match) return undefined;
  const region = match[1] as Region;
  const language: Language = match[2] ? "ar" : "en";
  const section = (match[3] ?? "home") as Section;
  const country = COUNTRIES[region][language];
  const ar = language === "ar";
  const sectionLabels: Record<Section, string> = ar
    ? { home: "الرئيسية", services: "الخدمات", contact: "تواصل معنا", about: "من نحن" }
    : { home: "Home", services: "Services", contact: "Contact Us", about: "About Us" };
  if (region === "sa" && (section === "home" || section === "services")) {
    const copy = section === "home"
      ? {
          ar: { title: `استشارات قانونية وتمثيل أمام المحاكم في السعودية | ${COUNSELO_BRAND.ar}`, description: "تحدّث مجاناً مع فريق كاونسلو لتحديد أسئلتك القانونية. يقدم فريقنا الاستشارات ويصوغ العقود ويفاوض ويمثّلك أمام المحاكم السعودية بمحاميه المرخّصين." },
          en: { title: `Legal Advice and Representation in Saudi Arabia | ${COUNSELO_BRAND.en}`, description: "Discuss your Saudi legal matter in Arabic or English. Our team advises, drafts contracts and negotiates settlements. Our Saudi-licensed lawyers represent you in court." },
        }
      : {
          ar: { title: `الخدمات القانونية في السعودية للأفراد والشركات | ${COUNSELO_BRAND.ar}`, description: "اختر خدمة لقضية تجارية أو عمالية أو أسرية أو لدعوى خطأ طبي. يقدم فريقنا الاستشارة والصياغة والتفاوض والتمثيل أمام القضاء السعودي، ويبيّن أتعاب كل عمل قبل البدء." },
          en: { title: `Saudi Legal Services for Individuals and Businesses | ${COUNSELO_BRAND.en}`, description: "Find the right Saudi legal service for a contract, employment dispute, family case or medical claim. Explore consultation fees and representation by our licensed lawyers." },
        };
    return { ...copy[language], label: sectionLabels[section], section, region, language };
  }
  const titles: Record<Section, string> = ar ? {
    home: `استشارات قانونية وتمثيل قانوني في ${country} | كاونسلو`,
    services: `الخدمات القانونية في ${country} | كاونسلو`,
    contact: `تواصل مع فريق كاونسلو القانوني في ${country} | كاونسلو`,
    about: `فريق المحامين ومكاتب المحاماة في ${country} | كاونسلو`,
  } : {
    home: `Legal consultation and representation in ${country} | ${COUNSELO_BRAND.en}`,
    services: `Legal Services in ${country} | CounselO Legal`,
    contact: `Contact our legal team in ${country} | CounselO Legal`,
    about: `Our lawyers and law offices in ${country} | CounselO Legal`,
  };
  if (region === "sa" && section === "contact") {
    const title = ar ? "تواصل مع كاونسلو في السعودية عبر واتساب أو البريد" : "Contact CounselO Legal in Saudi Arabia | WhatsApp and Email";
    const description = ar
      ? "راسل فريقنا عبر واتساب أو البريد لشرح حالتك وتحديد أسئلتك مجاناً. اطلب استشارة أو صياغة عقد أو تمثيلاً من محامينا المرخّصين في السعودية."
      : "Message our Saudi team by WhatsApp or email for a free first discussion to identify your questions. Ask about legal advice, drafting or representation by our licensed lawyers.";
    return { title, description, label: sectionLabels[section], section, region, language };
  }
  const descriptions: Record<Section, string> = ar ? {
    home: `استشر فريق كاونسلو أونلاين في ${country} وراجع مستنداتك وتابع ملفك من منزلك. فريق واحد من الاستشارة والعقود إلى التمثيل القانوني ومتابعة الإجراءات.`,
    services: `خدمات كاونسلو في ${country}: استشارات ومراجعة عقود أونلاين، وتفاوض وتمثيل قانوني ضمن الفريق نفسه. تواصل وتابع ملفك عن بُعد بالعربية أو الإنجليزية.`,
    contact: `تواصل أونلاين مع فريق كاونسلو في ${country} للاستشارة والعقود والتمثيل القانوني. شارك مسألتك ومستنداتك عن بُعد؛ نتفق على العمل والأتعاب قبل البدء.`,
    about: `تعرّف على فريق كاونسلو المكوّن من محامين ومكاتب مرخّصة في ${country}. استشارات ومراجعة مستندات ومتابعة أونلاين وتمثيل قانوني مع الفريق نفسه.`,
  } : {
    home: `Consult online in ${country}, share documents and follow your matter from home. The same CounselO team handles your advice, legal work and representation.`,
    services: `CounselO’s services in ${country}: online advice and contract review, negotiation and legal representation. Stay with one team and follow your matter remotely.`,
    contact: `Contact CounselO online in ${country} for advice, contracts and representation. Share your documents remotely and stay with our team through the agreed work.`,
    about: `Meet CounselO’s team of licensed lawyers and law offices in ${country}. Online advice, document review and representation with one team.`,
  };
  return { title: titles[section], description: descriptions[section], label: sectionLabels[section], section, region, language };
}
