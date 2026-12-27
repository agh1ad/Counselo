import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

export function CaseContents({ links, isArabic }: {
  links: { id: string; label: string }[]; isArabic: boolean;
}) {
  const [active, setActive] = useState(links[0]?.id);
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const sections = links.map(link => document.getElementById(link.id)).filter(el => el !== null);
    let frame = 0;
    const measure = () => {
      frame = 0;
      const edge = (bar.current?.getBoundingClientRect().bottom ?? 0) + 55;
      const current = sections.filter(el => el.getBoundingClientRect().top <= edge).pop();
      setActive((current ?? sections[0])?.id);
    };
    const update = () => { if (!frame) frame = requestAnimationFrame(measure); };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      cancelAnimationFrame(frame);
    };
  }, [links]);
  if (links.length < 2) return null;
  return <nav ref={bar} className="case-contents" aria-label={isArabic ? "أقسام الدراسة" : "Case study sections"}>
    <div className="case-shell">
      {links.map(({ id, label }) => <a key={id} href={"#" + id} aria-current={active === id ? "location" : undefined}>{label}</a>)}
      <a href="#case-top" aria-label={isArabic ? "العودة إلى أعلى الصفحة" : "Back to top"}><ArrowUp size={19} aria-hidden="true" /></a>
    </div>
  </nav>;
}

export function CaseText({ text }: { text: string }) {
  return <div className="case-prose">{text.split(/\r?\n/).map((line, index) => {
    const part = line.trim();
    if (!part) return null;
    if (part.length < 85 && part.endsWith(":")) return <h3 key={index}>{part.slice(0, -1)}</h3>;
    return <p key={index}>{part}</p>;
  })}</div>;
}
