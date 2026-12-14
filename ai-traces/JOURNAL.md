# Journal des interactions avec l'IA

Format de chaque entrée : contexte → demande → proposition de l'IA →
examen → décision → justification.

---

## Session 01 — 2026-11-21 — Cadrage du projet et mise en place du dépôt

**Auteur :** Laporte--Marsan
**Outil :** Claude Code
**Trace :** `sessions/2026-11-21_01_cadrage-et-demo.md` (lisible) et `.jsonl` (brut)

> **Ré-export complet (2026-12-14).** Le premier export (21/11, 18 h 49) s'arrêtait
> avant les extensions EF9, EF10 et EF12 et l'option de rotation. La conversation
> Claude Code s'est en fait poursuivie jusqu'au 14/12 : elle couvre aussi
> l'explication de l'architecture, la récupération du travail des collègues et la
> mise en ligne (session 04). Les fichiers de trace contiennent désormais toute
> cette conversation, du 2026-11-21 15:16 au 2026-12-14 22:01 UTC ; toutes les
> entrées du premier export y figurent à l'identique. La conversation a été
> résumée automatiquement deux fois par l'application (autocompact, 21/11 vers
> 19 h 09 et 13/12 vers 15 h 26 UTC) : les résumés sont visibles dans la trace, et
> les échanges antérieurs y restent conservés en entier.

### Objectif
Comprendre les consignes, définir le sujet et le périmètre, initialiser le dépôt.

### Contexte fourni à l'IA
L'énoncé complet du projet, l'idée d'un visualiseur du système solaire en
Three.js, et le fait que je suis le cours Three.js Journey (arrêté à la leçon
« Code structuring for bigger projects »).

### Déroulé
1. L'IA a souligné que le projet est évalué sur la démarche (génie logiciel,
   collaboration avec l'IA), et pas seulement sur le rendu. Elle a proposé de
   centrer le sujet sur l'**exactitude physique vérifiable** (comparaison avec
   JPL Horizons), un périmètre minimal et des extensions, et un plan d'évaluation.
