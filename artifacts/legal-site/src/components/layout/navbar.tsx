import { Link, useLocation } from "wouter";
import { useLocationProperty } from "wouter/use-browser-location";
import { Menu, X, Pause, Play, ArrowRight, Globe2, Search, ChevronDown, House, BookOpen, BriefcaseBusiness, Users, Mail, Scale, FileText, Clock3, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { saudiServiceSearch } from "@/lib/saudi-service-search";
import { COUNSELO_ABOUT_PATHS, COUNSELO_BRAND, COUNSELO_CONTACT_PATHS, getAlternateLanguagePath, getServicesForRegion } from "@workspace/api-zod/browser";
import { useLanguage } from "@/contexts/LanguageContext";
import { useRegion } from "@/contexts/RegionContext";
import { readingSearchKey } from "@/lib/article-reading";
import { navigationCountries } from "./navigation-countries";
import { usePresentationMotion } from "../home/presentation-motion";
import "./navigation.css";

const brandMark = "/images/optimized/counselo-footer-logo.png";
export function Navbar() {
  const [location] = useLocation();
  const motion = usePresentationMotion();
  const [open, setOpen] = useState(false);
  const [servicesExpanded, setServicesExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);
  const { t, lang } = useLanguage();
  const { region, regionPrefix, isSharedPath } = useRegion();
  const ar = lang === "ar";
  const country = navigationCountries.find(item => item.id === region)!;
  const home = ar ? "/ar" : "/";
  const about = COUNSELO_ABOUT_PATHS[lang];
  const suffix = useLocationProperty(() => window.location.search + window.location.hash, () => "");
  const alternatePage = getAlternateLanguagePath(location + suffix);
  const library = ar ? "/ar/legal-library" : "/legal-library";
  const blog = ar ? "/blog/ar" : "/blog";
  const work = ar ? "/ar/our-work" : "/our-work";
  const contact = COUNSELO_CONTACT_PATHS[lang];
  const serviceIndex = `${regionPrefix}/services`;
  const isSaudiPage = /^\/sa(?:\/|$)/.test(location);
  const directory = (id: string) => `/${id}${ar ? "/ar" : ""}/services`;
  const label = ar ? {
    menu: "القائمة", open: "فتح قائمة التصفح", close: "إغلاق قائمة التصفح", title: "تصفّح كاونسلو",
    intro: "الصفحات الرئيسية والخدمات القانونية واختيار الدولة.", primary: "الصفحات الرئيسية",
    services: "الخدمات القانونية", servicesHint: "اختر المجال القانوني الذي تحتاج إليه.", all: "جميع الخدمات",
    search: "ابحث عن خدمة قانونية", placeholder: "الأسرة، العقود، العمل…", clear: "مسح البحث",
    noResults: "لم نجد خدمة بهذا الاسم.", reset: "عرض جميع الخدمات", country: "اختر الاختصاص", countryHint: "اختر الدولة التي تتعلّق بها مسألتك القانونية.",
    library: "المكتبة القانونية", articles: "المقالات القانونية", work: "أعمالنا", about: "من نحن", contact: "تواصل معنا",
    urgent: "مساعدة قانونية عاجلة", online: "خدمات قانونية متكاملة أونلاين", global: "الخدمات بحسب الدولة",
    language: "English — التبديل إلى الإنجليزية", found: "النتائج",
  } : {
    menu: "Menu", open: "Open navigation menu", close: "Close navigation menu", title: "Explore CounselO",
    intro: "Main pages, legal services and country selection.", primary: "Main pages",
    services: "Legal services", servicesHint: "Find the right practice area for your matter.", all: "All services",
    search: "Find a legal service", placeholder: "Family, contracts, employment…", clear: "Clear search",
    noResults: "No services match your search.", reset: "Show all services", country: "Choose a jurisdiction", countryHint: "Choose the country your legal matter concerns.",
    library: "Legal Library", articles: "Legal Articles", work: "Our Work", about: "About Us", contact: "Contact Us",
    urgent: "Urgent legal assistance", online: "Complete legal services online", global: "Services by country",
    language: "عربي — Switch to Arabic", found: "Results",
  };
  const primaryLinks = [
    { href: home, title: t.nav.home, Icon: House },
    { href: about, title: label.about, Icon: Users },
    { href: contact, title: label.contact, Icon: Mail },
    { href: library, title: label.library, Icon: BookOpen },
    { href: work, title: label.work, Icon: BriefcaseBusiness },
  ];
  const services = open && !isSharedPath
    ? getServicesForRegion(region).filter(service => service.kind !== "priority-intake")
    : [];
  const words = readingSearchKey(query).split(/\s+/).filter(Boolean);
  const matches = services.filter(service => {
    const translated = t.nav.servicesList.find(item => item.href === `/services/${service.slug}`)?.name ?? "";
    const text = readingSearchKey(`${service.titleEn} ${service.titleAr} ${translated}`);
    return words.every(word => text.includes(word));
  });
  const active = (href: string) => location === href || (href !== home && location.startsWith(`${href}/`));
  const close = () => setOpen(false);
  useEffect(() => { setOpen(false); setServicesExpanded(false); setQuery(""); }, [location, lang]);
  useEffect(() => { if (!open) { setQuery(""); setServicesExpanded(false); } }, [open]);

  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <header className="counselo-header" dir={ar ? "rtl" : "ltr"}>
      <div className="counselo-header__inner">
        <Link href={home} className="counselo-brand">
          <img src={brandMark} width="38" height="38" alt="" />
          <span><strong>{COUNSELO_BRAND[lang]}</strong><small>{label.online}</small></span>
        </Link>
        <a href={isSaudiPage ? serviceIndex : `${home}#services-by-country`} className="counselo-header__region"><Globe2 aria-hidden="true" />{isSaudiPage ? country[lang] : label.global}</a>
        <nav className="counselo-header__links" aria-label={label.primary}>
          <Link href={home} aria-current={location === home ? "page" : undefined}>{t.nav.home}</Link>
          <Link href={about} data-active={active(about)}>{label.about}</Link>
          <Link href={work} data-active={active(work)}>{label.work}</Link>
          <Link href={library} data-active={active(library)}>{label.library}</Link>
          <Link href={contact} data-active={active(contact)} className="counselo-header__consult">{label.contact}</Link>
        </nav>
        <div className="counselo-header__controls">
          <Link href={alternatePage} hrefLang={ar ? "en" : "ar"} onClick={close} className="counselo-language grid place-items-center" aria-label={label.language}><span lang={ar ? "en" : "ar"}>{ar ? "EN" : "ع"}</span></Link>
          <Dialog.Trigger asChild><button type="button" className="counselo-menu-trigger" aria-label={label.open}><Menu aria-hidden="true" /><span>{label.menu}</span></button></Dialog.Trigger>
        </div>
      </div>
    </header>
    <Dialog.Portal>
      <Dialog.Overlay className="counselo-menu-overlay" />
      <Dialog.Content className="counselo-menu" dir={ar ? "rtl" : "ltr"} onOpenAutoFocus={event => { event.preventDefault(); closeRef.current?.focus(); }}>
        <div className="counselo-menu__heading">
          <div><Dialog.Title>{label.title}</Dialog.Title><p>{isSharedPath ? label.global : country[lang]}</p></div>
          <Dialog.Description className="sr-only">{label.intro}</Dialog.Description>
          <button type="button" className="counselo-menu__motion" onClick={motion.toggle}
            aria-label={ar ? "مؤثرات الحركة" : "Page animations"} aria-pressed={motion.enabled}
            title={motion.enabled ? (ar ? "إيقاف مؤثرات الحركة" : "Pause page animations") : (ar ? "تشغيل مؤثرات الحركة" : "Play page animations")}>
            {motion.enabled ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
          </button>
          <Dialog.Close asChild><button ref={closeRef} type="button" className="counselo-menu__close" aria-label={label.close}><X aria-hidden="true" /></button></Dialog.Close>
        </div>
        <div className="counselo-menu__scroll">
          <div className="counselo-menu__body">
            <div className="counselo-menu__primary">
              <nav aria-label={label.primary}>
                <ul className="counselo-menu__primary-list">
                  {primaryLinks.map(({ href, title, Icon }) => <li key={href}>
                    <Link href={href} onClick={close} data-active={active(href)} aria-current={location === href ? "page" : undefined}><Icon aria-hidden="true" /><span>{title}</span><ArrowRight className="counselo-nav-arrow" aria-hidden="true" /></Link>
                    {href === library && <ul className="counselo-menu__sublist"><li>
                      <Link href={blog} onClick={close} data-active={active(blog)} aria-current={location === blog ? "page" : undefined}><FileText aria-hidden="true" /><span>{label.articles}</span><ArrowRight className="counselo-nav-arrow" aria-hidden="true" /></Link>
                    </li></ul>}
                  </li>)}
                </ul>
              </nav>
              <Link className="counselo-menu__urgent" href={isSharedPath ? `${ar ? "/ar" : ""}/urgent-legal-assistance` : `${serviceIndex}/urgent-legal-assistance`} onClick={close}><Clock3 aria-hidden="true" />{label.urgent}</Link>
            </div>
            <section className={`counselo-menu__services${servicesExpanded ? " is-expanded" : ""}`} aria-labelledby="navigation-services-title">
              {isSharedPath ? <>
                <h3 id="navigation-services-title">{label.country}</h3><p className="counselo-menu__hint">{label.countryHint}</p>
                <div className="counselo-menu__destinations">{navigationCountries.map(item => <Link key={item.id} href={directory(item.id)} onClick={close}><Globe2 aria-hidden="true" /><span><strong>{item[lang]}</strong><small>{label.services}</small></span><ArrowRight className="counselo-nav-arrow" aria-hidden="true" /></Link>)}</div>
              </> : <>
                <div className="counselo-menu__service-heading"><h3 id="navigation-services-title">{label.services}</h3><Link href={serviceIndex} onClick={close}>{label.all}<ArrowRight className="counselo-nav-arrow" aria-hidden="true" /></Link></div>
                <button type="button" className="counselo-menu__expand" aria-expanded={servicesExpanded} aria-controls="navigation-service-list" onClick={() => setServicesExpanded(value => !value)}><Scale aria-hidden="true" /><span>{label.services}</span><span className="counselo-menu__total">{services.length}</span><ChevronDown aria-hidden="true" /></button>
                <div className="counselo-menu__service-body" id="navigation-service-list">
                  <p className="counselo-menu__hint">{label.servicesHint}</p>
                  <label className="counselo-menu__search"><Search aria-hidden="true" /><span className="sr-only">{label.search}</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={label.placeholder} />{query && <button type="button" aria-label={label.clear} onClick={() => setQuery("")}><X aria-hidden="true" /></button>}</label>
                  {query && <p className="counselo-menu__result-count" role="status">{label.found}: {matches.length}</p>}
                  <nav className="counselo-menu__service-grid" aria-label={label.services}>{matches.map(service => <Link key={service.slug} href={`${serviceIndex}/${service.slug}`} onClick={close} data-active={active(`${serviceIndex}/${service.slug}`)}>{(region === "sa" ? saudiServiceSearch(service.slug, lang)?.label : undefined) ?? (ar ? service.titleAr : service.titleEn)}<ArrowRight className="counselo-nav-arrow" aria-hidden="true" /></Link>)}</nav>
                  {!matches.length && <div className="counselo-menu__empty"><p>{label.noResults}</p><button type="button" onClick={() => setQuery("")}>{label.reset}</button></div>}
                  <Link href={serviceIndex} className="counselo-menu__all-services" onClick={close}>{label.all}<ArrowRight className="counselo-nav-arrow" aria-hidden="true" /></Link>
                </div>
              </>}
            </section>
          </div>
        </div>
          <div className="counselo-menu__footer">
            <nav className="counselo-menu__countries" aria-label={label.country}><span><Globe2 aria-hidden="true" />{label.country}</span><div>{navigationCountries.map(item => <Link key={item.id} href={directory(item.id)} onClick={close} aria-current={!isSharedPath && region === item.id ? "location" : undefined}>{item[lang]}{!isSharedPath && region === item.id && <Check aria-hidden="true" />}</Link>)}</div></nav>
            <Link href={alternatePage} hrefLang={ar ? "en" : "ar"} className="counselo-menu__language" onClick={close} aria-label={label.language}><span lang={ar ? "en" : "ar"}>{ar ? "English" : "العربية"}</span><ArrowRight className="counselo-nav-arrow" aria-hidden="true" /></Link>
          </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
