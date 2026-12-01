import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Intégration du calcul et de la scène : le vrai World (Soleil, planètes, Terre, Lune) est
 * construit avec le vrai Three.js, sans WebGL. Seuls le singleton Experience, les noms HTML
 * et les étoiles sont remplacés. On lit le résultat dans les objets 3D, pas dans les calculs.
 */
const fake = vi.hoisted(() => ({ current: null }))
vi.mock('../../src/Experience/Experience.js', () => ({
  default: class {
    constructor() {
      return fake.current
    }
  },
}))
vi.mock('../../src/Experience/World/Labels.js', () => ({
  default: class {
    update() {}
    setVisible() {}
    destroy() {}
  },
}))

const { default: World } = await import('../../src/Experience/World/World.js')
const { default: EventEmitter } = await import('../../src/Experience/Utils/EventEmitter.js')
const { default: SimulationClock } = await import('../../src/Experience/Utils/SimulationClock.js')
const { default: sources } = await import('../../src/Experience/sources.js')
const { SCALE_MODES } = await import('../../src/Experience/World/scale.js')
const { PLANET_NAMES } = await import('../../src/physics/elements.js')

const { positions } = JSON.parse(
  readFileSync(new URL('../fixtures/horizons-random.json', import.meta.url), 'utf8'),
)
const DEG = 180 / Math.PI
const EARTH = PLANET_NAMES.indexOf('earth')
/** Écliptique → scène, réécrit ici indépendamment de scale.js : nord écliptique = +y. */
const toScene = ({ x, y, z }) => new THREE.Vector3(x, z, -y)

function build({ textures = true, date = '2026-11-29T18:00:00Z' } = {}) {
  const resources = new EventEmitter()
  resources.items = Object.fromEntries(sources.map(({ name }) => [name, textures ? new THREE.Texture() : null]))
  fake.current = {
    scene: new THREE.Scene(),
    clock: new SimulationClock(new Date(date)),
    scale: { mode: 'sqrt', exponent: 0.5 },
    display: { labels: true, rotation: true },
    selection: { selected: null, hovered: null },
    camera: { frame() {} },
    resources,
  }
  const world = new World()
  resources.trigger('ready')
  const at = (iso) => {
    fake.current.clock.setDate(new Date(iso))
    world.update()
    fake.current.scene.updateMatrixWorld(true)
  }
  const atJd = (jd) => {
    fake.current.clock.jd = jd
    world.update()
    fake.current.scene.updateMatrixWorld(true)
  }
  at(date)
  return { world, at, atJd, experience: fake.current, earth: world.planets[EARTH], moon: world.moon }
}

/** Point de la surface d'un corps (longitude est, latitude), dans la scène, d'après ses UV réelles. */
function surfacePoint(body, longitude, latitude) {
  const { position, uv } = body.mesh.geometry.attributes
  const u = longitude / 360 + 0.5
  const v = latitude / 180 + 0.5
  let best = 0
  let bestDistance = Infinity
  for (let i = 0; i < uv.count; i++) {
    const d = Math.hypot(uv.getX(i) - u, uv.getY(i) - v)
    if (d < bestDistance) [best, bestDistance] = [i, d]
  }
  return body.mesh.localToWorld(new THREE.Vector3().fromBufferAttribute(position, best))
}

/** Distance d'un point à la ligne brisée affichée. */
function distanceToLine(line, point) {
  const attribute = line.geometry.attributes.position
  const segment = new THREE.Line3()
  const closest = new THREE.Vector3()
  let best = Infinity
  for (let i = 0; i + 1 < attribute.count; i++) {
    segment.start.fromBufferAttribute(attribute, i).applyMatrix4(line.matrixWorld)
    segment.end.fromBufferAttribute(attribute, i + 1).applyMatrix4(line.matrixWorld)
    segment.closestPointToPoint(point, true, closest)
    best = Math.min(best, closest.distanceTo(point))
  }
  return best
}