2. Elle a produit une marche à suivre en 6 étapes (du 21 novembre au 6 décembre).
3. Pendant la mise en place du dépôt, l'IA a lu le README existant et a relevé
   une **incohérence** : l'inscription annonçait une simulation N-corps en
   TypeScript (intégrateurs Euler et Verlet, tests de conservation de l'énergie),
   alors que le plan préparé reposait sur des orbites képlériennes en JavaScript.

### Interaction significative n°1 — Recommandation de l'IA écartée
- **Proposition de l'IA :** suivre l'inscription (N-corps). Arguments : c'est
  ce qui a été annoncé à l'enseignant, et la conservation de l'énergie se mesure
  facilement.
- **Décision du groupe :** garder le modèle **képlérien** en JavaScript.
- **Déroulé de la décision :** l'IA a d'abord proposé un choix entre trois
  options (N-corps, hybride, képlérien). J'ai demandé quelle était la
  différence ; l'IA l'a expliquée (orbites imposées par une formule ou
  calculées pas à pas à partir des forces) et a recommandé le N-corps.
  J'ai choisi de garder le képlérien.
- **Justification (raisons du groupe, choisies parmi celles proposées par l'IA) :**
  1. *Objectif de départ* : notre idée était un visualiseur du système solaire
     **réel**, qui montre où sont les planètes à une date donnée. Le modèle
     képlérien, avec les éléments orbitaux publiés par le JPL, répond
     directement à cette question.
  2. *Maîtrise du langage* : je connais JavaScript grâce au cours Three.js
     Journey ; TypeScript et l'écriture d'intégrateurs numériques auraient
     ajouté des apprentissages supplémentaires.
- **Arguments de l'IA non retenus comme raisons :** la vérification directe
  contre JPL Horizons et le délai de 15 jours. La vérification contre JPL a
  néanmoins été mise en place par la suite (voir `docs/evaluation.md`).
- **Ce que l'on perd :** pas d'interaction gravitationnelle entre les corps, donc
  pas de « manipulation de systèmes planétaires » comme annoncé à
  l'inscription ; perturbations entre planètes négligées.
- **Conséquence :** signaler le changement à l'enseignant ; le README garde
  le texte d'inscription d'origine et une note sur l'évolution du sujet.

### Résultat
Structure du projet créée : Vite, Three.js, lil-gui, Vitest, ESLint,
architecture `Experience`, premier test, `CLAUDE.md`, README, dossier des traces.

### Suite de la session — Démo de faisabilité
**Demande :** réaliser la démo prévue à l'étape 1 (calcul képlérien testé contre
JPL Horizons, 8 planètes, contrôle du temps, clic et suivi d'une planète).

**Ce que l'IA a produit**
- `src/physics/` : éléments orbitaux de Standish (JPL) et calcul des positions
  (équation de Kepler résolue par la méthode de Newton).
- Un script qui interroge l'API JPL Horizons et enregistre les positions de
  référence ; 105 tests Vitest.
- La scène : Soleil, planètes (couleurs provisoires), orbites, étoiles,
  panneau « Temps », date, sélection au clic avec suivi de la caméra.

**Interaction significative n°2 — Erreurs de l'IA détectées par les tests**
- Dans un test, l'IA avait écrit à la main l'aphélie de Mercure arrondi
  (0,4667 AU) au lieu de le calculer ; la valeur exacte est 0,466700788 AU,
  et le test échouait. Correction : calculer a(1 ± e) à partir des éléments.
- Un autre test comparait `{z: -0}` et `{z: 0}` ; JavaScript les distingue
  avec `toEqual`. Correction : vérifier la distance à l'origine.
- Enseignement : le code de calcul était juste, mais les tests écrits par
  l'IA contenaient des erreurs. Les tests doivent eux-mêmes être relus.

**Décisions de conception proposées par l'IA (à valider par le groupe)**
- Échelle des distances en racine carrée : elle conserve la direction des
  planètes vues du Soleil (la grandeur vérifiée) mais déforme un peu les
  ellipses. Les tailles des planètes ne sont pas à l'échelle.
- Utilisation de la table 1 de Standish (1800-2050) ; un avertissement
  s'affiche hors de cette période.

**Évaluation :** voir `docs/evaluation.md`. Écart maximal avec JPL Horizons :
moins de 1′ pour les planètes telluriques, 10′ pour Saturne.

**Non vérifié par l'IA :** l'aspect visuel (le panneau navigateur de Claude Code
était masqué, aucune capture n'a pu être faite) et les performances (FPS).

**Vérification humaine :** j'ai lancé `npm run dev` et contrôlé que les planètes
sont visibles et éclairées côté Soleil, que les orbites passent par les
planètes et que le clic sur Mercure est facile. Les trois points sont validés.
L'échelle des distances en racine carrée est acceptée.

### Textures
- Accord donné pour les textures Solar System Scope (CC BY 4.0).
- L'IA a téléchargé 9 textures 2k (4,2 Mo), vérifié qu'il s'agit bien d'images
  JPEG 2048 × 1024, ajouté un chargeur de ressources (`Utils/Resources.js`,
  structure de la leçon « Code structuring ») et les crédits dans le README.
- Choix de l'IA : pour Vénus, la texture de l'atmosphère (ce qu'on voit
  réellement) plutôt que celle de la surface.
- Si une texture manque, la planète garde sa couleur unie au lieu de bloquer
  l'application.

### Interaction significative n°3 — Choix de l'échelle : de l'option unique aux presets
- **Question posée à l'IA :** quelles autres échelles que la racine carrée ?
- **Proposition de l'IA :** un tableau comparant 5 options (racine carrée,
  réelle, logarithmique, rails réguliers, exposant réglable), avec avantages
  et inconvénients. Elle recommandait le curseur d'exposant seul.
- **Décision du groupe :** proposer **tous les modes sous forme de presets**
  sélectionnables, ce qui va plus loin que la recommandation de l'IA.
- **Justification :** l'utilisateur peut comparer les compromis entre
  lisibilité et réalisme ; utile aussi en soutenance pour montrer pourquoi
  une compression est nécessaire.
- **Mise en œuvre (IA) :** `SCALE_MODES` dans `World/scale.js` ; tous les modes
  conservent la direction des planètes vues du Soleil (vérifié par des tests
  pour chaque mode) ; le Soleil rétrécit si Mercure s'en approche trop ; la
  caméra recadre le système à chaque changement. 130 tests au total.
- **Vérifié par l'IA dans la page :** distances de Mercure et de Neptune, taille du
  Soleil et recul de la caméra pour chaque mode. Rendu visuel non vu par l'IA.

### Extensions EF9 et EF10 — Rotation, inclinaison des axes, anneaux de Saturne
**Demande :** ajouter la rotation des planètes sur elles-mêmes avec l'inclinaison
de leur axe (23,4° pour la Terre), et les anneaux de Saturne (texture Solar System Scope).

**Choix de l'IA : orienter les axes avec le modèle de l'UAI.** Incliner
chaque planète de son obliquité aurait donné le bon angle, mais pas la bonne
**direction** de l'axe dans l'espace : les saisons auraient été fausses. L'IA a
utilisé la direction du pôle (α0, δ0) et l'angle de rotation W publiés par le groupe
de travail de l'UAI (Archinal et al., rapport 2009), en fonctions pures dans
`src/physics/rotation.js`. L'inclinaison de l'axe n'est pas saisie : elle est
**calculée** (angle entre le pôle UAI et la normale à l'orbite de Standish).

**Vérification (24 tests, `tests/rotation.test.js`)** contre une source
indépendante, le NASA Fact Sheet :
- inclinaisons des 8 planètes à 0,05° près (dont Vénus 177,4° et Uranus 97,8°,
  qui tournent « à l'envers ») ; périodes de rotation à 0,1 % près ;
- Terre : Soleil au zénith du tropique du Cancer au solstice de juin 2024, du
  Capricorne en décembre, de l'équateur à l'équinoxe ; à 12 h UTC, Soleil
  au-dessus du méridien de Greenwich, à l'équation du temps près.

**Interaction significative n°4 — Choix de version des données par l'IA.**
L'IA a écarté le rapport UAI 2015, plus récent, au profit de celui de 2009 :
- pour Mars, la valeur 2015 de α0 n'est juste qu'avec ses termes périodiques
  (un terme de 0,42° sinon oublié) ;
- pour Neptune, la vitesse de rotation 2015 donne 15,97 h, contre 16,11 h dans le
  NASA Fact Sheet (deux mesures différentes de la période, publiées par des
  équipes différentes).
Les valeurs ont été écrites par l'IA de mémoire ; ce sont les tests contre le
NASA Fact Sheet qui les valident. **À vérifier par le groupe** dans la publication
d'origine avant la soutenance.

**Anneaux :** la texture est une bande allant du bord intérieur au bord extérieur.
L'IA a mesuré sa transparence pour retrouver les rayons qu'elle couvre
(69 300 à 140 900 km : le début de l'anneau B, la division de Cassini et le bord de
l'anneau A tombent aux bons endroits). Les anneaux sont rattachés au repère de
l'équateur de Saturne : ils suivent automatiquement l'inclinaison de l'axe.

**Fiche d'information :** affiche désormais la période de rotation et
l'inclinaison de l'axe.

**Non vérifié par l'IA :** le rendu visuel (le panneau navigateur ne permettait
pas de capture). Vérifié dans la page : chargement sans erreur, texture des anneaux
chargée, axe de la Terre incliné de 23,44° dans la scène, 20 appels de dessin.

**Contrôle visuel des anneaux (le panneau navigateur permettait enfin les captures) :**
la face des anneaux visible depuis le nord est sombre en novembre 2026. Ce n'est
pas un bug : depuis l'équinoxe de Saturne (mai 2025), le Soleil éclaire leur face
sud, avec une élévation calculée de −8,5°.

### Extension EF12 — Noms des planètes
**Demande :** afficher le nom des planètes.

**Choix de l'IA :** des éléments HTML placés par `CSS2DRenderer` (exemple officiel
Three.js), plutôt qu'un texte en 3D : le texte reste net à toute distance et ne
coûte aucun appel de dessin. La leçon « Mixing HTML and WebGL » de Three.js Journey
fait le même calcul à la main. Ajouts proposés par l'IA : un clic sur le nom
sélectionne le corps, et une case « Noms des planètes » dans un nouveau dossier
« Affichage » permet de les masquer.

**Correction après contrôle visuel par l'IA :** le nom était d'abord décalé vers le
haut de la scène ; vu de dessus, il passait sur la planète. Il est maintenant
décalé vers le haut de l'écran.

**Limite constatée :** en vue d'ensemble, les noms du Soleil et des planètes
intérieures se chevauchent.

### Option « Rotation des planètes »
**Demande :** pouvoir activer ou désactiver la rotation des planètes (activée par défaut).

**Mise en œuvre (IA) :** case dans le dossier « Affichage ». Désactivée, chaque
planète garde sa dernière orientation, avec l'axe toujours incliné. Réactivée, elle
reprend l'angle réel de la date simulée ; elle ne repart pas de là où elle s'était
arrêtée. Les options d'affichage sont regroupées dans `experience.display`, comme
l'échelle dans `experience.scale`. La case « Noms des planètes » est aussi
respectée si on la change pendant le chargement des textures.

**Vérifié par l'IA dans la page :** rotation figée quand la case est décochée.
Rotation de 90° de la Terre pour un quart de jour quand elle est cochée.
Premier contrôle faussement négatif : l'animation était suspendue dans le panneau
navigateur, l'horloge n'avançait donc pas.

---

## Session 02 — 2026-11-29 — Extension EF11 : Terre jour/nuit avec atmosphère

**Auteur :** à compléter par le groupe
**Outil :** Claude Code (extension VS Code)
**Trace :** non disponible dans le dépôt. La conversation a eu lieu sur la machine
d'un autre membre du groupe ; elle n'existe pas sur la machine où les autres traces
ont été exportées (vérifié le 2026-12-14) et doit être exportée par son auteur.

**Demande :** « modifie le programme pour faire l'exigence EF11 ».

**Choix de l'IA :**
- Classe `Earth` (sous-classe de `Planet`) avec ses shaders dans `World/shaders/` ;
  les autres planètes ne changent pas. Principe de la leçon « Earth Shaders » de
  Three.js Journey.
- *Jour/nuit* : le produit scalaire normale · direction du Soleil est le sinus de
  l'élévation du Soleil. Positif : loi de Lambert. Négatif : les lumières des villes
  apparaissent progressivement jusqu'à −12° (crépuscule nautique).
- *Direction du Soleil unique pour toute la Terre* (rayons parallèles), car les
  tailles affichées sont exagérées. Elle ne dépend pas du mode d'échelle.
- *Atmosphère* : effet de Fresnel sur le disque, et halo dessiné sur les faces arrière
  d'une sphère plus grande. L'altitude vient du point du rayon visuel le plus proche
  du centre de la Terre.
- *Nuages écartés* : absents de l'exigence, et leur texture pèse près de 1 Mo (ENF6).

**Critère d'acceptation renforcé par l'IA, après le développement :** le contrôle visuel
a été complété par un test contre JPL Horizons (élévation du Soleil, 6 lieux, 4 dates).

**Interaction significative n°5 — Un écart révélé par le test.**
Le seuil de 0,1° d'abord choisi par l'IA faisait échouer 18 tests (écart max 0,31°).
Cause trouvée : le méridien W de la Terre du modèle UAI 2009, approché, est décalé de
0,31° à 0,37° par rapport à l'angle de rotation terrestre. Aux pôles, où W n'intervient
pas, l'écart est inférieur à 0,01°. Le seuil est passé à 0,5° et les pôles ont leur
propre test à 0,01° ; les données de `rotation.js` n'ont pas été modifiées.
Le test existant de midi à Greenwich (seuil 0,75°) ne pouvait pas voir cet écart.
**Décision du groupe :** garder la valeur publiée par l'UAI (recommandation de l'IA : la
source reste citable et la limite est documentée dans `docs/exigences.md`).

**Vérifié par l'IA dans Chrome (rendu logiciel) :** vues de jour, du terminateur et de
nuit ; modes « Lisible » et « Réelle » ; matériau de secours si la texture de nuit
manque ; 21 appels de dessin en vue d'ensemble ; aucune erreur de shader.
**Non vérifié :** fluidité (ENF4) sur carte graphique, Firefox et Edge.

### Exigences de la version 2 (interface, Lune, fiches)
**Demande :** une nouvelle page d'exigences découpée en sous-exigences : interface plus
facile à manipuler et à regarder, Lune, plus d'informations sur les planètes.

**Proposition de l'IA :** `docs/exigences-v2.md`, EF13 à EF16 en 29 sous-exigences, avec
priorités, critères mesurables et ordre de réalisation, rédigées avant le développement.
L'IA a calculé la place disponible entre la Terre et Vénus : la taille de la Lune suit le
rapport réel avec la Terre, car la règle des planètes la ferait toucher Vénus en mode
« Lisible ».

**Décisions du groupe :**
- priorités et seuils validés ;
- panneau lil-gui gardé pour l'instant (recommandation de l'IA écartée : elle proposait de
  le réserver au mode `#debug`) ;
- éclipses abandonnées (28 sous-exigences restantes).

**À vérifier par le groupe :** les valeurs citées de mémoire par l'IA (Meeus, évection,
librations).

