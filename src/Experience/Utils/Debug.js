import GUI from 'lil-gui'

/** Panneau lil-gui, actif uniquement avec #debug dans l'URL. */
export default class Debug {
  constructor() {
    this.active = window.location.hash === '#debug'
    if (this.active) {
      this.ui = new GUI({ title: 'Debug' })
      // Au centre : la liste des corps est à gauche et les réglages à droite
      this.ui.domElement.style.right = 'auto'
      this.ui.domElement.style.left = '40%'
    }
  }

  destroy() {
    this.ui?.destroy()
  }
}
