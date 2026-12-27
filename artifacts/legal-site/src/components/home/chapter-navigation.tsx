import { useEffect, useState } from "react";

const chapters = [
  ["welcome", "Home", "الرئيسية"],
  ["about", "Our team", "فريقنا"],
  ["services", "Legal services", "الخدمات القانونية"],
  ["matters", "Featured matters", "ملفات مختارة"],
  ["insights", "Legal library", "المكتبة القانونية"],
  ["contact", "Contact", "تواصل معنا"],
] as const;

// Let the browser handle the gesture. When a wheel scroll ends between two
// chapters, finish the turn without skipping the bottom of an oversized one.
function watchChapterTurns() {
  const motion = window.matchMedia("(min-height: 620px) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const sections = chapters.map(([id]) => document.getElementById(id));
  let timer: number | undefined;
  const cancel = () => window.clearTimeout(timer);
  function onWheel(event: WheelEvent) {
    cancel();
    if (!motion.matches || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const down = event.deltaY > 0;
    timer = window.setTimeout(() => {
      if (!motion.matches || document.querySelector('[role="dialog"]')) return;
      const header = document.querySelector(".counselo-header")?.getBoundingClientRect().bottom ?? 0;
      const height = window.innerHeight;
      for (const section of sections.slice(1)) {
        if (!section) continue;
        const edge = section.getBoundingClientRect().top;
        if (edge <= header || edge >= height) continue;
        const distance = down ? edge - header : edge - height;
        // Small trackpad adjustments stay under direct user control.
        if (Math.abs(distance) < height - header - 60) {
          window.scrollBy({ top: distance, behavior: "smooth" });
        }
        break;
      }
    }, 135);
  }
  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("pointerdown", cancel);
  window.addEventListener("keydown", cancel);
  return () => {
    cancel();
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("pointerdown", cancel);
    window.removeEventListener("keydown", cancel);
  };
}

export function ChapterNavigation({ isArabic }: { isArabic: boolean }) {
  const [current, setCurrent] = useState("welcome");
  useEffect(() => {
    const stopTurns = watchChapterTurns();
    // Track the section crossing the middle of the screen, including expanded directories.
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) setCurrent(entry.target.id);
      }
    }, { rootMargin: "-49% 0px -49% 0px" });
    for (const [id] of chapters) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => { observer.disconnect(); stopTurns(); };
  }, []);

  return <nav className="chapter-index" aria-label={isArabic ? "أقسام الصفحة" : "Page sections"}>
    {chapters.map(([id, en, ar]) => (
      <a key={id} href={`#${id}`} aria-current={current === id ? "location" : undefined}>
        <span>{isArabic ? ar : en}</span>
      </a>
    ))}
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
