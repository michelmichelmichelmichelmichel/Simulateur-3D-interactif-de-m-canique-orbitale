import { expect, test } from '@playwright/test'
import { MODES, open, pause, read, selectedLabel, setDate, setScale, settle } from './outils.js'

/** Intégration : parcours d'utilisateur complets, d'après les critères de docs/exigences*.md. */

const NAMES = ['Soleil', 'Mercure', 'Vénus', 'Terre', 'Lune', 'Mars', 'Jupiter', 'Saturne', 'Uranus', 'Neptune']
const body = (page, name) => page.locator('.bodies').getByRole('button', { name, exact: true })
/** Noms actuellement visibles dans la scène. */
const labels = (page) =>
  page.evaluate(() => [...document.querySelectorAll('.label')].filter((e) => e.offsetWidth).map((e) => e.textContent))

test.describe('Démarrage', () => {
  test('aucune erreur, et la date simulée part d’aujourd’hui', async ({ page }) => {
    const before = Date.now()
    const errors = await open(page)
    const simulated = await read(page, (e) => e.clock.date.getTime())
    // 1 jour/s : au plus quelques jours simulés pendant le chargement
    expect(simulated - before).toBeLessThan(20 * 86400000)
    expect(errors).toEqual([])
  })

  test('EF7 : une texture introuvable ne bloque pas l’application', async ({ page }) => {
    await page.route('**/2k_*', (route) => route.abort())
    const errors = await open(page)
    expect(await read(page, (e) => e.world.bodies.length)).toBe(10)
    expect(errors).toEqual([])
  })

  test('EF14.5 : l’application s’affiche même si UNE texture ne répond jamais', async ({ page }) => {
    await page.route('**/2k_neptune*', () => {}) // ni réponse, ni erreur
    await page.goto('/', { waitUntil: 'commit' })
    await expect(page.locator('.loading')).toHaveCount(0, { timeout: 20_000 })
  })

  test('EF14.5 : la progression avance et ne recule jamais', async ({ page }) => {
    let index = 0
    await page.route('**/2k_*', async (route) => {
      await new Promise((r) => setTimeout(r, 120 * ++index))
      await route.continue()
    })
    await page.goto('/', { waitUntil: 'commit' })
    const values = await page.evaluate(async () => {
      const seen = []
      for (;;) {
        const bar = document.querySelector('.loading:not(.done) progress')
        if (!bar && seen.length) return seen
        if (bar && seen.at(-1) !== bar.value) seen.push(bar.value)
        await new Promise((r) => setTimeout(r, 30))
      }
    })
    expect(values).toEqual([...values].sort((a, b) => a - b))
    expect(values.filter((v) => v > 0 && v < 1).length).toBeGreaterThan(3)
  })
})

test.describe('Temps (EF3, EF8, EF13.1, EF13.2)', () => {
  test('EF3 : à 1 jour/s, 3 secondes réelles font avancer de 3 jours (à 5 % près)', async ({ page }) => {
    await open(page)
    const elapsed = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const { clock } = window.experience
          const jd = clock.jd
          const t = performance.now()
          setTimeout(() => resolve((clock.jd - jd) / ((performance.now() - t) / 1000)), 3000)
        }),
    )
    expect(elapsed).toBeGreaterThan(0.95)
    expect(elapsed).toBeLessThan(1.05)
  })

  test('EF13.1 : barre, clavier et lil-gui montrent toujours le même état', async ({ page }) => {
    await open(page)
    const state = () =>
      page.evaluate(() => {
        const { clock, controls } = window.experience
        const find = (property) => controls.gui.controllersRecursive().find((c) => c.property === property)
        return {
          paused: [clock.paused, document.querySelector('.time-play').getAttribute('aria-pressed') === 'true', find('paused').$input.checked],
          reversed: [clock.reversed, document.querySelector('.time-reverse').getAttribute('aria-pressed') === 'true', find('reversed').$input.checked],
          speed: [clock.daysPerSecond, Number(document.querySelector('.time-speed').value), find('daysPerSecond').getValue()],
        }
      })
    const same = async () => {
      await page.waitForTimeout(150)
      for (const values of Object.values(await state())) expect(new Set(values).size).toBe(1)
    }
    await page.locator('.time-play').click()
    await same()
    await page.keyboard.press('Space')
    await same()
    await page.locator('.time-reverse').click()
    await page.keyboard.press('r')
    await same()
    await page.locator('.time-speed').selectOption({ label: '1 an / s' })
    await same()
    await expect(page.locator('.time-faster')).toBeDisabled()
    await page.evaluate(() =>
      window.experience.controls.gui.controllersRecursive().find((c) => c.property === 'reversed').setValue(true),
    )
    await same()
  })

  test('EF13.2 : choisir une date, puis l’effacer, ne casse rien', async ({ page }) => {
    await open(page)
    await pause(page)
    const date = page.locator('.time-date')
    await date.fill('1969-07-20')
    await date.dispatchEvent('change')
    expect(await read(page, (e) => e.clock.date.toISOString())).toBe('1969-07-20T00:00:00.000Z')
    await date.fill('')
    expect(await read(page, (e) => e.clock.date.toISOString())).toBe('1969-07-20T00:00:00.000Z')
    await page.locator('.time-today').click()
    expect(Math.abs((await read(page, (e) => e.clock.date.getTime())) - Date.now())).toBeLessThan(5000)
  })

  test('EF8 : avertissement hors de 1800–2050 seulement', async ({ page }) => {
    await open(page)
    await pause(page)
    for (const [iso, shown] of [['1799-06-01', true], ['1800-01-02', false], ['2050-12-30', false], ['2051-01-02', true]]) {
      await setDate(page, iso)
      await expect(page.locator('.time-warning')).toHaveText(shown ? /Hors de la période/ : '')
    }
  })
})

