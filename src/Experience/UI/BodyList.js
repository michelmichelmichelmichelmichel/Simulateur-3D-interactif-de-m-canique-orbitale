import Experience from '../Experience.js'

/**
 * Liste des corps (EF13.3) : construite à partir de world.bodies, elle contiendra la Lune
 * dès que celle-ci existera. Sur petit écran, le bouton « Corps » l'ouvre et la ferme.
 */
export default class BodyList {
  constructor(signal) {
    this.experience = new Experience()
    this.selection = this.experience.selection
    this.element = document.querySelector('.bodies')
    this.toggleButton = document.querySelector('.ui-bodies')
    this.items = []

    this.toggleButton.addEventListener(
      'click',
      () => {
        const open = !this.element.classList.contains('open')
        this.setOpen(open)
        if (open) this.experience.controls.gui.close()
      },
      { signal },
    )

    this.experience.resources.on('ready', () => this.fill())
  }

  fill() {
    this.items = this.experience.world.bodies.map((body) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'body-button'
      button.style.setProperty('--body-color', body.color)
      button.textContent = body.label
      button.addEventListener('click', () => {
        this.selection.select(body)
        this.setOpen(false)
      })
      const item = document.createElement('li')
      item.append(button)
      this.element.append(item)
      return { body, button }
    })
  }

  /** Sans effet sur grand écran, où la liste est toujours visible. */
  setOpen(open) {
    // Ne pas perdre le focus clavier dans une liste qu'on masque
    if (!open && this.toggleButton.offsetParent && this.element.contains(document.activeElement)) {
      this.toggleButton.focus()
    }
    this.element.classList.toggle('open', open)
    this.toggleButton.setAttribute('aria-expanded', String(open))
  }

  update() {
    for (const { body, button } of this.items) {
      const current = String(this.selection.selected === body)
      if (button.getAttribute('aria-current') !== current) button.setAttribute('aria-current', current)
    }
  }
}
