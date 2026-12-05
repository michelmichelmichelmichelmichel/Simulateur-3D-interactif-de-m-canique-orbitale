import { defineConfig } from '@playwright/test'

/**
 * Tests dans un vrai navigateur, sur la version de PRODUCTION (vite build + preview).
 * Chrome : celui du système. Firefox : `npx playwright install firefox` une fois.
 */
const PORT = 4179
const chrome = { channel: 'chrome' }
const edge = { channel: 'msedge' }
// Carte graphique réelle, même sans fenêtre : sans Vulkan, Chrome repasse en rendu logiciel.
// Les tests de fluidité sont ignorés si la carte n'est pas disponible.
const chromeWithGpu = {
  ...chrome,
  launchOptions: { args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] },
}

export default defineConfig({
  testDir: 'tests/browser',
  // Un seul navigateur à la fois : des tests simultanés fausseraient les mesures
  workers: 1,
  timeout: 90_000,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, viewport: { width: 1280, height: 800 }, trace: 'off' },
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort --open false`,
    port: PORT,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'chrome', testMatch: 'fonctionnel.spec.js', use: chrome },
    { name: 'edge', testMatch: 'fonctionnel.spec.js', use: edge },
    {
      name: 'firefox',
      testMatch: 'fonctionnel.spec.js',
      use: { browserName: 'firefox', launchOptions: { firefoxUserPrefs: { 'webgl.force-enabled': true } } },
    },
    { name: 'performance', testMatch: 'performance.spec.js', use: chromeWithGpu, timeout: 180_000 },
    { name: 'securite', testMatch: 'securite.spec.js', use: chrome },
  ],
})
