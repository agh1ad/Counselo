import { useContext, useEffect, useRef, useState } from "react";
import { PresentationMotion } from "./presentation-motion";
import { Link } from "wouter";
import { ArrowLeft, ArrowRight, Building2, ExternalLink, FilePenLine, Pause, Play, ScrollText } from "lucide-react";
import { usePublishedWorkCount } from "@/components/legal/platform-facts";
import "./published-work-evidence.css";

// The SVGs show the title area of each published Arabic PDF (2026-11-18 edition).
// Keep the lettering as vector outlines when updating the previews.
const examples = [
  {
    slug: "astratyjyh-kawnslw-lastrdad-sndat-lamr-bqymh-17-mlywn-ryal",
    cover: "notes", icon: ScrollText,
    en: {
      tab: "Promissory notes",
      title: "Recovering 16 promissory notes",
      issue: "The notes had a combined face value of more than SAR 17 million. The creditor had begun enforcing one of them.",
      approach: "We matched the notes to the service contract and accounts to separate unpaid fees from disputed penalties.",
      result: "The court set the amount due on the note under enforcement at SAR 334,143 and ordered the return of all 16 originals.",
    },
    ar: {
      tab: "سندات لأمر",
      title: "استرداد أصول 16 سنداً لأمر",
      issue: "تجاوزت القيمة الاسمية للسندات مجتمعة 17 مليون ريال، وبدأ التنفيذ على أحدها.",
      approach: "راجعنا السندات وعقد الخدمات وكشوف الحساب لتمييز المستحقات الفعلية عن الغرامات المتنازع عليها.",
      result: "حدّدت المحكمة المبلغ المستحق بموجب السند محل التنفيذ بـ334,143 ريالاً، وحكمت بتسليم أصول السندات الستة عشر.",
    },
  },
  {
    slug: "kyf-qadt-astratyjyh-kawnslw-ila-rfd-dawa-fskh-aqd-bya-wtawydat-bmlayyn-alryalat",
    cover: "sale", icon: FilePenLine,
    en: {
      tab: "Sale contract",
      title: "Defending a sale agreement",
      issue: "The buyer sought to cancel the sale and claimed a SAR 3 million refund and SAR 12 million in damages.",
      approach: "We traced what happened after signing. Records showed that the buyer had taken possession of the complex and operated it.",
      result: "The court dismissed the buyer’s claim. The appeal court upheld the judgment.",
    },
    ar: {
      tab: "عقد البيع",
      title: "الدفاع في دعوى فسخ عقد بيع",
      issue: "طلب المشتري فسخ عقد البيع وردّ 3 ملايين ريال وتعويضاً قدره 12 مليون ريال.",
      approach: "تتبّعنا ما جرى بعد توقيع العقد، وقدّمنا ما يثبت أن المشتري تسلّم المجمع وبدأ تشغيله.",
      result: "رفضت المحكمة دعوى المشتري، وأيّدت محكمة الاستئناف الحكم.",
    },
  },
  {
    slug: "ray-qanwny-fy-tlb-aflas",
    cover: "insolvency", icon: Building2,
    en: {
      tab: "Insolvency",
      title: "Assessing a contractor’s insolvency",
      issue: "The contractor reported about SAR 5.53 million in liabilities against SAR 1.09 million in assets.",
      approach: "We compared the financial statements, auditor’s report and enforcement orders to assess the available procedures.",
      result: "We recommended applying for ordinary liquidation, subject to an updated review of the company’s assets and debts.",
    },
    ar: {
      tab: "الإفلاس",
      title: "دراسة تعثّر شركة مقاولات",
      issue: "أظهرت القوائم المالية للشركة التزامات بنحو 5.53 مليون ريال مقابل أصول دفترية بنحو 1.09 مليون ريال.",
      approach: "راجعنا القوائم المالية وتقرير المراجع وأوامر التنفيذ للمفاضلة بين إجراءات الإفلاس المتاحة.",
      result: "خلصت كاونسلو إلى أن التصفية العادية هي الأنسب، وأوصت الشركة بطلب افتتاح الإجراء بعد تحديث بيانات الأصول والديون.",
    },
  },
] as const;

