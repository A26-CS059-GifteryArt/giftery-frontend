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
