import { describe, it, expect } from 'vitest'
import { formatDateInput, parseDateInput } from '../../src/Experience/Utils/dateInput.js'
import { findShortcut, elementUsesKey } from '../../src/Experience/UI/shortcuts.js'
import { CameraTransition, overviewDistance } from '../../src/Experience/Utils/cameraMotion.js'
import { chooseLabels } from '../../src/Experience/World/labelLayout.js'
import EventEmitter from '../../src/Experience/Utils/EventEmitter.js'
import { moonPhase, moonPhaseName } from '../../src/physics/moon.js'
import { heliocentricPosition, J2000, julianDate } from '../../src/physics/kepler.js'
import { PLANET_NAMES } from '../../src/physics/elements.js'
import { PLANET_DATA } from '../../src/data/planets.js'
import { SCALE_MODES, SUN_RADIUS, eclipticToScene, planetRadius, sceneDistance, sunRadius } from '../../src/Experience/World/scale.js'

describe('Saisie de date : entrées hostiles ou étranges', () => {
  it.each([
    '<script>alert(1)</script>',
    '2026-11-29T00:00:00Z',
    '2026-11-29; DROP TABLE',
    '+02026-11-29',
    '-000001-01-01',
    '２０２６-１１-２９',
    '2026-00-10',
    '2026-10-00',
    'NaN',
    '9'.repeat(100000),
  ])('refuse sans planter : %.30s', (text) => expect(parseDateInput(text)).toBeNull())

  it('accepte toute date réelle de 1800 à 2050, et fait l’aller-retour', () => {
    for (let t = Date.UTC(1800, 0, 1); t < Date.UTC(2051, 0, 1); t += 86400000 * 13) {
      const text = new Date(t).toISOString().slice(0, 10)
      expect(formatDateInput(parseDateInput(text))).toBe(text)
    }
  })
})

describe('Clavier : événements réels des navigateurs', () => {
  it('un événement sans « key » (remplissage automatique de Chrome) ne provoque pas d’erreur', () => {
    expect(() => findShortcut({ code: '', key: undefined })).not.toThrow()
  })

  it('une touche morte ou une saisie en cours (IME) n’est pas un raccourci', () => {
    expect(findShortcut({ code: 'BracketLeft', key: 'Dead' })).toBeNull()
    expect(findShortcut({ code: 'KeyA', key: 'Process' })).toBeNull()
  })

  it('Tab et Entrée restent au navigateur', () => {
    expect(findShortcut({ code: 'Tab', key: 'Tab' })).toBeNull()
    expect(findShortcut({ code: 'Enter', key: 'Enter' })).toBeNull()
  })

  it('une zone modifiable ou un élément inconnu ne provoque pas d’erreur', () => {
    expect(elementUsesKey(undefined, 'Space')).toBe(false)
    expect(elementUsesKey('TEXTAREA', 'KeyM')).toBe(true)
  })
})

describe('Caméra : cas limites', () => {
  it.each([0.2, 0.46, 1, 3.5])('la vue d’ensemble est finie pour un écran de rapport %f', (aspect) => {
    expect(Number.isFinite(overviewDistance(66, 45, aspect))).toBe(true)
  })

  it('une image très longue termine la transition sans dépasser le corps', () => {
    const transition = new CameraTransition({
      target: { x: 0, y: 0, z: 0 },
      offset: { x: 0, y: 0, z: 100 },
      destination: () => ({ x: 5, y: 0, z: 0 }),
      distance: 4,
    })
    const { position, done } = transition.update(60000)
    expect(done).toBe(true)
    expect(position).toEqual({ x: 5, y: 0, z: 4 })
  })
})

describe('Divers', () => {
  it('aucun nom à placer : résultat vide', () => expect(chooseLabels([]).size).toBe(0))

  it('un abonné qui se désabonne pendant l’émission ne bloque pas les autres', () => {
    const emitter = new EventEmitter()
    const calls = []
    const first = () => {
      calls.push(1)
      emitter.off('x', first)
    }
    emitter.on('x', first).on('x', () => calls.push(2))
    emitter.trigger('x').trigger('x')
    expect(calls).toEqual([1, 2, 2])
  })

  it('les phases se suivent dans l’ordre pendant une lunaison', () => {
    const start = julianDate(new Date('2024-04-08T18:21:00Z'))
    const names = []
    for (let d = 0; d < 29.5; d += 0.05) {
      const name = moonPhaseName(moonPhase(start + d))
      if (names[names.length - 1] !== name) names.push(name)
    }
    expect(names.slice(0, 8)).toEqual([
      'nouvelle lune',
      'premier croissant',
      'premier quartier',
      'gibbeuse croissante',
      'pleine lune',
      'gibbeuse décroissante',
      'dernier quartier',
      'dernier croissant',
    ])
  })
})

describe('Les corps affichés ne se chevauchent pas (4 modes à distances fixes)', () => {
  const radius = (key) => {
    const data = PLANET_DATA[key]
    const r = planetRadius(data.radiusKm)
    return data.rings ? (r * data.rings.outerKm) / data.rings.equatorialRadiusKm : r
  }

  it.each(['sqrt', 'real', 'log', 'rails'])('mode « %s », 1800–2050, anneaux compris', (mode) => {
    const scale = { mode, exponent: 0.5 }
    let worst = Infinity
    for (let jd = julianDate(new Date('1800-01-01')); jd < julianDate(new Date('2051-01-01')); jd += 9.7) {
      const p = PLANET_NAMES.map((key, i) => eclipticToScene(heliocentricPosition(key, jd), i, scale))
      for (let i = 0; i + 1 < p.length; i++) {
        const gap =
          Math.hypot(p[i].x - p[i + 1].x, p[i].y - p[i + 1].y, p[i].z - p[i + 1].z) -
          radius(PLANET_NAMES[i]) -
          radius(PLANET_NAMES[i + 1])
        worst = Math.min(worst, gap)
      }
    }
    expect(worst).toBeGreaterThan(0)
  })

  it.each(Object.keys(SCALE_MODES))('mode « %s » : Mercure ne touche jamais le Soleil', (mode) => {
    for (const exponent of [0.2, 0.5, 1]) {
      const scale = { mode, exponent }
      expect(sunRadius(scale)).toBeLessThanOrEqual(SUN_RADIUS)
      const gap = sceneDistance(0.3075, 0, scale) - sunRadius(scale) - planetRadius(PLANET_DATA.mercury.radiusKm)
      expect(gap).toBeGreaterThan(0)
    }
  })

  it('chaque mode place les planètes dans le bon ordre', () => {
    for (const mode of Object.keys(SCALE_MODES)) {
      const distances = PLANET_NAMES.map((key, i) => {
        const p = eclipticToScene(heliocentricPosition(key, J2000), i, { mode, exponent: 0.5 })
        return Math.hypot(p.x, p.y, p.z)
      })
      expect([...distances].sort((a, b) => a - b)).toEqual(distances)
    }
  })
})
