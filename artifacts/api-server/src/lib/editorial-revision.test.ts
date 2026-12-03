import assert from "node:assert/strict";
import test from "node:test";
import { articleLegalReviewFields } from "@workspace/api-zod";
import { editorialRevision, saveEditorialRevision } from "./editorial-revision.js";

const article = {
  published: true, titleAr: "قانون", seoDescriptionEn: "Current legal advice",
  contentEn: [{ heading: "Advice", paragraphs: ["Text"] }], ...articleLegalReviewFields(""),
};
const testimonial = {
  text: "Approved work", jurisdiction: "SA", service: "Contracts", sourceType: "Client",
  verified: true, consentVerified: true, anonymized: true, internalReference: "file-1",
};

test("unchanged bilingual saves preserve the revision and read back with the conflict guard", async () => {
  const revision = editorialRevision(article, { contentEn: [{ paragraphs: ["Text"], heading: "Advice" }], titleAr: article.titleAr });
  assert.deepEqual(revision, { changed: false, publicChanged: false, updatedAt: undefined });
  const result = await saveEditorialRevision(revision, () => { throw new Error("Unexpected write"); },
    async () => [], () => { throw new Error("Unexpected fence"); });
  assert.deepEqual(result, []);
});

test("SEO, publication state, legal review credits and same-size document replacements advance public lastmod", () => {
  for (const patch of [{ seoDescriptionEn: "A revised description" }, { titleAr: "العنوان" },
    { published: false }, articleLegalReviewFields("2026-12-03")]) {
    const change = editorialRevision(article, patch);
    assert.equal(change.publicChanged, true);
    assert.ok(change.updatedAt instanceof Date);
  }
  const before = { published: true, fileData: "YQ==", fileSize: 1 };
  assert.ok(editorialRevision(before, { fileSize: 1, fileData: "Yg==" }).publicChanged);
  assert.equal(editorialRevision(before, { fileData: "YQ" }).updatedAt, undefined);
  assert.equal(editorialRevision(article, articleLegalReviewFields("")).updatedAt, undefined);
});

test("private approvals stay editable without dating the public page until visibility changes", async () => {
  const before = { published: true, testimonials: [testimonial] };
  const evidence = editorialRevision(before, { testimonials: [{...testimonial, internalReference: "file-2"}] });
  assert.deepEqual(evidence, {changed: true, publicChanged: false, updatedAt: undefined});
  const saved = await saveEditorialRevision(evidence, async () => [true], () => {throw Error("unexpected read");}, () => {});
  assert.deepEqual(saved, [true]);
  assert.ok(editorialRevision(before, { testimonials: [{...testimonial, consentVerified: false}] }).publicChanged);
  assert.ok(editorialRevision({...article, published: false}, {titleAr: "مسودة"}).updatedAt instanceof Date);
});
