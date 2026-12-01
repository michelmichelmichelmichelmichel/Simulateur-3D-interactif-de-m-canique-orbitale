import * as THREE from 'three'
import Experience from './Experience.js'

// Au-delà de ce déplacement (pixels) entre l'appui et le relâchement,
// on considère que l'utilisateur fait tourner la caméra, pas qu'il clique.
const CLICK_TOLERANCE_PX = 5

/**
 * Sélection d'un corps céleste au clic (Raycaster, leçon « Raycaster and Mouse Events »)
 * et suivi par la caméra.
 */
export default class Selection {
  constructor() {
    this.experience = new Experience()
    this.canvas = this.experience.canvas
    this.sizes = this.experience.sizes
    this.camera = this.experience.camera
    this.world = this.experience.world

    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()
    this.selected = null
    this.hovered = null
    // Dernière position de la souris au-dessus de la scène (null ailleurs)
    this.mouse = null
    this.previousPosition = new THREE.Vector3()

    this.onPointerDown = (event) => {
      this.downX = event.clientX
      this.downY = event.clientY
    }
    this.onPointerUp = (event) => {
      const moved = Math.hypot(event.clientX - this.downX, event.clientY - this.downY)
      if (moved <= CLICK_TOLERANCE_PX) this.select(this.pick(event))
    }
    this.onPointerMove = (event) => {
      // Au doigt, il n'y a pas de survol
      if (event.pointerType !== 'touch') this.mouse = { clientX: event.clientX, clientY: event.clientY }
    }
    this.onPointerLeave = () => {
      this.mouse = null
      this.hover(null)
    }
    this.canvas.addEventListener('pointerdown', this.onPointerDown)
    this.canvas.addEventListener('pointerup', this.onPointerUp)
    this.canvas.addEventListener('pointermove', this.onPointerMove)
    this.canvas.addEventListener('pointerleave', this.onPointerLeave)
  }

  /** Renvoie le corps céleste sous le pointeur, ou null. */
  pick(event) {
    this.pointer.set(
      (event.clientX / this.sizes.width) * 2 - 1,
      -(event.clientY / this.sizes.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(this.pointer, this.camera.instance)
    const meshes = this.world.bodies.map((body) => body.mesh)
    const [hit] = this.raycaster.intersectObjects(meshes, false)
    return hit ? hit.object.userData.body : null
  }

  /** Corps mis en évidence : survolé dans la scène, sur son nom ou dans la liste (EF14.4). */
  hover(body) {
    this.hovered = body
  }

  /** Fin du survol de ce corps, sauf si un autre a déjà pris sa place. */
  unhover(body) {
    if (this.hovered === body) this.hovered = null
  }

  select(body) {
    this.selected = body
    this.camera.stop()
    if (!body) return

    // On garde l'angle de vue actuel et on se rapproche à une distance adaptée à la taille du corps
    this.camera.flyTo(() => body.position, body.viewDistance ?? Math.max(body.radius * 8, 4), body.viewElevation)
    this.previousPosition.copy(body.position)
  }

  /** Libère la caméra et montre tout le système (EF13.4). */
  overview() {
    this.select(null)
    this.camera.flyToOverview(this.world.systemRadius)
  }

  /** À appeler après la mise à jour des positions : la caméra suit le déplacement du corps. */
  update() {
    this.updateHover()
    if (!this.selected) return
    const position = this.selected.position
    // Pendant une transition, la caméra rejoint elle-même la position actuelle du corps
    if (!this.camera.transition) {
      const delta = position.clone().sub(this.previousPosition)
      this.camera.instance.position.add(delta)
      this.camera.controls.target.add(delta)
    }
    this.previousPosition.copy(position)
  }

  /** Recalculé à chaque image : un corps peut passer sous une souris immobile, ou en partir. */
  updateHover() {
    if (!this.mouse) return
    this.hover(this.pick(this.mouse))
    this.canvas.style.cursor = this.hovered ? 'pointer' : ''
  }

  destroy() {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown)
    this.canvas.removeEventListener('pointerup', this.onPointerUp)
    this.canvas.removeEventListener('pointermove', this.onPointerMove)
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave)
  }
}