test.describe('Sélection et caméra (EF4, EF5, EF13.3, EF13.4, EF13.5)', () => {
  for (const name of NAMES) {
    test(`EF4 : ${name}, suivi à distance constante pendant que le temps s’écoule`, async ({ page }) => {
      await open(page)
      await body(page, name).click()
      await settle(page)
      expect(await selectedLabel(page)).toBe(name)
      const distances = await page.evaluate(async () => {
        const { camera, selection, clock } = window.experience
        clock.daysPerSecond = 30
        const seen = []
        for (let i = 0; i < 40; i++) {
          await new Promise(requestAnimationFrame)
          seen.push(camera.instance.position.distanceTo(selection.selected.position))
        }
        return seen
      })
      expect(Math.max(...distances) / Math.min(...distances) - 1).toBeLessThan(0.02)
    })
  }

  test('EF5 : la distance affichée suit la date', async ({ page }) => {
    await open(page)
    await pause(page)
    await body(page, 'Mars').click()
    const shown = async () => Number(/Distance au Soleil : ([\d.,]+)/.exec(await page.locator('.info').innerText())[1].replace(',', '.'))
    for (const iso of ['2020-08-03', '2021-07-13']) {
      await setDate(page, iso)
      await page.waitForTimeout(150)
      const norm = await read(page, (e) => Math.hypot(...Object.values(e.selection.selected.heliocentric)))
      expect(await shown()).toBeCloseTo(norm, 2)
    }
  })

  test('EF4 : clic sur la sphère, clic dans le vide, glisser sans désélectionner', async ({ page }) => {
    await open(page)
    await pause(page)
    const point = await read(page, (e) => {
      const v = e.world.planets[4].position.clone().project(e.camera.instance)
      return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight }
    })
    await page.mouse.click(point.x, point.y)
    expect(await selectedLabel(page)).toBe('Jupiter')
    await settle(page)
    await page.mouse.move(900, 600)
    await page.mouse.down()
    await page.mouse.move(1000, 640, { steps: 5 })
    await page.mouse.up()
    expect(await selectedLabel(page)).toBe('Jupiter')
    await page.mouse.click(1000, 650)
    expect(await selectedLabel(page)).toBeNull()
  })

  test('EF13.5 : après une transition interrompue, la caméra suit toujours le corps', async ({ page }) => {
    await open(page)
    await body(page, 'Saturne').click()
    await page.waitForTimeout(250)
    await page.mouse.move(800, 500)
    await page.mouse.wheel(0, 40)
    await page.waitForTimeout(200)
    expect(await read(page, (e) => e.camera.transition)).toBeNull()
    expect(await selectedLabel(page)).toBe('Saturne')
    // EF4 : le corps suivi doit rester visible et au centre du mouvement de la caméra
    const gap = await read(page, (e) => e.camera.controls.target.distanceTo(e.selection.selected.position))
    expect(gap).toBeLessThan(await read(page, (e) => e.selection.selected.radius))
  })

  test('EF13.5 : changer dix fois de corps très vite aboutit au dernier', async ({ page }) => {
    await open(page)
    for (const name of [...NAMES].reverse()) await body(page, name).click()
    await body(page, 'Uranus').click()
    await settle(page)
    expect(await selectedLabel(page)).toBe('Uranus')
    expect(await read(page, (e) => e.camera.controls.target.distanceTo(e.selection.selected.position))).toBeLessThan(1e-3)
  })

  test('EF13.5 : changer d’échelle pendant une transition ne perd pas le corps', async ({ page }) => {
    await open(page)
    await body(page, 'Neptune').click()
    await page.waitForTimeout(300)
    await setScale(page, 'real')
    await settle(page)
    expect(await read(page, (e) => e.camera.controls.target.distanceTo(e.selection.selected.position))).toBeLessThan(0.01)
  })

  for (const mode of MODES) {
    test(`EF13.4 : « Vue d’ensemble » montre tout, mode ${mode}, écrans large et étroit`, async ({ page }) => {
      await open(page)
      for (const size of [{ width: 1280, height: 800 }, { width: 360, height: 640 }]) {
        await page.setViewportSize(size)
        await setScale(page, mode)
        await read(page, (e) => void e.selection.select(e.world.planets[2]))
        await settle(page)
        await page.locator('.ui-overview').click()
        await settle(page)
        const outside = await read(page, (e) => {
          const camera = e.camera.instance
          camera.updateMatrixWorld()
          let count = 0
          for (const { orbit } of e.world.planets) {
            const { position } = orbit.geometry.attributes
            for (let i = 0; i < position.count; i++) {
              const v = camera.position.clone().fromBufferAttribute(position, i).project(camera)
              if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1) count++
            }
          }
          return count
        })
        expect(outside).toBe(0)
      }
    })
  }
})

