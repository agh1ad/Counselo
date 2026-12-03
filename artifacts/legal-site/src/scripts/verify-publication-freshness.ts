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
const api = createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");
  if (req.url === "/api/work") return res.end("[]");
  if (req.url === "/api/blog/posts/discovery") return res.end(JSON.stringify(published ? [post] : []));
  if (req.url === "/api/blog/posts/" + slug && published) return res.end(JSON.stringify(post));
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
  published = false;
  assert.equal((await get(`/blog/ar/${slug}`)).status, 404);
  for (const path of paths) {
    const html = await (await get(path)).text();
    assert.ok(!html.includes(post.titleEn) && !html.includes(post.titleAr), path);
  }
  console.log("Passed compiled checks for legacy redirects, bilingual CMS edits and withdrawals, and five user agents.");
} finally {
  await Promise.all([server, api].map(s => new Promise<void>((done) => { s.close(() => done()); s.closeAllConnections(); })));
}
