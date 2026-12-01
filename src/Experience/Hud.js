import Experience from './Experience.js'
import { FACTS } from '../data/factsheet.js'
import { consultedText, orbitLines, physicalLines, sheetSources } from './UI/infoSheet.js'

const SECTIONS = [
  { id: 'live', title: 'En direct', open: true },
  { id: 'presentation', title: 'Présentation', open: true },
  { id: 'physical', title: 'Physique', open: false },
  { id: 'orbit', title: 'Orbite', open: false },
]
// L'orbite et l'axe évoluent lentement : leurs lignes sont refaites une fois par an simulé
const REFRESH_DAYS = 365

/** Élément avec un texte : textContent, jamais innerHTML (un texte n'est jamais exécuté). */
function create(tag, className, text) {
  const element = document.createElement(tag)
  if (className) element.className = className
  if (text) element.textContent = text
  return element
}

/** Lien vers une source : nouvel onglet, sans accès à cette page et sans lui transmettre son adresse. */
function createLink(label, url) {
  const link = create('a', '', label)
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  return link
}

/**
 * Fiche du corps sélectionné (EF16) : sections repliables, bouton de fermeture et sources.
 * La structure est créée une fois ; seuls les textes changent, ce qui garde les sections
 * ouvertes, le défilement et le focus du clavier. Le contenu vient de UI/infoSheet.js.
 */
export default class Hud {
  constructor() {
    this.experience = new Experience()
    this.element = document.querySelector('.info')
    this.body = null

    const header = create('header', 'info-header')
    this.title = create('h2')
    this.closeButton = create('button', 'info-close icon', '×')
    this.closeButton.type = 'button'
    this.closeButton.title = 'Fermer la fiche et libérer la caméra (Échap)'
    this.closeButton.setAttribute('aria-label', 'Fermer la fiche')
    this.closeButton.addEventListener('click', () => this.experience.selection.select(null))
    header.append(this.title, this.closeButton)

    this.content = create('div', 'info-content')
    this.sections = Object.fromEntries(
      SECTIONS.map(({ id, title, open }) => {
        const details = create('details', `info-section info-${id}`)
        details.open = open
        const body = create('div')
        const sources = create('p', 'info-sources')
        details.append(create('summary', '', title), body, sources)
        this.content.append(details)
        return [id, { details, body, sources }]
      }),
    )
    this.element.replaceChildren(header, this.content)
  }

  update() {
    const body = this.experience.selection?.selected
    this.element.classList.toggle('hidden', !body)
    if (!body) return

    const { jd } = this.experience.clock
    if (body !== this.body) this.show(body, jd)
    if (this.title.textContent !== body.label) this.title.textContent = body.label
    if (Math.abs(jd - this.slowJd) > REFRESH_DAYS) this.updateSlow(jd)
    this.setLines('live', body.getInfo())
  }

  /** Change de corps. */
  show(body, jd) {
    this.body = body
    const { presentation, highlights } = FACTS[body.key]
    const list = create('ul')
    list.append(...highlights.map((text) => create('li', '', text)))
    this.sections.presentation.body.replaceChildren(create('p', '', presentation), list)

    for (const [id, sources] of Object.entries(sheetSources(body.key))) {
      const parts = sources.flatMap(({ label, url, consulted }, i) => [
        i > 0 ? ' ; ' : id === 'live' ? 'Calculé à partir de : ' : 'Source : ',
        url ? createLink(label, url) : label,
        consulted ? `, consultée le ${consultedText}` : '',
      ])
      this.sections[id].sources.replaceChildren(...parts)
    }
    this.updateSlow(jd)
    this.content.scrollTop = 0
  }

  updateSlow(jd) {
    this.slowJd = jd
    this.setLines('physical', physicalLines(this.body.key, jd))
    const orbit = orbitLines(this.body.key, jd)
    this.setLines('orbit', orbit)
    this.sections.orbit.details.hidden = orbit.length === 0
  }

  /** N'écrit dans la page que les lignes qui changent. */
  setLines(id, lines) {
    const { body } = this.sections[id]
    while (body.children.length > lines.length) body.lastChild.remove()
    lines.forEach((text, i) => {
      const row = body.children[i] ?? body.appendChild(create('p', 'info-line'))
      if (row.textContent !== text) row.textContent = text
    })
  }
}
