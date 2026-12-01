/**
 * Position géocentrique, phase et orbite de la Lune.
 *
 * Fonctions pures, indépendantes de Three.js.
 *
 * Source : J. Meeus, « Astronomical Algorithms », 2ᵉ éd. (1998), chapitre 47, d'après la
 * théorie ELP-2000/82 de M. Chapront-Touzé et J. Chapront. Seuls les plus grands termes
 * sont gardés (longitude > 0,005°, distance > 8 000 m, latitude > 0,004°).
 *
 * Une ellipse képlérienne ne suffit pas ici : l'attraction du Soleil déforme l'orbite.
 * Les deux premiers termes ci-dessous illustrent la différence : l'équation du centre
 * (6,289°), effet de l'ellipse, et l'évection (1,274°), effet du Soleil.
 *
 * Simplifications : la correction de l'excentricité de la Terre (facteur E de Meeus) et les
 * termes dus à Vénus, à Jupiter et à l'aplatissement de la Terre sont omis.
 */
import { centuriesSinceJ2000, heliocentricPosition } from './kepler.js'

const DEG = Math.PI / 180
export const KM_PER_AU = 149597870.7

/** Période sidérale moyenne (jours) : un tour par rapport aux étoiles (NASA Moon Fact Sheet). */
export const MOON_SIDEREAL_DAYS = 27.3217

// [D, M, M', F, longitude (10⁻⁶ °, sinus), distance (10⁻³ km, cosinus)] : Meeus, tableau 47.A
const LONGITUDE_DISTANCE = [
  [0, 0, 1, 0, 6288774, -20905355],
  [2, 0, -1, 0, 1274027, -3699111],
  [2, 0, 0, 0, 658314, -2955968],
  [0, 0, 2, 0, 213618, -569925],
  [0, 1, 0, 0, -185116, 48888],
  [0, 0, 0, 2, -114332, -3149],
  [2, 0, -2, 0, 58793, 246158],
  [2, -1, -1, 0, 57066, -152138],
  [2, 0, 1, 0, 53322, -170733],
  [2, -1, 0, 0, 45758, -204586],
  [0, 1, -1, 0, -40923, -129620],
  [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755],
  [2, 0, 0, -2, 15327, 10321],
  [0, 0, 1, 2, -12528, 0],
  [0, 0, 1, -2, 10980, 79661],
  [4, 0, -1, 0, 10675, -34782],
  [0, 0, 3, 0, 10034, -23210],
  [4, 0, -2, 0, 8548, -21636],
  [2, 1, -1, 0, -7888, 24208],
  [2, 1, 0, 0, -6766, 30824],
  [1, 0, -1, 0, -5163, -8379],
]

// [D, M, M', F, latitude (10⁻⁶ °, sinus)] : Meeus, tableau 47.B
const LATITUDE = [
  [0, 0, 0, 1, 5128122],
  [0, 0, 1, 1, 280602],
  [0, 0, 1, -1, 277693],
  [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413],
  [2, 0, -1, -1, 46271],
  [2, 0, 0, 1, 32573],
  [0, 0, 2, 1, 17198],
  [2, 0, 1, -1, 9266],
  [0, 0, 2, -1, 8822],
  [2, -1, 0, -1, 8216],
  [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200],
]

/**
 * Position géocentrique de la Lune (km), repère écliptique J2000.
 * @returns {{x: number, y: number, z: number}}
 */
export function moonPosition(jd) {
  const T = centuriesSinceJ2000(jd)
  // Longitude moyenne, élongation, anomalies moyennes du Soleil et de la Lune, argument de la latitude
  const L = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T * T

  let longitude = 0
  let distance = 0
  for (const [d, m, mp, f, l, r] of LONGITUDE_DISTANCE) {
    const argument = (d * D + m * M + mp * Mp + f * F) * DEG
    longitude += l * Math.sin(argument)
    distance += r * Math.cos(argument)
  }
  let latitude = 0
  for (const [d, m, mp, f, b] of LATITUDE) latitude += b * Math.sin((d * D + m * M + mp * Mp + f * F) * DEG)

  // Meeus compte la longitude depuis l'équinoxe de la date ; on retire la précession générale
  // (5 029,0966″ par siècle, UAI 1976) pour revenir à J2000. Le basculement du plan de
  // l'écliptique (47″ par siècle) est négligé.
  const precession = 1.3969713 * T + 0.0003086 * T * T
  const lambda = (L + longitude * 1e-6 - precession) * DEG
  const beta = latitude * 1e-6 * DEG
  const r = 385000.56 + distance * 1e-3
  return {
    x: r * Math.cos(beta) * Math.cos(lambda),
    y: r * Math.cos(beta) * Math.sin(lambda),
    z: r * Math.sin(beta),
  }
}

/**
 * Position héliocentrique de la Lune (AU). On confond la Terre et le barycentre Terre-Lune,
 * comme pour les planètes (écart de 4 700 km au plus).
 */
export function moonHeliocentric(jd) {
  const earth = heliocentricPosition('earth', jd)
  const moon = moonPosition(jd)
  return {
    x: earth.x + moon.x / KM_PER_AU,
    y: earth.y + moon.y / KM_PER_AU,
    z: earth.z + moon.z / KM_PER_AU,
  }
}

/**
 * Phase : fraction éclairée du disque vue de la Terre, et sens (croissante ou décroissante).
 * k = (1 + cos i) / 2, où i est l'angle Soleil–Lune–Terre (Meeus, chapitre 48).
 */
export function moonPhase(jd) {
  const moon = moonPosition(jd)
  const sun = moonHeliocentric(jd) // vecteur Soleil → Lune
  const dot = sun.x * moon.x + sun.y * moon.y + sun.z * moon.z
  const cos = dot / (Math.hypot(sun.x, sun.y, sun.z) * Math.hypot(moon.x, moon.y, moon.z))
  // Croissante quand la Lune est à l'est du Soleil : produit vectoriel Soleil × Lune vers le nord
  const earth = heliocentricPosition('earth', jd)
  const waxing = -earth.x * moon.y + earth.y * moon.x > 0
  return { fraction: (1 + cos) / 2, waxing }
}

/** Nom courant de la phase. */
export function moonPhaseName({ fraction, waxing }) {
  if (fraction < 0.02) return 'nouvelle lune'
  if (fraction > 0.98) return 'pleine lune'
  if (Math.abs(fraction - 0.5) < 0.04) return waxing ? 'premier quartier' : 'dernier quartier'
  if (fraction < 0.5) return waxing ? 'premier croissant' : 'dernier croissant'
  return waxing ? 'gibbeuse croissante' : 'gibbeuse décroissante'
}

/**
 * Points de l'orbite géocentrique (km) sur une révolution sidérale centrée sur jd.
 * L'orbite n'est pas exactement fermée (son axe et ses nœuds tournent).
 */
export function moonOrbitPath(jd, segments = 128) {
  return Array.from({ length: segments + 1 }, (_, i) =>
    moonPosition(jd + (i / segments - 0.5) * MOON_SIDEREAL_DAYS),
  )
}
