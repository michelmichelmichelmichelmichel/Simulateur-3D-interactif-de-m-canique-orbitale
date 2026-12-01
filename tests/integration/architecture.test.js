import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const root = new URL('../../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const files = (dir) =>
  readdirSync(new URL(dir, root), { recursive: true })
    .filter((name) => name.endsWith('.js'))
    .map((name) => dir + name)

describe('Contraintes d’architecture', () => {
  it.each(files('src/physics/'))('ENF8, ENF16 : %s ne dépend ni de Three.js, ni de la page, ni de l’affichage', (path) => {
    const code = read(path).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    expect(code).not.toMatch(/from\s+['"]three/)
    expect(code).not.toMatch(/from\s+['"]\.\.\/(Experience|data)/)
    expect(code).not.toMatch(/\b(document|window)\./)
  })

  it('EF7 : chaque texture déclarée existe dans public/', () => {
    const paths = [...read('src/Experience/sources.js').matchAll(/path: '([^']+)'/g)].map((m) => m[1])
    expect(paths).toHaveLength(12)
    for (const path of paths) expect(() => readFileSync(new URL(`public/${path}`, root))).not.toThrow()
  })

  it('chaque texture utilisée par les données est déclarée', () => {
    const declared = [...read('src/Experience/sources.js').matchAll(/name: '([^']+)'/g)].map((m) => m[1])
    const used = [...read('src/data/planets.js').matchAll(/[tT]exture: '([^']+)'/g)].map((m) => m[1])
    expect(used.filter((name) => !declared.includes(name))).toEqual([])
  })

  it('la version de Node annoncée dans le README suffit aux outils installés', () => {
    const announced = Number(/Node\.js (\d+)/.exec(read('README.md'))[1])
    const tooNew = []
    for (const name of Object.keys(JSON.parse(read('package.json')).devDependencies)) {
      const { engines } = JSON.parse(read(`node_modules/${name}/package.json`))
      const accepted = (engines?.node ?? '*').split('||').some((range) => {
        const exact = /\^\s*(\d+)/.exec(range)
        const minimum = />=\s*(\d+)/.exec(range)
        return exact ? Number(exact[1]) === announced : minimum ? announced >= Number(minimum[1]) : true
      })
      if (!accepted) tooNew.push(`${name} : ${engines.node}`)
    }
    expect(tooNew).toEqual([])
  })
})
