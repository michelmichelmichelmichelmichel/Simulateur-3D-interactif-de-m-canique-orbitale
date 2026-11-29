import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * Sécurité, sans navigateur : dépendances, secrets, code dangereux, configuration.
 * Référence : OWASP Top 10 (2021) et OWASP Cheat Sheet Series.
 */
const root = new URL('../../', import.meta.url)
const tracked = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 })
  .split('\0')
  .filter(Boolean)
const isText = (path) => /\.(js|mjs|json|jsonl|md|html|css|glsl|yml|yaml)$|^\.gitignore$/.test(path)
const read = (path) => readFileSync(new URL(path.split('/').map(encodeURIComponent).join('/'), root), 'utf8')
const texts = tracked.filter(isText).map((path) => ({ path, text: read(path) }))
const matches = (pattern, keep = () => true) =>
  texts.flatMap(({ path, text }) => [...text.matchAll(pattern)].map((m) => m[0]).filter(keep).map(() => path))
    // On ne recopie pas le secret trouvé dans le rapport : seulement le fichier
    .filter((path, i, all) => all.indexOf(path) === i)

describe('Données sensibles dans le dépôt', () => {
  it('aucune adresse e-mail personnelle (ai-traces/README.md annonce qu’elles sont masquées)', () => {
    const allowed = /^(noreply@anthropic\.com|[\w.+-]+@example\.(com|org)|[\w.+-]+@users\.noreply\.github\.com)$/i
    // Domaines de messagerie : évite les faux positifs (paquets npm, « three@0.187.js »)
    const pattern = /[\w.+-]+@(?:[\w-]+\.)+(?:com|fr|org|net|edu|eu|io)\b/gi
    expect(matches(pattern, (found) => !allowed.test(found))).toEqual([])
  })

  it.each([
    ['clé AWS', /\bAKIA[0-9A-Z]{16}\b/g],
    ['jeton GitHub', /\b(?:gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,})/g],
    ['clé API Anthropic ou OpenAI', /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{32,}/g],
    ['clé Google', /\bAIza[0-9A-Za-z_-]{35}\b/g],
    ['clé privée', new RegExp('-----BEGIN [A-Z ]*' + 'PRIVATE KEY-----', 'g')],
    ['jeton JWT', /\beyJ[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/g],
  ])('aucune %s', (_, pattern) => expect(matches(pattern)).toEqual([]))

  it('aucun fichier sensible versionné (.env, clés, réglages locaux)', () => {
    expect(tracked.filter((path) => /(^|\/)(\.env(\..*)?|id_rsa|.*\.(pem|key|p12)|settings\.local\.json)$/.test(path))).toEqual([])
  })

  it('aucune texture ne contient de coordonnées GPS', () => {
    for (const path of tracked.filter((p) => /\.jpe?g$/.test(p))) {
      const bytes = readFileSync(new URL(path, root))
      const exif = bytes.indexOf('Exif\0\0', 0, 'latin1')
      if (exif < 0) continue
      const tiff = exif + 6
      const little = bytes.toString('latin1', tiff, tiff + 2) === 'II'
      const u16 = (o) => (little ? bytes.readUInt16LE(o) : bytes.readUInt16BE(o))
      const u32 = (o) => (little ? bytes.readUInt32LE(o) : bytes.readUInt32BE(o))
      const ifd = tiff + u32(tiff + 4)
      const tags = Array.from({ length: u16(ifd) }, (_, i) => u16(ifd + 2 + 12 * i))
      expect(tags, path).not.toContain(0x8825)
    }
  })
})

describe('Chaîne d’approvisionnement (OWASP A06, A08)', () => {
  const lock = JSON.parse(read('package-lock.json'))
  const packages = Object.entries(lock.packages).filter(([name, p]) => name && !p.link)

  it('chaque paquet vient du registre npm officiel, en HTTPS, avec une empreinte SHA-512', () => {
    const bad = packages.filter(([, p]) => !p.resolved?.startsWith('https://registry.npmjs.org/') || !p.integrity?.startsWith('sha512-'))
    expect(bad.map(([name]) => name)).toEqual([])
  })

  it('le fichier de verrouillage correspond à package.json', () => {
    const { dependencies, devDependencies } = JSON.parse(read('package.json'))
    expect(lock.packages[''].dependencies).toEqual(dependencies)
    expect(lock.packages[''].devDependencies).toEqual(devDependencies)
  })

  it('seuls les paquets connus exécutent un script à l’installation', () => {
    const scripts = packages.filter(([, p]) => p.hasInstallScript).map(([name]) => name.replace('node_modules/', ''))
    expect(scripts.filter((name) => !name.endsWith('fsevents'))).toEqual([])
  })

  it('seules Three.js et lil-gui sont livrées à l’utilisateur', () => {
    expect(Object.keys(JSON.parse(read('package.json')).dependencies).sort()).toEqual(['lil-gui', 'three'])
  })
})

describe('Code de l’application (OWASP A03 : injection)', () => {
  const sources = texts.filter(({ path }) => path.startsWith('src/') && path.endsWith('.js'))

  it.each([
    ['eval', /\beval\s*\(/],
    ['new Function', /new\s+Function\s*\(/],
    ['document.write', /document\.write/],
    ['setTimeout avec du texte', /set(?:Timeout|Interval)\s*\(\s*['"`]/],
    ['insertAdjacentHTML ou outerHTML', /insertAdjacentHTML|outerHTML\s*=/],
    ['innerHTML', /innerHTML\s*=(?!=)/],
  ])('n’utilise pas %s', (_, pattern) => {
    expect(sources.filter(({ text }) => pattern.test(text.replace(/\/\*[\s\S]*?\*\//g, ''))).map(({ path }) => path)).toEqual([])
  })

  it('ne charge rien depuis un autre site (confidentialité, disponibilité)', () => {
    const external = texts.filter(({ path, text }) => {
      if (!/^(src\/|index\.html)/.test(path)) return false
      const code = text.replace(/\/\*[\s\S]*?\*\/|\/\/ .*|<!--[\s\S]*?-->/g, '').replace(/^\s*\*.*$/gm, '')
      return /(?:src|href|url\(|fetch\(|import\s*\(|from)\s*=?\s*['"(]?\s*(?:https?:)?\/\//.test(code)
    })
    expect(external.map(({ path }) => path)).toEqual([])
  })

  it('n’enregistre rien chez l’utilisateur (cookies, stockage)', () => {
    expect(sources.filter(({ text }) => /document\.cookie|localStorage|sessionStorage|indexedDB/.test(text)).map(({ path }) => path)).toEqual([])
  })
})

describe('Configuration (OWASP A05)', () => {
  it('la page déclare une politique de sécurité du contenu (CSP) qui interdit le code étranger', () => {
    const html = read('index.html')
    const csp = /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i.exec(html)?.[1] ?? ''
    expect(csp).toMatch(/default-src 'self'|script-src 'self'/)
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/)
  })

  it('aucun script ni gestionnaire d’événement en ligne dans la page', () => {
    const html = read('index.html')
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/i)
    expect(html).not.toMatch(/\son\w+\s*=/i)
  })

  it('le serveur de développement n’est pas ouvert au réseau', () => {
    expect(read('vite.config.js')).not.toMatch(/host\s*:\s*(true|['"]0\.0\.0\.0)/)
    expect(read('package.json')).not.toMatch(/--host/)
  })
})
