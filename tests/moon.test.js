import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import {
  moonHeliocentric,
  moonOrbitPath,
  moonPhase,
  moonPhaseName,
  moonPosition,
} from '../src/physics/moon.js'
import { heliocentricPosition, julianDate, J2000 } from '../src/physics/kepler.js'
import { apply, axialTilt, bodyToEcliptic, rotationPeriodHours, transpose } from '../src/physics/rotation.js'
import { PLANET_DATA } from '../src/data/planets.js'
import {
  ATMOSPHERE_RADIUS_RATIO,
  MOON_RADIUS,
  eclipticToScene,
  moonToScene,
  planetRadius,
} from '../src/Experience/World/scale.js'

const { dates, moon: references } = JSON.parse(
  readFileSync(new URL('./fixtures/horizons-moon.json', import.meta.url), 'utf8'),
)
const cases = references.map((reference, i) => [dates[i], reference])

const DEG = 180 / Math.PI
const norm = ({ x, y, z }) => Math.hypot(x, y, z)
const minus = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z })
const angle = (a, b) => {
  const cross = { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }
  return Math.atan2(norm(cross), a.x * b.x + a.y * b.y + a.z * b.z) * DEG
}

// Dates de 1800 à 2050 ; les pas choisis ne divisent pas le mois lunaire
const START = julianDate(new Date('1800-01-01T00:00:00Z'))
const END = julianDate(new Date('2050-12-31T00:00:00Z'))
function* days(step) {
  for (let jd = START; jd < END; jd += step) yield jd
}

describe('Position de la Lune (EF15.1) : Meeus tronqué comparé à JPL Horizons', () => {
  it.each(cases)('%s : direction à 0,5° et distance à 1 % près', (_, reference) => {
    const position = moonPosition(reference.jd)
    expect(angle(position, reference)).toBeLessThan(0.5)
    expect(Math.abs(norm(position) / norm(reference) - 1)).toBeLessThan(0.01)
  })

  // Détecte une erreur dans un coefficient, que les seuils de l'exigence laisseraient passer
  it.each(cases)('%s : précision réelle, direction à 0,05° et distance à 0,05 %% près', (_, reference) => {
    const position = moonPosition(reference.jd)
    expect(angle(position, reference)).toBeLessThan(0.05)
    expect(Math.abs(norm(position) / norm(reference) - 1)).toBeLessThan(0.0005)
  })
})

describe('Rotation synchrone (EF15.5)', () => {
  function subEarthPoint(jd) {
    const p = moonPosition(jd)
    const earth = apply(transpose(bodyToEcliptic('moon', jd)), { x: -p.x, y: -p.y, z: -p.z })
    return { longitude: Math.atan2(earth.y, earth.x) * DEG, latitude: Math.asin(earth.z / norm(earth)) * DEG }
  }

  it.each(cases)('%s : point face à la Terre conforme à JPL Horizons à 0,1° près', (_, reference) => {
    const { longitude, latitude } = subEarthPoint(reference.jd)
    const difference = ((longitude - reference.subEarthLongitude + 540) % 360) - 180
    expect(Math.abs(difference)).toBeLessThan(0.1)
    expect(Math.abs(latitude - reference.subEarthLatitude)).toBeLessThan(0.1)
  })

  it('la même face reste tournée vers la Terre de 1800 à 2050 (librations)', () => {
    let maxLongitude = 0
    let maxLatitude = 0
    for (const jd of days(3.1)) {
      const { longitude, latitude } = subEarthPoint(jd)
      maxLongitude = Math.max(maxLongitude, Math.abs(longitude))
      maxLatitude = Math.max(maxLatitude, Math.abs(latitude))
    }
    expect(maxLongitude).toBeLessThan(9)
    expect(maxLatitude).toBeLessThan(8)
  })

  it('période et inclinaison conformes au NASA Moon Fact Sheet (655,720 h ; 6,68°)', () => {
    expect(Math.abs(rotationPeriodHours('moon') / 655.72 - 1)).toBeLessThan(0.001)
    // L'inclinaison oscille d'environ 0,2° autour de sa moyenne
    expect(Math.abs(axialTilt('moon', J2000) - 6.68)).toBeLessThan(0.3)
  })
})

