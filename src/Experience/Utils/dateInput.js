/**
 * Lecture et écriture des dates au format AAAA-MM-JJ (champ calendrier HTML et lil-gui).
 * Toutes les dates sont en UTC, comme l'horloge de simulation.
 */

/** Renvoie la date à 0 h UTC, ou null si le texte est vide, mal formé ou impossible (30 février). */
export function parseDateInput(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim())
  if (!match) return null
  const date = new Date(`${match[0]}T00:00:00Z`)
  // JavaScript reporte certains jours impossibles au mois suivant : on vérifie l'aller-retour
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== match[0]) return null
  return date
}

/** Texte AAAA-MM-JJ, ou '' si l'année ne tient pas sur quatre chiffres. */
export function formatDateInput(date) {
  const year = date.getUTCFullYear()
  return year >= 0 && year <= 9999 ? date.toISOString().slice(0, 10) : ''
}
