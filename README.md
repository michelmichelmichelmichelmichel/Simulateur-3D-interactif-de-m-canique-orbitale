# Simulateur 3D interactif de mécanique orbitale


Projet intégré du module **IA avancée pour le développement logiciel** (M2, 2026–2027).
**Dépôt GitHub :** https://github.com/michelmichelmichelmichelmichel/Simulateur-3D-interactif-de-m-canique-orbitale
**Application en ligne :** https://systeme-solaire-3d.vercel.app (hébergée sur Vercel)

## Présentation

Visualiseur 3D du système solaire accessible depuis le navigateur, développé avec
Three.js. Les positions des planètes sont calculées à partir de leurs éléments
orbitaux (modèle képlérien, données JPL) et seront comparées aux éphémérides de
référence JPL Horizons. Le projet sert de support à l'étude d'une collaboration
humain–IA (Claude Code) dans une activité de génie logiciel.

> **Évolution du sujet.** L'inscription initiale (reproduite ci-dessous) annonçait
> une simulation N-corps en TypeScript. Le groupe a choisi un modèle képlérien en
> JavaScript ; la justification figure dans `ai-traces/JOURNAL.md`.

## Lancer le projet

Prérequis : Node.js 22 (22.13 ou plus récent) ou 24, exigé par Vitest et ESLint.

```bash
npm install
npm run dev     # serveur de développement
npm test        # tests unitaires, d'intégration et de sécurité statique (Vitest)
npm run test:coverage   # couverture du calcul orbital
npm run test:browser    # intégration dans Chrome (Playwright)
npm run test:firefox    # la même dans Firefox (npx playwright install firefox)
npm run test:perf       # performance
npm run test:security   # sécurité et dépendances
npm run lint    # analyse statique (ESLint)
npm run build   # build de production dans dist/
npm run test:edge # intégration dans Microsoft Edge (Playwright)
```

Ajouter `#debug` à l'URL pour afficher le panneau de réglages (lil-gui).

## Organisation du dépôt

| Dossier / fichier | Contenu |
|---|---|
| `src/` | Code source (architecture `Experience` de Three.js Journey) |
| `tests/` | Tests Vitest |
| `docs/` | Exigences, choix d'architecture, évaluation |
| `ai-traces/` | Traces complètes des interactions avec l'IA + `JOURNAL.md` |
| `report/` | Rapport final (PDF) |
| `CLAUDE.md` | Contexte fourni à l'IA (versionné) |

## Sources et crédits

- **Éléments orbitaux** : E. M. Standish, *Keplerian Elements for Approximate
  Positions of the Major Planets*, JPL —
  https://ssd.jpl.nasa.gov/planets/approx_pos.html
- **Positions de référence** : JPL Horizons — https://ssd.jpl.nasa.gov/horizons/
- **Axes et rotation des planètes** : B. A. Archinal et al., *Report of the IAU
  Working Group on Cartographic Coordinates and Rotational Elements: 2009*,
  Celestial Mechanics and Dynamical Astronomy 109 (2011), p. 101–135.
- **Rayons, inclinaisons des axes et périodes de rotation (valeurs de référence
  des tests)** : NASA Planetary Fact Sheet —
  https://nssdc.gsfc.nasa.gov/planetary/factsheet/
- **Fiches d'information** : NASA Planetary Fact Sheet (`scripts/fetch-factsheet.mjs`) ; textes
  rédigés d'après les pages NASA Science citées dans chaque fiche.
- **Position de la Lune** : J. Meeus, *Astronomical Algorithms*, 2ᵉ éd., Willmann-Bell
  (1998), chapitres 47 et 48. Vérifiée contre JPL Horizons
  (`scripts/fetch-horizons-moon.mjs`).
- **Rotation et dimensions de la Lune** : rapport UAI 2009 (ci-dessus) et NASA Moon Fact
  Sheet — https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html
- **Textures** (`public/textures/`) : [Solar System Scope](https://www.solarsystemscope.com/textures/),
  sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modification : JPEG
  recompressés (qualité 88, couleurs sans sous-échantillonnage, Pillow 11.1), même taille en
  pixels ; les anneaux (PNG) sont d'origine.
- **Terre jour/nuit et atmosphère** : principe des shaders inspiré de la leçon « Earth
  Shaders » de Three.js Journey ; crépuscule nautique (12°) selon la définition de
  l'US Naval Observatory (Soleil à 12° sous l'horizon).
- **Architecture du code** : inspirée de la leçon « Code structuring for bigger
  projects » du cours Three.js Journey (Bruno Simon).

## Traces des interactions avec l'IA

Voir [`ai-traces/README.md`](ai-traces/README.md).

## Version de remise


* **Dépôt officiel :** https://github.com/michelmichelmichelmichelmichel/Simulateur-3D-interactif-de-m-canique-orbitale
* **Version correspondant à la remise eLearn :** tag Git `rendu-final` 
* **Rapport final :** (./rapport_final.pdf)

---

## Inscription initiale (texte d'origine)

Dans le cadre du projet intégré du module IA avancée pour le développement logiciel, nous souhaitons inscrire notre groupe avec les informations suivantes :
​Titre du projet : Simulateur 3D interactif de mécanique orbitale (N-Body) en WebGL
​Description : Développement d'une application web de simulation gravitationnelle en 3D utilisant TypeScript et Three.js, permettant de visualiser et manipuler des systèmes planétaires en temps réel. Le projet mobilisera l'IA pour concevoir et comparer différents intégrateurs physiques (Euler, Verlet), optimiser le rendu WebGL (shaders, buffers circulaires) et automatiser les tests de conservation d'énergie.
