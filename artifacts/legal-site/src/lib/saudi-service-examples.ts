type Example = { question: string; detail: string; link: string };
type BilingualExample = { slug: string; en: Example; ar: Example };
type PracticeExample = BilingualExample & { followUp?: BilingualExample };

// The Arabic and English examples lead to the same existing matter. These
// illustrations concern the review process and make no promises of an outcome.
const examples: Readonly<Record<string, PracticeExample>> = {
  "medical-malpractice": {
    slug: "medical-record-access-dispute",
    followUp: {
      slug: "misdiagnosis-and-delayed-diagnosis",
      en: {
        question: "Can I claim compensation if I received a test result late?",
        detail: "The delay alone does not tell us whether it caused harm. Compare the date the lab released the result, the first documented attempt to contact you and the date your treatment changed. Keep the report, messages and follow-up notes. A medical expert can assess whether earlier action could have changed the outcome.",
        link: "Review a possible delay in diagnosis",
      },
      ar: {
        question: "هل أستحق تعويضاً إذا تأخّر إبلاغي بنتيجة الفحص؟",
        detail: "لا يكفي التأخّر وحده لإثبات أن الضرر نتج عنه. قارن بين تاريخ صدور النتيجة وأول محاولة موثّقة لإبلاغك وتاريخ تغيير العلاج. احتفظ بتقرير الفحص والرسائل وملاحظات المتابعة. ويقيّم الخبير الطبي ما إذا كان التدخّل المبكر سيغيّر النتيجة.",
        link: "تقييم حالة تأخّر التشخيص",
      },
    },
    en: {
      question: "What if the hospital gave me only a discharge summary?",
      detail: "List the dates of the visits, which reports you requested and what the hospital supplied. That lets us identify the gaps before reviewing the treatment timeline and any complaint already filed.",
      link: "Review a request for missing medical records",
    },
    ar: {
      question: "ماذا لو أعطاني المستشفى ملخص الخروج فقط؟",
      detail: "دوّن تواريخ المراجعات والتقارير التي طلبتها وما تسلمته من المستشفى. بهذه المقارنة نحدد ما ينقص الملف قبل مراجعة تسلسل العلاج وأي شكوى سابقة.",
      link: "مراجعة طلب الحصول على المستندات الطبية الناقصة",
    },
  },
  enforcement: {
    slug: "unpaid-invoices-and-payment-claims",
    en: {
      question: "How do I show what is still owed after a partial payment?",
      detail: "Match each transfer to an invoice number. If one payment covers three invoices, keep the customer’s allocation message with the statement. This helps distinguish a missing payment from a disputed deduction.",
      link: "Review an unpaid invoice and prepare a payment demand",
    },
    ar: {
      question: "كيف أبيّن الرصيد المتبقي بعد سداد جزء من الفواتير؟",
      detail: "اربط كل حوالة برقم الفاتورة. فإذا غطت الحوالة ثلاث فواتير، احتفظ برسالة العميل التي توضح توزيعها مع كشف الحساب. عندها يمكن تمييز الدفعة التي لم تُقيد عن الخصم المختلف عليه.",
      link: "مراجعة الفواتير غير المسددة وإعداد المطالبة المالية",
    },
  },
  "insurance-law": {
    slug: "denied-insurance-claim",
    en: {
      question: "Which document explains why the insurer refused my claim?",
      detail: "Find the reason in the decision letter and the clause the insurer cites. We compare that clause with the policy version and endorsements in force on the date of the incident, then check the loss report against the stated reason.",
      link: "Review the reasons for an insurance claim denial",
    },
    ar: {
      question: "كيف أراجع سبب رفض شركة التأمين للمطالبة؟",
      detail: "حدّد سبب الرفض في خطاب الشركة والبند الذي استندت إليه. نقارن البند بنسخة الوثيقة وملاحقها السارية يوم الحادث، ثم نراجع ما ورد في تقرير الضرر على ضوء سبب الرفض.",
      link: "مراجعة قرار رفض المطالبة التأمينية",
    },
  },
  contracts: {
    slug: "contract-drafting-and-review",
    en: {
      question: "What should I send before signing a supply contract in Saudi Arabia?",
      detail: "Gather the latest draft, quotation, purchase order and delivery specifications. If the quote says payment follows delivery but the order requires inspection, flag both clauses. Who signs the inspection record, and how long do they have? Include any email that changes the agreed terms.",
      link: "Request a review of the draft and its schedules",
    },
    ar: {
      question: "ما الذي أجهّزه لمراجعة عقد توريد في السعودية قبل التوقيع؟",
      detail: "جهّز آخر مسودة وعرض السعر وأمر الشراء ومواصفات التسليم. إذا ربط العرض السداد بالتسليم واشترط أمر الشراء الفحص، فحدّد البندين واسأل من يوقّع محضر الفحص وكم من الوقت لديه. أرفق أي مراسلة عدّلت ما اتفقتما عليه.",
      link: "اطلب مراجعة مسودة العقد وملاحقه",
    },
  },
  "employment-law": {
    slug: "employment-settlement-and-final-dues-calculation",
    en: {
      question: "How do I check a final settlement after my employment ends?",
      detail: "Gather your contract and renewals, termination notice, last payslips and leave record. Compare each line of the settlement with your bank transfers. If one transfer covers both salary and leave, ask for a breakdown before counting either amount twice.",
      link: "Review the settlement and final payments",
    },
    ar: {
      question: "كيف أراجع المخالصة بعد انتهاء عقد العمل؟",
      detail: "جهّز عقد العمل وتجديداته وإشعار الإنهاء وآخر مسيرات الأجر وسجل الإجازات. طابق كل بند في المخالصة مع الحوالات البنكية. إذا جمعت حوالة واحدة الراتب وبدل الإجازة، فاطلب تفصيل المبلغ حتى لا تحسب أيّاً منهما مرتين.",
      link: "اطلب مراجعة المخالصة والمستحقات النهائية",
    },
    followUp: {
      slug: "delayed-or-unpaid-salary",
      en: {
        question: "What if I am still working and only part of my salary arrived?",
        detail: "For each month, list the wage on your payslip, the amount received and the transfer date. Mark any deduction you cannot explain and keep the employer’s response with that month’s record.",
        link: "Check a late or partial salary payment",
      },
      ar: {
        question: "ما الذي أوثّقه إذا استمر عملي ووصلني جزء من الراتب فقط؟",
        detail: "اكتب لكل شهر الأجر الوارد في المسير والمبلغ الذي قبضته وتاريخ الحوالة. حدّد أي حسم لم يتضح سببه واحتفظ بردّ صاحب العمل مع مستندات الشهر نفسه.",
        link: "راجع الراتب المتأخر أو المدفوع جزئياً",
      },
    },
  },
  "banking-finance": {
    slug: "unauthorized-bank-transaction",
    en: {
      question: "Which entry should I flag when a debit appears twice?",
      detail: "Compare the posting dates, amounts and transaction references. Record whether one entry was reversed and keep the bank’s complaint reference. Never share a PIN, password or one-time code.",
      link: "Review a bank transaction you did not authorise",
    },
    ar: {
      question: "ماذا أراجع إذا ظهر الخصم مرتين في كشف الحساب؟",
      detail: "قارن تاريخ القيد والمبلغ والرقم المرجعي لكل عملية، وتحقق مما إذا أُعيد أحد المبلغين. احتفظ برقم الشكوى لدى البنك ولا تشارك الرقم السري أو كلمة المرور أو رمز التحقق.",
      link: "مراجعة عملية مصرفية لم تأذن بها",
    },
  },
};

export function saudiServiceExample(region: string, service: string, lang: "en" | "ar") {
  if (region !== "sa" || !Object.hasOwn(examples, service)) return undefined;
  const example = examples[service];
  const next = example.followUp;
  return {
    slug: example.slug,
    ...example[lang],
    followUp: next && { slug: next.slug, ...next[lang] },
  };
}
