import { TACTIQUES, MORALE as M, COMBAT } from '../data/combat.js';
import { VOLONTE, rollVolonte } from '../data/volonte.js';

export const volonte = (s,u) => u.joueur ? s.character?.attrs?.volonte ?? M.volonte : u.volonte ?? M.volonte;
function douleur(s,u) {
  const b = VOLONTE.blessures;
  return 1 - Math.min(b.max, Math.max(0,volonte(s,u)-5)*b.reductionParPoint);
}
export const coutPas = (s,u,diag) => (diag ? COMBAT.coutDiag : COMBAT.coutOrtho) +
  (u.jambes ? Math.round(M.pasBlesse*douleur(s,u)) : 0);
export const malusBras = (s,u) => u.bras ? Math.round(M.precisionBras*douleur(s,u)) : 0;
export const garde = pa => Math.min(pa*M.gardeParPA, M.gardeMax);
export function panique(s,u,rng) {
  if (!u.actif || u.panique || rollVolonte(volonte(s,u),VOLONTE.panique.seuil,rng).ok) return false;
  u.panique = VOLONTE.panique.perteAp;
  return true;
}

// Le pourcentage annoncé est le décompte exact des jets de Volonté qui échouent.
// Pas de jet pendant la prévisualisation. Pas de relance sur la même cible.
export function menace(s,u,t,vue) {
  const a = TACTIQUES.intimider, c = s.character, stats = c?.attrs || {};
  const r = { cible:t.id, mode:'intimider', pa:a.cout, ok:false, chance:0, distance:vue.distance };
  if (t.arme === 'defenses') return {...r, raison:'animal'};
  if (t.menace) return {...r, raison:'deja_menace'};
  if (!vue.vue) return {...r, raison:'pas_de_ligne_de_vue'};
  if (vue.distance > a.portee) return {...r, raison:'trop_loin'};
  const faiblesse = t.pv <= t.pvMax*M.seuilRepli || !!t.panique || !!t.ebranle;
  const seuil = Math.max(stats.force ?? 5, stats.charisme ?? 5) +
    (c?.effects?.intimidate ? M.bonusGueule : 0) + Number(faiblesse);
  const {min,max} = VOLONTE.jet, resistance = volonte(s,t);
  const echecs = Math.max(0, Math.min(max-min+1, seuil-resistance-min));
  r.chance = Math.round(100*echecs/(max-min+1));
  r.seuil = seuil;
  r.repli = faiblesse || !!t.fuitTour;
  r.effet = r.repli ? (t.rendSous ? 'Reddition du groupe' : 'Fuite de la cible') : '−'+VOLONTE.panique.perteAp+' PA au prochain tour';
  if (!echecs) return {...r,raison:'impassible'};
  return u.pa < a.cout ? {...r,raison:'pa_insuffisants'} : {...r,ok:true};
}
