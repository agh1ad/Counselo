import type { SiteCrumb } from "@workspace/api-zod/browser";
import { Link } from "wouter";

type Props = { trail: readonly SiteCrumb[]; lang: "ar" | "en"; className?: string };

export function SiteBreadcrumbs({ trail, lang, className = "" }: Props) {
  return <nav aria-label={lang === "ar" ? "مسار التنقل" : "Breadcrumb"} className={`site-breadcrumbs ${className}`.trim()}>
    <ol>{trail.map(({ name, path }, index) => <li key={path}>
      {index > 0 && <span aria-hidden="true" className="site-breadcrumbs__separator">/</span>}
      {index === trail.length - 1 ? <span aria-current="page">{name}</span> : <Link href={path}>{name}</Link>}
    </li>)}</ol>
  </nav>;
}
