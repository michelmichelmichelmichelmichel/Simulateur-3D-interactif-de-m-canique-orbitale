import { defineConfig } from 'vitest/config'

export default defineConfig({
  server: {
    // Ouvre le navigateur au lancement de `npm run dev` (comme dans Three.js Journey)
    open: true,
  },
  test: {
    include: ['tests/**/*.test.js'],
    environment: 'node',
    coverage: {
      // ENF8 : couverture du calcul orbital
      reportOnFailure: true,
      include: ['src/physics/**/*.js'],
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
  },
})