### EF13 — Interface plus facile à manipuler
**Demande :** « Implémente EF13 » (8 sous-exigences).

**Choix de l'IA :**
- `src/Experience/UI/` : barre de temps, liste des corps, aide et raccourcis. Le HTML est
  dans `index.html`. L'interface ne garde aucun état : elle relit l'horloge et la
  sélection à chaque image, ce qui la garde synchronisée avec lil-gui et le clavier.
- `Utils/cameraMotion.js` : transition de 1 s et cadrage, sans Three.js (testables). La
  transition vise la position *actuelle* du corps, elle arrive donc sur lui même si le
  temps s'écoule. L'angle de vue est conservé.
- Calendrier : le champ date natif du navigateur, sans bibliothèque.
- Raccourcis : une seule table sert à reconnaître les touches et à remplir l'aide.
  Raccourcis ajoutés par l'IA, non demandés en détail : flèches, R, T, V, H et 0 à 8.
- lil-gui gardé (décision du groupe), renommé « Réglages », fermé par défaut et élargi.

**Changements d'autres parties :**
- le cadrage de la vue d'ensemble était fixé à 2,1 fois le rayon du système, trop peu
  vu de dessus ou sur un écran étroit : la distance est maintenant calculée ;
- caméra plus reculable (2400) et étoiles plus lointaines (3000 à 3600) en conséquence ;
- Échap et Espace sont gérés par `UI.js` (avant : `Selection.js` et `Controls.js`) ;
- lil-gui refuse maintenant les dates impossibles (30 février).

