import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";

import { watchChapterTurns } from "./chapter-turns";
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
    const stop = enabled ? watchChapterTurns(sections, setCurrent) : undefined;
    // Percentages in IntersectionObserver root margins are relative to width.
    // Use the actual viewport height to track its centre on wide displays too.
    let observer: IntersectionObserver;
    const observe = () => {
      observer?.disconnect();
      const middle = Math.max(0, Math.floor(innerHeight / 2) - 1);
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.target.hasAttribute("data-fading")) continue;
          setCurrent(entry.target.id);
          // Give the next background time to decode while this chapter is read.
          if (enabled) {
            const next = sections[sections.indexOf(entry.target as HTMLElement) + 1];
            const image = next?.querySelector<HTMLImageElement>("img.chapter-image");
            void image?.decode?.().catch(() => { /* Keep normal image loading as a fallback. */ });
          }
        }
      }, { rootMargin: `-${middle}px 0px -${middle}px 0px` });
      sections.forEach(section => observer.observe(section));
    };
    observe();
    window.addEventListener("resize", observe);
    return () => {
      stop?.();
      observer.disconnect();
      window.removeEventListener("resize", observe);
    };
  }, [enabled, chapters]);

  return <nav className="chapter-index" aria-label={isArabic ? "أقسام الصفحة" : "Page sections"}>
    {chapters.map(([id, en, ar]) => (
      <a key={id} href={`#${id}`} aria-current={current === id ? "location" : undefined}>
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
