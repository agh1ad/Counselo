import {
  BAGHDADI_LAW_PROFILE_URL,
  BAGHDADI_LAW_CANONICAL_ENTITY_ID,
  COOPERATING_OFFICES,
  COUNSELO_ENTITY_IDS,
  COUNSELO_LOGO,
  ENTITY_BASE_URL,
  OMAR_OFFICIAL_PROFILE_URL,
} from "./entity-architecture";
import { COUNSELO_CONTACT_PATHS, COUNSELO_ABOUT_PATHS, COUNSELO_BRAND } from "./brand";
import { ABDULLAH_PROFILE_PATHS, OMAR_ABDULLAH_PROFILE_PATHS } from "./public-site-policy";
import { getRegionLabel, type Region } from "./region-services";

export type ArticleSource = {
  titleEn: string;
  titleAr: string;
  href: string;
};

export type ArticleContentType = "legal-guidance" | "professional-commentary";

export function articleReviewerProfileUrl(language: "en" | "ar") {
  return language === "ar" ? `${OMAR_OFFICIAL_PROFILE_URL}/ar` : OMAR_OFFICIAL_PROFILE_URL;
}

export function articleLegalReviewFields(date: string) {
  return {
    legalReviewerName: REVIEWER,
    legalReviewerNameAr: REVIEWER_AR,
    legalReviewerUrl: date ? OMAR_OFFICIAL_PROFILE_URL : "",
    lastSubstantiveReviewAt: date,
  };
}

export function confirmedArticleReviewDate(
  post: Partial<Pick<ArticleProvenance, "legalReviewerName" | "legalReviewerNameAr" | "legalReviewerUrl" | "lastSubstantiveReviewAt">>,
  editorialCorrectionDate?: string,
): string | undefined {
  const date = post.lastSubstantiveReviewAt?.trim();
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)
    || (editorialCorrectionDate && date < editorialCorrectionDate.slice(0, 10))
    || post.legalReviewerUrl?.trim().replace(/\/$/, "") !== OMAR_OFFICIAL_PROFILE_URL
    || (post.legalReviewerName !== REVIEWER && post.legalReviewerNameAr !== REVIEWER_AR)) return undefined;
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  return Number.isFinite(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === date ? date : undefined;
}

export type ArticleProvenance = {
  contentType: ArticleContentType;
  primaryAuthorName: string;
  primaryAuthorNameAr: string;
  primaryAuthorUrl: string;
  primaryAuthorEntityId?: string;
  primaryAuthorType?: "Person" | "LegalService";
  legalReviewerName: string;
  legalReviewerNameAr: string;
  legalReviewerUrl: string;
  jurisdiction?: Region;
  applicableLaw: string;
  applicableLawAr: string;
  sources: ArticleSource[];
  keyLegalUpdateNote: string;
  keyLegalUpdateNoteAr: string;
  contentMethodology: string;
  contentMethodologyAr: string;
  lastSubstantiveReviewAt: string;
  correctionUrl: string;
};

const REVIEWER = "Omar Al-Baghdadi";
const REVIEWER_AR = "عمر البغدادي";
const AUTHOR = "CounselO Legal Team";
const AUTHOR_AR = "فريق كاونسلو";

