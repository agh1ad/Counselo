type Entry = {
  path: string;
  ar: [question: string, answer: string, label: string];
  en: [question: string, answer: string, label: string];
};

const guides: Record<"sa" | "syr", Entry[]> = {
  sa: [
    {
      path: "enforcement/unpaid-invoices-and-payment-claims",
      ar: [
        "وردني تحويل واحد من عميل سعودي عن عدة فواتير. كيف أحسب المتبقي؟",
        "ضع كل فاتورة في سطر مع تاريخ الاستحقاق وإثبات التسليم وأي خصم متفق عليه. إذا لم يحدّد العميل الفواتير التي يسدّدها، أظهر التحويل مرة واحدة في سطر مستقل وبيّن ما بقي محل خلاف.",
        "مراجعة مطالبة بفواتير غير مسددة",
      ],
      en: [
        "A Saudi customer sent one payment for several invoices. What is still due?",
        "List each invoice with its due date, proof of delivery and agreed credits. If the customer did not allocate the payment, show it once on a separate line. Mark any disputed amounts before calculating the balance.",
        "Review an unpaid invoice claim",
      ],
    },
    {
      path: "banking-finance",
      ar: [
        "كيف أوضّح فرقًا بين قسط التمويل وما خصمه البنك؟",
        "قارن مبلغ القسط وتاريخه في جدول السداد بالقيد المقابل في كشف الحساب. دوّن الفرق وأي رسم ورد منفصلًا وردّ البنك إن وجد. احجب رقم الحساب وبيانات البطاقة من ملخصك الأولي.",
        "مراجعة خصم مصرفي في السعودية",
      ],
      en: [
        "What if a Saudi bank debited more than my scheduled instalment?",
        "Compare the amount and date in the payment schedule with the statement entry. Note the difference, any separate fee and the bank’s reply. Leave account and card numbers out of your initial summary.",
        "Review a disputed bank debit",
      ],
    },
    {
      path: "insurance-law",
      ar: [
        "عرضت شركة التأمين تعويضًا أقل من تقدير الضرر. ماذا أجهّز؟",
        "قارن بنود تقدير الضرر بعرض الشركة بندًا بندًا. ميّز بين مبلغ التحمّل الذي ذكرته الشركة والبنود التي استبعدتها، وسجّل سبب كل استبعاد كما ورد في ردّها.",
        "مراجعة عرض التعويض التأميني",
      ],
      en: [
        "My insurer’s offer is below the loss estimate. What should I prepare?",
        "Match each item in the loss estimate to the insurer’s offer. Separate any stated deductible from items the insurer excluded and record the reason given for each exclusion.",
        "Review an insurance settlement offer",
      ],
    },
  ],
  syr: [
    {
      path: "contracts/power-of-attorney-drafting-and-authority-problem",
      ar: [
        "كيف أراجع وكالة لاستخدامها في سوريا وأنا مقيم في السعودية أو في بلد آخر؟",
        "حدّد بلد التوقيع والجهة التي ستُقدَّم إليها الوكالة في سوريا. اكتب ما تريد تفويضه بدقة، مثل استخراج بيان أو توقيع عقد، وما تريد استبعاده، مثل قبض الثمن أو توكيل الغير. قارِن القائمتين بمسودة الوكالة قبل التوقيع.",
        "مراجعة حدود الوكالة في سوريا",
      ],
      en: [
        "How can I review a power of attorney for Syria from Saudi Arabia or another country?",
        "Identify the country of signing and the office in Syria that will receive the document. List the tasks you want to allow, such as obtaining a record or signing a contract, and any powers to exclude, such as collecting payment or appointing a substitute. Check both lists against the draft.",
        "Review the scope of a Syrian power of attorney",
      ],
    },
    {
      path: "family-law/inheritance-and-family-settlements",
      ar: [
        "كيف نرتّب أوراق تركة في سوريا والورثة في دول مختلفة؟",
        "أعدّ قائمة بالأموال ومكان كل منها، وأخرى بالوثائق المتاحة ومكان حفظ أصولها. دوّن أي اختلاف في كتابة الأسماء بين القيود السورية والوثائق الأجنبية، وحدّد المسألة التي لم يتفق عليها الورثة.",
        "استشارة في تركة وتسوية عائلية",
      ],
      en: [
        "How do we organise a Syrian estate file when heirs live in different countries?",
        "List the assets and their locations, then record which documents are available and where the originals are held. Flag spelling differences between Syrian and foreign records and identify the point the heirs disagree on.",
        "Discuss an estate or family settlement in Syria",
      ],
    },
    {
      path: "contracts/contract-drafting-and-review",
      ar: [
        "وصلتني نسختان عربية وإنجليزية من عقد لتنفيذه في سوريا. ماذا أقارن؟",
        "طابق رقم الإصدار والملاحق أولًا، ثم قارن العملة وموعد الدفع وشرط التسليم في النسختين. عند وجود فرق، ضع النصين المتقابلين مع رقمَي البندين وسؤالك عن أثر الاختلاف.",
        "مراجعة عقد قبل التوقيع",
      ],
      en: [
        "I received Arabic and English drafts of a contract for work in Syria. What should I compare?",
        "Match the version numbers and annexes first. Compare the currency, due dates and delivery conditions in both texts. For each difference, put the clauses side by side with their numbers and note what you need clarified.",
        "Review a contract before signing",
      ],
    },
  ],
};

export function consultationPreparation(region: "sa" | "syr" | "uae", language: "ar" | "en") {
  if (region === "uae") return [];
  return guides[region].map(entry => {
    const [question, answer, label] = entry[language];
    return { path: entry.path, question, answer, label };
  });
}
