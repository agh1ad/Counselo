import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { resolve } from "node:path";

// Exercise compiled production SSR across edits without changing a public record.
const slug = "contractual-liability-in-commercial-transactions";
const post = {
  id: 8, slug, published: true, bilingual: true, date: "2026-10-10",
  jurisdiction: "sa", relatedServiceSlugs: ["contracts"], relatedBlogSlugs: [], relatedWorkSlugs: [],
  titleEn: "Saudi contract notice", titleAr: "إشعار عقد سعودي",
  seoTitleEn: "Revised Saudi contract notice", seoTitleAr: "عنوان سعودي راجعه المحرر",
  excerptEn: "The published notice records the recent contract amendment.",
  excerptAr: "يبين الإشعار المنشور التعديل الأخير على العقد السعودي.",
  seoDescriptionEn: "Review the latest published changes to the Saudi contract notice.",
  seoDescriptionAr: "اقرأ التعديلات المنشورة على إشعار العقد السعودي.",
  categoryEn: "Contracts", categoryAr: "العقود", readTime: 2,
  bodyEn: "<p>The current signed terms and notice are on record.</p>",
  bodyAr: "<p>تتضمن السجلات نص الشروط الموقعة والإشعار الحالي.</p>",
};
let published = true;
const work = {
  id: 3, slug: "saudi-contract-review-fixture", date: post.date, published: true,
  titleEn: "Saudi contract review", titleAr: "مراجعة عقد سعودي",
  summaryEn: post.excerptEn, summaryAr: post.excerptAr, workTypeEn: "Agreement", workTypeAr: "اتفاقية",
  jurisdictionEn: "Saudi Arabia", jurisdictionAr: "السعودية", relatedServiceSlugs: ["contracts"],
  fileMimeType: "", fileSize: 0, documentLanguage: "ar", testimonials: [],
};
const followUp = {
  ...post, id: 9, slug: "saudi-contract-follow-up-fixture", titleEn: "Saudi contract follow-up", titleAr: "متابعة العقد السعودي",
  relatedBlogSlugs: [slug], relatedWorkSlugs: [work.slug],
};
let showRelated = true;
const failures = new Map<string, number>();
const api = createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");
  const remaining = failures.get(req.url!) ?? 0;
  if (remaining > 0) {
    failures.set(req.url!, remaining - 1);
    return res.writeHead(503).end("{}");
  }
  if (req.url === "/api/work") return res.end(JSON.stringify(showRelated ? [work] : []));
  if (req.url === "/api/blog/posts/discovery") return res.end(JSON.stringify([...(published ? [post] : []), ...(showRelated ? [followUp] : [])]));
  if (req.url === "/api/blog/posts/" + slug && published) return res.end(JSON.stringify(post));
  if (req.url === "/api/blog/posts/" + followUp.slug && showRelated) return res.end(JSON.stringify(followUp));
  return res.writeHead(404).end("{}");
});
api.listen(0, "127.0.0.1");
await once(api, "listening");
process.env.API_ORIGIN = `http://127.0.0.1:${(api.address() as AddressInfo).port}`;
const { app } = await import(resolve(import.meta.dirname, "../../dist/ssr-server.mjs"));
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
function get(path: string, agent = "Mozilla/5.0") {
  return fetch(base + path, { redirect: "manual", headers: { "User-Agent": agent } });
}
try {
  for (const [alias, canonical] of [
    ["/index.html", "/"], ["/__pages/blog.html", "/blog"],
    ["/sa-services/contracts?q=1", "/sa/services/contracts?q=1"],
    [`/__pages/blog-ar-${slug}.html`, `/blog/ar/${slug}`],
  ]) {
    const response = await get(alias);
    assert.equal(response.status, 301, alias);
    assert.equal(response.headers.get("location"), canonical);
  }
  for (const path of ["/contact", "/ar/contact", "/sa/about/abdullah-al-anzi", "/ar/urgent-legal-assistance"]) {
    const page = await get(path);
    assert.equal(page.status, 200, path);
    assert.ok((await page.text()).includes("https://counselo-legal.com" + path), path);
  }
  const paths = ["/", "/ar", "/legal-library", "/ar/legal-library", "/sa/services/contracts", "/sa/ar/services/contracts"];
  for (const path of paths) {
    const page = await get(path);
    assert.equal(page.status, 200);
    assert.ok((await page.text()).split("</main>")[0].includes(path.includes("/ar") ? post.titleAr : post.titleEn), path);
  }
  const previous = post.titleEn;
  post.titleEn = "Amended Saudi agreement";
  post.titleAr = "تعديل إشعار العقد السعودي";
  for (const agent of ["Mozilla/5.0", "Googlebot", "bingbot", "OAI-SearchBot", "PerplexityBot"]) {
    const home = await (await get("/", agent)).text();
    assert.ok(home.includes(post.titleEn) && !home.includes(previous), agent);
    const detail = await get(`/blog/ar/${slug}`, agent);
    const html = await detail.text();
    assert.equal(detail.status, 200, agent);
    assert.ok(html.match(/<title\b[^>]*>(.*?)<\/title>/)?.[1].includes(post.seoTitleAr), agent);
    assert.ok(html.includes(post.bodyAr.slice(3, -4)), agent);
  }
  for (const lang of ["en", "ar"]) {
    const service = lang === "ar" ? "/sa/ar/services/contracts" : "/sa/services/contracts";
    const articleLink = `href="/blog/${lang}/${slug}"`;
    const caseLink = `href="${lang === "ar" ? "/ar" : ""}/our-work/${work.slug}"`;
    for (const route of [`/blog/${lang}/${followUp.slug}`, service]) {
      for (const [feed, healthyLink] of [["/api/work", articleLink], ["/api/blog/posts/discovery", caseLink]]) {
        failures.set(feed, 1);
        const recovered = await get(route);
        const main = (await recovered.text()).split("</main>")[0];
        assert.equal(recovered.status, 200, route);
        assert.ok(main.includes(articleLink) && main.includes(caseLink), `Recovered links on ${route} after ${feed} failed`);

        failures.set(feed, 2);
        const partial = await get(route, "Googlebot");
        const partialHtml = (await partial.text()).split("</main>")[0];
        assert.equal(partial.status, 503, route);
        assert.equal(partial.headers.get("retry-after"), "60");
        assert.equal(partial.headers.get("cache-control"), "no-store");
        assert.ok(partialHtml.includes(healthyLink), `Verified links on ${route} during ${feed} outage`);
        assert.ok(partialHtml.includes("<h1"), route);
        assert.equal(failures.get(feed), 0, "only the failed feed is retried once");
      }
    }
  }
  showRelated = false;
  for (const route of ["/sa/services/contracts", "/sa/ar/services/contracts"]) {
    const withdrawal = await get(route);
    const main = (await withdrawal.text()).split("</main>")[0];
    assert.equal(withdrawal.status, 200, route);
    assert.ok(!main.includes(work.slug) && !main.includes(followUp.slug), route);
  }
  published = false;
  assert.equal((await get(`/blog/ar/${slug}`)).status, 404);
  for (const path of paths) {
    const html = await (await get(path)).text();
    assert.ok(!html.includes(post.titleEn) && !html.includes(post.titleAr), path);
  }
  console.log("Passed compiled checks for redirects, bilingual edits, related links through transient and sustained outages, withdrawals, and five user agents.");
} finally {
  await Promise.all([server, api].map(s => new Promise<void>((done) => { s.close(() => done()); s.closeAllConnections(); })));
}