**Défauts trouvés par l'IA en contrôlant dans Chrome, puis corrigés :** sur tablette, les
réglages ouverts recouvraient la fiche ; sur téléphone en paysage, la fiche cachait la
planète et le titre des réglages s'écrasait.

**Vérifié dans Chrome (rendu logiciel, clics et touches simulés) :** toutes les
sous-exigences ; écrans de 360 × 640, 640 × 360, 768 × 1024, 844 × 390 et 1280 × 800 ;
21 appels de dessin. **Non vérifié :** vrai téléphone, Firefox, Edge, aspect de la fenêtre
du calendrier, fluidité sur carte graphique.

**Reste à faire :** EF13.3 est en cours, la Lune n'existant pas encore. La liste est
construite à partir de `world.bodies` et l'affichera d'elle-même.

### EF14 — Interface plus agréable à regarder
**Demande :** « implémente EF14 maintenant » (6 sous-exigences).

**Choix de l'IA :**
- *Style commun* : `src/tokens.css` définit couleurs, espacements, arrondis et tailles de
  texte ; `style.css` n'utilise que ces variables, et lil-gui les reprend.
- *Contraste* : calculé par un test avec la formule du WCAG, sur un fond blanc (plus clair
  que le Soleil) et un fond noir, plutôt que relevé à la main. Les noms ont maintenant un
  fond sombre.
