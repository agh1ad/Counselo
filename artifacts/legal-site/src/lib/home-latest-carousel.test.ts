import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Router } from "wouter";

const styles = registerHooks({
  load(url, context, next) {
    return url.endsWith(".css") ? { format: "module", source: "", shortCircuit: true } : next(url, context);
  },
});
const { LatestContentCarousels } = await import("../components/content/latest-content-carousels").finally(() => styles.deregister());

function record(id: number, date: string, options: { published?: boolean; titleEn?: string; titleAr?: string } = {}) {
  return {
    id, slug: "test-" + id, date, published: true, titleEn: "Article " + id, titleAr: "نص " + id,
    excerptEn: "English", excerptAr: "عربي", categoryEn: "Law", categoryAr: "القانون", readTime: 3,
    summaryEn: "English", summaryAr: "عربي", workTypeEn: "Contract", workTypeAr: "عقد",
    jurisdictionEn: "Saudi Arabia", jurisdictionAr: "السعودية", ...options,
  };
}

function render(posts: ReturnType<typeof record>[], work: ReturnType<typeof record>[], isArabic: boolean) {
  const client = new QueryClient();
  client.setQueryData(["blog-posts"], posts);
  client.setQueryData(["work-samples"], work);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client },
    createElement(Router, { ssrPath: isArabic ? "/ar" : "/" },
      createElement(LatestContentCarousels, { isArabic, variant: "home" }))));
}

test("home feeds prerender their six newest published links in each language, with deterministic date ties", () => {
  const records = [
    record(5, "2026-02-01"), record(1, "2026-01-01"), record(7, "2026-02-03"),
    record(2, "2026-02-01"), record(9, "2026-02-04", { titleEn: "" }),
    record(4, "2026-02-01"), record(8, "2026-02-04", { titleAr: "" }),
    record(6, "2026-02-02"), record(3, "2026-02-01"), record(10, "2026-02-05", { published: false }),
  ];
  for (const arabic of [false, true]) {
    const markup = render(records, [...records].reverse(), arabic);
    const ids = [arabic ? 9 : 8, 7, 6, 5, 4, 3];
    const urls = [...markup.matchAll(/<li\b[^>]*><a\b[^>]*href="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(urls, [
      ...ids.map(id => `/blog/${arabic ? "ar" : "en"}/test-${id}`),
      ...ids.map(id => `${arabic ? "/ar" : ""}/our-work/test-${id}`),
    ]);
    assert.equal((markup.match(/home-latest-feed__playback/g) ?? []).length, 2);
  }
});

test("each home feed independently handles zero and one published item", () => {
  const markup = render([], [record(1, "2026-01-01")], false);
  assert.match(markup, /home-latest-panel__empty/);
  assert.match(markup, /href="\/our-work\/test-1"/);
  assert.doesNotMatch(markup, /home-latest-feed__controls/);
});
