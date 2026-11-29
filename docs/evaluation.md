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
- 10 dates seulement ; l'échantillon pourra être élargi.
- La conversion de date ignore l'écart UTC/TDB (environ 1 minute).
- Hors de 1800-2050, la précision n'est pas garantie (un avertissement s'affiche).

## 2. Performance

Mesures du 29/11/2026, version de production, Chrome 158 sans fenêtre, 1280 × 800, carte
Intel UHD Graphics (CML GT2). Reproduire : `npm run test:perf`. **Une seule machine ;
ENF4 en demande deux.**

| Mesure | Résultat | Seuil |
|---|---|---|
| Fluidité, 30 s, modes Lisible et Réelle, fiche ouverte (ENF4, ENF14) | 59,9 images/s en médiane | ≥ 55 |
| Appels de dessin, 5 modes × 11 vues (ENF5, ENF13) | 23 au plus | ≤ 30 |
| Chargement en local, cache vide, médiane de 5 (ENF6) | 0,46 s (0,43 s avant le délai maximal de chargement) | < 3 s |
| Calcul d'une image à 1 an/s, sans le rendu | 0,4 ms en médiane, 1,0 ms à 99 % | ≤ 4 ms, ≤ 16,7 ms |
| Même calcul, processeur ralenti 4 fois | 1,6 ms en médiane | ≤ 16,7 ms |
| Mémoire après 20 000 images et 300 sélections | + 145 ko, aucune ressource graphique en plus | < 1 Mo |
| Poids du premier chargement | **5,8 Mo, dont 5,2 Mo de textures : échec** | < 5 000 Kio (Lighthouse) |

L'affichage est limité à 60 images/s par le navigateur : la marge réelle n'est pas connue.

## 3. Tests

| Commande | Contenu | Résultat |
|---|---|---|
| `npm test` | unitaires, intégration sans navigateur, sécurité statique (531) | 525 réussis, 6 échecs |
| `npm run test:coverage` | couverture de `src/physics/` (ENF8) | 98,6 % instructions, 92,9 % branches |
| `npm run test:browser` | intégration dans Chrome (49) | 47 réussis, 2 échecs |
| `npm run test:firefox` | les mêmes dans Firefox (49) | 48 réussis, 1 échec |
| `npm run test:perf` | performance (10) | 9 réussis, 1 échec |
| `npm run test:security` | sécurité statique (24) et navigateur (9), `npm audit` | 1 et 0 échec ; 0 vulnérabilité connue |

Les tests sont déduits des exigences et de sources indépendantes. Ceux qui échouent ont été
**laissés en échec**, puis le groupe a demandé de corriger les trois défauts prioritaires. Les
résultats ci-dessus datent d'après ces corrections. Aucun seuil ni critère n'a été modifié.

**Défauts trouvés, causes et état**

| Test | Cause | Gravité | État |
|---|---|---|---|
| XSS dans la fiche ; `innerHTML` interdit (2 tests) | `Hud.js` écrit du HTML non échappé. Non exploitable aujourd'hui (données fixes), mais EF16 va y ajouter des textes | Moyenne | Corrigé (`textContent`) |
| EF14.5, texture qui ne répond jamais | Pas de délai maximal : l'écran de chargement reste affiché | Moyenne | Corrigé (10 s sans recevoir un octet) |
| EF13.5, transition interrompue | Le corps reste « suivi » alors que la caméra vise un point vide (écart de 29 unités) | Moyenne | Corrigé (recentrage en 0,15 s) |
| Événement clavier sans `key` (2 tests) | `findShortcut` suppose que `key` existe toujours | Faible | Ouvert |
| EF3 à 5 et 2 images/s (2 tests) | Chaque image avance d'au plus 100 ms : le temps ralentit sous 10 images/s. Choix volontaire, contraire au critère | Faible | Ouvert |
| Temps réel à 144 Hz | Dérive de 0,23 % : arrondi de la date julienne à chaque image | Faible | Ouvert |
| Version de Node | Le README annonce Node 20 ; Vitest 5 demande 22.12 ou plus | Faible | Ouvert |
| CSP absente | L'application fonctionne sous une CSP stricte, mais n'en déclare pas | Faible | Ouvert |
| Poids du chargement | 12 textures JPEG et PNG, non recompressées | Faible | Ouvert |
| EF12, un nom par corps | **Contradiction entre exigences** : EF14.3 masque les noms qui se recouvrent | À décider | Ouvert |

**Pertinence des tests :** 27 bugs ont été injectés un par un dans une copie du projet
(signes, coefficients, oublis de mise à jour…) ; tous sont détectés par `npm test`. Deux ne
l'étaient pas au premier passage : les tests ont été renforcés.

**Limites :** Edge et un vrai téléphone ne sont pas testés. Les événements astronomiques des
tests (passages, éclipses, conjonction) ont été cités de mémoire par l'IA.