export function PublishedWorkEvidence({ isArabic }: { isArabic: boolean }) {
  const [selected, setSelected] = useState(0);
  const section = useRef<HTMLElement>(null);
  const motion = useContext(PresentationMotion);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const playbackLabel = paused
    ? (isArabic ? "استئناف التبديل التلقائي بين الأعمال" : "Resume automatic case rotation")
    : (isArabic ? "إيقاف التبديل التلقائي بين الأعمال" : "Pause automatic case rotation");

  useEffect(() => {
    const element = section.current;
    if (!element || !motion || paused || focused) return;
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
  }, [motion, paused, focused]);

  const count = usePublishedWorkCount();
  const lang = isArabic ? "ar" : "en";
  const base = isArabic ? "/ar/our-work" : "/our-work";
  const Arrow = isArabic ? ArrowLeft : ArrowRight;

  return (
    <section ref={section} className="published-work-evidence" aria-labelledby="published-work-evidence-title"
      dir={isArabic ? "rtl" : "ltr"}
      onFocusCapture={event => setFocused(event.target.matches("a, [role=tab]:focus-visible"))}
      onBlurCapture={() => setFocused(false)}>
      <header className="work-heading">
        <div>
          <p className="work-kicker">{isArabic ? "من أعمال كاونسلو" : "Our published work"}</p>
          <h2 id="published-work-evidence-title">{isArabic ? "دراسات قضايا وآراء قانونية" : "Case studies and legal opinions"}</h2>
        </div>
        <Link href={base} className="work-archive">
          {isArabic ? "جميع الأعمال" : "View all work"}
          {count ? <span>({count.toLocaleString(lang)})</span> : null}
          <Arrow size={18} aria-hidden="true" />
        </Link>
      </header>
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
        {motion && (
          <button type="button" className="work-playback" aria-label={playbackLabel} title={playbackLabel}
            onClick={() => setPaused(current => !current)}>
            {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          </button>
        )}
      </div>
      <div className="work-panels">
        {examples.map((example, index) => {
          const { cover, slug } = example;
          const { title, issue, approach, result } = example[lang];
          const opinion = cover === "insolvency";
          const kind = opinion ? (isArabic ? "رأي قانوني" : "Legal opinion") : (isArabic ? "دراسة قضية" : "Case study");
          return (
            <div className="work-panel" key={slug} id={`work-panel-${cover}`} role="tabpanel"
              aria-labelledby={`work-tab-${cover}`} aria-hidden={index !== selected}>
              <article>
                <div className="work-summary">
                  <div className="work-meta">{isArabic ? "السعودية" : "Saudi Arabia"}<span aria-hidden="true" />{kind}</div>
                  <h3>{title}</h3>
                  <p>{issue}</p>
                </div>
                <dl>
                  <div>
                    <dt>{isArabic ? "دور كاونسلو" : "Our approach"}</dt>
                    <dd>{approach}</dd>
                  </div>
                  <div>
                    <dt>{opinion ? (isArabic ? "التوصية" : "Our recommendation") : (isArabic ? "حكم المحكمة" : "Court decision")}</dt>
                    <dd>{result}</dd>
                  </div>
                </dl>
                <div className="work-actions">
                  <Link href={`${base}/${slug}`} className="work-read">
                    {opinion ? (isArabic ? "اقرأ الرأي القانوني" : "Read legal opinion") : (isArabic ? "اقرأ دراسة القضية" : "Read case study")}
                    <Arrow size={18} aria-hidden="true" />
                  </Link>
                  <div className="work-credit">
                    <img src="/images/optimized/omar-founder-bio.png" alt="" width="44" height="44" loading="lazy" />
                    <span>{isArabic ? "بإشراف" : "Supervised by"}<strong>{isArabic ? "عمر رياض بغدادي" : "Omar Al-Baghdadi"}</strong></span>
                  </div>
                </div>
              </article>
              <a className="work-source" href={`/documents/${slug}.pdf`} target="_blank" rel="noopener noreferrer"
                aria-label={isArabic ? `افتح ملف ${title} بصيغة PDF في نافذة جديدة` : `Open Arabic PDF in a new tab — ${title}`}>
                <span className="work-folio">
                  <img src={`/images/optimized/work-cover-${cover}.svg`} alt="" width="800" height="1000" loading="lazy" />
                </span>
                <span className="work-source__label"><span>{isArabic ? "افتح المستند الأصلي (PDF)" : "Open original PDF (Arabic)"}</span><bdi>PDF</bdi><ExternalLink size={16} aria-hidden="true" /></span>
              </a>
            </div>
          );
        })}
      </div>
    </section>
  );
}
