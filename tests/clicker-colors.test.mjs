import assert from "node:assert/strict";
import { test } from "node:test";
import { applyClickerColor, canChangeFilamentColor, clickerColorCount } from "../lib/fidget/clicker-colors.mjs";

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

const printParts = [
  {id:"cap",color:"#ffffff"}, {id:"housing",color:"#263147"},
  ...Array.from("PRINT", (_,i) => ({id:`art-${i}`,color:"#2458e9"})),
];

test("At capacity, a new filament replaces all matching letter colors, but a reusable filament changes only the selected letter", () => {
  assert.equal(clickerColorCount(printParts, {}), 3);
  const withPink = applyClickerColor(printParts, {}, "art-1", "#FCC7D5", 4);
  assert.deepEqual(withPink, {"art-1":"#FCC7D5"});
  assert.equal(clickerColorCount(printParts, withPink), 4);
  assert.deepEqual(applyClickerColor(printParts, withPink, "art-0", "#fcc7d5", 4), {...withPink,"art-0":"#fcc7d5"});
  const replaced = applyClickerColor(printParts, {...withPink,"art-2":"#2458E9"}, "art-0", "#F5547C", 4);
  assert.deepEqual(replaced, {...withPink,"art-0":"#F5547C","art-2":"#F5547C","art-3":"#F5547C","art-4":"#F5547C"});
  assert.equal(clickerColorCount(printParts, replaced), 4);
});

test("At capacity, letter replacements cannot remove a filament still used by the cap or base", () => {
  const colors = {"art-0":"#FFFFFF","art-1":"#FCC7D5","art-2":"#263147"};
  for(const id of ["art-0","art-2","cap","housing"]) {
    assert.equal(applyClickerColor(printParts, colors, id, "#F5547C", 4), null);
  }
  assert.deepEqual(applyClickerColor(printParts, colors, "art-0", "#FCC7D5", 4), {...colors,"art-0":"#FCC7D5"});
});
