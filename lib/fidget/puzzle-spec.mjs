/** @param {unknown} text @param {number} limit */
export function isPuzzleText(text, limit = 8) {
  return typeof text === "string" && /^[A-Z0-9]{1,8}$/.test(text) && text.length <= limit;
}

/**
 * @param {{text:string, fontName:string, size:string, casingStyles:readonly string[], colorFor:(id:string)=>string}} design
 * @returns {import("../api/types").PuzzleSpec}
 */
export function puzzleSpec({ text, fontName, size, casingStyles, colorFor }) {
  return {
    category: "PUZZLE_KEYCAP",
    text,
    fontName: fontName.replace(/^Giftery /, ""),
    size,
    baseColorHex: colorFor("housing"),
    letters: Array.from(text, (character, i) => ({
      character,
      textColorHex: colorFor(`key-${i}-art-0`),
      bodyColorHex: colorFor(`key-${i}-cap`),
      casingStyle: casingStyles[i] === "bubbly" ? "Bubbly" : "Smooth",
    })),
  };
}
