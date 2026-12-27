import { SiteBreadcrumbs } from "@/components/seo/site-breadcrumbs";
import { breadcrumbSchema, publicationTrail } from "@workspace/api-zod/browser";
import { regionalContactPath, COUNSELO_CONTACT_PATHS } from "@workspace/api-zod/browser";
import { Link, Redirect, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowRight, Calendar, ExternalLink, LockKeyhole, MapPin, Plus } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { workJurisdictionRegion } from "@/lib/work-jurisdiction";
import { SEOHead } from "@/components/seo/SEOHead";
import { type WorkSamplePublic, documentLanguageLabel, formatWorkDate, localized } from "@/lib/work-samples";
import { fetchPublicJson, publicApiUrl, isMissingPublicContent } from "@/lib/public-api";
import { CaseDocumentPanel } from "@/components/work/case-document";
import { CaseContents, CaseText } from "@/components/work/case-contents";
import { formatArticleDate } from "@/lib/article-reading";
import "./work-sample.css";
import { ContentRecovery } from "@/components/content/content-recovery";
import { ARTICLE_LINK_LABELS, blogPath, workAttachmentPath, publicWorkDocumentTextPath, WORK_CONTEXT, WORK_PUBLICATION_COPY, SAUDI_PUBLICATION_CONTACT, WORK_READER_GUIDANCE, workModifiedAt, COUNSELO_ENTITY_IDS, getServiceDefinition, getServicesForRegion } from "@workspace/api-zod/browser";

declare global {
  interface Window {
    // Injected by the server in og-pages.ts buildDynamicWorkHtml so the
    // React query has data immediately without a loading flash.
    __SSR_WORK__?: WorkSamplePublic;
  }
}

