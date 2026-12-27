import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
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
  return <article inert={!selected} aria-hidden={!selected} className="team-directory__country" data-region={region} aria-labelledby={`${id}-heading`}>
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

const rotationDelay = 5_000;

export function GlobalTeamDirectory({ language, motion }: { language: Language; motion: boolean }) {
  const c = globalAboutContent[language];
  const [active, setActive] = useState<Region>("sa");
  const [paused, setPaused] = useState(false);
  const [reading, setReading] = useState(false);
  const choices = useRef<HTMLElement>(null);
  const rotating = motion && !paused && !reading;
  const playbackLabel = paused
    ? (language === "ar" ? "استئناف التبديل بين الدول" : "Resume country rotation")
    : (language === "ar" ? "إيقاف التبديل بين الدول" : "Pause country rotation");

  useEffect(() => {
    const selectCountry = () => {
      const next = GLOBAL_ABOUT_JURISDICTIONS.find(region => window.location.hash === "#about-country-" + region);
      if (next) setActive(next);
    };
    selectCountry();
    window.addEventListener("hashchange", selectCountry);
    return () => window.removeEventListener("hashchange", selectCountry);
  }, []);

  useEffect(() => {
    const element = choices.current;
    if (!element || !rotating) return;
    let visible = false;
    let timer: number | undefined;
    function restart() {
      window.clearInterval(timer);
      if (!visible || document.hidden) return;
      timer = window.setInterval(() => {
        setActive(current => {
          const next = GLOBAL_ABOUT_JURISDICTIONS.indexOf(current) + 1;
          return GLOBAL_ABOUT_JURISDICTIONS[next % GLOBAL_ABOUT_JURISDICTIONS.length];
        });
      }, rotationDelay);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.5;
      restart();
    }, { rootMargin: "-81px 0px 0px", threshold: 0.5 });
    observer.observe(element);
    document.addEventListener("visibilitychange", restart);
    window.addEventListener("hashchange", restart);
    element.addEventListener("click", restart);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", restart);
      window.removeEventListener("hashchange", restart);
      element.removeEventListener("click", restart);
    };
  }, [rotating]);

  return <section id="team-office" className="chapter about-teams" aria-labelledby="about-team-heading">
    {GLOBAL_ABOUT_JURISDICTIONS.map(region => <span className="about-team-anchor" key={region} id={`about-country-${region}`} />)}
    <div className="about-shell team-directory"
      onFocusCapture={event => setReading(event.target.matches(".team-directory__register a, .about-team-choices a:focus-visible"))}
      onBlurCapture={() => setReading(false)}>
      <header id="about-partner-heading" className="about-team-intro">
        <div className="about-team-title">
          <h2 id="about-team-heading">{c.countriesTitle}</h2>
          {motion && <button type="button" className="about-team-playback" aria-label={playbackLabel}
            title={playbackLabel} onClick={() => setPaused(value => !value)}>
            {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          </button>}
        </div>
        <p>{c.countriesIntro}</p>
      </header>
      <nav className="about-team-choices" ref={choices} aria-label={c.countriesTitle}>
        {GLOBAL_ABOUT_JURISDICTIONS.map(region => <a key={region} href={`#about-country-${region}`} onClick={() => setActive(region)} aria-current={active === region ? "location" : undefined}>
          <img alt="" loading="lazy" data-skyline={region} src={`/images/optimized/home-services-${region}.webp`} />
          <TeamDirectoryFlag region={region} />
          {region === "uae" ? (language === "ar" ? "الإمارات" : "UAE") : aboutRegions[region][language].country}
        </a>)}
      </nav>
      <div className="team-directory__register" aria-live={rotating ? "off" : "polite"}>
        {GLOBAL_ABOUT_JURISDICTIONS.map(region => <CountryGroup key={region} region={region} language={language} selected={active === region} />)}
      </div>
    </div>
  </section>;
}
