/**
 * Mouvements de la caméra, sans dépendance à Three.js (testable avec Vitest).
 * Les vecteurs sont de simples objets { x, y, z }.
 */

/** Durée d'une transition (ms) ; EF13.5 demande entre 0,5 et 1,5 s. */
export const TRANSITION_MS = 1000

/** Durée du recentrage sur le corps suivi quand l'utilisateur interrompt une transition (ms). */
export const RECENTER_MS = 150

// Marge autour du système, pour que les orbites ne touchent pas le bord de l'écran
const OVERVIEW_MARGIN = 1.1

/** Accélération puis freinage progressifs (« smoothstep ») : 3t² − 2t³. */
export function ease(t) {
  return t * t * (3 - 2 * t)
}

/**
 * Distance à laquelle une sphère de rayon `radius` tient entière à l'écran, sous tout
 * angle de vue : radius / sin(demi-angle). On prend le plus petit des demi-angles
 * vertical et horizontal (ce dernier est le plus étroit sur un téléphone en portrait).
 */
export function overviewDistance(radius, verticalFovDegrees, aspect) {
  const halfVertical = (verticalFovDegrees * Math.PI) / 360
  const halfHorizontal = Math.atan(Math.tan(halfVertical) * aspect)
  return (OVERVIEW_MARGIN * radius) / Math.sin(Math.min(halfVertical, halfHorizontal))
}

/**
 * Relève une direction (vecteur unitaire, y vers le haut) pour qu'elle fasse au moins
 * `minDegrees` avec le plan horizontal, sans changer son azimut.
 */
export function raiseElevation({ x, y, z }, minDegrees) {
  const sin = Math.sin((minDegrees * Math.PI) / 180)
  if (y >= sin) return { x, y, z }
  const horizontal = Math.hypot(x, z)
  const k = Math.sqrt(1 - sin * sin) / (horizontal || 1)
  // Vue exactement de dessous : aucun azimut à conserver, on en choisit un
  return horizontal ? { x: x * k, y: sin, z: z * k } : { x: 0, y: sin, z: k }
}

/**
 * Transition vers un corps qui peut se déplacer : à chaque image, on interpole entre le
 * point visé au départ et la position ACTUELLE du corps ; la caméra arrive donc sur lui
 * même si le temps s'écoule. L'angle de vue est conservé (sauf hauteur minimale demandée) ; la distance varie de façon
 * géométrique (vitesse de zoom apparente constante).
 */
export class CameraTransition {
  /**
   * @param {object} options
   * @param {{x,y,z}} options.target point visé au départ
   * @param {{x,y,z}} options.offset position de la caméra par rapport à ce point
   * @param {() => {x,y,z}} options.destination position actuelle du corps
   * @param {number} options.distance distance finale au corps
   * @param {number} [options.minElevation] hauteur minimale finale de la caméra (degrés)
   * @param {number} options.duration durée en ms (0 : immédiat)
   */
  constructor({ target, offset, destination, distance, minElevation, duration = TRANSITION_MS }) {
    this.start = { x: target.x, y: target.y, z: target.z }
    this.startDistance = Math.hypot(offset.x, offset.y, offset.z)
    this.direction = {
      x: offset.x / this.startDistance,
      y: offset.y / this.startDistance,
      z: offset.z / this.startDistance,
    }
    this.endDirection =
      minElevation === undefined ? this.direction : raiseElevation(this.direction, minElevation)
    this.destination = destination
    this.distance = distance
    this.duration = duration
    this.elapsed = 0
  }

  /** Avance de deltaMs ; renvoie le point visé, la position de la caméra et la fin éventuelle. */
  update(deltaMs) {
    this.elapsed += deltaMs
    const t = this.duration > 0 ? Math.min(1, this.elapsed / this.duration) : 1
    const k = ease(t)
    const end = this.destination()
    const target = {
      x: this.start.x + (end.x - this.start.x) * k,
      y: this.start.y + (end.y - this.start.y) * k,
      z: this.start.z + (end.z - this.start.z) * k,
    }
    const distance = this.startDistance * (this.distance / this.startDistance) ** k
    const direction = {
      x: this.direction.x + (this.endDirection.x - this.direction.x) * k,
      y: this.direction.y + (this.endDirection.y - this.direction.y) * k,
      z: this.direction.z + (this.endDirection.z - this.direction.z) * k,
    }
    const reach = distance / Math.hypot(direction.x, direction.y, direction.z)
    return {
      target,
      position: {
        x: target.x + direction.x * reach,
        y: target.y + direction.y * reach,
        z: target.z + direction.z * reach,
      },
      done: t === 1,
    }
  }
}

/**
 * Après une transition interrompue, ramène le point visé sur le corps toujours suivi : la
 * position de la caméra reste à l'utilisateur, seule la direction du regard est corrigée.
 */
export class Recentering {
  /**
   * @param {{x,y,z}} target point visé au moment de l'interruption
   * @param {() => {x,y,z}} destination position actuelle du corps
   */
  constructor(target, destination) {
    const end = destination()
    this.gap = { x: target.x - end.x, y: target.y - end.y, z: target.z - end.z }
    this.destination = destination
    this.elapsed = 0
  }

  /** Avance de deltaMs ; renvoie le point visé et la fin éventuelle. */
  update(deltaMs) {
    this.elapsed += deltaMs
    const t = Math.min(1, this.elapsed / RECENTER_MS)
    const k = 1 - ease(t)
    const end = this.destination()
    return {
      target: { x: end.x + this.gap.x * k, y: end.y + this.gap.y * k, z: end.z + this.gap.z * k },
      done: t === 1,
    }
  }
}