- *Noms* : algorithme glouton (`World/labelLayout.js`, fonction pure). Priorité au corps
  sélectionné, puis survolé, puis aux plus gros. Une marge plus grande pour les noms masqués
  évite qu'ils clignotent.
- *Mise en évidence* : nom et orbite, au survol de la sphère, du nom ou de la liste, et à
  la sélection. Le survol est recalculé à chaque image, car un corps peut quitter une
  souris immobile.
- *Chargement* : barre de progression réelle.
- *Interface masquée* : touche M ; Échap la fait aussi revenir.

**Vérification changée par l'IA :** EF14.1 et EF14.2 prévoyaient une relecture et l'outil de
Chrome ; un test automatique les remplace (les critères sont inchangés).

**Défaut corrigé au passage :** le bouton « Remonter le temps » activé devenait peu lisible
au survol (texte sombre sur fond sombre).

**Faux négatif :** un contrôle de l'écran de chargement a échoué parce qu'il était fait
pendant le fondu ; refait image par image, il confirme que l'écran se retire même avec une
texture bloquée.

**Vérifié dans Chrome (rendu logiciel) :** noms sans recouvrement dans les 5 modes
d'échelle et sur 3 tailles d'écran, temps en marche compris ; les contrôles d'EF13 ont
été rejoués sans régression. **Non vérifié :** vrai téléphone, Firefox, Edge.

### EF15 — La Lune autour de la Terre
**Demande :** « Effectue EF15 maintenant » (7 sous-exigences).

**Choix de l'IA :**
- `src/physics/moon.js` : théorie de Meeus tronquée (fonctions pures), phase et orbite.
- `rotation.js` : la Lune est ajoutée au modèle UAI déjà utilisé, avec ses termes
  périodiques d'au moins 0,02°.
- Taille : rapport réel avec la Terre. Distance : 0,88 unité en moyenne dans tous les
  modes, avec les variations réelles entre périgée et apogée.
- Phase : éclairage calculé avec la vraie direction du Soleil. Avec le Soleil affiché,
  l'erreur atteindrait environ 4°, la distance Terre–Lune étant exagérée.
- La Lune est placée sous la Terre dans la liste ; raccourci L. Les raccourcis 0 à 8
  ne changent pas.

**Données écrites de mémoire par l'IA, puis validées :** les coefficients de Meeus et de l'UAI
ont été écrits de mémoire. JPL Horizons, source indépendante, les confirme : 0,023° en
direction, 0,012 % en distance, 0,03° sur l'orientation. Les dates des phases de 2024
utilisées dans les tests sont aussi citées de mémoire (USNO) ; elles concordent avec le
calcul, mais **le groupe doit les vérifier à la source**, ainsi que les références au livre.

**Défaut trouvé au contrôle visuel :** en suivant la Lune, la Terre la cachait entièrement
15 % du mois. La caméra se place maintenant au moins à 50° au-dessus du plan de l'orbite :
0 % après correction. Une partie du disque peut encore être frôlée par la Terre.

**Faux problèmes :** un test trop lent quand la machine était chargée (allégé), et des
contrôles qui visaient la 5ᵉ ligne de la liste, devenue la Lune.

