import assert from "node:assert/strict";
import { test } from "node:test";
import { isPuzzleText, puzzleSpec } from "../lib/fidget/puzzle-spec.mjs";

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
