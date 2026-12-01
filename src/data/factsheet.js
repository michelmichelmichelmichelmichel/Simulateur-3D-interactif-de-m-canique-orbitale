/**
 * Contenu des fiches d'information (EF16). Aucune valeur de fiche n'est écrite ailleurs (ENF16).
 *
 * Valeurs physiques : NASA Planetary Fact Sheet, comparées automatiquement à la source par
 * tests/factsheet.test.js (référence : tests/fixtures/nasa-factsheet.json).
 *   - massKg (kg), gravity (m/s², à l'équateur, rotation comprise), temperatureC (°C, moyenne) ;
 *   - géantes : gravité et température au niveau où la pression vaut 1 bar ;
 *   - moons : satellites confirmés par l'UAI à la date de consultation.
 * Les rayons moyens sont dans planets.js, d'où l'affichage les tire aussi.
 *
 * Textes : rédigés par l'IA d'après les pages NASA Science citées (champ `page`).
 */
import { MOON_DATA, PLANET_DATA } from './planets.js'

/** Date de consultation des sources : le nombre de satellites évolue. */
export const CONSULTED = '2026-12-01'

/** `consulted` : page relue à la date CONSULTED ; les autres servent au calcul depuis le début du projet. */
export const SOURCES = {
  factsheet: {
    label: 'NASA Planetary Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/',
    consulted: true,
  },
  sunFactsheet: {
    label: 'NASA Sun Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html',
    consulted: true,
  },
  moonFactsheet: {
    label: 'NASA Moon Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html',
    consulted: true,
  },
  jpl: { label: 'JPL, éléments képlériens', url: 'https://ssd.jpl.nasa.gov/planets/approx_pos.html' },
  iau: { label: 'UAI 2009 (rotation, axe)', url: 'https://doi.org/10.1007/s10569-010-9320-4' },
  // Livre : pas de lien
  meeus: { label: 'J. Meeus, Astronomical Algorithms (Lune)', url: null },
}

const science = (path, name) => ({
  label: `NASA Science, ${name}`,
  url: `https://science.nasa.gov/${path}/`,
  consulted: true,
})

