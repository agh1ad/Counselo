import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { LibraryBrowser } from "../components/library/library-browser";
import { coverArt } from "./practice-art";
import { REGIONAL_SERVICE_CLUSTERS } from "./regional-service-catalog";

test("cover art for each practice and both publication hubs has mobile and wide sources", () => {
  const artwork = new Set(["library-reading", "journal-desk", "about-library", "work-folios"]);
  for (const { clusterSlug } of REGIONAL_SERVICE_CLUSTERS) {
    artwork.add(coverArt(clusterSlug, true));
    artwork.add(coverArt(clusterSlug, false));
  }
  for (const art of artwork) {
    for (const width of [860, art.startsWith("practice-") ? 1536 : 1672]) {
      const image = new URL("../../public/images/optimized/" + art + "-" + width + ".webp", import.meta.url);
      assert.ok(existsSync(image), image.pathname);
    }
  }
});

test("the journal exposes every published article link in both languages before interaction", () => {
  const posts = Array.from({ length: 14 }, (_, id) => ({
    id, slug: "publication-" + id, published: id !== 13, titleEn: "Publication " + id, titleAr: "مقال " + id,
    categoryEn: "Contracts", categoryAr: "العقود", excerptEn: "", excerptAr: "", date: "2026-01-15", readTime: 3,
  }));
  for (const lang of ["en","ar"] as const) {
    const path = lang === "en" ? "/blog" : "/blog/ar";
    const html = renderToStaticMarkup(createElement(Router, { ssrPath: path },
      createElement(LibraryBrowser, { lang, posts: { data: posts, isError: false, isLoading: false, refetch() {} } })));
    for (const post of posts) {
      assert.equal(html.includes('href="/blog/' + lang + '/' + post.slug + '"'), post.published);
    }
    assert.match(html, /id="article-search"/);
    assert.ok(html.includes('href="' + (lang === "ar" ? "/ar" : "") + '/legal-library"'));
  }
});
