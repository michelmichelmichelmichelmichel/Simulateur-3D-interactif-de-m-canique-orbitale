/**
 * Récupère les données de référence de la Lune depuis l'API JPL Horizons et les
 * enregistre dans tests/fixtures/horizons-moon.json.
 *
 * Usage : node scripts/fetch-horizons-moon.mjs
 *
 * - position : vecteurs géocentriques (500@399) de la Lune (301), écliptique J2000, km, TDB ;
 * - fraction éclairée (quantité 10, %) et point de la Lune face au centre de la Terre
 *   (quantité 14 : longitude est et latitude sélénographiques, repère MOON_ME), en UT.
 *
 * Documentation : https://ssd-api.jpl.nasa.gov/doc/horizons.html
 */
import { readFile, writeFile } from 'node:fs/promises'

const API = 'https://ssd.jpl.nasa.gov/api/horizons.api'
const fixtures = new URL('../tests/fixtures/', import.meta.url)

// Mêmes dates que pour les planètes
const { dates } = JSON.parse(await readFile(new URL('horizons.json', fixtures), 'utf8'))
const jds = dates.map((iso) => Date.parse(iso) / 86400000 + 2440587.5)

async function query(parameters) {
  const params = new URLSearchParams({
    format: 'json',
    COMMAND: "'301'",
    CENTER: "'500@399'",
    OBJ_DATA: 'NO',
    MAKE_EPHEM: 'YES',
    CSV_FORMAT: 'YES',
    TLIST_TYPE: 'JD',
    TLIST: `'${jds.join(' ')}'`,
    ...parameters,
  })
  const response = await fetch(`${API}?${params}`)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const { result } = await response.json()
  const block = result.split('$$SOE')[1]?.split('$$EOE')[0]
  if (!block) throw new Error(`Réponse inattendue :\n${result}`)
  return block
    .trim()
    .split('\n')
    .map((line) => line.split(',').map((field) => field.trim()))
}

const vectors = await query({
  EPHEM_TYPE: 'VECTORS',
  REF_PLANE: 'ECLIPTIC',
  REF_SYSTEM: 'ICRF',
  VEC_TABLE: '1',
  OUT_UNITS: 'KM-D',
})
const observer = await query({ EPHEM_TYPE: 'OBSERVER', QUANTITIES: "'10,14'" })

const fixture = {
  source: 'JPL Horizons API (https://ssd.jpl.nasa.gov/api/horizons.api)',
  fetchedAt: new Date().toISOString(),
  frame: 'Position géocentrique, écliptique et équinoxe moyens J2000, km, TDB ; fraction éclairée et point sub-terrestre (MOON_ME), UT',
  dates,
  moon: vectors.map(([jd, , x, y, z], i) => {
    const [, , , illuminated, longitude, latitude] = observer[i]
    return {
      jd: Number(jd),
      x: Number(x),
      y: Number(y),
      z: Number(z),
      illuminatedPercent: Number(illuminated),
      subEarthLongitude: Number(longitude),
      subEarthLatitude: Number(latitude),
    }
  }),
}
if (fixture.moon.length !== dates.length || observer.length !== dates.length) throw new Error('Dates manquantes')
await writeFile(new URL('horizons-moon.json', fixtures), JSON.stringify(fixture, null, 2) + '\n')
console.log(`Écrit : tests/fixtures/horizons-moon.json (${dates.length} dates)`)
