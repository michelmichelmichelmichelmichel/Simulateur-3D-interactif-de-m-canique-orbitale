import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { heliocentricPosition, julianDate } from '../../src/physics/kepler.js'
import { KM_PER_AU, moonPosition } from '../../src/physics/moon.js'

/**
 * Exactitude sur un échantillon INDÉPENDANT : 62 dates au hasard de 1800 à 2050 (les
 * 10 dates d'origine commencent en 1850 et ont servi pendant le développement).
 * Seuils : ENF1, ENF2, ENF3 et EF15.1.
 */
const { positions } = JSON.parse(
  readFileSync(new URL('../fixtures/horizons-random.json', import.meta.url), 'utf8'),
)
const norm = ({ x, y, z }) => Math.hypot(x, y, z)
const angle = (a, b) => {
  const c = { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }
  return (Math.atan2(norm(c), a.x * b.x + a.y * b.y + a.z * b.z) * 180) / Math.PI
}
const compute = (body, jd) => (body === 'moon' ? moonPosition(jd) : heliocentricPosition(body, jd))
const MAX_ANGLE = { mercury: 0.1, venus: 0.1, earth: 0.1, mars: 0.1, jupiter: 0.5, saturn: 0.5, uranus: 0.5, neptune: 0.5, moon: 0.5 }

describe.each(Object.keys(MAX_ANGLE))('%s : 62 dates au hasard, JPL Horizons', (body) => {
  const rows = positions[body]

  it('direction (ENF1, ENF2, EF15.1)', () => {
    const worst = Math.max(...rows.map((row) => angle(compute(body, row.jd), row)))
    expect(worst).toBeLessThan(MAX_ANGLE[body])
  })

  it('distance à 1 % près (ENF3, EF15.1)', () => {
    const worst = Math.max(...rows.map((row) => Math.abs(norm(compute(body, row.jd)) / norm(row) - 1)))
    expect(worst).toBeLessThan(0.01)
  })

  it('vitesse à 1 % près : le mouvement, et pas seulement la position, est juste', () => {
    const h = 0.01
    for (const row of rows) {
      const a = compute(body, row.jd - h)
      const b = compute(body, row.jd + h)
      const v = { x: (b.x - a.x) / (2 * h), y: (b.y - a.y) / (2 * h), z: (b.z - a.z) / (2 * h) }
      const reference = { x: row.vx, y: row.vy, z: row.vz }
      const error = norm({ x: v.x - reference.x, y: v.y - reference.y, z: v.z - reference.z }) / norm(reference)
      expect(error).toBeLessThan(0.01)
    }
  })
})

// L'écart quadratique moyen est bien plus sensible que le maximum à un coefficient légèrement
// faux. Seuil : environ 1,5 fois l'ordre de grandeur des termes négligés de Meeus (0,005° chacun).
it('Lune : écart quadratique moyen inférieur à 0,015°', () => {
  const squares = positions.moon.map((row) => angle(moonPosition(row.jd), row) ** 2)
  expect(Math.sqrt(squares.reduce((a, b) => a + b, 0) / squares.length)).toBeLessThan(0.015)
})

/**
 * Événements réels (catalogues NASA : éclipses, passages devant le Soleil). Ils combinent
 * plusieurs corps vus de la Terre : une erreur de repère ou de signe y serait visible.
 */
describe('Événements astronomiques connus', () => {
  const at = (iso) => julianDate(new Date(iso))
  const fromEarth = (planet, jd) => {
    const p = heliocentricPosition(planet, jd)
    const e = heliocentricPosition('earth', jd)
    return { x: p.x - e.x, y: p.y - e.y, z: p.z - e.z }
  }
  const sunFromEarth = (jd) => {
    const e = heliocentricPosition('earth', jd)
    return { x: -e.x, y: -e.y, z: -e.z }
  }

  it.each([
    ['venus', '2012-06-06T01:30:00Z'],
    ['venus', '2004-06-08T08:20:00Z'],
    ['mercury', '2019-11-11T15:20:00Z'],
    ['mercury', '2016-05-09T14:57:00Z'],
  ])('%s passe devant le Soleil le %s', (planet, iso) => {
    const jd = at(iso)
    // Rayon apparent du Soleil : 0,267°
    expect(angle(fromEarth(planet, jd), sunFromEarth(jd))).toBeLessThan(0.267)
    expect(norm(fromEarth(planet, jd))).toBeLessThan(norm(sunFromEarth(jd)))
  })

  it('grande conjonction Jupiter–Saturne du 21 décembre 2020 (0,1°)', () => {
    const jd = at('2020-12-21T18:20:00Z')
    expect(angle(fromEarth('jupiter', jd), fromEarth('saturn', jd))).toBeLessThan(0.5)
  })

  it('opposition de Mars du 13 octobre 2020', () => {
    const jd = at('2020-10-13T23:20:00Z')
    expect(angle(fromEarth('mars', jd), sunFromEarth(jd))).toBeGreaterThan(176)
  })

  it.each(['2024-04-08T18:17:00Z', '2017-08-21T18:26:00Z', '1999-08-11T11:03:00Z'])(
    'éclipse totale de Soleil du %s : la Lune est devant le Soleil (à moins de 1,5°)',
    (iso) => expect(angle(moonPosition(at(iso)), sunFromEarth(at(iso)))).toBeLessThan(1.5),
  )

  it.each(['2025-03-14T06:59:00Z', '2018-07-27T20:22:00Z'])(
    'éclipse totale de Lune du %s : la Lune est à l’opposé du Soleil (à moins de 1°)',
    (iso) => expect(angle(moonPosition(at(iso)), sunFromEarth(at(iso)))).toBeGreaterThan(179),
  )

  it('la Terre est au plus près du Soleil début janvier et au plus loin début juillet', () => {
    const distance = (iso) => norm(heliocentricPosition('earth', at(iso)))
    expect(distance('2024-01-03T00:00:00Z')).toBeCloseTo(0.9833, 3)
    expect(distance('2024-07-05T00:00:00Z')).toBeCloseTo(1.0167, 3)
  })

  it('la lumière de la Lune met environ 1,3 s à nous parvenir', () => {
    expect(norm(moonPosition(at('2024-01-01T00:00:00Z'))) / 299792.458).toBeCloseTo(1.35, 1)
    expect(KM_PER_AU / 299792.458).toBeCloseTo(499.005, 2)
  })
})
