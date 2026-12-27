import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { publishedCover } from "../components/work/case-document";
import covers from "../components/work/document-covers.json";
import type { WorkSamplePublic } from "./work-samples";

test("case file previews match the public edition and have a first page on disk", () => {
  for (const [slug, [revision, size, pages]] of Object.entries(covers)) {
    const sample = {
      slug, published: true, hasFile: true, fileMimeType: "application/pdf", fileSize: size,
      ...(String(revision).includes("T") ? { updatedAt: revision } : { documentEdition: revision }),
    } as WorkSamplePublic;
    const cover = publishedCover(sample);
    assert.ok(cover, slug);
    assert.equal(cover.pages, pages);
    assert.ok(cover.pages > 0);
    assert.ok(existsSync(resolve(import.meta.dirname, "../../public", "." + cover.src)), slug);
    assert.equal(publishedCover({ ...sample, published: false }), undefined);
    assert.equal(publishedCover({ ...sample, hasFile: false }), undefined);
    assert.equal(publishedCover({ ...sample, fileMimeType: "image/png" }), undefined);
    assert.equal(publishedCover({ ...sample, fileSize: sample.fileSize + 1 }), undefined);
    assert.equal(publishedCover({ ...sample, documentEdition: "later-edition" }), undefined);
    assert.equal(publishedCover({ ...sample, documentEdition: undefined, updatedAt: "changed" }), undefined);
  }
});