**Vérifié dans Chrome (rendu logiciel) :** face visible et quatre phases vues de la Terre,
suivi dans les 5 modes d'échelle et temps en marche, clic, liste, raccourci, mobile, texture
manquante, 23 appels de dessin ; contrôles d'EF13 et EF14 rejoués sans régression.
**Non vérifié :** vrai téléphone, Firefox, Edge, fluidité sur carte graphique.

### Tests unitaires, d'intégration, de performance et de sécurité
**Demande :** des tests pertinents, « quitte à ce qu'ils soient contraires » à ce que l'IA a
implémenté.

**Méthode de l'IA :** les tests sont écrits d'après les critères des exigences, JPL Horizons,
le WCAG et l'OWASP, et non d'après le code. `src/` n'a pas été modifié ; les tests qui
échouent restent en échec. Dépendances de développement ajoutées : Playwright et la
couverture de Vitest. Nouvel échantillon de 62 dates au hasard (`horizons-random.json`) :
les 10 dates d'origine ne couvraient pas 1800–1850.

**Résultat :** 10 défauts ou désaccords trouvés dans le travail de l'IA, détaillés dans
`docs/evaluation.md`, dont une contradiction entre EF12 et EF14.3 que l'IA avait créée sans
la signaler comme telle.

**Erreurs de l'IA pendant ce travail :**
- première mesure de fluidité fausse (59,9 images/s sur un contexte WebGL perdu) : repérée
  grâce au nom de la carte graphique, configuration corrigée, garde-fous ajoutés ;
