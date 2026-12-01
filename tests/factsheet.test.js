import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CONSULTED, FACTS } from '../src/data/factsheet.js'
import { MOON_DATA, PLANET_DATA } from '../src/data/planets.js'
import { PLANET_NAMES } from '../src/physics/elements.js'
import { julianDate } from '../src/physics/kepler.js'
import {
  consultedText,
  durationText,
  earthRatio,
  liveLines,
  orbitLines,
  physicalLines,
  rotationPeriodText,
  scientific,
  sheetSources,
} from '../src/Experience/UI/infoSheet.js'

const fixture = JSON.parse(readFileSync(new URL('fixtures/nasa-factsheet.json', import.meta.url), 'utf8'))
const KEYS = ['sun', ...PLANET_NAMES, 'moon']
const JD = julianDate(new Date('2026-12-01T00:00:00Z'))
const words = (text) => text.split(/\s+/).filter((word) => /[\p{L}\d]/u.test(word)).length
/** Espaces insécables (milliers, unités) → espaces simples. */
const normal = (text) => text.replace(/[\u00a0\u202f]/g, ' ')

describe('Valeurs physiques (EF16.1)', () => {
  it('une fiche par corps, et aucune de plus', () => {
    expect(Object.keys(FACTS).sort()).toEqual([...KEYS].sort())
  })

  it.each(KEYS)('%s : égales à la NASA Fact Sheet', (key) => {
    const facts = FACTS[key]
    const nasa = fixture.bodies[key]
    expect(facts.type).toBeTruthy()
    expect(facts.radiusKm).toBe(nasa.meanRadiusKm)
    expect(facts.massKg / 1e24).toBeCloseTo(nasa.mass24, 6)
    expect(facts.gravity).toBe(nasa.gravity)
    if (key === 'sun') {
      expect(facts.temperatureC).toBe(Math.round(nasa.effectiveTemperatureK - 273.15))
      expect(facts.planets).toBe(PLANET_NAMES.length)
    } else {
      expect(facts.temperatureC).toBe(nasa.temperatureC)
      expect(facts.moons).toBe(nasa.moons)
    }
  })

  it('Lune : orbite moyenne égale à la NASA Moon Fact Sheet', () => {
    const { semiMajorAxisKm, eccentricity, inclination, periodDays } = FACTS.moon.meanOrbit
    const nasa = fixture.bodies.moon
    expect(semiMajorAxisKm / 1e6).toBeCloseTo(nasa.semiMajorAxis6Km, 9)
    expect([eccentricity, inclination, periodDays]).toEqual([nasa.eccentricity, nasa.inclinationDeg, nasa.siderealPeriodDays])
  })

  it('les rayons sont ceux qui servent à l’affichage', () => {
    for (const name of PLANET_NAMES) expect(FACTS[name].radiusKm).toBe(PLANET_DATA[name].radiusKm)
    expect(FACTS.moon.radiusKm).toBe(MOON_DATA.radiusKm)
  })

  it('la date de consultation n’est pas antérieure à la référence', () => {
    expect(fixture.fetchedAt.slice(0, 10) <= CONSULTED).toBe(true)
    expect(consultedText).toBe('1er décembre 2026')
  })
})

describe('Comparaison avec la Terre (EF16.4)', () => {
  const properties = ['radiusKm', 'massKg', 'gravity']

  it('vaut 1 pour la Terre', () => {
    for (const property of properties) expect(earthRatio('earth', property)).toBe(1)
    expect(physicalLines('earth', JD).filter((text) => text.includes('1 × la Terre'))).toHaveLength(3)
  })

  it.each(KEYS)('%s : rapport affiché à côté du rayon, de la masse et de la gravité', (key) => {
    const lines = physicalLines(key, JD).filter((text) => /[\d,]+ × la Terre\)$/.test(text))
    expect(lines.map((text) => text.split(' : ')[0])).toEqual(['Rayon moyen', 'Masse', 'Gravité à l’équateur'])
  })

  it('valeurs connues : Jupiter 318 fois la masse de la Terre, la Lune 0,273 fois son rayon', () => {
    expect(earthRatio('jupiter', 'massKg')).toBeCloseTo(317.9, 0)
    expect(earthRatio('moon', 'radiusKm')).toBeCloseTo(0.2727, 4)
  })
})