export const ARTICLE_AUTHOR_PROFILES = [
  {
    id: "abdullah-al-anzi-law-office", type: "LegalService",
    en: COOPERATING_OFFICES.saudi.name, ar: COOPERATING_OFFICES.saudi.alternateName,
    urls: ABDULLAH_PROFILE_PATHS, entityId: COUNSELO_ENTITY_IDS.saudiOffice,
  },
  {
    id: "omar-al-abdullah-law-office", type: "LegalService",
    en: COOPERATING_OFFICES.syriaAbdullah.name, ar: COOPERATING_OFFICES.syriaAbdullah.alternateName,
    urls: OMAR_ABDULLAH_PROFILE_PATHS, entityId: COUNSELO_ENTITY_IDS.syriaAbdullahOffice,
  },
  {
    id: "omar-al-baghdadi", type: "Person", en: REVIEWER, ar: REVIEWER_AR,
    urls: { en: OMAR_OFFICIAL_PROFILE_URL, ar: articleReviewerProfileUrl("ar") },
    entityId: COUNSELO_ENTITY_IDS.omar,
  },
  {
    id: "abdullah-al-anzi", type: "Person", en: "Abdullah Moghthi Qaid Al-Anazi", ar: "عبدالله مغثي قاعد العنزي",
    urls: { en: `${ABDULLAH_PROFILE_PATHS.en}#lawyer`, ar: `${ABDULLAH_PROFILE_PATHS.ar}#lawyer` },
    entityId: `${ENTITY_BASE_URL}${ABDULLAH_PROFILE_PATHS.en}#person`,
  },
  {
    id: "omar-al-abdullah", type: "Person", en: "Omar Al-Abdullah", ar: "عمر العبد الله",
    urls: { en: `${OMAR_ABDULLAH_PROFILE_PATHS.en}#lawyer`, ar: `${OMAR_ABDULLAH_PROFILE_PATHS.ar}#lawyer` },
    entityId: COUNSELO_ENTITY_IDS.omarAlAbdullah,
  },
] as const;

export type ArticleAuthorId = typeof ARTICLE_AUTHOR_PROFILES[number]["id"];
type StoredByline = Partial<Pick<ArticleProvenance, "primaryAuthorName" | "primaryAuthorNameAr" | "primaryAuthorUrl">>;
export const ORIGINAL_FIRM_ARTICLE_CREDIT = {
  primaryAuthorName: "Al-Baghdadi Law Firm",
  primaryAuthorNameAr: "البغدادي للمحاماة",
  primaryAuthorUrl: BAGHDADI_LAW_PROFILE_URL,
};

export function storedArticleAuthor(credit: StoredByline) {
  return ARTICLE_AUTHOR_PROFILES.find(author => {
    if (author.en !== credit.primaryAuthorName || author.ar !== credit.primaryAuthorNameAr) return false;
    // Individual credits saved before office profiles were introduced used the page's bare URL.
    return author.urls.en === credit.primaryAuthorUrl
      || (author.type === "Person" && author.urls.en.endsWith("#lawyer") && author.urls.en.split("#")[0] === credit.primaryAuthorUrl);
  });
}

export function articleAuthorFields(id: ArticleAuthorId | "", language: "en" | "ar" = "en") {
  const author = ARTICLE_AUTHOR_PROFILES.find(profile => profile.id === id);
  return {
    primaryAuthorName: author?.en ?? AUTHOR,
    primaryAuthorNameAr: author?.ar ?? AUTHOR_AR,
    primaryAuthorUrl: author?.urls[language] ?? COUNSELO_ABOUT_PATHS[language],
  };
}

const SOURCES: Record<Region, ArticleSource[]> = {
  sa: [
    { titleEn: "Bureau of Experts — Official Saudi Laws Portal", titleAr: "هيئة الخبراء — بوابة الأنظمة السعودية الرسمية", href: "https://laws.boe.gov.sa/" },
    { titleEn: "Saudi Ministry of Justice", titleAr: "وزارة العدل السعودية", href: "https://www.moj.gov.sa/" },
  ],
  syr: [
    { titleEn: "Syrian Ministry of Justice", titleAr: "وزارة العدل السورية", href: "https://moj.gov.sy/" },
    { titleEn: "Syrian People's Assembly — official legislative website", titleAr: "مجلس الشعب السوري — الموقع التشريعي الرسمي", href: "https://www.parliament.gov.sy/" },
  ],
  uae: [
    { titleEn: "UAE Legislation", titleAr: "تشريعات دولة الإمارات", href: "https://uaelegislation.gov.ae/" },
    { titleEn: "UAE Government — Justice, Safety and the Law", titleAr: "حكومة الإمارات — العدل والسلامة والقانون", href: "https://u.ae/en/information-and-services/justice-safety-and-the-law" },
  ],
};

