import Experience from '../Experience.js'

/**
 * Écran de chargement (EF14.5). Une texture introuvable, ou qui ne répond pas,
 * compte comme chargée (Utils/Resources.js) : elle ne bloque donc pas l'écran.
 */
export default class Loading {
  constructor() {
    this.element = document.querySelector('.loading')
    this.bar = this.element.querySelector('progress')
    this.text = this.element.querySelector('p')

    const { resources } = new Experience()
    resources.on('progress', (ratio) => {
      this.bar.value = ratio
      this.text.textContent = `Chargement des textures : ${Math.round(ratio * 100)} %`
    })
    resources.on('ready', () => {
      this.element.classList.add('done')
      // Retiré de la page après le fondu (0,5 s dans style.css)
      this.timer = setTimeout(() => this.element.remove(), 600)
    })
  }

  destroy() {
    clearTimeout(this.timer)
  }
}
