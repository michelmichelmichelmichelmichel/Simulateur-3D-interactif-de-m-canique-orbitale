/**
 * Mouvements de la caméra, sans dépendance à Three.js (testable avec Vitest).
 * Les vecteurs sont de simples objets { x, y, z }.
 */

/** Durée d'une transition (ms) ; EF13.5 demande entre 0,5 et 1,5 s. */
export const TRANSITION_MS = 1000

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
 * Transition vers un corps qui peut se déplacer : à chaque image, on interpole entre le
 * point visé au départ et la position ACTUELLE du corps ; la caméra arrive donc sur lui
 * même si le temps s'écoule. L'angle de vue est conservé ; la distance varie de façon
 * géométrique (vitesse de zoom apparente constante).
 */
export class CameraTransition {
  /**
   * @param {object} options
   * @param {{x,y,z}} options.target point visé au départ
   * @param {{x,y,z}} options.offset position de la caméra par rapport à ce point
   * @param {() => {x,y,z}} options.destination position actuelle du corps
   * @param {number} options.distance distance finale au corps
   * @param {number} options.duration durée en ms (0 : immédiat)
   */
  constructor({ target, offset, destination, distance, duration = TRANSITION_MS }) {
    this.start = { x: target.x, y: target.y, z: target.z }
    this.startDistance = Math.hypot(offset.x, offset.y, offset.z)
    this.direction = {
      x: offset.x / this.startDistance,
      y: offset.y / this.startDistance,
      z: offset.z / this.startDistance,
    }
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
    return {
      target,
      position: {
        x: target.x + this.direction.x * distance,
        y: target.y + this.direction.y * distance,
        z: target.z + this.direction.z * distance,
      },
      done: t === 1,
    }
  }
}
