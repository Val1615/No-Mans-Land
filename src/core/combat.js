// Combat C1 à C3 : machine à états pure (aucune dépendance au rendu). Voir src/data/combat.js et docs/design/COMBAT.md.
// state.combat = { id, phase: 'joueur'|'ennemi'|'fin', tour, ordre, actif, units, zone, issue } ; jamais sauvegardé (snapshot l'ignore).
import { VOLONTE, rollVolonte } from '../data/volonte.js';
import { coutPas, malusBras, garde, panique, menace, volonte } from './tactiques.js';
import { TACTIQUES, MORALE, COMBAT, ENCOUNTERS, ARMES, ORDRE_ARMES, openingWeapon } from '../data/combat.js';
import { UNITS } from '../data/units.js';

export function createCombat(ctx) { // ctx = { state, grids, emit, act }
  const { state, emit } = ctx;
  const C = () => state.combat;
  const sub = () => ctx.grids[state.location];
  // case de 1 m libre si ses 4 sous-cases de 0,5 m le sont (COMBAT.md §5)
  const cellFree = (i, j) => { const g = sub(); return [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => g.free(2 * i + a, 2 * j + b)); };
  const inZone = (i, j) => { const z = C().zone; return i >= z.i0 && i <= z.i1 && j >= z.j0 && j <= z.j1; };
  const isExit = (i, j) => { const z = C().zone; return i === z.i0 || i === z.i1 || j === z.j0 || j === z.j1; };
  const unitAt = (i, j, except) => C().units.find(u => u.actif && u !== except && u.i === i && u.j === j);
  const walkable = (i, j, who) => inZone(i, j) && cellFree(i, j) && !unitAt(i, j, who);
  const cellOf = (x, z) => [Math.floor(x), Math.floor(z)];
  const center = (i, j) => ({ x: i + 0.5, z: j + 0.5 });
  const pa = half => Math.ceil(half / 2);
  // A* 8 directions sans couper les coins, coût 1 / 1,5 PA (demi-PA entiers : 2 / 3)
  function path(who, ti, tj) {
    if (!walkable(ti, tj, who)) return null;
    const key = (i, j) => i + ',' + j, open = new Map(), g = new Map(), came = new Map(), closed = new Set();
    const h = (i, j) => { const dx = Math.abs(i - ti), dz = Math.abs(j - tj); return COMBAT.coutOrtho * Math.abs(dx - dz) + COMBAT.coutDiag * Math.min(dx, dz); };
    const k0 = key(who.i, who.j); open.set(k0, [who.i, who.j, h(who.i, who.j)]); g.set(k0, 0);
    while (open.size) {
      let best = null; for (const [k, v] of open) if (!best || v[2] < best[1][2]) best = [k, v];
      const [k, [i, j]] = best; open.delete(k);
      if (i === ti && j === tj) { const cells = []; let c = k; while (c != null) { const [a, b] = c.split(',').map(Number); cells.push([a, b]); c = came.get(c); }
        cells.reverse(); return { cells, half: g.get(k), pa: pa(g.get(k)) }; }
      closed.add(k);
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj, nk = key(ni, nj);
        if (closed.has(nk) || !walkable(ni, nj, who)) continue;
        if (di && dj && (!walkable(i + di, j, who) || !walkable(i, j + dj, who))) continue;
        const ng = g.get(k) + coutPas(state,who,di && dj);
        if (ng < (g.get(nk) ?? Infinity)) { g.set(nk, ng); came.set(nk, k); open.set(nk, [ni, nj, ng + h(ni, nj)]); }
      }
    }
    return null;
  }
  // toutes les cases atteignables avec les PA restants (Dijkstra borné)
  function reachable(who = player()) {
    const out = new Map([[who.i + ',' + who.j, 0]]), q = [[who.i, who.j, 0]], max = who.pa * 2;
    while (q.length) { q.sort((a, b) => a[2] - b[2]); const [i, j, c] = q.shift();
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj, k = ni + ',' + nj;
        if (!walkable(ni, nj, who) || (di && dj && (!walkable(i + di, j, who) || !walkable(i, j + dj, who)))) continue;
        const nc = c + coutPas(state,who,di && dj); if (nc > max || nc >= (out.get(k) ?? Infinity)) continue; out.set(k, nc); q.push([ni, nj, nc]); } }
    return [...out].map(([k, c]) => { const [i, j] = k.split(',').map(Number); return { i, j, pa: pa(c) }; });
  }
  const player = () => C()?.units.find(u => u.joueur);
  const actif = () => C()?.units[C().actif];
  function start(id) {
    const E = ENCOUNTERS[id]; if (!E) return { ok: false, reason: 'combat_inconnu' };
    emit({ type: 'combat_autosave', id }); // main.js écrit l'autosave AVANT que le combat n'existe (COMBAT.md §1)
    const p = state.player, anc = E.ancres?.[state.location]; if (anc) Object.assign(p, { x: anc.x, z: anc.z, path: [], pending: null }); // le rôdeur te coince sur le terrain dégagé
    const R = COMBAT.zoneRayon; let [pi, pj] = cellOf(p.x, p.z);
    // rencontres (docs/rencontres/ARCHI.md §4) : E.centre fixe la zone sur la scène ; le joueur y est ramené (case intérieure, jamais une case de sortie), sans téléportation au centre
    const [ci, cj] = E.centre ? cellOf(E.centre.x, E.centre.z) : [pi, pj];
    if (E.centre) { pi = Math.max(ci - R + 1, Math.min(ci + R - 1, pi)); pj = Math.max(cj - R + 1, Math.min(cj + R - 1, pj)); }
    state.combat = { id, phase: 'joueur', tour: 1, actif: 0, issue: null, preview: null, zone: { i0: ci - R, i1: ci + R, j0: cj - R, j1: cj + R }, units: [] };
    const ch = state.character || {};
    const pu = { id: 'joueur', nom: ch.name || 'Toi', joueur: true, actif: true, i: pi, j: pj, x: pi + 0.5, z: pj + 0.5, path: [], paMax: ch.ap || 5, pa: ch.ap || 5, initiative: ch.initiative ?? 5 };
    pu.arme = openingWeapon(p); pu.charge = ARMES[pu.arme].chargeur ?? null;
    if (!cellFree(pi, pj)) { const f = nearestFree(pi, pj); if (f) Object.assign(pu, { i: f[0], j: f[1], x: f[0] + 0.5, z: f[1] + 0.5 }); }
    state.combat.units.push(pu);
    // ennemis : e.si (condition de présence, ex. Pibe parti), e.x/e.z (position absolue sur la scène) sinon e.dx/e.dz (relative au joueur),
    // e.armeSi { drapeau: arme } (Morsa désarmé : mains nues), e.entreTour (renfort : entre au début de ce tour), e.rendSous (se rend sous cette part de PV)
    // textes.rend { id: ligne } : texte de reddition propre à un ennemi (une bête ne lève pas les mains : « Le gris détale. »), sinon « X lève les mains. »
    for (const e of E.ennemis) { if (e.si && ctx.cond && !ctx.cond(e.si)) continue;
      let [i, j] = e.x != null ? cellOf(e.x, e.z) : [pu.i + e.dx, pu.j + e.dz]; if (!walkable(i, j, null)) { const f = nearestFree(i, j); if (f) [i, j] = f; }
      const arme = Object.entries(e.armeSi || {}).find(([f]) => state.flags[f])?.[1] || e.arme || 'mains', attend = (e.entreTour || 0) > 1;
      state.combat.units.push({ ...e, joueur: false, actif: !attend, attend, i, j, x: i + 0.5, z: j + 0.5, path: [], paMax: e.pa, pa: e.pa, pvMax: e.pv, arme, charge: ARMES[arme].chargeur ?? null }); }
    state.combat.units.sort((a, b) => b.initiative - a.initiative || (a.joueur ? -1 : 1)); // initiative décroissante ; égalité : le joueur d'abord
    Object.assign(p, { x: pu.x, z: pu.z, path: [], pending: null });
    emit({ type: 'combat_start', id, text: E.textes?.debut });
    if (E.moteur) emit({type:'moteur'});
    state.combat.actif=Math.max(0,state.combat.units.findIndex(u=>u.actif));
    beginTurn(); return { ok: true };
  }
  function nearestFree(i, j) { for (let r = 1; r <= 4; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) if (walkable(i + di, j + dj, null)) return [i + di, j + dj]; return null; }
  // Un objectif annoncé laisse au joueur un tour entier pour réagir.
  // La prise ne déplace aucun objet avant la résolution de l'issue.
  function peutSaisir(u, prise) {
    return prise && u.id === prise.auteur && !u.bras && !u.ebranle &&
      u.pa >= prise.cout && state.player.inv?.[prise.objet] >= prise.minimum &&
      cheb(u, player()) === 1;
  }
  function beginTurn() {
    const c = C(), u = actif(); u.ebranle = u.panique || 0;
    u.pa = Math.max(0, u.paMax - u.ebranle);
    u.panique = u.garde = 0;
    c.mode = 'direct';
    c.phase = u.joueur ? 'joueur' : 'ennemi'; c.preview = null; c._ai = 0;
    // Le bruit attire le camion même si le tir manque. Une prise ne survit pas à la fuite.
    if (!u.joueur && c.phares) {
      c.prise=null;
      u.actif=false;
      emit({type:'combat_fuite_ennemi',id:u.id,text:'Deux phares balayent la rue. Il lâche tout.'});
      if (!checkEnd()) next();
      return;
    }
    if (c.prise && c.prise.auteur === u.id) {
      const prise = c.prise;
      c.prise = null;
      if (peutSaisir(u, prise)) { finish(prise.issue); return; }
    }
    if (!u.joueur && u.fuitTour && c.tour >= u.fuitTour) { u.actif = false; emit({ type: 'combat_fuite_ennemi', id: u.id, text: `${u.nom} s\u2019enfuit.` }); if (!checkEnd()) next(); return; }
    emit({ type: 'combat_tour', tour: c.tour, qui: u.id });
  }
  function next() {
    const c = C(); if (!c || c.phase === 'fin') return;
    let n = c.actif; for (let k = 0; k < c.units.length; k++) { n = (n + 1) % c.units.length; if (n === 0) { c.tour++; renforts(); } if (c.units[n].actif) break; }
    c.actif = n; beginTurn();
  }
  function renforts() { const c = C(); for (const u of c.units) if (u.attend && c.tour >= u.entreTour) { u.attend = false; u.actif = true;
    if (!walkable(u.i, u.j, u)) { const f = nearestFree(u.i, u.j); if (f) Object.assign(u, { i: f[0], j: f[1], x: f[0] + 0.5, z: f[1] + 0.5 }); }
    emit({ type: 'combat_renfort', id: u.id, text: `${u.nom} entre dans le combat.` }); } }
  function checkEnd() { if (C().units.some(u => u.rendu)) { finish('victoire'); return true; } // le chef se rend : la bande lâche prise
    if (!C().units.some(u => !u.joueur && (u.actif || u.attend))) { finish('victoire'); return true; } return false; }
  // --- commandes du joueur ---
  const mine = () => C() && C().phase === 'joueur' && actif()?.joueur && !player().path.length;
  function previewTo(x, z) { if (!mine()) return null; const [i, j] = cellOf(x, z), u = player(), p = path(u, i, j);
    C().preview = p ? { i, j, cells: p.cells, pa: p.pa, ok: p.pa <= u.pa } : { i, j, cells: [], pa: null, ok: false }; return C().preview; }
  function moveTo(x, z) {
    if (!mine()) return { ok: false, reason: 'pas_ton_tour' };
    const [i, j] = cellOf(x, z), u = player(), p = path(u, i, j);
    if (!p || p.cells.length < 2) return { ok: false, reason: 'case_inaccessible' };
    if (p.pa > u.pa) return { ok: false, reason: 'pa_insuffisants', cout: p.pa, pa: u.pa };
    u.pa -= p.pa; u.path = p.cells.slice(1).map(([a, b]) => center(a, b)); u.i = i; u.j = j; C().preview = null; C()._arrive = true;
    const prise = C().prise;
    if (prise && cheb(u, unit(prise.auteur)) > 1) {
      C().prise = null;
      emit({type:'combat_degagement', text:'Tu tires la sangle hors de sa main.'});
    }
    emit({ type: 'combat_move', qui: 'joueur', cout: p.pa }); return { ok: true, cout: p.pa, pa: u.pa };
  }
  function endTurn() { if (!mine()) return { ok: false, reason: 'pas_ton_tour' }; player().garde = garde(player().pa); emit({ type: 'combat_fin_tour', tour: C().tour }); next(); return { ok: true }; }
  function surrender() { if (!mine()) return { ok: false, reason: 'pas_ton_tour' }; finish('reddition'); return { ok: true }; }
  // --- C2 : attaques, ligne de vue, couverture (COMBAT.md §6 à §8) ---
  const coverCache = {};
  const oublierCouverture = loc => { delete coverCache[loc]; }; // lieu ajouté ou retiré à chaud (rencontres)
  function coverMap() { const loc = state.location; if (coverCache[loc]) return coverCache[loc]; const m = new Map(), e = 0.05;
    for (const s of (ctx.coverOf ? ctx.coverOf(loc) : [])) for (let i = Math.floor(s.x + e); i <= Math.floor(s.x + s.w - e); i++) for (let j = Math.floor(s.z + e); j <= Math.floor(s.z + s.d - e); j++) { const k = i + ',' + j; m.set(k, Math.max(m.get(k) || 0, s.h)); }
    return (coverCache[loc] = m); }
  const hauteur = (i, j) => coverMap().get(i + ',' + j) || 0;
  const cheb = (a, b) => Math.max(Math.abs(a.i - b.i), Math.abs(a.j - b.j));
  // cases traversées par la ligne centre à centre (extrémités exclues)
  function ligne(a, b) { const x0 = a.i + 0.5, z0 = a.j + 0.5, x1 = b.i + 0.5, z1 = b.j + 0.5, n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / COMBAT.pasLigneDeVue), seen = new Set([a.i + ',' + a.j, b.i + ',' + b.j]), out = [];
    for (let k = 1; k < n; k++) { const t = k / n, i = Math.floor(x0 + (x1 - x0) * t), j = Math.floor(z0 + (z1 - z0) * t), key = i + ',' + j; if (!seen.has(key)) { seen.add(key); out.push([i, j]); } }
    return out; }
  // Dans le banc opaque, même un mur adjacent arrête le tir. Ailleurs, vue coupée par un solide haut (2) loin de la cible ; couverture = plus haut solide traversé au contact de la cible (§8)
  function visee(a, b) { const cells = ligne(a, b), distance = Math.hypot(a.i - b.i, a.j - b.j); let couverture = 0;
    for (const [i, j] of cells) { const h = hauteur(i, j); if (!h) continue; const pres = Math.max(Math.abs(i - b.i), Math.abs(j - b.j)) <= 1;
      if (h === 2 && (!pres || ENCOUNTERS[C()?.id]?.opaque)) return { vue: false, couverture: 2, distance, obstacle: [i, j] };
      if (pres) couverture = Math.max(couverture, h); }
    return { vue: true, couverture, distance }; }
  const armeDe = u => ARMES[u.arme] || ARMES.mains;
  const competence = (u, type) => { const k = type === 'tir' ? 'armes' : 'melee'; return u.joueur ? (state.character?.skills?.[k] ?? 30) : (u.competences?.[k] ?? 30); };
  const borne = v => Math.max(COMBAT.chanceMin, Math.min(COMBAT.chanceMax, Math.round(v)));
  function evaluer(u, t, mode = 'direct') {
    const A = armeDe(u), base = competence(u, A.type), r = { arme: u.arme, type: A.type, pa: A.pa, base, cible: t.id };
    if (!Object.hasOwn(TACTIQUES,mode)) return {...r,ok:false,raison:'mode_inconnu'};
    if (!t.actif) return { ...r, ok: false, raison: 'cible_hors_combat' };
    if (mode === 'intimider') return menace(state,u,t,visee(u,t));
    const a=TACTIQUES[mode];
    r.mode=mode; r.pa+=a.cout; r.effet=a.effet;
    if ((mode==='bras'||mode==='jambes') && t[mode]) return {...r,ok:false,raison:'deja_blesse'};
    const precision=base-a.malus-malusBras(state,u)-(t.garde||0);
    if (A.type === 'melee') { const brut = precision; Object.assign(r, { distance: Math.hypot(u.i - t.i, u.j - t.j), couverture: 0, brut, chance: borne(brut) });
      if (cheb(u, t) > 1) return { ...r, ok: false, raison: 'hors_portee' }; }
    else { const v = visee(u, t), malPortee = COMBAT.malusParMetre * Math.max(0, v.distance - A.portee);
      Object.assign(r, { distance: v.distance, couverture: v.couverture, malPortee: Math.round(malPortee), charge: u.charge });
      if (!v.vue) return { ...r, ok: false, raison: 'pas_de_ligne_de_vue', chance: 0 };
      if (u.protege && ligne(u,t).some(([i,j])=>unitAt(i,j)?.id===u.protege))
        return {...r,ok:false,raison:'allie_sur_axe',chance:0};
      r.brut = precision - malPortee - COMBAT.couverture[v.couverture]; r.chance = borne(r.brut);
      if (!(u.charge > 0)) return { ...r, ok: false, raison: 'chargeur_vide' }; }
    if (r.pa > u.pa) return { ...r, ok: false, raison: 'pa_insuffisants' };
    return { ...r, ok: true };
  }
  function intimider(u,t,ev) {
    t.menace = true;
    const touche = !rollVolonte(volonte(state,t),ev.seuil,ctx.rand).ok;
    if (touche && ev.repli) {
      t.actif = false;
      t.rendu = !!t.rendSous; // seul le chef engage toute la bande
      t.retraite = true;
    } else if (touche) t.panique = VOLONTE.panique.perteAp;
    const res = {...ev, auteur:u.id, touche, degats:0};
    C().dernier = res;
    const effet = !touche ? 'tient bon.' : !ev.repli ? 'hésite. −2 PA au prochain tour.' :
      t.rendu ? 'fait baisser les armes.' : 'décroche.';
    emit({...res,type:'combat_menace',text:t.nom+' '+effet});
    return res;
  }
  function attaquer(u, t, mode='direct') {
    const ev = evaluer(u,t,mode);
    if (!ev.ok) return ev;
    u.pa -= ev.pa;
    u.heading = Math.atan2(t.i-u.i,t.j-u.j);
    if (mode==='intimider') return intimider(u,t,ev);
    const A = armeDe(u);
    if (A.chargeur) u.charge--;
    if (u.joueur && A.chargeur && ENCOUNTERS[C().id].moteur && !C().phares) {
      C().phares=true;
      emit({type:'phares',text:'Le camion vire au bruit du tir.'});
    }
    const roll = Math.floor(ctx.rand()*100), touche = roll < ev.chance;
    let degats = 0;
    const effets=[];
    if (touche) {
      degats = A.degats[0]+Math.floor(ctx.rand()*(A.degats[1]-A.degats[0]+1));
      if (mode==='tete') degats *= MORALE.multiplicateurTete;
      if (C().prise?.auteur === t.id) {
        C().prise = null;
        effets.push('Il lâche la sangle');
      }
      const pv = t.joueur ? state.player.hp : t.pv;
      const max = t.joueur ? state.player.maxHp : t.pvMax;
      const reste = Math.max(0,pv-degats);
      if (t.joueur) state.player.hp = reste;
      else t.pv = reste;
      if (!t.joueur && reste===0) {
        t.actif = false;
        effets.push(t.nom+' tombe');
        for (const ami of C().units) if (!ami.joueur && panique(state,ami,ctx.rand)) effets.push(ami.nom+' panique');
      } else if (!t.joueur && t.rendSous && reste<=max*t.rendSous) {
        t.actif = false; t.rendu = true;
        emit({type:'combat_rend',id:t.id,text:ENCOUNTERS[C().id]?.textes?.rend?.[t.id] || t.nom+' lève les mains.'});
      } else if (reste>0) {
        if (mode==='bras'||mode==='jambes') { t[mode]=true; effets.push(ev.effet); }
        const seuil = max*VOLONTE.panique.seuilPv;
        if (pv>=seuil && reste<seuil && panique(state,t,ctx.rand)) effets.push(t.nom+' panique');
      }
    }
    const res = {...ev,roll,touche,degats,auteur:u.id};
    C().dernier = res;
    const action = mode==='direct' ? A.nom : TACTIQUES[mode].nom;
    emit({...res,type:'combat_attaque',text:[u.nom,action,touche?'−'+degats+' PV':'manqué',...effets].join(' · ')});
    return res;
  }
  function apres() { if (state.player.hp <= 0) { finish('defaite'); return true; } return checkEnd(); }
  const unit = id => C()?.units.find(u => u.id === id);
  function setMode(mode) {
    if (!mine() || !Object.hasOwn(TACTIQUES,mode)) return false;
    C().mode=mode;
    C().preview=null;
    return true;
  }
  function previewAttack(id) { if (!mine()) return null; const t = unit(id); if (!t || t.joueur) return null; const me = player(); C().preview = { i: t.i, j: t.j, de: [me.i, me.j], cells: [], ...evaluer(me, t, C().mode), type: 'attaque' }; return C().preview; }
  function attack(id) { if (!mine()) return { ok: false, reason: 'pas_ton_tour' }; const t = unit(id); if (!t || t.joueur) return { ok: false, reason: 'cible_inconnue' };
    const r = attaquer(player(), t, C().mode); if (r.ok) { C().preview = null; C().mode='direct'; apres(); } return r; }
  function reload(u = null) { const me = u || player(); if ((!u && !mine()) || (u && (!C() || u!==actif()))) return { ok: false, reason: 'pas_ton_tour' }; const A = armeDe(me);
    if (!A.chargeur) return { ok: false, reason: 'pas_de_chargeur' }; if (me.charge >= A.chargeur) return { ok: false, reason: 'chargeur_plein' };
    if (me.pa < COMBAT.coutRecharger) return { ok: false, reason: 'pa_insuffisants' };
    C().preview=null; me.pa -= COMBAT.coutRecharger; me.charge = A.chargeur; emit({ type: 'combat_recharge', qui: me.id, text: `${me.nom} recharge.` }); return { ok: true, pa: me.pa }; }
  // Un tireur compare sa position avec les cases accessibles avant son tir.
  // Payer un pas ne doit pas sacrifier une deuxième attaque pour un gain minime.
  function chercherAngle(u,pl,ev) {
    const A=armeDe(u);
    if(u.pa<=A.pa || u.charge<=0) return false;
    function score(pos,tir) {
      if(!tir.ok) return -Infinity;
      const retour=visee(pl,pos);
      const protection=retour.vue ? COMBAT.couverture[retour.couverture] : COMBAT.couverture[2];
      const bonus=armeDe(pl).type==='tir' ? protection : cheb(pos,pl)>1 ? 12 : 0;
      return tir.chance*Math.min(u.charge,Math.floor(pos.pa/A.pa))+bonus;
    }
    let meilleur=score(u,ev), caseVisee=null;
    for(const q of reachable(u)) {
      if(!q.pa || q.pa+A.pa>u.pa) continue;
      const position={...u,i:q.i,j:q.j,pa:u.pa-q.pa};
      const valeur=score(position,evaluer(position,pl))-q.pa*2;
      if(valeur>meilleur) { meilleur=valeur; caseVisee=q; }
    }
    if(!caseVisee) return false;
    const trajet=path(u,caseVisee.i,caseVisee.j);
    if(!trajet || trajet.pa+A.pa>u.pa) return false;
    u.pa-=trajet.pa;
    u.path=trajet.cells.slice(1).map(([i,j])=>center(i,j));
    u.i=caseVisee.i; u.j=caseVisee.j;
    emit({type:'combat_move',qui:u.id,cout:trajet.pa,angle:true});
    return true;
  }
  function aiStep() {
    const c = C(), u = actif(), pl = player(), A = armeDe(u);
    const prise = ENCOUNTERS[c.id].prise;
    if (!u.priseTentee && peutSaisir(u, prise)) {
      u.priseTentee = true;
      u.pa -= prise.cout;
      c.prise = prise;
      emit({type:'combat_prise', text:prise.annonce});
      return next();
    }
    if (A.chargeur && u.charge<=0) { if(u.pa<COMBAT.coutRecharger) return next(); reload(u); c._ai=.5; return; }
    const ev = evaluer(u, pl);
    if (A.type==='tir' && chercherAngle(u,pl,ev)) {
      if(ev.raison==='allie_sur_axe') emit({type:'angle',text:'« Baisse-toi ! » Le tireur se décale.'});
      return;
    }
    if (ev.raison==='allie_sur_axe') {
      emit({type:'retenue',text:'Le tireur baisse son arme. « Tu me bouches la vue ! »'});
      return next();
    }
    if (u.poste && !unit(u.poste)?.actif) {
      u.actif=false; u.retraite=true;
      emit({type:'combat_fuite_ennemi',id:u.id,text:'Le guetteur regarde derrière lui. Plus personne. Il décampe.'});
      if(!checkEnd()) next();
      return;
    }
    if (u.poste && !ev.ok && cheb(u,pl)>1) {
      u.garde=garde(u.pa);
      emit({type:'poste',text:'« Je reste ici. Passe par l’autre côté ! »'});
      return next();
    }
    if (ev.ok) { attaquer(u, pl); if (apres()) return; c._ai = 0.6; return; }
    const adj = cheb(u, pl) <= 1;
    if (!adj && !(A.type === 'tir' && ev.raison === 'pa_insuffisants')) { let best = null;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const p = path(u, pl.i + di, pl.j + dj); if (p && (!best || p.half < best.half)) best = p; }
      if (best && best.cells.length > 1) { let half = 0, k = 1; // avance autant que les PA le permettent, en gardant de quoi frapper si possible
        for (; k < best.cells.length; k++) { const [a, b] = best.cells[k], [pa0, pb0] = best.cells[k - 1]; const h = coutPas(state,u,a !== pa0 && b !== pb0); if (pa(half + h) > u.pa) break; half += h; }
        if (k > 1) { u.pa -= pa(half); u.path = best.cells.slice(1, k).map(([a, b]) => center(a, b)); [u.i, u.j] = best.cells[k - 1]; emit({ type: 'combat_move', qui: u.id, cout: pa(half) }); return; } } }
    next();
  }
  function step(dt) {
    const c = C(); if (!c) return;
    const sp = UNITS.walkSpeed * dt, speed = state.combatSpeed || 1;
    for (const u of c.units) advance(u, sp * speed);
    const pu = player(); Object.assign(state.player, { x: pu.x, z: pu.z }); if (pu.heading !== undefined) state.player.heading = pu.heading;
    if (c.phase === 'fin') return;
    if (!pu.path.length && c._arrive) { c._arrive = false; if (isExit(pu.i, pu.j)) { finish('fuite'); return; } } // fuite : fin d'un déplacement sur une case de bord
    if (c.phase === 'ennemi' && !c.units.some(u => u.path.length)) { c._ai -= dt * speed; if (c._ai <= 0) aiStep(); }
  }
  function advance(a, sp) { while (sp > 0 && a.path.length) { const n = a.path[0], dx = n.x - a.x, dz = n.z - a.z, d = Math.hypot(dx, dz); if (d > 1e-6) a.heading = Math.atan2(dx, dz);
    if (d <= sp) { a.x = n.x; a.z = n.z; a.path.shift(); sp -= d; } else { a.x += dx / d * sp; a.z += dz / d * sp; sp = 0; } } }
  function finish(issue) {
    const c = C(), E = ENCOUNTERS[c.id]; c.phase = 'fin'; c.issue = issue;
    state.flags[`combat_${E.bilan || c.id}_${issue}`] = true;
    if (E.prefixe) for (const u of c.units) if (!u.joueur && u.pv <= 0) state.flags[`${E.prefixe}${u.id}_ko`] = true; // rencontres : les morts restent (journal de la case)
    const pu = player(); Object.assign(state.player, { x: pu.i + 0.5, z: pu.j + 0.5, path: [], pending: null }); // avant les issues : un warp d'issue (défaite) n'est pas écrasé
    for (const a of (E.issues[issue] || '').split(';').filter(Boolean)) ctx.act(a);
    if (state.player.hp < COMBAT.pvMinApres) state.player.hp = COMBAT.pvMinApres;
    const retraite = c.units.find(u => u.retraite && (u.rendu || c.units.length===2));
    const texte = issue==='victoire' && retraite ? (E.textes?.intimidation || retraite.nom+' cède le passage.') : E.textes?.[issue];
    emit({ type: 'combat_fin', id: c.id, issue, text: c.phares && issue==='victoire' && c.units.some(u=>!u.joueur && u.pv>0 && !u.retraite) ? 'Les phares tournent. Il file. Un verrou claque derrière toi.' : texte });
    state.combatLast = { id: c.id, issue, tour: c.tour }; state.combat = null;
  }
  // cases de la zone hors de la carte (vide) : doit rester vide
  function horsCarte() { const c = C(); if (!c) return null; const g = sub(), out = []; for (let i = c.zone.i0; i <= c.zone.i1; i++) for (let j = c.zone.j0; j <= c.zone.j1; j++) if (i < 0 || j < 0 || 2 * i + 1 >= g.w || 2 * j + 1 >= g.d) out.push([i, j]); return out; }
  // Un changement en plein tour permettrait de réinitialiser le chargeur gratuitement.
  function equip(id) {
    if (state.combat || state.combatPending) return false;
    if (id !== '' && id !== 'mains' && !(ORDRE_ARMES.includes(id) && state.player.inv[id] > 0)) return false;
    state.player.preferredWeapon = id || null;
    return true;
  }
  return { equip, setMode, previewAttack, attack, reload, evaluer: id => C() && evaluer(player(), unit(id),C().mode), evaluerDe: (a, b) => C() && evaluer(unit(a), unit(b)), visee: (a, b) => visee(a, b), hauteur, unit, armeDe, horsCarte, start, previewTo, moveTo, endTurn, surrender, step, reachable, path: (i, j) => C() && path(player(), i, j), cellFree, oublierCouverture, isExit: (i, j) => C() && isExit(i, j), player, actif, finish };
}
