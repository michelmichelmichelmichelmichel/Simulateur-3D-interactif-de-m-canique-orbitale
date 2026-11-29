import Experience from './Experience.js'

/** Fiche HTML du corps sélectionné (la date est dans UI/TimeBar.js). */
export default class Hud {
  constructor() {
    this.experience = new Experience()
    this.infoElement = document.querySelector('.info')
    this.shown = ''
  }

  update() {
    const body = this.experience.selection?.selected
    this.infoElement.classList.toggle('hidden', !body)
    if (!body) return

    const lines = [body.label, ...body.getInfo(), 'Échap ou clic dans le vide pour libérer la caméra']
    // N'écrit dans la page que si le texte change
    const text = lines.join('\n')
    if (text === this.shown) return
    this.shown = text
    // textContent, jamais innerHTML : un texte contenant du HTML est affiché, pas exécuté (XSS)
    this.infoElement.replaceChildren(
      ...lines.map((line, i) => {
        const element = document.createElement(i === 0 ? 'strong' : 'p')
        element.textContent = line
        return element
      }),
    )
  }
}
