import {
  getRegionalSeoRegion,
  getRegionalSeoServices,
  regionalSeoRoutePrefix,
  regionalContactPath,
  type RegionalSeoIntent,
  type Region,
} from "@workspace/api-zod/browser";
import { getLegalProblemPages, legalProblemPath } from "./legal-problem-pages";
import { saudiServiceSearch } from "./saudi-service-search";
import { saudiMatterSearch } from "./saudi-matter-search";

export type RegionalSeoMatrixRow = {
  region: Region;
  intent: RegionalSeoIntent;
  pageType: "service" | "problem" | "editorial" | "conversion";
  serviceSlug: string;
  slug: string;
  pathEn: string;
  pathAr: string;
  keywordEn: string;
  keywordAr: string;
  keywordVariantsEn: string[];
  keywordVariantsAr: string[];
  contentBrief: string;
  publishStatus: "live" | "planned" | "funnel";
};

const regionKeywordModifier = {
  sa: { en: "Saudi Arabia", ar: "السعودية" },
  syr: { en: "Syria", ar: "سوريا" },
  uae: { en: "UAE", ar: "الإمارات" },
} as const;

function serviceRows(region: Region): RegionalSeoMatrixRow[] {
  const profile = getRegionalSeoRegion(region);
  const modifier = regionKeywordModifier[region];
  return getRegionalSeoServices(region).flatMap<RegionalSeoMatrixRow>((service) => {
    const pathEn = `${regionalSeoRoutePrefix(region)}/services/${service.slug}`;
    const pathAr = `${regionalSeoRoutePrefix(region, "ar")}/services/${service.slug}`;
    if (region === "sa") {
      const en = saudiServiceSearch(service.slug, "en");
      const ar = saudiServiceSearch(service.slug, "ar");
      if (!en || !ar) throw new Error(`Missing Saudi practice search brief: ${service.slug}`);
      const subject = {
        region, serviceSlug: service.slug, slug: service.slug,
        keywordEn: en.searches[0], keywordAr: ar.searches[0],
        keywordVariantsEn: en.searches.slice(1), keywordVariantsAr: ar.searches.slice(1),
      };
      return [
        { ...subject, pathEn, pathAr, intent: "service" as const, pageType: "service" as const,
          publishStatus: "live" as const, contentBrief: en.description },
        { ...subject, intent: "conversion" as const, pageType: "conversion" as const, publishStatus: "funnel" as const,
          pathEn: `${regionalContactPath("sa", "en")}&service=${service.slug}`, pathAr: `${regionalContactPath("sa", "ar")}&service=${service.slug}`,
          contentBrief: "Attribute contact, WhatsApp and email enquiries to the originating Saudi practice or matter. The canonical service owns the search intent." },
      ];
    }
    return [
      {
        region,
        intent: "service" as const,
        pageType: "service" as const,
        serviceSlug: service.slug,
        slug: service.slug,
        pathEn,
        pathAr,
        keywordEn: service.kind === "priority-intake" ? `urgent legal assistance ${modifier.en}` : `${service.titleEn} lawyer in ${modifier.en}`,
        keywordAr: `${service.titleAr} في ${modifier.ar}`,
        keywordVariantsEn: service.kind === "priority-intake" ? [
          `urgent statement of claim ${modifier.en}`, `urgent contract review ${modifier.en}`, `urgent legal memorandum ${modifier.en}`,
        ] : [
          `${service.titleEn} legal advice ${modifier.en}`,
          `online ${service.titleEn} consultation ${modifier.en}`,
          `${service.titleEn} lawyer near me`,
        ],
        keywordVariantsAr: service.kind === "priority-intake" ? [
          `إعداد لائحة دعوى عاجلة ${modifier.ar}`, `تدقيق عقد عاجل ${modifier.ar}`, `كتابة مذكرة عاجلة ${modifier.ar}`,
        ] : [
          `استشارة ${service.titleAr} ${modifier.ar}`,
          `محامي ${service.titleAr} أونلاين`,
          `محامي ${service.titleAr} قريب مني`,
        ],
        contentBrief: service.kind === "priority-intake" ? "Explain legal memoranda, statements of claim and existing contract or agreement review based on client documents; new contracts and court representation require separately agreed work with the same team. Urgent document fees reflect the scope and deadline; standard online consultations use the published subject fee. Preserve the 3-hour document delivery target after acceptance, complete documents and payment, and Saturday through Thursday intake with no Friday cases." : `Build the ${service.titleEn} service landing page for ${profile.countryEn}, including local legal basis, scope, documents, FAQs, proof, related services, and consultation CTA.`,
        publishStatus: service.kind === "priority-intake" ? "planned" as const : "live" as const,
      },
      {
        region,
        intent: "conversion" as const,
        pageType: "conversion" as const,
        serviceSlug: service.slug,
        slug: service.slug,
        pathEn: `${regionalContactPath(region, "en")}&service=${service.slug}`,
        pathAr: `${regionalContactPath(region, "ar")}&service=${service.slug}`,
        keywordEn: `${service.titleEn} legal consultation ${modifier.en}`,
        keywordAr: `استشارة ${service.titleAr} ${modifier.ar}`,
        keywordVariantsEn: [`${service.titleEn} consultation cost ${modifier.en}`, `urgent ${service.titleEn} lawyer ${modifier.en}`],
        keywordVariantsAr: [`تكلفة استشارة ${service.titleAr} ${modifier.ar}`, `محامي ${service.titleAr} عاجل ${modifier.ar}`],
        contentBrief: "Track consultation CTA, WhatsApp click, email click, phone click, selected service context, and source route.",
        publishStatus: "funnel" as const,
      },
    ];
  });
}

