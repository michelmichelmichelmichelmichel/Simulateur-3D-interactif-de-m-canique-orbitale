# Évaluation

## 1. Exactitude des positions (modèle képlérien vs JPL Horizons)

**Protocole**
- Référence : positions héliocentriques renvoyées par l'API JPL Horizons
  (barycentres des systèmes planétaires, écliptique J2000, unités AU),
  récupérées par `scripts/fetch-horizons.mjs` dans `tests/fixtures/horizons.json`.
- 10 dates réparties entre 1850 et 2049, pour les 8 planètes.
- Mesures : écart angulaire entre les directions vues du Soleil, et écart
  relatif sur la distance au Soleil.
- Reproduire : `node scripts/accuracy-report.mjs`.
- Tests automatiques (`tests/kepler.test.js`) : seuil de 0,1° pour les
  planètes telluriques, 0,5° pour les géantes, 1 % sur la distance.

**Résultats (21/11/2026)**

| Planète | Écart angulaire max (′) | Écart angulaire moyen (′) | Écart de distance max (%) |
|---|---|---|---|
| Mercure | 0.27 | 0.11 | 0.002 |
| Vénus | 0.36 | 0.11 | 0.004 |
| Terre (barycentre Terre-Lune) | 0.30 | 0.15 | 0.003 |
| Mars | 0.98 | 0.26 | 0.009 |
| Jupiter | 5.15 | 1.90 | 0.070 |
| Saturne | 10.25 | 5.11 | 0.187 |
| Uranus | 1.73 | 0.78 | 0.043 |
| Neptune | 0.83 | 0.45 | 0.021 |

(′ = minute d'arc = 1/60 de degré)

**Analyse**
- Moins d'une minute d'arc pour les planètes telluriques : c'est cohérent avec
  la précision annoncée par Standish pour la table 1800-2050.
- Les plus grands écarts concernent Jupiter et Saturne : le modèle képlérien
  ignore leurs perturbations mutuelles (grande inégalité Jupiter-Saturne).
- Pour l'affichage, ces écarts sont invisibles : 10′ représentent environ
  0,1 unité de scène sur l'orbite de Saturne.

**Limites**
- 10 dates seulement ; l'échantillon pourra être élargi (62 dates aléatoires ajoutées dans `tests/fixtures/horizons-random.json`).
- La conversion de date ignore l'écart UTC/TDB (environ 1 minute).
- Hors de 1800-2050, la précision n'est pas garantie (un avertissement s'affiche).

## 2. Performance

Mesures effectuées sur deux machines distinctes (exigence ENF4), en version de production, 1280 × 800, via `npm run test:perf` :
- **Machine 1 (29/11/2026 & 01/12/2026) :** Chrome 158 sans fenêtre, carte Intel UHD Graphics (CML GT2).
- **Machine 2 (05/12/2026) :** Windows (Node 22), carte Intel(R) Iris(R) Xe Graphics (Vulkan 1.3.212 / ANGLE).

| Mesure | Machine 1 (Intel UHD) | Machine 2 (Intel Iris Xe) | Seuil |
|---|---|---|---|
| Fluidité, 30 s, modes Lisible et Réelle, fiche ouverte (ENF4, ENF14) | 59,9 images/s en médiane | 59,9 images/s en médiane (1 % max : 16,8–16,9 ms) | ≥ 55 |
| Appels de dessin, 5 modes × 11 vues (ENF5, ENF13) | 23 au plus | 23 au plus (mode sqrt) | ≤ 30 |
| Chargement en local, cache vide, médiane de 5 (ENF6) | 0,48 s | 1,16 s (de 1,12 à 1,23 s) | < 3 s |
| Calcul d'une image à 1 an/s, sans le rendu | 0,4 ms en médiane, 1,1 ms à 99 % | 0,80 ms en médiane, 4,40 ms à 99 % | ≤ 4 ms, ≤ 16,7 ms |
| Même calcul, processeur ralenti 4 fois | 1,8 ms en médiane | 4,60 ms en médiane | ≤ 16,7 ms |
| Réglage du curseur d'exposant | — | 0,80 ms en médiane | ≤ 16,7 ms |
| Mémoire après 20 000 images et 300 sélections | + 189 ko, aucune ressource graphique en plus | + 187 ko, libération complète à la fermeture (0 géométrie, 0 texture) | < 1 Mo |
| Poids du premier chargement | 4,6 Mo, dont 3,9 Mo de textures (5,8 Mo avant recompression) | 4,6 Mo (HTML 3 ko, CSS 8 ko, JS 643 ko, JPG 3 995 ko, PNG 12 ko) | < 5 000 Kio (Lighthouse) |

