import assert from "node:assert/strict";
import test from "node:test";
import { getServicesForRegion } from "@workspace/api-zod/browser";
import { consultationPreparation } from "./consultation-preparation";

test("consultation questions link to the same regional services in both languages", () => {
  for (const region of ["sa", "syr"] as const) {
    const services = new Set(getServicesForRegion(region).map(service => service.slug));
    const ar = consultationPreparation(region, "ar");
    const en = consultationPreparation(region, "en");
    assert.equal(new Set(ar.map(item => item.path)).size, 3);
    assert.deepEqual(ar.map(item => item.path), en.map(item => item.path));
    for (const { path, question, answer, label } of ar) {
      assert.ok(services.has(path.split("/")[0]!));
      assert.match(path, /^[a-z-]+(?:\/[a-z-]+)?$/);
      assert.match(question, /؟$/);
      assert.match(answer, /[ء-ي]/);
      assert.match(label, /[ء-ي]/);
    }
    for (const { question, answer, label } of en) {
      assert.match(question, /\?$/);
      assert.doesNotMatch(answer + label, /[ء-ي]/);
    }
  }
  assert.deepEqual(consultationPreparation("uae", "ar"), []);
  assert.deepEqual(consultationPreparation("uae", "en"), []);
});
