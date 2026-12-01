/**
 * Contenu de la fiche d'un corps (EF16) : textes prêts à afficher. Fonctions pures, sans page
 * ni Three.js, testables avec Vitest. Les valeurs viennent de data/ et de physics/ (ENF16).
 */
import { CONSULTED, FACTS, SOURCES } from '../../data/factsheet.js'
import { KM_PER_AU, moonPhase, moonPhaseName } from '../../physics/moon.js'
import {
  distanceToEarth,
  distanceToSun,
  lightTime,
  moonDistances,
  moonSpeed,
  orbitalSpeed,
  planetOrbit,
} from '../../physics/orbit.js'
import { axialTilt, rotationPeriodHours } from '../../physics/rotation.js'

const DAYS_PER_YEAR = 365.25

// Construits une seule fois : créer un formateur à chaque image serait lent
const format = (options) => {
  const formatter = new Intl.NumberFormat('fr-FR', options)
  return (value) => formatter.format(value)
}
const integer = format({ maximumFractionDigits: 0 })
const decimals = [0, 1, 2, 3, 4].map((n) => format({ minimumFractionDigits: n, maximumFractionDigits: n }))
const plain = format({ maximumFractionDigits: 2 })
const significant = [0, 1, 2, 3, 4].map((n) => format({ maximumSignificantDigits: Math.max(1, n) }))

const line = (label, value, ...notes) => {
  const shown = notes.filter(Boolean)
  return `${label} : ${value}${shown.length ? ` (${shown.join(', ')})` : ''}`
}

/** Nombre en notation scientifique, par exemple « 5,97 × 10²⁴ ». */
export function scientific(value) {
  const exponent = Math.floor(Math.log10(value))
  const superscript = [...String(exponent)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] ?? '⁻').join('')
  return `${significant[4](value / 10 ** exponent)} × 10${superscript}`
}

/** Durée en texte : « 1,3 s », « 8 min 19 s » ou « 4 h 10 min ». */
export function durationText(seconds) {
  if (seconds < 60) return `${decimals[1](seconds)} s`
  const total = Math.round(seconds)
  if (total < 3600) return `${Math.floor(total / 60)} min ${String(total % 60).padStart(2, '0')} s`
  const minutes = Math.round(seconds / 60)
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`
}

/** Période de rotation en texte, par exemple « 23 h 56 min » ou « 27,3 jours ». */
export function rotationPeriodText(key) {
  const hours = rotationPeriodHours(key)
  const size = Math.abs(hours)
  const minutes = Math.round(size * 60)
  const period =
    size > 48
      ? `${decimals[1](size / 24)} jours`
      : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`
  return `${period}${hours < 0 ? ' (rétrograde)' : ''}`
}

const distanceText = (label, au) =>
  line(label, `${decimals[3](au)} AU`, `${decimals[1]((au * KM_PER_AU) / 1e6)} millions de km`)

/** Section « En direct » : tout ce qui change avec la date. */
export function liveLines(key, jd) {
  if (key === 'sun') {
    const au = distanceToSun('earth', jd)
    return [distanceText('Distance à la Terre', au), line('Lumière jusqu’à la Terre', durationText(lightTime(au)))]
  }
  if (key === 'moon') {
    const { sun, earthKm } = moonDistances(jd)
    const phase = moonPhase(jd)
    return [
      distanceText('Distance au Soleil', sun),
      line('Distance à la Terre', `${integer(earthKm)} km`),
      line('Vitesse orbitale', `${decimals[2](moonSpeed(jd))} km/s`, 'autour de la Terre'),
      line('Lumière depuis le Soleil', durationText(lightTime(sun))),
      line('Lumière depuis la Terre', durationText(lightTime(earthKm / KM_PER_AU))),
      line('Phase', moonPhaseName(phase), `${integer(phase.fraction * 100)} % éclairée`),
    ]
  }
  const sun = distanceToSun(key, jd)
  const lines = [distanceText('Distance au Soleil', sun)]
  if (key !== 'earth') lines.push(distanceText('Distance à la Terre', distanceToEarth(key, jd)))
  lines.push(line('Vitesse orbitale', `${decimals[2](orbitalSpeed(key, jd))} km/s`))
  lines.push(line('Lumière depuis le Soleil', durationText(lightTime(sun))))
  if (key !== 'earth') lines.push(line('Lumière depuis la Terre', durationText(lightTime(distanceToEarth(key, jd)))))
  return lines
}

