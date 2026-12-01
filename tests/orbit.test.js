import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PLANET_NAMES } from '../src/physics/elements.js'
import { J2000, heliocentricPosition } from '../src/physics/kepler.js'
import { KM_PER_AU } from '../src/physics/moon.js'
import {
  distanceToEarth,
  distanceToSun,
  lightTime,
  moonDistances,
  moonSpeed,
  orbitalPeriodDays,
  orbitalSpeed,
  planetOrbit,
} from '../src/physics/orbit.js'

/** EF16.2 et EF16.3 : NASA Fact Sheet et JPL Horizons (62 dates au hasard, 1800–2050). */
const read = (name) => JSON.parse(readFileSync(new URL(`fixtures/${name}.json`, import.meta.url), 'utf8'))
const nasa = read('nasa-factsheet').bodies
const { positions } = read('horizons-random')
const others = PLANET_NAMES.filter((name) => name !== 'earth')

describe('Orbite (EF16.2)', () => {
  it.each(PLANET_NAMES)('%s : période sidérale à 0,5 %% de la NASA', (name) => {
    expect(Math.abs(orbitalPeriodDays(name) / nasa[name].siderealPeriodDays - 1)).toBeLessThan(0.005)
  })

  it.each(PLANET_NAMES)('%s : demi-grand axe, excentricité et inclinaison proches de la NASA', (name) => {
    const { a, e, inclination } = planetOrbit(name, J2000)
    expect(Math.abs((a * KM_PER_AU) / 1e6 / nasa[name].semiMajorAxis6Km - 1)).toBeLessThan(0.005)
    // Le tableau de la NASA arrondit l'excentricité à 0,001 et l'inclinaison à 0,1°
    expect(Math.abs(e - nasa[name].eccentricity)).toBeLessThan(0.003)
    expect(Math.abs(inclination - nasa[name].inclinationDeg)).toBeLessThan(0.1)
  })

  it.each(PLANET_NAMES)('%s : troisième loi de Kepler, a³/T² = 1 (AU, années) à 0,2 %% près', (name) => {
    const { a, periodDays } = planetOrbit(name, J2000)
    expect(Math.abs(a ** 3 / (periodDays / 365.256) ** 2 - 1)).toBeLessThan(0.002)
  })
})

describe('Valeurs en direct (EF16.3)', () => {
  it.each(PLANET_NAMES)('%s : vitesse à 1 %% de JPL Horizons', (name) => {
    for (const { jd, vx, vy, vz } of positions[name]) {
      const reference = (Math.hypot(vx, vy, vz) * KM_PER_AU) / 86400
      expect(Math.abs(orbitalSpeed(name, jd) / reference - 1)).toBeLessThan(0.01)
    }
  })

  it.each(others)('%s : distance à la Terre à 1 %% de JPL Horizons, ou à 0,01 AU près', (name) => {
    positions[name].forEach(({ jd, x, y, z }, i) => {
      const earth = positions.earth[i]
      expect(earth.jd).toBe(jd)
      const reference = Math.hypot(x - earth.x, y - earth.y, z - earth.z)
      const error = Math.abs(distanceToEarth(name, jd) - reference)
      expect(error / reference < 0.01 || error < 0.01).toBe(true)
    })
  })

  it.each(PLANET_NAMES)('%s : distance au Soleil égale à la norme de la position (EF5)', (name) => {
    const { x, y, z } = heliocentricPosition(name, J2000)
    expect(distanceToSun(name, J2000)).toBe(Math.hypot(x, y, z))
  })

  it('Lune : vitesse et distance à la Terre à 1 % de JPL Horizons', () => {
    for (const { jd, x, y, z, vx, vy, vz } of positions.moon) {
      expect(Math.abs(moonSpeed(jd) / (Math.hypot(vx, vy, vz) / 86400) - 1)).toBeLessThan(0.01)
      expect(Math.abs(moonDistances(jd).earthKm / Math.hypot(x, y, z) - 1)).toBeLessThan(0.01)
    }
  })

  it('Lune : sa distance au Soleil ne s’écarte de celle de la Terre que de la distance Terre–Lune', () => {
    for (const { jd } of positions.moon) {
      const { sun, earthKm } = moonDistances(jd)
      expect(Math.abs(sun - distanceToSun('earth', jd))).toBeLessThanOrEqual(earthKm / KM_PER_AU)
    }
  })

  it('la lumière met 499,005 s pour parcourir 1 AU (constante de l’UAI)', () => {
    expect(lightTime(1)).toBeCloseTo(499.004784, 5)
    expect(lightTime(0)).toBe(0)
  })
})
