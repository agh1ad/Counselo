import { Link } from "wouter";
import { ArrowRight, Mail, MessageCircle } from "lucide-react";
import { COUNSELO_ABOUT_PATHS, COUNSELO_BRAND, COUNSELO_CONTACT_PATHS } from "@workspace/api-zod/browser";
import { useLanguage } from "@/contexts/LanguageContext";
import { navigationCountries } from "./navigation-countries";
import { useRegion } from "@/contexts/RegionContext";

const brandMark = "/images/optimized/counselo-footer-logo.png";

export function Footer() {
  const { t, lang } = useLanguage();
  const { regionPrefix, isSharedPath } = useRegion();
  const isArabic = lang === "ar";
  const f = t.footer;
  const home = isArabic ? "/ar" : "/";
  const prefix = isArabic ? "/ar" : "";
  const brandName = COUNSELO_BRAND[lang];
  const jurisdictionHeading = isArabic ? "الخدمات بحسب الدولة" : "Services by country";

  return (
    <footer className="uae-reference-footer regional-reference-footer">
      <div className="uae-reference-footer__main">
        <div className="uae-reference-footer__brand">
          <Link href={home} className="uae-reference-footer__lockup">
            <img src={brandMark} alt="" width="40" height="40" loading="lazy" decoding="async" />
            <span>{brandName}</span>
          </Link>
          <p>{isArabic ? "استشارات أونلاين. وتمثيل من فريق واحد." : "Online Advice. One Team Through Representation."}</p>
          <p>{isArabic ? "أسسها المحامي عمر البغدادي" : "Founded by Lawyer Omar Al-Baghdadi"}</p>

          <p className="mt-3 max-w-md text-xs leading-relaxed text-muted-foreground">
            {isArabic
              ? "وجهة واحدة أونلاين لخدماتك القانونية. يضم فريق كاونسلو محامين ومكاتب مرخّصة محلياً، ويتولى الاستشارة والعقود والتمثيل والمتابعة. ويتولى الفريق نفسه التواصل معك أونلاين والحضور المحلي المطلوب بأعضائه المرخّصين في الدولة المعنية."
              : "One online destination for your legal needs. CounselO’s team comprises locally licensed lawyers and law offices, handling advice, contracts, representation and follow-up. The same team handles your online communication and required local attendance through its appropriately licensed members."}
          </p>
        </div>
        <nav className="regional-reference-footer__practice" aria-label={jurisdictionHeading}>
          <h3>{jurisdictionHeading}</h3>
          {navigationCountries.map(country => <Link key={country.id} href={`/${country.id}${prefix}/services`}>{country[lang]}<ArrowRight /></Link>)}
          {!isSharedPath && <details className="footer-practice-contents">
            <summary>{f.practiceAreasHeading}</summary>
            <div className="footer-practice-links">{f.practiceAreaLinks.map(link => <Link key={link.href} href={regionPrefix + link.href}>{link.label}<ArrowRight /></Link>)}</div>
          </details>}
        </nav>
        <nav aria-label={isArabic ? "روابط سريعة" : "Quick links"}>
          <h3>{f.quickLinksHeading}</h3>
          <Link href={home}>{f.links.home}<ArrowRight /></Link>
          <Link href={COUNSELO_ABOUT_PATHS[lang]}>{isArabic ? "عن كاونسلو" : "About CounselO Legal"}<ArrowRight /></Link>
          <Link href={`${prefix}/our-work`}>{isArabic ? "أعمالنا" : "Our Work"}<ArrowRight /></Link>
          <Link href={`${prefix}/legal-library`}>{isArabic ? "المكتبة القانونية" : "Legal Library"}<ArrowRight /></Link>
          <Link href={isArabic ? "/blog/ar" : "/blog"}>{isArabic ? "المقالات القانونية" : "Legal Articles"}<ArrowRight /></Link>
          <Link href={`${prefix}/urgent-legal-assistance`}>{isArabic ? "المساعدة القانونية العاجلة" : "Urgent Legal Assistance"}<ArrowRight /></Link>
        </nav>
        <div className="uae-reference-footer__contact">
          <h3>{isArabic ? "تواصل معنا" : "Contact Us"}</h3>
          <Link href={COUNSELO_CONTACT_PATHS[lang]}>{isArabic ? "بيانات التواصل مع الفريق" : "Team contact details"}<ArrowRight /></Link>
          <a href={`tel:${f.phone.replace(/[^+\d]/g, "")}`}><MessageCircle aria-hidden="true" /><bdi dir="ltr">{f.phone}</bdi></a>
          <a href={`mailto:${f.email}`}><Mail aria-hidden="true" /><bdi>{f.email}</bdi></a>
        </div>
      </div>
      <section className="legal-network-footer" aria-labelledby="legal-network-footer-title">
        <div className="legal-network-footer__intro">
          <h2 id="legal-network-footer-title">{isArabic ? "شبكة عمر البغدادي القانونية" : "Omar Al-Baghdadi Legal Network"}</h2>
          <p>{isArabic ? "تعرّف عبر المواقع المهنية على خبرة الفريق ومؤسسه ومكاتب المحاماة التي يضمها." : "Explore the team’s experience, founder and member law offices through their professional websites."}</p>
        </div>
        <nav className="legal-network-footer__list" aria-label={isArabic ? "مواقع شبكة عمر البغدادي القانونية" : "Omar Al-Baghdadi Legal Network websites"}>
          <a href={isArabic ? "https://omarbaghdadi.com/ar" : "https://omarbaghdadi.com"} target="_blank" rel="noopener noreferrer" className="legal-network-footer__item">
            <img src="https://omarbaghdadi.com/favicon-ob.png" alt="" width="34" height="34" loading="lazy" decoding="async" className="legal-network-footer__icon" />
            <span><strong>{isArabic ? "عمر البغدادي" : "Omar Al-Baghdadi"}</strong><small>{isArabic ? "الموقع المهني الرسمي" : "Official professional profile"}</small></span>
          </a>
          <div className="legal-network-footer__item is-current" aria-current="page">
            <img src="/images/optimized/counselo-network-icon.webp" alt="" width="34" height="34" loading="lazy" decoding="async" className="legal-network-footer__icon" />
            <span><strong>{brandName}</strong><small>{isArabic ? "الاستشارة والتمثيل القانوني · الموقع الحالي" : "Legal advice and representation · Current site"}</small></span>
          </div>
          <a href={isArabic ? "https://www.baghdadilaw.co/ar/who-we-are" : "https://www.baghdadilaw.co/who-we-are"} target="_blank" rel="noopener noreferrer" className="legal-network-footer__item">
            <img src="https://www.baghdadilaw.co/favicon-48x48.png" alt="" width="34" height="34" loading="lazy" decoding="async" className="legal-network-footer__icon" />
            <span><strong>{isArabic ? "البغدادي للمحاماة" : "BaghdadiLaw"}</strong><small>{isArabic ? "مكتب محاماة تأسس عام 1957" : "Law firm established in 1957"}</small></span>
          </a>
        </nav>
      </section>
      <div className="uae-reference-footer__bottom">
        <span>&copy; {new Date().getFullYear()} {brandName}. {f.copyright}</span>
        <details className="footer-practice-contents">
          <summary>{isArabic ? "الخصوصية وشروط الخدمة" : "Privacy and terms"}</summary>
          {navigationCountries.map(country => <div key={country.id} className="counselo-footer-policy">
            <strong>{country[lang]}</strong>
            <Link href={`/${country.id}${prefix}/privacy-policy`} aria-label={`${f.privacy} · ${country[lang]}`}>{f.privacy}</Link>
            <Link href={`/${country.id}${prefix}/terms-of-service`} aria-label={`${f.terms} · ${country[lang]}`}>{f.terms}</Link>
          </div>)}
        </details>
      </div>
    </footer>
  );
}
