/** Outils communs aux tests en navigateur. `window.experience` est exposé par l'application. */

/** Ouvre l'application et attend la fin du chargement ; renvoie les erreurs de la page. */
export async function open(page, path = '/') {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(path)
  await page.waitForFunction(() => window.experience?.world?.ready)
  await page.waitForFunction(() => !document.querySelector('.loading'), null, { timeout: 15_000 })
  return errors
}

export const setDate = (page, iso) =>
  page.evaluate((text) => window.experience.clock.setDate(new Date(text)), iso)

export const pause = (page) => page.evaluate(() => void (window.experience.clock.paused = true))

export const setScale = (page, mode) =>
  page.evaluate((value) => {
    window.experience.scale.mode = value
    window.experience.controls.applyScale()
  }, mode)

/** Exécute une fonction dans la page avec l'application en argument. */
export const read = (page, callback, argument) =>
  page.evaluate(`(${callback})(window.experience, ${JSON.stringify(argument ?? null)})`)

export const selectedLabel = (page) => read(page, (e) => e.selection.selected?.label ?? null)

/** Attend la fin de la transition de la caméra. */
export async function settle(page) {
  await page.waitForFunction(() => !window.experience.camera.transition)
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
}

export const MODES = ['sqrt', 'real', 'log', 'rails', 'power']
