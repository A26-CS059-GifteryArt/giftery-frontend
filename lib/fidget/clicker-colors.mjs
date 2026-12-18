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

/**
 * @param {Parameters<typeof clickerColorCount>[0]} parts
 * @param {Record<string,string>} colors
 * @param {string} id
 * @param {string} value
 * @param {number} limit
 */
export function applyClickerColor(parts, colors, id, value, limit) {
  const part = parts.find(part => part.id === id);
  if (!part) return null;
  const next = {...colors, [id]: value};
  if (canChangeFilamentColor(parts, colors, id, value, limit)) return next;
  if (!id.startsWith("art-")) return null;

  const oldColor = (colors[id] ?? part.color).toLowerCase();
  for (const part of parts) {
    if (part.id.startsWith("art-") && (colors[part.id] ?? part.color).toLowerCase() === oldColor) next[part.id] = value;
  }
  const nextCount = clickerColorCount(parts, next);
  return nextCount <= limit || nextCount < clickerColorCount(parts, colors) ? next : null;
}
