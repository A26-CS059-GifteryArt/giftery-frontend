/** @param {readonly {hex:string}[] | undefined} palette */
export function clickerLetterColors(palette) {
  const swatches = palette?.map(({hex}) => hex.toLowerCase()).filter(hex => /^#[0-9a-f]{6}$/.test(hex));
  const blue = swatches?.find(hex => hex === "#2458e9") ?? swatches?.find(hex => hex !== "#ffffff") ?? swatches?.[0] ?? "#2458e9";
  const pink = swatches
    ? ["#fcc7d5", "#ed91aa", "#efa4b8"].find(hex => swatches.includes(hex)) ?? blue
    : "#efa4b8";
  return [blue, pink];
}

/**
 * @param {readonly {id:string,color:string}[]} parts
 * @param {Record<string,string>} colors
 */
export function clickerColorCount(parts, colors) {
  return new Set(parts.map(part => (colors[part.id] ?? part.color).toLowerCase())).size;
}

/**
 * @param {Parameters<typeof clickerColorCount>[0]} parts
 * @param {Record<string,string>} colors
 * @param {string} id
 * @param {string} value
 * @param {number} limit
 */
export function canChangeFilamentColor(parts, colors, id, value, limit) {
  const nextCount = clickerColorCount(parts, {...colors, [id]: value});
  return nextCount <= limit || nextCount < clickerColorCount(parts, colors);
}
