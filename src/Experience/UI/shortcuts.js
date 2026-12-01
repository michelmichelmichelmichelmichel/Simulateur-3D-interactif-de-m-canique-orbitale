/**
 * Raccourcis clavier. Cette table sert à la fois à reconnaître les touches et à remplir
 * l'aide : un raccourci ne peut pas exister sans y figurer.
 *
 * Les chiffres utilisent `code` (position de la touche) : sur un clavier AZERTY, les
 * chiffres demandent Maj. Les lettres utilisent `key` (caractère produit).
 */
export const SHORTCUTS = [
  { action: 'pause', codes: ['Space'], keys: 'Espace', label: 'Lecture ou pause' },
  { action: 'slower', codes: ['ArrowLeft'], keys: '←', label: 'Ralentir le temps' },
  { action: 'faster', codes: ['ArrowRight'], keys: '→', label: 'Accélérer le temps' },
  { action: 'reverse', letters: ['r'], keys: 'R', label: 'Inverser le sens du temps' },
  { action: 'today', letters: ['t'], keys: 'T', label: "Revenir à aujourd'hui" },
  { action: 'overview', letters: ['v'], keys: 'V', label: "Vue d'ensemble" },
  { action: 'hide', letters: ['m'], keys: 'M', label: "Masquer ou réafficher l'interface" },
  { action: 'release', codes: ['Escape'], keys: 'Échap', label: "Libérer la caméra, ou réafficher l'interface" },
  {
    action: 'body',
    codes: Array.from({ length: 9 }, (_, i) => `Digit${i}`),
    numpad: Array.from({ length: 9 }, (_, i) => `Numpad${i}`),
    keys: '0 à 8',
    label: 'Suivre le Soleil (0), Mercure (1)… Neptune (8)',
  },
  { action: 'moon', letters: ['l'], keys: 'L', label: 'Suivre la Lune' },
  { action: 'help', letters: ['h'], keys: 'H', label: 'Afficher cette aide' },
]

/**
 * Renvoie { action, index } pour un événement clavier, ou null. `index` : rang du corps.
 * `key` peut manquer : le remplissage automatique de Chrome émet des « keydown » sans touche.
 */
export function findShortcut({ code, key, ctrlKey, altKey, metaKey }) {
  if (ctrlKey || altKey || metaKey) return null
  for (const { action, codes = [], numpad = [], letters = [] } of SHORTCUTS) {
    if (letters.includes(key?.toLowerCase())) return { action }
    const index = Math.max(codes.indexOf(code), numpad.indexOf(code))
    if (index >= 0) return action === 'body' ? { action, index } : { action }
  }
  return null
}

/**
 * Vrai si l'élément qui a le focus se sert déjà de cette touche : Espace active un bouton ou
 * déplie une section,
 * les flèches changent une liste, un champ de saisie reçoit tout. Échap reste toujours disponible.
 */
export function elementUsesKey(tagName, code) {
  if (code === 'Escape') return false
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(tagName)) return true
  return ['BUTTON', 'SUMMARY'].includes(tagName) && code === 'Space'
}
