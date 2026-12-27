import assert from "node:assert/strict";
import test from "node:test";
import { chapterLanding } from "../components/home/chapter-landing";

test("short turns from either slide advance, and reversing before release returns", () => {
  assert.equal(chapterLanding(0, 80, 1, 0, 840), 840);
  assert.equal(chapterLanding(840, 800, -1, 0, 840), 0);
  assert.equal(chapterLanding(0, 250, -1, 0, 840), 0);
  assert.equal(chapterLanding(840, 430, 1, 0, 840), 840);
  assert.equal(chapterLanding(0, 6, 1, 0, 840), 0);
});

test("momentum and fractional viewport edges always resolve to a complete slide", () => {
  const end = 1069.14, next = 1832.14;
  assert.equal(chapterLanding(763, 1120, 1, end, next), end);
  assert.equal(chapterLanding(2600, 1780, -1, end, next), next);
  assert.equal(chapterLanding(1069, 1149, 1, end, next), next);
  for (const direction of [-1, 1]) {
    for (let y = 1070; y < next; y++) {
      assert.ok([end, next].includes(chapterLanding(763, y, direction, end, next)));
    }
  }
});
