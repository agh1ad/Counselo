import { ArrowUpLeft, ArrowUpRight, Landmark, Scale } from "lucide-react";
import { OMAR_OFFICIAL_PROFILE_URL, OMAR_PORTRAIT } from "@workspace/api-zod/browser";
import type { globalAboutContent } from "./global-about-content";
import "./about-founder.css";

type Language = "en" | "ar";
const factIcons = [Scale, Landmark];

export function AboutFounder({ content: c, language }: { content: typeof globalAboutContent[Language]; language: Language }) {
  const isRTL = language === "ar";
  const Arrow = isRTL ? ArrowUpLeft : ArrowUpRight;
  return <section className="global-founder" aria-labelledby="about-founder-heading">
    <div className="about-shell global-founder__grid">
      <figure className="global-founder__portrait">
        <img src="/omar-baghdadi.jpg" alt={isRTL ? "المحامي والمستشار القانوني عمر البغدادي، مؤسس كاونسلو" : "Lawyer and legal counsel Omar Al-Baghdadi, founder of CounselO Legal"} width={OMAR_PORTRAIT.width} height={OMAR_PORTRAIT.height} loading="lazy" decoding="async" />
        <figcaption>
          <bdi dir="ltr">{c.founderYears}</bdi>
          <span>{c.founderYearsLabel}<small>{c.founderExperience}</small></span>
        </figcaption>
      </figure>
      <div className="global-founder__bio">
        <header>
          <p className="about-label">{c.founderLabel}</p>
          <h2 id="about-founder-heading">{c.founderName}</h2>
          <p className="global-founder__role">{c.founderRole}</p>
        </header>
        <p className="global-founder__intro">{c.founderIntro}</p>
        <dl className="global-founder__facts">
          {c.founderFacts.map((item, index) => {
            const Icon = factIcons[index];
            return <div key={item.title}>
              <dt><Icon size={25} strokeWidth={1.5} aria-hidden="true" />{item.title}</dt>
              <dd>{item.text}</dd>
            </div>;
          })}
        </dl>
        <a className="about-button global-founder__profile" href={OMAR_OFFICIAL_PROFILE_URL + (isRTL ? "/ar" : "")} target="_blank" rel="noopener noreferrer">
          {c.profileLink}<Arrow size={18} aria-hidden="true" />
        </a>
      </div>
    </div>
  </section>;
}