function problemRows(region: Region): RegionalSeoMatrixRow[] {
  const modifier = regionKeywordModifier[region];
  return getLegalProblemPages(region).map((page) => {
    const matterEn = saudiMatterSearch(region, page.parentServiceSlug, page.slug, "en");
    const matterAr = saudiMatterSearch(region, page.parentServiceSlug, page.slug, "ar");
    return {
      region,
      intent: "problem" as const,
      pageType: "problem" as const,
      serviceSlug: page.parentServiceSlug,
      slug: page.slug,
      pathEn: legalProblemPath(region, "en", page.parentServiceSlug, page.slug),
      pathAr: legalProblemPath(region, "ar", page.parentServiceSlug, page.slug),
      keywordEn: matterEn?.label ?? (region === "sa" ? page.searchVariantsEn[0] : `${page.titleEn} lawyer ${modifier.en}`),
      keywordAr: matterAr?.label ?? (region === "sa" ? page.searchVariantsAr[0] : `${page.titleAr} محامي ${modifier.ar}`),
      keywordVariantsEn: matterEn ? [matterEn.label, ...(matterEn.question ? [matterEn.question] : page.searchVariantsEn.slice(1))] : page.searchVariantsEn,
      keywordVariantsAr: matterAr ? [matterAr.label, ...(matterAr.question ? [matterAr.question] : page.searchVariantsAr.slice(1))] : page.searchVariantsAr,
      contentBrief: matterEn?.intro ?? `Answer the specific ${page.titleEn} problem in ${modifier.en}: facts, documents, process, jurisdiction limits, expected deliverables, FAQs, related service, and consultation CTA.`,
      publishStatus: "live" as const,
    };
  });
}

export function getRegionalSeoMatrix(region?: Region): RegionalSeoMatrixRow[] {
  const regions: Region[] = region ? [region] : ["sa", "syr", "uae"];
  return regions.flatMap((entry) => [...serviceRows(entry), ...problemRows(entry)]);
}

export function getRegionalSeoMatrixSummary(region?: Region) {
  const rows = getRegionalSeoMatrix(region);
  return {
    regions: [...new Set(rows.map((row) => row.region))],
    totalRows: rows.length,
    serviceRows: rows.filter((row) => row.intent === "service").length,
    problemRows: rows.filter((row) => row.intent === "problem").length,
    conversionRows: rows.filter((row) => row.intent === "conversion").length,
    englishUrls: rows.length,
    arabicUrls: rows.length,
  };
}
