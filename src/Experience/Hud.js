import Experience from './Experience.js'

/** Fiche HTML du corps sélectionné (la date est dans UI/TimeBar.js). */
export default class Hud {
  constructor() {
    this.experience = new Experience()
    this.infoElement = document.querySelector('.info')
  }

  update() {
    const body = this.experience.selection?.selected
    this.infoElement.classList.toggle('hidden', !body)
    if (body) {
      const lines = [body.label, ...body.getInfo(), 'Échap ou clic dans le vide pour libérer la caméra']
      const html = lines.map((line, i) => (i === 0 ? `<strong>${line}</strong>` : `<p>${line}</p>`)).join('')
      if (this.infoElement.innerHTML !== html) this.infoElement.innerHTML = html
    }
  }
}
