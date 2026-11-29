import * as THREE from 'three'
import Experience from '../Experience.js'
import Sun from './Sun.js'
import Planet from './Planet.js'
import Earth from './Earth.js'
import Moon from './Moon.js'
import Stars from './Stars.js'
import Labels from './Labels.js'
import { PLANET_NAMES } from '../../physics/elements.js'
import { MOON_DATA, PLANET_DATA } from '../../data/planets.js'
import { sceneDistance } from './scale.js'

// Aphélie de Neptune (AU) : la plus grande distance à afficher
const NEPTUNE_APHELION_AU = 30.33

export default class World {
  constructor() {
    this.experience = new Experience()
    this.scene = this.experience.scene
    this.clock = this.experience.clock
    this.resources = this.experience.resources
    this.ready = false

    // Les étoiles n'ont pas besoin de texture : elles s'affichent pendant le chargement
    this.stars = new Stars()

    this.resources.on('ready', () => {
      // Faible lumière ambiante pour deviner la face nocturne des planètes
      this.ambient = new THREE.AmbientLight('#ffffff', 0.08)
      this.scene.add(this.ambient)

      this.sun = new Sun()
      this.planets = PLANET_NAMES.map((key, index) => {
        const PlanetClass = key === 'earth' ? Earth : Planet
        return new PlanetClass(key, index, PLANET_DATA[key], this.clock.jd)
      })
      const earth = this.planets[PLANET_NAMES.indexOf('earth')]
      this.moon = new Moon(MOON_DATA, earth, this.clock.jd)
      this.ready = true
      this.labels = new Labels(this.bodies)
      this.experience.camera.frame(this.systemRadius)
    })
  }

  /**
   * Corps célestes sélectionnables (vide tant que les textures chargent) : le Soleil, les
   * planètes dans l'ordre (raccourcis 0 à 8), puis la Lune.
   */
  get bodies() {
    return this.ready ? [this.sun, ...this.planets, this.moon] : []
  }

  /** Rayon (unités de scène) de l'orbite la plus éloignée, pour cadrer la caméra. */
  get systemRadius() {
    return sceneDistance(NEPTUNE_APHELION_AU, PLANET_NAMES.length - 1, this.experience.scale)
  }

  /** Recalcule positions, orbites et taille du Soleil après un changement d'échelle. */
  applyScale() {
    if (!this.ready) return
    this.sun.applyScale()
    for (const planet of this.planets) planet.applyScale(this.clock.jd)
    this.moon.applyScale(this.clock.jd)
  }

  update() {
    if (!this.ready) return
    for (const planet of this.planets) planet.update(this.clock.jd)
    // Après la Terre, dont elle suit la position
    this.moon.update(this.clock.jd)
  }

  /** Noms et mise en évidence : après la caméra, une fois la vue de l'image connue. */
  updateLabels() {
    if (!this.ready) return
    const { selected, hovered } = this.experience.selection
    for (const body of [...this.planets, this.moon]) body.setHighlighted(body === selected || body === hovered)
    this.labels.update()
  }

  destroy() {
    this.bodies.forEach((body) => body.destroy())
    this.labels?.destroy()
    this.stars.destroy()
  }
}