const UAE_TOPIC_SOURCES: Record<string, ArticleSource> = {
  "corporate-commercial": { titleEn: "UAE Legislation — Commercial Companies", titleAr: "تشريعات الإمارات — الشركات التجارية", href: "https://uaelegislation.gov.ae/en/legislations/1542" },
  "foreign-investment-market-entry": { titleEn: "UAE Ministry of Economy", titleAr: "وزارة الاقتصاد الإماراتية", href: "https://www.moec.gov.ae/" },
  "commercial-contracts": { titleEn: "UAE Legislation — Commercial Transactions", titleAr: "تشريعات الإمارات — المعاملات التجارية", href: "https://uaelegislation.gov.ae/en/legislations/1610" },
  "employment-labour": { titleEn: "UAE Legislation — Labour Relations", titleAr: "تشريعات الإمارات — علاقات العمل", href: "https://uaelegislation.gov.ae/en/legislations/1541" },
  "real-estate-construction": { titleEn: "UAE Government — Housing and Property", titleAr: "حكومة الإمارات — السكن والعقار", href: "https://u.ae/en/information-and-services/housing" },
  "family-personal-status": { titleEn: "UAE Legislation — Personal Status", titleAr: "تشريعات الإمارات — الأحوال الشخصية", href: "https://uaelegislation.gov.ae/en/legislations/2770" },
  "wills-estates": { titleEn: "UAE Ministry of Justice", titleAr: "وزارة العدل الإماراتية", href: "https://www.moj.gov.ae/" },
  "criminal-investigations": { titleEn: "UAE Ministry of Justice — Courts", titleAr: "وزارة العدل — المحاكم", href: "https://www.moj.gov.ae/" },
  "arbitration-mediation": { titleEn: "UAE Legislation — Arbitration", titleAr: "تشريعات الإمارات — التحكيم", href: "https://uaelegislation.gov.ae/en/legislations/1069" },
  "litigation-court-disputes": { titleEn: "UAE Ministry of Justice — Courts", titleAr: "وزارة العدل — المحاكم", href: "https://www.moj.gov.ae/" },
  "enforcement-debt-recovery": { titleEn: "UAE Legislation Portal", titleAr: "بوابة تشريعات الإمارات", href: "https://uaelegislation.gov.ae/en/legislations" },
  "banking-finance": { titleEn: "Central Bank of the UAE", titleAr: "مصرف الإمارات العربية المتحدة المركزي", href: "https://www.centralbank.ae/" },
  "insolvency-restructuring": { titleEn: "UAE Legislation — Financial Restructuring and Bankruptcy", titleAr: "تشريعات الإمارات — إعادة التنظيم المالي والإفلاس", href: "https://uaelegislation.gov.ae/en/legislations/2190" },
  "tax-vat": { titleEn: "UAE Federal Tax Authority", titleAr: "الهيئة الاتحادية للضرائب", href: "https://tax.gov.ae/en/taxes.aspx" },
  "intellectual-property": { titleEn: "UAE Ministry of Economy — Intellectual Property", titleAr: "وزارة الاقتصاد — الملكية الفكرية", href: "https://www.moec.gov.ae/intellectual-property" },
  "technology-data-protection": { titleEn: "UAE Data Office", titleAr: "مكتب الإمارات للبيانات", href: "https://u.ae/en/about-the-uae/digital-uae/data/data-protection-laws" },
  "insurance": { titleEn: "Central Bank of the UAE — Insurance", titleAr: "مصرف الإمارات المركزي — التأمين", href: "https://www.centralbank.ae/" },
  "healthcare-medical-liability": { titleEn: "UAE Ministry of Health and Prevention", titleAr: "وزارة الصحة ووقاية المجتمع", href: "https://mohap.gov.ae/" },
  "immigration-residency": { titleEn: "UAE Legislation — Entry and Residence", titleAr: "تشريعات الإمارات — دخول وإقامة الأجانب", href: "https://uaelegislation.gov.ae/en/legislations/1528" },
  "maritime-aviation-transport": { titleEn: "UAE Ministry of Energy and Infrastructure", titleAr: "وزارة الطاقة والبنية التحتية", href: "https://www.moei.gov.ae/" },
  "administrative-regulatory": { titleEn: "UAE Legislation Portal", titleAr: "بوابة تشريعات الإمارات", href: "https://uaelegislation.gov.ae/en/legislations" },
  "consumer-ecommerce": { titleEn: "UAE Ministry of Economy — Consumer Protection", titleAr: "وزارة الاقتصاد — حماية المستهلك", href: "https://www.moec.gov.ae/consumer-protection" },
};

