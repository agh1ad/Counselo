import type { Express } from "express";
import * as fs from "fs";
import * as path from "path";
import { publishedBlogs as loadPublishedBlogs, publishedWorkSummaries as loadPublishedWorkSummaries } from "./lib/published-content.js";
import {
  buildDiscoveryFeed,
  buildDynamicSitemap,
  PUBLIC_CACHE_POLICY,
} from "@workspace/api-zod";
import { publishedGoogleFeed, GOOGLE_UPDATES_URL, GOOGLE_FEED_HUB } from "./lib/google-updates-feed.js";
import { notifyGoogleFeedServed } from "./lib/google-indexing.js";
import { logger } from "./lib/logger.js";
import { repairPublicBlogPost } from "./lib/public-blog-repairs.js";
import { repairPublicWorkSample } from "./lib/public-work-repairs.js";
import { publicWorkDocumentMetadata } from "./lib/work-document-revisions.js";

function findLegalDist(): string {
  const fromRoot = path.join(process.cwd(), "artifacts/legal-site/dist/public");
  if (fs.existsSync(path.join(fromRoot, "index.html"))) return fromRoot;
  return path.resolve(process.cwd(), "../../artifacts/legal-site/dist/public");
}

const LEGAL_DIST = findLegalDist();
const baseXmlCache = new Map<string, string>();

function baseSitemap(filename: string): string {
  const cached = baseXmlCache.get(filename);
  if (cached) return cached;
  const xml = fs.readFileSync(path.join(LEGAL_DIST, filename), "utf-8");
  baseXmlCache.set(filename, xml);
  return xml;
}

async function publishedBlogs() {
  return (await loadPublishedBlogs()).map(repairPublicBlogPost);
}

async function publishedWork() {
  return (await loadPublishedWorkSummaries()).map(sample => publicWorkDocumentMetadata(sample)).map(repairPublicWorkSample);
}

/**
 * Lean discovery routes registered before the legacy dynamic route module.
 * They generate the same sitemap/feed output from the shared published
 * collections, avoiding repeated database reads across crawler URLs.
 */
export function registerDiscoveryRoutes(app: Express): void {
  const readGoogleFeed = publishedGoogleFeed();
  app.get(["/search-updates.xml", "/api/search-updates.xml"], async (req, res) => {
    try {
      const { xml, updated } = await readGoogleFeed();
      res.type("application/rss+xml").set("Cache-Control", "public, no-cache, must-revalidate")
        .set("Link", `<${GOOGLE_UPDATES_URL}>; rel="self", <${GOOGLE_FEED_HUB}>; rel="hub"`).send(xml);
      if (updated && process.env.NODE_ENV === "production" && req.hostname === "counselo-legal.com") {
        notifyGoogleFeedServed(updated);
      }
    } catch (err) {
      logger.warn({ err }, "Verified Google updates feed temporarily unavailable");
      res.status(503).set("Cache-Control", "no-store").set("Retry-After", "60").type("text/plain").send("Feed temporarily unavailable");
    }
  });

  app.get("/sitemap-blog.xml", async (_req, res) => {
    try {
      const posts = await publishedBlogs();
      res.type("application/xml");
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
      res.send(buildDynamicSitemap(baseSitemap("sitemap-blog.xml"), posts, []));
    } catch (err) {
      logger.error({ err }, "Failed to generate live blog sitemap");
      res.status(503).type("text/plain").send("Sitemap temporarily unavailable");
    }
  });

  app.get("/sitemap-work.xml", async (_req, res) => {
    try {
      const samples = await publishedWork();
      res.type("application/xml");
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
      res.send(buildDynamicSitemap(baseSitemap("sitemap-work.xml"), [], samples));
    } catch (err) {
      logger.error({ err }, "Failed to generate live work sitemap");
      res.status(503).type("text/plain").send("Sitemap temporarily unavailable");
    }
  });

  app.get("/feed.xml", async (_req, res) => {
    try {
      const [posts, samples] = await Promise.all([
        publishedBlogs(),
        publishedWork(),
      ]);
      res.type("application/rss+xml");
      res.setHeader("Cache-Control", PUBLIC_CACHE_POLICY.dynamicHtml);
      res.send(buildDiscoveryFeed(posts, samples));
    } catch (err) {
      logger.error({ err }, "Failed to generate discovery feed");
      res.status(503).type("text/plain").send("Feed temporarily unavailable");
    }
  });
}
