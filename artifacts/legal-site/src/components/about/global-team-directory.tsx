import { useEffect, useState } from "react";
import type { Region } from "@workspace/api-zod/browser";
import { aboutRegions, regionalCredentialLookup, SAUDI_PARTNER_LICENCE, SAUDI_LAWYER_DIRECTORY, syrianPartners } from "./about-content";
import { GLOBAL_ABOUT_JURISDICTIONS, globalAboutContent } from "./global-about-content";
import { TeamDirectoryEntries, TeamDirectoryFlag } from "./team-directory-entries";

type Language = "en" | "ar";

function CountryGroup({ region, language, selected }: { region: Region; language: Language; selected: boolean }) {
  const id = `about-country-${region}`;
  const name = region === "uae"
    ? (language === "ar" ? "الإمارات العربية المتحدة" : "United Arab Emirates")
    : aboutRegions[region][language].country;
  const ar = language === "ar";
  const lookup = regionalCredentialLookup[region][language];
  return <article hidden={!selected} className="team-directory__country" aria-labelledby={`${id}-heading`}>
    <header className="sr-only">
      <h3 id={`${id}-heading`}>{name}</h3>
    </header>
    <div className="team-directory__entries">
      <TeamDirectoryEntries region={region} language={language} />
      <div className="team-directory__description">
        {region === "sa" && <p>{ar ? "رخصة المحامي عبدالله العنزي" : "Abdullah Al-Anzi’s lawyer licence"} <bdi dir="ltr">{SAUDI_PARTNER_LICENCE}</bdi>. <a className="about-text-link" href={SAUDI_LAWYER_DIRECTORY[language]}>{ar ? "تحقّق من حالة الترخيص" : "Check the lawyer’s licence"}</a></p>}
        {region === "syr" && <p>{syrianPartners[language][1].licenceLabel} <bdi dir="ltr">{syrianPartners[language][1].licence}</bdi>.</p>}
        <p>{lookup.text}</p>
        <a className="about-text-link" href={lookup.directory.url}>{lookup.directory.label}</a>
      </div>
    </div>
  </article>;
}

export function GlobalTeamDirectory({ language }: { language: Language }) {
  const c = globalAboutContent[language];
  const [active, setActive] = useState<Region>("sa");
  useEffect(() => {
    // Keep the chosen office in place while scrolling to other chapters.
    const selectCountry = () => {
      const next = GLOBAL_ABOUT_JURISDICTIONS.find(region => window.location.hash === "#about-country-" + region);
      if (next) setActive(next);
    };
    selectCountry();
    window.addEventListener("hashchange", selectCountry);
    return () => window.removeEventListener("hashchange", selectCountry);
  }, []);
  return <section id="team-office" className="chapter about-teams" aria-labelledby="about-team-heading">
    {GLOBAL_ABOUT_JURISDICTIONS.map(region => <span className="about-team-anchor" key={region} id={`about-country-${region}`} />)}
    <div className="about-shell team-directory">
      <header id="about-partner-heading" className="about-team-intro">
        <h2 id="about-team-heading">{c.countriesTitle}</h2>
        <p>{c.countriesIntro}</p>
      </header>
      <nav className="about-team-choices" aria-label={c.countriesTitle}>
        {GLOBAL_ABOUT_JURISDICTIONS.map(region => <a key={region} href={`#about-country-${region}`} aria-current={active === region ? "location" : undefined}>
          <img alt="" loading="lazy" src={`/images/optimized/home-services-${region}.webp`} />
          <TeamDirectoryFlag region={region} />
          {region === "uae" ? (language === "ar" ? "الإمارات" : "UAE") : aboutRegions[region][language].country}
        </a>)}
      </nav>
      <div className="team-directory__register" aria-live="polite">
        {GLOBAL_ABOUT_JURISDICTIONS.map(region => <CountryGroup key={region} region={region} language={language} selected={active === region} />)}
      </div>
    </div>
  </section>;
}