const SAUDI_TOPIC_SOURCES: Record<string, ArticleSource> = {
  "intellectual-property": { titleEn: "Saudi Authority for Intellectual Property", titleAr: "الهيئة السعودية للملكية الفكرية", href: "https://www.saip.gov.sa/" },
  "real-estate": { titleEn: "Real Estate General Authority", titleAr: "الهيئة العامة للعقار", href: "https://rega.gov.sa/" },
  "employment-law": { titleEn: "Ministry of Human Resources and Social Development", titleAr: "وزارة الموارد البشرية والتنمية الاجتماعية", href: "https://www.hrsd.gov.sa/" },
  "business-law": { titleEn: "Saudi Ministry of Commerce", titleAr: "وزارة التجارة السعودية", href: "https://mc.gov.sa/" },
  "companies-law": { titleEn: "Saudi Ministry of Commerce", titleAr: "وزارة التجارة السعودية", href: "https://mc.gov.sa/" },
  contracts: { titleEn: "Saudi Ministry of Commerce", titleAr: "وزارة التجارة السعودية", href: "https://mc.gov.sa/" },
  "foreign-investment": { titleEn: "Saudi Ministry of Investment", titleAr: "وزارة الاستثمار السعودية", href: "https://misa.gov.sa/" },
  "banking-finance": { titleEn: "Saudi Central Bank", titleAr: "البنك المركزي السعودي", href: "https://www.sama.gov.sa/" },
  "tax-zakat": { titleEn: "Zakat, Tax and Customs Authority", titleAr: "هيئة الزكاة والضريبة والجمارك", href: "https://zatca.gov.sa/" },
  "cyber-law": { titleEn: "Saudi Data and AI Authority", titleAr: "الهيئة السعودية للبيانات والذكاء الاصطناعي", href: "https://sdaia.gov.sa/" },
  "medical-malpractice": { titleEn: "Saudi Ministry of Health", titleAr: "وزارة الصحة السعودية", href: "https://www.moh.gov.sa/" },
  "insurance-law": { titleEn: "Insurance Authority", titleAr: "هيئة التأمين", href: "https://www.ia.gov.sa/" },
  arbitration: { titleEn: "Saudi Center for Commercial Arbitration", titleAr: "المركز السعودي للتحكيم التجاري", href: "https://sadr.org/" },
};

const SYRIA_TOPIC_SOURCES: Record<string, ArticleSource> = {
  "family-law": SOURCES.syr[0],
  "business-law": SOURCES.syr[1],
  "real-estate": SOURCES.syr[1],
  "employment-law": SOURCES.syr[1],
  "foreign-investment": SOURCES.syr[1],
  "administrative-law": SOURCES.syr[0],
  arbitration: SOURCES.syr[1],
  enforcement: SOURCES.syr[0],
  "companies-law": SOURCES.syr[1],
  contracts: SOURCES.syr[1],
  "criminal-law": SOURCES.syr[0],
  "banking-finance": SOURCES.syr[1],
  "intellectual-property": SOURCES.syr[1],
  "tax-zakat": SOURCES.syr[1],
  "cyber-law": SOURCES.syr[1],
  "medical-malpractice": SOURCES.syr[0],
  "insurance-law": SOURCES.syr[1],
  "civil-law": SOURCES.syr[0],
  "civil-procedure": SOURCES.syr[0],
  "criminal-procedure": SOURCES.syr[0],
};

