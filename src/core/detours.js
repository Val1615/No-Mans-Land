// Banc DEV isolé. Les mêmes grilles et commandes servent en campagne.
import { ENCOUNTERS } from '../data/combat.js';
import { buildCharacter, DEFAULT_DRAFT, raceFlags } from '../data/character.js';

export const ETAPES = {
  rue: ['dusk_q1', 21.5, 20.5], passage: ['dusk_q1', 18.5, 26.5],
  moteur: ['dusk_q1', 21.5, 20.5], duo: ['dusk_q1', 21.5, 20.5],
  temoin: ['dusk_q1', 21.5, 20.5], bar: ['bar_in', 5, 5],
  mara: ['mara_in', 3, 4], barrage: ['steel_asia', 24, 29]
};

export function lancerEssai(game, nom) {
  if (!Object.hasOwn(ETAPES,nom)) return false;
  const [location,x,z] = ETAPES[nom];
  const snap = game.snapshot();
  snap.location = location;
  snap.character = buildCharacter(DEFAULT_DRAFT);
  const livraison=!['barrage','duo','temoin'].includes(nom);
  snap.flags = raceFlags(snap.character);
  if(livraison) snap.flags.a_debut=true;
  snap.vieEntendue = {};
  Object.assign(snap.player,{x,z,hp:24,maxHp:24,inv:livraison?{bidon:4,pistolet:1}:{pistolet:1},preferredWeapon:'pistolet',credits:20});
  if (nom==='bar'||nom==='mara') {
    Object.assign(snap.flags,{combat_rodeur_vol:true,a_rodeur_fait:true,a_rodeur_paye:true,pompe_pose:true,pompe_clinique:true});
    snap.player.inv.bidon=3;
  }
  game.restore(snap);
  if(location!=='dusk_q1') return true;
  if(nom==='duo'||nom==='temoin') {
    const roles = nom==='duo';
    ENCOUNTERS[nom] = {
      nom:'Deux contre un', issues:{}, opaque:true, positions:true,
      textes:{debut:roles?'« Tiens le passage. Sors de ma ligne si je lève le bras. »':'Deux hommes avancent sur toi.'},
      ennemis:[
        {id:'tireur',nom:'Tireur',sprite:'gen_rodeur',dx:6,dz:0,pv:15,pa:6,arme:'pistolet',initiative:6,
          competences:{armes:60},protege:roles?'guetteur':null,rendSous:.3},
        {id:'guetteur',nom:'Guetteur',sprite:'gen_rodeur',dx:3,dz:0,pv:12,pa:6,arme:'barre',initiative:5,
          competences:{melee:45},poste:roles?'tireur':null}
      ]
    };
    return game.startCombat(nom).ok;
  }
  const base=ENCOUNTERS.rodeur;
  const moteur=nom==='moteur';
  const id='sol_'+nom;
  ENCOUNTERS[id]={...base, bilan:'rodeur', ancres:{dusk_q1:{x,z}}, moteur,
    ennemis:[{...base.ennemis[0], dx:nom==='passage'?0:2, dz:nom==='passage'?-2:0, fuitTour:moteur?4:3}],
    textes:{...base.textes, ...(moteur?{debut:'Un camion approche. « Tire et ils nous verront tous les deux. »'}:{})}};
  return game.startCombat(id).ok;
}