describe('Phases (EF15.6)', () => {
  it.each(cases)('%s : fraction éclairée conforme à JPL Horizons à 2 points près', (_, reference) => {
    expect(Math.abs(moonPhase(reference.jd).fraction * 100 - reference.illuminatedPercent)).toBeLessThan(2)
  })

  // Dates des phases (UT) : avril et mai 2024, US Naval Observatory
  it.each([
    ['2024-04-08T18:21:00Z', 'nouvelle lune'],
    ['2024-04-12T00:00:00Z', 'premier croissant'],
    ['2024-04-15T19:13:00Z', 'premier quartier'],
    ['2024-04-20T00:00:00Z', 'gibbeuse croissante'],
    ['2024-04-23T23:49:00Z', 'pleine lune'],
    ['2024-04-28T00:00:00Z', 'gibbeuse décroissante'],
    ['2024-05-01T11:27:00Z', 'dernier quartier'],
    ['2024-05-05T00:00:00Z', 'dernier croissant'],
  ])('%s : %s', (iso, name) => {
    expect(moonPhaseName(moonPhase(julianDate(new Date(iso))))).toBe(name)
  })

  it('la Lune affichée est éclairée selon la vraie direction du Soleil', () => {
    // Fraction éclairée vue de la Terre, déduite de la position héliocentrique de la Lune
    for (const reference of references) {
      const toSun = moonHeliocentric(reference.jd)
      const i = angle({ x: -toSun.x, y: -toSun.y, z: -toSun.z }, minus({ x: 0, y: 0, z: 0 }, moonPosition(reference.jd)))
      expect(Math.abs(50 * (1 + Math.cos(i / DEG)) - reference.illuminatedPercent)).toBeLessThan(2)
    }
  })
})

describe('Affichage (EF15.2, EF15.3)', () => {
  it('la direction Terre → Lune est conservée', () => {
    for (const jd of days(997)) {
      const p = moonPosition(jd)
      expect(angle(moonToScene(p), eclipticToScene(p))).toBeLessThan(0.01)
    }
  })

  it('le rapport des rayons Lune/Terre est réel', () => {
    expect(MOON_RADIUS / planetRadius(PLANET_DATA.earth.radiusKm)).toBeCloseTo(0.2727, 4)
  })

  it.each(['sqrt', 'real', 'log', 'rails'])(
    'mode « %s » : la Lune ne touche ni la Terre et son halo, ni Vénus, ni Mars (1800–2050)',
    (mode) => {
      const scale = { mode, exponent: 0.5 }
      const scenePosition = (planet, index, jd) => eclipticToScene(heliocentricPosition(planet, jd), index, scale)
      const halo = planetRadius(PLANET_DATA.earth.radiusKm) * ATMOSPHERE_RADIUS_RATIO
      const gaps = { earth: Infinity, venus: Infinity, mars: Infinity }
      for (const jd of days(2.3)) {
        const offset = moonToScene(moonPosition(jd))
        const earth = scenePosition('earth', 2, jd)
        const moon = { x: earth.x + offset.x, y: earth.y + offset.y, z: earth.z + offset.z }
        const gap = (planet, index) =>
          norm(minus(moon, scenePosition(planet, index, jd))) - planetRadius(PLANET_DATA[planet].radiusKm) - MOON_RADIUS
        gaps.earth = Math.min(gaps.earth, norm(offset) - halo - MOON_RADIUS)
        gaps.venus = Math.min(gaps.venus, gap('venus', 1))
        gaps.mars = Math.min(gaps.mars, gap('mars', 3))
      }
      for (const value of Object.values(gaps)) expect(value).toBeGreaterThan(0)
    },
  )
})

describe('Orbite tracée (EF15.4)', () => {
  it('la Lune est sur l’orbite, à un rayon lunaire affiché près, même avant son recalcul', () => {
    // Distance d'un point à un segment
    const toSegment = (p, a, b) => {
      const ab = minus(b, a)
      const ap = minus(p, a)
      const t = Math.min(1, Math.max(0, (ap.x * ab.x + ap.y * ab.y + ap.z * ab.z) / (ab.x ** 2 + ab.y ** 2 + ab.z ** 2)))
      return norm(minus(ap, { x: ab.x * t, y: ab.y * t, z: ab.z * t }))
    }
    for (const jd of days(4999)) {
      const path = moonOrbitPath(jd, 128).map(moonToScene)
      // Moon.js recalcule l'orbite au-delà de 2 jours d'écart
      for (const delay of [-2, -0.7, 0, 1.1, 2]) {
        const p = moonToScene(moonPosition(jd + delay))
        const distances = path.slice(1).map((point, i) => toSegment(p, path[i], point))
        expect(Math.min(...distances)).toBeLessThan(MOON_RADIUS)
      }
    }
  })
})
