import { expect, test } from '@playwright/test'
import { MODES, open, read, setScale, settle } from './outils.js'

/**
 * Performance. Seuils issus de docs/exigences*.md (ENF4, ENF5, ENF6, ENF13, ENF14).
 * Les autres seuils sont dérivés de la durée d'une image à 60 images/s (16,7 ms).
 */
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
const quantile = (values, q) => [...values].sort((a, b) => a - b)[Math.floor(values.length * q)]
const report = (text) => {
  test.info().annotations.push({ type: 'mesure', description: text })
  console.log(`      mesure : ${text}`)
}

const gpu = (page) =>
  page.evaluate(() => {
    const gl = window.experience.renderer.instance.getContext()
    if (gl.isContextLost()) return 'contexte perdu'
    const extension = gl.getExtension('WEBGL_debug_renderer_info')
    return extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : 'inconnu'
  })

for (const mode of ['sqrt', 'real']) {
  test(`ENF4, ENF14 : ≥ 55 images/s en médiane pendant 30 s, mode ${mode}, fiche ouverte, temps en marche`, async ({ page }) => {
    await open(page)
    const renderer = await gpu(page)
    report(`carte graphique : ${renderer}`)
    test.skip(/swiftshader|llvmpipe|software|inconnu|perdu/i.test(renderer), 'rendu logiciel : la mesure ne dirait rien de la machine')
    await setScale(page, mode)
    await read(page, (e) => void e.selection.select(e.world.planets[2]))
    await settle(page)
    const deltas = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const values = []
          let last = performance.now()
          const end = last + 30000
          const loop = (now) => {
            values.push(now - last)
            last = now
            if (now < end) requestAnimationFrame(loop)
            else resolve(values.slice(5))
          }
          requestAnimationFrame(loop)
        }),
    )
    // Un contexte perdu pendant la mesure donnerait des images vides, donc rapides
    expect(await gpu(page)).toBe(renderer)
    expect(await read(page, (e) => e.renderer.instance.info.render.calls)).toBeGreaterThan(10)
    const fps = 1000 / median(deltas)
    report(`${fps.toFixed(1)} images/s en médiane ; image la plus longue de 1 % : ${quantile(deltas, 0.99).toFixed(1)} ms`)
    expect(fps).toBeGreaterThanOrEqual(55)
  })
}

test('ENF5, ENF13 : ≤ 30 appels de dessin dans toutes les vues', async ({ page }) => {
  await open(page)
  const worst = { calls: 0 }
  for (const mode of MODES) {
    await setScale(page, mode)
    for (let i = -1; i < 10; i++) {
      await page.evaluate((index) => {
        const { selection, world } = window.experience
        if (index < 0) selection.overview()
        else selection.select(world.bodies[index])
      }, i)
      await settle(page)
      const calls = await read(page, (e) => e.renderer.instance.info.render.calls)
      if (calls > worst.calls) Object.assign(worst, { calls, mode, i })
    }
  }
  report(`au plus ${worst.calls} appels (mode ${worst.mode})`)
  expect(worst.calls).toBeLessThanOrEqual(30)
})

test('ENF6 : scène affichée en moins de 3 s en local, cache vide (médiane de 5)', async ({ browser }) => {
  const times = []
  for (let i = 0; i < 5; i++) {
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.goto('/', { waitUntil: 'commit' })
    await page.waitForFunction(() => window.experience?.world?.ready && document.querySelector('.loading.done, body:not(:has(.loading))'))
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    times.push(await page.evaluate(() => performance.now()))
    await context.close()
  }
  report(`${(median(times) / 1000).toFixed(2)} s (de ${(Math.min(...times) / 1000).toFixed(2)} à ${(Math.max(...times) / 1000).toFixed(2)} s)`)
  expect(median(times)).toBeLessThan(3000)
})

test('poids du premier chargement', async ({ page }) => {
  const sizes = {}
  page.on('response', async (response) => {
    // blob: données déjà téléchargées, relues en mémoire
    if (!response.url().startsWith('http')) return
    const body = await response.body().catch(() => Buffer.alloc(0))
    const kind = /\.(\w+)(\?|$)/.exec(response.url())?.[1] ?? 'html'
    sizes[kind] = (sizes[kind] ?? 0) + body.length
  })
  await open(page)
  const total = Object.values(sizes).reduce((a, b) => a + b, 0)
  report(Object.entries(sizes).map(([kind, size]) => `${kind} ${(size / 1024).toFixed(0)} ko`).join(', ') + ` ; total ${(total / 1048576).toFixed(1)} Mo`)
  // Google web.dev : au-delà de 5 Mo, une page est signalée comme trop lourde (Lighthouse)
  expect(total).toBeLessThan(5_000 * 1024)
})

