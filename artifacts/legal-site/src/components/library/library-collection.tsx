import { useEffect, useRef, useState, type RefObject } from "react";
import { Link } from "wouter";
import { ArrowRight, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { libraryDate, type LibraryResource } from "@/lib/library-catalog";
import { coverArt } from "@/lib/practice-art";
import { libraryContent } from "./library-content";

function PublicationEntry({ item, lang, lead }: { item: LibraryResource; lang: "en" | "ar"; lead: boolean }) {
  const c = libraryContent[lang];
  const work = item.kind === "work";
  const art = work ? "work-folios" : item.topics[0] ? coverArt(item.topics[0], item.region === "sa") : "about-library";
  const width = art.startsWith("practice-") ? 1536 : 1672;
  const image = "/images/optimized/" + art;
  return <article className={lead ? "library-resource library-feature" : "library-resource"}>
    {lead && <div className="library-feature__art">
      <img alt="" loading="lazy" src={image + "-860.webp"}
        srcSet={image + "-860.webp 860w, " + image + "-" + width + ".webp " + width + "w"}
        sizes="(max-width: 820px) 100vw, 44vw" />
    </div>}
    <div className="library-entry">
      <div className="library-meta">
        <span>{item.context}</span>
        <time dateTime={item.date}>{libraryDate(item.date, lang)}</time>
        {!work && item.readTime != null && item.readTime > 0 && <span>{item.readTime} {c.minRead}</span>}
      </div>
      <h3><Link href={item.href}>{item.title}</Link></h3>
      {item.summary && <p className="library-summary">{item.summary}</p>}
      <div className="library-action">
        <span>{item.category || (work ? c.workSingle : c.articleSingle)}</span>
        <span aria-hidden="true">{lead && (work ? c.view : c.read)}<ArrowRight size={19} className="library-arrow" /></span>
      </div>
    </div>
  </article>;
}

export function LibraryCollection({ kind, items, total, lang, headingRef, loading, failed, retry, reset, filtered, journal = false }: {
  kind: "article" | "work"; items: LibraryResource[]; total: number; lang: "en" | "ar";
  headingRef: RefObject<HTMLHeadingElement | null>; loading: boolean; failed: boolean;
  retry: () => void; reset: () => void; filtered: boolean; journal?: boolean;
}) {
  const c = libraryContent[lang];
  const [page, setPage] = useState(1);
  const focusHeading = useRef(false);
  const pageSize = journal ? 10 : 6;
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * pageSize;
  const visible = items.slice(start, start + pageSize);
  const work = kind === "work";
  const id = work ? "library-work" : "library-articles";
  const collectionHref = work ? (lang === "ar" ? "/ar/our-work" : "/our-work") : (lang === "ar" ? "/blog/ar" : "/blog");
  const changePage = (next: number) => { focusHeading.current = true; setPage(next); };
  useEffect(() => {
    if (focusHeading.current) {
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView({ block: "start" });
      focusHeading.current = false;
    }
  }, [current, headingRef]);

  return <section id={id} className={work ? "library-collection library-works" : "library-collection"} aria-labelledby={id+"-heading"}>
    {work && <img alt="" className="publication-scene" loading="lazy" src="/images/optimized/home-library-1672.webp"
      srcSet="/images/optimized/home-library-860.webp 860w, /images/optimized/home-library-1672.webp 1672w" sizes="100vw" />}
    <div className="library-shell">
      <header className="library-collection__header">
        <h2 id={id+"-heading"} ref={headingRef} tabIndex={-1}>{journal ? (lang === "ar" ? "أرشيف المقالات" : "Article archive") : work ? c.work : c.article}</h2>
        {journal ? <span>{c.collectionCount(items.length, total)}</span>
          : <Link href={collectionHref}>{work ? c.browseWork : c.browseArticles}<ArrowRight size={18} className="library-arrow" /></Link>}
      </header>
      {failed && items.length > 0 && <div className="library-notice" role="status"><p>{c.error}</p><button type="button" onClick={retry}>{c.retry}</button></div>}
      <div className="library-resource-grid" aria-busy={loading} key={current}>
        {visible.map((item, index) => <PublicationEntry key={item.id} item={item} lang={lang} lead={index === 0 && visible.length >= 4} />)}
      </div>
      {!visible.length && <div className="library-empty"><Search aria-hidden="true" />
        <h3>{loading ? c.loading : failed ? c.unavailable : filtered ? c.empty : c.emptyLibrary}</h3>
        {!loading && <><p>{failed ? c.error : filtered ? c.emptyText : c.emptyLibraryText}</p>
          {failed ? <button type="button" onClick={retry}>{c.retry}</button> : filtered ? <button type="button" onClick={reset}>{c.clear}</button> : <Link href={lang === "ar" ? "/ar#services" : "/#services"}>{c.services}</Link>}
        </>}
      </div>}
      {items.length > 0 && <div className="library-pagination"><p>{c.range(start + 1, start + visible.length, items.length)}</p>{pageCount > 1 && <nav aria-label={work ? c.workPages : c.articlePages}>
        <button type="button" disabled={current === 1} onClick={() => changePage(current - 1)}><ChevronLeft size={16} className="library-arrow" aria-hidden="true" />{c.previous}</button>
        <span aria-live="polite" aria-atomic="true">{c.page(current, pageCount)}</span>
        <button type="button" disabled={current === pageCount} onClick={() => changePage(current + 1)}>{c.next}<ChevronRight size={16} className="library-arrow" aria-hidden="true" /></button>
      </nav>}</div>}
      {journal && pageCount > 1 && <details className="library-all">
        <summary>{lang === "ar" ? "جميع عناوين المقالات" : "All article titles"}</summary>
        <ul>{items.map(item => <li key={item.id}><Link href={item.href}>{item.title}</Link></li>)}</ul>
      </details>}
    </div>
  </section>;
}
