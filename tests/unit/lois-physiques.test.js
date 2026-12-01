import { describe, it, expect } from 'vitest'
import { elementsAt, heliocentricPosition, julianDate, J2000, solveKepler } from '../../src/physics/kepler.js'
import { PLANET_NAMES } from '../../src/physics/elements.js'

const norm = ({ x, y, z }) => Math.hypot(x, y, z)
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x })

/** Instant (jd) du passage au périhélie qui suit, par le temps pour que M augmente de 2π. */
function periodDays(planet) {
  const { M } = elementsAt(planet, J2000)
  const { M: later } = elementsAt(planet, J2000 + 1)
  const rate = (later - M + 2 * Math.PI) % (2 * Math.PI)
  return (2 * Math.PI) / rate
}

describe('Équation de Kepler : cas difficiles', () => {
  it.each([0, 0.2, 0.9, 0.97, 0.99])('e = %f : exacte sur tout le tour, y compris près du périhélie', (e) => {
    for (const M of [0, 1e-9, 1e-4, 0.01, 0.1, 1, 2, 3, Math.PI, -1e-4, -0.1, -2]) {
      const E = solveKepler(M, e)
      expect(Math.abs(E - e * Math.sin(E) - M)).toBeLessThan(1e-9)
    }
  })

  it('est impaire : E(−M) = −E(M)', () => {
    for (let M = 0.05; M < Math.PI; M += 0.13) expect(solveKepler(-M, 0.6)).toBeCloseTo(-solveKepler(M, 0.6), 10)
  })
})

describe.each(PLANET_NAMES)('%s : lois de Kepler', (planet) => {
  const period = periodDays(planet)

  it('1re loi : les positions sont dans un plan passant par le Soleil', () => {
    const a = heliocentricPosition(planet, J2000)
    const b = heliocentricPosition(planet, J2000 + period / 4)
    const normal = cross(a, b)
    const c = heliocentricPosition(planet, J2000 + period / 2.7)
    const sinus = (normal.x * c.x + normal.y * c.y + normal.z * c.z) / (norm(normal) * norm(c))
    // Les éléments dérivent lentement : plan constant à 0,05° sur une révolution
    expect(Math.abs(sinus)).toBeLessThan(0.0009)
  })

  it('2e loi : aires égales en des temps égaux (à 0,1 %)', () => {
    const dt = period / 2000
    const areas = Array.from({ length: 40 }, (_, i) => {
      const jd = J2000 + (i / 40) * period
      return norm(cross(heliocentricPosition(planet, jd), heliocentricPosition(planet, jd + dt))) / 2
    })
    expect(Math.max(...areas) / Math.min(...areas) - 1).toBeLessThan(0.001)
  })

  it('3e loi : T² = a³ (années, AU) à 0,5 % près', () => {
    const { a } = elementsAt(planet, J2000)
    expect(Math.abs((period / 365.25636) ** 2 / a ** 3 - 1)).toBeLessThan(0.005)
  })

  it('tourne dans le sens direct (vu du pôle nord de l’écliptique)', () => {
    const p = heliocentricPosition(planet, J2000)
    const q = heliocentricPosition(planet, J2000 + period / 100)
    expect(cross(p, q).z).toBeGreaterThan(0)
  })

  it('reste finie et sur une ellipse pour toutes les dates saisissables (années 1 à 9999)', () => {
    for (const year of [1, 500, 1000, 1582, 1799, 1800, 2050, 2051, 5000, 9999]) {
      const jd = julianDate(new Date(`${String(year).padStart(4, '0')}-06-15T00:00:00Z`))
      const { e } = elementsAt(planet, jd)
      expect(e).toBeGreaterThanOrEqual(0)
      expect(e).toBeLessThan(1)
      expect(Number.isFinite(norm(heliocentricPosition(planet, jd)))).toBe(true)
    }
  })
})

describe('Dates juliennes : valeurs publiées (Meeus, chapitre 7)', () => {
  it.each([
    ['2000-01-01T12:00:00Z', 2451545.0],
    ['1999-01-01T00:00:00Z', 2451179.5],
    ['1987-01-27T00:00:00Z', 2446822.5],
    ['1987-06-19T12:00:00Z', 2446966.0],
    ['1988-01-27T00:00:00Z', 2447187.5],
    ['1900-01-01T00:00:00Z', 2415020.5],
    ['1600-01-01T00:00:00Z', 2305447.5],
  ])('%s = %f', (iso, jd) => expect(julianDate(new Date(iso))).toBe(jd))
})
