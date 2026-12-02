import { ArrowLeft, ArrowRight, BookOpen, BriefcaseBusiness, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { Link } from "wouter";
import "./home-latest-content.css";

export type HomeContentItem = {
  href: string;
  title: string;
  summary: string;
  category: string;
  meta: string;
};

function HomeFeed({ items, isArabic, labelId }: { items: HomeContentItem[]; isArabic: boolean; labelId: string }) {
  const [viewport, api] = useEmblaCarousel({ loop: true, direction: isArabic ? "rtl" : "ltr" });
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [visible, setVisible] = useState(false);
  const multiple = items.length > 1;
  const Next = isArabic ? ArrowLeft : ArrowRight;
  const Previous = isArabic ? ArrowRight : ArrowLeft;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(media.matches);
    const updateVisibility = () => setVisible(!document.hidden);
    updateMotion();
    updateVisibility();
    media.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      media.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (!api) return;
    const sync = () => setSelected(api.selectedScrollSnap());
    sync();
    api.on("select", sync).on("reInit", sync);
    return () => { api.off("select", sync).off("reInit", sync); };
  }, [api]);

  useEffect(() => {
    if (!api || !multiple || reducedMotion || paused || hovered || focused || !visible) return;
    const timer = window.setInterval(() => api.scrollNext(), 3_000);
    return () => window.clearInterval(timer);
  }, [api, multiple, reducedMotion, paused, hovered, focused, visible]);

  if (!items.length) return <p className="home-latest-panel__empty">{isArabic ? "تصفّح المكتبة للاطلاع على المحتوى القانوني المتاح." : "Browse the library for available legal content."}</p>;
  const pauseLabel = paused
    ? (isArabic ? "تشغيل التمرير التلقائي" : "Start automatic scrolling")
    : (isArabic ? "إيقاف التمرير التلقائي" : "Pause automatic scrolling");

  return <div className="home-latest-feed" role="group" aria-labelledby={labelId}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
    <div ref={viewport} className="home-latest-feed__viewport" data-enhanced={Boolean(api)}>
      <ul className="home-latest-list" id={labelId + "-items"}>
        {items.map((item, index) => <li key={item.href} className="home-latest-item home-latest-item--featured">
          <Link href={item.href} aria-label={item.title} tabIndex={api && index !== selected ? -1 : undefined}>
            <div className="home-latest-item__copy">
              <span className="home-latest-item__category">{item.category}</span>
              <h4 dir="auto">{item.title}</h4>
              {item.summary && <p dir="auto">{item.summary}</p>}
              {item.meta && <span className="home-latest-item__meta">{item.meta}</span>}
            </div>
            <Next className="home-latest-item__arrow" size={20} aria-hidden="true" />
          </Link>
        </li>)}
      </ul>
    </div>
    {multiple && <div className="home-latest-feed__controls" data-ready={Boolean(api)} aria-controls={labelId + "-items"}>
      <button type="button" onClick={() => api?.scrollPrev(reducedMotion)} aria-label={isArabic ? "العنصر السابق" : "Previous item"}><Previous size={17} /></button>
      <span dir="ltr" aria-live={paused || focused || reducedMotion ? "polite" : "off"}>{(selected + 1).toLocaleString(isArabic ? "ar" : "en")} / {items.length.toLocaleString(isArabic ? "ar" : "en")}</span>
      <button type="button" onClick={() => api?.scrollNext(reducedMotion)} aria-label={isArabic ? "العنصر التالي" : "Next item"}><Next size={17} /></button>
      <button className="home-latest-feed__playback" type="button" onClick={() => setPaused(!paused)} aria-label={pauseLabel} title={pauseLabel}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>
    </div>}
  </div>;
}

export function HomeLatestContent({ isArabic, posts, work }: {
  isArabic: boolean;
  posts: HomeContentItem[];
  work: HomeContentItem[];
}) {
  const Arrow = isArabic ? ArrowLeft : ArrowRight;
  const panels = [
    { key: "articles", icon: BookOpen, title: isArabic ? "أحدث المقالات" : "Latest articles", href: isArabic ? "/blog/ar" : "/blog", link: isArabic ? "جميع المقالات" : "All articles", items: posts },
    { key: "work", icon: BriefcaseBusiness, title: isArabic ? "أعمالنا المنشورة" : "Published work", href: isArabic ? "/ar/our-work" : "/our-work", link: isArabic ? "جميع الأعمال" : "All work", items: work },
  ];

  return <section className="home-latest" aria-labelledby="latest-content-heading" dir={isArabic ? "rtl" : "ltr"}>
    <div className="home-latest__inner">
      <header className="home-latest__heading">
        <div>
          <p className="home-latest__eyebrow">{isArabic ? "من فريق كاونسلو" : "From the CounselO team"}</p>
          <h2 id="latest-content-heading">{isArabic ? "معرفة قانونية. ورؤية عملية." : "Legal insight. Practical perspective."}</h2>
          <p className="home-latest__intro">{isArabic ? "اطّلع على أحدث مقالاتنا ونماذج أعمالنا المنشورة." : "Explore our latest articles and published work."}</p>
        </div>
        <Link className="home-latest__library" href={isArabic ? "/ar/legal-library" : "/legal-library"}>{isArabic ? "المكتبة القانونية" : "Legal library"}<Arrow size={18} aria-hidden="true" /></Link>
      </header>
      <div className="home-latest__grid">
        {panels.map(({ key, icon: Icon, title, href, link, items }) => <section key={key} className={`home-latest-panel home-latest-panel--${key}`} aria-labelledby={`home-latest-${key}`}>
          <div className="home-latest-panel__heading">
            <h3 id={`home-latest-${key}`}><Icon size={23} aria-hidden="true" />{title}</h3>
            <Link href={href}>{link}<Arrow size={16} aria-hidden="true" /></Link>
          </div>
          <HomeFeed items={items} isArabic={isArabic} labelId={`home-latest-${key}`} />
        </section>)}
      </div>
    </div>
  </section>;
}