describe('Scène et JPL Horizons', () => {
  let app
  beforeEach(() => (app = build()))

  it.each(Object.keys(SCALE_MODES))('mode « %s » : chaque planète AFFICHÉE est dans la bonne direction (EF1, EF6)', (mode) => {
    app.experience.scale.mode = mode
    app.world.applyScale()
    for (const i of [0, 1, 7, 23, 41]) {
      app.atJd(positions.earth[i].jd)
      app.world.planets.forEach((planet, index) => {
        const displayed = planet.mesh.getWorldPosition(new THREE.Vector3())
        const angle = displayed.angleTo(toScene(positions[PLANET_NAMES[index]][i])) * DEG
        expect(angle).toBeLessThan(index < 4 ? 0.1 : 0.5)
      })
    }
  })

  it('la Lune AFFICHÉE est dans la bonne direction vue de la Terre (EF15.1, EF15.2)', () => {
    for (const row of positions.moon) {
      app.atJd(row.jd)
      const direction = app.moon.mesh.getWorldPosition(new THREE.Vector3()).sub(app.earth.position)
      expect(direction.angleTo(toScene(row)) * DEG).toBeLessThan(0.5)
    }
  })

  // Élévations du Soleil : JPL Horizons (voir tests/daylight.test.js)
  it.each([
    ['Paris', 2.35, 48.85, '2024-11-03T12:00:00Z', 25.590893],
    ['Tokyo', 139.69, 35.69, '2024-11-03T12:00:00Z', -51.82787],
    ['New York', -74.01, 40.71, '2024-06-20T20:51:00Z', 38.676671],
    ['Sydney', 151.21, -33.87, '2024-03-20T06:00:00Z', 24.999242],
  ])('EF11 : à %s, le point de la TEXTURE a la bonne élévation du Soleil', (_, longitude, latitude, iso, expected) => {
    app.at(iso)
    const normal = surfacePoint(app.earth, longitude, latitude).sub(app.earth.position).normalize()
    const sun = app.earth.mesh.material.uniforms.uSunDirection.value
    // Maillage de 7,5° : le sommet le plus proche est à 5,3° au plus du lieu
    expect(Math.abs(Math.asin(normal.dot(sun)) * DEG - expected)).toBeLessThan(5.5)
  })

  it('EF15.5 : le centre de la texture de la Lune fait face à la Terre AFFICHÉE', () => {
    for (let day = 0; day < 60; day += 1.7) {
      app.atJd(2460000.5 + day)
      const near = surfacePoint(app.moon, 0, 0).sub(app.moon.position)
      const toEarth = app.earth.position.clone().sub(app.moon.position)
      // Librations de 8° en longitude et 7° en latitude : 10,7° au plus au total
      expect(near.angleTo(toEarth) * DEG).toBeLessThan(11)
    }
  })
})

describe('Orbites tracées', () => {
  it('EF2 : la planète reste à moins de 0,01 AU de son orbite, à toute vitesse et dans les deux sens', () => {
    const app = build()
    app.experience.scale.mode = 'real' // 12 unités par AU
    app.world.applyScale()
    let jd = app.experience.clock.jd
    // 1 an/s à 60 images/s, puis 1 an/s à 10 images/s en arrière, puis de grands sauts
    const steps = [...Array(70).fill(6.1), ...Array(30).fill(-36.5), 40000, -70000, 364, 364]
    steps.forEach((step, n) => {
      jd += step
      app.atJd(jd)
      if (n % 7 !== 0 && Math.abs(step) < 100) return
      for (const planet of app.world.planets) expect(distanceToLine(planet.orbit, planet.position) / 12).toBeLessThan(0.01)
    })
  })

  it('EF2 : toujours vrai après un saut de 1800 à 2050, tout au long de l’année suivante', () => {
    const app = build({ date: '1800-01-01T00:00:00Z' })
    app.experience.scale.mode = 'real'
    app.world.applyScale()
    const start = Date.UTC(2050, 0, 1) / 86400000 + 2440587.5
    for (let day = 0; day < 364; day += 7) {
      app.atJd(start + day)
      for (const planet of app.world.planets) expect(distanceToLine(planet.orbit, planet.position) / 12).toBeLessThan(0.01)
    }
  })

  it.each(Object.keys(SCALE_MODES))('mode « %s » : EF1, la planète passe par son orbite (à un rayon près)', (mode) => {
    const app = build()
    app.experience.scale.mode = mode
    app.world.applyScale()
    app.atJd(app.experience.clock.jd + 300)
    for (const planet of app.world.planets) expect(distanceToLine(planet.orbit, planet.position)).toBeLessThan(planet.radius)
  })

  it('EF15.4 : la Lune est sur son orbite, même après un changement de date ou d’échelle', () => {
    const app = build()
    for (const [mode, days] of [['sqrt', 0], ['sqrt', 1.9], ['log', 0], ['real', 15], ['rails', -3000]]) {
      app.experience.scale.mode = mode
      app.world.applyScale()
      app.atJd(app.experience.clock.jd + days)
      expect(distanceToLine(app.moon.orbit, app.moon.position)).toBeLessThan(app.moon.radius)
    }
  })
})

