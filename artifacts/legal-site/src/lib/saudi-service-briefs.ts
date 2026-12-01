import { SAUDI_EXPANDED_SERVICE_BRIEFS } from "./saudi-service-briefs-expanded";
import { SAUDI_WORKSHEETS_UPDATED_AT } from "./saudi-review-worksheets";
import { saudiServiceSearch } from "./saudi-service-search";

export type Brief = {
  overview: [string, string, string];
  choices: { path: string; label: string }[];
};

export const SAUDI_SERVICE_BRIEFS_UPDATED_AT = "2026-11-18";

// Service-selection and illustrative document-review copy, not case results,
// legal rules, a pricing commitment or an expansion of the engagement scope.
const briefs: Record<string, { ar: Brief; en: Brief }> = {
  ...SAUDI_EXPANDED_SERVICE_BRIEFS,
  contracts: {
    ar: {
      overview: [
        "أرسل المسودة والملاحق وهدفك وموعد التوقيع، مع نوع العقد وحجمه ولغته.",
        "نحدد البنود المؤثرة والمخاطر والأسئلة أو التعديلات المقترحة في ملاحظات مكتوبة.",
        "نؤكد معك نطاق العمل والأتعاب وموعد التسليم، ويتولى فريقنا الصياغة والتفاوض والمتابعة المتفق عليها.",
      ],
      choices: [
        { path: "contracts/contract-drafting-and-review", label: "لدي مسودة أريد مراجعتها أو عقد أريد صياغته" },
        { path: "contracts/breach-of-contract", label: "العقد قائم وحدث إخلال أو خلاف على تنفيذه" },
      ],
    },
    en: {
      overview: [
        "Send the draft, schedules, objective and signing date, with the contract type, length and language.",
        "Receive written observations on material clauses, risks, questions and proposed changes.",
        "We agree scope, fees and delivery time with you, and our team handles the agreed drafting, negotiation and follow-up.",
      ],
      choices: [
        { path: "contracts/contract-drafting-and-review", label: "I need a draft reviewed or a new contract prepared" },
        { path: "contracts/breach-of-contract", label: "An existing contract has been breached or disputed" },
      ],
    },
  },
  "employment-law": {
    ar: {
      overview: [
        "اذكر صفتك ومكان العمل وهل العلاقة مستمرة أم انتهت. أرسل العقد وكشوف الأجر والإشعارات.",
        "نراجع المطلوب والمبالغ المسددة والمتنازع عليها وأي تسوية أو مخالصة.",
        "نتفق على نطاق العمل والأتعاب والتوقيت، ويتولى فريق كاونسلو المشورة وإعداد الطلبات والتمثيل الذي تحتاجه ضمن هذا النطاق.",
      ],
      choices: [
        { path: "employment-law/delayed-or-unpaid-salary", label: "العلاقة مستمرة ولدي راتب متأخر أو غير مدفوع" },
        { path: "employment-law/employment-settlement-and-final-dues-calculation", label: "انتهى العمل وأحتاج إلى مراجعة التسوية والمستحقات" },
      ],
    },
    en: {
      overview: [
        "State your role, work location and whether employment has ended. Send the contract, pay records and notices.",
        "We review your request, paid and disputed amounts, and any settlement or release.",
        "We agree scope, fees and timing first. The CounselO team handles the advice, filing preparation and representation you need within that scope.",
      ],
      choices: [
        { path: "employment-law/delayed-or-unpaid-salary", label: "I am still employed and salary is overdue or unpaid" },
        { path: "employment-law/employment-settlement-and-final-dues-calculation", label: "Employment has ended and I need a settlement or final-dues review" },
      ],
    },
  },
  "business-law": {
    ar: {
      overview: [
        "أرسل العقد والفواتير وإثبات التسليم والاعتراضات، مع المبلغ والعملة.",
        "نقيّم مستندات المطالبة وما ينقصها قبل اختيار الخطوة التالية.",
        "إذا صدر حكم أو سند، يتابع فريقنا مرحلة التنفيذ معك. نتولى الصياغة والتفاوض والتمثيل ضمن نطاق العمل المتفق عليه.",
      ],
      choices: [
        { path: "business-law/unpaid-business-invoices", label: "لدي فواتير تجارية متنازع عليها أو غير مسددة" },
        { path: "enforcement", label: "لدي حكم أو سند وأحتاج إلى مراجعة مرحلة التنفيذ" },
      ],
    },
    en: {
      overview: [
        "Send the contract, invoices, delivery evidence and objections, with the amount and currency.",
        "We assess the claim documents and gaps before identifying next steps.",
        "For an existing judgment or instrument, our team supports the enforcement stage. We handle drafting, negotiation and representation within the agreed scope.",
      ],
      choices: [
        { path: "business-law/unpaid-business-invoices", label: "I have disputed or unpaid business invoices" },
        { path: "enforcement", label: "I have a judgment or instrument and need an enforcement-stage review" },
      ],
    },
  },
  enforcement: {
    ar: {
      overview: [
        "أرسل السند كاملاً وآخر إشعار أو قرار، مع المرحلة والمواعيد والمبالغ المسددة.",
        "نراجع الطلب والاعتراض والمستندات الناقصة؛ وجود سند لا يحسم استيفاء شروط التنفيذ.",
        "يتولى فريقنا الإيداع والمتابعة والتمثيل ضمن نطاق العمل والأتعاب المتفق عليها، دون ضمان نتيجة التحصيل.",
      ],
      choices: [
        { path: "enforcement/unpaid-invoices-and-payment-claims", label: "أحتاج إلى تقييم مستند المطالبة ومرحلتها" },
        { path: "business-law/unpaid-business-invoices", label: "الخلاف التجاري على الفاتورة أو التسليم ما زال قائماً" },
      ],
    },
    en: {
      overview: [
        "Send the complete instrument and latest notice or decision, with the stage, dates and payments.",
        "We review the application, objections and missing records; possession alone does not establish enforceability.",
        "Our team handles filing, follow-up and representation within the agreed scope and fees, without guaranteeing recovery.",
      ],
      choices: [
        { path: "enforcement/unpaid-invoices-and-payment-claims", label: "I need the claim document and current stage assessed" },
        { path: "business-law/unpaid-business-invoices", label: "The commercial dispute over the invoice or delivery is still unresolved" },
      ],
    },
  },
};

export function saudiServiceBrief(region: string, service: string, language: "ar" | "en") {
  if (region !== "sa" || !Object.hasOwn(briefs, service)) return undefined;
  const search = saudiServiceSearch(service, language);
  return search ? { ...briefs[service][language], intro: search.intro } : undefined;
}

export function saudiServiceBriefModifiedAt(service: string) {
  return Object.hasOwn(briefs, service) ? SAUDI_WORKSHEETS_UPDATED_AT : SAUDI_SERVICE_BRIEFS_UPDATED_AT;
}
