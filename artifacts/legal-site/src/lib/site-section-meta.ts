import { COUNSELO_BRAND, type Region } from "@workspace/api-zod/browser";

const directoryCopy = {
  sa: {
    en: { title: "Legal Services and Representation in Saudi Arabia", description: "Find a Saudi lawyer for a contract, dispute or court case. Start with a free discussion, see written consultation fees and arrange drafting or representation." },
    ar: { title: "الخدمات والاستشارات القانونية والتمثيل في السعودية", description: "تحدث مجاناً مع فريق كاونسلو لتحديد أسئلتك عن عقد أو نزاع أو دعوى. اختر الخدمة واطّلع على أتعاب الاستشارة المكتوبة أو اطلب توكيل محامينا في السعودية." },
  },
  syr: {
    en: { title: "Legal Services and Online Consultation in Syria", description: "Consult a Syrian lawyer about property, inheritance, family matters or commercial disputes. CounselO’s team reviews documents and represents clients in Syria, including those abroad." },
    ar: { title: "خدمات واستشارات قانونية أونلاين في سوريا", description: "استشر محامياً في سوريا بشأن عقار أو ميراث أو مسألة أسرية أو نزاع تجاري. يراجع محامو كاونسلو مستنداتك ويتولّون التمثيل والمتابعة سواء كنت داخل سوريا أو خارجها." },
  },
  uae: {
    en: { title: "UAE Legal Services, Consultation and Representation", description: "Consult UAE lawyers about employment, property, contracts and company disputes. Explore services by practice and discuss the relevant emirate, mainland or free zone." },
    ar: { title: "الخدمات والاستشارات القانونية في الإمارات", description: "تعرّف على خدمات محامي كاونسلو في الإمارات للعقود والعمل والعقارات والشركات والتمثيل القانوني. اختر مجالك وناقش الإمارة المعنية واختصاص المناطق الحرة." },
  },
} as const;

/** Only service directories own broad jurisdictional search intent. */
export function siteSectionMeta(path: string) {
  const match = path.match(/^\/(sa|syr|uae)(\/ar)?\/services$/);
  if (!match) return undefined;
  const region = match[1] as Region;
  const language = match[2] ? "ar" : "en";
  const { title, description } = directoryCopy[region][language];
  return { title: `${title} | ${COUNSELO_BRAND[language]}`, description, label: language === "ar" ? "الخدمات" : "Services", section: "services", region, language };
}
