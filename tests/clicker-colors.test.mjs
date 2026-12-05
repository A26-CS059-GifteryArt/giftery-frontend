import assert from "node:assert/strict";
import { test } from "node:test";
import { clickerColorCount } from "../lib/fidget/clicker-colors.mjs";

test("Clicker color count uses final artwork and base colors after overrides", () => {
  const parts = ["#123456", "#abcdef", "#334455", "#ffffff", "#111111"].map((color, i) => ({ id: String(i), color }));
  assert.equal(clickerColorCount(parts, {}), 5);
  assert.equal(clickerColorCount(parts, { "4": "#ABCDEF", missing: "#222222" }), 4);
});
