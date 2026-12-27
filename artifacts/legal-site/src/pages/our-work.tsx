import { SiteBreadcrumbs } from "@/components/seo/site-breadcrumbs";
import {
  breadcrumbSchema, publicationTrail, COUNSELO_CONTACT_PATHS,
  COUNSELO_ENTITY_IDS, PORTFOLIO_PAGE_COPY, WORK_CONTEXT,
} from "@workspace/api-zod/browser";
import { useState } from "react";
import { readingSearchKey } from "@/lib/article-reading";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowRight, ChevronDown, FileText, Search } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { SEOHead } from "@/components/seo/SEOHead";
import { type WorkSamplePublic, documentLanguageLabel, formatWorkDate, localized, workSamplePath } from "@/lib/work-samples";
import { fetchPublicJson } from "@/lib/public-api";
import { ContentRecovery } from "@/components/content/content-recovery";
import { countPublishedPortfolio, COUNSELO_SERVICE_COUNTRY_COUNT, COUNSELO_SERVICE_LANGUAGE_COUNT } from "@/lib/portfolio-facts";
import { ChapterImage } from "@/components/home/chapter-navigation";
import "@/components/home/chapters.css";
import { PortfolioCapabilities, featuredCases } from "@/components/work/portfolio-capabilities";
import "./our-work.css";

const pageSize = 8;
const jurisdictions = [
  { en: "All", ar: "الكل", match: /.*/ },
  { en: "Saudi Arabia", ar: "السعودية", match: /Saudi Arabia/i },
  { en: "Syria", ar: "سوريا", match: /Syria/i },
  { en: "UAE", ar: "الإمارات", match: /United Arab Emirates|UAE/i },
  { en: "Cross-border", ar: "عبر الحدود", match: /cross-border| and /i },
];

declare global {
  interface Window {
    __SSR_WORK_SAMPLES__?: WorkSamplePublic[];
  }
}