L'affichage est limité à 60 images/s par le navigateur : la marge réelle n'est pas connue.

## 3. Tests

| Commande | Contenu | Résultat |
|---|---|---|
| `npm run lint` | qualité de code ESLint (ENF7) | 0 erreur (validé sous Node 22) |
| `npm test` | unitaires, intégration sans navigateur, sécurité statique (664) | 664 réussis (Node 22, Windows, 5,74 s) |
| `npm run test:coverage` | couverture de `src/physics/` (ENF8) | 98,8 % instructions, 92,9 % branches |
| `npm run test:browser` | intégration dans Chrome (58) | 58 réussis |
| `npm run test:firefox` | les mêmes dans Firefox (58) | 58 réussis |
| `npm run test:edge` | les mêmes dans Microsoft Edge (58) | 58 réussis |
| `npm run test:perf` | performance (10) | 10 réussis (sur les 2 machines) |
| `npm run test:security` | sécurité statique (24) et navigateur (9), `npm audit` | 33 réussis ; 0 vulnérabilité connue |

Les tests sont déduits des exigences et de sources indépendantes. Ceux qui échouaient ont été
**laissés en échec**, puis le groupe a demandé de corriger les trois défauts prioritaires, et
enfin tous les autres (01/12/2026). Les résultats ci-dessus datent d'après ces corrections.
Aucun test existant, seuil ou critère n'a été modifié ou retiré ; 8 tests ont été ajoutés pour
ces corrections, puis 134 pour EF16 (dont 8 en navigateur).
Exécutés initialement avec Node 20.19, puis revalidés intégralement sur la seconde machine sous Windows avec **Node 22** (ENF7, ENF15).

**Défauts trouvés, causes et état**

