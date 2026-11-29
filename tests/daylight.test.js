import { describe, it, expect } from 'vitest'
import { heliocentricPosition, julianDate } from '../src/physics/kepler.js'
import { bodyToEcliptic } from '../src/physics/rotation.js'
import { SCALE_MODES, eclipticMatrixToScene, eclipticToScene, sunDirection } from '../src/Experience/World/scale.js'

/**
 * Élévation du Soleil (degrés, sans réfraction) : JPL Horizons, API
 * https://ssd.jpl.nasa.gov/api/horizons.api, COMMAND='10', CENTER='coord@399',
 * COORD_TYPE=GEODETIC, QUANTITIES='4', APPARENT=AIRLESS, consultée le 29/11/2026.
 * Négative : il fait nuit. [latitude, longitude est, élévation à chaque date]
 */
const DATES = ['2024-03-20T06:00:00Z', '2024-06-20T20:51:00Z', '2024-11-03T12:00:00Z', '2026-11-29T18:00:00Z']
const HORIZONS = {
  Paris: [48.85, 2.35, [0.36532, -7.172203, 25.590893, -19.442989]],
  Tokyo: [35.69, 139.69, [33.062561, 14.947632, -51.82787, -42.318395]],
  Sydney: [-33.87, 151.21, [24.999242, -2.504791, -35.499842, -7.602006]],
  'New York': [40.71, -74.01, [-47.266333, 38.676671, 4.53962, 25.290649]],
  'pôle Nord': [90, 0, [0.045289, 23.436028, -15.302734, -21.566389]],
  'pôle Sud': [-90, 0, [-0.050178, -23.440424, 15.297999, 21.561798]],
}

/**
 * Seuil (degrés). L'écart mesuré atteint 0,31° : le méridien origine W de la Terre dans le
 * modèle UAI 2009 (approché) est décalé de 0,31° (2000) à 0,37° (2024) par rapport à
 * l'angle de rotation terrestre (ERA, IAU 2000), soit ≈ 1,4 min. Aux pôles, où W n'intervient
 * pas, l'écart est inférieur à 0,005° : la direction de l'axe et celle du Soleil sont justes.
 */
const TOLERANCE = 0.5

const RAD = Math.PI / 180
const EARTH_INDEX = 2

/** Même calcul que le shader : asin(normale · direction du Soleil), dans le repère de la scène. */
function sunElevation(latitude, longitude, iso, scale) {
  const jd = julianDate(new Date(iso))
  const sun = sunDirection(eclipticToScene(heliocentricPosition('earth', jd), EARTH_INDEX, scale))
  // Normale dans le repère de la sphère Three.js : pôle = y, Greenwich = x, est = −z
  const n = [
    Math.cos(latitude * RAD) * Math.cos(longitude * RAD),
    Math.sin(latitude * RAD),
    -Math.cos(latitude * RAD) * Math.sin(longitude * RAD),
  ]
  const M = eclipticMatrixToScene(bodyToEcliptic('earth', jd))
  const world = [0, 1, 2].map((i) => M[3 * i] * n[0] + M[3 * i + 1] * n[1] + M[3 * i + 2] * n[2])
  return Math.asin(world[0] * sun.x + world[1] * sun.y + world[2] * sun.z) / RAD
}

describe('Jour et nuit sur Terre (élévation du Soleil, JPL Horizons)', () => {
  const cases = Object.entries(HORIZONS).flatMap(([place, [lat, lon, elevations]]) =>
    DATES.map((iso, i) => ({ place, lat, lon, iso, expected: elevations[i] })),
  )

  it.each(cases)('$place, $iso : $expected° à 0,5° près', ({ lat, lon, iso, expected }) => {
    expect(Math.abs(sunElevation(lat, lon, iso) - expected)).toBeLessThan(TOLERANCE)
  })

  it.each(Object.keys(SCALE_MODES))('le mode d’échelle « %s » ne change pas la face éclairée', (mode) => {
    const [lat, lon, [, expected]] = HORIZONS.Tokyo
    expect(Math.abs(sunElevation(lat, lon, DATES[1], { mode, exponent: 0.7 }) - expected)).toBeLessThan(TOLERANCE)
  })
})

describe('Pôles (indépendants de la rotation W)', () => {
  it.each(['pôle Nord', 'pôle Sud'])('%s : à 0,01° près', (place) => {
    const [lat, lon, elevations] = HORIZONS[place]
    DATES.forEach((iso, i) => {
      expect(Math.abs(sunElevation(lat, lon, iso) - elevations[i])).toBeLessThan(0.01)
    })
  })
})

describe('sunDirection', () => {
  it('est unitaire et pointe vers l’origine', () => {
    const d = sunDirection({ x: 3, y: 0, z: -4 })
    expect(d.x).toBeCloseTo(-0.6, 12)
    expect(d.y).toBeCloseTo(0, 12)
    expect(d.z).toBeCloseTo(0.8, 12)
  })
})
