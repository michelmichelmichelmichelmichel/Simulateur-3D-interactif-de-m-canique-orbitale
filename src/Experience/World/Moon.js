import * as THREE from 'three'
import Experience from '../Experience.js'
import {
  moonHeliocentric,
  moonOrbitPath,
  moonPhase,
  moonPhaseName,
  moonPosition,
} from '../../physics/moon.js'
import { axialTilt } from '../../physics/rotation.js'
import { MOON_RADIUS, moonToScene, sunDirection } from './scale.js'
import { orientAxis, rotationPeriodText, spinAngle } from './orientation.js'
import { ORBIT_HIGHLIGHT_OPACITY, ORBIT_OPACITY } from './Planet.js'
import vertexShader from './shaders/earth.vert.glsl?raw'
import fragmentShader from './shaders/moon.frag.glsl?raw'

const KEY = 'moon'
const ORBIT_SEGMENTS = 128
// L'orbite lunaire tourne vite (nœuds : 19°/an) : on la recalcule souvent, par jours simulés
const ORBIT_REFRESH_DAYS = 2
// Faible lumière sur la face nocturne, pour la deviner (comme l'AmbientLight des planètes)
const NIGHT_LIGHT = 0.025

/** La Lune : même interface que Planet (sélection, nom, fiche), mais position relative à la Terre. */
export default class Moon {
  /** @param {import('./Earth.js').default} earth la Terre, déjà mise à jour à la date jd */
  constructor(data, earth, jd) {
    this.experience = new Experience()
    this.scene = this.experience.scene
    this.parent = earth
    this.label = data.label
    this.color = data.color
    this.radius = MOON_RADIUS
    // Plus près que pour une planète (EF15.7), mais assez loin pour ne pas être dans la Terre
    this.viewDistance = 2.6
    // Caméra au-dessus du plan de l'orbite : sinon la Terre cacherait souvent la Lune
    this.viewElevation = 50

    this.group = new THREE.Group()
    this.position = this.group.position
    this.scene.add(this.group)

    this.sunDirection = { value: new THREE.Vector3(1, 0, 0) }
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(this.radius, 48, 24), this.createMaterial(data))
    this.mesh.userData.body = this
    this.group.add(this.mesh)

    const orbitGeometry = new THREE.BufferGeometry()
    orbitGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array((ORBIT_SEGMENTS + 1) * 3), 3),
    )
    this.orbit = new THREE.Line(
      orbitGeometry,
      new THREE.LineBasicMaterial({ color: data.color, transparent: true, opacity: ORBIT_OPACITY }),
    )
    this.scene.add(this.orbit)

    this.updateOrbit(jd)
    this.update(jd)
  }

  createMaterial(data) {
    const texture = this.experience.resources.items[data.texture]
    // Texture manquante : couleur unie
    if (!texture) return new THREE.MeshStandardMaterial({ color: data.color, roughness: 1, metalness: 0 })
    return new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: texture },
        uSunDirection: this.sunDirection,
        uAmbient: { value: NIGHT_LIGHT },
      },
      vertexShader,
      fragmentShader,
    })
  }

  /** Points de l'orbite par rapport à la Terre ; le tracé suit ensuite la Terre. */
  updateOrbit(jd) {
    const attribute = this.orbit.geometry.attributes.position
    moonOrbitPath(jd, ORBIT_SEGMENTS).forEach((point, i) => {
      const p = moonToScene(point)
      attribute.setXYZ(i, p.x, p.y, p.z)
    })
    attribute.needsUpdate = true
    this.orbit.geometry.computeBoundingSphere()
    this.orbitJd = jd
  }

  /** À appeler après la mise à jour de la Terre. */
  update(jd) {
    this.jd = jd
    this.geocentric = moonPosition(jd)
    const offset = moonToScene(this.geocentric)
    this.position.copy(this.parent.position).add(offset)

    // Toujours appliquée, même avec l'option « Rotation des planètes » désactivée : sinon
    // la Lune ne montrerait plus la même face à la Terre
    orientAxis(this.group, KEY, jd)
    this.mesh.rotation.y = spinAngle(KEY, jd)

    const { x, y, z } = moonHeliocentric(jd)
    const sun = sunDirection({ x, y: z, z: -y }) // écliptique → scène
    this.sunDirection.value.set(sun.x, sun.y, sun.z)

    this.orbit.position.copy(this.parent.position)
    if (Math.abs(jd - this.orbitJd) > ORBIT_REFRESH_DAYS) this.updateOrbit(jd)
  }

  applyScale(jd) {
    this.update(jd)
  }

  setHighlighted(highlighted) {
    this.orbit.material.opacity = highlighted ? ORBIT_HIGHLIGHT_OPACITY : ORBIT_OPACITY
  }

  getInfo() {
    const { x, y, z } = this.geocentric
    const phase = moonPhase(this.jd)
    return [
      `Distance à la Terre : ${Math.round(Math.hypot(x, y, z)).toLocaleString('fr-FR')} km`,
      `Phase : ${moonPhaseName(phase)} (${Math.round(phase.fraction * 100)} % éclairée)`,
      `Rotation sidérale : ${rotationPeriodText(KEY)}`,
      `Inclinaison de l'axe : ${axialTilt(KEY, this.jd).toFixed(1)}°`,
    ]
  }

  destroy() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.orbit.geometry.dispose()
    this.orbit.material.dispose()
  }
}
