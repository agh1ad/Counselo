import { blogPostsTable, db, selectBlogPostSchema, selectWorkSampleSchema, workSamplesTable } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { publicationDataCache, PublicSnapshotUnavailableError } from "./publication-data-cache.js";
import { publicWorkFileCache, PublicWorkFileUnavailableError, type PublicWorkFile } from "./public-work-file-cache.js";
import { publicWorkColumns, workSourceFileSHA256 } from "./public-work-columns.js";

type Blog = typeof blogPostsTable.$inferSelect;
type Work = Omit<typeof workSamplesTable.$inferSelect, "fileData" | "confidentialityConfirmed"> & {
  sourceFileSHA256: string | null;
};
// Null is valid for a record without a valid published PDF. A missing field
// identifies a legacy snapshot that cannot verify a reviewed document edition.
const sourceFingerprintSchema = z.string().regex(/^[a-f0-9]{64}$/).nullable();

const workSummaryColumns = {
  id: workSamplesTable.id,
  slug: workSamplesTable.slug,
  date: workSamplesTable.date,
  titleEn: workSamplesTable.titleEn,
  titleAr: workSamplesTable.titleAr,
  summaryEn: workSamplesTable.summaryEn,
  summaryAr: workSamplesTable.summaryAr,
  workTypeEn: workSamplesTable.workTypeEn,
  workTypeAr: workSamplesTable.workTypeAr,
  jurisdictionEn: workSamplesTable.jurisdictionEn,
  jurisdictionAr: workSamplesTable.jurisdictionAr,
  clientTypeEn: workSamplesTable.clientTypeEn,
  clientTypeAr: workSamplesTable.clientTypeAr,
  documentLanguage: workSamplesTable.documentLanguage,
  fileMimeType: workSamplesTable.fileMimeType,
  fileSize: workSamplesTable.fileSize,
  relatedServiceSlugs: workSamplesTable.relatedServiceSlugs,
  relatedBlogSlugs: workSamplesTable.relatedBlogSlugs,
  relatedWorkSlugs: workSamplesTable.relatedWorkSlugs,
  testimonials: workSamplesTable.testimonials,
  testimonialGovernanceVersion: workSamplesTable.testimonialGovernanceVersion,
  aiLinksAssignedAt: workSamplesTable.aiLinksAssignedAt,
  featured: workSamplesTable.featured,
  published: workSamplesTable.published,
  updatedAt: workSamplesTable.updatedAt,
  sourceFileSHA256: workSourceFileSHA256,
};

const workSummarySchema = selectWorkSampleSchema.pick({
  id: true,
  slug: true,
  date: true,
  titleEn: true,
  titleAr: true,
  summaryEn: true,
  summaryAr: true,
  workTypeEn: true,
  workTypeAr: true,
  jurisdictionEn: true,
  jurisdictionAr: true,
  clientTypeEn: true,
  clientTypeAr: true,
  documentLanguage: true,
  fileMimeType: true,
  fileSize: true,
  relatedServiceSlugs: true,
  relatedBlogSlugs: true,
  relatedWorkSlugs: true,
  testimonials: true,
  testimonialGovernanceVersion: true,
  aiLinksAssignedAt: true,
  featured: true,
  published: true,
  updatedAt: true,
}).extend({ sourceFileSHA256: sourceFingerprintSchema });

const publicWorkFileColumns = {
  slug: workSamplesTable.slug,
  fileName: workSamplesTable.fileName,
  fileMimeType: workSamplesTable.fileMimeType,
  fileData: workSamplesTable.fileData,
  fileSize: workSamplesTable.fileSize,
  published: workSamplesTable.published,
  confidentialityConfirmed: workSamplesTable.confidentialityConfirmed,
  updatedAt: workSamplesTable.updatedAt,
  documentLanguage: workSamplesTable.documentLanguage,
};

function dates(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object") throw new Error("Invalid public collection record");
  const record = { ...value } as Record<string, unknown>;
  if (record.published !== true) throw new Error("Unpublished record rejected from public cache");
  for (const field of ["createdAt", "updatedAt", "aiLinksAssignedAt"]) {
    if (record[field] !== null && record[field] !== undefined) record[field] = new Date(String(record[field]));
  }
  return record;
}

export function decodePublishedBlogs(value: unknown): Blog[] {
  if (!Array.isArray(value)) throw new Error("Invalid public blog collection");
  return value.map(record => selectBlogPostSchema.parse(dates(record)) as Blog);
}

const publicWorkSchema = selectWorkSampleSchema.omit({ fileData: true, confidentialityConfirmed: true })
  .extend({ sourceFileSHA256: sourceFingerprintSchema });
export function decodePublishedWork(value: unknown): Work[] {
  if (!Array.isArray(value)) throw new Error("Invalid public work collection");
  return value.map(record => publicWorkSchema.parse(dates(record)) as Work);
}

