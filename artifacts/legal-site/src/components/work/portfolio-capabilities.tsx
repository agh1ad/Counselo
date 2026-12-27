import { Link } from "wouter";
import { ArrowLeft, ArrowRight, FilePenLine, Globe2, Landmark, Scale, type LucideIcon } from "lucide-react";
import { publicApiUrl } from "@/lib/public-api";
import type { WorkSamplePublic } from "@/lib/work-samples";
import { publicWorkDocumentPath } from "@workspace/api-zod/browser";
import { portfolioCapabilities } from "./portfolio-capabilities-data";
import { CaseDocument, CaseShowcase } from "./case-showcase";
import "./portfolio-capabilities.css";

// Each cover is a vector crop of the corresponding Arabic PDF's first page.
const covers: Record<string, { cover: string; icon: LucideIcon; en: string; ar: string }> = {
  "kawnslw-w-tkhfyd-mtalbh-amwlh-tjaryh-mn-348-mlywn-ryal-ila-584-alf-ryal":
    { cover: "defence", icon: Scale, en: "Defence", ar: "الدفاع التجاري" },
  "msandh-kawnslw-fy-qdyh-aabrh-llhdwd":
    { cover: "cross-border", icon: Globe2, en: "Cross-border", ar: "عبر الحدود" },
  "kyf-sahmt-kawnslw-fy-anjah-mlf-thkymy-kaml":
    { cover: "arbitration", icon: Landmark, en: "Arbitration", ar: "التحكيم" },
  "mnhj-kawnslw-fy-mrajah-alaqwd-altjaryh":
    { cover: "review", icon: FilePenLine, en: "Contracts", ar: "العقود" },
};

export function featuredCases(samples: WorkSamplePublic[]) {
  return portfolioCapabilities.flatMap(item => {
    const sample = samples.find(sample => sample.slug === item.slug && sample.published);
    const art = covers[item.slug];
    if (!sample || !art) return [];
    return [{
      slug: item.slug, cover: art.cover, icon: art.icon,
      en: { ...item.en, tab: art.en }, ar: { ...item.ar, tab: art.ar },
      documentPath: publicWorkDocumentPath(sample),
    }];
  });
}

export function PortfolioCapabilities({ isArabic, cases }: { isArabic: boolean; cases: ReturnType<typeof featuredCases> }) {
  const locale = isArabic ? "ar" : "en";
  const base = isArabic ? "/ar/our-work" : "/our-work";
  const Arrow = isArabic ? ArrowLeft : ArrowRight;
  return <CaseShowcase key={cases.map(item => item.slug).join("/")} isArabic={isArabic} examples={cases}
    header={
      <header className="work-heading">
        <div>
          <p className="work-kicker">{isArabic ? "ملفات مختارة" : "Selected matters"}</p>
          <h2 id="published-work-evidence-title">{isArabic ? "كيف درسنا كل قضية" : "Inside the case files"}</h2>
        </div>
        <a href="#published-work-library" className="work-archive">
          {isArabic ? "جميع الأعمال" : "All work"}<Arrow size={18} aria-hidden="true" />
        </a>
      </header>
    }
    renderCase={item => {
      const content = item[locale];
      return <>
        <article>
          <div className="work-summary">
            <div className="work-meta">{isArabic ? "دراسة قضية" : "Case study"}</div>
            <h3>{content.title}</h3>
            <p>{content.capability}</p>
          </div>
          <dl>
            <div><dt>{isArabic ? "دور فريق كاونسلو" : "Our team’s role"}</dt><dd>{content.role}</dd></div>
            <div><dt>{isArabic ? "المستندات التي درسناها" : "Documents examined"}</dt><dd>{content.documents}</dd></div>
          </dl>
          <Link href={base + "/" + item.slug} className="work-read">
            {isArabic ? "اقرأ دراسة القضية" : "Read case study"}<Arrow size={18} aria-hidden="true" />
          </Link>
        </article>
        {item.documentPath && <CaseDocument isArabic={isArabic} title={content.title} href={publicApiUrl(item.documentPath)} cover={item.cover} />}
      </>;
    }} />;
}
