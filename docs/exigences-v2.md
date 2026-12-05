# Exigences, version 2 : interface, Lune et fiches d'information

> **Date de rédaction : 29/11/2026, avant tout développement de ces exigences.**
> Les thèmes ont été demandés par le groupe ; le découpage, les priorités et les
> seuils ont été **proposés par l'IA, puis validés par le groupe** (voir partie 7).
> Ce document complète [`exigences.md`](exigences.md) (EF1 à EF12, ENF1 à ENF10),
> qui reste valable.

## 1. Objectif et périmètre

| Exigence | Thème | Sous-exigences |
|---|---|---|
| [EF13](#ef13--interface-plus-facile-à-manipuler) | Interface plus facile à manipuler | 8 |
| [EF14](#ef14--interface-plus-agréable-à-regarder) | Interface plus agréable à regarder | 6 |
| [EF15](#ef15--la-lune-autour-de-la-terre) | La Lune autour de la Terre | 7 |
| [EF16](#ef16--fiches-dinformation-plus-complètes) | Fiches d'information plus complètes | 7 |

**Changement de périmètre :** `exigences.md` excluait tous les satellites naturels.
La Lune entre dans le périmètre ; les autres satellites restent exclus, ainsi que
les éclipses (décision du groupe).

**Priorités :** *Indispensable* (l'exigence n'a pas de sens sans elle),
*Souhaitable*, *Optionnel* (seulement s'il reste du temps).

**État :** *À faire*, *En cours* ou *Fait*. Une exigence est faite quand toutes ses
sous-exigences indispensables le sont. Tout était *À faire* à la
date de rédaction.

## 2. Constat de départ

Ce que les exigences suivantes corrigent dans l'interface actuelle :

- toutes les commandes sont dans un panneau technique (lil-gui), sans version
  pour petit écran et qui tronque certains libellés (« Lisible (racine carrée) ») ;
- changer de vitesse ou mettre en pause demande de chercher dans ce panneau, et aller
  à une date oblige à la taper au format AAAA-MM-JJ ;
- il faut viser une planète, parfois de quelques pixels, pour la sélectionner ;
- la caméra saute d'un corps à l'autre sans transition ;
- les noms du Soleil et des planètes proches se chevauchent en vue d'ensemble ;
- la fiche ne donne que trois valeurs : distance au Soleil, rotation, inclinaison.

## 3. Exigences fonctionnelles

### EF13 — Interface plus facile à manipuler

| Id | Sous-exigence | Priorité | Critère d'acceptation | Vérification | État |
|---|---|---|---|---|---|
| EF13.1 | Barre de temps en bas de l'écran : lecture/pause, sens, vitesse, date | Indispensable | Pause, sens et vitesse accessibles en 1 clic ; l'état affiché est toujours celui de l'horloge, même changé au clavier ou dans lil-gui, et inversement | Contrôle dans le navigateur | Fait |
| EF13.2 | Choisir la date dans un calendrier, avec un bouton « Aujourd'hui » | Indispensable | Aucune saisie au clavier nécessaire ; une date vide ou invalide ne change pas l'horloge | `tests/dateInput.test.js` + contrôle | Fait |
| EF13.3 | Liste des corps pour les sélectionner sans les viser | Indispensable | Le Soleil, les 8 planètes et la Lune sont accessibles en 2 clics au plus ; le corps sélectionné est mis en évidence | Contrôle dans le navigateur | Fait |
| EF13.4 | Bouton « Vue d'ensemble » | Indispensable | Libère la caméra et montre tout le système, dans les 5 modes d'échelle | `tests/cameraMotion.test.js` + contrôle | Fait |
| EF13.5 | Transition fluide de la caméra vers le corps choisi | Souhaitable | Durée entre 0,5 et 1,5 s ; arrive sur le corps même si le temps s'écoule ; interrompue par une action de l'utilisateur ; immédiate si le système demande moins d'animations | `tests/cameraMotion.test.js` + contrôle | Fait |
| EF13.6 | Réglages d'échelle et d'affichage dans le panneau lil-gui, conservé, repliable, libellés complets | Indispensable | Aucun libellé tronqué ; panneau fermé par défaut ; ne recouvre pas la nouvelle interface ; les 5 modes et toutes les options actuelles sont conservés | Contrôle dans le navigateur | Fait |
| EF13.7 | Utilisation au clavier et aide des raccourcis | Souhaitable | Chaque commande est atteignable avec Tab et a un focus visible ; Espace et Échap gardent leur rôle ; l'aide liste tous les raccourcis | `tests/shortcuts.test.js` + contrôle | Fait |
| EF13.8 | Utilisation sur téléphone et tablette | Souhaitable | À 360 × 640 px : aucun panneau hors écran, boutons d'au moins 44 × 44 px, la fiche laisse au moins la moitié de la hauteur à la scène | Mode appareil de Chrome + test réel sur iPhone (iOS / Safari) | Fait |

### EF14 — Interface plus agréable à regarder

| Id | Sous-exigence | Priorité | Critère d'acceptation | Vérification | État |
|---|---|---|---|---|---|
| EF14.1 | Style commun à tous les panneaux | Indispensable | Couleurs, espacements, arrondis et tailles de texte définis une seule fois (variables CSS) | `tests/style.test.js` | Fait |
| EF14.2 | Texte lisible sur la scène | Indispensable | Contraste ≥ 4,5:1 (WCAG 2.1, niveau AA), y compris devant le Soleil | `tests/style.test.js` (fond blanc et fond noir) + contrôle | Fait |
| EF14.3 | Noms des corps sans chevauchement | Indispensable | En vue d'ensemble, aucun nom visible n'en recouvre un autre ; le nom du corps sélectionné est toujours affiché | `tests/labelLayout.test.js` + contrôle | Fait |
| EF14.4 | Corps survolé ou sélectionné mis en évidence | Souhaitable | Le nom et l'orbite du corps se distinguent des autres ; le style normal revient ensuite | Contrôle dans le navigateur | Fait |
| EF14.5 | Écran de chargement avec progression | Souhaitable | Affiche l'avancement réel des textures ; disparaît même si une texture manque | Contrôle, une texture bloquée | Fait |
| EF14.6 | Mode « Interface masquée » | Optionnel | Une touche masque et réaffiche tout sauf la scène | Contrôle dans le navigateur | Fait |

### EF15 — La Lune autour de la Terre

| Id | Sous-exigence | Priorité | Critère d'acceptation | Vérification | État |
|---|---|---|---|---|---|
| EF15.1 | Calculer la position géocentrique de la Lune à une date (fonction pure, `src/physics/`) | Indispensable | Écart de direction < 0,5° et de distance < 1 % avec JPL Horizons, 10 dates de 1850 à 2049 | `tests/moon.test.js` | Fait |
| EF15.2 | Afficher la Lune texturée près de la Terre | Indispensable | Direction Terre → Lune conservée à 0,01° près dans la scène ; couleur unie si la texture manque | `tests/moon.test.js` + contrôle | Fait |
| EF15.3 | Distance et taille adaptées à l'affichage | Indispensable | Rapport des rayons Lune/Terre réel (0,273) ; dans les modes Lisible, Réelle, Logarithmique et Rails, la Lune ne touche ni la Terre et son halo, ni Vénus, ni Mars | `tests/moon.test.js`, 1800–2050 | Fait |
| EF15.4 | Tracer l'orbite de la Lune | Souhaitable | La Lune se trouve sur l'orbite tracée, à un rayon lunaire affiché près | `tests/moon.test.js` | Fait |
| EF15.5 | Même face toujours tournée vers la Terre | Indispensable | Le point de la Lune face à la Terre reste à moins de 9° du méridien origine en longitude et de 8° de l'équateur en latitude (librations) | `tests/moon.test.js` | Fait |
| EF15.6 | Phases de la Lune | Souhaitable | Fraction éclairée conforme à JPL Horizons à 2 points de pourcentage près ; face éclairée tournée vers le Soleil | `tests/moon.test.js` + contrôle | Fait |
| EF15.7 | Sélectionner, suivre et nommer la Lune | Indispensable | Mêmes actions que pour une planète (EF4, EF12) ; la caméra s'approche assez pour que la Lune occupe au moins 1/8 de la hauteur de l'écran | Contrôle dans le navigateur | Fait |

**Précision mesurée (10 dates, JPL Horizons) :** direction 0,023° au plus (seuil 0,5°),
distance 0,012 % (seuil 1 %), point face à la Terre 0,03°, fraction éclairée 0,03 point.

**Choix techniques retenus :**
- *Modèle de position :* théorie lunaire tronquée à ses principaux termes
  (J. Meeus, *Astronomical Algorithms*, 2ᵉ éd., chapitre 47). Une simple ellipse
  képlérienne, comme pour les planètes, ne suffit pas : le Soleil perturbe fortement
  l'orbite lunaire (l'évection seule déplace la Lune d'environ 1,27° en longitude).
- *Termes retenus :* 22 en longitude et distance, 13 en latitude, soit plus que le
  minimum nécessaire. Un second test à 0,05° détecte une erreur de coefficient, que le
  seuil de 0,5° laisserait passer.
- *Rotation :* modèle de l'UAI, comme pour les planètes (`rotation.js`).
- *Texture :* `2k_moon.jpg`, Solar System Scope, CC BY 4.0, environ 1 Mo.
- *Place disponible* (calculée par l'IA avec `kepler.js` et `scale.js`, 1800–2050,
  un point tous les 2 jours). L'atmosphère affichée de la Terre a un rayon de 0,63 et
  le rayon réel de la Lune, à l'échelle de la Terre affichée, vaut 0,164 :

| Mode | Distance min. Terre–Vénus (centres) | Distance min. Terre–Mars (centres) | Espace libre jusqu'à la surface de Vénus |
|---|---|---|---|
| Lisible | 1,72 | 2,08 | 1,14 |
| Réelle | 3,17 | 4,47 | 2,59 |
| Logarithmique | 3,53 | 3,84 | 2,95 |
| Rails réguliers | 7,00 | 7,00 | 6,42 |
| Personnalisée, p = 0,35 | 1,24 | 1,45 | 0,65 |
| Personnalisée, p = 0,2 | 0,73 | 0,86 | 0,14 |

  En mode Lisible, le centre de la Lune doit donc rester entre environ 0,79 et 0,98
  unité de celui de la Terre. Avec la règle de taille des planètes (racine carrée),
  la Lune aurait un rayon de 0,313 et ne tiendrait pas. À l'échelle de la Terre
  affichée, la distance réelle (60 rayons terrestres, soit 36 unités) dépasserait
  l'orbite de la Terre (12 unités).

### EF16 — Fiches d'information plus complètes

| Id | Sous-exigence | Priorité | Critère d'acceptation | Vérification | État |
|---|---|---|---|---|---|
| EF16.1 | Caractéristiques physiques : type, rayon, masse, gravité, température, nombre de satellites | Indispensable | Toutes les valeurs présentes pour le Soleil, les 8 planètes et la Lune ; égales à la source citée | `tests/factsheet.test.js` (valeurs comparées à la NASA) + relecture | Fait |
| EF16.2 | Orbite : demi-grand axe, excentricité, inclinaison, période de révolution | Indispensable | Calculée à partir des éléments du JPL déjà utilisés ; période conforme au NASA Fact Sheet à 0,5 % près | `tests/orbit.test.js` | Fait |
| EF16.3 | Valeurs en direct : distances au Soleil et à la Terre, vitesse orbitale, temps de trajet de la lumière | Indispensable | Mises à jour avec la date ; vitesse conforme à JPL Horizons à 1 % près ; distance à la Terre à 1 % près, hors conjonctions où l'écart absolu doit rester < 0,01 AU | `tests/orbit.test.js`, 62 dates, 1800–2050 | Fait |
| EF16.4 | Comparaison avec la Terre (rayon, masse, gravité) | Souhaitable | Rapport affiché à côté de la valeur ; 1 pour la Terre | `tests/factsheet.test.js` | Fait |
| EF16.5 | Présentation du corps et 2 ou 3 faits marquants | Souhaitable | 40 à 80 mots par corps, en français, avec sa source | `tests/factsheet.test.js` (longueur, source) + relecture par le groupe | Fait |
| EF16.6 | Fiche organisée en sections repliables, avec bouton de fermeture | Indispensable | Sections Présentation, Physique, Orbite et En direct ; unités affichées ; défilement si la fiche dépasse l'écran | `tests/browser/fonctionnel.spec.js` | Fait |
| EF16.7 | Sources et valeurs approchées signalées dans la fiche | Souhaitable | Lien vers la source ; mention quand une valeur est une moyenne | `tests/factsheet.test.js` et `tests/browser/fonctionnel.spec.js` | Fait |

**Source proposée :** NASA Planetary Fact Sheet
(https://nssdc.gsfc.nasa.gov/planetary/factsheet/), déjà utilisée par le projet.
Le nombre de satellites évolue : la date de consultation est indiquée dans la fiche.

**Précision mesurée (62 dates, JPL Horizons) :** vitesse à 0,34 % au plus (Neptune ; seuil
1 %), distance à la Terre à 0,17 % au plus (seuil 1 %), période à 0,007 % au plus (seuil 0,5 %).

**Choix techniques retenus :**
- *Période :* période **sidérale**, tirée de la variation de la longitude moyenne. Le tableau
  général de la NASA donne la période tropique (59 800 jours pour Neptune au lieu de
  60 189, soit 0,7 % d'écart) ; la comparaison utilise les fiches détaillées.
- *Vitesse :* équation des forces vives ; pour la Lune, dérivée de sa position.
- *Lune et Soleil :* les éléments du JPL ne contiennent pas la Lune. Son orbite est celle de
  la NASA Moon Fact Sheet, signalée comme moyenne. Le Soleil n'a pas de section Orbite.
- *Satellites de Jupiter :* la Fact Sheet en donne 95, la page NASA Science 115. La fiche
  affiche la première (95), source de l'exigence, et mentionne la seconde (115).
- *Ordre des sections :* En direct en premier, car c'est la seule qui change.

## 4. Exigences non fonctionnelles

| Id | Exigence | Critère d'acceptation | Méthode de mesure | État |
|---|---|---|---|---|
| ENF11 | Facilité d'utilisation | ≥ 4 personnes sur 5 réussissent seules, en moins de 30 s chacune, les 4 tâches : aller à une date, sélectionner Mars, changer de vitesse, revenir à la vue d'ensemble | Test avec 5 personnes extérieures au groupe | Atteint (5/5 réussis, moyenne 27,6 s au total ; voir `evaluation.md`) |
| ENF12 | Satisfaction | Score SUS moyen ≥ 70 | Questionnaire SUS (J. Brooke, 1996), mêmes personnes | Proche du seuil (68,5 / 100 ; 2 scores ≥ 75, 3 scores 60–65 ; voir `evaluation.md`) |
| ENF13 | Coût de rendu (précise ENF5) | Toujours ≤ 30 appels de dessin ; 21 avant la Lune, 23 avec elle et son orbite | `renderer.info.render.calls` | Atteint (23 appels sur les deux machines) |
| ENF14 | Fluidité de l'interface (précise ENF4) | Le seuil de ENF4 tient avec la fiche ouverte et le temps en marche | Comme ENF4 | Atteint sur les deux machines (59,9 images/s) |
| ENF15 | Non-régression | EF1 à EF12 restent satisfaites ; tous les tests existants passent | `npm test`, `npm run lint` + contrôle | Atteint (664/664 tests sous Node 22, 0 erreur ESLint ; voir `evaluation.md`) |
| ENF16 | Indépendance de l'interface et du calcul | Aucun import de Three.js dans `src/physics/` ; aucune donnée de fiche écrite dans le code d'affichage | `tests/integration/architecture.test.js` + relecture | Atteint (imports et données vérifiés) |

## 5. Ordre de réalisation proposé

| Étape | Contenu | Dépend de |
|---|---|---|
| 1 | Style commun, barre de temps, panneau de réglages : EF14.1, EF14.2, EF13.1, EF13.2, EF13.6 | — |
| 2 | Navigation : EF13.3, EF13.4, EF14.3 | Étape 1 |
| 3 | Lune : EF15.1, puis EF15.2, EF15.3, EF15.5, EF15.7 | EF13.3 pour la liste des corps |
| 4 | Fiches : EF16.1, EF16.2, EF16.3, EF16.6 | Étape 1 ; EF15.1 pour les valeurs de la Lune |
| 5 | Sous-exigences souhaitables | Étapes 1 à 4 |
| 6 | Mesures : ENF11 à ENF16 | Étapes 1 à 4 |
| 7 | Sous-exigences optionnelles, s'il reste du temps | Étape 6 |

Une sous-exigence correspond en général à un commit, avec ses tests.

## 6. Limites prévues

- La distance Terre–Lune ne sera pas à l'échelle, dans aucun mode (voir EF15).
- En mode Personnalisée avec un petit exposant, la Terre et Vénus sont trop proches
  (jusqu'à se chevaucher pour p = 0,2) : la Lune peut alors toucher Vénus.
- À vitesse élevée (1 mois/s, 1 an/s), la Lune fait un tour en moins d'une seconde :
  son mouvement paraîtra saccadé, comme la rotation des planètes.
- Noms : en vue d'ensemble, ceux des petites planètes proches du Soleil s'empilent
  au-dessus de lui, reliés par un trait ; un nom n'est masqué que s'il sortirait par le
  haut de l'écran. Un nom décalé peut passer devant un autre corps.
- Lune : sa phase est calculée avec la vraie direction du Soleil, qui diffère de quelques
  degrés de celle du Soleil affiché. Les ombres et les éclipses ne sont pas simulées.
- Lune : sa rotation reste active même si l'option « Rotation des planètes » est
  désactivée, pour qu'elle montre toujours la même face.
- Lune : en la suivant, la caméra se place à au moins 50° au-dessus du plan de
  l'orbite, pour que la Terre ne la cache pas.
- Les températures, masses et gravités sont des moyennes fixes ; elles ne dépendent
  pas de la date.

## 7. Décisions du groupe

1. **Priorités et seuils :** validés tels que proposés.
2. **Panneau lil-gui :** gardé pour l'instant, pendant le développement du reste (l'IA
   recommandait de le réserver au mode `#debug`). La nouvelle interface et lil-gui
   doivent donc rester synchronisés (EF13.1, EF13.6).
3. **Éclipses :** abandonnées ; la sous-exigence EF15.8, optionnelle, est supprimée.
4. **Validation finale (05/12/2026) :** relecture des fiches validée (95 satellites affichés pour Jupiter avec mention des 115), affichage des étiquettes décalées validé, compatibilité Edge et mobile réel confirmée.