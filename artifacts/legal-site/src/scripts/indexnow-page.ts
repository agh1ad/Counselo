import { createHash } from "node:crypto";
import { DomUtils, parseDocument } from "htmlparser2";

type Node = ReturnType<typeof parseDocument>["children"][number];
type Element = ReturnType<typeof DomUtils.findAll>[number];

const whitespace = (value = "") => value.replace(/\s+/g, " ").trim();
const tokens = (value = "") => whitespace(value).toLowerCase().split(" ").filter(Boolean).sort();
const headLinkRels = new Set(["canonical", "alternate", "author", "license", "next", "prev", "related", "shortlink"]);

/** Object key order has no meaning in JSON-LD or in public CMS records. Array order is retained. */
export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]))
      : item);
}

function readerText(node: Node): string {
  if (node.type === "text") return node.data;
  if (node.type !== "tag" || ["svg", "template", "noscript"].includes(node.name)) return "";
  return node.children.map(readerText).join(" ");
}

function relatedSection(link: Element): string {
  for (let node = link.parent; node && "attribs" in node; node = node.parent) {
    const heading = node.attribs["aria-labelledby"]?.split(/\s+/).find(id => /^(related-|latest-content-)/.test(id));
    if (heading) return heading;
  }
  return "";
}

/** The build and the live observer use the same crawler-facing fields. */
export function indexNowPage(html: string) {
  const elements = DomUtils.findAll(() => true, parseDocument(html).children);
  const main = elements.find(node => node.name === "main");
  if (!main || !DomUtils.existsOne(node => node.name === "h1", main.children)) throw new Error("No rendered main content with a heading");
  const root = elements.find(node => node.name === "html");
  const titleElement = elements.find(node => node.name === "title");
  const title = titleElement && whitespace(readerText(titleElement));
  const metadata: string[] = [], schemas: string[] = [], canonicals: string[] = [];
  const dates: string[][] = [], links: string[][] = [], images: string[] = [];
  let robotsBlocked = false;

  for (const node of elements) {
    const a = node.attribs;
    if (node.name === "meta") {
      for (const key of ["name", "property", "itemprop", "http-equiv"]) {
        if (!a[key]) continue;
        const name = a[key].trim().toLowerCase();
        const value = whitespace(a.content);
        metadata.push(JSON.stringify([key, name, value]));
        if (["robots", "googlebot", "bingbot"].includes(name) && /\b(noindex|none)\b/i.test(value)) robotsBlocked = true;
      }
    } else if (node.name === "link") {
      const rel = tokens(a.rel).filter(value => headLinkRels.has(value));
      if (rel.length) metadata.push(JSON.stringify([rel, a.href, a.hreflang, a.type, a.media, a.title]));
      if (rel.includes("canonical")) canonicals.push(a.href ?? "");
    } else if (node.name === "script" && a.type?.trim().toLowerCase() === "application/ld+json") {
      schemas.push(stableJson(JSON.parse(DomUtils.textContent(node))));
    } else if (node.name === "time" && a.datetime !== undefined) {
      dates.push([a.datetime.trim(), whitespace(readerText(node))]);
    } else if (node.name === "a" && a.href !== undefined) {
      links.push([a.href.trim(), whitespace(readerText(node)), whitespace(a["aria-label"]), whitespace(a.title),
        tokens(a.rel).join(" "), a.hreflang ?? "", relatedSection(node)]);
    } else if (node.name === "img" && a.alt) {
      images.push(whitespace(a.alt));
    }
  }
  const digest = createHash("sha256").update(JSON.stringify([
    root?.attribs.lang, root?.attribs.dir, title, metadata.sort(),
    schemas.sort(), dates, links, images, whitespace(readerText(main)),
  ])).digest("hex");
  // Navigation, related links and hydration payloads can survive a missing article.
  const article = DomUtils.findOne(node => node.attribs.id === "article-content" ||
    tokens(node.attribs.class).includes("legal-article-body"), main.children);
  const hasArticleBody = !!article && /[\p{L}\p{N}]/u.test(readerText(article));
  return { digest, canonicals, robotsBlocked, title, hasArticleBody };
}
