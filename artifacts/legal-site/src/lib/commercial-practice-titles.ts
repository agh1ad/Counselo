import { COUNSELO_BRAND } from "@workspace/api-zod/browser";

// Editorial search titles for existing commercial practice owners only. These
// are proposed high-intent phrases, not verified query volumes or rankings.
// Keep specialist matter guides and articles on their own legal questions.
type Region = "sa" | "syr" | "uae";
type Language = "en" | "ar";
type TitlePair = readonly [english: string, arabic: string | null];
const PRACTICE_TITLES: Readonly<Record<Region, Readonly<Record<string, TitlePair>>>> = {
  "sa": {
    "enforcement": [
      "Debt collection lawyer in Saudi Arabia",
      null
    ],
    "administrative-law": [
      "Administrative lawyer in Saudi Arabia",
      null
    ],
    "intellectual-property": [
      "Intellectual property lawyer in Saudi Arabia",
      null
    ],
    "cyber-law": [
      "Cybercrime lawyer in Saudi Arabia",
      null
    ]
  },
  "syr": {
    "urgent-legal-assistance": [
      "Urgent legal drafting and contract review in Syria",
      "صياغة مذكرات قانونية ومراجعة عقود عاجلة في سوريا"
    ],
    "family-law": [
      "Family and personal status lawyer in Syria",
      "محامي أحوال شخصية في سوريا"
    ],
    "business-law": [
      "Commercial disputes lawyer in Syria",
      "محامي قضايا تجارية في سوريا"
    ],
    "real-estate": [
      "Real estate lawyer in Syria",
      "محامي عقاري في سوريا"
    ],
    "employment-law": [
      "Employment lawyer in Syria",
      "محامي قضايا عمالية في سوريا"
    ],
    "foreign-investment": [
      "Foreign investment lawyer in Syria",
      "محامي استثمار أجنبي في سوريا"
    ],
    "administrative-law": [
      "Administrative disputes lawyer in Syria",
      "محامي قضايا إدارية في سوريا"
    ],
    "arbitration": [
      "Commercial arbitration lawyer in Syria",
      "محامي تحكيم تجاري في سوريا"
    ],
    "enforcement": [
      "Debt collection and enforcement lawyer in Syria",
      "محامي تحصيل ديون وتنفيذ أحكام في سوريا"
    ],
    "companies-law": [
      "Company formation and shareholder lawyer in Syria",
      "محامي شركات وتأسيس شركات في سوريا"
    ],
    "contracts": [
      "Contract drafting and review lawyer in Syria",
      "محامي صياغة ومراجعة العقود في سوريا"
    ],
    "criminal-law": [
      "Criminal defence lawyer in Syria",
      "محامي قضايا جزائية في سوريا"
    ],
    "banking-finance": [
      "Banking disputes lawyer in Syria",
      "محامي منازعات مصرفية في سوريا"
    ],
    "intellectual-property": [
      "Intellectual property lawyer in Syria",
      "محامي ملكية فكرية في سوريا"
    ],
    "tax-zakat": [
      "Tax and customs lawyer in Syria",
      "محامي قضايا الضرائب والجمارك في سوريا"
    ],
    "cyber-law": [
      "Cybercrime lawyer in Syria",
      "محامي جرائم إلكترونية في سوريا"
    ],
    "medical-malpractice": [
      "Medical malpractice lawyer in Syria",
      "محامي أخطاء طبية في سوريا"
    ],
    "insurance-law": [
      "Insurance disputes lawyer in Syria",
      "محامي منازعات التأمين في سوريا"
    ],
    "civil-law": [
      "Civil claims and compensation lawyer in Syria",
      "محامي قضايا مدنية وتعويضات في سوريا"
    ],
    "civil-procedure": [
      "Civil appeals and court procedure lawyer in Syria",
      "محامي طعون وإجراءات الدعاوى المدنية في سوريا"
    ],
    "criminal-procedure": [
      "Criminal appeals and detention lawyer in Syria",
      "محامي طعون جزائية وقضايا التوقيف في سوريا"
    ]
  },
  "uae": {
    "urgent-legal-assistance": [
      "Urgent legal drafting and contract review in the UAE",
      "صياغة مذكرات قانونية ومراجعة عقود عاجلة في الإمارات"
    ],
    "corporate-commercial": [
      "Company formation and corporate lawyers in the UAE",
      "محامي شركات وتأسيس شركات في الإمارات"
    ],
    "foreign-investment-market-entry": [
      "Foreign investment lawyer in the UAE",
      "محامي استثمار أجنبي في الإمارات"
    ],
    "commercial-contracts": [
      "Commercial contract lawyer in the UAE",
      "محامي عقود تجارية في الإمارات"
    ],
    "employment-labour": [
      "Employment and labour lawyer in the UAE",
      "محامي قضايا عمالية في الإمارات"
    ],
    "real-estate-construction": [
      "Real estate and construction lawyer in the UAE",
      "محامي عقارات ومنازعات مقاولات في الإمارات"
    ],
    "family-personal-status": [
      "Family and personal status lawyer in the UAE",
      "محامي أحوال شخصية في الإمارات"
    ],
    "wills-estates": [
      "Wills and inheritance lawyer in the UAE",
      "محامي وصايا وميراث وتركات في الإمارات"
    ],
    "criminal-investigations": [
      "Criminal defence lawyer in the UAE",
      "محامي قضايا جزائية في الإمارات"
    ],
    "arbitration-mediation": [
      "Commercial arbitration lawyer in the UAE",
      "محامي تحكيم تجاري في الإمارات"
    ],
    "litigation-court-disputes": [
      "Civil and commercial litigation lawyer in the UAE",
      "محامي دعاوى مدنية وتجارية في الإمارات"
    ],
    "enforcement-debt-recovery": [
      "Debt recovery and enforcement lawyer in the UAE",
      "محامي تحصيل ديون وتنفيذ أحكام في الإمارات"
    ],
    "banking-finance": [
      "Banking and finance lawyer in the UAE",
      "محامي منازعات مصرفية وتمويل في الإمارات"
    ],
    "insolvency-restructuring": [
      "Insolvency and restructuring lawyer in the UAE",
      "محامي إفلاس وإعادة هيكلة الديون في الإمارات"
    ],
    "tax-vat": [
      "Corporate tax and VAT lawyer in the UAE",
      "محامي ضريبة الشركات والقيمة المضافة في الإمارات"
    ],
    "intellectual-property": [
      "Intellectual property lawyer in the UAE",
      "محامي ملكية فكرية وعلامات تجارية في الإمارات"
    ],
    "technology-data-protection": [
      "Technology and data protection lawyer in the UAE",
      "محامي عقود تقنية وحماية بيانات في الإمارات"
    ],
    "insurance": [
      "Insurance disputes lawyer in the UAE",
      "محامي منازعات التأمين في الإمارات"
    ],
    "healthcare-medical-liability": [
      "Medical malpractice lawyer in the UAE",
      "محامي أخطاء طبية في الإمارات"
    ],
    "immigration-residency": [
      "Immigration and residency lawyer in the UAE",
      "محامي إقامة وهجرة وتأشيرات في الإمارات"
    ],
    "maritime-aviation-transport": [
      "Maritime, aviation and transport lawyer in the UAE",
      "محامي منازعات بحرية وجوية ونقل في الإمارات"
    ],
    "administrative-regulatory": [
      "Administrative and regulatory lawyer in the UAE",
      "محامي منازعات إدارية وتنظيمية في الإمارات"
    ],
    "consumer-ecommerce": [
      "Consumer and e-commerce dispute lawyer in the UAE",
      "محامي منازعات المستهلك والتجارة الإلكترونية في الإمارات"
    ]
  }
};

export function commercialPracticeTitle(region: Region, slug: string, language: Language): string | undefined {
  if (!Object.hasOwn(PRACTICE_TITLES[region], slug)) return undefined;
  const stem = PRACTICE_TITLES[region][slug][language === "ar" ? 1 : 0];
  return stem ? `${stem} | ${language === "ar" ? COUNSELO_BRAND.designationAr : COUNSELO_BRAND.en}` : undefined;
}
