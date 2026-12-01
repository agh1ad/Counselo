import { getSaudiConsultationPrice } from "@workspace/api-zod/browser";

// Saudi service owners use the same editorial subjects in the matrix and on the page.
export const SAUDI_SERVICE_SEARCH_UPDATED_AT = "2026-12-02";
const medicalConsultationFee = getSaudiConsultationPrice("medical-malpractice")!.priceSAR;

type SaudiServiceSearch = {
  label: string;
  heading: string;
  description: string;
  intro?: string;
  searches: [string, string, ...string[]];
};

const practices: Record<string, Record<"en" | "ar", SaudiServiceSearch>> = {
  "business-law": {
    ar: {
      label: "محامي تجاري",
      heading: "محامي تجاري في السعودية",
      description: "في نزاع على فاتورة أو عقد توريد، نراجع أدلة التسليم ونصوغ المطالبة ونتفاوض على السداد. ويتولى محامونا المرخّصون في السعودية تمثيلك أمام المحكمة التجارية.",
      searches: ["محامي تجاري", "محامي نزاعات تجارية", "مطالبة مالية ضد شركة", "دعوى إخلال بعقد توريد"],
    },
    en: {
      label: "Commercial disputes lawyer",
      heading: "Commercial disputes lawyer in Saudi Arabia",
      description: "For disputed invoices and supply contracts, our lawyers prepare demands and negotiate payment. Our Saudi-licensed team members represent you in commercial court.",
      searches: ["commercial lawyer in Saudi Arabia", "commercial dispute lawyer", "Saudi supply contract dispute", "unpaid business invoice claim"],
    },
  },
  "enforcement": {
    ar: {
      label: "محامي تحصيل ديون وتنفيذ",
      heading: "محامي تحصيل ديون وتنفيذ أحكام في السعودية",
      description: "نراجع الحكم أو السند لأمر وسجل الدفعات، ثم نعدّ طلب التنفيذ أو الاعتراض. ويمثلك محامونا المرخّصون في السعودية أمام محكمة التنفيذ سواء كنت دائناً أم مديناً.",
      searches: ["محامي تحصيل ديون", "محامي تنفيذ أحكام", "تنفيذ سند لأمر", "اعتراض على طلب تنفيذ"],
    },
    en: {
      label: "Debt collection lawyer",
      heading: "Debt collection and judgment enforcement in Saudi Arabia",
      description: "Our debt collection lawyers review the judgment or promissory note, negotiate payment and represent creditors or debtors in Saudi enforcement proceedings.",
      searches: ["debt collection lawyer", "debt collection in Saudi Arabia", "debt recovery lawyer", "enforce a promissory note in Saudi Arabia"],
    },
  },
  "employment-law": {
    ar: {
      label: "محامي قضايا عمالية",
      heading: "محامي قضايا عمالية في السعودية",
      description: "نراجع الأجر المتأخر ومكافأة نهاية الخدمة وقرار الفصل، ونتفاوض على التسوية. ويمثل محامونا العامل أو صاحب العمل في الدعوى أمام المحكمة العمالية.",
      searches: ["محامي قضايا عمالية", "محامي عمالي", "استشارة في نزاع عمالي", "محامي مكتب العمل"],
    },
    en: {
      label: "Employment and labour lawyer",
      heading: "Employment lawyer for Saudi labour disputes",
      description: "For unpaid wages, dismissal or end-of-service benefits, we negotiate settlements, prepare claims and represent employees or employers before the Saudi labour court.",
      searches: ["employment lawyer Saudi Arabia", "Saudi labour lawyer", "employment dispute lawyer", "employment law advice Saudi Arabia"],
    },
  },
  "medical-malpractice": {
    ar: {
      label: "محامي أخطاء طبية",
      heading: "محامي أخطاء طبية في السعودية",
      intro: "نراجع ملفك الطبي وتقارير العلاج وأي شكوى سبق أن قدّمتها. وإذا طالبت بالتعويض عن الضرر، نعدّ صحيفة الدعوى ونمثّلك أمام المحكمة.",
      description: `نعدّ شكاوى الأخطاء الطبية ويمثلك محامونا في دعوى التعويض. المناقشة الأولى لتحديد أسئلتك مجانية، وسعر الاستشارة القانونية المكتوبة ${medicalConsultationFee} ريال.`,
      searches: ["محامي أخطاء طبية", "شكوى خطأ طبي", "تعويض عن خطأ طبي", "استشارة في إهمال طبي"],
    },
    en: {
      label: "Medical malpractice lawyer",
      heading: "Medical malpractice lawyer in Saudi Arabia",
      intro: "We review your treatment records, medical reports and any complaint you have already filed. If you seek compensation for an injury, we prepare your claim and represent you in court.",
      description: `Our lawyers file medical negligence claims and represent patients seeking compensation. Initial discussion is free. A written consultation costs SAR ${medicalConsultationFee}.`,
      searches: ["medical malpractice lawyer", "medical negligence lawyer Saudi Arabia", "medical injury lawyer", "medical negligence compensation claim"],
    },
  },
  "insurance-law": {
    ar: {
      label: "محامي منازعات التأمين",
      heading: "محامي منازعات التأمين ورفض التعويض في السعودية",
      description: "نراجع قرار رفض التعويض أو تخفيضه على ضوء وثيقة التأمين وتقارير الضرر. نعدّ الاعتراض ونتفاوض مع شركة التأمين ونمثلك في منازعة التغطية.",
      searches: ["محامي منازعات التأمين", "محامي قضايا التأمين", "استشارة في التغطية التأمينية", "محامي مطالبات تأمينية"],
    },
    en: {
      label: "Insurance coverage lawyer",
      heading: "Insurance coverage lawyer in Saudi Arabia",
      description: "When an insurer denies or underpays a claim, our lawyers examine the policy and loss reports, challenge the decision, negotiate payment and represent you in the dispute.",
      searches: ["insurance coverage lawyer", "Saudi insurance dispute lawyer", "insurance claims legal advice", "insurance settlement dispute"],
    },
  },
  "contracts": {
    ar: {
      label: "صياغة العقود ومراجعتها",
      heading: "محامي عقود في السعودية",
      description: "نصوغ العقود ونتفاوض على شروط الدفع والمسؤولية والإنهاء. وإذا أخلّ أحد الأطراف بالتزامه، نعدّ الإشعار والمطالبة ويمثلك محامونا في النزاع.",
      searches: ["محامي عقود", "محامي صياغة عقود", "استشارات قانونية للعقود", "محامي منازعات تعاقدية"],
    },
    en: {
      label: "Contract drafting and review",
      heading: "Contract lawyer in Saudi Arabia",
      description: "We draft and negotiate contracts, including payment, liability and exit terms. If performance breaks down, our lawyers prepare notices and represent you in the dispute.",
      searches: ["contract lawyer Saudi Arabia", "Saudi contract lawyer", "Saudi contract drafting lawyer", "legal advice on Saudi agreements"],
    },
  },
  "companies-law": {
    ar: {
      label: "محامي شركات ونزاعات شركاء",
      heading: "محامي شركات ونزاعات شركاء في السعودية",
      description: "عند تأسيس شركتك نصوغ عقد التأسيس واتفاق الشركاء. وإذا اختلف الشركاء على حصة أو قرار، نتفاوض على التسوية ونتولى تمثيلك في الدعوى.",
      searches: ["محامي شركات", "محامي نزاعات شركاء", "صياغة اتفاقية شركاء", "تعديل عقد تأسيس شركة"],
    },
    en: {
      label: "Company and shareholder lawyer",
      heading: "Saudi corporate lawyer for companies and shareholders",
      description: "Our corporate lawyers draft company articles and shareholder agreements, negotiate ownership changes and represent clients in disputes over shares or board decisions.",
      searches: ["Saudi corporate lawyer", "shareholder dispute lawyer Saudi Arabia", "shareholders agreement review", "Saudi company formation lawyer"],
    },
  },
  "foreign-investment": {
    ar: {
      label: "محامي استثمار أجنبي",
      heading: "محامي استثمار أجنبي في السعودية",
      description: "نراجع نشاط المستثمر الأجنبي وهيكل الملكية، ونعدّ وثائق دخوله السوق السعودية وطلبات التسجيل والتراخيص. ونتولى تمثيله أمام الجهات المختصة في حدود التفويض.",
      searches: ["محامي استثمار أجنبي", "تسجيل مستثمر أجنبي في السعودية", "استشارة قانونية للمستثمر الأجنبي", "استشارة دخول السوق السعودي"],
    },
    en: {
      label: "Foreign investment and market entry",
      heading: "Foreign investment lawyer for Saudi market entry",
      description: "We advise foreign investors on Saudi market entry, prepare registration and licensing applications and represent them before the relevant authorities under mandate.",
      searches: ["foreign investment lawyer Saudi Arabia", "Saudi market entry legal advice", "foreign investor registration Saudi Arabia", "legal advice for foreign investors in Saudi Arabia"],
    },
  },
  "family-law": {
    ar: {
      label: "محامي أحوال شخصية",
      heading: "محامي أحوال شخصية في السعودية",
      description: "نتولى قضايا الطلاق والخلع والنفقة والحضانة. نتفاوض على اتفاق أسري ونصوغه، ويمثلك محامونا أمام محكمة الأحوال الشخصية ويتابعون تنفيذ الحكم بحسب الاتفاق.",
      searches: ["محامي أحوال شخصية", "محامي قضايا أسرية", "استشارة أسرية قانونية", "محامي محكمة الأحوال الشخصية"],
    },
    en: {
      label: "Family and divorce lawyer",
      heading: "Family lawyer for divorce and custody in Saudi Arabia",
      description: "Our Saudi family lawyers negotiate divorce, custody and maintenance arrangements, draft settlements, represent you in family court and pursue enforcement when agreed.",
      searches: ["family lawyer Saudi Arabia", "Saudi family law attorney", "Saudi personal status lawyer", "family settlement legal advice"],
    },
  },
  "real-estate": {
    ar: {
      label: "محامي عقاري",
      heading: "محامي عقاري لنزاعات البيع والإيجار في السعودية",
      description: "نراجع الصك وعقد البيع أو الإيجار، ونتفاوض على التسليم أو السداد. وعند النزاع نعدّ المطالبة وندافع عن حقوقك أمام الجهة المختصة.",
      searches: ["محامي عقاري", "محامي نزاعات عقارية", "نزاع عقد إيجار", "مطالبة بتسليم عقار"],
    },
    en: {
      label: "Real estate disputes lawyer",
      heading: "Real estate lawyer for Saudi property disputes",
      description: "Our lawyers review property titles, sales and leases, negotiate handover or rent settlements and represent you in disputes over possession, payment or ownership.",
      searches: ["real estate lawyer Saudi Arabia", "property dispute lawyer", "Saudi lease dispute", "property handover claim"],
    },
  },
  "administrative-law": {
    ar: {
      label: "محامي قضايا إدارية",
      heading: "محامي قضايا إدارية وديوان المظالم في السعودية",
      description: "عند الاعتراض على قرار جهة إدارية، نراجع تاريخ التبليغ والمهل ونصوغ التظلّم. ويتولى محامونا رفع الدعوى وتمثيلك أمام ديوان المظالم متى كان مختصاً.",
      searches: ["محامي قضايا إدارية", "محامي ديوان المظالم", "تظلم من قرار إداري", "دعوى إلغاء قرار إداري"],
    },
    en: {
      label: "Administrative appeals lawyer",
      heading: "Saudi administrative appeals and Board of Grievances lawyer",
      description: "We review the decision and service date, draft the administrative grievance and represent you before the Saudi Board of Grievances where it has jurisdiction.",
      searches: ["administrative lawyer Saudi Arabia", "Board of Grievances lawyer", "challenge a Saudi government decision", "administrative appeal Saudi Arabia"],
    },
  },
  "arbitration": {
    ar: {
      label: "محامي تحكيم تجاري",
      heading: "محامي تحكيم تجاري في السعودية",
      description: "نراجع شرط التحكيم ونعدّ طلب التحكيم أو الرد عليه. ويمثلك محامونا في الجلسات والمفاوضات ويتابعون إجراءات الطعن أو التنفيذ بحسب نطاق التكليف.",
      searches: ["محامي تحكيم تجاري", "مراجعة شرط التحكيم", "الرد على طلب تحكيم", "دعوى بطلان حكم تحكيم"],
    },
    en: {
      label: "Commercial arbitration counsel",
      heading: "Commercial arbitration lawyers in Saudi Arabia",
      description: "Our arbitration counsel review the clause, draft claims and defences, represent you at hearings and handle award challenges or enforcement within the agreed scope.",
      searches: ["arbitration lawyer Saudi Arabia", "Saudi commercial arbitration counsel", "arbitration clause review", "Saudi arbitral award challenge"],
    },
  },
  "criminal-law": {
    ar: {
      label: "محامي قضايا جنائية",
      heading: "محامي قضايا جنائية في السعودية",
      description: "إذا تلقيت استدعاءً أو لائحة اتهام، نراجع الأوراق ونعدّ دفاعك. ويتولى محامونا المرخّصون في السعودية تمثيلك في التحقيق والجلسات وإعداد الاعتراض عند الاقتضاء.",
      searches: ["محامي قضايا جنائية", "محامي جزائي", "محامي تحقيقات النيابة العامة", "استشارة بشأن استدعاء للتحقيق"],
    },
    en: {
      label: "Criminal defence lawyer",
      heading: "Criminal defence lawyer in Saudi Arabia",
      description: "Facing a summons or criminal charge? Our Saudi-licensed lawyers prepare your defence, represent you during questioning and trial, and handle an appeal when appropriate.",
      searches: ["criminal defence lawyer Saudi Arabia", "Saudi criminal defense attorney", "legal advice for a prosecution summons", "criminal hearing representation"],
    },
  },
  "banking-finance": {
    ar: {
      label: "محامي منازعات مصرفية",
      heading: "محامي منازعات مصرفية وتمويل في السعودية",
      description: "إذا نازعت البنك في خصم أو مديونية تمويل، نراجع العقد وكشوف الحساب، ونعدّ الشكوى ونتفاوض على التسوية ونمثلك أمام الجهة المختصة.",
      searches: ["محامي منازعات مصرفية", "اعتراض على مديونية بنك", "نزاع عقد تمويل", "استشارة في شكوى مصرفية"],
    },
    en: {
      label: "Banking and finance disputes",
      heading: "Banking disputes lawyer in Saudi Arabia",
      description: "Our banking lawyers check disputed charges or finance balances against your records, prepare complaints, negotiate settlements and represent you in formal proceedings.",
      searches: ["banking lawyer in Saudi Arabia", "bank dispute lawyer", "Saudi finance agreement dispute", "challenge a bank repayment demand"],
    },
  },
  "intellectual-property": {
    ar: {
      label: "محامي ملكية فكرية وعلامات تجارية",
      heading: "محامي ملكية فكرية وعلامات تجارية في السعودية",
      description: "نعدّ طلبات تسجيل العلامات والاعتراضات عليها، ونوثق أدلة التعدي على علامة أو مصنف. ويتولى محامونا الإنذارات والتفاوض والتمثيل في المنازعة.",
      searches: ["محامي ملكية فكرية", "محامي علامات تجارية", "اعتراض على تسجيل علامة تجارية", "شكوى تعدي على حقوق المؤلف"],
    },
    en: {
      label: "Intellectual property and trademarks",
      heading: "Intellectual property and trademark lawyers in Saudi Arabia",
      description: "We prepare Saudi trademark applications and oppositions, review evidence of infringement, negotiate licensing or settlement terms and represent you in IP disputes.",
      searches: ["intellectual property lawyer Saudi Arabia", "Saudi trademark lawyer", "trademark opposition Saudi Arabia", "copyright infringement legal advice"],
    },
  },
  "tax-zakat": {
    ar: {
      label: "محامي ضرائب وزكاة",
      heading: "محامي ضرائب وزكاة للاعتراض على الربط في السعودية",
      description: "نراجع الربط الزكوي أو الضريبي والإقرار والمستندات، ونعدّ الاعتراض ونتابع تقديمه. ويمثلك محامونا أمام اللجان المختصة في المنازعة.",
      searches: ["محامي ضرائب وزكاة", "محامي منازعات ضريبية", "محامي قضايا زكوية", "منازعات هيئة الزكاة والضريبة والجمارك"],
    },
    en: {
      label: "Tax and zakat disputes",
      heading: "Tax and zakat dispute lawyers in Saudi Arabia",
      description: "Our lawyers review ZATCA assessments and returns, prepare and file zakat or VAT objections, and represent you before the competent Saudi dispute committees.",
      searches: ["tax lawyer in Saudi Arabia", "ZATCA disputes lawyer", "Saudi VAT dispute lawyer", "Saudi zakat legal advice"],
    },
  },
  "cyber-law": {
    ar: {
      label: "محامي جرائم معلوماتية",
      heading: "محامي جرائم معلوماتية وابتزاز إلكتروني في السعودية",
      description: "في قضايا الابتزاز الإلكتروني أو انتحال الهوية، نراجع الرسائل والأدلة الرقمية ونعدّ الشكوى أو الدفاع. ويمثلك محامونا في التحقيق والمحاكمة ضمن التكليف.",
      searches: ["محامي جرائم معلوماتية", "محامي ابتزاز إلكتروني", "شكوى تشهير إلكتروني", "استشارة انتحال هوية إلكترونية"],
    },
    en: {
      label: "Cybercrime and online threats",
      heading: "Cybercrime lawyer for online threats in Saudi Arabia",
      description: "For online blackmail, impersonation or a cybercrime allegation, we review digital evidence, prepare the complaint or defence and represent you through proceedings.",
      searches: ["cybercrime lawyer Saudi Arabia", "online blackmail legal advice Saudi Arabia", "online impersonation complaint", "cybercrime defence lawyer"],
    },
  },
  "urgent-legal-assistance": {
    ar: {
      label: "صياغة ومراجعة قانونية عاجلة",
      heading: "إعداد مذكرة أو صحيفة دعوى ومراجعة عقد بشكل عاجل في السعودية",
      description: "نعدّ صحيفة الدعوى أو المذكرة العاجلة ونراجع عقدك القائم بحسب الموعد المتفق عليه. وإذا احتجت إلى الإيداع أو التمثيل، يتولاه محامونا بتكليف وأتعاب يُتفق عليهما.",
      searches: ["إعداد مذكرة قانونية عاجلة", "صياغة صحيفة دعوى عاجلة", "مراجعة عقد عاجلة", "كتابة لائحة دعوى"],
    },
    en: {
      label: "Urgent legal drafting and review",
      heading: "Urgent legal drafting and contract review in Saudi Arabia",
      description: "We draft urgent claims and memoranda or review existing contracts. When you also need filing or representation, our licensed team agrees that work and its fees with you.",
      searches: ["urgent legal drafting Saudi Arabia", "urgent statement of claim", "urgent contract review Saudi Arabia", "legal memorandum drafting"],
    },
  },
};

export function saudiServiceSearch(slug: string, language: "ar" | "en") {
  if (!Object.hasOwn(practices, slug)) return undefined;
  const copy = practices[slug][language];
  return { ...copy, intro: copy.intro ?? copy.description };
}
