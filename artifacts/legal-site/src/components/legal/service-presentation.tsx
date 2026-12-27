import type { ReactNode } from "react";
import { ArrowDown } from "lucide-react";
import { getServiceDefinition, type SiteCrumb } from "@workspace/api-zod/browser";
import { useRegion } from "@/contexts/RegionContext";
import { SiteBreadcrumbs } from "@/components/seo/site-breadcrumbs";
import "./service-presentation.css";

function coverArt(topic: string, saudi: boolean) {
  switch (topic) {
    case "family-law": return "practice-family";
    case "real-estate": return "practice-property";
    case "business-law": return saudi ? "practice-business" : "practice-commerce";
    case "urgent-legal-assistance": return "practice-urgent";
    case "contracts": return "home-pen";
    case "criminal-law": return "home-justice";
    case "administrative-law": return "home-arches";
    case "civil-procedure": return "home-library";
    default: return "practice-" + topic;
  }
}

type CoverProps = {
  service: string;
  trail: SiteCrumb[];
  title: string;
  summary: string;
  issues?: boolean;
  children?: ReactNode;
};

export function ServiceCover({ service, trail, title, summary, issues, children }: CoverProps) {
  const { region, lang } = useRegion();
  const ar = lang === "ar";
  const urgent = service === "urgent-legal-assistance";
  const art = service === "corporate-commercial" ? "practice-corporate" : coverArt(getServiceDefinition(service, region)?.clusterSlug ?? service, region === "sa");
  const width = art.startsWith("practice-") ? 1536 : 1672;
  const image = "/images/optimized/" + art;
  return <div id="service-start" className="practice-cover" data-art={art} key={title}>
    <img className="practice-cover__image" src={image + "-" + width + ".webp"}
      srcSet={image + "-860.webp 860w, " + image + "-" + width + ".webp " + width + "w"}
      sizes="(max-width: 740px) 100vw, 75vw" fetchPriority="high" alt="" />
    <div className="practice-shell">
      <SiteBreadcrumbs trail={trail} lang={lang} />
      <div className="practice-cover__copy">
        <h1>{title}</h1>
        <p>{summary}</p>
        {children}
        <div className="practice-cover__links">
          <a href="#consultation-options">
            {urgent ? (ar ? "أرسل طلبك العاجل" : "Send an urgent request") : (ar ? "خيارات الاستشارة والأتعاب" : "Consultation fees")}
            <ArrowDown size={17} aria-hidden="true" />
          </a>
          <a href={issues ? "#service-issues" : "#service-coverage"}>
            {issues ? (ar ? "اختر مسألتك" : "Find your issue") : (ar ? "نطاق الخدمة" : "What we cover")}
            <ArrowDown size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  </div>;
}

export function ServicePresentation({ children, id }: { children: ReactNode; id?: string }) {
  const { lang } = useRegion();
  return <div className="practice-page" id={id} dir={lang === "ar" ? "rtl" : "ltr"}>
    {children}
  </div>;
}
