/**
 * @typedef {{
 *   id: string, title: string, tone: string, studio: "clicker" | "puzzle",
 *   settings: { text: string, font: string, size: number, shape: import("./fidget/types").ShapeKind, hang: boolean, hole: number },
 *   colors: Record<string, string>, bodyStyles: ("smooth" | "bubbly")[]
 * }} DesignTemplate
 */

/**
 * @param {string} id
 * @param {string} title
 * @param {string} text
 * @param {string} tone
 * @param {string[]} caps
 * @param {string} base
 * @param {number} [size]
 * @returns {DesignTemplate}
 */
function puzzle(id, title, text, tone, caps, base, size = 30) {
  return {
    id, title, tone, studio: "puzzle",
    settings: { text, font: "Giftery Sans", size, shape: "square", hang: false, hole: 4 },
    colors: {
      housing: base,
      ...Object.fromEntries(Array.from(text).flatMap((_, i) => [
        [`key-${i}-cap`, caps[i % caps.length]], [`key-${i}-art-0`, "#ffffff"],
      ])),
    },
    bodyStyles: Array.from(text, () => "smooth"),
  };
}

export const designCategories = [
  { id: "clicker", title: "Fidget Clicker 3D", href: "/generator/fidget-clicker" },
  { id: "clicker-uv", title: "Fidget Clicker 2D (UV)", href: "/generator/clicker-2d" },
  { id: "puzzle", title: "Puzzle Keycap", href: "/generator/puzzle-keycap" },
  { id: "keychain", title: "Gantungan Kunci UV", href: "/generator/keychain-uv" },
];

/** @type {DesignTemplate[]} */
export const designTemplates = [
  {
    id: "inisial-pink", title: "Inisial pink", tone: "pink", studio: "clicker",
    settings: { text: "G", font: "Giftery Sans", size: 44, shape: "square", hang: false, hole: 4 },
    colors: { cap: "#efa4b8", "art-0": "#ffffff", housing: "#ffffff" },
    bodyStyles: [],
  },
  puzzle("you-pastel", "YOU pastel", "YOU", "lavender", ["#efa4b8", "#ad8ce8", "#548eea"], "#ffffff"),
  puzzle("hi-biru", "HI biru", "HI", "blue", ["#548eea"], "#ffffff", 35),
  puzzle("nana-mint", "NANA mint", "NANA", "mint", ["#58ad86", "#ad8ce8"], "#ffffff"),
  puzzle("love-peach", "LOVE peach", "LOVE", "peach", ["#efa4b8"], "#f4c542", 35),
  puzzle("me-kuning", "ME kuning", "ME", "yellow", ["#f4c542"], "#ad8ce8"),
];

/** @param {string | null} id @param {string} studio */
export function getDesignTemplate(id, studio) {
  return designTemplates.find(template => template.id === id && template.studio === studio);
}

/** @param {DesignTemplate} template */
export function designTemplateHref(template) {
  const product = template.studio === "puzzle" ? "puzzle-keycap" : "fidget-clicker";
  return `/generator/${product}?template=${encodeURIComponent(template.id)}`;
}

/** @param {DesignTemplate} template */
export function designTemplatePalette(template) {
  const { colors, settings, studio } = template;
  return {
    base: colors.housing,
    caps: Array.from(settings.text, (_, i) => colors[studio === "puzzle" ? `key-${i}-cap` : "cap"]),
    letters: Array.from(settings.text, (_, i) => colors[studio === "puzzle" ? `key-${i}-art-0` : "art-0"]),
  };
}
