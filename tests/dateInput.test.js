import { describe, it, expect } from 'vitest'
import { formatDateInput, parseDateInput } from '../src/Experience/Utils/dateInput.js'

describe('parseDateInput', () => {
  it('lit une date à 0 h UTC', () => {
    expect(parseDateInput('2026-11-29').toISOString()).toBe('2026-11-29T00:00:00.000Z')
    expect(parseDateInput('2024-02-29').toISOString()).toBe('2024-02-29T00:00:00.000Z')
  })

  it.each(['', '   ', 'demain', '2026', '2026-13-01', '2026-02-30', '2023-02-29', '29/11/2026', '2026-1-5'])(
    'refuse « %s »',
    (text) => expect(parseDateInput(text)).toBeNull(),
  )
})

describe('formatDateInput', () => {
  it('est l’inverse de parseDateInput', () => {
    for (const text of ['1800-01-01', '2050-12-31', '2024-02-29'])
      expect(formatDateInput(parseDateInput(text))).toBe(text)
  })

  it('renvoie un texte vide si l’année ne tient pas sur quatre chiffres', () => {
    expect(formatDateInput(new Date(Date.UTC(12000, 0, 1)))).toBe('')
    expect(formatDateInput(new Date(Date.UTC(-500, 0, 1)))).toBe('')
  })
})