test.describe('Noms (EF12, EF14.3)', () => {
  test('EF12 : en vue d’ensemble, chaque corps a un nom lisible', async ({ page }) => {
    await open(page)
    await pause(page)
    await page.locator('.ui-overview').click()
    await settle(page)
    expect((await labels(page)).sort()).toEqual([...NAMES].sort())
  })

  for (const mode of MODES) {
    test(`EF14.3 : aucun recouvrement, à CHAQUE image, à 1 an/s, mode ${mode}`, async ({ page }) => {
      await open(page)
      await setScale(page, mode)
      const collisions = await page.evaluate(async () => {
        const { clock, camera, renderer } = window.experience
        clock.daysPerSecond = 365.25
        const found = new Set()
        for (let frame = 0; frame < 90; frame++) {
          camera.instance.position.applyAxisAngle(camera.instance.up, 0.01)
          await new Promise(requestAnimationFrame)
          // Après le rendu de l'image (l'application s'est abonnée à requestAnimationFrame avant nous)
          const boxes = [...renderer.labelRenderer.domElement.children].filter((e) => e.offsetWidth).map((e) => [e.textContent, e.getBoundingClientRect()])
          for (let i = 0; i < boxes.length; i++)
            for (let j = i + 1; j < boxes.length; j++) {
              const [a, b] = [boxes[i][1], boxes[j][1]]
              if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) found.add(`${boxes[i][0]}/${boxes[j][0]}`)
            }
        }
        return [...found]
      })
      expect(collisions).toEqual([])
    })
  }

  test('EF12, EF14.3 : un nom décalé ne fuit pas la souris, et un clic sélectionne son corps', async ({ page }) => {
    await open(page)
    await pause(page)
    await setDate(page, '2026-12-01')
    await page.locator('.ui-overview').click()
    await settle(page)
    const raised = await read(page, (e) => e.world.labels.items.filter((i) => i.rise > 0).map((i) => i.body.label))
    expect(raised.length).toBeGreaterThan(0)
    for (const name of raised) {
      const label = page.locator('.label', { hasText: name })
      const before = await label.boundingBox()
      await label.hover()
      await page.waitForTimeout(150)
      expect(await label.boundingBox()).toEqual(before)
      expect(await read(page, (e) => e.selection.hovered?.label)).toBe(name)
    }
    await page.locator('.label', { hasText: raised[0] }).click()
    expect(await selectedLabel(page)).toBe(raised[0])
  })

  test('EF14.3 : le nom du corps sélectionné est affiché dès la sélection', async ({ page }) => {
    await open(page)
    await pause(page)
    for (const name of NAMES) {
      await body(page, name).click()
      await settle(page)
      expect(await labels(page)).toContain(name)
    }
  })

  test('EF14.4 : sélection et survol, puis retour au style normal', async ({ page }) => {
    await open(page)
    await pause(page)
    const highlighted = () => read(page, (e) => e.world.bodies.filter((b) => b.orbit?.material.opacity > 0.9).map((b) => b.label))
    await body(page, 'Mars').hover()
    await expect.poll(highlighted).toEqual(['Mars'])
    await body(page, 'Vénus').click()
    await page.mouse.move(700, 620)
    await expect.poll(highlighted).toEqual(['Vénus'])
    await page.keyboard.press('Escape')
    await expect.poll(highlighted).toEqual([])
    expect(await page.locator('.label.is-selected').count()).toBe(0)
  })
})

