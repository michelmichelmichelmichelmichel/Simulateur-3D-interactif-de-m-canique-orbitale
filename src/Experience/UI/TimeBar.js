import Experience from '../Experience.js'
import { SPEEDS } from '../Utils/SimulationClock.js'
import { formatDateInput, parseDateInput } from '../Utils/dateInput.js'

const dayFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' })
const hourFormat = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'short', timeZone: 'UTC' })

/**
 * Barre de temps (EF13.1, EF13.2). Elle ne garde aucun état : à chaque image, elle relit
 * l'horloge, qui peut aussi être changée par le clavier ou par lil-gui.
 */
export default class TimeBar {
  constructor(signal) {
    this.clock = new Experience().clock
    this.element = document.querySelector('.time-bar')
    const find = (name) => this.element.querySelector(`.time-${name}`)
    this.reverse = find('reverse')
    this.play = find('play')
    this.slower = find('slower')
    this.faster = find('faster')
    this.speed = find('speed')
    this.day = find('day')
    this.hour = find('hour')
    this.date = find('date')
    this.warning = find('warning')

    for (const [label, value] of Object.entries(SPEEDS)) this.speed.add(new Option(label, value))

    const { clock } = this
    const on = (element, type, callback) => element.addEventListener(type, callback, { signal })
    on(this.reverse, 'click', () => (clock.reversed = !clock.reversed))
    on(this.play, 'click', () => (clock.paused = !clock.paused))
    on(this.slower, 'click', () => clock.stepSpeed(-1))
    on(this.faster, 'click', () => clock.stepSpeed(1))
    on(this.speed, 'change', () => (clock.daysPerSecond = Number(this.speed.value)))
    on(find('today'), 'click', () => clock.setDate(new Date()))

    // Un clic n'importe où dans le champ ouvre le calendrier
    on(this.date, 'click', () => {
      try {
        this.date.showPicker()
      } catch {
        // Navigateur sans showPicker : l'icône du champ ouvre quand même le calendrier
      }
    })
    // min (dans le HTML) écarte les années en cours de saisie : 0002, 0020, 0202…
    on(this.date, 'change', () => {
      const date = this.date.validity.valid ? parseDateInput(this.date.value) : null
      if (date) clock.setDate(date)
    })
  }

  /** N'écrit dans la page que ce qui change. */
  set(element, property, value) {
    if (element[property] !== value) element[property] = value
  }

  toggle(button, pressed, label) {
    const text = String(pressed)
    if (button.getAttribute('aria-pressed') !== text) button.setAttribute('aria-pressed', text)
    if (button.title !== label) {
      button.title = label
      button.setAttribute('aria-label', label)
    }
  }

  update() {
    const { clock } = this
    const { date } = clock
    const speeds = Object.values(SPEEDS)
    this.toggle(this.reverse, clock.reversed, clock.reversed ? "Avancer dans le temps" : 'Remonter le temps')
    this.toggle(this.play, clock.paused, clock.paused ? 'Lecture' : 'Pause')
    // Une liste déroulante ouverte garde la sélection en cours de l'utilisateur
    this.set(this.speed, 'value', String(clock.daysPerSecond))
    this.set(this.slower, 'disabled', clock.daysPerSecond <= speeds[0])
    this.set(this.faster, 'disabled', clock.daysPerSecond >= speeds[speeds.length - 1])
    this.set(this.day, 'textContent', dayFormat.format(date))
    this.set(this.hour, 'textContent', `${hourFormat.format(date)} UTC`)
    // Pendant que l'utilisateur choisit une date, on ne change pas le champ sous ses yeux
    if (document.activeElement !== this.date) this.set(this.date, 'value', formatDateInput(date))
    this.set(
      this.warning,
      'textContent',
      clock.outOfValidRange
        ? 'Hors de la période 1800–2050 : les positions sont de moins en moins précises.'
        : '',
    )
  }
}