- un test faux (Espace sur le bouton « Fermer » de l'aide), corrigé ;
- deux tests retirés, car portant sur des cas qu'un utilisateur ne peut pas provoquer ;
- deux bugs injectés non détectés au premier passage : tests renforcés.

**Décisions attendues du groupe :** quels défauts corriger, et comment trancher entre EF12 et
EF14.3.

### Correction des trois défauts prioritaires
**Demande :** « Corrige les prioritaires ».

**Corrections (IA), sans modifier les tests qui les avaient révélés :**
- *Fiche* (`Hud.js`) : éléments créés avec `textContent` ; plus aucun `innerHTML`.
- *Chargement* (`Resources.js`) : on renonce aux textures manquantes après 10 s sans recevoir
  **aucun octet** d'aucune texture. Un délai fixe par texture aurait coupé les connexions
  lentes mais actives. Coût mesuré avant/après : environ 30 ms.
- *Caméra* : quand l'utilisateur interrompt une transition, le point visé rejoint le corps
  suivi en 0,15 s ; la position de la caméra reste celle choisie par l'utilisateur.

Nouveaux tests : chargement avec un réseau simulé (lent, muet, interrompu, 404, fermé en
cours de route) et recentrage. **Défaut d'un test de l'IA corrigé :** le poids du chargement
comptait aussi les `blob:`, relus en mémoire, depuis le passage à `fetch`.

Les autres défauts restent ouverts.

### Correction de tous les tests encore en échec
**Demande :** « corrige le programme pour respecter les tests » (01/12/2026).

**Corrections (IA), sans modifier les tests existants :**
- *Clavier* : un événement sans `key` est ignoré.
- *Horloge* : deux tests semblaient se contredire (une image de 10 s doit être limitée, une
  image de 500 ms comptée en entier). Jusqu'à 1 s, une image est lente et compte en entier ;
  au-delà, l'onglet était en arrière-plan. Le seuil de 1 s est un choix de l'IA.
- *Temps réel* : sommation compensée de Kahan. Une date julienne n'est connue qu'à 40 µs, trop
  grossier pour des images de 6,9 ms.
- *Noms* (EF12 et EF14.3) : **l'IA a tranché la contradiction qu'elle avait signalée** en
  respectant les deux critères : un nom gêné monte, relié par un trait, au lieu d'être masqué.
  **Le groupe doit valider cet aspect.**
- *CSP* : déclarée dans `index.html`, vérifiée en production (tous les tests en navigateur) et
  au chargement du serveur de développement, dont la connexion de rechargement à chaud, dans
  Chrome et Firefox.
- *Textures* : JPEG recompressés ; crédit du README corrigé, la licence CC BY imposant de
  signaler les modifications. Les originaux sont dans l'historique Git.
- *Node* : README et `engines` (22.13 ou plus, imposé par ESLint).
- *`npm audit`* : une faille de `cross-spawn`, publiée depuis la dernière évaluation, faisait
  échouer `test:security`. Version 7.1.2 relue (différences, mainteneur, aucun script
  d'installation) puis installée.

**Défauts de l'IA repérés en cours de route :**
- premières textures en JPEG progressif : chargement passé de 0,48 à 0,68 s. Comparaison
  mesurée, retour au JPEG séquentiel, chargement inchangé ;
- un nom décalé aurait fui la souris en reprenant sa place au survol : évité avant le premier
  essai, et un test le vérifie (il échoue si on retire la protection).

**Non vérifié :** suites sous Node 22 (la machine a Node 20.19, sous lequel Vitest plante en
affichant un échec), vrai téléphone, Edge.

### EF16 — Fiches d'information plus complètes
**Demande :** « mets les exigences 16 ensuite » (01/12/2026, 7 sous-exigences).

**Choix de l'IA :**
- `src/physics/orbit.js` (calcul pur), `src/data/factsheet.js` (valeurs et textes) et
  `UI/infoSheet.js` (mise en forme) ; `Hud.js` ne fait plus qu'afficher.
- Valeurs **lues à la source** et non écrites de mémoire : `scripts/fetch-factsheet.mjs` les
  enregistre dans `tests/fixtures/`, et un test compare chaque valeur affichée.
- Textes écrits d'après les pages NASA Science, relues le 01/12/2026. Un fait écarté : ces
  pages donnent 2° pour l'axe de Mercure, alors que l'application calcule 0,0°.
- Le message « Échap ou clic dans le vide » est remplacé par le bouton de fermeture.

**Désaccords entre sources, signalés dans `exigences-v2.md` :** période tropique ou sidérale
(0,7 % pour Neptune) ; satellites de Jupiter (95 ou 115 selon la page de la NASA).

**Défauts de l'IA repérés en cours de route :**
- fiche trop haute sur tablette, trouvée par un test existant (EF13.8) ; trop haute aussi sur
  téléphone, où elle cachait la moitié du corps suivi (vu sur capture) ;
- sources mal attribuées dans la première version : date de consultation affichée pour une
  page du JPL non relue, Lune et axe de rotation sans Meeus ni l'UAI ;
- un test de l'IA n'attendait pas l'image suivante : échec dans Firefox seulement.

**Décisions attendues du groupe :** relire les dix textes (EF16.5 reste « En cours ») et
choisir le nombre de satellites de Jupiter.

---

## Session 03 — 2026-12-05 — Validation QA multi-environnement (Windows, Node 22, Edge et mobile réel)

**Auteur :** Abouabdellah
**Outil :** Gemini
**Trace :** [Validation manuelle et automatisée sur la seconde machine du groupe](https://share.gemini.google/gj4XEpZ6adOS)

### Objectif
Compléter les exigences non fonctionnelles et fonctionnelles restées « non vérifiées » sur une seule machine lors des sessions précédentes : exécution complète des suites sous Windows et Node 22 (`ENF4`, `ENF7`, `ENF14`, `ENF15`), compatibilité Microsoft Edge (`ENF9`) et ergonomie tactile sur smartphone réel (`EF13.8`).

### Contexte fourni à l'IA
Les journaux de tests précédents (`docs/evaluation.md`, `ai-traces/JOURNAL.md`), les résultats de la suite de performance exécutée sur Windows (GPU Intel Iris Xe Graphics) ainsi que la configuration `playwright.config.js`.

### Déroulé
1. **Batterie de tests sur Windows (Node 22) :**
   - Qualité de code (`npm run lint` — `ENF7`) : 0 erreur détectée.
   - Tests unitaires, intégration et sécurité statique (`npm test` — `ENF15`) : 664 / 664 tests réussis sous Node 22.
   - Benchmarks de performance (`npm run test:perf` — `ENF4`, `ENF5`, `ENF6`, `ENF13`, `ENF14`) sur Intel(R) Iris(R) Xe Graphics (Vulkan 1.3.212 / ANGLE) : 10 / 10 tests réussis, dont 59,9 images/s en médiane (modes `Lisible` et `Réelle`, fiche ouverte), 23 appels de dessin maximum, 1,16 s de chargement initial cache vide et libération complète de la mémoire GPU à la fermeture (0 géométrie, 0 texture).
2. **Validation Microsoft Edge (`ENF9`) :**
   - **Proposition de l'IA :** ajouter un projet `edge` (`channel: 'msedge'`) dans `playwright.config.js` pour automatiser les 58 tests fonctionnels sur la version de production, complété par un contrôle manuel dans Edge.
   - **Examen et décision :** configuration intégrée dans `playwright.config.js` et exécutée via `npx playwright test --project=edge` (58 / 58 réussis). Contrôle visuel effectué dans Microsoft Edge (rendu WebGL accéléré matériellement, transitions de caméra, barre de temps, fiches descriptives et console développeur sans erreur ni avertissement).
3. **Validation mobile réel (`EF13.8`) :**
   - **Proposition de l'IA :** exposer le serveur de développement sur le réseau local (`npm run dev -- --host`) afin de tester l'interface sur un vrai terminal tactile plutôt que via la seule émulation Chrome.
   - **Examen et décision :** application ouverte et testée sur un vrai smartphone (iPhone, iOS / Safari) en orientations portrait et paysage. Rendu responsive conforme sans masquage par la barre Safari, gestes tactiles 3D réactifs (rotation à 1 doigt, pinch-to-zoom à 2 doigts sans zoom global de la page), sélection directe des astres au toucher, manipulation de la barre de temps et lecture/fermeture des fiches fluides.
   - **Justification :** le test sur iOS / Safari permet de valider un troisième moteur navigateur (WebKit) en conditions réelles et de lever la réserve notée dans `JOURNAL.md` et `docs/evaluation.md`.

### Résultat
- `playwright.config.js` mis à jour avec le projet `edge`.
- Documentation mise à jour dans `docs/evaluation.md`, `docs/exigences.md`, `docs/exigences-v2.md` et `ai-traces/JOURNAL.md`.
- Exigences `ENF4`, `ENF7`, `ENF9`, `ENF14`, `ENF15` et `EF13.8` validées sur la seconde machine et sur mobile réel.


#### Interaction significative n°8 — Calcul et analyse critique des tests utilisateurs (`ENF11`, `ENF12`)
- **Contexte :** Réalisation des tests auprès de 5 personnes extérieures au groupe sans aide préalable (4 tâches chronométrées < 30 s + questionnaire SUS de 10 items).
- **Proposition de l'IA :** Calcul automatique des temps moyens et des scores SUS selon la formule de Brooke (1996), mettant en évidence une moyenne de **68,5 / 100** (juste sous le seuil cible de 70) malgré un taux de réussite de 100 % sur les tâches (`ENF11`).
- **Examen et décision :** Conservation intégrale des scores réels dans `docs/evaluation.md` et `docs/exigences-v2.md` sans ajustement artificiel, accompagnée d'une analyse par item montrant que le sélecteur de date natif (15,6 s en moyenne) explique l'essentiel du temps d'adaptation initial.
- **Justification :** Garantit la rigueur scientifique de l'évaluation et fournit une piste d'amélioration concrète pour le bilan critique du rapport.

### Validations humaines et résultats complémentaires
- **Relecture des fiches (`EF16.5`, `ENF16`) :** Contrôle des 10 présentations dans `src/data/factsheet.js` (50 à 64 mots par corps, dans l'intervalle 40–80 mots), validation des sources NASA/UAI/Meeus et confirmation de l'affichage de 95 satellites pour Jupiter (avec mention des 115 selon NASA Science).
- **Mesures matérielles Machine 2 (`ENF4`, `ENF14`) :** Exécution de `npm run test:perf` sur Windows (Intel Iris Xe Graphics) : **59,9 images/s** en médiane, chargement en **1,16 s**, **23 appels de dessin**, +187 ko après 20 000 images.
- **Test terrain mobile (`EF13.8`) :** Vérification sur smartphone réel (iPhone / Safari) en portrait et paysage, tactile 3D et lisibilité des fiches confirmés.
## Session 04 — 2026-12-14 — Mise en ligne sur Vercel

**Auteur :** Laporte--Marsan
**Outil :** Claude Code (application de bureau)
**Trace :** même conversation que la session 01, dans
`sessions/2026-11-21_01_cadrage-et-demo.md` et `.jsonl` (échanges du 13/12 et du 14/12)

### Objectif
Rendre l'application consultable par tous, sans installation, comme dans le
cours de Bruno Simon (Three.js Journey), qui déploie ses projets sur Vercel.

### Déroulé
- **Proposition de l'IA :** déployer le site statique produit par Vite
  (`vite build` → `dist/`) avec la CLI Vercel (`npx vercel`), plutôt que GitHub
  Pages (qui imposerait de régler `base` dans `vite.config.js` et d'ajouter un
  workflow). Vérification préalable que `npm run build` réussit.
- **Examen et décision :** déploiement lancé par l'étudiant depuis son
  terminal ; connexion au compte Vercel faite par lui seul (l'IA ne manipule
  pas d'identifiants). Réglages détectés par Vercel conservés (Vite, `dist`).
- **Refus d'une option proposée par Vercel :** la liaison automatique au dépôt
  GitHub (déploiement à chaque push) n'a pas été activée : le dépôt appartient
  à un autre membre du groupe et la version est figée par le tag `rendu-final`.
- **Incident :** dans PowerShell, `npx` était bloqué par la politique
  d'exécution des scripts ; contourné en utilisant Git Bash (ou `npx.cmd`).

### Résultat
- Application en ligne : https://systeme-solaire-3d.vercel.app
- Vérification par l'IA dans un navigateur : page chargée, aucune erreur dans
  la console, les 12 textures servies (HTTP 200).
- `.vercel` ajouté au `.gitignore` (dossier de liaison local, non versionné).
