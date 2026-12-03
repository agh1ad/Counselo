import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { routeToFlatFilename } from "./public-site-policy";

/** Only these page templates display changing CMS data outside the publication routes. */
export function displaysPublicationCards(path: string): boolean {
  return ["/", "/ar", "/about", "/ar/about", "/legal-library", "/ar/legal-library"].includes(path)
    || (/^\/(sa|syr|uae)(?:\/ar)?\/services(?:\/[^/]+){0,2}$/.test(path)
      && !path.endsWith("/urgent-legal-assistance"));
}

export function renderedRouteIndex(routes: string[], redirects: Record<string, string>) {
  const canonical = new Set(routes);
  const files = new Map<string, string>();
  for (const route of routes) files.set(routeToFlatFilename(route).toLowerCase(), route);
  for (const [route, destination] of Object.entries(redirects)) files.set(routeToFlatFilename(route).toLowerCase(), destination);
  return {
    canonical,
    alias(path: string): string | undefined {
      let decoded: string;
      try { decoded = decodeURIComponent(path); } catch { return undefined; }
      const clean = posix.normalize(decoded).replace(/\/+$/, "") || "/";
      if (canonical.has(clean)) return clean === path || encodeURI(clean) === path ? undefined : clean;
      if (clean.toLowerCase() === "/index.html") return "/";
      const file = clean.toLowerCase().startsWith("/__pages/") ? clean.slice("/__pages/".length) : routeToFlatFilename(clean);
      return files.get(file.toLowerCase());
    },
  };
}

export function loadRenderedRoutes(dist: string) {
  const manifest = JSON.parse(readFileSync(join(dist, "audit-route-inventory.json"), "utf8"));
  return renderedRouteIndex(manifest.routes, manifest.redirects ?? {});
}
