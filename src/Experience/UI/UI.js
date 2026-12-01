import Experience from '../Experience.js'
import TimeBar from './TimeBar.js'
import BodyList from './BodyList.js'
import { SHORTCUTS, findShortcut, elementUsesKey } from './shortcuts.js'

/**
 * Interface principale (EF13) : barre de temps, liste des corps, barre d'outils, aide et
 * raccourcis clavier. Le HTML est dans index.html ; le panneau lil-gui (Controls.js)
 * reste disponible pour les réglages.
 */
export default class UI {
  constructor() {
    this.experience = new Experience()
    this.clock = this.experience.clock
    this.selection = this.experience.selection
    this.root = document.querySelector('.ui')
    this.help = document.querySelector('.help')
    this.listeners = new AbortController()
    const { signal } = this.listeners

    this.timeBar = new TimeBar(signal)
    this.bodyList = new BodyList(signal)

    const on = (selector, action) =>
      document.querySelector(selector).addEventListener('click', () => this.run(action), { signal })
    on('.ui-overview', 'overview')
    on('.ui-help', 'help')

    this.fillHelp()
    this.setKeyboard(signal)
    this.setFocusRelease(signal)

    // Petit écran : la liste et le panneau lil-gui ne sont jamais ouverts en même temps
    this.gui = this.experience.controls.gui
    this.gui.onOpenClose((gui) => {
      if (gui !== this.gui) return
      document.body.classList.toggle('panel-open', !gui._closed)
      if (!gui._closed) this.bodyList.setOpen(false)
    })

    // Hauteur réelle de la barre de temps, dont dépend la place des autres panneaux (style.css)
    this.resizeObserver = new ResizeObserver(([entry]) => {
      const height = entry.target.offsetHeight
      document.documentElement.style.setProperty('--time-bar-height', `${height}px`)
    })
    this.resizeObserver.observe(this.timeBar.element)
  }

  fillHelp() {
    const list = this.help.querySelector('dl')
    for (const { keys, label } of SHORTCUTS) {
      const term = document.createElement('dt')
      const key = document.createElement('kbd')
      key.textContent = keys
      term.append(key)
      const description = document.createElement('dd')
      description.textContent = label
      list.append(term, description)
    }
  }

  setKeyboard(signal) {
    window.addEventListener(
      'keydown',
      (event) => {
        // L'aide ouverte gère elle-même Échap et Tab
        if (this.help.open) return
        const shortcut = findShortcut(event)
        if (!shortcut || elementUsesKey(event.target.tagName, event.code)) return
        event.preventDefault()
        // Touche maintenue : seul le changement de vitesse se répète
        if (event.repeat && !['slower', 'faster'].includes(shortcut.action)) return
        this.run(shortcut.action, shortcut.index)
      },
      { signal },
    )
  }

  /**
   * Après un clic de souris ou un toucher, on rend le focus à la page : sinon Espace
   * rejouerait le bouton cliqué au lieu de mettre en pause. Au clavier, le focus reste.
   */
  setFocusRelease(signal) {
    let usesPointer = false
    window.addEventListener('pointerdown', () => (usesPointer = true), { signal, capture: true })
    window.addEventListener('keydown', () => (usesPointer = false), { signal, capture: true })
    const release = (event) => {
      if (usesPointer && !this.help.open && event.target.matches('button, select, input:not([type=text])')) {
        event.target.blur()
      }
    }
    document.addEventListener('change', release, { signal })
    document.addEventListener(
      'click',
      (event) => {
        const button = event.target.closest('button, summary')
        // detail vaut 0 quand le bouton est activé au clavier
        if (button && event.detail > 0 && !this.help.open) button.blur()
      },
      { signal },
    )
  }

  /** Exécute une action, qu'elle vienne d'un bouton ou du clavier. */
  run(action, index) {
    const { clock, selection } = this
    if (action === 'pause') clock.paused = !clock.paused
    else if (action === 'reverse') clock.reversed = !clock.reversed
    else if (action === 'slower') clock.stepSpeed(-1)
    else if (action === 'faster') clock.stepSpeed(1)
    else if (action === 'today') clock.setDate(new Date())
    else if (action === 'overview') selection.overview()
    else if (action === 'hide') this.setHidden(!this.hidden)
    else if (action === 'release') {
      // Échap fait d'abord revenir l'interface, pour ne pas rester bloqué sans elle
      if (this.hidden) this.setHidden(false)
      else selection.select(null)
    }
    else if (action === 'help') this.help.showModal()
    else if (action === 'moon') {
      if (this.experience.world.ready) selection.select(this.experience.world.moon)
    } else if (action === 'body') {
      const body = this.experience.world.bodies[index]
      if (body) selection.select(body)
    }
  }

  get hidden() {
    return document.body.classList.contains('ui-hidden')
  }

  /** Masque tout sauf la scène (EF14.6). Les raccourcis restent actifs. */
  setHidden(hidden) {
    document.body.classList.toggle('ui-hidden', hidden)
    // Un élément masqué n'émet pas la fin du survol
    if (hidden) this.selection.hover(null)
  }

  update() {
    this.timeBar.update()
    this.bodyList.update()
  }

  destroy() {
    this.listeners.abort()
    this.resizeObserver.disconnect()
  }
}