describe('Présentation (EF16.5)', () => {
  it.each(KEYS)('%s : 40 à 80 mots et 2 ou 3 faits, avec une source', (key) => {
    const { presentation, highlights, page } = FACTS[key]
    expect(words(presentation)).toBeGreaterThanOrEqual(40)
    expect(words(presentation)).toBeLessThanOrEqual(80)
    expect([2, 3]).toContain(highlights.length)
    for (const text of highlights) expect(text).toMatch(/\.$/)
    expect(page.url).toMatch(/^https:\/\/science\.nasa\.gov\//)
  })

  it('aucun texte n’est repris d’un corps à l’autre', () => {
    const texts = KEYS.flatMap((key) => [FACTS[key].presentation, ...FACTS[key].highlights])
    expect(new Set(texts).size).toBe(texts.length)
  })
})

describe('Lignes de la fiche (EF16.2, EF16.3, EF16.7)', () => {
  const labels = (lines) => lines.map((text) => text.split(' : ')[0])

  it('une planète a toutes les valeurs en direct, avec leurs unités', () => {
    const lines = liveLines('mars', JD).map(normal)
    expect(labels(lines)).toEqual([
      'Distance au Soleil',
      'Distance à la Terre',
      'Vitesse orbitale',
      'Lumière depuis le Soleil',
      'Lumière depuis la Terre',
    ])
    expect(lines[0]).toMatch(/^Distance au Soleil : \d,\d{3} AU \(\d+,\d millions de km\)$/)
    expect(lines[2]).toMatch(/^Vitesse orbitale : \d+,\d{2} km\/s$/)
    expect(lines[3]).toMatch(/^Lumière depuis le Soleil : \d+ min \d{2} s$/)
  })

  it('la Terre n’a pas de distance à elle-même, le Soleil pas d’orbite, la Lune a une phase', () => {
    expect(labels(liveLines('earth', JD))).toEqual(['Distance au Soleil', 'Vitesse orbitale', 'Lumière depuis le Soleil'])
    expect(orbitLines('sun', JD)).toEqual([])
    expect(labels(liveLines('sun', JD))).toEqual(['Distance à la Terre', 'Lumière jusqu’à la Terre'])
    expect(labels(liveLines('moon', JD))).toContain('Phase')
  })

  it.each(KEYS)('%s : les valeurs en direct changent avec la date', (key) => {
    expect(liveLines(key, JD + 40)).not.toEqual(liveLines(key, JD))
  })

  it('chaque corps qui a une orbite en affiche les 4 éléments', () => {
    for (const key of KEYS.filter((k) => k !== 'sun'))
      expect(labels(orbitLines(key, JD))).toEqual([
        'Demi-grand axe',
        'Excentricité',
        'Inclinaison sur l’écliptique',
        'Période de révolution',
      ])
    expect(orbitLines('earth', JD)[2]).not.toContain('-')
  })

  it('une valeur moyenne est signalée, le niveau 1 bar des géantes aussi', () => {
    for (const key of KEYS.filter((k) => k !== 'sun')) {
      const temperature = physicalLines(key, JD).find((text) => text.startsWith('Température'))
      expect(temperature).toContain('moyenne')
      expect(temperature.includes('1 bar')).toBe(['jupiter', 'saturn', 'uranus', 'neptune'].includes(key))
    }
    for (const text of orbitLines('moon', JD)) expect(text).toContain('moyenne')
  })

  it.each(KEYS)('%s : aucune ligne ne contient de valeur manquante', (key) => {
    const lines = [...liveLines(key, JD), ...physicalLines(key, JD), ...orbitLines(key, JD)]
    for (const text of lines) expect(text).not.toMatch(/undefined|null|NaN|Infinity|∞|: *$/)
  })

  it.each(KEYS)('%s : chaque section a une source, en HTTPS (sauf le livre de Meeus)', (key) => {
    const sources = sheetSources(key)
    expect(Object.keys(sources).sort()).toEqual(['live', 'orbit', 'physical', 'presentation'])
    for (const list of Object.values(sources)) {
      expect(list.length).toBeGreaterThan(0)
      for (const { label, url } of list) {
        expect(label).toBeTruthy()
        if (!label.includes('Meeus')) expect(new URL(url).protocol).toBe('https:')
      }
    }
  })
})

describe('Mise en forme', () => {
  it('durées', () => {
    expect(durationText(1.28)).toBe('1,3 s')
    expect(durationText(499.2)).toBe('8 min 19 s')
    expect(durationText(59.99)).toBe('60,0 s')
    expect(durationText(3599.6)).toBe('1 h 00 min')
    expect(durationText(15000)).toBe('4 h 10 min')
  })

  it('notation scientifique', () => {
    expect(normal(scientific(5.97e24))).toBe('5,97 × 10²⁴')
    expect(normal(scientific(1.898e27))).toBe('1,898 × 10²⁷')
  })

  it('rotation', () => {
    expect(rotationPeriodText('earth')).toBe('23 h 56 min')
    expect(rotationPeriodText('moon')).toBe('27,3 jours')
    expect(rotationPeriodText('venus')).toMatch(/jours \(rétrograde\)$/)
  })
})