function inferRegion(text: string): Region {
  if (/United Arab Emirates|\bUAE\b|Dubai|Abu Dhabi|الإمارات|دبي|أبو ظبي/i.test(text)) return "uae";
  if (/Syria|Syrian|Damascus|سوريا|السوري|دمشق/i.test(text)) return "syr";
  return "sa";
}

export function localizeArticleProvenanceUrl(
  url: string | null | undefined,
  _region: Region | undefined,
  language: "en" | "ar",
  kind: "profile" | "correction",
): string {
  const fallback = kind === "profile"
    ? COUNSELO_ABOUT_PATHS[language]
    : `${COUNSELO_CONTACT_PATHS[language]}?subject=article-correction`;
  const value = url?.trim();
  if (!value) return fallback;
  let target: URL;
  try {
    target = new URL(value, ENTITY_BASE_URL);
  } catch {
    return value;
  }
  if (target.origin !== ENTITY_BASE_URL) return value;
  const legacyPath = target.pathname.replace(/^\/(?:sa|syr|uae)(?=\/)/, "").replace(/^\/ar(?=\/)/, "").replace(/\/$/, "");
  if (kind === "profile" && legacyPath === "/about") {
    return COUNSELO_ABOUT_PATHS[language] + target.search + target.hash;
  }
  if (kind === "correction" && legacyPath === "/contact") {
    return COUNSELO_CONTACT_PATHS[language] + (target.search || "?subject=article-correction") + target.hash;
  }
  return value;
}

function regionLaw(region: Region, category: string): [string, string] {
  const topic = category.trim() || "the subject discussed in this article";
  if (region === "uae") return [`UAE federal, emirate-level or free-zone law applicable to ${topic}`, `القانون الاتحادي أو المحلي أو قانون المنطقة الحرة في الإمارات المنطبق على ${topic}`];
  if (region === "syr") return [`Syrian legislation and implementing rules applicable to ${topic}`, `التشريعات السورية واللوائح التنفيذية المنطبقة على ${topic}`];
  return [`Saudi legislation and implementing rules applicable to ${topic}`, `الأنظمة السعودية واللوائح التنفيذية المنطبقة على ${topic}`];
}

function sourcesForArticle(region: Region, relatedServiceSlugs: string[] = []): ArticleSource[] {
  if (region === "uae") {
    const topicSource = relatedServiceSlugs.map((slug) => UAE_TOPIC_SOURCES[slug]).find(Boolean);
    return topicSource ? [topicSource, SOURCES.uae[0]] : SOURCES.uae;
  }
  if (region === "syr") {
    const topicSource = relatedServiceSlugs.map((slug) => SYRIA_TOPIC_SOURCES[slug]).find(Boolean);
    return topicSource ? [topicSource, SOURCES.syr[topicSource === SOURCES.syr[0] ? 1 : 0]] : SOURCES.syr;
  }
  const topicSource = relatedServiceSlugs.map((slug) => SAUDI_TOPIC_SOURCES[slug]).find(Boolean);
  return topicSource ? [topicSource, SOURCES.sa[0]] : SOURCES.sa;
}

