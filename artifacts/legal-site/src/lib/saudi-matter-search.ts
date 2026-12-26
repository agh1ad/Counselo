type MatterLanguage = {
  label: string;
  // Use a matter name in sentences when the search heading describes a lawyer.
  subject?: string;
  preparation?: string;
  updatedAt?: string;
  intro: string;
  work?: string;
  question?: string;
  link?: string;
};

type MatterSearch = { en: MatterLanguage; ar: MatterLanguage; next?: string };

// These existing URLs need a more precise ownership boundary than their inherited titles.
const matters: Readonly<Record<string, MatterSearch>> = {
  "enforcement/unpaid-invoices-and-payment-claims": {
    en: {
      label: "Unpaid invoice lawyer for payment claims",
      subject: "Unpaid invoice claims",
      preparation: "For example, on a SAR 12,000 invoice, a SAR 7,000 transfer and a separate SAR 1,000 credit note leave a balance of SAR 4,000. If the customer also disputes SAR 500, list that amount separately. Bring the delivery note, transfer reference and credit note, and ask which part of the balance the customer has confirmed.",
      updatedAt: "2026-12-27",
      intro: "Has a Saudi customer paid only part of an invoice? We check delivery records, credits and transfers, then prepare a demand for the outstanding balance.",
      work: "We reconcile each invoice with the order, delivery note and bank statement. We separate deductions the customer accepts from disputed items and prepare a breakdown to accompany the payment demand.",
      link: "What if the customer disputes the delivery itself?",
    },
    ar: {
      label: "محامي مطالبات مالية بفواتير غير مسددة",
      subject: "مطالبات الفواتير غير المسددة",
      preparation: "مثال توضيحي: إذا كانت الفاتورة ١٢٬٠٠٠ ريال، وحوّل العميل ٧٬٠٠٠ ريال، وأصدرت له إشعاراً دائناً مستقلاً بألف ريال، يبقى في الحساب ٤٬٠٠٠ ريال. إذا اعترض العميل على ٥٠٠ ريال من هذا الرصيد، فبيّنها في بند مستقل. جهّز سند التسليم ومرجع الحوالة والإشعار الدائن، واسأل عن الجزء الذي أكّد العميل استحقاقه.",
      updatedAt: "2026-12-27",
      intro: "هل سدد العميل جزءاً من الفاتورة فقط؟ نطابق مستندات التسليم والحوالات والإشعارات الدائنة، ثم نعد مطالبة بالرصيد المتبقي في السعودية.",
      work: "نطابق كل فاتورة بأمر الشراء وإيصال التسليم وكشف الحساب. ونفصل الخصومات المتفق عليها عن المبالغ المختلف عليها ونعد بياناً يرفق بالمطالبة بالسداد.",
      link: "ماذا لو أنكر العميل استلام البضاعة؟",
    },
    next: "business-law/unpaid-business-invoices",
  },
  "enforcement/commercial-debt-recovery": {
    en: {
      label: "Proving a commercial debt before enforcement",
      intro: "We match invoices to deliveries and payments, issue a demand and negotiate the balance. Our lawyers file the claim if the commercial debt still needs to be proved.",
      link: "Is the customer disputing the invoice or the delivery?",
    },
    ar: {
      label: "إثبات الدين التجاري قبل التنفيذ",
      intro: "نطابق الفواتير مع التسليم والدفعات ونوجّه المطالبة بالسداد ونتفاوض على الرصيد. وإذا احتاج الدين التجاري إلى إثبات، يتولى محامونا رفع الدعوى وتمثيلك فيها.",
      link: "هل ينازع العميل في الفاتورة أو في تسليم البضاعة؟",
    },
    next: "business-law/unpaid-business-invoices",
  },
  "enforcement/payment-order-and-urgent-debt-recovery": {
    en: {
      label: "Applying for a commercial payment order",
      intro: "For a Saudi commercial payment order, our lawyers check the written debt and demand, prepare and file an eligible application, and represent you in any challenge.",
      link: "Does the debt still need to be proved?",
    },
    ar: {
      label: "طلب أمر أداء لدين تجاري",
      intro: "نفحص دليل الدين التجاري المكتوب واستحقاقه وإشعار السداد. فإذا استوفى الطلب شروطه، يعدّ محامونا طلب أمر الأداء ويقدمونه ويمثلونك عند الاعتراض عليه.",
      link: "هل تحتاج أولاً إلى إثبات الدين التجاري؟",
    },
    next: "enforcement/commercial-debt-recovery",
  },
  "administrative-law/public-procurement-disputes": {
    en: {
      label: "Government tender terms and clarifications",
      intro: "Is a tender condition unclear before you bid? Our lawyers compare the tender documents and addenda and draft a clarification request for the contracting authority.",
      question: "How does a tender addendum change what our company must submit?",
      work: "We compare the original tender conditions with each dated amendment and identify which specifications, forms or dates changed. We draft questions about unresolved requirements and record the authority’s replies for use in preparing the bid.",
    },
    ar: {
      label: "مراجعة كراسة الشروط وطلب إيضاح قبل تقديم العرض",
      intro: "هل أحد شروط المنافسة الحكومية غير واضح قبل تقديم العرض؟ يراجع محامونا كراسة الشروط وملاحقها ويصوغون طلب إيضاح للجهة الحكومية حول البند الذي يؤثر في عرضك.",
      question: "كيف يؤثر تعديل كراسة الشروط في المستندات التي يجب أن تقدمها شركتي؟",
      work: "نقارن الكراسة الأصلية بكل تعديل مؤرخ ونحدد المواصفات أو النماذج أو المواعيد التي تغيّرت. نصوغ الأسئلة المتبقية للجهة الحكومية ونوثّق إجاباتها لتستند إليها الشركة عند إعداد العرض.",
    },
  },
  "business-law/government-tender-dispute": {
    en: {
      label: "Responding to a government bid clarification",
      intro: "Has a Saudi public buyer asked about a bid your company submitted? We check the original offer and qualifications and prepare a response grounded in the bid record.",
      question: "How should our company answer a clarification request about its submitted bid?",
      work: "We retrieve the submitted offer and receipt, then match each point in the buyer’s request to the qualification documents and commitments your company actually submitted. We draft the reply and flag any proposed change to the original offer for separate review.",
    },
    ar: {
      label: "الرد على طلب إيضاح بشأن عرض مقدّم في منافسة حكومية",
      intro: "هل طلبت جهة حكومية توضيحاً بشأن عرض شركتك بعد تقديمه؟ نراجع العرض الأصلي ومستندات التأهيل ونصوغ رداً يستند إلى ما قدّمته الشركة فعلاً في المنافسة.",
      question: "كيف ترد الشركة على طلب إيضاح بشأن عرضها بعد تقديمه؟",
      work: "نطابق كل نقطة في طلب الجهة الحكومية مع العرض المرسل وإيصال تقديمه وما أرفقته الشركة من مستندات تأهيل وتعهدات. نصوغ الرد ونحدد أي مقترح من شأنه تغيير العرض الأصلي لبحثه على حدة.",
    },
  },
  "administrative-law/public-procurement-dispute": {
    en: {
      label: "Bid exclusion and tender-award challenge",
      intro: "Was your bid excluded or the tender awarded to another bidder? Our lawyers compare the decision with the published criteria and prepare any available challenge.",
      question: "What evidence supports an objection to a bid exclusion or tender award?",
      work: "We compare the notified reasons and scoring with the published evaluation criteria, the bid as submitted and its receipt. We check the date of notification and the applicable objection procedure, then prepare the challenge and represent the bidder within the agreed scope.",
    },
    ar: {
      label: "الاعتراض على استبعاد العرض أو قرار الترسية",
      intro: "هل استُبعد عرضك أو رست المنافسة على متنافس آخر؟ يقارن محامونا أسباب القرار بمعايير التقييم المعلنة والعرض المقدّم ويعدّون الاعتراض متى كان متاحاً.",
      question: "ما الأدلة التي تدعم الاعتراض على استبعاد العرض أو قرار الترسية؟",
      work: "نراجع أسباب القرار ودرجات التقييم في ضوء المعايير المنشورة والعرض كما قُدّم وإيصال تقديمه. نتحقق من تاريخ التبليغ وإجراءات التظلم المنطبقة ثم نعدّ الاعتراض ونمثّل المتنافس في حدود العمل المتفق عليه.",
    },
  },
  "business-law/shareholder-and-partner-dispute": {
    en: {
      label: "Partnership contributions and profit-sharing disputes",
      intro: "Disagree about what a business partner contributed or is owed? We trace contributions and profit payments against your agreement and negotiate the disputed balance.",
      question: "How can I establish my share of profits under a partnership agreement?",
      work: "We match agreed contributions to transfers, expenses and profit accounts to establish what each partner paid, received or still claims. We prepare an account of the disputed balance and negotiate a settlement or pursue the contractual claim.",
    },
    ar: {
      label: "مطالبة الشريك بنصيبه من الأرباح وتسوية المساهمات",
      intro: "هل اختلفت مع شريكك على ما دفعه كل منكما أو على نصيبه من الأرباح؟ نراجع اتفاق الشراكة والحسابات والتحويلات ونطالب بالرصيد المستحق ونتفاوض على تسويته.",
      question: "كيف أثبت نصيبي من الأرباح وفق اتفاق الشراكة؟",
      work: "نطابق المساهمات المتفق عليها مع التحويلات والمصروفات وما وُزّع من أرباح لنحدد ما دفعه كل شريك وما تسلّمه. نعدّ بياناً بالمبالغ المتنازع عليها ونتفاوض على تسويتها أو نتولى المطالبة بها استناداً إلى الاتفاق.",
    },
  },
  "companies-law/shareholder-and-partner-disputes": {
    en: {
      label: "Shareholder voting and disputed company resolutions",
      intro: "Was a company resolution passed without proper notice or a disputed vote counted? Our lawyers review the meeting record and advise on challenging the resolution.",
      question: "How can a shareholder challenge a disputed vote or company resolution?",
      work: "We check who was entitled to vote, how notice was given and what the minutes say against the company’s constitutional documents and share register. We assess whose rights the resolution affects and represent shareholders in an available challenge.",
    },
    ar: {
      label: "الاعتراض على قرارات الشركاء أو الجمعية العامة",
      intro: "هل صدر قرار من الشركاء أو الجمعية العامة دون تبليغك، أو اختلفتم على احتساب الأصوات؟ يفحص محامونا الدعوة والمحضر وحقوق التصويت ويحددون سبل الاعتراض المتاحة.",
      question: "كيف يعترض الشريك أو المساهم على نتيجة التصويت أو قرار الجمعية؟",
      work: "نتحقق من أصحاب حق التصويت وطريقة توجيه الدعوة وما أُثبت في المحضر بمراجعة عقد التأسيس أو النظام الأساس وسجل الشركاء أو المساهمين. نحدد أصحاب الصفة المتأثرة بالقرار ونتولى تمثيلهم في الاعتراض متى كان متاحاً.",
    },
  },
};

export function saudiMatterSearch(region: string, service: string, slug: string, lang: "ar" | "en") {
  const matter = region === "sa" ? matters[service + "/" + slug] : undefined;
  return matter && { ...matter[lang], next: matter.next };
}
