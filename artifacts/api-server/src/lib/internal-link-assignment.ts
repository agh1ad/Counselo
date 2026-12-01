import { blogPostsTable, db, workSamplesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger.js";
import { extractResponsesOutputText } from "./openai-response.js";
import { articleContextRegion, getServicesForRegion, SERVICE_REGISTRY, workJurisdictionRegion, type Region } from "@workspace/api-zod";

type ServiceCatalog = ReadonlyArray<readonly [string, string]>;

export interface InternalLinkAssignment {
  relatedServiceSlugs: string[];
  relatedBlogSlugs: string[];
  relatedWorkSlugs: string[];
  assignedBy: "openai" | "fallback";
}

interface AssignmentTarget {
  kind: "blog" | "work";
  region?: Region;
  slug: string;
  title: string;
  summary: string;
  body: string;
}

interface Candidate {
  slug: string;
  title: string;
  summary: string;
}

const WORD_RE = /[\p{L}\p{N}]{3,}/gu;

function words(value: string): Set<string> {
  return new Set((value.toLowerCase().match(WORD_RE) ?? []).slice(0, 500));
}

function overlapScore(source: Set<string>, candidate: string): number {
  let score = 0;
  for (const word of words(candidate)) {
    if (source.has(word)) score += 1;
  }
  return score;
}

function rankCandidates(source: string, candidates: Candidate[], limit: number): string[] {
  const sourceWords = words(source);
  return candidates
    .map((candidate, index) => ({
      slug: candidate.slug,
      index,
      score: overlapScore(sourceWords, `${candidate.title} ${candidate.summary}`),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map(({ slug }) => slug);
}

function fallbackAssignment(
  target: AssignmentTarget,
  catalog: ServiceCatalog,
  blogs: Candidate[],
  work: Candidate[],
): InternalLinkAssignment {
  const source = `${target.title} ${target.summary} ${target.body}`;
  const sourceWords = words(source);
  const service = catalog
    .map(([slug, keywords], index) => ({
      slug,
      index,
      score: overlapScore(sourceWords, keywords),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)[0]?.slug ?? "contracts";

  return {
    relatedServiceSlugs: [service],
    relatedBlogSlugs: rankCandidates(source, blogs, 3),
    relatedWorkSlugs: rankCandidates(source, work, 3),
    assignedBy: "fallback",
  };
}

function uniqueAllowed(values: unknown, allowed: Set<string>, limit: number): string[] {
  if (!Array.isArray(values)) return [];
  const result: string[] = [];
  for (const value of values) {
    if (typeof value === "string" && allowed.has(value) && !result.includes(value)) {
      result.push(value);
      if (result.length === limit) break;
    }
  }
  return result;
}

async function askOpenAI(
  target: AssignmentTarget,
  catalog: ServiceCatalog,
  blogs: Candidate[],
  work: Candidate[],
): Promise<InternalLinkAssignment | null> {
  const apiKey = process.env["OPENAI_API_KEY"]?.trim();
  if (!apiKey) return null;

  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model:
          process.env["OPENAI_INTERNAL_LINK_MODEL"]?.trim() || "gpt-5.6-sol",
        input: [
          {
            role: "system",
            content:
              "You assign SEO internal links for a bilingual legal-services website. Select only candidate slugs supplied by the user. Choose the most topically relevant service and up to three genuinely related articles and work samples. Never invent a slug.",
          },
          {
            role: "user",
            content: JSON.stringify({
              target: {
                kind: target.kind,
                slug: target.slug,
                title: target.title.slice(0, 300),
                summary: target.summary.slice(0, 900),
                body: target.body.slice(0, 6_000),
              },
              serviceCandidates: catalog.map(([slug, keywords]) => ({ slug, keywords })),
              blogCandidates: blogs.slice(0, 40),
              workCandidates: work.slice(0, 40),
            }),
          },
        ],
        text: {
          format: {
            type: "json_schema",
            name: "internal_link_assignment",
            strict: true,
            schema: {
              type: "object",
              properties: {
                relatedServiceSlugs: {
                  type: "array",
                  items: { type: "string" },
                  minItems: 1,
                  maxItems: 2,
                },
                relatedBlogSlugs: {
                  type: "array",
                  items: { type: "string" },
                  maxItems: 3,
                },
                relatedWorkSlugs: {
                  type: "array",
                  items: { type: "string" },
                  maxItems: 3,
                },
              },
              required: ["relatedServiceSlugs", "relatedBlogSlugs", "relatedWorkSlugs"],
              additionalProperties: false,
            },
          },
        },
      }),
    });
    if (!response.ok) {
      logger.warn({ status: response.status }, "OpenAI internal-link assignment failed");
      return null;
    }
    const payload: unknown = await response.json();
    const outputText = extractResponsesOutputText(payload);
    if (!outputText) {
      logger.warn("OpenAI internal-link assignment returned no text output");
      return null;
    }
    const parsed = JSON.parse(outputText) as Record<string, unknown>;
    const relatedServiceSlugs = uniqueAllowed(
      parsed.relatedServiceSlugs,
      new Set(catalog.map(([slug]) => slug)),
      2,
    );
    if (!relatedServiceSlugs.length) return null;
    return {
      relatedServiceSlugs,
      relatedBlogSlugs: uniqueAllowed(parsed.relatedBlogSlugs, new Set(blogs.map(({ slug }) => slug)), 3),
      relatedWorkSlugs: uniqueAllowed(parsed.relatedWorkSlugs, new Set(work.map(({ slug }) => slug)), 3),
      assignedBy: "openai",
    };
  } catch (error) {
    logger.warn({ err: error }, "OpenAI internal-link assignment unavailable");
    return null;
  } finally {
    globalThis.clearTimeout(timeout);
  }
}

export async function assignInternalLinks(target: AssignmentTarget): Promise<InternalLinkAssignment> {
  const saudi = target.region === "sa";
  const services = saudi ? getServicesForRegion("sa").filter(service => service.kind !== "priority-intake") : SERVICE_REGISTRY;
  const catalog: ServiceCatalog = services.map(service => [service.slug, `${service.titleEn} ${service.titleAr} ${service.leadCategory}`]);
  const [publishedBlogs, publishedWork] = await Promise.all([
    db.select({
      slug: blogPostsTable.slug,
      titleEn: blogPostsTable.titleEn,
      titleAr: blogPostsTable.titleAr,
      excerptEn: blogPostsTable.excerptEn,
      excerptAr: blogPostsTable.excerptAr,
      jurisdiction: blogPostsTable.jurisdiction,
    }).from(blogPostsTable).where(eq(blogPostsTable.published, true)),
    db.select({
      slug: workSamplesTable.slug,
      titleEn: workSamplesTable.titleEn,
      titleAr: workSamplesTable.titleAr,
      summaryEn: workSamplesTable.summaryEn,
      summaryAr: workSamplesTable.summaryAr,
      jurisdictionEn: workSamplesTable.jurisdictionEn,
      jurisdictionAr: workSamplesTable.jurisdictionAr,
    }).from(workSamplesTable).where(eq(workSamplesTable.published, true)),
  ]);

  const blogs = publishedBlogs
    .filter(item => !saudi || articleContextRegion(item) === "sa")
    .filter(({ slug }) => slug !== target.slug)
    .map((item) => ({
      slug: item.slug,
      title: item.titleEn || item.titleAr,
      summary: item.excerptEn || item.excerptAr,
    }));
  const work = publishedWork
    .filter(item => !saudi || workJurisdictionRegion(item.jurisdictionEn, item.jurisdictionAr) === "sa")
    .filter(({ slug }) => slug !== target.slug)
    .map((item) => ({
      slug: item.slug,
      title: item.titleEn || item.titleAr,
      summary: item.summaryEn || item.summaryAr,
    }));

  return (await askOpenAI(target, catalog, blogs, work)) ?? fallbackAssignment(target, catalog, blogs, work);
}
