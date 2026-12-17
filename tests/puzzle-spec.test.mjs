import assert from "node:assert/strict";
import { test } from "node:test";
import { isPuzzleText, puzzleSpec, puzzlePreviewSpec } from "../lib/fidget/puzzle-spec.mjs";

test("Puzzle accepts one to eight alphanumeric keys, respecting a narrower catalog", () => {
  assert.equal(isPuzzleText("1"), true);
  assert.equal(isPuzzleText("ABCDEFG8"), true);
  for (const invalid of ["", "ABCDEFGHI", "A B", "A!", "a", null]) assert.equal(isPuzzleText(invalid), false);
  assert.equal(isPuzzleText("ABCDEFG8", 6), false);
});

test("Puzzle contract separates letter, key background and shared base colors", () => {
  const colors = { housing: "#ffffff", "key-0-art-0": "#111111", "key-1-art-0": "#222222", "key-0-cap": "#333333", "key-1-cap": "#444444" };
  assert.deepEqual(puzzleSpec({ text: "AA", fontName: "Giftery Sans", size: "Sedang", casingStyles: ["smooth", "bubbly"], colorFor: id => colors[id] }), {
    category: "PUZZLE_KEYCAP", text: "AA", fontName: "Sans", size: "Sedang", baseColorHex: "#ffffff",
    letters: [
      { character: "A", textColorHex: "#111111", bodyColorHex: "#333333", casingStyle: "Smooth" },
      { character: "A", textColorHex: "#222222", bodyColorHex: "#444444", casingStyle: "Bubbly" },
    ],
  });
});

test("saved Puzzle preview retains each key's order, colors, casing and optional font", () => {
  const spec = {
    category: "PUZZLE_KEYCAP", text: "AA", fontName: "Serif", size: "Sedang", baseColorHex: "#123456",
    letters: [
      { character: "A", textColorHex: "#111111", bodyColorHex: "#333333", casingStyle: "Smooth" },
      { character: "A", fontName: "Mono", textColorHex: "#222222", bodyColorHex: "#444444", casingStyle: "Bubbly" },
    ],
  };
  assert.deepEqual(puzzlePreviewSpec(spec), {
    size: 35, font: "Giftery Serif", bodyStyles: ["smooth", "bubbly"],
    letters: [{ text: "A", font: "Giftery Serif" }, { text: "A", font: "Giftery Mono" }],
    colors: { housing: "#123456", "key-0-art-0": "#111111", "key-0-cap": "#333333", "key-1-art-0": "#222222", "key-1-cap": "#444444" },
  });
  for (const [size, mm] of [["Kecil", 30], ["Sedang", 35], ["Besar", 40]]) {
    assert.equal(puzzlePreviewSpec({ ...spec, size }).size, mm);
  }
  for (const invalid of [null, {}, { ...spec, category: "CLICKER_3D" }, { ...spec, text: "AB" },
    { ...spec, letters: spec.letters.slice(1) }, { ...spec, fontName: "unknown" }, { ...spec, size: "toString" },
    { ...spec, baseColorHex: "red" }, { ...spec, letters: [null, spec.letters[1]] },
    { ...spec, letters: [spec.letters[0], { ...spec.letters[1], fontName: "unknown" }] },
    { ...spec, letters: [spec.letters[0], { ...spec.letters[1], casingStyle: "other" }] }]) {
    assert.equal(puzzlePreviewSpec(invalid), null);
  }
});
