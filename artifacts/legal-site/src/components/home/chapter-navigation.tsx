import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";

import "./chapter-navigation.css";

export type Chapter = readonly [id: string, en: string, ar: string];
const homeChapters = [
  ["welcome", "Home", "الرئيسية"],
  ["about", "Our team", "فريقنا"],
  ["services", "Legal services", "الخدمات القانونية"],
  ["matters", "Featured matters", "ملفات مختارة"],
  ["insights", "Legal library", "المكتبة القانونية"],
  ["contact", "Contact", "تواصل معنا"],
] as const;

// Let the browser finish the gesture, then complete a near landing. Never
// pull a short scroll back to the slide it just left.
function alignNearbyChapter(sections: HTMLElement[], header: Element | null) {
  let previous = window.scrollY;
  let start = previous;
  let direction = 0;
  let timer: number | undefined;
  const hasScrollEnd = "onscrollend" in window;

  function settle() {
    const travel = previous - start;
    start = previous;
    // A last-second reversal should never snap back past the gesture's origin.
    if (travel * direction <= 0 || (window.visualViewport?.scale ?? 1) !== 1) return;
    if (document.querySelector('[role="dialog"],dialog[open]')) return;
    const top = header?.getBoundingClientRect().bottom ?? 0;
    // The assist should never travel farther than the user's own scroll.
    const range = Math.min((innerHeight - top) / 3, Math.abs(travel), 220);
    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      // Approach long sections from their first line going down, or their
      // last line going up. Leave all scrolling within the section alone.
      const distance = direction > 0 ? rect.top - top : rect.bottom - innerHeight;
      if (distance * direction > 1 && Math.abs(distance) <= range) {
        window.scrollBy({ top: distance, behavior: "smooth" });
        break;
      }
    }
  }

  function schedule() {
    window.clearTimeout(timer);
    timer = window.setTimeout(settle, 120);
  }
  function track() {
    window.clearTimeout(timer);
    const position = window.scrollY;
    direction = Math.sign(position - previous);
    previous = position;
    if (!hasScrollEnd) schedule();
  }
  window.addEventListener("scroll", track, { passive: true });
  if (hasScrollEnd) window.addEventListener("scrollend", schedule);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("scroll", track);
    window.removeEventListener("scrollend", schedule);
  };
}

export function ChapterNavigation({ isArabic, enabled, toggle, chapters = homeChapters }: {
  chapters?: readonly Chapter[];
  isArabic: boolean; enabled: boolean; toggle: () => void;
}) {
  const label = enabled
    ? (isArabic ? "إيقاف الحركة التلقائية وانتقالات العرض" : "Pause animations and slide transitions")
    : (isArabic ? "تشغيل الحركة التلقائية وانتقالات العرض" : "Play animations and slide transitions");
  const [current, setCurrent] = useState(chapters[0][0]);
  useEffect(() => {
    const sections = chapters.flatMap(([id]) => {
      const node = document.getElementById(id);
      return node ? [node] : [];
    });
    // The dots follow the middle of the visible area below the fixed header.
    const header = document.querySelector(".counselo-header");
    const stopAlignment = enabled ? alignNearbyChapter(sections, header) : undefined;
    let observer: IntersectionObserver;
    const observe = () => {
      observer?.disconnect();
      const middle = Math.floor((innerHeight + (header?.getBoundingClientRect().bottom ?? 0)) / 2);
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          setCurrent(entry.target.id);
          // Give the next background time to decode while this chapter is read.
          if (enabled) {
            const next = sections[sections.indexOf(entry.target as HTMLElement) + 1];
            const image = next?.querySelector<HTMLImageElement>("img.chapter-image");
            void image?.decode?.().catch(() => { /* Keep normal image loading as a fallback. */ });
          }
        }
      }, { rootMargin: `-${middle}px 0px -${innerHeight - middle - 1}px 0px` });
      sections.forEach(section => observer.observe(section));
    };
    observe();
    window.addEventListener("resize", observe);
    return () => {
      stopAlignment?.();
      observer.disconnect();
      window.removeEventListener("resize", observe);
    };
  }, [enabled, chapters]);

  return <nav className="chapter-index" aria-label={isArabic ? "أقسام الصفحة" : "Page sections"}>
    {chapters.map(([id, en, ar]) => (
      <a key={id} href={`#${id}`} aria-label={isArabic ? ar : en} aria-current={current === id ? "location" : undefined}>
        <span>{isArabic ? ar : en}</span>
      </a>
    ))}
    <button type="button" className="motion-toggle" onClick={toggle} aria-label={label} title={label}>
      {enabled ? <Pause size={15} /> : <Play size={15} />}
    </button>
  </nav>;
}

export function ChapterImage({ scene }: { scene: "justice" | "arches" | "library" | "pen" }) {
  const path = "/images/optimized/home-" + scene;
  const first = scene === "justice";
  return <img className="chapter-image" alt="" width="1672" height="941"
    src={path + "-1672.webp"} srcSet={`${path}-860.webp 860w, ${path}-1672.webp 1672w`}
    sizes="100vw"
    loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} />;
}
