import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

const read = (name) =>
  readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const tokens = read('tokens.css')
const style = read('style.css')

/** Couleur { r, g, b, a } d'une variable de tokens.css. */
function color(name) {
  const value = new RegExp(`--${name}: ([^;]+);`).exec(tokens)[1]
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value)
  if (hex) return { r: parseInt(hex[1], 16), g: parseInt(hex[2], 16), b: parseInt(hex[3], 16), a: 1 }
  const [r, g, b, a] = value.match(/[\d.]+/g).map(Number)
  return { r, g, b, a }
}

const WHITE = { r: 255, g: 255, b: 255, a: 1 }
const BLACK = { r: 0, g: 0, b: 0, a: 1 }
const over = (top, bottom) => {
  const mix = (k) => top[k] * top.a + bottom[k] * (1 - top.a)
  return { r: mix('r'), g: mix('g'), b: mix('b'), a: 1 }
}

/** Luminance relative et contraste : WCAG 2.1, https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio */
function luminance({ r, g, b }) {
  const [R, G, B] = [r, g, b].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * R + 0.7152 * G + 0.0722 * B
}
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

describe('Contraste des textes (EF14.2)', () => {
  it('la formule donne les valeurs de référence du WCAG', () => {
    expect(contrast(WHITE, BLACK)).toBeCloseTo(21, 10)
    expect(contrast(WHITE, WHITE)).toBe(1)
  })

  const pairs = [
    ['text', 'panel'],
    ['text-muted', 'panel'],
    ['warning', 'panel'],
    ['text', 'label'],
    ['text', 'control'],
    ['text', 'control-hover'],
    ['accent', 'panel'],
    ['accent', 'control'],
    ['accent', 'control-hover'],
    ['on-accent', 'accent'],
    ['text', 'panel-solid'],
    ['text-muted', 'background'],
    ['text', 'background'],
  ]
  // Pire cas pour un fond translucide : le point le plus clair possible de la scène (blanc,
  // plus clair que le Soleil) ; le fond noir est vérifié aussi.
  it.each(pairs)('« %s » sur « %s » : au moins 4,5:1 devant une scène blanche ou noire', (text, background) => {
    for (const scene of [WHITE, BLACK])
      expect(contrast(color(text), over(color(background), scene))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('Style commun (EF14.1)', () => {
  const declarations = [...style.matchAll(/^\s*([\w-]+):\s*([^;{]+);/gm)].map(([, property, value]) => ({ property, value }))

  it('style.css ne contient aucune couleur écrite en dur', () => {
    const colors = declarations.filter(({ value }) => /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|\b(white|black)\b/i.test(value))
    expect(colors).toEqual([])
  })

  it.each([
    ['tailles de texte', /^font-size$|font-size/],
    ['arrondis', /border-radius$/],
    ['espacements', /^(gap|padding|margin)(-\w+)?$/],
  ])('style.css ne contient aucune valeur en pixels pour les %s', (_, property) => {
    expect(declarations.filter((d) => property.test(d.property) && /\d+px/.test(d.value))).toEqual([])
  })

  it('toutes les variables utilisées existent', () => {
    const defined = new Set([...(tokens + style).matchAll(/(--[\w-]+):/g)].map((m) => m[1]))
    // Écrite par UI/BodyList.js
    defined.add('--body-color')
    const used = [...(tokens + style).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1])
    expect(used.filter((name) => !defined.has(name))).toEqual([])
  })
})