export default function OurWork() {
  const [filter, setFilter] = useState(0);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const { lang, isRTL } = useLanguage();
  const { data: samples = [], isLoading, isError, isFetching, refetch } = useQuery<WorkSamplePublic[]>({
    queryKey: ["work-samples"],
    queryFn: () => fetchPublicJson<WorkSamplePublic[]>("/api/work"),
    initialData: () =>
      typeof window !== "undefined"
        ? window.__SSR_WORK_SAMPLES__
        : undefined,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  const ar = lang === "ar";
  const workBasePath = ar ? "/ar/our-work" : "/our-work";
  const visibleSamples = samples.filter(sample => sample.published && (ar ? sample.titleAr : sample.titleEn));
  const cases = featuredCases(visibleSamples);
  const showCases = isLoading || cases.length > 0;
  const count = isLoading || (isError && !samples.length) ? undefined : countPublishedPortfolio(visibleSamples);
  const Arrow = ar ? ArrowLeft : ArrowRight;
  const Back = ar ? ArrowRight : ArrowLeft;
  const term = readingSearchKey(search);
  const matchingSamples = visibleSamples.filter(sample => jurisdictions[filter].match.test(sample.jurisdictionEn) &&
    readingSearchKey(`${sample.titleEn} ${sample.titleAr} ${sample.workTypeEn} ${sample.workTypeAr} ${sample.jurisdictionEn} ${sample.jurisdictionAr}`).includes(term));
  const pages = Math.ceil(matchingSamples.length / pageSize);
  const current = Math.max(0, Math.min(page, pages - 1));
  function changePage(next: number) {
    setPage(next);
    const library = document.getElementById("published-work-library");
    if (library && library.getBoundingClientRect().top < 80) library.scrollIntoView();
  }
  const ui = PORTFOLIO_PAGE_COPY[lang];

  const trail = publicationTrail(lang, "work");
  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `https://counselo-legal.com${workBasePath}#webpage`,
      breadcrumb: { "@id": `https://counselo-legal.com${workBasePath}#breadcrumb` },
      name: ui.collectionName,
      description: ui.intro,
      url: `https://counselo-legal.com${workBasePath}`,
      inLanguage: ar ? "ar" : "en",
      isPartOf: { "@id": COUNSELO_ENTITY_IDS.website },
      about: { "@id": COUNSELO_ENTITY_IDS.organization },
      publisher: { "@id": COUNSELO_ENTITY_IDS.organization },
      mainEntity: { "@id": `https://counselo-legal.com${workBasePath}#work-list` },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "@id": `https://counselo-legal.com${workBasePath}#work-list`,
      numberOfItems: matchingSamples.length,
      itemListElement: matchingSamples.map((sample, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: localized(sample.titleEn, sample.titleAr, lang),
        url: `https://counselo-legal.com${workSamplePath(sample, ar)}`,
      })),
    },
    breadcrumbSchema(trail),
  ];

  return (
    <div className="legal-portfolio-page chapters" dir={isRTL ? "rtl" : "ltr"}>
      <SEOHead
        title={ui.seoTitle}
        description={ui.seoDescription}
        canonical={workBasePath}
        noRegionPrefix
        sharedLanguageAlternates={{ en: "/our-work", ar: "/ar/our-work" }}
        contentLanguage={lang}
        keywords={ui.seoKeywords}
        schema={schemas}
      />

      <section id="work-overview" className="chapter opening" aria-labelledby="portfolio-title">
        <img className="chapter-image" alt="" width="1672" height="941" fetchPriority="high"
          src="/images/optimized/work-folios-1672.webp"
          srcSet="/images/optimized/work-folios-860.webp 860w, /images/optimized/work-folios-1672.webp 1672w"
          sizes="(max-width: 700px) 100vw, max(100vw, 165svh)" />
        <div className="portfolio-shell">
          <SiteBreadcrumbs trail={trail} lang={lang} />
          <div className="portfolio-copy">
            <h1 id="portfolio-title">{ar ? "أعمالنا القانونية\nودراسات القضايا" : "Our legal work\nand case studies"}</h1>
            <p>{ar
              ? "من مراجعة بنود العقود إلى التحكيم في نزاعات المقاولات، اطّلع على المستندات التي درسناها وكيف بنينا حججنا القانونية."
              : "From contract reviews to construction disputes, see the documents our lawyers examined and how the evidence shaped each case."}</p>
            <div className="portfolio-actions">
              <a href="#published-work-library" className="portfolio-button">{ar ? "تصفّح جميع الأعمال" : "Browse all work"}<Arrow size={18} aria-hidden="true" /></a>
              <Link href={ar ? "/ar/legal-library" : "/legal-library"}>{ar ? "المكتبة القانونية" : "Legal Library"}<Arrow size={17} aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="opening-base">
            <dl className="portfolio-stats">
              <div><dt>{ar ? "عمل منشور" : "Published works"}</dt><dd>{count?.toLocaleString(lang) ?? "—"}</dd></div>
              <div><dt>{ar ? "دول نخدمها" : "Countries served"}</dt><dd>{COUNSELO_SERVICE_COUNTRY_COUNT.toLocaleString(lang)}</dd></div>
              <div><dt>{ar ? "لغات الخدمة" : "Service languages"}</dt><dd>{COUNSELO_SERVICE_LANGUAGE_COUNT.toLocaleString(lang)}</dd></div>
            </dl>
            {showCases && <a className="chapter-scroll" href="#featured-work">
              <ArrowDown aria-hidden="true" />{ar ? "ملفات مختارة" : "Selected matters"}
            </a>}
          </div>
        </div>
      </section>

      {showCases && <div id="featured-work" className="chapter matters-chapter">
        {isLoading ? <p className="portfolio-shell" role="status">{ar ? "جارٍ تحميل ملفات القضايا…" : "Loading case files…"}</p> :
          <PortfolioCapabilities isArabic={ar} cases={cases} />}
      </div>}

      <section id="published-work-library" className="chapter portfolio-library" aria-labelledby="work-library-title">
        <div className="portfolio-shell">
          <header>
            <div>
              <p className="work-kicker">{ar ? "سجل أعمال كاونسلو" : "CounselO archive"}</p>
              <h2 id="work-library-title">{ar ? "جميع الأعمال المنشورة" : "All published work"}</h2>
            </div>
            <label className="portfolio-search">
              <Search size={20} aria-hidden="true" /><span className="sr-only">{ui.searchLabel}</span>
              <input id="work-search" type="search" value={search} placeholder={ar ? "الموضوع أو الدولة أو نوع المستند" : "Topic, country or document type"}
                onChange={event => { setSearch(event.target.value); setPage(0); }} />
            </label>
          </header>
          <div className="portfolio-filters" role="group" aria-label={ar ? "نطاق العمل" : "Filter by jurisdiction"}>
            {jurisdictions.map((item, index) =>
              <button key={item.en} type="button" aria-pressed={filter === index} onClick={() => { setFilter(index); setPage(0); }}>{item[lang]}</button>)}
          </div>
          {isError && <ContentRecovery isArabic={ar} retry={() => { void refetch(); }} retrying={isFetching} />}
          {isLoading ? <p role="status">{ar ? "جارٍ تحميل الأعمال…" : "Loading published work…"}</p> :
            !visibleSamples.length ? (!isError && <p>{ui.empty}</p>) : !matchingSamples.length ?
              <div className="portfolio-empty">
                <p role="status">{ar ? "لا توجد أعمال تطابق اختيارك." : "No published work matches your selection."}</p>
                <button type="button" onClick={() => { setFilter(0); setSearch(""); setPage(0); }}>{ar ? "عرض الكل" : "Show all work"}</button>
              </div> : <>
              <div className="portfolio-list" key={current}>
                {matchingSamples.map((sample, index) => {
                  const title = localized(sample.titleEn, sample.titleAr, lang);
                  const jurisdiction = localized(sample.jurisdictionEn, sample.jurisdictionAr, lang);
                  const member = WORK_CONTEXT[sample.slug]?.creator === "baghdadi-law";
                  return <article key={sample.slug} hidden={Math.floor(index / pageSize) !== current}>
                    <Link href={workSamplePath(sample, ar)} className="portfolio-entry">
                      <FileText aria-hidden="true" strokeWidth={1.5} size={25} />
                      <div>
                        <span>{jurisdiction.split(/[,،]/)[0]}<i aria-hidden="true" />{formatWorkDate(sample.date, lang)}</span>
                        <h3>{title}</h3>
                      </div>
                      <Arrow size={20} aria-hidden="true" />
                    </Link>
                    <details>
                      <summary aria-label={(ar ? "تفاصيل " : "Details for ") + title}><ChevronDown size={19} aria-hidden="true" /></summary>
                      <div>
                        <strong>{localized(sample.workTypeEn, sample.workTypeAr, lang)} · {jurisdiction}</strong>
                        <p>{localized(sample.summaryEn, sample.summaryAr, lang)}</p>
                        <p>{ui.preparedBy}{member ? ui.memberOfficeAttribution : ui.teamAttribution} · {ui.docLanguage} {documentLanguageLabel(sample.documentLanguage, lang)}</p>
                        <Link href={workSamplePath(sample, ar)}>{ui.view}<Arrow size={16} aria-hidden="true" /></Link>
                      </div>
                    </details>
                  </article>;
                })}
              </div>
              <div className="portfolio-pagination">
                <p role="status">{(current * pageSize + 1).toLocaleString(lang)}–{Math.min((current + 1) * pageSize, matchingSamples.length).toLocaleString(lang)} {ar ? "من" : "of"} {matchingSamples.length.toLocaleString(lang)} {ui.countLabel}</p>
                {pages > 1 && <div>
                  <button type="button" aria-label={ar ? "الصفحة السابقة" : "Previous page"} disabled={current === 0} onClick={() => changePage(current - 1)}><Back size={19} /></button>
                  <select aria-label={ar ? "اختر صفحة" : "Choose page"} value={current} onChange={event => changePage(Number(event.target.value))}>
                    {Array.from({ length: pages }, (_, i) => <option key={i} value={i}>{(i + 1).toLocaleString(lang)} / {pages.toLocaleString(lang)}</option>)}
                  </select>
                  <button type="button" aria-label={ar ? "الصفحة التالية" : "Next page"} disabled={current + 1 === pages} onClick={() => changePage(current + 1)}><Arrow size={19} /></button>
                </div>}
              </div>
            </>}
        </div>
      </section>

      <section id="work-contact" className="chapter portfolio-contact" aria-labelledby="portfolio-contact-title">
        <ChapterImage scene="pen" />
        <div className="portfolio-shell portfolio-copy">
          <p className="work-kicker">{ar ? "تواصل مع فريقنا" : "Contact our team"}</p>
          <h2 id="portfolio-contact-title">{ar ? "هل تواجه مسألة مشابهة؟" : "Facing a similar issue?"}</h2>
          <p>{ar ? "أخبرنا بما حدث، والدولة المعنية، وأي مواعيد قريبة. سنوضح لك المستندات اللازمة والخطوات التالية." : "Tell us what happened, where the matter arose and any deadlines you face. We’ll explain which documents to gather and what to do next."}</p>
          <div className="portfolio-actions">
            <Link href={COUNSELO_CONTACT_PATHS[lang]} className="portfolio-button">{ui.cta}<Arrow size={18} aria-hidden="true" /></Link>
            <a href="#work-overview">{ar ? "العودة إلى البداية" : "Back to top"}<ArrowDown className="rotate-180" size={17} aria-hidden="true" /></a>
          </div>
        </div>
      </section>
    </div>
  );
}
