import { describe, it, expect } from 'vitest'
import { GAP_HIDDEN, chooseLabels, overlaps } from '../src/Experience/World/labelLayout.js'

const box = (left, top, options = {}) => ({
  left,
  right: left + 50,
  top,
  bottom: top + 20,
  priority: 0,
  wasVisible: true,
  ...options,
})

describe('chooseLabels', () => {
  it('garde tous les noms s’ils sont éloignés', () => {
    expect(chooseLabels([box(0, 0), box(100, 0), box(0, 100)])).toEqual(new Set([0, 1, 2]))
  })

  it('entre deux noms qui se recouvrent, garde le plus prioritaire', () => {
    expect(chooseLabels([box(0, 0, { priority: 1 }), box(30, 10, { priority: 2 })])).toEqual(new Set([1]))
  })

  it('garde toujours le nom le plus prioritaire (corps sélectionné), même entouré', () => {
    const crowd = Array.from({ length: 9 }, (_, i) => box(i * 5, i * 3, { priority: i }))
    crowd[4].priority = 2000
    crowd[4].wasVisible = false
    expect(chooseLabels(crowd).has(4)).toBe(true)
  })

  it('ne garde jamais deux noms qui se recouvrent (1 000 dispositions)', () => {
    // Suite pseudo-aléatoire reproductible (générateur congruentiel linéaire)
    let seed = 1
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let n = 0; n < 1000; n++) {
      const boxes = Array.from({ length: 10 }, () =>
        box(random() * 300, random() * 150, { priority: random(), wasVisible: random() < 0.5 }),
      )
      const kept = [...chooseLabels(boxes)]
      expect(kept.length).toBeGreaterThan(0)
      for (const i of kept) for (const j of kept) if (i !== j) expect(overlaps(boxes[i], boxes[j])).toBe(false)
    }
  })

  it('ne fait pas clignoter un nom à la limite', () => {
    const first = box(0, 0, { priority: 1 })
    const near = { left: first.right + GAP_HIDDEN - 2 }
    expect(chooseLabels([first, box(near.left, 0, { wasVisible: true })]).size).toBe(2)
    expect(chooseLabels([first, box(near.left, 0, { wasVisible: false })]).size).toBe(1)
  })
})
