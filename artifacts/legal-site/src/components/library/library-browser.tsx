import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ChevronDown, Search, X } from "lucide-react";
import { Link } from "wouter";
import { publicationTrail } from "@workspace/api-zod/browser";
import { createLibraryCatalog, DEFAULT_LIBRARY_FILTERS, filterLibraryCatalog, LIBRARY_COUNTRIES, libraryTopicOptions, type LibraryFilters, type LibraryPost } from "@/lib/library-catalog";
import type { WorkSamplePublic } from "@/lib/work-samples";
import { libraryContent } from "./library-content";
import { LibraryCollection } from "./library-collection";
import { PublicationCover } from "./publication-cover";

type Feed<T> = { data?: T[]; isLoading: boolean; isError: boolean; refetch: () => unknown };

export function LibraryBrowser({ lang, posts, samples }: {
  lang: "en" | "ar"; posts: Feed<LibraryPost>; samples?: Feed<WorkSamplePublic>;
}) {
  const journal = !samples;
  const ar = lang === "ar";
  const c = libraryContent[lang];
  const [filters, setFilters] = useState<LibraryFilters>(DEFAULT_LIBRARY_FILTERS);
  const articleHeading = useRef<HTMLHeadingElement>(null);
  const workHeading = useRef<HTMLHeadingElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const catalog = useMemo(() => createLibraryCatalog(posts.data ?? [], samples?.data ?? [], lang), [posts.data, samples?.data, lang]);
  const topics = useMemo(() => libraryTopicOptions(catalog, lang), [catalog, lang]);
  const matches = useMemo(() => filterLibraryCatalog(catalog, filters, lang), [catalog, filters, lang]);
  const articles = matches.filter(item => item.kind === "article");
  const works = matches.filter(item => item.kind === "work");
  const filtered = filters.query !== "" || filters.region !== "all" || filters.topic !== "all";
  const update = (patch: Partial<LibraryFilters>) => setFilters(current => ({ ...current, ...patch }));
  const inputId = journal ? "article-search" : "library-query";
  const reset = () => {
    setFilters(DEFAULT_LIBRARY_FILTERS);
    searchField.current?.focus();
  };
  const key = JSON.stringify(filters);
  const loading = posts.isLoading || samples?.isLoading;
  const articleCount = catalog.filter(item => item.kind === "article").length;
  const search = journal ? (ar ? "ابحث في المقالات" : "Search articles") : c.placeholder;
  return <>
    <PublicationCover lang={lang} trail={publicationTrail(lang, journal ? "articles" : "library")} art={journal ? "journal-desk" : "library-reading"}>
      <p className="publication-kicker">{ar ? "منشورات كاونسلو" : "CounselO publications"}</p>
      <h1>{journal ? (ar ? "مقالات قانونية وأدلة عملية" : "Legal articles and practical guides") : (ar ? "المكتبة القانونية" : "Legal Library")}</h1>
      <p className="publication-lead">{journal
        ? (ar ? "يشرح محامونا كيف تُطبَّق القوانين في السعودية وسوريا والإمارات على قضايا الأسرة والعمل والتجارة." : "Our lawyers explain how the law applies to family, employment and commercial matters in Saudi Arabia, Syria and the UAE.")
        : c.intro}</p>
      <nav className="library-index" aria-label={c.browse}>
        <a href="#library-articles-heading"><b>{posts.isLoading || (posts.isError && !articleCount) ? "—" : articleCount}</b>{journal ? (ar ? "مقالاً" : "Articles") : c.article}<ArrowDown size={17} /></a>
        {samples ? <a href="#library-work-heading"><b>{samples.isLoading || (samples.isError && !samples.data?.length) ? "—" : catalog.length - articleCount}</b>{c.work}<ArrowDown size={17} /></a>
          : <Link href={ar ? "/ar/legal-library" : "/legal-library"}>{ar ? "المكتبة القانونية" : "Legal Library"}<ArrowRight className="library-arrow" size={17} /></Link>}
      </nav>
    </PublicationCover>
    <div id="library-results">
      <div className="library-toolbar library-shell">
        <form role="search" className="library-filters" onSubmit={event => {
          event.preventDefault();
          const target = (articles.length || !works.length ? articleHeading : workHeading).current;
          target?.focus({ preventScroll: true });
          target?.scrollIntoView({ block: "start" });
        }}>
          <div className="library-search">
            <button type="submit" aria-label={journal ? search : c.search}><Search size={22} /></button>
            <input ref={searchField} id={inputId} type="search" value={filters.query} placeholder={search} aria-label={journal ? search : c.search}
              aria-describedby="library-search-hint" onChange={event => update({ query: event.target.value })} />
            <span className="sr-only" id="library-search-hint">{c.searchHint}</span>
            {filters.query && <button type="button" aria-label={c.clearSearch} onClick={() => {
              update({ query: "" }); searchField.current?.focus();
            }}><X size={18} /></button>}
          </div>
          <label><span className="sr-only">{c.country}</span>
            <select id="library-country" value={filters.region} onChange={event => update({ region: event.target.value as LibraryFilters["region"] })}>
              <option value="all">{c.allCountries}</option>{LIBRARY_COUNTRIES.map(item => <option key={item.key} value={item.key}>{item[lang]}</option>)}<option value="general">{c.general}</option>
            </select><ChevronDown size={17} />
          </label>
          <label><span className="sr-only">{c.topic}</span>
            <select id="library-topic" value={filters.topic} onChange={event => update({ topic: event.target.value })}>
              <option value="all">{c.allTopics}</option>{topics.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select><ChevronDown size={17} />
          </label>
          <label><span className="sr-only">{c.sort}</span>
            <select id="library-sort" value={filters.sort} onChange={event => update({ sort: event.target.value as LibraryFilters["sort"] })}>
              <option value="newest">{c.newest}</option><option value="oldest">{c.oldest}</option><option value="title">{c.titleSort}</option>
            </select><ChevronDown size={17} />
          </label>
        </form>
        <div className={filtered || filters.sort !== "newest" ? "library-status" : "sr-only"}>
          <p role="status" aria-live="polite" aria-atomic="true">{loading ? c.loading : journal ? c.collectionCount(articles.length, articleCount) : c.searchResults(articles.length, works.length)}</p>
          {(filtered || filters.sort !== "newest") && <button type="button" onClick={reset}>{c.clear} <X size={15} /></button>}
        </div>
      </div>
      <LibraryCollection key={"article"+key} kind="article" items={articles} total={articleCount} lang={lang} headingRef={articleHeading} journal={journal}
        loading={posts.isLoading} failed={posts.isError} retry={() => { void posts.refetch(); }} reset={reset} filtered={filtered} />
      {samples && <LibraryCollection key={"work"+key} kind="work" items={works} total={catalog.length - articleCount} lang={lang} headingRef={workHeading}
        loading={samples.isLoading} failed={samples.isError} retry={() => { void samples.refetch(); }} reset={reset} filtered={filtered} />}
    </div>
  </>;
}
