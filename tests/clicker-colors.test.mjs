import assert from "node:assert/strict";
import { test } from "node:test";
import { canChangeFilamentColor, clickerColorCount } from "../lib/fidget/clicker-colors.mjs";

test("Clicker color count uses final artwork and base colors after overrides", () => {
  const parts = ["#123456", "#abcdef", "#334455", "#ffffff", "#111111"].map((color, i) => ({ id: String(i), color }));
  assert.equal(clickerColorCount(parts, {}), 5);
  assert.equal(clickerColorCount(parts, { "4": "#ABCDEF", missing: "#222222" }), 4);
});

test("Per-letter picks reject a fifth filament but allow reusing or replacing one", () => {
  const parts = ["#111111", "#222222", "#333333", "#444444", "#111111"].map((color, i) => ({ id: String(i), color }));
  assert.equal(canChangeFilamentColor(parts, {}, "4", "#555555", 4), false);
  assert.equal(canChangeFilamentColor(parts, {}, "4", "#222222", 4), true);
  assert.equal(canChangeFilamentColor(parts, {}, "3", "#555555", 4), true);
});
