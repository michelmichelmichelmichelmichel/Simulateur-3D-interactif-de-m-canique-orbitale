/**
 * Choix des noms à afficher pour qu'aucun n'en recouvre un autre (EF14.3).
 * Fonction pure, sans page ni Three.js : testable avec Vitest.
 */

// Espace minimal (pixels) entre deux noms ; plus grand pour un nom masqué, afin qu'un nom
// à la limite ne clignote pas d'une image à l'autre (hystérésis).
export const GAP_VISIBLE = 1
export const GAP_HIDDEN = 8

export function overlaps(a, b, gap = 0) {
  return (
    a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap
  )
}

/**
 * Algorithme glouton : on place les noms du plus prioritaire au moins prioritaire ; un nom
 * n'est gardé que s'il ne recouvre aucun nom déjà placé. Le premier est donc toujours affiché.
 * @param {{left, right, top, bottom, priority: number, wasVisible: boolean}[]} boxes
 * @returns {Set<number>} indices des noms à afficher
 */
export function chooseLabels(boxes) {
  const order = boxes.map((_, i) => i).sort((i, j) => boxes[j].priority - boxes[i].priority || i - j)
  const kept = new Set()
  for (const i of order) {
    const gap = boxes[i].wasVisible ? GAP_VISIBLE : GAP_HIDDEN
    if ([...kept].every((j) => !overlaps(boxes[i], boxes[j], gap))) kept.add(i)
  }
  return kept
}
