import type { SiteCrumb } from "./site-hierarchy";

export function breadcrumbNavHtml(trail: readonly SiteCrumb[], language: "en" | "ar", escapeHtml: (value: string) => string): string {
  const items = trail.map(({ path, name }, index) => {
    const separator = index ? '<span aria-hidden="true" class="site-breadcrumbs__separator">/</span>' : "";
    const label = index === trail.length - 1
      ? `<span aria-current="page">${escapeHtml(name)}</span>`
      : `<a href="${escapeHtml(path)}">${escapeHtml(name)}</a>`;
    return `<li>${separator}${label}</li>`;
  });
  return `<nav class="site-breadcrumbs" aria-label="${language === "ar" ? "مسار التنقل" : "Breadcrumb"}"><ol>${items.join("")}</ol></nav>`;
}
