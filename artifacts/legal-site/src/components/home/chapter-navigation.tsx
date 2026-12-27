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

// Turn only at slide boundaries. Taller chapters keep native scrolling until
// their last line is visible, and the footer stays outside the presentation.
function watchChapterTurns(sections: HTMLElement[]) {
  const header = document.querySelector(".counselo-header");
  let frame = 0;
  let lastWheel = -Infinity;
  let direction = 0;
  let settled = -Infinity;
  function cancel() {
    cancelAnimationFrame(frame);
    frame = 0;
    direction = 0;
  }

  function turn(step: number) {
    const top = header?.getBoundingClientRect().bottom ?? 0;
    const bottom = window.innerHeight;
    const current = sections.findIndex(section => {
      const rect = section.getBoundingClientRect();
      return rect.top <= top + 2 && rect.bottom > top + 2;
    });
    if (current < 0) return false;
    const rect = sections[current].getBoundingClientRect();
    let distance: number;
    if (step > 0) {
      if (rect.bottom > bottom + 2 || current === sections.length - 1) return false;
      distance = rect.bottom - top;
    } else {
      // When between slides, return to the start of the visible slide.
      if (rect.top < top - 2) {
        if (rect.bottom >= bottom - 2) return false;
        distance = Math.max(rect.top - top, rect.bottom - bottom);
      } else {
        if (current === 0) return false;
        distance = Math.max(sections[current - 1].getBoundingClientRect().top - top, rect.top - bottom);
      }
    }
    const start = window.scrollY;
    const startTime = performance.now();
    function animate(now: number) {
      const t = Math.min(1, Math.max(0, (now - startTime) / 780));
      const eased = t * t * t * (10 + t * (6 * t - 15));
      window.scrollTo({ top: start + distance * eased, behavior: "instant" });
      if (t === 1) settled = now;
      frame = t < 1 ? requestAnimationFrame(animate) : 0;
    }
    frame = requestAnimationFrame(animate);
    return true;
  }

  function onWheel(event: WheelEvent) {
    if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.shiftKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) || document.querySelector('[role="dialog"]')) return;
    const step = Math.sign(event.deltaY);
    const now = performance.now();
    const momentum = direction === step && (now - lastWheel < 145 || now - settled < 175);
    lastWheel = now;
    if (!frame && !momentum) direction = turn(step) ? step : 0;
    if (frame || momentum) event.preventDefault();
  }
  function onKey(event: KeyboardEvent) {
    if (event.key === "Escape" || event.key === "Tab" || event.key === "Home" || event.key === "End") cancel();
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
        document.querySelector('[role="dialog"]') ||
        (event.target instanceof Element && (event.target.closest("textarea,select,[contenteditable],input:not([type=radio])") ||
          (event.key.startsWith("Arrow") && event.target.closest("button,summary,input"))))) return;
    const step = ["PageDown","ArrowDown"].includes(event.key) ? 1 : ["PageUp","ArrowUp"].includes(event.key) ? -1 : 0;
    if (step && (frame || turn(step))) event.preventDefault();
  }
  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("pointerdown", cancel);
  window.addEventListener("resize", cancel);
  window.addEventListener("keydown", onKey);
  return () => {
    cancel();
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("pointerdown", cancel);
    window.removeEventListener("resize", cancel);
    window.removeEventListener("keydown", onKey);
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
    const stop = enabled ? watchChapterTurns(sections) : undefined;
    // Percentages in IntersectionObserver root margins are relative to width.
    // Use the actual viewport height to track its centre on wide displays too.
    let observer: IntersectionObserver;
    const observe = () => {
      observer?.disconnect();
      const middle = Math.max(0, Math.floor(innerHeight / 2) - 1);
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(entry.target.id);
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
