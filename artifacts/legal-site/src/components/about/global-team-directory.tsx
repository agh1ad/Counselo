import type { Region } from "@workspace/api-zod/browser";
import { aboutRegions, regionalCredentialLookup, SAUDI_PARTNER_LICENCE, SAUDI_LAWYER_DIRECTORY, syrianPartners } from "./about-content";
import { GLOBAL_ABOUT_JURISDICTIONS, globalAboutContent } from "./global-about-content";
import { TeamDirectoryEntries, TeamDirectoryFlag } from "./team-directory-entries";

type Language = "en" | "ar";

function CountryGroup({ region, language }: { region: Region; language: Language }) {
  const id = `about-country-${region}`;
  const name = region === "uae"
    ? (language === "ar" ? "الإمارات العربية المتحدة" : "United Arab Emirates")
    : aboutRegions[region][language].country;
  const ar = language === "ar";
  const lookup = regionalCredentialLookup[region][language];
  return <article id={id} className="team-directory__country" aria-labelledby={`${id}-heading`}>
    <header className="team-directory__country-heading">
      <TeamDirectoryFlag region={region} />
      <h3 id={`${id}-heading`}>{name}</h3>
    </header>
    <div className="team-directory__entries">
      <p>{aboutRegions[region][language].focus}</p>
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
  return <section id="team-office" className="about-shell team-directory" aria-labelledby="about-team-heading">
    <header id="about-partner-heading" className="team-directory__intro">
      <h2 id="about-team-heading">{c.countriesTitle}</h2>
      <p>{c.countriesIntro}</p>
    </header>
    <div className="team-directory__register">
      {GLOBAL_ABOUT_JURISDICTIONS.map(region => <CountryGroup key={region} region={region} language={language} />)}
    </div>
  </section>;
}
