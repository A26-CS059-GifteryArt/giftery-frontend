/**
 * @param {import("./types").Settings} settings
 * @param {string} baseShape
 * @param {Pick<import("./types").Model, "parts" | "switches">} model
 * @param {Record<string, string>} colors
 * @param {string} [uploadToken]
 * @returns {Extract<import("../api/types").DesignSpec, { category: "CLICKER_3D" }>}
 */
export function clickerApprovalSpec(settings, baseShape, model, colors, uploadToken) {
  const partColors = Object.fromEntries(model.parts.map(part => [part.id, (colors[part.id] ?? part.color).toUpperCase()]));
  const { housing: baseColorHex, ...topColors } = partColors;
  return {
    category: "CLICKER_3D",
    baseShape,
    baseColorHex,
    hangTab: settings.hang,
    ...(settings.hang ? { holeDiameterMm: settings.hole } : {}),
    switchCount: model.switches?.length || 1,
    artworkColors: [...new Set(Object.values(topColors))],
    removeWhiteBg: settings.source === "image" ? false : settings.strip,
    ...(settings.source === "image" ? { uploadToken } : { text: settings.text.trim() }),
    configuration: {
      source: settings.source,
      sizeMm: settings.size,
      hangAngleDeg: settings.hangAngle,
      ...(settings.source === "text" ? { fontName: settings.font, split: settings.split } : {}),
      partColors,
    },
  };
}

/**
 * @param {"CLICKER_2D_UV" | "KEYCHAIN_UV"} category
 * @param {string} baseColorHex
 * @param {import("../api/types").UvRegistration} uvRegistration
 * @param {string} uploadToken
 * @param {boolean} removeWhiteBg
 * @returns {Extract<import("../api/types").DesignSpec, { category: "CLICKER_2D_UV" | "KEYCHAIN_UV" }>}
 */
export function uvApprovalSpec(category, baseColorHex, uvRegistration, uploadToken, removeWhiteBg) {
  return { category, baseShape: "Round sq.", baseColorHex, uvRegistration, uploadToken, removeWhiteBg };
}
