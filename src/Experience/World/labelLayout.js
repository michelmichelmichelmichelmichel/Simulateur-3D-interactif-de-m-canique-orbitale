/**
 * Place des noms pour que chaque corps en ait un (EF12) sans qu'aucun n'en recouvre un
 * autre (EF14.3). Fonctions pures, sans page ni Three.js : testables avec Vitest.
 */

// Espace minimal (pixels) entre deux noms ; plus grand pour un nom masqué, afin qu'un nom
// à la limite ne clignote pas d'une image à l'autre (hystérésis).
export const GAP_VISIBLE = 1
export const GAP_HIDDEN = 8
// Espace sous un nom décalé vers le haut. Plus grand que GAP_VISIBLE : une fois posé sur un
// autre nom, il ne le touche plus, même avec l'arrondi des calculs.
export const GAP_RAISED = 2

export function overlaps(a, b, gap = 0) {
  return (
    a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap
  )
}

const byPriority = (boxes) =>
  boxes.map((_, i) => i).sort((i, j) => boxes[j].priority - boxes[i].priority || i - j)

/**
 * Noms qui tiennent à leur place, juste au-dessus de leur corps.
 * Algorithme glouton : on place les noms du plus prioritaire au moins prioritaire ; un nom
 * n'est gardé que s'il ne recouvre aucun nom déjà placé. Le premier est donc toujours affiché.
 * @param {{left, right, top, bottom, priority: number, wasVisible: boolean}[]} boxes
 * @returns {Set<number>} indices des noms à afficher
 */
export function chooseLabels(boxes) {
  const kept = new Set()
  for (const i of byPriority(boxes)) {
    const gap = boxes[i].wasVisible ? GAP_VISIBLE : GAP_HIDDEN
    if ([...kept].every((j) => !overlaps(boxes[i], boxes[j], gap))) kept.add(i)
  }
  return kept
}

/**
 * Place tous les noms. Ceux de chooseLabels restent au-dessus de leur corps ; les autres, du
 * plus prioritaire au moins prioritaire, montent jusqu'au premier espace libre. Un nom n'est
 * masqué que s'il sortirait par le haut de l'écran.
 * @param {{left, right, top, bottom, priority: number, wasVisible: boolean}[]} boxes
 *   coordonnées en pixels, y vers le bas ; wasVisible : déjà affiché à sa place
 * @returns {Map<number, number>} indice du nom affiché → hauteur dont il est monté (pixels)
 */
export function placeLabels(boxes) {
  const rises = new Map()
  const placed = []
  for (const i of chooseLabels(boxes)) {
    rises.set(i, 0)
    placed.push(boxes[i])
  }
  for (const i of byPriority(boxes)) {
    if (rises.has(i)) continue
    const raised = { ...boxes[i] }
    const height = raised.bottom - raised.top
    for (;;) {
      const blocking = placed.filter((box) => overlaps(raised, box, GAP_VISIBLE))
      if (blocking.length === 0) break
      // Posé sur le plus haut : le nom monte à chaque tour, la boucle finit donc toujours
      raised.bottom = Math.min(...blocking.map((box) => box.top)) - GAP_RAISED
      raised.top = raised.bottom - height
    }
    if (raised.top < 0) continue
    rises.set(i, boxes[i].bottom - raised.bottom)
    placed.push(raised)
  }
  return rises
}