export function hasOriginalFirmCredit(input: StoredByline & {
  titleEn?: string; titleAr?: string; bodyEn?: string; bodyAr?: string;
}) {
  if (input.primaryAuthorName === ORIGINAL_FIRM_ARTICLE_CREDIT.primaryAuthorName
    && input.primaryAuthorNameAr === ORIGINAL_FIRM_ARTICLE_CREDIT.primaryAuthorNameAr
    && input.primaryAuthorUrl === ORIGINAL_FIRM_ARTICLE_CREDIT.primaryAuthorUrl) return true;
  return (
    input.titleEn?.trim() === "Hidden Defects in Contracts and Their Legal Effect"
    || input.titleAr?.trim() === "العيوب الخفية في العقود وأثرها القانوني"
  ) && [input.bodyEn, input.bodyAr].some((body) => body && (
    body.includes("Prepared by Al-Baghdadi Law Firm and published on baghdadilaw.co")
    || body.includes("من اعداد البغدادي للمحاماة والمقال منشور على الموقع baghdadilaw.co")
    || body.includes("Original credit in the supplied article: Al-Baghdadi Law Firm, with publication attributed to baghdadilaw.co.")
    || body.includes("نسبة التأليف الواردة في المقال المقدم: البغدادي للمحاماة، مع نسبة النشر إلى baghdadilaw.co.")
  ));
}

export function assignArticleProvenance(input: StoredByline & {
  contentType?: ArticleContentType;
  titleEn?: string;
  titleAr?: string;
  excerptEn?: string;
  excerptAr?: string;
  categoryEn?: string;
  categoryAr?: string;
  bodyEn?: string;
  bodyAr?: string;
  relatedServiceSlugs?: string[];
  date?: string;
  updatedAt?: string | Date | null;
}, language: "en" | "ar" = "en"): ArticleProvenance {
  const attributedBlankSignatureCommentary = /(?:التوقيع على بياض|sign(?:ing|ature).*blank)/i.test([input.titleEn, input.titleAr].filter(Boolean).join(" "))
    && [input.bodyEn, input.bodyAr].some(body => body && /(?:باشراف المحامون بغدادي|بإشراف المحامون بغدادي|under the supervision of.*baghdadi)/i.test(body) && /baghdadilaw\.co/i.test(body));
  const attributedLatentDefectArticle = hasOriginalFirmCredit(input);
  const author = attributedLatentDefectArticle ? undefined : storedArticleAuthor(input);
  const contentType = input.contentType ?? "professional-commentary";
  const text = [input.titleEn, input.titleAr, input.excerptEn, input.excerptAr, input.categoryEn, input.categoryAr, input.bodyEn, input.bodyAr].filter(Boolean).join(" ");
  const jurisdiction = inferRegion(text);
  const [applicableLaw, applicableLawAr] = regionLaw(jurisdiction, input.categoryEn || input.categoryAr || "legal guidance");
  return {
    contentType,
    ...(attributedLatentDefectArticle
      ? { ...ORIGINAL_FIRM_ARTICLE_CREDIT, primaryAuthorEntityId: BAGHDADI_LAW_CANONICAL_ENTITY_ID }
      : articleAuthorFields(author?.id ?? "", language)),
    ...(author ? { primaryAuthorType: author.type, primaryAuthorEntityId: author.entityId } : {}),
    ...articleLegalReviewFields(""),
    jurisdiction: contentType === "legal-guidance" ? jurisdiction : undefined,
    applicableLaw: contentType === "legal-guidance" ? applicableLaw : "",
    applicableLawAr: contentType === "legal-guidance" ? applicableLawAr : "",
    sources: contentType === "legal-guidance" ? sourcesForArticle(jurisdiction, input.relatedServiceSlugs) : [],
    keyLegalUpdateNote: contentType === "legal-guidance" ? "Check the cited primary sources for amendments, implementing decisions and later official guidance before acting." : "This is CounselO Legal editorial commentary. Apply any jurisdiction-specific discussion only within the scope stated in the article.",
    keyLegalUpdateNoteAr: contentType === "legal-guidance" ? "تحقق من المصادر الأولية المذكورة بشأن أي تعديلات أو قرارات تنفيذية أو إرشادات رسمية لاحقة قبل اتخاذ أي إجراء." : "هذا تعليق تحريري من كاونسلو. يُقرأ أي تحليل خاص باختصاص قضائي ضمن النطاق المبين في المقال.",
    contentMethodology: attributedLatentDefectArticle ? "The supplied article credits Al-Baghdadi Law Firm as original author and attributes its earlier publication to baghdadilaw.co. CounselO Legal publishes an editorially adapted version; this does not replace the original credit or independently verify the earlier publication." : attributedBlankSignatureCommentary ? "The supplied historical commentary retains its Al-Sanhuri quotation and bibliographic attribution, together with a supervision credit to Baghdadi lawyers and the reference baghdadilaw.co. CounselO Legal provides the present editorial adaptation. That supplied credit does not establish authorship of the quotation or a current legal review." : contentType === "legal-guidance" ? "Primary-law review plus CounselO Legal practice commentary." : "Editorial explanation and professional commentary. Check the stated jurisdiction and any cited authority before applying an observation to a case.",
    contentMethodologyAr: attributedLatentDefectArticle ? "ينسب المقال المقدم التأليف الأصلي إلى البغدادي للمحاماة والنشر السابق إلى baghdadilaw.co. تنشر كاونسلو نسخة محررة؛ ولا يستبدل ذلك نسبة التأليف الأصلية أو يثبت النشر السابق بصورة مستقلة." : attributedBlankSignatureCommentary ? "يحتفظ التعليق التاريخي المقدم باقتباس السنهوري ونسبته الببليوغرافية، وبنسبة الإشراف إلى «المحامون بغدادي» والإشارة إلى baghdadilaw.co. تقدم كاونسلو الصياغة التحريرية الحالية. لا تثبت نسبة الإشراف الواردة تأليف الاقتباس أو إجراء مراجعة قانونية راهنة." : contentType === "legal-guidance" ? "مراجعة المصادر القانونية الأولية مع تعليق عملي من كاونسلو." : "شرح تحريري وتعليق مهني. تحقّق من الاختصاص المذكور وأي مرجع مستشهد به قبل تطبيق ملاحظة على قضية محددة.",
    correctionUrl: "/contact?subject=article-correction",
  };
}

