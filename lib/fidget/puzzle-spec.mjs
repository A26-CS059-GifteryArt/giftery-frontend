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

/** Convert a saved public spec to configurator inputs; never invent missing design details.
 * @param {unknown} value
 */
export function puzzlePreviewSpec(value) {
  if (!value || typeof value !== "object") return null;
  const spec = /** @type {Partial<import("../api/types").PuzzleSpec>} */ (value);
  const fonts = ["Sans", "Serif", "Mono", "Rounded"];
  const sizes = /** @type {Record<string, number>} */ ({ Kecil: 30, Sedang: 35, Besar: 40 });
  const color = /** @param {unknown} hex */ hex => typeof hex === "string" && /^#[a-f0-9]{6}$/i.test(hex);
  if (spec.category !== "PUZZLE_KEYCAP" || !isPuzzleText(spec.text) ||
      !fonts.includes(spec.fontName ?? "") || !Object.hasOwn(sizes, spec.size ?? "") || !color(spec.baseColorHex) ||
      !Array.isArray(spec.letters) || spec.letters.length !== spec.text?.length) return null;
  if (spec.letters.some((letter, i) => !letter || letter.character !== spec.text?.[i] ||
      !color(letter.textColorHex) || !color(letter.bodyColorHex) ||
      !["Smooth", "Bubbly"].includes(letter.casingStyle) ||
      (letter.fontName !== undefined && !fonts.includes(letter.fontName)))) return null;

  const colors = /** @type {Record<string, string>} */ ({ housing: spec.baseColorHex });
  spec.letters.forEach((letter, i) => {
    colors[`key-${i}-art-0`] = letter.textColorHex;
    colors[`key-${i}-cap`] = letter.bodyColorHex;
  });
  return {
    size: sizes[spec.size],
    font: `Giftery ${spec.fontName}`,
    bodyStyles: spec.letters.map(letter => letter.casingStyle === "Bubbly" ? "bubbly" : "smooth"),
    letters: spec.letters.map(letter => ({ text: letter.character, font: `Giftery ${letter.fontName ?? spec.fontName}` })),
    colors,
  };
}