/** Rapport à la Terre (EF16.4) ; vaut exactement 1 pour la Terre. */
export function earthRatio(key, property) {
  return FACTS[key][property] / FACTS.earth[property]
}
const ratioText = (key, property) => `${significant[3](earthRatio(key, property))} × la Terre`

/** Section « Physique ». */
export function physicalLines(key, jd) {
  const facts = FACTS[key]
  const level = facts.giant && 'niveau 1 bar'
  const lines = [
    line('Type', facts.type),
    line('Rayon moyen', `${plain(facts.radiusKm)} km`, ratioText(key, 'radiusKm')),
    line('Masse', `${scientific(facts.massKg)} kg`, ratioText(key, 'massKg')),
    line('Gravité à l’équateur', `${plain(facts.gravity)} m/s²`, level, ratioText(key, 'gravity')),
    line('Température', `${plain(facts.temperatureC)} °C`, facts.temperatureNote ?? 'moyenne', level),
    key === 'sun'
      ? line('Planètes', facts.planets)
      : line('Satellites', facts.moons, facts.moonsNote),
  ]
  if (key !== 'sun') {
    lines.push(line('Rotation sidérale', rotationPeriodText(key)))
    lines.push(line('Inclinaison de l’axe', `${decimals[1](axialTilt(key, jd))}°`))
  }
  return lines
}

/** Section « Orbite » ; vide pour le Soleil, centre du repère. */
export function orbitLines(key, jd) {
  if (key === 'sun') return []
  if (key === 'moon') {
    const { semiMajorAxisKm, eccentricity, inclination, periodDays } = FACTS.moon.meanOrbit
    return [
      line('Demi-grand axe', `${integer(semiMajorAxisKm)} km`, 'moyenne'),
      line('Excentricité', decimals[4](eccentricity), 'moyenne'),
      line('Inclinaison sur l’écliptique', `${decimals[2](inclination)}°`, 'moyenne'),
      line('Période de révolution', `${decimals[2](periodDays)} jours`, 'sidérale', 'moyenne'),
    ]
  }
  const { a, e, inclination, periodDays } = planetOrbit(key, jd)
  const years = periodDays / DAYS_PER_YEAR
  return [
    line('Demi-grand axe', `${decimals[3](a)} AU`, `${decimals[1]((a * KM_PER_AU) / 1e6)} millions de km`),
    line('Excentricité', decimals[4](e)),
    line('Inclinaison sur l’écliptique', `${decimals[2](inclination)}°`),
    line(
      'Période de révolution',
      years < 2 ? `${decimals[2](periodDays)} jours` : `${decimals[2](years)} ans`,
      'sidérale',
    ),
  ]
}

/** Sources de chaque section (EF16.7). */
export function sheetSources(key) {
  return {
    presentation: [FACTS[key].page],
    physical: key === 'sun' ? [SOURCES.sunFactsheet] : [SOURCES.factsheet, SOURCES.iau],
    orbit: [key === 'moon' ? SOURCES.moonFactsheet : SOURCES.jpl],
    live: key === 'moon' ? [SOURCES.jpl, SOURCES.meeus] : [SOURCES.jpl],
  }
}

/** Date de consultation des sources, par exemple « 1er décembre 2026 ». */
export const consultedText = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' })
  .format(new Date(CONSULTED))
  .replace(/^1 /, '1er ')