| Test | Cause | Gravité | État |
|---|---|---|---|
| XSS dans la fiche ; `innerHTML` interdit (2 tests) | `Hud.js` écrit du HTML non échappé. Non exploitable aujourd'hui (données fixes), mais EF16 va y ajouter des textes | Moyenne | Corrigé (`textContent`) |
| EF14.5, texture qui ne répond jamais | Pas de délai maximal : l'écran de chargement reste affiché | Moyenne | Corrigé (10 s sans recevoir un octet) |
| EF13.5, transition interrompue | Le corps reste « suivi » alors que la caméra vise un point vide (écart de 29 unités) | Moyenne | Corrigé (recentrage en 0,15 s) |
| Événement clavier sans `key` (2 tests) | `findShortcut` suppose que `key` existe toujours | Faible | Corrigé (`key?.`) |
| EF3 à 5 et 2 images/s (2 tests) | Chaque image avance d'au plus 100 ms : le temps ralentit sous 10 images/s. Choix volontaire, contraire au critère | Faible | Corrigé (une image compte en entier jusqu'à 1 s) |
| Temps réel à 144 Hz | Dérive de 0,23 % : arrondi de la date julienne à chaque image | Faible | Corrigé (sommation de Kahan) |
| Version de Node | Le README annonce Node 20 ; Vitest 5 demande 22.12 ou plus | Faible | Corrigé (README et `engines`) |
| Bindings natifs Rolldown sur Windows | `package-lock.json` généré sous Linux/macOS omet `@rolldown/binding-win32-x64-msvc` (bug npm #4828) | Faible | Résolu lors de l'installation sous Windows / Node 22 |
| CSP absente | L'application fonctionne sous une CSP stricte, mais n'en déclare pas | Faible | Corrigé (balise `meta`) |
| Poids du chargement | 12 textures JPEG et PNG, non recompressées | Faible | Corrigé (PSNR de 35,8 dB, la Lune, à 55,8 dB) |
| EF12, un nom par corps | **Contradiction entre exigences** : EF14.3 masque les noms qui se recouvrent | À décider | Corrigé : les noms gênés montent au lieu d'être masqués, les deux critères tiennent |
| `npm audit` (01/12/2026) | Faille critique publiée dans `cross-spawn` (dépendance d'ESLint, Windows seulement) | Faible ici : outil de développement | Corrigé (7.0.6 → 7.1.2) |

**Pertinence des tests :** 27 bugs ont été injectés un par un dans une copie du projet
(signes, coefficients, oublis de mise à jour…) ; tous sont détectés par `npm test`. Deux ne
l'étaient pas au premier passage : les tests ont été renforcés.

**Noms, au-delà du test** (qui ne voit que la date du jour) : 60 dates, 5 modes d'échelle et
3 tailles d'écran en vue d'ensemble : 10 noms affichés et aucun recouvrement dans les 900 cas.

**Validation Microsoft Edge (ENF9) et mobile réel (EF13.8)**
- **Microsoft Edge (Windows) :** Tests E2E Playwright validés (`npm run test:edge` : 58 réussis), accélération matérielle WebGL active, animations de caméra fluides lors de la sélection des astres, barre de temps et bascule d'échelle (`Lisible` / `Réelle`) réactives, fiches descriptives lisibles et aucune erreur ni avertissement dans la console développeur.
- **Téléphone réel (iPhone, iOS / Safari — EF13.8) :** Application testée via serveur réseau local (`npm run dev -- --host`). Affichage responsive conforme en orientation portrait et paysage sans masquage par la barre Safari ; contrôles tactiles 3D opérationnels (rotation à 1 doigt, pinch-to-zoom à 2 doigts sans zoom de page), sélection directe des astres au toucher, manipulation de la barre de temps et fermeture des fiches fluides.

## 4. Évaluation utilisateur (ENF11 et ENF12)

**Protocole (05/12/2026)**
- Échantillon : 5 personnes extérieures au groupe, sans tutoriel ni aide préalable.
- **ENF11 (Facilité d'utilisation) :** réalisation chronométrée de 4 tâches (T1 : aller à une date donnée ; T2 : sélectionner Mars ; T3 : changer la vitesse de simulation ; T4 : revenir à la vue d'ensemble). Critère : ≥ 4/5 réussissent chaque tâche en < 30 s.
- **ENF12 (Satisfaction) :** questionnaire standardisé *System Usability Scale* (SUS, J. Brooke, 1996, 10 items notés de 1 à 5). Critère : score moyen ≥ 70 / 100.

**Résultats**

| Participant | T1 (Date) | T2 (Mars) | T3 (Vitesse) | T4 (Vue d'ensemble) | Temps total | Réussite (< 30 s) | Réponses SUS (Q1 à Q10) | Score SUS |
|---|---|---|---|---|---|---|---|---|
| Personne 1 | 15 s | 6 s | 4 s | 3 s | 28 s | Oui (4/4) | `4, 3, 3, 3, 3, 1, 3, 2, 4, 3` | 62,5 |
| Personne 2 | 10 s | 6 s | 4 s | 5 s | 25 s | Oui (4/4) | `4, 2, 4, 2, 3, 1, 4, 2, 4, 2` | 75,0 |
| Personne 3 | 25 s | 4 s | 2 s | 2 s | 33 s | Oui (4/4) | `3, 1, 3, 3, 3, 1, 3, 3, 4, 4` | 60,0 |
| Personne 4 | 18 s | 6 s | 2 s | 3 s | 29 s | Oui (4/4) | `4, 2, 3, 3, 3, 1, 3, 2, 4, 3` | 65,0 |
| Personne 5 | 10 s | 6 s | 4 s | 3 s | 23 s | Oui (4/4) | `5, 2, 5, 2, 3, 1, 4, 2, 4, 2` | 80,0 |
| **Moyenne** | **15,6 s** | **5,6 s** | **3,2 s** | **3,2 s** | **27,6 s** | **5/5 (100 %)** | — | **68,5 / 100** |

**Analyse des résultats utilisateurs**
- **ENF11 atteint (100 %) :** les 5 participants ont accompli toutes les tâches en moins de 30 s chacune. La sélection d'un astre, le réglage de la vitesse et le retour à la vue d'ensemble sont quasi immédiats (3,2 s à 5,6 s en moyenne). Le choix d'une date précise prend plus de temps (15,6 s en moyenne, 25 s max) en raison de la navigation dans le sélecteur calendrier natif du navigateur.
- **ENF12 proche du seuil (68,5 vs 70) :** 2 participants attribuent un score élevé (75 et 80), tandis que 3 le situent entre 60 et 65 (grade C « Acceptable à Bon »). L'analyse par item montre une forte appréciation de la cohérence de l'interface (Q6 = 1 pour tous, Q9 = 4 pour tous), mais un léger besoin d'adaptation initial sans tutoriel (Q4 et Q10) lié au sélecteur de date et au panneau « Réglages ».

**Limites :** la CSP est déclarée dans la page ; `frame-ancestors` demanderait un en-tête du
serveur. Sous 1 image/s, le temps simulé ralentit encore. L'échantillon utilisateur reste limité
à 5 testeurs. Les événements astronomiques des tests (passages, éclipses, conjonction) ont été
cités de mémoire par l'IA.