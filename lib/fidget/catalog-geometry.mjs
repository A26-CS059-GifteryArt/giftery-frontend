/**
 * @param {{ shape: import("./types").ShapeKind | null, hole: number | null }} draft
 * @param {import("./types").ShapeKind} defaultShape
 * @param {number} defaultHole
 */
export function resolveClickerGeometry(draft, defaultShape, defaultHole) {
  return { shape: draft.shape ?? defaultShape, hole: draft.hole ?? defaultHole };
}

/**
 * @param {("smooth" | "bubbly" | undefined)[]} chosenStyles
 * @param {"smooth" | "bubbly"} defaultStyle
 */
export function resolvePuzzleCasings(chosenStyles, defaultStyle) {
  return Array.from({ length: 8 }, (_, i) => chosenStyles[i] ?? defaultStyle);
}
