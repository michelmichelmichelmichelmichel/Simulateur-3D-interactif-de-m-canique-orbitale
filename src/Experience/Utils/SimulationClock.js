import { julianDate, dateFromJulian } from '../../physics/kepler.js'

/** Vitesses proposées, en jours simulés par seconde réelle. */
export const SPEEDS = {
  'Temps réel': 1 / 86400,
  '1 heure / s': 1 / 24,
  '1 jour / s': 1,
  '1 semaine / s': 7,
  '1 mois / s': 30,
  '1 an / s': 365.25,
}

/** Intervalle de validité des éléments orbitaux de Standish (table 1). */
export const VALID_RANGE = {
  start: julianDate(new Date('1800-01-01T00:00:00Z')),
  end: julianDate(new Date('2050-12-31T23:59:59Z')),
}

// Une image lente compte en entier : la date avance de v·t quelle que soit la fluidité (EF3).
// Au-delà d'une seconde sans image, on considère que l'onglet était en arrière-plan : le temps
// simulé reprend où il en était (avec l'avance d'une image ordinaire) au lieu de sauter.
const INTERRUPTION_MS = 1000
const RESUME_MS = 100

/**
 * Temps simulé (date julienne), distinct du temps réel de rendu (Utils/Time).
 * Sans dépendance au navigateur : testable avec Vitest.
 */
export default class SimulationClock {
  constructor(date = new Date()) {
    this.setDate(date)
    this.daysPerSecond = SPEEDS['1 jour / s']
    this.paused = false
    this.reversed = false
  }

  /**
   * Avance le temps simulé de deltaMs millisecondes réelles.
   *
   * Une date julienne (≈ 2,46 millions de jours) n'est connue qu'à 2⁻³¹ jour, soit 40 µs :
   * en temps réel à 144 images/s, arrondir chaque image de 6,9 ms à ce pas fait dériver
   * l'horloge de 0,23 %. La sommation compensée (W. Kahan, « Further remarks on reducing
   * truncation errors », CACM 8(1), 1965) reporte l'arrondi sur l'image suivante.
   */
  update(deltaMs) {
    if (this.paused) return
    const seconds = (deltaMs > INTERRUPTION_MS ? RESUME_MS : deltaMs) / 1000
    const step = seconds * this.daysPerSecond * (this.reversed ? -1 : 1) + this.remainder
    const next = this.jd + step
    this.remainder = step - (next - this.jd)
    this.jd = next
  }

  /** Passe à la vitesse proposée suivante (+1) ou précédente (-1), sans dépasser les extrêmes. */
  stepSpeed(step) {
    const speeds = Object.values(SPEEDS)
    const index = speeds.indexOf(this.daysPerSecond) + step
    this.daysPerSecond = speeds[Math.min(speeds.length - 1, Math.max(0, index))]
  }

  setDate(date) {
    this.jd = julianDate(date)
    // Part de l'avance trop petite pour tenir dans jd, reportée à l'image suivante
    this.remainder = 0
  }

  get date() {
    return dateFromJulian(this.jd)
  }

  /** Vrai si la date sort de l'intervalle où les éléments orbitaux sont valides. */
  get outOfValidRange() {
    return this.jd < VALID_RANGE.start || this.jd > VALID_RANGE.end
  }
}
