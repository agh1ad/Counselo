import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import baseline from "../data/static-revision-baseline.json";
import type { PageDates } from "../lib/site-content-dates.js";

const date = z.union([z.iso.date(), z.iso.datetime({ offset: true })]);
const manifest = z.object({
  version: z.literal(1),
  pages: z.record(z.string(), z.string().regex(/^[a-f0-9]{64}$/)),
  staticDates: z.record(z.string(), date),
});

type PriorRelease = z.infer<typeof manifest>;

export function resolveStaticDates(
  hashes: Record<string, string>, prior: PriorRelease | undefined, revisionDate?: string,
): PageDates {
  if (revisionDate !== undefined) {
    date.parse(revisionDate);
    if (Date.parse(revisionDate) > Date.now()) throw new Error("The publication revision date is in the future");
  }
  const dates: PageDates = {};
  for (const [path, digest] of Object.entries(hashes)) {
    const priorDate = prior?.staticDates[path];
    if (prior?.pages[path] === digest) {
      if (priorDate) dates[path] = priorDate;
    } else if (prior && revisionDate) {
      if (priorDate && Date.parse(revisionDate) < Date.parse(priorDate)) {
        throw new Error(`Revision date predates the previous change to ${path}`);
      }
      dates[path] = revisionDate;
    }
  }
  return dates;
}

export async function loadStaticPageDates(hashes: Record<string, string>): Promise<PageDates> {
  let prior: PriorRelease | undefined;
  try {
    const response = await fetch("https://counselo-legal.com/search-freshness.json", {
      cache: "no-cache", redirect: "error", signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 404) {
      // Bootstrap against the audited December 3 hierarchy release.
      prior = manifest.parse(baseline);
    } else if (response.ok) {
      prior = manifest.parse(await response.json());
    } else {
      throw new Error(`HTTP ${response.status}`);
    }
  } catch (error) {
    console.warn("Previous public release dates unavailable; omitting unverified static dates.", error instanceof Error ? error.message : "");
  }
  return resolveStaticDates(hashes, prior, process.env.STATIC_CONTENT_REVISED_AT);
}

export function applyStaticSitemapDates(xml: string, dates: PageDates): string {
  return xml.replace(/<url>[\s\S]*?<\/url>/g, entry => {
    const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (!loc) throw new Error("Static sitemap is missing a URL");
    const path = new URL(loc).pathname;
    const withoutDate = entry.replace(/\s*<lastmod>[^<]*<\/lastmod>/g, "");
    return dates[path] ? withoutDate.replace("</loc>", `</loc>\n    <lastmod>${date.parse(dates[path])}</lastmod>`) : withoutDate;
  });
}

export function writeStaticSitemapDates(source: string, output: string, dates: PageDates): void {
  for (const child of ["core", "sa-services", "uae-services", "syr-services"]) {
    const name = `sitemap-${child}.xml`;
    const xml = applyStaticSitemapDates(readFileSync(join(source, name), "utf8"), dates);
    writeFileSync(join(source, name), xml);
    writeFileSync(join(output, name), xml);
  }
}