export function articleProvenanceSchema(
  provenance: ArticleProvenance,
  canonical: string,
  language: "en" | "ar",
  reviewDate?: string,
) {
  const isArabic = language === "ar";
  const byline = isArabic ? provenance.primaryAuthorNameAr : provenance.primaryAuthorName;
  return {
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${canonical}#webpage`,
      breadcrumb: { "@id": `${canonical}#breadcrumb` },
      url: canonical,
      ...(reviewDate ? {
        lastReviewed: reviewDate,
        reviewedBy: {
          "@type": "Person",
          "@id": COUNSELO_ENTITY_IDS.omar,
          name: isArabic ? REVIEWER_AR : REVIEWER,
          url: articleReviewerProfileUrl(language),
        },
      } : {}),
    },
    author: {
      "@type": provenance.primaryAuthorType ?? "Organization",
      "@id": provenance.primaryAuthorEntityId ?? COUNSELO_ENTITY_IDS.organization,
      name: provenance.primaryAuthorEntityId ? byline : COUNSELO_BRAND.en,
      ...(!provenance.primaryAuthorEntityId && byline !== COUNSELO_BRAND.en ? { alternateName: byline } : {}),
      url: new URL(provenance.primaryAuthorUrl, ENTITY_BASE_URL).href,
    },
    publisher: {
      "@type": "Organization",
      "@id": COUNSELO_ENTITY_IDS.organization,
      name: COUNSELO_BRAND.en,
      url: ENTITY_BASE_URL,
      logo: COUNSELO_LOGO,
    },
  };
}

export function articleJurisdictionLabel(region: Region, arabic = false): string {
  if (arabic) return region === "uae" ? "الإمارات العربية المتحدة" : region === "syr" ? "سوريا" : "المملكة العربية السعودية";
  return getRegionLabel(region);
}
