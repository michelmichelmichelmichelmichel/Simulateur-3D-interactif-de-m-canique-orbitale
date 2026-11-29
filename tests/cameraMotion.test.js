import { describe, it, expect } from 'vitest'
import { CameraTransition, TRANSITION_MS, ease, overviewDistance, raiseElevation, Recentering, RECENTER_MS } from '../src/Experience/Utils/cameraMotion.js'
import { SCALE_MODES, sceneDistance } from '../src/Experience/World/scale.js'

const start = { target: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 60, z: 80 } }
const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

describe('CameraTransition', () => {
  it('dure entre 0,5 et 1,5 s', () => {
    expect(TRANSITION_MS).toBeGreaterThanOrEqual(500)
    expect(TRANSITION_MS).toBeLessThanOrEqual(1500)
  })

  it('part de la vue actuelle et arrive à la distance demandée, sous le même angle', () => {
    const body = { x: 10, y: 1, z: -5 }
    const transition = new CameraTransition({ ...start, destination: () => body, distance: 4 })
    const first = transition.update(0)
    expect(distanceBetween(first.position, start.offset)).toBeCloseTo(0, 10)
    expect(first.done).toBe(false)
    const last = transition.update(TRANSITION_MS)
    expect(last.done).toBe(true)
    expect(last.target).toEqual(body)
    expect(distanceBetween(last.position, body)).toBeCloseTo(4, 10)
    expect((last.position.y - body.y) / (last.position.z - body.z)).toBeCloseTo(60 / 80, 10)
  })

  it('arrive sur un corps qui se déplace pendant la transition', () => {
    const body = { x: 10, y: 0, z: 0 }
    const transition = new CameraTransition({ ...start, destination: () => body, distance: 4 })
    let state
    for (let i = 0; i < 100; i++) {
      body.x += 0.3
      body.z -= 0.2
      state = transition.update(16)
      if (state.done) break
    }
    expect(state.done).toBe(true)
    expect(distanceBetween(state.target, body)).toBeCloseTo(0, 10)
    expect(distanceBetween(state.position, body)).toBeCloseTo(4, 10)
  })

  it('est immédiate si la durée est nulle (animations réduites)', () => {
    const transition = new CameraTransition({ ...start, destination: () => ({ x: 1, y: 2, z: 3 }), distance: 4, duration: 0 })
    expect(transition.update(0).done).toBe(true)
  })

  it('se rapproche sans à-coup ni retour en arrière', () => {
    const transition = new CameraTransition({ ...start, destination: () => start.target, distance: 4 })
    let previous = Infinity
    for (let i = 0; i <= 20; i++) {
      const { position } = transition.update(i === 0 ? 0 : TRANSITION_MS / 20)
      const distance = distanceBetween(position, start.target)
      expect(distance).toBeLessThan(previous)
      previous = distance
    }
    expect(ease(0)).toBe(0)
    expect(ease(0.5)).toBe(0.5)
    expect(ease(1)).toBe(1)
  })
})

describe('Recentrage après une transition interrompue', () => {
  it('part du point visé, sans saut, et arrive sur le corps même s’il se déplace', () => {
    const body = { x: 30, y: 0, z: -4 }
    const recentering = new Recentering({ x: 5, y: 1, z: 0 }, () => body)
    expect(recentering.update(0).target).toEqual({ x: 5, y: 1, z: 0 })
    body.x += 3
    const { target, done } = recentering.update(RECENTER_MS)
    expect(done).toBe(true)
    expect(distanceBetween(target, body)).toBeCloseTo(0, 10)
  })
})

describe('Hauteur minimale de la caméra (suivi de la Lune)', () => {
  const elevation = ({ x, y, z }) => (Math.atan2(y, Math.hypot(x, z)) * 180) / Math.PI

  it('relève une direction trop basse sans changer son azimut ni sa longueur', () => {
    for (const low of [{ x: 0.6, y: 0, z: 0.8 }, { x: -0.48, y: -0.6, z: 0.64 }, { x: 0, y: -1, z: 0 }]) {
      const raised = raiseElevation(low, 50)
      expect(elevation(raised)).toBeCloseTo(50, 8)
      expect(Math.hypot(raised.x, raised.y, raised.z)).toBeCloseTo(1, 10)
      expect(raised.x * low.z).toBeCloseTo(raised.z * low.x, 10)
    }
  })

  it('ne change pas une direction assez haute', () => {
    const high = { x: 0, y: 0.8, z: 0.6 }
    expect(raiseElevation(high, 50)).toEqual(high)
  })

  it('la transition arrive à cette hauteur, à la distance demandée', () => {
    const transition = new CameraTransition({
      target: { x: 0, y: 0, z: 0 },
      offset: { x: 0, y: 1, z: 10 },
      destination: () => ({ x: 5, y: 0, z: 0 }),
      distance: 2.6,
      minElevation: 50,
    })
    const { position } = transition.update(TRANSITION_MS)
    const offset = { x: position.x - 5, y: position.y, z: position.z }
    expect(elevation(offset)).toBeCloseTo(50, 8)
    expect(Math.hypot(offset.x, offset.y, offset.z)).toBeCloseTo(2.6, 10)
  })
})

describe('overviewDistance', () => {
  const FOV = 45
  const MAX_DISTANCE = 2400 // Camera.js : controls.maxDistance
  const cases = Object.keys(SCALE_MODES).flatMap((mode) =>
    [16 / 9, 1, 360 / 640].map((aspect) => ({ mode, aspect })),
  )

  it.each(cases)('mode $mode, écran $aspect : tout le système tient à l’écran', ({ mode, aspect }) => {
    const radius = sceneDistance(30.33, 7, { mode, exponent: 1 })
    const distance = overviewDistance(radius, FOV, aspect)
    const halfVertical = (FOV / 2) * (Math.PI / 180)
    const halfHorizontal = Math.atan(Math.tan(halfVertical) * aspect)
    // Rayon angulaire d'une sphère vue à cette distance
    expect(Math.asin(radius / distance)).toBeLessThan(Math.min(halfVertical, halfHorizontal))
    expect(distance).toBeLessThan(MAX_DISTANCE)
  })
})
