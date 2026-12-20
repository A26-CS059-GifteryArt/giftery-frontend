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
        [`key-${i}-cap`, caps[i % caps.length]], [`key-${i}-art-0`, "#FFFFFF"],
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
    colors: { cap: "#FCC7D5", "art-0": "#FFFFFF", housing: "#FFFFFF" },
    bodyStyles: [],
  },
  puzzle("you-pastel", "YOU pastel", "YOU", "lavender", ["#FCC7D5", "#8B5CF6", "#2458E9"], "#FFFFFF"),
  puzzle("hi-biru", "HI biru", "HI", "blue", ["#2458E9"], "#FFFFFF", 35),
  puzzle("nana-mint", "NANA mint", "NANA", "mint", ["#34A853", "#8B5CF6"], "#FFFFFF"),
  puzzle("love-peach", "LOVE peach", "LOVE", "peach", ["#FCC7D5"], "#F6DA5A", 35),
  puzzle("me-kuning", "ME kuning", "ME", "yellow", ["#F6DA5A"], "#8B5CF6"),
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

/** @returns {import("./api/types").AiTemplateOption[]} */
export function aiKeycapTemplates() {
  const sizeLabels = /** @type {Record<number, "Kecil" | "Sedang" | "Besar">} */ ({ 30: "Kecil", 35: "Sedang", 40: "Besar" });
  return designTemplates
    .filter(template => template.studio === "puzzle")
    .map(template => {
      const palette = designTemplatePalette(template);
      const uniqueCaps = [...new Set(palette.caps.filter(Boolean))];
      const tags = [...new Set([template.tone, ...template.title.toLowerCase().split(/\s+/)].filter(Boolean))];
      return {
        id: template.id,
        title: template.title,
        tone: template.tone,
        tags,
        baseColorHex: palette.base,
        capColors: uniqueCaps,
        casingStyle: template.bodyStyles[0] === "bubbly" ? "Bubbly" : "Smooth",
        size: sizeLabels[template.settings.size] ?? "Kecil",
      };
    });
}
