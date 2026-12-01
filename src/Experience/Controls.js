import GUI from 'lil-gui'
import Experience from './Experience.js'
import { SPEEDS } from './Utils/SimulationClock.js'
import { formatDateInput, parseDateInput } from './Utils/dateInput.js'
import { SCALE_MODES } from './World/scale.js'

/**
 * Panneau de réglages (lil-gui), fermé par défaut :
 * - « Temps » : vitesse, sens, pause, saut à une date (aussi dans la barre de temps) ;
 * - « Échelle » : mode d'affichage des distances ;
 * - « Affichage » : noms des corps, rotation des planètes sur elles-mêmes.
 */
export default class Controls {
  constructor() {
    this.experience = new Experience()
    this.clock = this.experience.clock
    this.scale = this.experience.scale

    this.gui = new GUI({ title: 'Réglages', width: 340 })
    this.setTimeFolder()
    this.setScaleFolder()
    this.setDisplayFolder()
    this.gui.close()
  }

  setTimeFolder() {
    const folder = this.gui.addFolder('Temps')
    const params = {
      goTo: formatDateInput(this.clock.date),
      today: () => this.clock.setDate(new Date()),
    }

    // listen() : affiche aussi les changements venus de la barre de temps ou du clavier
    folder.add(this.clock, 'daysPerSecond', SPEEDS).name('Vitesse').listen()
    folder.add(this.clock, 'reversed').name('Remonter le temps').listen()
    folder.add(this.clock, 'paused').name('Pause (espace)').listen()
    folder
      .add(params, 'goTo')
      .name('Aller au (AAAA-MM-JJ)')
      .onFinishChange((value) => {
        const date = parseDateInput(value)
        if (date) this.clock.setDate(date)
      })
    folder.add(params, 'today').name("Revenir à aujourd'hui")
  }

  setScaleFolder() {
    const folder = this.gui.addFolder('Échelle des distances')
    // lil-gui accepte un objet { libellé affiché: valeur }
    const modes = Object.fromEntries(Object.entries(SCALE_MODES).map(([key, mode]) => [mode.label, key]))

    folder
      .add(this.scale, 'mode', modes)
      .name('Mode')
      .onChange((mode) => {
        this.exponentController.show(mode === 'power')
        this.applyScale()
      })

    // L'exposant n'apparaît qu'en mode « Personnalisée »
    this.exponentController = folder
      .add(this.scale, 'exponent', 0.2, 1, 0.01)
      .name('Exposant p')
      .onChange(() => this.applyScale())
      .show(this.scale.mode === 'power')
  }

  setDisplayFolder() {
    const folder = this.gui.addFolder('Affichage')
    const display = this.experience.display
    folder
      .add(display, 'labels')
      .name('Noms des planètes')
      // Le monde n'existe qu'une fois les textures chargées
      .onChange((visible) => this.experience.world.labels?.setVisible(visible))
    // Lue à chaque image par Planet.update
    folder.add(display, 'rotation').name('Rotation des planètes')
  }

  applyScale() {
    const { world, selection, camera } = this.experience
    world.applyScale()
    // Si une planète est suivie, la caméra suit son déplacement ; sinon on recadre tout le système
    if (!selection.selected) camera.frame(world.systemRadius)
  }

  destroy() {
    this.gui.destroy()
  }
}
