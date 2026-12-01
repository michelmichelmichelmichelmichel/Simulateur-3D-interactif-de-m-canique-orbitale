/**
 * Grandeurs orbitales affichées dans les fiches (EF16.2, EF16.3).
 *
 * Fonctions pures, indépendantes de Three.js, déduites des éléments du JPL (elements.js) et
 * de la théorie lunaire (moon.js) déjà utilisés pour placer les corps.
 */
import { ELEMENTS } from './elements.js'
import { elementsAt, heliocentricPosition } from './kepler.js'
import { KM_PER_AU, moonHeliocentric, moonPosition } from './moon.js'

const DEG = Math.PI / 180

/** Vitesse de la lumière dans le vide (km/s), exacte par définition du mètre (BIPM, SI). */
export const LIGHT_SPEED = 299792.458

/** Constante de Gauss k : GM☉ = k² en AU³/jour² (UAI 1976). */
const GAUSS_K = 0.01720209895
const AU_PER_DAY_IN_KM_S = KM_PER_AU / 86400

const norm = ({ x, y, z }) => Math.hypot(x, y, z)

/**
 * Période de révolution sidérale (jours) : durée d'un tour de 360°, d'après la variation de la
 * longitude moyenne L, donnée par siècle julien (36 525 jours) dans un repère fixe (J2000).
 */
export function orbitalPeriodDays(planet) {
  return (360 / ELEMENTS[planet].L[1]) * 36525
}

/** Orbite d'une planète à une date : demi-grand axe (AU), excentricité, inclinaison (°), période (jours). */
export function planetOrbit(planet, jd) {
  const { a, e, I } = elementsAt(planet, jd)
  // La Terre définit l'écliptique : son inclinaison, presque nulle, est négative dans la table
  return { a, e, inclination: Math.abs(I) / DEG, periodDays: orbitalPeriodDays(planet) }
}

/** Distance d'une planète au Soleil (AU). */
export function distanceToSun(planet, jd) {
  return norm(heliocentricPosition(planet, jd))
}

/**
 * Vitesse d'une planète par rapport au Soleil (km/s), par l'équation des forces vives :
 * v² = GM·(2/r − 1/a). La masse de la planète est négligée (Jupiter : 0,05 % sur v).
 */
export function orbitalSpeed(planet, jd) {
  const { a } = elementsAt(planet, jd)
  return GAUSS_K * Math.sqrt(2 / distanceToSun(planet, jd) - 1 / a) * AU_PER_DAY_IN_KM_S
}

/**
 * Distance d'une planète à la Terre (AU), de centre à centre. On confond la Terre et le
 * barycentre Terre-Lune (écart de 4 700 km au plus, 0,00003 AU).
 */
export function distanceToEarth(planet, jd) {
  const p = heliocentricPosition(planet, jd)
  const earth = heliocentricPosition('earth', jd)
  return Math.hypot(p.x - earth.x, p.y - earth.y, p.z - earth.z)
}

/** Distances de la Lune : au Soleil (AU) et à la Terre (km). */
export function moonDistances(jd) {
  return { sun: norm(moonHeliocentric(jd)), earthKm: norm(moonPosition(jd)) }
}

/** Vitesse de la Lune par rapport à la Terre (km/s) : différence centrée sur 2 × 0,01 jour. */
export function moonSpeed(jd) {
  const h = 0.01
  const p = moonPosition(jd - h)
  const q = moonPosition(jd + h)
  return Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) / (2 * h * 86400)
}

/** Temps de trajet de la lumière (secondes) sur une distance en AU. */
export function lightTime(au) {
  return (au * KM_PER_AU) / LIGHT_SPEED
}