test.describe('Fiche (EF16)', () => {
  const section = (page, title) => page.locator('.info details', { has: page.locator('summary', { hasText: title }) })

  test('EF16.6 : quatre sections repliables, dont l’état est gardé d’un corps à l’autre', async ({ page }) => {
    await open(page)
    await pause(page)
    await body(page, 'Mars').click()
    expect(await page.locator('.info summary').allInnerTexts()).toEqual(['En direct', 'Présentation', 'Physique', 'Orbite'])
    const physical = section(page, 'Physique')
    await expect(physical).not.toHaveAttribute('open')
    await physical.locator('summary').click()
    await expect(physical).toHaveAttribute('open')
    await expect(page.locator('.info')).toContainText('m/s²')
    await section(page, 'Présentation').locator('summary').click()
    await body(page, 'Jupiter').click()
    await expect(page.locator('.info h2')).toHaveText('Jupiter')
    await expect(physical).toHaveAttribute('open')
    await expect(section(page, 'Présentation')).not.toHaveAttribute('open')
  })

  test('EF16.1, EF16.5 : chaque corps a sa fiche ; le Soleil n’a pas d’orbite', async ({ page }) => {
    await open(page)
    await pause(page)
    const seen = new Set()
    for (const name of NAMES) {
      await body(page, name).click()
      await expect(page.locator('.info h2')).toHaveText(name)
      await expect(section(page, 'Orbite')).toBeVisible({ visible: name !== 'Soleil' })
      seen.add(await page.locator('.info-presentation').innerText())
    }
    expect(seen.size).toBe(NAMES.length)
  })

  test('EF16.6 : le bouton ferme la fiche et libère la caméra', async ({ page }) => {
    await open(page)
    await body(page, 'Vénus').click()
    await page.locator('.info-close').click()
    expect(await selectedLabel(page)).toBeNull()
    await expect(page.locator('.info')).toBeHidden()
  })

  test('EF16.3 : les valeurs en direct suivent la date', async ({ page }) => {
    await open(page)
    await pause(page)
    await body(page, 'Mars').click()
    const texts = []
    for (const iso of ['2020-10-06', '2021-10-08']) {
      await setDate(page, iso)
      await page.waitForTimeout(150)
      texts.push(await page.locator('.info-live').innerText())
    }
    // Opposition puis conjonction : Mars, près de la Terre puis derrière le Soleil
    const distance = (text) => Number(/Distance à la Terre : ([\d,]+)/.exec(text)[1].replace(',', '.'))
    expect(distance(texts[0])).toBeLessThan(0.5)
    expect(distance(texts[1])).toBeGreaterThan(2.5)
  })

  test('EF16.6 : au clavier, Espace déplie une section sans mettre en pause', async ({ page }) => {
    await open(page)
    await page.keyboard.press('Digit4')
    await section(page, 'Orbite').locator('summary').focus()
    await page.keyboard.press('Space')
    await expect(section(page, 'Orbite')).toHaveAttribute('open')
    expect(await read(page, (e) => e.clock.paused)).toBe(false)
  })

  test('EF16.6 : après un clic sur une section, Espace met en pause', async ({ page }) => {
    await open(page)
    await body(page, 'Mars').click()
    await section(page, 'Orbite').locator('summary').click()
    await page.keyboard.press('Space')
    await expect(section(page, 'Orbite')).toHaveAttribute('open')
    expect(await read(page, (e) => e.clock.paused)).toBe(true)
  })

  test('EF16.6 : tout ouvert, la fiche défile sans déborder ni perdre son titre', async ({ page }) => {
    await open(page)
    await pause(page)
    for (const size of [{ width: 1280, height: 800 }, { width: 360, height: 640 }]) {
      await page.setViewportSize(size)
      await read(page, (e) => void e.selection.select(e.world.planets[4]))
      await settle(page)
      const state = await page.evaluate(() => {
        for (const details of document.querySelectorAll('.info details')) details.open = true
        const content = document.querySelector('.info-content')
        content.scrollTop = content.scrollHeight
        const info = document.querySelector('.info').getBoundingClientRect()
        const bar = document.querySelector('.time-bar').getBoundingClientRect()
        const title = document.querySelector('.info h2').getBoundingClientRect()
        return {
          scrolls: content.scrollHeight > content.clientHeight && content.scrollTop > 0,
          horizontal: content.scrollWidth > content.clientWidth,
          aboveBar: info.bottom <= bar.top,
          titleVisible: title.top >= info.top && title.bottom <= info.bottom,
        }
      })
      expect(state).toEqual({ scrolls: true, horizontal: false, aboveBar: true, titleVisible: true })
    }
  })

  test('EF16.7 : les sources s’ouvrent dans un nouvel onglet, sans accès à la page', async ({ page }) => {
    await open(page)
    await body(page, 'Terre').click()
    // La fiche est remplie à l'image suivante
    await expect(page.locator('.info a')).toHaveCount(5)
    const links = await page.locator('.info a').evaluateAll((all) => all.map((a) => [a.protocol, a.target, a.rel]))
    for (const link of links) expect(link).toEqual(['https:', '_blank', 'noopener noreferrer'])
    await section(page, 'Physique').locator('summary').click()
    await expect(section(page, 'Physique')).toContainText('consultée le 1er décembre 2026')
  })
})