describe('Changements d’état', () => {
  it('changer d’échelle en pause déplace aussi la Lune avec la Terre', () => {
    const app = build()
    app.experience.clock.paused = true
    for (const mode of Object.keys(SCALE_MODES)) {
      app.experience.scale.mode = mode
      app.world.applyScale()
      expect(app.moon.position.distanceTo(app.earth.position)).toBeLessThan(1)
    }
  })

  it('EF9 : rotation désactivée, l’axe reste incliné ; réactivée, l’angle réel revient', () => {
    const app = build()
    const reference = build({ date: '2027-03-01T05:00:00Z' })
    const expected = reference.earth.mesh.rotation.y
    const other = build()
    other.experience.display.rotation = false
    fake.current = other.experience
    const frozen = other.earth.mesh.rotation.y
    other.at('2027-03-01T05:00:00Z')
    expect(other.earth.mesh.rotation.y).toBe(frozen)
    const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(other.earth.group.quaternion)
    expect(axis.angleTo(new THREE.Vector3(0, 1, 0)) * DEG).toBeCloseTo(23.44, 1)
    other.experience.display.rotation = true
    other.at('2027-03-01T05:00:00Z')
    expect(other.earth.mesh.rotation.y).toBeCloseTo(expected, 10)
    expect(app.earth).toBeDefined()
  })

  it('EF10 : les anneaux sont dans le plan de l’équateur de Saturne', () => {
    const { world } = build()
    const saturn = world.planets[PLANET_NAMES.indexOf('saturn')]
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(saturn.rings.matrixWorld)
    const pole = new THREE.Vector3(0, 1, 0).transformDirection(saturn.group.matrixWorld)
    expect(Math.abs(normal.dot(pole))).toBeCloseTo(1, 10)
  })

  it('EF5 : la distance de la fiche est la norme de la position calculée', () => {
    const { world } = build()
    for (const planet of world.planets) {
      const { x, y, z } = planet.heliocentric
      const shown = Number(/Distance au Soleil : ([\d.,]+)/.exec(planet.getInfo().join('\n'))[1].replace(',', '.'))
      expect(shown).toBeCloseTo(Math.hypot(x, y, z), 2)
    }
  })

  it('EF7 : sans aucune texture, la scène se construit avec des couleurs unies', () => {
    const { world } = build({ textures: false })
    expect(world.bodies).toHaveLength(10)
    for (const body of world.bodies) {
      expect(body.mesh.material.map ?? null).toBeNull()
      expect(body.mesh.material.color).toBeInstanceOf(THREE.Color)
    }
  })

  it.each(sources.map(({ name }) => name))('EF7 : sans « %s » seule, la scène se construit', (name) => {
    const resources = new EventEmitter()
    const app = build()
    resources.items = { ...app.experience.resources.items, [name]: null }
    fake.current = { ...app.experience, scene: new THREE.Scene(), resources }
    const world = new World()
    expect(() => resources.trigger('ready')).not.toThrow()
    expect(world.bodies).toHaveLength(10)
  })
})

describe('Libération des ressources', () => {
  it('World.destroy libère toutes les géométries et tous les matériaux de la scène', () => {
    const { world, experience } = build()
    const alive = new Set()
    experience.scene.traverse(({ geometry, material }) => {
      for (const resource of [geometry, material]) {
        if (!resource) continue
        alive.add(resource)
        resource.addEventListener('dispose', () => alive.delete(resource))
      }
    })
    expect(alive.size).toBeGreaterThan(20)
    world.destroy()
    expect([...alive].map(({ type }) => type)).toEqual([])
  })
})
