import { describe, it, expect } from 'vitest'
import SimulationClock, { SPEEDS } from '../../src/Experience/Utils/SimulationClock.js'

/**
 * EF3, critère : « Après t secondes à la vitesse v, la date a avancé de v·t jours ».
 * Le critère ne dépend pas de la fluidité : on l'applique à plusieurs cadences d'affichage.
 */
const START = new Date('2026-01-01T00:00:00Z')

function advance(clock, seconds, framesPerSecond) {
  const before = clock.jd
  for (let i = 0; i < seconds * framesPerSecond; i++) clock.update(1000 / framesPerSecond)
  return clock.jd - before
}

describe('EF3 : avance de v·t, quelle que soit la cadence', () => {
  it.each([144, 60, 30, 15, 5, 2])('%i images/s pendant 10 s, 1 jour / s', (fps) => {
    expect(advance(new SimulationClock(START), 10, fps)).toBeCloseTo(10, 3)
  })

  it.each(Object.entries(SPEEDS))('vitesse « %s » à 60 images/s', (_, speed) => {
    const clock = new SimulationClock(START)
    clock.daysPerSecond = speed
    expect(Math.abs(advance(clock, 60, 60) / (60 * speed) - 1)).toBeLessThan(0.001)
  })

  it('« Temps réel » sur un écran à 144 Hz : moins de 0,1 % de dérive en une heure', () => {
    const clock = new SimulationClock(START)
    clock.daysPerSecond = SPEEDS['Temps réel']
    expect(Math.abs(advance(clock, 3600, 144) * 24 - 1)).toBeLessThan(0.001)
  })

  it('une image d’une seconde compte en entier ; une interruption plus longue, non', () => {
    const slow = new SimulationClock(START)
    const { jd } = slow
    slow.update(1000)
    expect(slow.jd - jd).toBeCloseTo(1, 6)
    const interrupted = new SimulationClock(START)
    interrupted.update(3_600_000)
    expect(interrupted.jd - jd).toBeLessThan(0.2)
  })

  it('aller puis retour ramène à la date de départ', () => {
    const clock = new SimulationClock(START)
    const jd = clock.jd
    advance(clock, 20, 60)
    clock.reversed = true
    advance(clock, 20, 60)
    expect(clock.jd).toBeCloseTo(jd, 6)
  })

  it('la pause suspend exactement, dans les deux sens', () => {
    const clock = new SimulationClock(START)
    clock.paused = true
    clock.reversed = true
    const { jd } = clock
    advance(clock, 100, 60)
    expect(clock.jd).toBe(jd)
  })
})

describe('EF8 : période de validité', () => {
  it('les bornes 1800 et 2050 sont valides, le jour d’avant et d’après non', () => {
    const clock = new SimulationClock(START)
    const out = (iso) => {
      clock.setDate(new Date(iso))
      return clock.outOfValidRange
    }
    expect(out('1800-01-01T00:00:00Z')).toBe(false)
    expect(out('2050-12-31T12:00:00Z')).toBe(false)
    expect(out('1799-12-31T12:00:00Z')).toBe(true)
    expect(out('2051-01-01T00:00:00Z')).toBe(true)
  })
})