test.describe('Clavier et affichage (EF13.6, EF13.7, EF14.6)', () => {
  test('tous les boutons sont atteignables avec Tab, avec un focus visible', async ({ page }) => {
    await open(page)
    const expected = await page.evaluate(() => [...document.querySelectorAll('.ui button:enabled, .ui select, .ui input, .lil-title')].filter((e) => e.offsetWidth).length)
    const reached = new Set()
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab')
      const item = await page.evaluate(() => {
        const e = document.activeElement
        if (e === document.body || !e.matches('.ui *, .lil-title')) return null
        const style = getComputedStyle(e)
        return { id: e.className + e.textContent, outline: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2 }
      })
      if (!item) continue
      reached.add(item.id)
      // Le champ date a un bouton interne, dont le contour appartient au navigateur
      if (!item.id.startsWith('time-date')) expect(item, item.id).toMatchObject({ outline: true })
    }
    expect(reached.size).toBe(expected)
  })

  test('l’aide liste les raccourcis, se ferme avec Échap et garde le corps suivi', async ({ page }) => {
    await open(page)
    await page.keyboard.press('l')
    await page.keyboard.press('h')
    await expect(page.locator('.help')).toBeVisible()
    // Les raccourcis sont inactifs derrière l'aide (V libérerait la caméra)
    await page.keyboard.press('v')
    await page.keyboard.press('Escape')
    await expect(page.locator('.help')).toBeHidden()
    expect(await selectedLabel(page)).toBe('Lune')
  })

  test('taper une date dans lil-gui ne déclenche aucun raccourci', async ({ page }) => {
    await open(page)
    await pause(page)
    await page.locator('.lil-root > .lil-title').click()
    const input = page.locator('.lil-string input')
    await input.fill('')
    await input.pressSequentially('2030-05-06 rtvmh')
    expect(await read(page, (e) => [e.clock.reversed, e.selection.selected, document.body.className.includes('ui-hidden')])).toEqual([false, null, false])
    await input.fill('2030-05-06')
    await input.press('Enter')
    expect(await read(page, (e) => e.clock.date.toISOString().slice(0, 10))).toBe('2030-05-06')
  })

  test('un événement clavier sans « key » ne provoque pas d’erreur', async ({ page }) => {
    const errors = await open(page)
    await page.evaluate(() => document.body.dispatchEvent(new Event('keydown', { bubbles: true })))
    expect(errors).toEqual([])
  })

  test('EF14.6 : M masque tout sauf la scène, même avec l’aide des raccourcis', async ({ page }) => {
    await open(page)
    await page.keyboard.press('m')
    const visible = () => page.evaluate(() => [...document.body.children].filter((e) => !['CANVAS', 'SCRIPT'].includes(e.tagName) && e.getBoundingClientRect().width > 0).map((e) => e.className))
    expect(await visible()).toEqual([])
    await page.keyboard.press('m')
    expect((await visible()).length).toBeGreaterThan(1)
  })

  test('EF12 : les noms peuvent être masqués', async ({ page }) => {
    await open(page)
    await page.locator('.lil-root > .lil-title').click()
    await page.locator('.lil-boolean', { hasText: 'Noms des planètes' }).click()
    await expect.poll(() => labels(page)).toEqual([])
  })
})