export const FACTS = {
  sun: {
    type: 'Étoile (naine jaune, G2 V)',
    radiusKm: 695700,
    massKg: 1.9884e30,
    gravity: 274,
    temperatureC: 5499,
    temperatureNote: 'effective, en surface',
    planets: 8,
    page: science('sun/facts', 'Sun: Facts'),
    presentation:
      'Le Soleil est une étoile naine jaune âgée d’environ 4,5 milliards d’années, une boule chaude d’hydrogène et d’hélium. C’est la seule étoile et le plus gros objet du système solaire : sa gravité retient les planètes, les astéroïdes et les comètes. Sans son énergie, la vie telle que nous la connaissons n’existerait pas sur Terre.',
    highlights: [
      'Son équateur fait un tour en 25 jours, ses pôles en 36 jours.',
      'Son cœur atteint environ 15 millions de degrés, assez pour la fusion nucléaire.',
      'En plus des huit planètes, au moins cinq planètes naines tournent autour de lui.',
    ],
  },
  mercury: {
    type: 'Planète tellurique',
    radiusKm: PLANET_DATA.mercury.radiusKm,
    massKg: 0.33e24,
    gravity: 3.7,
    temperatureC: 167,
    moons: 0,
    page: science('mercury/facts', 'Mercury Facts'),
    presentation:
      'Mercure est la plus petite planète du système solaire et la plus proche du Soleil. À peine plus grosse que la Lune, elle a comme elle une surface criblée de cratères d’impact. Malgré sa proximité avec le Soleil, ce n’est pas la planète la plus chaude : ce titre revient à Vénus, à cause de son atmosphère dense.',
    highlights: [
      'C’est la planète la plus rapide, à près de 47 km/s.',
      'Vu de sa surface, le Soleil paraît plus de trois fois plus grand que depuis la Terre.',
      'La lumière du Soleil y est jusqu’à sept fois plus intense que sur Terre.',
    ],
  },
  venus: {
    type: 'Planète tellurique',
    radiusKm: PLANET_DATA.venus.radiusKm,
    massKg: 4.87e24,
    gravity: 8.9,
    temperatureC: 464,
    moons: 0,
    page: science('venus/venus-facts', 'Venus Facts'),
    presentation:
      'Vénus est la deuxième planète à partir du Soleil et la plus proche voisine de la Terre, dont elle a presque la taille et la structure. Son épaisse atmosphère piège la chaleur par un effet de serre qui s’est emballé : c’est la planète la plus chaude du système solaire, assez pour faire fondre le plomb.',
    highlights: [
      'Elle tourne lentement sur elle-même, dans le sens inverse de la plupart des planètes.',
      'La pression à sa surface vaut environ 93 fois celle du niveau de la mer sur Terre.',
      'Au sommet de ses nuages, les vents atteignent 360 km/h.',
    ],
  },
  earth: {
    type: 'Planète tellurique',
    radiusKm: PLANET_DATA.earth.radiusKm,
    massKg: 5.97e24,
    gravity: 9.8,
    temperatureC: 15,
    moons: 1,
    page: science('earth/facts', 'Facts About Earth'),
    presentation:
      'La Terre est la troisième planète à partir du Soleil et la cinquième par la taille. C’est la plus grosse des quatre planètes rocheuses et le seul endroit connu qui abrite la vie. C’est aussi la seule planète du système solaire qui ait de l’eau liquide à sa surface, dont elle est en grande partie couverte.',
    highlights: [
      'L’inclinaison de son axe, 23,4°, est à l’origine des saisons.',
      'La Lune limite le balancement de son axe, ce qui rend le climat moins variable.',
      'C’est la seule planète qui n’ait qu’une seule lune.',
    ],
  },
  moon: {
    type: 'Satellite naturel de la Terre',
    radiusKm: MOON_DATA.radiusKm,
    massKg: 0.073e24,
    gravity: 1.6,
    temperatureC: -20,
    moons: 0,
    // Valeurs moyennes : l'orbite de la Lune est déformée en permanence par le Soleil
    meanOrbit: { semiMajorAxisKm: 384400, eccentricity: 0.0549, inclination: 5.145, periodDays: 27.3217 },
    page: science('moon/facts', 'Moon Facts'),
    presentation:
      'La Lune est le seul satellite naturel de la Terre. Elle s’est probablement formée il y a plusieurs milliards d’années, après la collision de la Terre avec un corps de la taille de Mars. Sa surface rocheuse est couverte de cratères d’impact et son atmosphère, très ténue, n’est pas respirable. De la glace d’eau se trouve dans les cratères sombres de ses pôles.',
    highlights: [
      'Elle tourne sur elle-même aussi vite qu’autour de la Terre : on en voit toujours la même face.',
      'Sa face cachée n’a été vue qu’en 1959, grâce à une sonde soviétique.',
      'Trente planètes de la taille de la Terre tiendraient entre la Terre et elle.',
    ],
  },
  mars: {
    type: 'Planète tellurique',
    radiusKm: PLANET_DATA.mars.radiusKm,
    massKg: 0.642e24,
    gravity: 3.7,
    temperatureC: -65,
    moons: 2,
    page: science('mars/facts', 'Mars Facts'),
    presentation:
      'Mars, la quatrième planète à partir du Soleil, est un monde désertique, froid et poussiéreux, à l’atmosphère très fine. Elle a des saisons, des calottes polaires, des canyons et des volcans éteints. Les missions de la NASA ont trouvé de nombreux indices d’un passé bien plus humide et plus chaud, avec une atmosphère plus épaisse.',
    highlights: [
      'C’est la seule planète où l’on ait envoyé des véhicules robotisés explorer le sol.',
      'Olympus Mons est le plus grand volcan du système solaire.',
      'Ses deux petites lunes, Phobos et Deimos, sont peut-être des astéroïdes capturés.',
    ],
  },
  jupiter: {
    type: 'Géante gazeuse',
    giant: true,
    radiusKm: PLANET_DATA.jupiter.radiusKm,
    massKg: 1898e24,
    gravity: 23.1,
    temperatureC: -110,
    moons: 95,
    // Désaccord entre deux pages de la NASA, consultées le même jour
    moonsNote: '115 selon NASA Science',
    page: science('jupiter/jupiter-facts', 'Jupiter Facts'),
    presentation:
      'Jupiter est la plus grosse planète du système solaire : Soleil exclu, elle contient plus de deux fois la matière de tous les autres corps réunis. Cette géante gazeuse n’a pas de vraie surface, elle est surtout faite de gaz et de liquides en mouvement. Ses bandes claires et sombres s’écoulent vers l’est et vers l’ouest, en sens opposés.',
    highlights: [
      'La Grande Tache rouge est une tempête plus grande que la Terre, qui dure depuis des siècles.',
      'Elle a le jour le plus court du système solaire : environ 9,9 heures.',
      'Ses quatre plus grandes lunes ont été observées par Galilée en 1610.',
    ],
  },
  saturn: {
    type: 'Géante gazeuse',
    giant: true,
    radiusKm: PLANET_DATA.saturn.radiusKm,
    massKg: 568e24,
    gravity: 9,
    temperatureC: -140,
    moons: 274,
    page: science('saturn/facts', 'Saturn Facts'),
    presentation:
      'Saturne est la sixième planète à partir du Soleil et la deuxième par la taille. Comme Jupiter, c’est une géante gazeuse faite surtout d’hydrogène et d’hélium. D’autres planètes ont des anneaux, mais aucun n’est aussi spectaculaire que les siens : des milliards de morceaux de glace et de roche, pour la plupart entre le grain de poussière et la maison.',
    highlights: [
      'C’est la planète qui a le plus de lunes confirmées.',
      'Ses lunes Encelade et Titan abritent des océans internes.',
      'C’est la planète la plus lointaine découverte à l’œil nu.',
    ],
  },
  uranus: {
    type: 'Géante de glaces',
    giant: true,
    radiusKm: PLANET_DATA.uranus.radiusKm,
    massKg: 86.8e24,
    gravity: 8.7,
    temperatureC: -195,
    moons: 28,
    page: science('uranus/facts', 'Uranus Facts'),
    presentation:
      'Uranus est la septième planète à partir du Soleil et la troisième par le diamètre. Cette géante de glaces, très froide et venteuse, est entourée de 13 anneaux peu lumineux. Son équateur est presque à angle droit de son orbite, peut-être à cause d’une ancienne collision avec un corps de la taille de la Terre : elle semble rouler sur le côté.',
    highlights: [
      'C’est la première planète découverte avec un télescope, par William Herschel en 1781.',
      'Elle a les saisons les plus extrêmes du système solaire.',
      'Ses lunes portent des noms de personnages de Shakespeare et d’Alexander Pope.',
    ],
  },
  neptune: {
    type: 'Géante de glaces',
    giant: true,
    radiusKm: PLANET_DATA.neptune.radiusKm,
    massKg: 102e24,
    gravity: 11,
    temperatureC: -200,
    moons: 16,
    page: science('neptune/neptune-facts', 'Neptune Facts'),
    presentation:
      'Neptune est la huitième planète et la plus lointaine du système solaire, plus de 30 fois plus éloignée du Soleil que la Terre. Cette géante de glaces, sombre et froide, est balayée par des vents supersoniques. C’est la seule planète du système solaire qu’on ne puisse pas voir à l’œil nu.',
    highlights: [
      'C’est la première planète localisée par le calcul plutôt que par l’observation régulière du ciel.',
      'De 1979 à 1999, Pluton était plus proche du Soleil qu’elle.',
      'En 2011, elle a achevé sa première révolution depuis sa découverte.',
    ],
  },
}
