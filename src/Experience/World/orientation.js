import * as THREE from 'three'
import { poleFrame, rotationAngles, rotationPeriodHours } from '../../physics/rotation.js'
import { eclipticMatrixToScene } from './scale.js'

const matrix = new THREE.Matrix4()

/** Oriente un groupe selon l'axe du corps (axe y local = pôle nord UAI). */
export function orientAxis(group, key, jd) {
  const [a, b, c, d, e, f, g, h, i] = eclipticMatrixToScene(poleFrame(key, jd))
  matrix.set(a, b, c, 0, d, e, f, 0, g, h, i, 0, 0, 0, 0, 1)
  group.quaternion.setFromRotationMatrix(matrix)
}

/** Rotation propre autour de l'axe, à appliquer à la sphère dans son groupe orienté. */
export function spinAngle(key, jd) {
  return rotationAngles(key, jd).W % (2 * Math.PI)
}

/** Période de rotation en texte, par exemple « 23 h 56 min » ou « 27.3 jours ». */
export function rotationPeriodText(key) {
  const hours = rotationPeriodHours(key)
  const period =
    Math.abs(hours) > 48
      ? `${(Math.abs(hours) / 24).toFixed(1)} jours`
      : `${Math.floor(Math.abs(hours))} h ${String(Math.round((Math.abs(hours) % 1) * 60)).padStart(2, '0')} min`
  return `${period}${hours < 0 ? ' (rétrograde)' : ''}`
}
