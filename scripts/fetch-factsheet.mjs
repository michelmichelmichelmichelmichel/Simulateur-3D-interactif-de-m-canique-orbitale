/**
 * Récupère les valeurs de la NASA Planetary Fact Sheet et les enregistre dans
 * tests/fixtures/nasa-factsheet.json (référence des tests de src/data/factsheet.js, EF16).
 *
 * Usage : node scripts/fetch-factsheet.mjs
 *
 * - tableau général (planètes et Lune) : masse, gravité, température moyenne, satellites, orbite ;
 * - fiche de chaque corps : rayon volumétrique moyen (le tableau général ne donne que le
 *   diamètre équatorial) et période sidérale. Celle du tableau général est la période
 *   tropique (d'un équinoxe au suivant), qui en diffère de 0,7 % pour Neptune ;
 * - Lune : orbite détaillée. Soleil : masse, gravité et température.
 */
import { writeFile } from 'node:fs/promises'

const BASE = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'
const BODIES = ['mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']

async function download(page) {
  const response = await fetch(BASE + page)
  if (!response.ok) throw new Error(`HTTP ${response.status} pour ${page}`)
  return response.text()
}

const clean = (html) => html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
/** Nombre écrit à l'américaine (1,988,400.) ; null si la case n'en contient pas. */
const number = (text) => {
  const found = /-?\d[\d,]*\.?\d*/.exec(text)
  return found ? Number(found[0].replace(/,/g, '')) : null
}
const updated = (html) => /Last Updated:\s*([^,<]+)/i.exec(html)?.[1].trim() ?? null

/** Lignes d'un tableau HTML : [libellé, case, case…]. */
const rows = (html) =>
  [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(([, row]) =>
    [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)(?=<\/t[dh]>|<t[dh]|$)/gi)].map(([, cell]) => clean(cell)),
  )

function find(table, label) {
  const row = table.find(([first]) => first?.startsWith(label))
  if (!row) throw new Error(`Ligne introuvable : ${label}`)
  return row
}

/** Texte sans balises, espaces conservés (fiches en <pre>). */
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')

/** Valeur d'une fiche, écrite en tableau HTML ou en texte aligné. */
function sheetValue(html, label) {
  const row = rows(html).find(([first]) => first?.startsWith(label))
  const text = row ? row[1] : new RegExp(`${label.replace(/[()]/g, '\\$&')}[^\\n]*?\\s{2,}(-?[\\d.,]+)`).exec(plain(html))?.[1]
  const value = text == null ? null : number(text)
  if (value === null) throw new Error(`Valeur introuvable : ${label}`)
  return value
}
const tableHtml = await download('')
const table = rows(tableHtml)
const header = find(table, '').slice(1).map((name) => name.toLowerCase())
for (const [i, name] of BODIES.entries()) if (header[i] !== name) throw new Error(`Colonne ${i} : ${header[i]}`)

const LINES = {
  mass24: 'Mass',
  gravity: 'Gravity',
  temperatureC: 'Mean Temperature',
  moons: 'Number of Moons',
  semiMajorAxis6Km: 'Distance from Sun',
  tropicalPeriodDays: 'Orbital Period',
  inclinationDeg: 'Orbital Inclination',
  eccentricity: 'Orbital Eccentricity',
}

const bodies = {}
const sheets = { table: updated(tableHtml) }
for (const [i, name] of BODIES.entries()) {
  bodies[name] = Object.fromEntries(
    Object.entries(LINES).map(([key, label]) => [key, number(find(table, label)[i + 1])]),
  )
  const html = await download(`${name}fact.html`)
  bodies[name].meanRadiusKm = sheetValue(html, 'Volumetric mean radius (km)')
  bodies[name].siderealPeriodDays = sheetValue(html, name === 'moon' ? 'Revolution period (days)' : 'Sidereal orbit period (days)')
  if (name === 'moon')
    Object.assign(bodies.moon, {
      semiMajorAxis6Km: sheetValue(html, 'Semimajor axis (106 km)'),
      inclinationDeg: sheetValue(html, 'Inclination to ecliptic (deg)'),
      eccentricity: sheetValue(html, 'Orbit eccentricity'),
    })
  sheets[name] = updated(html)
  console.log(name, JSON.stringify(bodies[name]))
}

const sun = await download('sunfact.html')
sheets.sun = updated(sun)
bodies.sun = {
  meanRadiusKm: sheetValue(sun, 'Volumetric mean radius (km)'),
  mass24: sheetValue(sun, 'Mass (1024 kg)'),
  gravity: sheetValue(sun, 'Surface gravity (eq.) (m/s2)'),
  effectiveTemperatureK: number(/Effective temperature[^\d]*([\d.,]+)/i.exec(plain(sun))?.[1] ?? ''),
}
console.log('sun', JSON.stringify(bodies.sun), JSON.stringify(sheets))

const fixture = {
  source: `NASA Planetary Fact Sheet (${BASE})`,
  fetchedAt: new Date().toISOString(),
  units: 'masse : 10^24 kg ; gravité : m/s² ; température : °C (Soleil : K) ; demi-grand axe : 10^6 km ; période : jours ; angles : degrés',
  lastUpdated: sheets,
  bodies,
}
await writeFile(new URL('../tests/fixtures/nasa-factsheet.json', import.meta.url), JSON.stringify(fixture, null, 2) + '\n')
console.log('Écrit : tests/fixtures/nasa-factsheet.json')
