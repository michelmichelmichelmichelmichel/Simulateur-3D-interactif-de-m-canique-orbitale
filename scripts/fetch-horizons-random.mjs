/**
 * Échantillon INDÉPENDANT de celui de fetch-horizons.mjs : 60 dates tirées au hasard
 * (générateur à graine fixe, donc reproductible) sur toute la période 1800–2050, plus les
 * deux bornes. Enregistré dans tests/fixtures/horizons-random.json.
 *
 * Usage : node scripts/fetch-horizons-random.mjs
 * Documentation : https://ssd-api.jpl.nasa.gov/doc/horizons.html
 */
import { writeFile } from 'node:fs/promises'

const API = 'https://ssd.jpl.nasa.gov/api/horizons.api'
// Corps, centre et unité : barycentres autour du Soleil (AU), Lune autour de la Terre (km)
const BODIES = {
  mercury: ['1', '500@10', 'AU-D'],
  venus: ['2', '500@10', 'AU-D'],
  earth: ['3', '500@10', 'AU-D'],
  mars: ['4', '500@10', 'AU-D'],
  jupiter: ['5', '500@10', 'AU-D'],
  saturn: ['6', '500@10', 'AU-D'],
  uranus: ['7', '500@10', 'AU-D'],
  neptune: ['8', '500@10', 'AU-D'],
  moon: ['301', '500@399', 'KM-D'],
}

const START = 2378496.5 // 1800-01-01
const END = 2470171.5 // 2050-12-31
let seed = 20261129
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const jds = [START, END, ...Array.from({ length: 60 }, () => Math.round((START + random() * (END - START)) * 100) / 100)]

const positions = {}
for (const [name, [command, center, units]] of Object.entries(BODIES)) {
  const rows = []
  // Par paquets, pour garder des adresses courtes
  for (let i = 0; i < jds.length; i += 31) {
    const params = new URLSearchParams({
      format: 'json',
      COMMAND: `'${command}'`,
      CENTER: `'${center}'`,
      OBJ_DATA: 'NO',
      MAKE_EPHEM: 'YES',
      EPHEM_TYPE: 'VECTORS',
      REF_PLANE: 'ECLIPTIC',
      REF_SYSTEM: 'ICRF',
      VEC_TABLE: '2',
      OUT_UNITS: units,
      CSV_FORMAT: 'YES',
      TLIST_TYPE: 'JD',
      TLIST: `'${jds.slice(i, i + 31).join(' ')}'`,
    })
    const response = await fetch(`${API}?${params}`)
    if (!response.ok) throw new Error(`HTTP ${response.status} pour ${name}`)
    const { result } = await response.json()
    const block = result.split('$$SOE')[1]?.split('$$EOE')[0]
    if (!block) throw new Error(`Réponse inattendue pour ${name} :\n${result}`)
    for (const line of block.trim().split('\n')) {
      const [jd, , x, y, z, vx, vy, vz] = line.split(',').map((field) => field.trim())
      rows.push({ jd: +jd, x: +x, y: +y, z: +z, vx: +vx, vy: +vy, vz: +vz })
    }
  }
  if (rows.length !== jds.length) throw new Error(`${name} : ${rows.length} dates au lieu de ${jds.length}`)
  positions[name] = rows
  console.log(name, rows.length)
}

const fixture = {
  source: `JPL Horizons API (${API})`,
  fetchedAt: new Date().toISOString(),
  frame: 'Écliptique et équinoxe moyens J2000, TDB ; planètes : héliocentrique, AU et AU/jour ; Lune : géocentrique, km et km/jour',
  positions,
}
await writeFile(new URL('../tests/fixtures/horizons-random.json', import.meta.url), JSON.stringify(fixture) + '\n')
