import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const llmsPath = resolve(process.cwd(), "public/llms.txt");

test("llms.txt documents all jurisdictions, scope, editorial links, and contact routes", () => {
  const content = readFileSync(llmsPath, "utf8");
  assert.match(content, /^Last updated: \d{4}-\d{2}-\d{2}$/m);
  for (const required of [
    "United Arab Emirates",
    "Saudi Arabia",
    "Syria",
    "Arabic and English",
    "One CounselO team from consultation to representation",
    "/our-work/mnhj-kawnslw-fy-mrajah-alaqwd-altjaryh",
    "/our-work/msandh-kawnslw-fy-qdyh-aabrh-llhdwd",
    "https://counselo-legal.com/sitemap-work.xml",
    "https://counselo-legal.com/documents/{work-slug}.pdf",
    "/documents/mnhj-kawnslw-fy-mrajah-alaqwd-altjaryh.pdf",
    "/documents/kawnslw-w-tkhfyd-mtalbh-amwlh-tjaryh-mn-348-mlywn-ryal-ila-584-alf-ryal.pdf",
    "/documents/msandh-kawnslw-fy-qdyh-aabrh-llhdwd.pdf",
    "/documents/kyf-sahmt-kawnslw-fy-anjah-mlf-thkymy-kaml.pdf",
    "/uae/services",
    "/sa/services",
    "/syr/services",
    "https://counselo-legal.com/blog",
    "https://counselo-legal.com/legal-library",
    "https://counselo-legal.com/ar/legal-library",
    "https://counselo-legal.com/our-work",
    "/about)",
    "/ar/about)",
    "article-correction",
    "/contact)",
    "/ar/contact)",
  ]) {
    assert.ok(content.includes(required), `llms.txt is missing ${required}`);
  }
  assert.match(content, /Last updated: \d{4}-\d{2}-\d{2}/);
});

test("AI discovery describes the Saudi discussion, written advice and urgent fee scope in both languages", () => {
  const content = readFileSync(llmsPath, "utf8");
  assert.match(content, /For Saudi matters, the initial discussion is free/);
  assert.match(content, /المسائل السعودية، المناقشة الأولى مجانية/);
  assert.match(content, /Standard written consultation fees.*SAR.*AED.*USD/);
  assert.match(content, /رسوم الاستشارة المكتوبة.*الريال السعودي.*الدرهم الإماراتي.*الدولار الأمريكي/);
  assert.match(content, /quotes urgent document drafting or review according to the scope and deadline/);
  assert.match(content, /أتعاب صياغة المستندات أو مراجعتها على وجه الاستعجال بحسب نطاق العمل والمهلة/);
  assert.match(content, /reviewer and substantive review date.*when the review is confirmed/);
  assert.ok(content.includes("https://counselo-legal.com/blog/ar)"));
});
