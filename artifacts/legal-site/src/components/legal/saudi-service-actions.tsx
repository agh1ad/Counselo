import { MessageSquareText, Phone } from "lucide-react";
import { Link } from "wouter";
import type { ConsultationPrice } from "@workspace/api-zod/browser";
import { ConsultationPriceCard } from "./consultation-price";

type SaudiServiceActionsProps = {
  isArabic: boolean;
  position: "service-hero" | "problem-hero";
  generalHref: string;
  representationHref: string;
  whatsappHref: string;
  consultationHref: string;
  price?: ConsultationPrice;
};

export function SaudiServiceActions({ isArabic, position, generalHref, representationHref, whatsappHref, consultationHref, price }: SaudiServiceActionsProps) {
  const language = isArabic ? "ar" : "en";
  return <>
    <p className="mb-5 max-w-3xl border-s-[3px] border-[#d5ae5d] ps-4 text-lg leading-[1.75] font-medium text-white lg:text-xl lg:leading-[1.75]">{isArabic
      ? "المناقشة الأولى مجانية لتشرح مسألتك ونحدّد معك الأسئلة القانونية. نمثّلك من خلال محامينا المرخّصين في السعودية، ونتفق معك على نطاق العمل وأتعابه قبل البدء."
      : "The initial discussion is free. Tell us what happened so we can identify your legal questions. We represent you through our Saudi-licensed lawyers and agree the scope and fees with you before we start."}</p>
    <div className="mb-6 flex flex-wrap items-center gap-4">
      <Link href={generalHref} data-cta="contact" data-conversion-position={position} data-region="sa" data-lang={language} className="inline-flex items-center gap-2 bg-[#d5ae5d] px-5 py-3 font-bold text-[#0d3e2a] transition-colors hover:bg-[#e0bd73]">
        <MessageSquareText size={18} />{isArabic ? "ابدأ مناقشة مجانية" : "Start a free discussion"}
      </Link>
      <Link href={representationHref} data-cta="contact" data-conversion-position={position} data-region="sa" data-lang={language} className="inline-flex items-center gap-2 border border-white/45 px-5 py-3 font-semibold text-white transition-colors hover:bg-white/10">
        {isArabic ? "اطلب تمثيلاً قانونياً" : "Request legal representation"}
      </Link>
      <a href={whatsappHref} target="_blank" rel="noopener noreferrer" data-cta="whatsapp" data-conversion-position={position} data-region="sa" data-lang={language} className="inline-flex items-center gap-2 py-3 text-white underline underline-offset-4">
        <Phone size={16} /> WhatsApp
      </a>
    </div>
    {price && <ConsultationPriceCard price={price} isArabic={isArabic} consultationHref={consultationHref} />}
  </>;
}
