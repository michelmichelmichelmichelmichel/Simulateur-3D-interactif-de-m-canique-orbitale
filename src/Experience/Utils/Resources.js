import * as THREE from 'three'
import EventEmitter from './EventEmitter.js'

/**
 * Durée sans recevoir un seul octet, toutes ressources confondues, au bout de laquelle on
 * renonce à celles qui manquent. Une connexion lente mais active n'est donc jamais coupée.
 */
export const STALL_MS = 10_000

/**
 * Charge toutes les ressources déclarées dans sources.js ; émet 'ready' quand tout est chargé.
 * Les ressources sont ensuite accessibles par leur nom : resources.items.earthTexture
 * Une ressource introuvable ou qui ne répond pas vaut null et ne bloque pas l'application.
 */
export default class Resources extends EventEmitter {
  constructor(sources) {
    super()
    this.sources = sources
    this.items = {}
    this.loaded = 0
    this.loaders = { texture: new THREE.TextureLoader() }
    this.aborter = new AbortController()
    this.destroyed = false

    // Émission différée : laisse aux autres classes le temps de s'abonner à 'ready'
    queueMicrotask(() => this.startLoading())
  }

  startLoading() {
    if (this.sources.length === 0) {
      this.trigger('ready')
      return
    }
    this.restartStallTimer()
    for (const source of this.sources) this.load(source)
  }

  restartStallTimer() {
    clearTimeout(this.stallTimer)
    if (this.destroyed) return
    this.stallTimer = setTimeout(() => this.aborter.abort(), STALL_MS)
  }

  /**
   * Télécharge avec fetch plutôt qu'avec TextureLoader seul : il permet de savoir si des
   * octets arrivent encore, et d'abandonner une requête restée sans réponse.
   */
  async load(source) {
    let file = null
    try {
      const blob = await this.download(source.path)
      const url = URL.createObjectURL(blob)
      try {
        file = await this.loaders[source.type].loadAsync(url)
      } finally {
        URL.revokeObjectURL(url)
      }
    } catch {
      if (this.destroyed) return
      // Le matériau garde sa couleur unie
      console.warn(`Ressource introuvable : ${source.path}`)
    }
    this.sourceLoaded(source, file)
  }

  async download(path) {
    const response = await fetch(path, { signal: this.aborter.signal })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const reader = response.body.getReader()
    const chunks = []
    for (;;) {
      const { done, value } = await reader.read()
      this.restartStallTimer()
      if (done) return new Blob(chunks, { type: response.headers.get('content-type') ?? '' })
      chunks.push(value)
    }
  }

  sourceLoaded(source, file) {
    // Application fermée pendant le chargement
    if (this.destroyed) {
      file?.dispose()
      return
    }
    if (file && source.type === 'texture') file.colorSpace = THREE.SRGBColorSpace
    this.items[source.name] = file
    this.loaded++
    this.trigger('progress', this.loaded / this.sources.length)
    if (this.loaded === this.sources.length) {
      clearTimeout(this.stallTimer)
      this.trigger('ready')
    }
  }

  destroy() {
    this.destroyed = true
    clearTimeout(this.stallTimer)
    this.aborter.abort()
  }
}
