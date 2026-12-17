// Combat, lot C1 (docs/design/COMBAT.md §14) : lancement combat:<id> + autosave, grille de 1 m affichée seulement en combat,
// déplacement avec aperçu et coût en PA, tours par initiative, fin de tour, 4 issues minimales ; rencontre du rôdeur.
// Toutes les valeurs de règle sont ici (COMBAT.md §0). Lot C2 : attaques mêlée / pistolet / fusil, recharge, chance bornée 5-95 %, couverture 0/1/2, ligne de vue.
export const COMBAT = {
  cell: 1,                       // cases de 1 m [décision]
  coutOrtho: 2, coutDiag: 3,     // en demi-PA : 1 PA orthogonal [décision], 1,5 PA diagonal [proposition], total arrondi au supérieur
  zoneRayon: 9,                  // zone de combat = carré de 19 x 19 cases centré sur le joueur ; ses cases de bord sont des sorties (fuite)
  coutSeRendre: 0, coutFinTour: 0,
  pvMinApres: 1,                 // §3 : PV remis à au moins 1 après le combat
  // lot C2 (§6 à §8)
  chanceMin: 5, chanceMax: 95,   // §7 [décision]
  malusParMetre: 4,              // §7 : − 4 % par mètre au-delà de la portée utile [proposition]
  couverture: [0, 20, 40],       // §8 : malus par niveau 0 / 1 / 2 [proposition]
  coutRecharger: 2,              // §6 [décision]
  pasLigneDeVue: 0.25,           // échantillonnage de la ligne de vue (m)
};
// §13 : 4 armes [proposition pour la liste] + mains nues. pa = coût d'une attaque (§6) ; portee = portée utile (m) ; mêlée = au contact (case voisine, diagonale comprise).
// degats [min, max] [proposition, point ouvert §15.3] ; chargeur = coups avant de recharger (réserve illimitée au lot C2).
export const ARMES = {
  mains:    { nom: 'Mains nues',   type: 'melee', pa: 3, portee: 1,  degats: [1, 3] },
  poignard: { nom: 'Poignard',     type: 'melee', pa: 3, portee: 1,  degats: [3, 5] },
  barre:    { nom: 'Barre de fer', type: 'melee', pa: 3, portee: 1,  degats: [4, 6] },
  defenses: { nom: 'Défenses',     type: 'melee', pa: 3, portee: 1,  degats: [2, 5] }, // chanchos de l'écluse des Verriers (MUTANTS §12.6) ; jamais au Sac
  baton:    { nom: 'Bâton',        type: 'melee', pa: 3, portee: 1,  degats: [2, 4] }, // Paca, le témoin sous les pins (SURVIVANT §8) ; jamais au Sac
  pistolet: { nom: 'Pistolet',     type: 'tir',   pa: 3, portee: 8,  degats: [4, 7],  chargeur: 6 },
  fusil:    { nom: 'Fusil',        type: 'tir',   pa: 4, portee: 15, degats: [6, 10], chargeur: 5 },
};
// arme du joueur : la meilleure du Sac dans cet ordre, sinon les mains nues
export const ORDRE_ARMES = ['fusil', 'pistolet', 'barre', 'poignard'];
export function openingWeapon(player) {
  const choice = player.preferredWeapon;
  if (choice === 'mains' || (ORDRE_ARMES.includes(choice) && player.inv?.[choice] > 0)) return choice;
  return ORDRE_ARMES.find(k => player.inv?.[k] > 0) || 'mains';
}
// Rencontres. ennemis : position relative à l'ancre (cases), pv, pa, initiative, arme (ARMES), competences { melee, armes } en %. fuitTour : l'ennemi s'enfuit au début de ce tour (rôdeur qui panique vite, §13) -> victoire.
// issues : chaînes d'actions de game.js (même format que les dialogues), drapeau combat_<id>_<issue> posé en plus.
export const ENCOUNTERS = {
  rodeur: {
    nom: 'Rôdeur du désert',
    prise: {
      auteur: 'rodeur', objet: 'bidon', minimum: 4, cout: 1, issue: 'vol',
      annonce: '« Garde tes trois autres, merde ! » Il agrippe une sangle.',
      consigne: 'Il tient un bidon. Éloigne-toi du rôdeur ou touche-le avant de finir ton tour.'
    },
    // ancres : centre de la zone 19 x 19 par lieu (docs/villes/dusk/DUSK_TOWN_POSITIONS.md) ; toute la zone est sur la carte (aucune case dans le vide)
    ancres: { dusk_q1: { x: 22.5, z: 26.5 }, dusk_q2: { x: 32.5, z: 26.5 } },
    ennemis: [{ id: 'rodeur', nom: 'Rôdeur', sprite: 'gen_rodeur', dx: 4, dz: 2, pv: 14, pa: 6, initiative: 6, arme: 'barre', competences: { melee: 45, armes: 20 }, fuitTour: 3 }],
    issues: {
      vol: 'take:bidon;flag:a_rodeur_fait;flag:a_rodeur_paye',
      victoire: 'flag:a_rodeur_fait',                // il détale ; les bidons restent
      fuite: 'flag:a_rodeur_fait',                   // tu as couru jusqu'au bout de la rue
      reddition: 'take:bidon;flag:a_rodeur_fait;flag:a_rodeur_paye',    // tu lâches un bidon
      defaite: 'take:bidon;flag:a_rodeur_fait;flag:a_rodeur_paye',      // tu te réveilles dans le sable, un bidon en moins (jamais de mort au lot C1)
    },
    textes: {
      debut: 'Il empoigne la barre à deux mains. Les bidons sont derrière toi.',
      intimidation: 'Il lâche la barre. « Ben crève de soif avec, alors. » Tu gardes les bidons.',
      vol: 'La sangle casse. Il détale avec un bidon. Il t’en reste trois.',
      victoire: 'Il recule, crache, et file vers les ruines.',
      fuite: 'Tu cours jusqu\u2019au bout de la rue. Il ne suit pas.',
      reddition: 'Tu poses un bidon par terre. Il le ramasse et s\u2019en va.',
      defaite: 'Le sable. Le ciel. Il manque un bidon.',
    },
  },
};

// Les coûts sont en PA, les malus en points de pourcentage. Une visée ne cumule
// jamais deux blessures sur la même zone. Les blessures durent un affrontement.
export const TACTIQUES = {
  direct: { nom: 'Direct', cout: 0, malus: 0, effet: 'Dégâts normaux' },
  jambes: { nom: 'Jambes', cout: 1, malus: 10, effet: '+1 PA par pas adverse' },
  bras: { nom: 'Bras', cout: 1, malus: 15, effet: 'Précision adverse −20 pts' },
  tete: { nom: 'Tête', cout: 1, malus: 30, effet: 'Dégâts doublés' },
  intimider: { nom: 'Intimider', cout: 3, portee: 6, effet: 'Ébranler, ou faire fuir une cible affaiblie' }
};
export const MORALE = {
  gardeParPA: 5, gardeMax: 20, precisionBras: 20, pasBlesse: 2,
  volonte: 5, bonusGueule: 2, seuilRepli: 0.5, multiplicateurTete: 2
};
