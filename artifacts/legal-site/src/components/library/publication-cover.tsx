import type { ReactNode } from "react";
import type { SiteCrumb } from "@workspace/api-zod/browser";
import { SiteBreadcrumbs } from "@/components/seo/site-breadcrumbs";

export function PublicationCover({ art, trail, lang, children }: {
  art: string; trail: SiteCrumb[]; lang: "ar" | "en"; children: ReactNode;
}) {
  const width = art.startsWith("practice-") ? 1536 : 1672;
  const image = "/images/optimized/" + art;
  return <header className="publication-cover" key={art}>
    <img className="publication-scene" alt="" fetchPriority="high"
      src={image + "-" + width + ".webp"}
      srcSet={image + "-860.webp 860w, " + image + "-" + width + ".webp " + width + "w"}
      sizes="(max-width: 640px) 860px, 100vw" />
    <div className="library-shell">
      <SiteBreadcrumbs trail={trail} lang={lang} />
      <div className="publication-copy">{children}</div>
    </div>
  </header>;
}
