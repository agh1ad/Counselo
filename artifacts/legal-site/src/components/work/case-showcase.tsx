import { useEffect, useRef, useState, type ReactNode } from "react";
import { ExternalLink, Pause, Play, type LucideIcon } from "lucide-react";
import { usePresentationMotion } from "../home/presentation-motion";
import "../home/published-work-evidence.css";

type Case = { cover: string; slug: string; icon: LucideIcon; en: { tab: string }; ar: { tab: string } };

export function CaseShowcase<T extends Case>({ isArabic, examples, header, renderCase, rotationEnabled }: {
  rotationEnabled?: boolean;
  isArabic: boolean;
  examples: readonly T[];
  header: ReactNode;
  renderCase: (example: T) => ReactNode;
}) {
  const [selected, setSelected] = useState(0);
  const section = useRef<HTMLElement>(null);
  const { enabled } = usePresentationMotion();
  const motion = rotationEnabled ?? enabled;
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const playbackLabel = paused
    ? (isArabic ? "استئناف التبديل التلقائي بين الأعمال" : "Resume automatic case rotation")
    : (isArabic ? "إيقاف التبديل التلقائي بين الأعمال" : "Pause automatic case rotation");

  // Standalone case tabs follow the device setting independently of the homepage.
  useEffect(() => {
    if (rotationEnabled !== undefined) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPaused(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [rotationEnabled]);

  useEffect(() => {
    const element = section.current;
    if (!element || examples.length < 2 || !motion || paused || focused) return;
    let visible = false;
    let timer: number | undefined;
    function restart() {
      window.clearInterval(timer);
      if (!visible || document.hidden) return;
      timer = window.setInterval(() => setSelected(current => (current + 1) % examples.length), 5_000);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.2;
      restart();
    }, { threshold: 0.2 });
    observer.observe(element);
    document.addEventListener("visibilitychange", restart);
    // A manual choice gets a complete reading interval, even on the current tab.
    element.addEventListener("click", restart);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", restart);
      element.removeEventListener("click", restart);
    };
  }, [motion, paused, focused, examples.length]);

  const lang = isArabic ? "ar" : "en";
  return (
    <section ref={section} className="published-work-evidence" aria-labelledby="published-work-evidence-title"
      dir={isArabic ? "rtl" : "ltr"}
      onFocusCapture={event => setFocused(event.target.matches("a, [role=tab]:focus-visible"))}
      onBlurCapture={() => setFocused(false)}>
      {header}
      <div className="work-switcher">
        <div className="work-tabs" role="tablist" aria-label={isArabic ? "اختر موضوعاً" : "Select a matter"}>
          {examples.map(({ cover, icon: Icon, ...example }, index) => (
            <button type="button" key={cover} role="tab" id={`work-tab-${cover}`} aria-controls={`work-panel-${cover}`}
              aria-selected={selected === index} tabIndex={selected === index ? 0 : -1}
              onClick={() => setSelected(index)}
              onKeyDown={event => {
                const delta = isArabic ? -1 : 1;
                const next = event.key === "Home" ? 0 : event.key === "End" ? examples.length - 1
                  : event.key === "ArrowRight" ? index + delta : event.key === "ArrowLeft" ? index - delta : null;
                if (next === null) return;
                event.preventDefault();
                const target = (next + examples.length) % examples.length;
                setSelected(target);
                document.getElementById(`work-tab-${examples[target].cover}`)?.focus({ preventScroll: true });
              }}>
              <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
              {example[lang].tab}
            </button>
          ))}
        </div>
        {motion && examples.length > 1 && (
          <button type="button" className="work-playback" aria-label={playbackLabel} title={playbackLabel}
            onClick={() => setPaused(current => !current)}>
            {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          </button>
        )}
      </div>
      <div className="work-panels">
        {examples.map((example, index) => {
          const { cover, slug } = example;
          return (
            <div className="work-panel" key={slug} id={`work-panel-${cover}`} role="tabpanel"
              aria-labelledby={`work-tab-${cover}`} aria-hidden={index !== selected}>
              {renderCase(example)}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function CaseDocument({ isArabic, title, href, cover }: {
  isArabic: boolean; title: string; href: string; cover: string;
}) {
  return (
    <a className="work-source" href={href} target="_blank" rel="noopener noreferrer"
      aria-label={isArabic ? `افتح ملف ${title} بصيغة PDF في نافذة جديدة` : `Open Arabic PDF in a new tab — ${title}`}>
      <span className="work-folio">
        <img src={`/images/optimized/work-cover-${cover}.svg`} alt="" width="800" height="1000" loading="lazy" />
      </span>
      <span className="work-source__label"><span>{isArabic ? "افتح المستند الأصلي (PDF)" : "Open original PDF (Arabic)"}</span><bdi>PDF</bdi><ExternalLink size={16} aria-hidden="true" /></span>
    </a>
  );
}
