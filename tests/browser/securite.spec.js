import { expect, test } from '@playwright/test'
import { open, pause, read, settle } from './outils.js'

/** Sécurité dans le navigateur, sur la version de production. Référence : OWASP. */

test('aucune requête vers un autre site', async ({ page, baseURL }) => {
  const outside = []
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL) && !/^(data|blob):/.test(request.url())) outside.push(request.url())
  })
  await open(page)
  await page.waitForTimeout(1500)
  expect(outside).toEqual([])
})

test('ni cookie, ni stockage chez l’utilisateur', async ({ page, context }) => {
  await open(page)
  expect(await context.cookies()).toEqual([])
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0])
})

test('l’application fonctionne sous une CSP stricte (aucun script étranger, aucun eval)', async ({ page }) => {
  await page.route('**/', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      headers: {
        ...response.headers(),
        // Les styles en ligne sont nécessaires à lil-gui et à CSS2DRenderer
        'content-security-policy':
          "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self' data:; base-uri 'none'; form-action 'self'; object-src 'none'",
      },
    })
  })
  const violations = []
  page.on('console', (message) => {
    if (/Content Security Policy|Refused to/i.test(message.text())) violations.push(message.text())
  })
  const errors = await open(page)
  await page.keyboard.press('l')
  await settle(page)
  expect(violations).toEqual([])
  expect(errors).toEqual([])
})

const PAYLOAD = '<img src=x onerror="window.__pwned=true">'

test('XSS : le texte d’un corps affiché dans la fiche n’est jamais exécuté', async ({ page }) => {
  await open(page)
  await pause(page)
  await page.evaluate((payload) => {
    const { world, selection } = window.experience
    world.planets[0].label = payload
    selection.select(world.planets[0])
  }, PAYLOAD)
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => window.__pwned ?? false)).toBe(false)
})

test('XSS : saisie de date dans lil-gui', async ({ page }) => {
  const errors = await open(page)
  await page.locator('.lil-root > .lil-title').click()
  const input = page.locator('.lil-string input')
  const before = await read(page, (e) => e.clock.date.getUTCFullYear())
  for (const text of [PAYLOAD, '"><script>window.__pwned=true</script>', 'javascript:window.__pwned=true', '${7*7}']) {
    await input.fill(text)
    await input.press('Enter')
  }
  expect(await page.evaluate(() => window.__pwned ?? false)).toBe(false)
  expect(Math.abs((await read(page, (e) => e.clock.date.getUTCFullYear())) - before)).toBeLessThanOrEqual(1)
  expect(errors).toEqual([])
})

test('XSS : adresse piégée (paramètres et ancre)', async ({ page }) => {
  for (const path of [`/?q=${encodeURIComponent(PAYLOAD)}`, `/#${PAYLOAD}`, '/#debug"><script>window.__pwned=true</script>', '/#__proto__[polluted]=1', '/?__proto__[polluted]=1']) {
    await open(page, path)
    expect(await page.evaluate(() => window.__pwned ?? false)).toBe(false)
    expect(await page.evaluate(() => ({}).polluted ?? null)).toBeNull()
    await page.goto('about:blank')
  }
})

test('la version de production ne contient ni carte de sources, ni chemin de la machine', async ({ page, request }) => {
  const scripts = []
  page.on('response', (response) => {
    if (/\.(js|css)$/.test(response.url())) scripts.push(response.url())
  })
  await open(page)
  expect(scripts.length).toBeGreaterThan(0)
  for (const url of scripts) {
    const text = await (await request.get(url)).text()
    expect(text).not.toContain('sourceMappingURL')
    expect(text).not.toMatch(/\/home\/|[A-Z]:\\\\Users/)
    expect((await request.get(`${url}.map`)).headers()['content-type'] ?? '').not.toContain('json')
  }
})

test('les fichiers du projet ne sont pas servis (traversée de répertoires)', async ({ request }) => {
  for (const path of ['/../package.json', '/..%2fpackage.json', '/%2e%2e/package.json', '/.git/config', '/textures/..%2f..%2fpackage.json', '/src/main.js', '/CLAUDE.md']) {
    const response = await request.get(path)
    const text = await response.text()
    expect(text, path).not.toContain('simulateur-orbital-3d')
    expect(text, path).not.toContain('[core]')
    expect(text, path).not.toContain('new Experience(')
    expect(text, path).not.toContain('Contexte pour l')
  }
})

test('une saisie frénétique (500 actions au hasard) ne provoque aucune erreur ni valeur NaN', async ({ page }) => {
  const errors = await open(page)
  let seed = 7
  const random = (n) => (seed = (seed * 16807) % 2147483647) % n
  const keys = ['Space', 'ArrowLeft', 'ArrowRight', 'r', 't', 'v', 'm', 'l', 'Escape', 'Digit0', 'Digit3', 'Digit8', 'Tab', 'Enter', 'h']
  for (let i = 0; i < 500; i++) {
    const action = random(3)
    if (action === 0) await page.mouse.click(random(1280), random(800))
    else if (action === 1) await page.mouse.wheel(0, random(400) - 200)
    else await page.keyboard.press(keys[random(keys.length)])
  }
  const state = await read(page, (e) => [e.clock.jd, ...e.camera.instance.position.toArray(), ...e.world.moon.position.toArray()])
  for (const value of state) expect(Number.isFinite(value)).toBe(true)
  expect(errors).toEqual([])
})