export default function WorkSample() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { lang, isRTL } = useLanguage();
  const { data: sample, isLoading, isError, error, isFetching, refetch } = useQuery<WorkSamplePublic>({
    queryKey: ["work-sample", slug],
    queryFn: () => fetchPublicJson<WorkSamplePublic>(`/api/work/${encodeURIComponent(slug)}`),
    // Use server-injected data (window.__SSR_WORK__) as the initial value so
    // the page renders instantly on first load without a loading flash.
    initialData: () => {
      if (
        typeof window !== "undefined" &&
        window.__SSR_WORK__ &&
        window.__SSR_WORK__.slug === slug
      ) {
        return window.__SSR_WORK__;
      }
      // Discovery cards omit the case detail fields and cannot stand in for
      // the complete work record while the detail endpoint is unavailable.
      return undefined;
    },
    staleTime: 0,
    refetchOnMount: "always",
    retry: false,
  });

  const ar = lang === "ar";
  const workBasePath = ar ? "/ar/our-work" : "/our-work";
  const ui = WORK_PUBLICATION_COPY[lang];

  if (isLoading) return <div className="case-file-page" dir={ar ? "rtl" : "ltr"}>
    <div className="case-cover case-loading" role="status"><div className="case-shell">{ar ? "جارٍ تحميل الملف…" : "Loading case file…"}</div></div>
  </div>;
  if (isError && !isMissingPublicContent(error) && !sample) return <ContentRecovery isArabic={ar} retry={() => { void refetch(); }} retrying={isFetching} backHref={workBasePath} backLabel={ui.back} />;
  if (isMissingPublicContent(error) || !sample) return <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4"><h1 className="text-2xl font-serif font-bold">{ui.notFound}</h1><Link href={workBasePath} className="text-primary hover:underline">{ui.back}</Link></div>;
  if (ar && !sample.titleAr) return <Redirect to={`/our-work/${sample.slug}`} replace />;
  if (!ar && !sample.titleEn) return <Redirect to={`/ar/our-work/${sample.slug}`} replace />;

  const title = localized(sample.titleEn, sample.titleAr, lang);
  const summary = localized(sample.summaryEn, sample.summaryAr, lang);
  const workType = localized(sample.workTypeEn, sample.workTypeAr, lang);
  const jurisdiction = localized(sample.jurisdictionEn, sample.jurisdictionAr, lang);
  const context = WORK_CONTEXT[sample.slug];
  const region = context ? context.region : workJurisdictionRegion(sample.jurisdictionEn, sample.jurisdictionAr);
  const enquiry = region === "sa" ? SAUDI_PUBLICATION_CONTACT[lang] : ui;
  const modifiedAt = workModifiedAt(sample.slug, sample.updatedAt, sample.date);
  const creator = context?.creator === "baghdadi-law"
    ? { "@type": "LegalService", "@id": COUNSELO_ENTITY_IDS.alBaghdadiOffice, name: "Baghdadi Law", alternateName: "البغدادي للمحاماة" }
    : { "@type": "Organization", "@id": COUNSELO_ENTITY_IDS.organization, name: "CounselO Legal", alternateName: "كاونسلو" };
  const regionPrefix = `${region ? `/${region}` : ""}${ar ? "/ar" : ""}`;
  const contactPath = region ? regionalContactPath(region, lang) : COUNSELO_CONTACT_PATHS[lang];
  const clientType = localized(sample.clientTypeEn, sample.clientTypeAr, lang);
  const challenge = localized(sample.challengeEn, sample.challengeAr, lang);
  const approach = localized(sample.approachEn, sample.approachAr, lang);
  const outcome = localized(sample.outcomeEn, sample.outcomeAr, lang);
  const seoTitle = localized(sample.seoTitleEn, sample.seoTitleAr, lang) || title;
  const seoDescription = localized(sample.seoDescriptionEn, sample.seoDescriptionAr, lang) || summary;
  const fileUrl = publicApiUrl(workAttachmentPath(sample));
  const textPath = publicWorkDocumentTextPath(sample);
  const canonicalPath = `${workBasePath}/${sample.slug}`;
  const canonical = `https://counselo-legal.com${canonicalPath}`;
  const validServiceSlugs = new Set(region ? getServicesForRegion(region).map((service) => service.slug) : []);
  const relatedServiceSlugs = (context?.relatedServiceSlugs ?? sample.relatedServiceSlugs ?? [])
    .filter((serviceSlug) => validServiceSlugs.has(serviceSlug))
    .slice(0, 2);
  const relatedServices = region ? relatedServiceSlugs.flatMap(slug => getServiceDefinition(slug, region) ?? []) : [];
  const relatedService = relatedServices[0];
  const saudiReading = region === "sa" ? [
    ...relatedServices.map(service => ({ href: `${regionPrefix}/services/${service.slug}`, text: localized(service.titleEn, service.titleAr, lang) })),
    ...(context?.relatedBlogSlugs ?? []).flatMap(slug => ARTICLE_LINK_LABELS[slug] ? [{ href: blogPath(slug, lang), text: ARTICLE_LINK_LABELS[slug][lang] }] : []),
    ...(context?.relatedWorkSlugs ?? []).flatMap(slug => {
      const work = WORK_CONTEXT[slug];
      return work ? [{ href: `${workBasePath}/${slug}`, text: localized(work.titleEn, work.titleAr, lang) }] : [];
    }),
  ] : [];
  const schema = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": `${canonical}#work-sample`,
    mainEntityOfPage: { "@type": "WebPage", "@id": `${canonical}#webpage`, breadcrumb: { "@id": `${canonical}#breadcrumb` } },
    name: title,
    headline: title,
    description: seoDescription,
    url: canonical,
    dateCreated: sample.date,
    dateModified: modifiedAt,
    inLanguage: lang,
    genre: ["Legal case study", workType].filter(Boolean),
    contentLocation: jurisdiction,
    isAccessibleForFree: true,
    conditionsOfAccess: ar
      ? "دراسة مهنية منقحة منشورة مع حماية سرية العملاء"
      : "Published redacted professional case study with client confidentiality protected",
    about: relatedService
      ? { "@type": "Service", name: localized(relatedService.titleEn, relatedService.titleAr, lang), url: `https://counselo-legal.com${regionPrefix}/services/${relatedService.slug}` }
      : { "@type": "Thing", name: jurisdiction },
    keywords: [workType, jurisdiction, relatedService && localized(relatedService.titleEn, relatedService.titleAr, lang), "legal case study"].filter(Boolean),
    creator,
    copyrightHolder: creator,
    publisher: { "@id": COUNSELO_ENTITY_IDS.organization },
    isPartOf: { "@id": `https://counselo-legal.com${workBasePath}#webpage` },
    encoding: sample.hasFile ? {
      "@type": "MediaObject",
      name: title,
      contentUrl: new URL(fileUrl, "https://counselo-legal.com").href,
      encodingFormat: sample.fileMimeType,
      inLanguage: sample.documentLanguage,
      dateModified: sample.documentEditionPublishedAt,
      creator: { "@id": creator["@id"] },
      publisher: { "@id": COUNSELO_ENTITY_IDS.organization },
    } : undefined,
  };
  const trail = publicationTrail(lang, "work", { name: title, path: canonicalPath });

  const Arrow = ar ? ArrowLeft : ArrowRight;
  const overview = ar ? "نظرة عامة" : "Overview";
  const sections = [
    { id: "case-matter", label: ar ? "المسألة" : "The matter", heading: ui.matter, value: challenge },
    { id: "case-approach", label: ar ? "منهجنا" : "Our approach", heading: ui.approach, value: approach },
    { id: "case-results", label: ui.outcome, heading: ui.outcome, value: outcome },
  ].filter(section => section.value);
  const guidance = WORK_READER_GUIDANCE[sample.slug]?.[lang] ?? [];
  const facts = [
    [ar ? "نوع العمل" : "Work type", workType],
    [ui.clientType, clientType],
    [ui.jurisdiction, jurisdiction],
    ...(sample.hasFile ? [[ui.documentLanguage, documentLanguageLabel(sample.documentLanguage, lang)]] : []),
  ].filter(([, value]) => value);
  const isPdf = sample.fileMimeType === "application/pdf";
  const kind = sample.featured ? (ar ? "عمل مميز" : "Featured work")
    : /guide/i.test(sample.workTypeEn) ? (ar ? "دليل قانوني" : "Legal guide")
    : /legal opinion/i.test(sample.workTypeEn) ? (ar ? "رأي قانوني" : "Legal opinion")
    : (ar ? "دراسة قضية" : "Case study");

  return (
    <div key={sample.slug} id="case-top" className="case-file-page" dir={isRTL ? "rtl" : "ltr"}>
      <SEOHead title={seoTitle} description={seoDescription} canonical={canonicalPath} noRegionPrefix contentLanguage={lang} sharedLanguageAlternates={sample.titleEn && sample.titleAr ? { en: `/our-work/${sample.slug}`, ar: `/ar/our-work/${sample.slug}` } : undefined} keywords={`${workType}, ${jurisdiction}, ${ar ? "أعمال فريق كاونسلو, دراسات قضايا, صياغة قانونية" : "CounselO legal team work, case studies, legal drafting"}`} schema={schema} extraSchemas={[breadcrumbSchema(trail)]} ogType="article" articlePublishedTime={sample.date} articleModifiedTime={modifiedAt} />
      <header className="case-cover">
        <img className="case-cover__image" alt="" width="1672" height="941" fetchPriority="high"
          src="/images/optimized/case-contract-1672.webp"
          srcSet="/images/optimized/case-contract-860.webp 860w, /images/optimized/case-contract-1672.webp 1672w"
          sizes="(max-width: 720px) 100vw, 82vw" />
        <div className="case-shell">
          <SiteBreadcrumbs trail={trail} lang={lang} />
          <div className="case-cover__copy">
            <p className="case-label">{kind}</p>
            <h1 className={title.length > 79 ? "case-title-long" : undefined}>{title}</h1>
            <div className="case-byline">
              {jurisdiction && <span><MapPin size={18} aria-hidden="true" />{jurisdiction.split(/[,،]/)[0]}</span>}
              {sample.date && <span><Calendar size={17} aria-hidden="true" /><time dateTime={sample.date}>{formatWorkDate(sample.date, lang)}</time></span>}
            </div>
            <div className="case-actions">
              <a className="case-button" href="#case-overview">{ar ? "اقرأ الدراسة" : "Read the study"}<ArrowDown size={18} aria-hidden="true" /></a>
              {sample.hasFile && <a href={fileUrl} className="case-link" target="_blank" rel="noopener noreferrer">
                {isPdf ? (ar ? "افتح ملف PDF" : "Open PDF") : ui.open}<ExternalLink size={16} aria-hidden="true" />
              </a>}
            </div>
          </div>
        </div>
      </header>

      <div className="case-study">
        <CaseContents isArabic={ar} links={[{ id: "case-overview", label: overview }, ...sections]} />

        <div className={"case-shell case-layout" + (sample.hasFile ? "" : " case-layout--text")}>
          <section id="case-overview" className="case-intro" aria-labelledby="case-overview-title">
            <h2 id="case-overview-title">{ar ? "ملخص الدراسة" : "Case overview"}</h2>
            {summary && <CaseText text={summary} />}
            <dl className="case-facts">
              {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
          </section>

          {sample.hasFile && <CaseDocumentPanel key={fileUrl} sample={sample} fileUrl={fileUrl} textPath={textPath} lang={lang} title={title} />}

          <div className="case-analysis">
            {sections.map(({ id, heading, value }, index) =>
              <section id={id} key={id} aria-labelledby={id + "-title"} className="case-section">
                <h2 id={id + "-title"}><span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>{heading}</h2>
                <CaseText text={value} />
              </section>
            )}
            {context?.evidenceNote && <section aria-labelledby="work-evidence-heading" className="case-note">
              <h2 id="work-evidence-heading">{ui.resultContext}</h2>
              <p>{context.evidenceNote[lang]}</p>
            </section>}

            <div className="case-credit">
              <p><strong>{ui.preparedBy}</strong> {context?.creator === "baghdadi-law" ? <><a href={ar ? "https://www.baghdadilaw.co/ar/who-we-are" : "https://www.baghdadilaw.co/who-we-are"}>{ar ? "البغدادي للمحاماة" : "Baghdadi Law"}</a> — {ui.memberOffice}</> : ui.teamName}</p>
              <p><strong>{ui.publishedBy}</strong> {ui.publisherName}</p>
              {context && modifiedAt && <p><strong>{ar ? "آخر تحديث" : "Content updated"}</strong> <time dateTime={modifiedAt}>{formatArticleDate(modifiedAt, lang)}</time></p>}
            </div>
            <div className="case-privacy"><LockKeyhole size={19} aria-hidden="true" />
              <p><strong>{ui.privacy}</strong> {ui.privacyText}</p>
            </div>
            {guidance.length > 0 && <section className="case-guidance" aria-labelledby="case-guidance-title">
              <h2 id="case-guidance-title">{ar ? "أسئلة حول الدراسة" : "Questions about this case"}</h2>
              {guidance.map(answer => <details key={answer.q}>
                <summary>{answer.q}<Plus size={19} aria-hidden="true" /></summary>
                <p>{answer.a}</p>
              </details>)}
            </section>}
            {saudiReading.length > 0 && <nav className="case-reading" aria-labelledby="work-reading-heading">
              <h2 id="work-reading-heading">{ar ? "خدمات وقراءات مرتبطة بالقضية" : "Services and reading for this case"}</h2>
              <ul>{saudiReading.map(link => <li key={link.href}><Link href={link.href}>{link.text}<Arrow size={18} aria-hidden="true" /></Link></li>)}</ul>
            </nav>}
          </div>
        </div>
      </div>

      <section className="case-contact" aria-labelledby="case-contact-title">
        <img alt="" width="1672" height="941" src="/images/optimized/home-library-1672.webp" loading="lazy"
          srcSet="/images/optimized/home-library-860.webp 860w, /images/optimized/home-library-1672.webp 1672w" sizes="100vw" />
        <div className="case-shell">
          <h2 id="case-contact-title">{enquiry.ctaTitle}</h2>
          <p>{enquiry.ctaText}</p>
          <div className="case-actions">
            <Link href={contactPath} className="case-button">{enquiry.cta}<Arrow size={18} aria-hidden="true" /></Link>
            <Link href={workBasePath} className="case-link">{ui.back}<Arrow size={17} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
