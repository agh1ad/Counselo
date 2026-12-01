import { MessageSquareText } from "lucide-react";
import { Link } from "wouter";

type SaudiDiscussionLinkProps = {
  href: string;
  isArabic: boolean;
  position: "service-hero" | "problem-hero";
};

export function SaudiDiscussionLink({ href, isArabic, position }: SaudiDiscussionLinkProps) {
  return (
    <Link href={href} data-cta="contact" data-conversion-position={position} data-region="sa" data-lang={isArabic ? "ar" : "en"} className="inline-flex items-center gap-2 bg-[#d5ae5d] px-5 py-3 font-bold text-[#0d3e2a] transition-colors hover:bg-[#e0bd73]">
      <MessageSquareText size={18} aria-hidden="true" />{isArabic ? "ابدأ مناقشة مجانية" : "Start a free discussion"}
    </Link>
  );
}
