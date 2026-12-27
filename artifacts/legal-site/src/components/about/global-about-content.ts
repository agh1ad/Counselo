import { COUNSELO_FIRM_TEAM } from "@workspace/api-zod/browser";
import { aboutContent, saudiFirstDiscussion } from "./about-content";

export {
  SAUDI_PARTNER_LICENCE,
  SAUDI_LAWYER_DIRECTORY,
  syrianPartners,
  aboutRegions,
  regionalCredentialLookup,
} from "./about-content";

export const GLOBAL_ABOUT_JURISDICTIONS = ["sa", "syr", "uae"] as const;

export const globalAboutContent = {
  en: {
    ...aboutContent.en,
    heading: "One legal team.\nThree countries.",
    lead: "Our lawyers in Saudi Arabia, Syria and the UAE work together on your matter, from your first online consultation to representation in court.",
    process: [
      { title: "Tell us about your matter", text: "Send the country, key facts and deadlines by WhatsApp or email. We’ll tell you which documents we need." },
      { title: "Agree on the work", text: "We identify the lawyer responsible and confirm what you’ll receive, when to expect it and what it will cost." },
      { title: "Stay in touch", text: "Your team keeps you informed as it prepares documents, negotiates or represents you. You can arrange phone or video calls." },
    ],
    workTitle: "Our legal work in practice",
    workText: "Read the legal questions, evidence and reasoning behind our case studies, contract reviews and legal opinions.",
    faqs: [...aboutContent.en.faqs, saudiFirstDiscussion.en],
    platformTitle: "How CounselO Legal works",
    introduction: "CounselO Legal (كاونسلو) is the online legal platform founded by lawyer and legal counsel Omar Al-Baghdadi. Its lawyers and law offices in Saudi Arabia, Syria and the UAE work as one team. You can consult in Arabic or English and follow your matter online. When your matter requires court representation, we identify the locally licensed lawyer responsible for that work.",
    description: "Meet CounselO Legal: an experienced team in Saudi Arabia, Syria and the UAE, providing online consultation, contracts, negotiation and representation across 25 fields of law.",
    globalFocus: "Our team works across 25 fields of law, from family, employment and property matters to companies, commercial disputes and investment. We support clients in Saudi Arabia, Syria and the UAE, including those managing matters from abroad. Where a matter crosses borders, we coordinate its evidence, legal analysis and next steps, with locally licensed team members responsible for proceedings in the relevant country.",
    founderExperience: "His 30+ years of legal practice began in 1996 and include commercial disputes, contract drafting, arbitration and cross-border matters. His responsibilities at CounselO include professional direction, reviewing legal analysis and supporting the team’s development through training and supervision.",
    countriesTitle: "Our legal teams by country",
    countriesIntro: COUNSELO_FIRM_TEAM.en,
    countryContactLink: "Choose the country for your matter",
    countryServicesLink: "Explore services by country",
  },
  ar: {
    ...aboutContent.ar,
    heading: "فريق قانوني واحد.\nثلاث دول.",
    lead: "يعمل محامونا في السعودية وسوريا والإمارات معاً على مسألتك، من الاستشارة الأولى عن بُعد إلى التمثيل أمام المحاكم.",
    process: [
      { title: "أخبرنا عن مسألتك", text: "أرسل إلينا الدولة والوقائع الأساسية والمواعيد المهمة عبر واتساب أو البريد الإلكتروني، وسنحدّد لك المستندات المطلوبة." },
      { title: "نتفق على العمل", text: "نحدّد لك المحامي المسؤول وما ستتسلّمه وموعد التسليم والأتعاب قبل بدء العمل." },
      { title: "نتابع معك", text: "نطلعك على المستجدات خلال إعداد المستندات أو التفاوض أو التمثيل. ويمكنك ترتيب مكالمة هاتفية أو مرئية مع الفريق." },
    ],
    workTitle: "نماذج من عملنا القانوني",
    workText: "اطّلع على المسائل والأدلة والتحليل القانوني في دراسات القضايا ومراجعات العقود والآراء القانونية التي نشرناها.",
    faqs: [...aboutContent.ar.faqs, saudiFirstDiscussion.ar],
    platformTitle: "كيف تعمل كاونسلو؟",
    introduction: "كاونسلو (CounselO Legal) منصة قانونية أسّسها المحامي والمستشار القانوني عمر البغدادي. يعمل محاموها ومكاتب المحاماة المنضوية فيها في السعودية وسوريا والإمارات ضمن فريق واحد. يمكنك طلب الاستشارة بالعربية أو الإنجليزية ومتابعة مسألتك عن بُعد. وإذا احتجت إلى تمثيل أمام القضاء، نبيّن لك من هو المحامي المرخّص في الدولة المعنية الذي سيتولى تمثيلك.",
    description: "تعرّف على كاونسلو: فريق متمرس في السعودية وسوريا والإمارات يقدم الاستشارة أونلاين والعقود والتفاوض والتمثيل في 25 مجالاً قانونياً.",
    globalFocus: "يمتد عمل فريقنا إلى 25 مجالاً قانونياً، من شؤون الأسرة والعمل والعقارات إلى الشركات والمنازعات التجارية والاستثمار. نخدم العملاء في السعودية وسوريا والإمارات، بمن فيهم من يتابعون مسائلهم من الخارج. وإذا ارتبطت المسألة بأكثر من دولة، ننسق دراسة الأدلة والتحليل القانوني والخطوات التالية، ويتولى أعضاء الفريق المرخصون محلياً الإجراءات في الدولة المعنية.",
    founderExperience: "تتجاوز خبرته في الممارسة القانونية 30 عاماً، منذ بدايته المهنية عام 1996، وتشمل المنازعات التجارية وصياغة العقود والتحكيم والمسائل العابرة للحدود. وتشمل مسؤولياته في كاونسلو التوجيه المهني ومراجعة التحليل القانوني ودعم التطوير المهني للفريق بالتدريب والإشراف.",
    countriesTitle: "فرقنا القانونية حسب الدولة",
    countriesIntro: COUNSELO_FIRM_TEAM.ar,
    countryContactLink: "اختر الدولة المرتبطة بمسألتك",
    countryServicesLink: "استكشف خدماتنا بحسب الدولة",
  },
} as const;
