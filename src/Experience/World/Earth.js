import * as THREE from 'three'
import Planet from './Planet.js'
import { ATMOSPHERE_RADIUS_RATIO, sunDirection } from './scale.js'
import earthVertexShader from './shaders/earth.vert.glsl?raw'
import earthFragmentShader from './shaders/earth.frag.glsl?raw'
import atmosphereFragmentShader from './shaders/atmosphere.frag.glsl?raw'

// Fin du crépuscule nautique : Soleil à 12° sous l'horizon
// (définition de l'US Naval Observatory)
const TWILIGHT_DEGREES = 12
// L'épaisseur de l'atmosphère (scale.js) est exagérée pour être visible : l'air s'étend en
// réalité sur ≈ 100 km, soit 1,6 % du rayon terrestre (ligne de Kármán)
const ATMOSPHERE_COLOR = '#5aa9ff'

/**
 * Terre avec face de jour, lumières des villes côté nuit et atmosphère.
 * Principe des shaders : leçon « Earth Shaders » de Three.js Journey
 * (jour/nuit selon l'angle avec le Soleil, Fresnel, halo en faces arrière).
 */
export default class Earth extends Planet {
  constructor(key, index, data, jd) {
    super(key, index, data, jd)
    this.createAtmosphere()
  }

  /** Uniforms communs à la surface et au halo (appelé par le constructeur de Planet). */
  createMaterial(data) {
    this.sharedUniforms = {
      uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
      uAtmosphereColor: { value: new THREE.Color(ATMOSPHERE_COLOR) },
      uTwilightSin: { value: Math.sin(THREE.MathUtils.degToRad(TWILIGHT_DEGREES)) },
    }

    const { items } = this.experience.resources
    const day = items[data.texture]
    const night = items[data.nightTexture]
    // Texture manquante : on garde le matériau standard des autres planètes
    if (!day || !night) return super.createMaterial(data)

    return new THREE.ShaderMaterial({
      uniforms: {
        ...this.sharedUniforms,
        uDayTexture: { value: day },
        uNightTexture: { value: night },
      },
      vertexShader: earthVertexShader,
      fragmentShader: earthFragmentShader,
    })
  }

  createAtmosphere() {
    const atmosphereRadius = this.radius * ATMOSPHERE_RADIUS_RATIO
    this.atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(atmosphereRadius, 64, 32),
      new THREE.ShaderMaterial({
        uniforms: {
          ...this.sharedUniforms,
          // Même objet que la position de la planète : suit ses déplacements
          uCenter: { value: this.position },
          uPlanetRadius: { value: this.radius },
          uAtmosphereRadius: { value: atmosphereRadius },
        },
        vertexShader: earthVertexShader,
        fragmentShader: atmosphereFragmentShader,
        // Faces arrière : la Terre cache le halo, sauf autour de son disque
        side: THREE.BackSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    this.group.add(this.atmosphere)
  }

  update(jd) {
    super.update(jd)
    const { x, y, z } = sunDirection(this.position)
    this.sharedUniforms.uSunDirection.value.set(x, y, z)
  }

  destroy() {
    super.destroy()
    this.atmosphere.geometry.dispose()
    this.atmosphere.material.dispose()
  }
}
