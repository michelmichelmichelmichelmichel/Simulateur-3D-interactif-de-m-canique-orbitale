import * as THREE from 'three'
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js'
import Experience from '../Experience.js'
import { placeLabels } from './labelLayout.js'

// Priorités : le corps sélectionné, puis le corps survolé, puis les plus gros (body.radius)
const SELECTED_PRIORITY = 2000
const HOVERED_PRIORITY = 1000
const SVG = 'http://www.w3.org/2000/svg'

/**
 * Noms des corps célestes affichés dans la scène (EF12).
 *
 * Éléments HTML positionnés par CSS2DRenderer (exemple officiel Three.js
 * « css2d_label ») : le texte reste net et lisible quelle que soit la distance,
 * contrairement à une texture plaquée dans la scène. La leçon « Mixing HTML and
 * WebGL » de Three.js Journey fait le même calcul à la main.
 *
 * Un clic sur un nom sélectionne le corps, comme un clic sur la sphère. Un nom qui en
 * recouvrirait un autre plus prioritaire est décalé vers le haut (EF14.3) et relié à son
 * corps par un trait.
 */
export default class Labels {
  constructor(bodies) {
    this.experience = new Experience()
    this.scene = this.experience.scene
    this.sizes = this.experience.sizes
    this.camera = this.experience.camera
    this.visible = this.experience.display.labels
    this.screenUp = new THREE.Vector3()
    this.projected = new THREE.Vector3()

    // Traits entre les noms décalés et leur corps : un seul tracé, sous tous les noms
    // (CSS2DRenderer donne à ceux-ci un z-index d'au moins 1)
    this.layer = this.experience.renderer.labelRenderer.domElement
    this.leaders = document.createElementNS(SVG, 'svg')
    this.leaders.setAttribute('class', 'label-leaders')
    this.leaders.setAttribute('aria-hidden', 'true')
    this.leaderPath = document.createElementNS(SVG, 'path')
    this.leaders.append(this.leaderPath)
    this.layer.prepend(this.leaders)
    this.drawn = ''

    this.items = bodies.map((body) => {
      const element = document.createElement('div')
      element.className = 'label'
      const text = document.createElement('span')
      text.textContent = body.label
      element.append(text)

      const { selection } = this.experience
      element.addEventListener('click', () => selection.select(body))
      element.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'touch') selection.hover(body)
      })
      element.addEventListener('pointerleave', () => selection.unhover(body))

      const object = new CSS2DObject(element)
      // Ancrage en bas au centre : le nom est posé juste au-dessus du corps
      object.center.set(0.5, 1)
      object.visible = this.visible
      this.scene.add(object)
      // rise : hauteur (pixels) dont le nom est décalé
      return { body, object, element, width: 0, height: 0, rise: 0 }
    })
  }

  setVisible(visible) {
    this.visible = visible
  }

  /** À appeler après la caméra : la place des noms à l'écran dépend de l'image affichée. */
  update() {
    const camera = this.camera.instance
    const { selected, hovered } = this.experience.selection
    camera.updateMatrixWorld()

    // Direction « haut de l'écran » dans la scène : le nom reste au-dessus du corps
    // quel que soit l'angle de vue (même vu de dessus)
    this.screenUp.set(0, 1, 0).applyQuaternion(camera.quaternion)

    const candidates = []
    for (const item of this.items) {
      const { body, object, element } = item
      // body.radius suit le mode d'échelle (le Soleil rétrécit)
      object.position.copy(body.position).addScaledVector(this.screenUp, body.radius * 1.15)
      element.classList.toggle('is-selected', body === selected)
      element.classList.toggle('is-hovered', body === hovered)

      // La taille ne change pas : mesurée une fois, quand le nom est dans la page
      if (item.width === 0 && element.offsetWidth > 0) {
        item.width = element.offsetWidth
        item.height = element.offsetHeight
      }
      if (item.width === 0) continue

      // Même projection que CSS2DRenderer : coordonnées normalisées → pixels
      const { x, y, z } = this.projected.copy(object.position).project(camera)
      if (z < -1 || z > 1) continue // derrière la caméra
      const screenX = ((x + 1) / 2) * this.sizes.width
      const screenY = ((1 - y) / 2) * this.sizes.height
      candidates.push({
        item,
        screenX,
        screenY,
        left: screenX - item.width / 2,
        right: screenX + item.width / 2,
        top: screenY - item.height,
        bottom: screenY,
        wasVisible: object.visible && item.rise === 0,
        priority: this.priority(item, selected, hovered),
      })
    }

    for (const item of this.items) {
      // Pas encore mesuré : affiché au moins une fois, puis placé à l'image suivante
      item.object.visible = this.visible && item.width === 0
      item.rise = 0
    }
    let path = ''
    if (this.visible) {
      for (const [i, rise] of placeLabels(candidates)) {
        const { item, screenX, screenY } = candidates[i]
        item.object.visible = true
        item.rise = rise
        // center est une fraction de la hauteur du nom, comptée depuis le haut
        item.object.center.y = 1 + rise / item.height
        if (rise > 0) path += `M${screenX.toFixed(1)} ${screenY.toFixed(1)}v${(-rise).toFixed(1)}`
      }
    }
    if (path !== this.drawn) {
      this.leaderPath.setAttribute('d', path)
      this.drawn = path
    }
  }

  priority({ body, rise }, selected, hovered) {
    if (body === selected) return SELECTED_PRIORITY
    // Un nom décalé garde sa priorité : sinon il redescendrait, donc fuirait la souris qui le survole
    if (body === hovered && rise === 0) return HOVERED_PRIORITY
    return body.radius
  }

  destroy() {
    for (const { object, element } of this.items) {
      this.scene.remove(object)
      element.remove()
    }
    this.leaders.remove()
  }
}
