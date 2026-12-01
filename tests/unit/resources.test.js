import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Resources, { STALL_MS } from '../../src/Experience/Utils/Resources.js'

/** Chargement avec un réseau simulé, en temps simulé (EF7, EF14.5). */
const sources = ['a', 'b', 'c'].map((name) => ({ name, type: 'texture', path: `${name}.jpg` }))

/** Réponse dont les morceaux arrivent aux instants donnés (ms) ; jamais finie si `open`. */
function response(times, { open = false, signal, status = 200 } = {}) {
  const body = new ReadableStream({
    start(controller) {
      times.forEach((t) => setTimeout(() => controller.enqueue(new Uint8Array([1])), t))
      if (!open) setTimeout(() => controller.close(), (times.at(-1) ?? 0) + 1)
      signal?.addEventListener('abort', () => controller.error(new Error('abandon')))
    },
  })
  return new Response(body, { status })
}

function load(network) {
  vi.stubGlobal('fetch', (path, { signal }) => network[path[0]](signal))
  const resources = new Resources(sources)
  resources.loaders.texture.loadAsync = async () => ({ name: 'texture' })
  const events = { ready: 0, progress: [] }
  resources.on('ready', () => events.ready++)
  resources.on('progress', (ratio) => events.progress.push(ratio))
  return { resources, events }
}

const fast = () => Promise.resolve(response([5, 10]))
/** Requête sans aucune réponse ; échoue seulement si on l'abandonne. */
const silent = (signal) =>
  new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('abandon'))))

describe('Resources', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('charge tout, puis émet « ready » une seule fois', async () => {
    const { resources, events } = load({ a: fast, b: fast, c: fast })
    await vi.advanceTimersByTimeAsync(STALL_MS * 3)
    expect(events.ready).toBe(1)
    expect(events.progress).toEqual([1 / 3, 2 / 3, 1])
    expect(Object.values(resources.items).every(Boolean)).toBe(true)
  })

  it.each([
    ['requête sans réponse', silent],
    ['réponse qui s’interrompt en route', (signal) => Promise.resolve(response([5], { open: true, signal }))],
  ])('%s : démarre sans elle, après le délai', async (_, broken) => {
    const { resources, events } = load({ a: fast, b: broken, c: fast })
    await vi.advanceTimersByTimeAsync(STALL_MS - 100)
    expect(events.ready).toBe(0)
    await vi.advanceTimersByTimeAsync(200)
    expect(events.ready).toBe(1)
    expect(resources.items.b).toBeNull()
    expect(resources.items.a).not.toBeNull()
  })

  it('une connexion très lente, mais active, n’est jamais coupée', async () => {
    const step = STALL_MS * 0.9
    const slow = (signal) => Promise.resolve(response([step, 2 * step, 3 * step, 4 * step], { signal }))
    // « c » attend son tour (6 connexions au plus par site) pendant que « b » progresse
    const queued = async (signal) => {
      await new Promise((r) => setTimeout(r, 3.5 * step))
      return response([step], { signal })
    }
    const { resources, events } = load({ a: fast, b: slow, c: queued })
    await vi.advanceTimersByTimeAsync(STALL_MS * 6)
    expect(events.ready).toBe(1)
    expect(resources.items.b).not.toBeNull()
    expect(resources.items.c).not.toBeNull()
  })

  it.each([
    ['erreur 404', () => Promise.resolve(response([1], { status: 404 }))],
    ['réseau coupé', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('%s : pas d’attente', async (_, failing) => {
    const { resources, events } = load({ a: fast, b: failing, c: fast })
    await vi.advanceTimersByTimeAsync(100)
    expect(events.ready).toBe(1)
    expect(resources.items.b).toBeNull()
  })

  it('fermée pendant le chargement : n’émet plus rien', async () => {
    const { resources, events } = load({ a: silent, b: silent, c: fast })
    await vi.advanceTimersByTimeAsync(100)
    const before = events.progress.length
    resources.destroy()
    await vi.advanceTimersByTimeAsync(STALL_MS * 2)
    expect(events.ready).toBe(0)
    expect(events.progress).toHaveLength(before)
  })

  it('aucune réponse du tout : l’application démarre quand même', async () => {
    const { events } = load({ a: silent, b: silent, c: silent })
    await vi.advanceTimersByTimeAsync(STALL_MS + 100)
    expect(events.ready).toBe(1)
  })
})