test.describe('Mobile (EF13.8)', () => {
  for (const size of [{ width: 360, height: 640 }, { width: 640, height: 360 }, { width: 768, height: 1024 }, { width: 320, height: 568 }]) {
    test(`${size.width} × ${size.height} : rien hors écran ni recouvert, boutons de 44 px`, async ({ page }) => {
      await page.setViewportSize(size)
      await open(page)
      await pause(page)
      await read(page, (e) => void e.selection.select(e.world.planets[2]))
      await settle(page)
      const problems = await page.evaluate(() => {
        const found = []
        const panels = ['.toolbar', '.info', '.time-bar', '.lil-root', '.bodies']
          .map((s) => [s, document.querySelector(s).getBoundingClientRect()])
          .filter(([, r]) => r.width)
        for (const [name, r] of panels) {
          if (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) found.push(`${name} hors écran`)
        }
        for (let i = 0; i < panels.length; i++)
          for (let j = i + 1; j < panels.length; j++) {
            const [a, b] = [panels[i][1], panels[j][1]]
            if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) found.push(`${panels[i][0]} recouvre ${panels[j][0]}`)
          }
        const touch = innerWidth <= 760 || innerHeight <= 500
        if (touch)
          for (const e of document.querySelectorAll('.ui button, .ui select, .ui input')) {
            const r = e.getBoundingClientRect()
            if (r.width && (r.width < 44 || r.height < 44)) found.push(`${e.className} : ${r.width} × ${r.height}`)
          }
        if (document.querySelector('.info').getBoundingClientRect().height > innerHeight / 2) found.push('fiche trop haute')
        return found
      })
      expect(problems).toEqual([])
    })
  }

  test('la page ne défile pas et ne déborde pas', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    await open(page)
    expect(await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight])).toEqual([true, true])
  })
})

test('perte puis retour du contexte WebGL (carte graphique réinitialisée) : la scène revient', async ({ page }) => {
  const errors = await open(page)
  const extension = await page.evaluateHandle(() => window.experience.renderer.instance.getContext().getExtension('WEBGL_lose_context'))
  await extension.evaluate((e) => e.loseContext())
  await page.waitForTimeout(400)
  await extension.evaluate((e) => e.restoreContext())
  await page.waitForTimeout(1000)
  expect(await read(page, (e) => e.renderer.instance.getContext().isContextLost())).toBe(false)
  const { calls, lit } = await page.evaluate(() => {
    const { renderer, scene, camera } = window.experience
    const gl = renderer.instance.getContext()
    renderer.instance.render(scene, camera.instance)
    const pixels = new Uint8Array(4 * 200 * 200)
    gl.readPixels(gl.drawingBufferWidth / 2 - 100, gl.drawingBufferHeight / 2 - 100, 200, 200, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    return { calls: renderer.instance.info.render.calls, lit: pixels.filter((v, i) => i % 4 === 0 && v > 150).length }
  })
  expect(calls).toBeGreaterThan(10)
  // Le Soleil, texturé, est au centre
  expect(lit).toBeGreaterThan(100)
  expect(errors).toEqual([])
})

test('changer la taille de la fenêtre garde l’image nette et les proportions', async ({ page }) => {
  await open(page)
  await page.setViewportSize({ width: 700, height: 900 })
  await page.waitForTimeout(200)
  expect(await read(page, (e) => [e.camera.instance.aspect.toFixed(3), e.canvas.clientWidth, e.canvas.clientHeight])).toEqual(['0.778', 700, 900])
})
