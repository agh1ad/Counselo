import assert from "node:assert/strict";
import test from "node:test";
import { semanticPageFingerprint } from "../scripts/search-fingerprint";
import { applyStaticSitemapDates, resolveStaticDates } from "../scripts/static-page-dates";
import { latestPageUpdate } from "./site-content-dates";

test("a rebuild preserves each static page's verified date and an edit affects only its own language", t => {
  t.mock.method(Date, "now", () => Date.parse("2026-12-04T00:00:00Z"));
  const fingerprint = (text: string) => semanticPageFingerprint(`<html><head><title>Profile</title></head><body><main><h1>${text}</h1></main></body></html>`);
  const hashes = { "/contact": fingerprint("Contact"), "/ar/contact": fingerprint("تواصل") };
  const edited = { ...hashes, "/ar/contact": fingerprint("تواصل معنا") };
  const prior = { version: 1 as const, pages: hashes, staticDates: { "/contact": "2026-11-02", "/ar/contact": "2026-11-03" } };
  assert.deepEqual(resolveStaticDates(hashes, prior, "2026-12-03"), prior.staticDates);
  assert.deepEqual(resolveStaticDates(edited, prior), { "/contact": "2026-11-02" });
  const dates = resolveStaticDates(edited, prior, "2026-12-03T11:22:00Z");
  assert.deepEqual(dates, { "/contact": "2026-11-02", "/ar/contact": "2026-12-03T11:22:00Z" });
  assert.deepEqual(resolveStaticDates(edited, { version: 1, pages: edited, staticDates: dates }), dates);
  assert.deepEqual(resolveStaticDates(edited, undefined, "2026-12-03"), {});
  assert.throws(() => resolveStaticDates(edited, prior, "2026-01-01"));
  assert.throws(() => resolveStaticDates(edited, prior, "2999-01-01"));
});

test("WebPage metadata and static sitemaps use the same date policy, independently of CMS details", () => {
  const dates = { "/ar/contact": "2026-12-03" };
  const previous = globalThis.__COUNSELO_STATIC_DATES__;
  globalThis.__COUNSELO_STATIC_DATES__ = dates;
  try {
    for (const path of ["/", "/legal-library", "/ar/our-work", "/sa/services", "/sa/ar/services/family-law"]) {
      assert.equal(latestPageUpdate(path, "2026-11-03"), undefined);
    }
    assert.equal(latestPageUpdate("https://counselo-legal.com/ar/contact", "2026-09-07"), dates["/ar/contact"]);
    for (const path of ["/blog/en/a-post", "/ar/our-work/a-case"]) {
      assert.equal(latestPageUpdate(path, "2026-12-02T14:20:00Z"), "2026-12-02T14:20:00Z");
    }
    const xml = "<urlset><url><loc>https://counselo-legal.com/ar/contact</loc></url><url><loc>https://counselo-legal.com/about</loc><lastmod>2026-09-07</lastmod></url></urlset>";
    const revised = applyStaticSitemapDates(xml, dates);
    assert.equal((revised.match(/<lastmod>/g) ?? []).length, 1);
    assert.match(revised, /ar\/contact<\/loc>\s*<lastmod>2026-12-03<\/lastmod>/);
    assert.equal(applyStaticSitemapDates(revised, dates), revised);
  } finally {
    globalThis.__COUNSELO_STATIC_DATES__ = previous;
  }
});
