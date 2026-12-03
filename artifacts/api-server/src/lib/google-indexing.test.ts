import assert from "node:assert/strict";
import test from "node:test";
import { googleSitemapUrls } from "./google-indexing.js";

test("supports the Google Search Console sitemap submission path", async () => {
  const source = await import("node:fs/promises").then((fs) =>
    fs.readFile(new URL("./google-indexing.ts", import.meta.url), "utf8"),
  );
  assert.match(source, /www\.googleapis\.com\/webmasters\/v3/);
  assert.match(source, /sitemaps/);
  assert.match(source, /GOOGLE_INDEXING_SA_KEY/);
  assert.match(source, /GOOGLE_SEARCH_CONSOLE_SITE_URL/);
});

test("submits the sitemap index and every child sitemap", () => {
  assert.deepEqual(googleSitemapUrls(), [
    "https://counselo-legal.com/sitemap.xml",
    "https://counselo-legal.com/sitemap-core.xml",
    "https://counselo-legal.com/sitemap-uae-services.xml",
    "https://counselo-legal.com/sitemap-sa-services.xml",
    "https://counselo-legal.com/sitemap-syr-services.xml",
    "https://counselo-legal.com/sitemap-blog.xml",
    "https://counselo-legal.com/sitemap-work.xml",
  ]);
});
