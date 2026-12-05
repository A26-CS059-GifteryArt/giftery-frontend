/**
 * @param {readonly {id:string,color:string}[]} parts
 * @param {Record<string,string>} colors
 */
export function clickerColorCount(parts, colors) {
  return new Set(parts.map(part => (colors[part.id] ?? part.color).toLowerCase())).size;
}
