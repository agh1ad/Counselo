import { createHash } from "node:crypto";

function attribute(tag: string, name: string): string {
  return new RegExp(`\\s${name}=(["'])([\\s\\S]*?)\\1`, "i").exec(tag)?.[2] ?? "";
}

function normalize(text: string): string {
  return text.replace(/&(amp|quot|apos|lt|gt|nbsp|#39|#x27|#x2F);/gi, (entity) => {
    const entities: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", "#39": "'", "#x27": "'", "#x2f": "/" };
    return entities[entity.slice(1, -1).toLowerCase()];
  }).replace(/\s+/g, " ").trim();
}

/** Hash crawler-visible editorial content, independent of Vite assets, markup classes and hydration data. */
export function semanticPageFingerprint(html: string): string {
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
  const main = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1];
  if (!main || !/<h1\b/i.test(main)) throw new Error("No rendered main content with a heading");
  const metadata: string[] = [];
  for (const [tag] of head.matchAll(/<(?:meta|link)\b[^>]*>/gi)) {
    const name = (attribute(tag, "name") || attribute(tag, "property")).toLowerCase();
    const rel = attribute(tag, "rel").toLowerCase();
    if (name === "og:updated_time" || name === "article:modified_time") continue;
    if (["robots", "description", "googlebot", "bingbot"].includes(name) || /^(og:|twitter:|article:)/.test(name)) {
      metadata.push(name + "=" + normalize(attribute(tag, "content")));
    }
    if (rel === "canonical" || (rel === "alternate" && attribute(tag, "hreflang"))) {
      metadata.push(rel + ":" + attribute(tag, "hreflang") + "=" + normalize(attribute(tag, "href")));
    }
  }
  const schema: string[] = [];
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (attribute(" " + match[1], "type") === "application/ld+json") schema.push(JSON.stringify(JSON.parse(match[2]), (key, value) => key === "dateModified" ? undefined : value));
  }
  const clean = main.replace(/<!--[^]*?-->|<(script|style|svg)\b[^>]*>[^]*?<\/\1>/gi, "");
  const links = [...clean.matchAll(/<(a|img)\b[^>]*>/gi)].map(([tag, type]) =>
    type.toLowerCase() === "a" ? normalize(attribute(tag, "href")) : normalize(attribute(tag, "alt")),
  );
  const title = normalize(head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  return createHash("sha256").update(JSON.stringify([
    title, metadata.sort(), schema.sort(), links, normalize(clean.replace(/<[^>]+>/g, " ")),
  ])).digest("hex");
}
