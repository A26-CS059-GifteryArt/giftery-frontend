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

test("TES can replace its unique pink but cannot add gray to one of two blue letters", () => {
  const parts = ["#2458E9", "#ED91AA", "#2458E9", "#FFFFFF", "#263147"].map((color, i) => ({ id: String(i), color }));
  assert.equal(clickerColorCount(parts, {}), 4);
  assert.equal(canChangeFilamentColor(parts, {}, "0", "#A6ABAE", 4), false);
  assert.equal(canChangeFilamentColor(parts, {}, "0", "#ED91AA", 4), true);
  assert.equal(canChangeFilamentColor(parts, {}, "0", "#ffffff", 4), true);
  assert.equal(canChangeFilamentColor(parts, {}, "1", "#A6ABAE", 4), true);
});