export function decodePublishedWorkSummaries(value: unknown): Work[] {
  if (!Array.isArray(value)) throw new Error("Invalid public work summary collection");
  return value.map(record => toPublicWorkSummary(workSummarySchema.parse(dates(record))));
}

function toPublicWorkSummary(summary: Record<string, unknown>): Work {
  return {
    ...summary,
    challengeEn: "",
    challengeAr: "",
    approachEn: "",
    approachAr: "",
    outcomeEn: "",
    outcomeAr: "",
    seoTitleEn: "",
    seoTitleAr: "",
    seoDescriptionEn: "",
    seoDescriptionAr: "",
    fileName: "",
  } as Work;
}

export function publishedBlogs(): Promise<Blog[]> {
  return publicationDataCache.read("blogs", () => db.select().from(blogPostsTable)
    .where(eq(blogPostsTable.published, true)).orderBy(desc(blogPostsTable.date)), decodePublishedBlogs);
}

export async function publishedBlogBySlug(slug: string): Promise<Blog | undefined> {
  return (await publishedBlogs()).find((post) => post.slug === slug);
}

export function publishedWork(): Promise<Work[]> {
  return publicationDataCache.read("work", () => db.select(publicWorkColumns).from(workSamplesTable)
    .where(eq(workSamplesTable.published, true)).orderBy(desc(workSamplesTable.date)), decodePublishedWork);
}

export async function publishedWorkSummaries(): Promise<Work[]> {
  try {
    return await publicationDataCache.read("work-summaries", async () => {
      const rows = await db.select(workSummaryColumns).from(workSamplesTable)
        .where(eq(workSamplesTable.published, true)).orderBy(desc(workSamplesTable.date));
      return rows.map((row) => toPublicWorkSummary(row));
    }, decodePublishedWorkSummaries);
  } catch (error) {
    if (!(error instanceof PublicSnapshotUnavailableError)) throw error;
    // The full public snapshot is fenced by the same publication revision.
    // Project only the card fields, even when the summary object is unavailable.
    return (await publishedWork()).map(row => toPublicWorkSummary(workSummarySchema.parse(row)));
  }
}

export async function publishedWorkBySlug(slug: string): Promise<Work | undefined> {
  return (await publishedWork()).find((sample) => sample.slug === slug);
}

export async function publishedWorkFileBySlug(slug: string): Promise<PublicWorkFile | undefined> {
  // The publication inventory distinguishes a missing/withdrawn file (404)
  // from a temporarily unavailable snapshot of a published file (503).
  const metadata = await publishedWorkBySlug(slug);
  if (!metadata?.published || metadata.fileSize <= 0) return undefined;
  const file = await publicWorkFileCache.read(slug, async () => {
    const [file] = await db.select(publicWorkFileColumns)
      .from(workSamplesTable)
      .where(and(
        eq(workSamplesTable.slug, slug),
        eq(workSamplesTable.published, true),
      ))
      .limit(1);
    if (!file?.fileData || file.fileSize <= 0) return undefined;
    return file as PublicWorkFile;
  }, { legacyMetadata: metadata });
  if (!file || file.slug !== metadata.slug || file.fileSize !== metadata.fileSize ||
      file.fileMimeType !== metadata.fileMimeType || file.documentLanguage !== metadata.documentLanguage ||
      new Date(file.updatedAt ?? 0).getTime() !== new Date(metadata.updatedAt ?? 0).getTime()) {
    throw new PublicWorkFileUnavailableError();
  }
  return file;
}

export async function primePublishedContentDataSnapshots(): Promise<void> {
  await Promise.all([
    publicationDataCache.prime(
      "blogs",
      () => db.select().from(blogPostsTable)
        .where(eq(blogPostsTable.published, true)).orderBy(desc(blogPostsTable.date)),
      decodePublishedBlogs,
    ),
    publicationDataCache.prime(
      "work",
      () => db.select(publicWorkColumns).from(workSamplesTable)
        .where(eq(workSamplesTable.published, true)).orderBy(desc(workSamplesTable.date)),
      decodePublishedWork,
    ),
    publicationDataCache.prime(
      "work-summaries",
      async () => {
        const rows = await db.select(workSummaryColumns).from(workSamplesTable)
          .where(eq(workSamplesTable.published, true)).orderBy(desc(workSamplesTable.date));
        return rows.map((row) => toPublicWorkSummary(row));
      },
      decodePublishedWorkSummaries,
    ),
  ]);
}

export async function primePublishedWorkFileSnapshots(): Promise<void> {
  await publicWorkFileCache.prime(async () => {
    const files = await db.select(publicWorkFileColumns)
      .from(workSamplesTable)
      .where(eq(workSamplesTable.published, true));
    return files.filter((file) => Boolean(file.fileData && file.fileSize > 0)) as PublicWorkFile[];
  });
}

export async function primePublishedContentSnapshots(): Promise<void> {
  await primePublishedContentDataSnapshots();
  await primePublishedWorkFileSnapshots();
}
