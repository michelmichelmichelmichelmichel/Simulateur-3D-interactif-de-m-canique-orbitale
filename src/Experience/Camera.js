import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import Experience from './Experience.js'
import { CameraTransition, Recentering, TRANSITION_MS, overviewDistance } from './Utils/cameraMotion.js'

const ORIGIN = new THREE.Vector3()

export default class Camera {
  constructor() {
    this.experience = new Experience()
    this.sizes = this.experience.sizes
    this.time = this.experience.time
    this.scene = this.experience.scene
    this.canvas = this.experience.canvas
    this.transition = null
    this.recentering = null

    // Plan lointain au-delà des étoiles (World/Stars.js), même caméra reculée au maximum
    this.instance = new THREE.PerspectiveCamera(45, this.sizes.width / this.sizes.height, 0.1, 7000)
    this.instance.position.set(0, 70, 120)
    this.scene.add(this.instance)

    this.controls = new OrbitControls(this.instance, this.canvas)
    this.controls.enableDamping = true
    // En échelle réelle, Neptune est à ~360 unités : il faut pouvoir reculer assez,
    // surtout sur un écran étroit (portrait)
    this.controls.maxDistance = 2400
    // Toute action de l'utilisateur sur la caméra interrompt la transition
    this.controls.addEventListener('start', () => this.interrupt())

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  }

  /** Va vers un point (éventuellement mobile) en gardant l'angle de vue, sauf hauteur minimale. */
  flyTo(destination, distance, minElevation) {
    this.recentering = null
    this.transition = new CameraTransition({
      target: this.controls.target,
      offset: this.instance.position.clone().sub(this.controls.target),
      destination,
      distance,
      minElevation,
      // Réglage du système « réduire les animations » : déplacement immédiat
      duration: this.reducedMotion.matches ? 0 : TRANSITION_MS,
    })
  }

  /** Arrête tout mouvement automatique. */
  stop() {
    this.transition = null
    this.recentering = null
  }

  /**
   * L'utilisateur prend la main pendant une transition. Si un corps est suivi, la caméra
   * doit continuer à tourner autour de lui, et non autour d'un point vide à mi-chemin.
   */
  interrupt() {
    if (!this.transition) return
    const { destination } = this.transition
    this.stop()
    if (this.experience.selection.selected) {
      this.recentering = new Recentering(this.controls.target, destination)
    }
  }

  overviewDistance(radius) {
    return overviewDistance(radius, this.instance.fov, this.instance.aspect)
  }

  /** Vue d'ensemble, avec transition. */
  flyToOverview(radius) {
    this.flyTo(() => ORIGIN, this.overviewDistance(radius))
  }

  /**
   * Recadre immédiatement la vue sur tout le système (rayon en unités de scène),
   * en gardant l'angle de vue actuel.
   */
  frame(radius) {
    this.stop()
    const offset = this.instance.position.clone().sub(this.controls.target)
    offset.setLength(this.overviewDistance(radius))
    this.controls.target.copy(ORIGIN)
    this.instance.position.copy(offset)
  }

  resize() {
    this.instance.aspect = this.sizes.width / this.sizes.height
    this.instance.updateProjectionMatrix()
  }

  update() {
    if (this.transition) {
      const { target, position, done } = this.transition.update(this.time.delta)
      this.controls.target.copy(target)
      this.instance.position.copy(position)
      if (done) this.stop()
    } else if (this.recentering) {
      const { target, done } = this.recentering.update(this.time.delta)
      this.controls.target.copy(target)
      if (done) this.recentering = null
    }
    this.controls.update()
  }

  destroy() {
    this.controls.dispose()
  }
}
