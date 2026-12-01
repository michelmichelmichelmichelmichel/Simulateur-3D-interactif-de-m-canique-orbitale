import { describe, it, expect } from 'vitest'
import { SHORTCUTS, findShortcut, elementUsesKey } from '../src/Experience/UI/shortcuts.js'

describe('findShortcut', () => {
  it('reconnaît les touches spéciales et les lettres, en majuscule ou non', () => {
    expect(findShortcut({ code: 'Space', key: ' ' })).toEqual({ action: 'pause' })
    expect(findShortcut({ code: 'Escape', key: 'Escape' })).toEqual({ action: 'release' })
    expect(findShortcut({ code: 'KeyR', key: 'r' })).toEqual({ action: 'reverse' })
    expect(findShortcut({ code: 'KeyV', key: 'V' })).toEqual({ action: 'overview' })
  })

  it('reconnaît les chiffres, même sans Maj sur un clavier AZERTY et sur le pavé numérique', () => {
    expect(findShortcut({ code: 'Digit3', key: '"' })).toEqual({ action: 'body', index: 3 })
    expect(findShortcut({ code: 'Numpad8', key: '8' })).toEqual({ action: 'body', index: 8 })
    expect(findShortcut({ code: 'Digit9', key: 'ç' })).toBeNull()
  })

  it('laisse au navigateur ses propres raccourcis', () => {
    expect(findShortcut({ code: 'KeyR', key: 'r', ctrlKey: true })).toBeNull()
    expect(findShortcut({ code: 'KeyT', key: 't', metaKey: true })).toBeNull()
  })

  it('chaque raccourci a un texte d’aide et aucune touche ne sert deux fois', () => {
    const used = SHORTCUTS.flatMap(({ codes = [], numpad = [], letters = [] }) => [...codes, ...numpad, ...letters])
    expect(new Set(used).size).toBe(used.length)
    for (const { keys, label } of SHORTCUTS) {
      expect(keys).toBeTruthy()
      expect(label).toBeTruthy()
    }
  })
})

describe('elementUsesKey', () => {
  it('un bouton garde Espace, un champ ou une liste gardent toutes leurs touches', () => {
    expect(elementUsesKey('BUTTON', 'Space')).toBe(true)
    expect(elementUsesKey('BUTTON', 'ArrowRight')).toBe(false)
    expect(elementUsesKey('SUMMARY', 'Space')).toBe(true)
    expect(elementUsesKey('SUMMARY', 'ArrowRight')).toBe(false)
    expect(elementUsesKey('SELECT', 'ArrowRight')).toBe(true)
    expect(elementUsesKey('INPUT', 'Digit3')).toBe(true)
  })

  it('Espace et Échap agissent quand rien de particulier n’a le focus', () => {
    expect(elementUsesKey('BODY', 'Space')).toBe(false)
    expect(elementUsesKey('BODY', 'Escape')).toBe(false)
    expect(elementUsesKey('INPUT', 'Escape')).toBe(false)
  })
})
