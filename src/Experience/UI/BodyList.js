import Experience from '../Experience.js'

/**
 * Liste des corps (EF13.3) : construite à partir de world.bodies, la Lune y figure
 * sous la Terre. Sur petit écran, le bouton « Corps » l'ouvre et la ferme.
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
    const { bodies } = this.experience.world
    // Un satellite est placé juste après sa planète
    const ordered = bodies
      .filter((body) => !body.parent)
      .flatMap((body) => [body, ...bodies.filter((other) => other.parent === body)])
    this.items = ordered.map((body) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = body.parent ? 'body-button satellite' : 'body-button'
      button.style.setProperty('--body-color', body.color)
      button.textContent = body.label
      button.addEventListener('click', () => {
        this.selection.select(body)
        this.setOpen(false)
      })
      // Survol à la souris ou focus au clavier : le corps est mis en évidence dans la scène
      button.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'touch') this.selection.hover(body)
      })
      button.addEventListener('focus', () => {
        if (button.matches(':focus-visible')) this.selection.hover(body)
      })
      for (const type of ['pointerleave', 'blur']) {
        button.addEventListener(type, () => this.selection.unhover(body))
      }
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
    // Une liste masquée n'émet pas la fin du survol
    if (!open && this.toggleButton.offsetParent) this.selection.hover(null)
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