/** Durée du travail JavaScript par image (hors rendu WebGL), mesurée dans la page. */
const measureUpdates = (page, frames) =>
  page.evaluate(async (count) => {
    const { experience } = window
    const draw = experience.renderer.update.bind(experience.renderer)
    experience.renderer.update = () => {}
    const times = []
    for (let i = 0; i < count; i++) {
      experience.time.delta = 16.7
      const t = performance.now()
      experience.update()
      times.push(performance.now() - t)
      if (i % 50 === 0) await new Promise(requestAnimationFrame)
    }
    experience.renderer.update = draw
    return times
  }, frames)

test('calcul d’une image à 1 an/s : ≤ 4 ms en médiane, ≤ 16,7 ms pour 99 % des images', async ({ page }) => {
  await open(page)
  await read(page, (e) => {
    e.clock.daysPerSecond = 365.25
    e.selection.select(e.world.moon)
  })
  const times = await measureUpdates(page, 1500)
  report(`médiane ${median(times).toFixed(2)} ms, 99 % ${quantile(times, 0.99).toFixed(2)} ms, max ${Math.max(...times).toFixed(1)} ms`)
  expect(median(times)).toBeLessThanOrEqual(4)
  expect(quantile(times, 0.99)).toBeLessThanOrEqual(16.7)
})

test('machine 4 fois plus lente : le calcul d’une image tient dans 16,7 ms (médiane)', async ({ page }) => {
  await open(page)
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await read(page, (e) => void (e.clock.daysPerSecond = 365.25))
  const times = await measureUpdates(page, 300)
  report(`médiane ${median(times).toFixed(2)} ms`)
  expect(median(times)).toBeLessThanOrEqual(16.7)
})

test('régler l’exposant (curseur) reste fluide : ≤ 16,7 ms par changement', async ({ page }) => {
  await open(page)
  await setScale(page, 'power')
  const times = await page.evaluate(() => {
    const { controls, scale } = window.experience
    return Array.from({ length: 80 }, (_, i) => {
      scale.exponent = 0.2 + i / 100
      const t = performance.now()
      controls.applyScale()
      return performance.now() - t
    })
  })
  report(`médiane ${median(times).toFixed(2)} ms`)
  expect(median(times)).toBeLessThanOrEqual(16.7)
})

test('aucune fuite de mémoire : 20 000 images et 300 sélections', async ({ page }) => {
  await open(page)
  const session = await page.context().newCDPSession(page)
  await session.send('HeapProfiler.enable')
  const snapshot = async () => {
    await session.send('HeapProfiler.collectGarbage')
    const { usedSize } = await session.send('Runtime.getHeapUsage')
    const counts = await read(page, (e) => ({
      geometries: e.renderer.instance.info.memory.geometries,
      textures: e.renderer.instance.info.memory.textures,
      programs: e.renderer.instance.info.programs.length,
      nodes: document.querySelectorAll('*').length,
    }))
    return { usedSize, counts }
  }
  const exercise = async () => {
    await read(page, (e) => void (e.clock.daysPerSecond = 365.25))
    await measureUpdates(page, 10000)
    await page.evaluate(async () => {
      const { selection, world } = window.experience
      for (let i = 0; i < 150; i++) {
        selection.select(world.bodies[i % 10])
        if (i % 10 === 0) await new Promise(requestAnimationFrame)
      }
      selection.overview()
    })
    await settle(page)
  }
  await exercise() // échauffement : compilation, caches
  const before = await snapshot()
  await exercise()
  await exercise()
  const after = await snapshot()
  report(`mémoire ${((after.usedSize - before.usedSize) / 1024).toFixed(0)} ko de plus, ${JSON.stringify(after.counts)}`)
  expect(after.counts).toEqual(before.counts)
  expect(after.usedSize - before.usedSize).toBeLessThan(1024 * 1024)
})

test('fermer l’application libère toute la mémoire graphique', async ({ page }) => {
  await open(page)
  const left = await page.evaluate(() => {
    const { experience } = window
    const { memory } = experience.renderer.instance.info
    const before = { ...memory }
    experience.destroy()
    return { before, after: { geometries: memory.geometries, textures: memory.textures } }
  })
  report(JSON.stringify(left))
  // Sinon le test ne prouverait rien (contexte perdu, scène vide)
  expect(left.before.geometries).toBeGreaterThan(10)
  expect(left.before.textures).toBeGreaterThan(10)
  expect(left.after).toEqual({ geometries: 0, textures: 0 })
})
