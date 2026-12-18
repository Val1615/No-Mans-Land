import * as sourceWorld from './data/dusk_town.js';
import {createEditorBase} from '../editor/base.js';
import {applyEditorProject,loadPublishedMaps} from './core/editor-maps.js';
import { chargerCatalogue } from './core/catalogue.js';
import {bindEditorStory} from './core/editor-story.js'; // v7 : toute la ville (Q1 + Q2-Q4)
import { DIALOGUES, ITEMS } from './data/dialogues_town.js';
import { TACTIQUES, COMBAT, ENCOUNTERS } from './data/combat.js';
import { garde } from './core/tactiques.js';
import { createGame } from './core/game.js';
import { bindDetoursAudio } from './ui/detours-audio.js';
import { bindPumpAudio } from './ui/pompe-audio.js';
import { dialogueUI } from './ui/dialogue.js';
import { inventory } from './ui/armes.js';
import { journalQuests } from './ui/journal.js';
import { tracked, progress, QUEST_NOTES } from './data/quests.js';
import { createView } from './render/view.js';
import { bindPointer } from './input/pointer.js';
import { createChargeur } from './core/chargement.js'; // optimisation (12/11) : images chargées par lieu, le reste en arrière-plan
import { createShell } from './ui/shell.js';
import { sceau, retireSceau, echelleTerminal, echelleJeu, placeTerminal } from './ui/monogramme.js'; // sceau de chargement NML (canvas)
import { buildCharacter, derived, raceFlags, ORIGIN_ITEMS, originOf } from './data/character.js';
import { esc as safe } from './ui/illustrations.js';
import { placeLabels } from './ui/placement.js';
import { steelMapHtml, isSteel, coucheOf, drawSteelFog } from './ui/carte_steel.js';
import { createVoyage } from './core/voyage.js';
import { createMusic } from './core/ost_centre.js';
import { createCarteNml } from './ui/carte_nml.js';
import { createRencontres } from './core/rencontres.js'; // jalon 1 des rencontres : scènes de route (data/rencontres.js)
import { ITEMS_RENCONTRES } from './data/rencontres.js';
import { ITEMS_MEGA, VALIDATION, REFUS, CONSEIL, aBillet, aImplant, PIQUE_PUCE_P_REPERE, PIQUE_PUCE_P_GRILLE } from './data/mega_line.js';
Object.assign(ITEMS, ORIGIN_ITEMS); // v11 : objets d'origine
Object.assign(ITEMS, ITEMS_MEGA); Object.assign(ITEMS, ITEMS_RENCONTRES); // rencontres : armes gardées au Sac, carnet du chauffeur // Mega-Line : passe-implant piraté (texte seul)

// Tous les manifestes (reused, interiors, buildings, assets/steel/<quartier>) : src/core/catalogue.js, partagé avec l'éditeur de cartes
const { sprites, iman, bman, sols } = await chargerCatalogue();
// Optimisation du lancement (12/11) : plus de chargement de TOUTES les images (sols, bâtiments, intérieurs, décors de tous les quartiers)
// avant de jouer. Chaque image garde son URL ; elles sont chargées par lieu (src/core/chargement.js) : d'abord le lieu d'entrée, puis les voisins.
const urlsImages = { ...sols };
for (const [k, v] of Object.entries(bman)) urlsImages[k] = './assets/' + v.file;
for (const [k, v] of Object.entries(iman)) urlsImages[k] = './assets/' + v.file;
const mapsMan = await (await fetch('./assets/ui/maps/manifest.json')).json(); // lots 2 et 3 interface : cartes d'Ocre
const editorBase=createEditorBase(sourceWorld,{sprites,bman,iman,sols});
let publishedMaps=null;try{publishedMaps=await loadPublishedMaps();}catch(error){console.error('Éditeur : chargement des cartes impossible.',error);const warning=document.createElement('div');warning.id='editor-map-warning';warning.textContent='Les cartes modifiées n’ont pas pu être chargées. La carte d’origine est utilisée.';warning.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:100;background:#472b1b;color:#fff;padding:12px';document.body.append(warning);}
let world;try{world=applyEditorProject(sourceWorld,publishedMaps,editorBase);}catch(error){console.error('Carte publiée invalide :',error);world={...sourceWorld,editorProject:null};const warning=document.createElement('div');warning.id='editor-map-invalid';warning.textContent='Carte publiée invalide : le jeu utilise ses cartes intégrées. '+String(error.message).split('\n').slice(0,3).join(' ');warning.style.cssText='position:fixed;bottom:0;z-index:100;background:#472b1b;color:white;padding:12px';document.body.append(warning);}
const mapQuery=new URLSearchParams(location.search);if(mapQuery.get('dev')==='1'&&world.LOCATIONS[mapQuery.get('map')])world={...world,START:{...world.START,location:mapQuery.get('map')}};
// Emplacements en attente d'un asset d'Ocre (b.attente { cle, h }) : dès que la clé est livrée dans un manifeste, elle remplace le repli
// (sprite v3 natif centré par b.ancre, ou silhouette b.ph) sur l'emprise réservée ; les éléments b.repliDe de ce bâtiment sont retirés.
for (const L of Object.values(world.LOCATIONS)) { const livres = new Set();
  // L.gabaritsSeuls : clés livrées mais pas encore câblées (fiche de poses à lire) : le gabarit reste affiché (utilisé pendant la pose du plan Mega-Line v2)
  if (L.gabaritsSeuls) { for (const b of L.buildings || []) if (b.attente && b.sprite === b.attente.cle) b.sprite = 'gabarit:' + b.attente.cle; continue; }
  for (const b of L.buildings || []) if (b.attente && bman[b.attente.cle]) { b.sprite = b.attente.cle; delete b.ancre; delete b.ph; livres.add(b.id); }
  if (livres.size) L.buildings = L.buildings.filter(b => !livres.has(b.repliDe)); }
const game=createGame({...world,DIALOGUES:{...DIALOGUES,editor_silence:{start:{text:'Cette personne n’a pas encore de dialogue.',options:[{label:'Partir.',next:'end'}]}}},ITEMS},sprites);
const editorStory=bindEditorStory(game);
const chargeur = createChargeur({ world: game.world || world, urls: urlsImages, entree: k => bman[k] || iman[k] });
const lieuPret = id => chargeur.pret(id);
let imagesAutorisees = !window.__nmlMenu; // vrai dès que le cadre du Terminal est posé (ou sans Terminal : éditeur, tests isolés)

// lot 3 : voyage régional (les sorties régionales ouvrent la carte des No Man's Land)
const voyage = createVoyage({ game, manifest: mapsMan });
const rencontres = createRencontres({ game, voyage, say: t => say(t), msg: () => $('msg').textContent, sprites }); // crochet de case, scène à chaud, journal par case
if (new URLSearchParams(location.search).get('rencontres') === '0') rencontres.actives = false; // tests du voyage seul : aucun tirage (forcer reste possible)
const $ = id => document.getElementById(id);
var shell = null;
// Un seul élément <audio> pour toute la partie : OST dédiées en boucle sur Center-Town et Fréquence Strip, rotation partagée Groovy Crew (4 titres) sur Pulse Plaza + Steel Arena, ambiance ailleurs.
const music = createMusic({
  el: $('music'),
  kSon: $('k-son'),
  getLocation: () => game.state.location,
  getKind: () => game.location.kind,
  getMusicOption: () => (shell ? shell.options.music : 100),
  isMenuOpen: () => !!shell?.isOpen(),
  isMenuTitre: () => (shell ? shell.mode === 'title' || shell.mode === 'create' : !!window.__nmlMenu), // OST du menu : écran titre et création, pas la pause
});
game.on(ev => { if (ev.type === 'transition') music.syncZone(); });
const view = createView(document.getElementById('view'), game, sprites, bman, document.getElementById('labels'), music.ostCentre, { pret: lieuPret, demande: id => { if (imagesAutorisees) chargeur.lieu(id); } });
let msgTimer;
const say = t => { $('msg').textContent = t; clearTimeout(msgTimer); msgTimer = setTimeout(() => $('msg').textContent = '', 3500); };
game.on(ev => { if (ev.text) say(ev.text); });

const ZOOM_KEY = 'nml_zoom', ZOOM_STEP = 0.1;
function syncZoomUi() {
  const z = view.zoom(), [zMin, zMax] = view.zoomBounds(), zi = $('zoom-in'), zo = $('zoom-out'), zb = $('zoom');
  if (zi) zi.disabled = z >= zMax - 1e-4;
  if (zo) zo.disabled = z <= zMin + 1e-4;
  if (zb) zb.title = `Zoom ×${z.toFixed(2).replace(/\.?0+$/, '').replace('.', ',')}`;
}
function applyZoom(z, user = true) {
  const v = view.setZoom(z, { user });
  try { localStorage.setItem(ZOOM_KEY, String(v)); } catch {}
  syncZoomUi();
  return v;
}
{ const savedZ = parseFloat(localStorage.getItem(ZOOM_KEY)); if (Number.isFinite(savedZ)) view.setZoom(savedZ, { user: false }); syncZoomUi(); }
$('zoom-in')?.addEventListener('click', () => applyZoom(Math.round((view.zoom() + ZOOM_STEP) * 100) / 100));
$('zoom-out')?.addEventListener('click', () => applyZoom(Math.round((view.zoom() - ZOOM_STEP) * 100) / 100));
$('zoom')?.addEventListener('wheel', e => {
  if (shell?.isOpen() || nml.open || panelOpen || trajetEnCours) return;
  e.preventDefault();
  const raw = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * 300 : e.deltaY;
  const dy = Math.max(-240, Math.min(240, raw));
  if (dy) applyZoom(view.zoom() - dy * 0.001);
}, { passive: false });

bindPointer($('view'), (x, y) => {
  if (game.state.dialogue || shell?.isOpen() || nml.open || panelOpen) return;
  if (game.state.combat) { // combat C1 : premier tap = aperçu du chemin et de son coût, second tap sur la même case = confirmer
    const foe = enemyAt(x, y), pv0 = game.state.combat.preview; // C2 : tap sur un ennemi = aperçu de l'attaque (chance, PA), second tap = attaquer
    if (foe) { const me = game.combat.player(); if (pv0?.confirme && pv0.mode===game.state.combat.mode && pv0.type === 'attaque' && pv0.cible === foe.id && pv0.ok && pv0.i === foe.i && pv0.j === foe.j && pv0.de[0] === me.i && pv0.de[1] === me.j) // aperçu périmé (cible ou tireur déplacé) : on refait l'aperçu
      game.combat.attack(foe.id); else { const a = game.combat.previewAttack(foe.id); if (a) a.confirme=true; if (a && !a.ok) say(RAISONS[a.raison] || 'Impossible.'); } return; }
    const p = view.pick(x, y, true); if (!p || p.x === undefined) return; const pv = pv0 && pv0.type !== 'attaque' ? pv0 : null, [i, j] = [Math.floor(p.x), Math.floor(p.z)];
    if (pv?.confirme && pv.i === i && pv.j === j && pv.ok) { const r = game.combat.moveTo(p.x, p.z); if (!r.ok && r.reason === 'pa_insuffisants') say(`Pas assez de PA (${r.cout} pour ${r.pa}).`); }
    else { const a=game.combat.previewTo(p.x, p.z); if(a) a.confirme=true; }
    return; }
  const editorHit=world.editorProject&&view.editorPick(x,y,['prop','building']);if(editorHit?.id&&editorStory.interact(editorHit.id))return;
  const p = view.pick(x, y); if (!p) return;
  if (p.kind === 'spot') { game.useSpot(p.id); return; }
  if (p.x !== undefined || p.kind === 'ground') { // v15 : ferraille / sacs du poste près du point visé
    const sp = (world.SPOTS || []).find(q => q.location === game.state.location && (!q.prop || q.if(game.state)) && Math.hypot(q.x - p.x, q.z - p.z) < (q.r || 1.4)); if (sp) { game.useSpot(sp.id); return; } }
  if (p.kind === 'npc') game.talkTo(p.npcId);
  else if (p.kind === 'door') game.useDoor(p.doorId);
  else if (p.kind === 'building') { const d = game.doorOfBuilding(p.buildingId); if (d) game.useDoor(d.id); }
  else if (p.kind === 'closed' && p.buildingId === 's_lab' && game.state.flags.q_start) { // v9 : la porte d'acier
    const f = game.state.flags;
    if (f.q_fin || (f.q_cric && f.q_signal)) game.startScene('porte',world.editorScenePoints?.porte||{ x: 28, z: 5.8 });
    else say(!f.q_cric && !f.q_signal ? 'Pas à mains nues, et pas sans savoir où sont les camions.' : !f.q_cric ? 'Pas à mains nues. Le cric d\u2019Anselme.' : 'Pas sans savoir où sont les camions. Teo, au guet.'); }
  else if (p.kind === 'closed') { const t = world.CLOSED_TEXT[p.buildingId]; say((typeof t === 'function' ? t(game.state) : t) || (p.label?.trim() ? `${p.label} : fermé.` : 'Rien à faire ici.')); } // sans libellé (décor, étal anonyme) : jamais « : fermé. » coupé
  else if (p.kind === 'ground') { // v7 : un tap au bout d'une rue vise la jonction (on marche jusqu'au seuil)
    const j = world.DOORS.find(d => (d.junction || d.edge) && d.location === game.state.location && Math.hypot(d.threshold.x - p.x, d.threshold.z - p.z) < 1.6);
    if (j) game.useDoor(j.id); else game.moveTo(p.x, p.z); }
}, { get: () => view.zoom(), set: z => applyZoom(z), canZoom: () => !shell?.isOpen() && !nml.open && !panelOpen && !trajetEnCours });

let nearDoor = null, nearSpot = null;
// ---------- Combat C1 : autosave juste avant, interface de combat ----------
game.on(ev => { if (ev.type === 'combat_autosave' && shell) shell.autosave(); });
// C2 : ennemi sous le pointeur (rectangle écran du sprite, des pieds à la tête)
function enemyAt(x, y) { const c = game.state.combat; if (!c) return null;
  for (const u of c.units) { if (u.joueur || !u.actif) continue; const f = view.project(u.x, 0, u.z), h = view.project(u.x, 1.75, u.z), H = f.y - h.y, w = Math.max(18, H * 0.42);
    if (x > f.x - w / 2 && x < f.x + w / 2 && y > h.y && y < f.y + 6) return u; }
  return null; }
const RAISONS = { animal:'La bête ne comprend pas ta menace.', deja_menace:'Tu as déjà tenté ta chance.', impassible:'Il ne cédera pas.', trop_loin:'Rapproche-toi à six mètres.', deja_blesse:'Zone déjà blessée.', hors_portee: 'Hors de portée : il faut être au contact.', pas_de_ligne_de_vue: 'Pas de ligne de vue.', chargeur_vide: 'Chargeur vide : recharge.', pa_insuffisants: 'Pas assez de PA.', cible_hors_combat: 'Hors de combat.' };
$('view').addEventListener('pointermove', e => { const c = game.state.combat; if (!c || c.preview?.confirme || e.pointerType !== 'mouse') return; const foe = enemyAt(e.clientX, e.clientY); if (foe) { game.combat.previewAttack(foe.id); return; }
  const p = view.pick(e.clientX, e.clientY, true); if (p && p.x !== undefined) game.combat.previewTo(p.x, p.z); });
$('cbt-recharger').addEventListener('click', () => { const r = game.combat.reload(); if (!r.ok) say({ pas_de_chargeur: 'Rien à recharger.', chargeur_plein: 'Chargeur plein.', pa_insuffisants: 'Pas assez de PA.' }[r.reason] || ''); });
function ouvrirTactiques(open) {
  $('cbt-choix').hidden=!open;
  $('cbt-mode').setAttribute('aria-expanded',String(open));
}
for (const mode of Object.keys(TACTIQUES)) {
  const b=document.createElement('button');
  b.dataset.mode=mode;
  b.addEventListener('click',()=>{
    const pv=game.state.combat?.preview;
    if (!game.combat.setMode(mode)) return;
    if (pv?.type==='attaque' && pv.confirme) {
      const q=game.combat.previewAttack(pv.cible);
      if(q) q.confirme=true;
    }
    ouvrirTactiques(false);
  });
  $('cbt-choix').append(b);
}
$('cbt-mode').onclick=()=>ouvrirTactiques($('cbt-choix').hidden);
game.on(e=>{ if(['combat_tour','combat_fin','combat_start'].includes(e.type)) ouvrirTactiques(false); });
$('cbt-end').addEventListener('click', () => game.combat.endTurn());
$('cbt-rendre').addEventListener('click', () => game.combat.surrender());
let cbtKey = '';
function renderCombat() {
  const c = game.state.combat; document.body.classList.toggle('combat', !!c); $('cbt').hidden = !c; if (!c) { cbtKey = ''; return; }
  const u = c.units[c.actif], pl = c.units.find(q => q.joueur), pv = c.preview;
  const key = JSON.stringify([c.tour, c.actif, c.phase, c.mode, pl.path.length>0, pl.pa, pl.charge, pv && [pv.type,pv.confirme,pv.raison, pv.i, pv.j, pv.pa, pv.chance, pv.ok], c.units.map(q => [q.actif, q.pv]), game.state.player.hp]); if (key === cbtKey) return; cbtKey = key;
  $('cbt-file').innerHTML = `<b class="t">COMBAT · TOUR ${c.tour}</b>` + c.units.filter(q => q.actif).filter((q, k, A) => !q.groupe || A.findIndex(r => r.groupe === q.groupe) === k) // q.groupe : un seul libellé pour le groupe (ARCHI)
    .map(q => `<span class="${q === u || (q.groupe && u.groupe === q.groupe) ? 'cur' : ''}"${q.groupe ? ` data-groupe="${q.groupe}"` : ''}>${q.joueur ? 'Toi' : q.groupe || q.nom}</span>`).join('');
  const cost = pv && pv.ok ? pv.pa : 0;
  $('cbt-pa').innerHTML = Array.from({ length: pl.paMax }, (_, k) => `<i class="${k < pl.pa - cost ? 'on' : k < pl.pa ? 'cost' : ''}"></i>`).join('');
  const A = game.combat.armeDe(pl), arme = A.nom + (A.chargeur ? ` ${pl.charge}/${A.chargeur}` : '');
  const att = pv && pv.type === 'attaque', foe = att && c.units.find(q => q.id === pv.cible);
  const busy=!u.joueur || !!pl.path.length;
  const mode=TACTIQUES[c.mode];
  const info=[pl.pa+'/'+pl.paMax+' PA',game.state.player.hp+'/'+game.state.player.maxHp+' PV',arme];
  if (c.phares) info.push('Les phares tournent. Il va fuir.');
  else if (c.prise) info.push(c.prise.consigne);
  else if (c.id==='sol_moteur') info.push('Le moteur approche. Un tir attirera le camion.');
  if (ENCOUNTERS[c.id]?.positions && !att && !busy) {
    const tireur=game.combat.unit('tireur'), guetteur=game.combat.unit('guetteur');
    if(tireur?.actif && guetteur?.actif)
      info.push(tireur.protege && game.combat.evaluerDe(tireur.id,pl.id).raison==='allie_sur_axe'
        ? 'Le guetteur gêne le tir. La tireuse va chercher un angle.'
        : 'Orange · guetteur. Rouge · tireuse.');
  }
  if (pl.ebranle) info.push('Panique −'+pl.ebranle+' PA');
  if (att) {
    info.push(foe.nom+' '+foe.pv+'/'+foe.pvMax+' PV');
    if(foe.bras) info.push('Bras blessé');
    if(foe.jambes) info.push('Boite');
    if(foe.panique) info.push('Panique');
    info.push(pv.ok ? mode.nom+' '+pv.chance+' % · '+pv.pa+' PA' : RAISONS[pv.raison]);
    if(pv.couverture) info.push('Couvert '+pv.couverture);
    if(pv.ok) info.push(pv.effet);
    if(pv.ok && pv.confirme) info.push('Confirmer sur la cible');
  } else if (pv) info.push(pv.ok ? (game.combat.isExit(pv.i,pv.j)?'Fuir':'Aller')+' · '+pv.pa+' PA' : pv.pa ? 'Trop loin · '+pv.pa+' PA' : 'Case fermée');
  else if (!c.prise) info.push(c.mode==='direct' ? 'Finir le tour réduit la précision adverse de '+garde(pl.pa)+' pts' : mode.effet);
  $('cbt-info').textContent = u.joueur ? info.join(' · ') : 'Tour de '+u.nom+(pl.garde?' · Garde −'+pl.garde+' pts':'')+(u.ebranle?' · Panique −'+u.ebranle+' PA':'');
  $('cbt-mode').textContent = c.mode==='direct'?'Tactique ▴':mode.nom+' ▴';
  for(const b of $('cbt-choix').children) {
    const m=b.dataset.mode, t=TACTIQUES[m], prix=m==='intimider'?t.cout:A.pa+t.cout;
    b.textContent=t.nom+' · '+prix+' PA'+(t.malus?'  −'+t.malus+' pts':'')+' — '+t.effet;
    b.setAttribute('aria-pressed',String(m===c.mode));
    b.disabled=busy || (m!=='direct' && prix>pl.pa);
  }
  $('cbt-end').textContent='Fin du tour';
  if (busy) ouvrirTactiques(false);
  $('cbt-mode').disabled=$('cbt-end').disabled=$('cbt-rendre').disabled=busy;
  $('cbt-recharger').disabled = busy || !A.chargeur || pl.charge>=A.chargeur || pl.pa<COMBAT.coutRecharger;
}
$('act').addEventListener('click', () => nearSpot ? game.useSpot(nearSpot.id) : nearDoor && game.useDoor(nearDoor.id));
bindDetoursAudio(game, $('music'), () => shell?.options.sfx);
bindPumpAudio(game, $('music'), () => shell?.options.sfx);
const dialogue = dialogueUI({ $, game, sprites, options: () => shell?.options });
let last = performance.now(), lastRegion;
const nml = createCarteNml({ $, voyage, manifest: mapsMan, say, onEvenement: e => rencontres.entrer(e.rencontre) });
voyage.on(ev => { if ((ev.type === 'case' || ev.type === 'halte' || ev.type === 'arret') && shell && !shell.isOpen()) shell.autosave(); }); // reprise après rechargement : sur la dernière case
// Ligne de chargement en jeu (même phosphore ambre que le Terminal) : visible tant que le lieu courant n'a pas ses images
const chargementEl = document.createElement('div'); chargementEl.id = 'chargement'; chargementEl.setAttribute('role', 'status'); chargementEl.hidden = true; document.body.appendChild(chargementEl);
let chargementLieu = null;
const nomSecteur = id => (world.LOCATIONS[id]?.name || '').split('· ').pop().toUpperCase();
// Monogramme NML (12/11, choix de Valentin, proposition B d'Ocre) : un sceau canvas à la place de la ligne de texte, dans le Terminal
// (#menu-note, sous les choix gelés) et sur l'overlay en jeu (#chargement, badge en bas). L'anneau suit le vrai progrès du lieu (fait / total).
function ligneChargement(id, fait, total, el = null) {
  const p = total ? Math.min(1, fait / total) : 0, nom = nomSecteur(id);
  if (!el) return `${nom} ${Math.round(100 * p)} %`;
  const M = el.closest('#menu');
  const s = sceau(el, { id, nom, p, echelle: M ? echelleTerminal(M) : echelleJeu() });
  if (M) placeTerminal(el, s);
  return s.lu.textContent;
}
// rotation, fold qui se plie / se déplie : le sceau reprend son échelle et sa place
addEventListener('resize', () => requestAnimationFrame(() => {
  if (!chargementEl.hidden && chargementEl._sceau) sceau(chargementEl, { id: chargementEl._sceau.id, nom: chargementEl._sceau.nom, p: chargementEl._sceau.cible, echelle: echelleJeu() });
  const n = document.getElementById('menu-note'), M = document.getElementById('menu');
  if (n && n._sceau && n._sceau.racine.isConnected && M.classList.contains('t-charge')) { sceau(n, { id: n._sceau.id, nom: n._sceau.nom, p: n._sceau.cible, echelle: echelleTerminal(M) }); placeTerminal(n, n._sceau); }
}));
function afficheChargement(on) {
  if (!on) { if (!chargementEl.hidden) { chargementEl.hidden = true; document.body.classList.remove('chargement-lieu'); retireSceau(chargementEl); } chargementLieu = null; return; }
  const id = game.state.location;
  if (chargementEl.hidden) { chargementEl.hidden = false; document.body.classList.add('chargement-lieu'); } // visible avant la mesure de la légende du sceau
  if (chargementLieu !== id) { chargementLieu = id; ligneChargement(id, 0, 1, chargementEl);
    chargeur.lieu(id, e => { if (chargementLieu === e.lieu) ligneChargement(e.lieu, e.fait, e.total, chargementEl); }); }
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  // lieu pas encore chargé (passage de porte, voyage, partie chargée) : ligne de chargement, le monde ne bouge pas
  const enAttente = !lieuPret(game.state.location); afficheChargement(enAttente && !!shell && !shell.isOpen());
  if (!enAttente && shell && !shell.isOpen()) chargeur.arrierePlan(game.state.location); // uniquement les destinations voisines
  if (!enAttente && !shell?.isOpen()) { if (game.state.region !== lastRegion) { voyage.restaure(); lastRegion = game.state.region; } // partie chargée en marche : halte
    const st = voyage.region().statut; if (st === 'lieu' || st === 'rencontre') { game.step(dt); rencontres.tick(); } else { rencontres.tick(); voyage.tick(dt * 1000 * (shell?.options.reduceMotion ? 0.5 : 1)); if (!nml.open && !['lieu', 'rencontre'].includes(voyage.region().statut)) nml.show(true); } }
  nml.frame();
  const s = game.state, D = world.DOORS;
  nearDoor = s.dialogue ? null : D.find(d => d.location === s.location && Math.hypot(d.threshold.x - s.player.x, d.threshold.z - s.player.z) < 2.5) || null;
  nearSpot = !s.dialogue && !s.combat && world.SPOTS.find(q => q.prop && q.location === s.location && q.if(s) &&
    Math.hypot(q.x - s.player.x, q.z - s.player.z) <= 2.2 &&
    (!nearDoor || Math.hypot(q.x - s.player.x, q.z - s.player.z) < Math.hypot(nearDoor.threshold.x - s.player.x, nearDoor.threshold.z - s.player.z)));
  $('act').hidden = !nearDoor && !nearSpot;
  if (nearSpot) $('act-text').textContent = nearSpot.label;
  else if (nearDoor) $('act-text').textContent = game.location.kind === 'interior' ? 'Sortir' : nearDoor.junction ? nearDoor.label : nearDoor.edge ? nearDoor.label : 'Entrer : ' + game.location.buildings.find(b => b.id === nearDoor.buildingId).label;
  placeAct();
  if ($('loc').textContent !== game.location.name) $('loc').textContent = game.location.name;
  $('hp').textContent = `${s.player.hp}/${s.player.maxHp}`; $('hpbar').style.width = (100 * s.player.hp / s.player.maxHp) + '%'; const inSteel = game.location.city === 'steel'; // v12 : crédit dans Steel, dollar ailleurs
  $('money').textContent = inSteel ? `${s.player.credits || 0} cr` : `${s.player.money} $`; $('money-lbl').textContent = inSteel ? 'Crédits' : 'Dollars';
  $('inv').textContent = Object.entries(s.player.inv).map(([k, v]) => `${ITEMS[k].name} ×${v}`).join(' · ');
  const c = s.companion; $('nilo').closest('.cell').hidden = c.mode === 'absent'; if (c.mode !== 'absent') $('nilo').textContent = c.mode === 'follow' && c.location === s.location ? 'NILO · suit' : 'NILO · resté en arrière';
  $('mini').textContent = `PV ${s.player.hp}/${s.player.maxHp} · ` + (inSteel ? `${s.player.credits || 0} cr` : `${s.player.money} $`);
  const q = currentObjective(); $('obj').hidden = !q; if (q) $('obj-text').textContent = q;
  music.update();
  s.seen[s.location] = true; if (panelOpen) renderPanel();
  dialogue.render(); renderCombat();
  view.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Dôme Fréquence : accès de debug (?dome=1 ou window.__nml.ouvrirDome()) ; en jeu, le drapeau dome_ouvert ouvrira la porte plus tard
const ouvrirDome = () => { game.state.flags.dome_ouvert = true; return true; };
if (new URLSearchParams(location.search).get('dome') === '1') game.on(() => { game.state.flags.dome_ouvert = true; });
// Mega-Line : accès de debug, window.__nml.debugMega({ race: 'humain'|'mutant'|'augmente'|'cyborg', passe: true|false }) ou ?race=cyborg&passe=1
// Réutilise le système d'espèce : state.character.race + drapeaux race_* (raceFlags) ; implant pour augmenté et cyborg.
const RACES4 = ['humain', 'mutant', 'augmente', 'cyborg'];
function debugMega({ race, passe, cr } = {}) { const s = game.state;
  if (race) { if (!RACES4.includes(race)) return false; RACES4.forEach(r => delete s.flags['race_' + r]); s.flags['race_' + race] = true;
    const imp = race === 'augmente' || race === 'cyborg'; if (imp) s.flags.implant = true; else delete s.flags.implant;
    if (s.character) Object.assign(s.character, { race, implant: imp }); }
  if (cr !== undefined) s.player.credits = cr;
  if (passe !== undefined) { if (passe) s.player.inv.pirate_implant = 1; else delete s.player.inv.pirate_implant; }
  return true; }
{ const q = new URLSearchParams(location.search); if (q.get('race') || q.get('passe')) { let fait = false; game.on(ev => { if (!fait && ev.type === 'transition') { fait = true; debugMega({ race: q.get('race') || undefined, passe: q.get('passe') ? q.get('passe') === '1' : undefined }); } }); } }
// Mode DEV (?dev=1) : panneau chargé à la demande (ui/dev.js), invisible et inactif sinon ; sauvegardes DEV séparées (shell.js, nml_dev_save_*)
if (new URLSearchParams(location.search).get('dev') === '1') { localStorage.setItem('nml_dev_unlocked', '1'); } // débloque le bouton « Mode DEV » d'Options
if (new URLSearchParams(location.search).get('dev') === '1') import('./ui/dev.js').then(m => { window.__nml.dev = m.createDev({ game, world, say, rencontres }); });
// Trajet de la rame (décision Valentin) : fondu, rame qui défile, quelques secondes ; le passage a déjà eu lieu, l'écran le couvre.
const trajet = document.createElement('div'); trajet.id = 'trajet';
trajet.innerHTML = `<div class="tj-rame" style="background-image:url('./assets/${bman.ml_rame?.file || ''}')"></div><div class="tj-txt mono"></div>`; document.body.appendChild(trajet);
let trajetEnCours = false;
// Portique à implant (fiche d'Ocre) : la porte de la rame ne s'ouvre qu'après validation ; planche « accepté » ou « refusé » jouée une fois
const tirer = l => l[Math.floor(Math.random() * l.length)]; let insiste = 0;
const portique = { kessler: false, dernier: null };
game.on(ev => { if (ev.type !== 'refus' || ev.reason !== 'billet') return; const s = game.state;
  const refuser = ligne => { view.joue('ml_portique_implant', 'ml_ens_portique_refuse'); insiste++; portique.dernier = 'refuse';
    if (insiste >= 3) { portique.kessler = true; const k = world.NPCS.find(n => n.id === 'ml_vigile'); // Kessler se retourne vers le joueur
      if (k && s.npcs.ml_vigile) s.npcs.ml_vigile.heading = Math.atan2(s.player.x - k.x, s.player.z - k.z);
      setTimeout(() => say(tirer(REFUS.insiste) + ' Kessler, le vigile, se retourne vers toi.'), 60); }
    else setTimeout(() => say(ligne + ' ' + CONSEIL), 60); };
  if (!aBillet(s)) return refuser(tirer([...REFUS.commun, ...(REFUS[s.flags.race_mutant ? 'mutant' : 'humain'])]));
  const pique = !aImplant(s);
  if (pique && Math.random() < PIQUE_PUCE_P_GRILLE) { delete s.player.inv.pirate_implant; return refuser('Le Pique-Puce claque, une odeur de plastique brûlé. Il est grillé.'); }
  const repere = pique && Math.random() < PIQUE_PUCE_P_REPERE; if (repere) { s.flags.ml_repere = (s.flags.ml_repere || 0) + 1; view.joue('ml_portique_implant', 'ml_ens_portique_refuse'); }
  insiste = 0; setTimeout(() => { view.joue('ml_portique_implant', 'ml_ens_portique_accepte'); portique.dernier = 'accepte'; s.flags.ml_valide = true; }, repere ? 400 : 0);
  setTimeout(() => { const r = game.useDoor('ml_rame_quai'); if (!r?.ok) delete s.flags.ml_valide; }, (repere ? 400 : 0) + 650); });
function trajetRame(versTerminus) { trajetEnCours = true; trajet.querySelector('.tj-txt').textContent = versTerminus ? 'Mega-Line · vers le terminus de fret' : 'Mega-Line · vers la station';
  trajet.className = 'on'; setTimeout(() => { trajet.className = 'on roule'; }, 600);
  setTimeout(() => { trajet.className = 'on'; }, 3400); setTimeout(() => { trajet.className = ''; trajetEnCours = false; say(VALIDATION(game.state)); }, 4000); }
game.on(ev => { if (ev.type === 'transition') delete game.state.flags.ml_valide; if (ev.type === 'transition' && (ev.door === 'ml_rame_quai' || ev.door === 'tm_rame_quai')) trajetRame(ev.door === 'ml_rame_quai'); });
window.__nml = { rencontres, chargeur, lieuPret, bman, music: music.el, demarrerMusique: music.demarrer, musique: music, ostCentre: music.ostCentre, portique, debugMega, trajetActif: () => trajetEnCours, ouvrirDome, mapsMan, voyage, carteNml: nml, game, state: game.state, project: view.project, pick: view.pick, opacityOf: view.opacityOf, liseres: view.liseres, flaquesNuit: view.flaquesNuit, reflets: view.reflets, ombres: view.ombres, houppiers: view.houppiers, setCamera: view.setCamera, zoom: view.zoom, setZoom: applyZoom, view, doors: world.DOORS, npcs: world.NPCS, world };

// ---------- Sac, journal, carte ----------
let panelOpen = null, panelKey = '', steelCouche = null; // lot 2 : couche affichée de la carte de Steel (null = celle du joueur)
const QUARTERS = [['dusk_q3', 1, 0], ['dusk_q1', 1, 1], ['dusk_q2', 2, 1], ['dusk_q4', 1, 2]];
let selectedItem, selectedQuest;
const short = id => world.LOCATIONS[id].name.split('· ')[1] || world.LOCATIONS[id].name;
const allBuildings = () => Object.values(world.LOCATIONS).flatMap(l => (l.buildings || []).map(b => ({ ...b, loc: l.id })));
const FLAGS = { teo_secret: 'Teo : la nuit où il dormait. Promis de me taire.', ezequiel_toit: 'Ezequiel : la jambe, le toit du blockhaus. Je n\u2019en dirai rien.', sol_vue: 'Sol : le foulard. Je n\u2019en dirai rien.' };
function renderPanel() {
  const s = game.state, n = game.currentNode();
  const key = panelOpen + steelCouche + JSON.stringify([selectedItem, selectedQuest, s.player.hp, s.dialogue?.npc, s.dialogue?.node, s.flags, s.player.inv, s.player.money, s.player.credits, s.discovered, s.trackedQuest, s.player.preferredWeapon, !!(s.combat || s.combatPending), s.location, dialogue.reading(), n && n.options.map(o => [o.index, o.label]), Object.keys(s.seen)]);
  if (key === panelKey) return; panelKey = key; const B = $('panel-body');
  // Préserver le défilement des listes lorsque le joueur inspecte un élément.
  const listScroll = B.querySelector('.contenu,.dossiers')?.scrollTop || 0;
  if (panelOpen === 'sac') {
    const statsOpen=!!B.querySelector('.survivant details[open]');
    const offers = n && !dialogue.reading() ? n.options.filter(o => o.action?.startsWith('buy:')) : [];
    B.innerHTML = inventory(s, ITEMS, selectedItem, offers, n?.npc.name);
    B.querySelector('.contenu').scrollTop = listScroll;
    const stats=B.querySelector('.survivant details');
    if(stats) stats.open=statsOpen;
    B.querySelectorAll('[data-item]').forEach(b => b.onclick = () => {
      selectedItem=b.dataset.item;
      renderPanel();
      B.querySelector('[data-item][aria-pressed=true]')?.focus({preventScroll:true});
    });
    B.querySelectorAll('[data-equip]').forEach(b => b.onclick = () => {
      if (game.combat.equip(b.dataset.equip)) {
        selectedItem=b.dataset.equip;
        panelKey=''; renderPanel();
      }
    });
    B.querySelectorAll('[data-use]').forEach(b => b.onclick = () => {
      game.useItem(b.dataset.use); panelKey=''; renderPanel();
    });
    B.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
      const o=offers.find(x=>x.index===+b.dataset.buy);
      if (!o || !b.isConnected || s.dialogue?.node!==nodeAtRender) return;
      dialogue.reveal();
      if(dialogue.answer(o)) openPanel('sac');
    });
    const nodeAtRender=s.dialogue?.node;
  } else if (panelOpen === 'journal') {
    const places=allBuildings().filter(b=>s.discovered[b.id]);
    const notes=Object.entries({...FLAGS,...QUEST_NOTES}).filter(([f])=>s.flags[f]);
    const extra = editorStory.journalHtml()
      + (notes.length?'<details><summary>Notes · '+notes.length+'</summary><ul>'+notes.map(([,v])=>'<li>'+safe(v)+'</li>').join('')+'</ul></details>':'')
      + (places.length?'<details><summary>Lieux repérés · '+places.length+'</summary><ul>'+places.map(b=>'<li>'+safe(b.label)+' · '+safe(short(b.loc))+'</li>').join('')+'</ul></details>':'');
    B.innerHTML=journalQuests(s,selectedQuest,extra);
    const list=B.querySelector('.dossiers');
    if(list) list.scrollTop=listScroll;
    B.querySelectorAll('[data-quest]').forEach(b => b.onclick=()=>{
      selectedQuest=b.dataset.quest;renderPanel();
      B.querySelector('[data-quest][aria-pressed=true]')?.focus({preventScroll:true});
    });
    B.querySelectorAll('[data-track]').forEach(b => b.onclick=()=>{
      s.trackedQuest=b.dataset.track;renderPanel();
    });
    B.querySelectorAll('[data-editor-start]').forEach(b=>b.onclick=()=>{editorStory.start(b.dataset.editorStart);panelKey='';renderPanel();});
  } else if (panelOpen === 'carte' && isSteel(world, s.location)) { // lot 2 : carte de Steel par couches
    const n = steelCouche || coucheOf(world, s.location); B.innerHTML = steelMapHtml({ world, state: s, manifest: mapsMan, couche: n }); drawSteelFog(B.querySelector('.smap-plan .fog'), mapsMan); placeLabels(B.querySelector('.smap-plan'), '.mk');
    const go = c => { steelCouche = Math.max(1, Math.min(4, c)); panelKey = ''; renderPanel(); };
    B.querySelectorAll('[data-couche]').forEach(b => b.addEventListener('click', () => go(+b.dataset.couche)));
    B.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('click', () => go(n + +b.dataset.dir)));
    B.querySelectorAll('.mk[data-vers]').forEach(b => b.addEventListener('click', () => go(+b.dataset.vers)));
    B.querySelectorAll('.mk.verrou').forEach(b => b.addEventListener('click', () => say('Upper-Town : accès refusé.')));
    B.querySelectorAll('.mk[data-region]').forEach(b => b.addEventListener('click', () => { openPanel(panelOpen); nml.show(true); })); // la douane : carte des No Man's Land
    let wt = 0; B.querySelector('.smap-plan').addEventListener('wheel', e => { e.preventDefault(); const t = performance.now(); if (t - wt < 250 || !e.deltaY) return; wt = t; go(n + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });
  } else if (panelOpen === 'carte') {
    const cells = Array(9).fill('<div></div>');
    const exit = world.LOCATIONS[s.location].kind === 'interior' && world.DOORS.find(d => d.location === s.location && d.target?.doorId);
    const quarter = exit ? game.doorById(exit.target.doorId)?.location : s.location;
    for (const [id, c, r] of QUARTERS) { const here = quarter === id, known = here || s.seen[id];
      const pl = allBuildings().filter(b => b.loc === id && s.discovered[b.id]).map(b => b.label);
      cells[r * 3 + c] = `<div class="q ${here ? 'here' : ''} ${known ? '' : 'unk'}"><b>${known ? short(id) : '?'}</b>${here ? '// Ici<br>' : ''}${pl.map(safe).join('<br>')}</div>`; }
    B.innerHTML = `<h3>CARTE · DUSK-TOWN</h3><div class="map">${cells.join('')}</div><div class="desc muted">Nord en haut. Les quartiers se rejoignent par les bouts de rue. Au sud des Sables : les terres dévastées.</div><button class="btn-nml" id="p-nml">Carte des No Man’s Land</button>`;
    $('p-nml').addEventListener('click', () => { openPanel(panelOpen); nml.show(true); });
  }
}
function openPanel(name) {
  panelOpen = panelOpen === name ? null : name; panelKey = '';
  selectedItem=selectedQuest=null;
  $('panel').dataset.section=panelOpen||'';
  $('panel-body').replaceChildren();
  $('panel-body').scrollTop=0;
  document.querySelectorAll('#sections [data-section]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.section===panelOpen)));
  steelCouche = null; $('panel').hidden = !panelOpen; $('panel').classList.toggle('wide', panelOpen === 'carte' && isSteel(world, game.state.location)); document.body.classList.toggle('panel-open', !!panelOpen); document.querySelectorAll('#keys [data-panel]').forEach(b => b.classList.toggle('on', b.dataset.panel === panelOpen));
  if (panelOpen) renderPanel();
}
$('dlg-sac').onclick=()=>openPanel('sac');
document.querySelectorAll('#sections [data-section]').forEach(b=>b.onclick=()=>{
  if (b.dataset.section!==panelOpen) openPanel(b.dataset.section);
});
function toggleMini() { document.body.classList.toggle('mini'); const on = document.body.classList.contains('mini'); $('mini').hidden = !on; $('k-mini').classList.toggle('on', on); $('k-mini').setAttribute('aria-pressed', on); $('k-mini').querySelector('.ic').dataset.ic = on ? 'discret_on' : 'discret_off'; if (on && panelOpen) openPanel(panelOpen); }
document.querySelectorAll('#keys [data-panel]').forEach(b => b.addEventListener('click', () => openPanel(b.dataset.panel)));
$('k-mini').addEventListener('click', toggleMini); $('panel-close').addEventListener('click', () => openPanel(panelOpen));
// lot 1 interface : barre repliable (Tab ou bouton), état mémorisé ; objectif dépliable au toucher (mobile)
const FOLD_KEY = 'nml_barre_repliee';
function foldKeys(force) { const f = force ?? !$('keys').classList.contains('folded'); $('keys').classList.toggle('folded', f); localStorage.setItem(FOLD_KEY, f ? '1' : '0');
  $('k-fold').setAttribute('aria-expanded', !f); $('k-fold').setAttribute('aria-label', f ? 'Déplier la barre' : 'Replier la barre'); $('k-fold').querySelector('.ic').dataset.ic = f ? 'deplier' : 'replier'; }
foldKeys(localStorage.getItem(FOLD_KEY) === '1'); $('k-fold').addEventListener('click', () => foldKeys());
$('obj').addEventListener('click', () => $('obj').classList.toggle('open'));
// bouton contextuel (entrer, sortir) : sa propre place, jamais sur la barre ; s'il la toucherait (écran étroit), il monte au-dessus
function placeAct() { const a = $('actions'); a.style.bottom = ''; if ($('act').hidden) return; const r = $('act').getBoundingClientRect(), k = [...$('keys').children].filter(b => b.getClientRects().length).map(b => b.getBoundingClientRect());
  const top = Math.min(...k.map(q => q.top)); if (k.some(q => r.left < q.right + 6 && r.right > q.left - 6 && r.top < q.bottom + 6 && r.bottom > q.top - 6)) a.style.bottom = (innerHeight - top + 8) + 'px'; }
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (shell?.isOpen()) return;
  if (game.state.dialogue && !panelOpen && !nml.open && !dialogue.reading() && ['arrowdown','arrowup'].includes(k)
      && !e.defaultPrevented && !e.target?.closest?.('#dlg-options')) {
    e.preventDefault();
    $('dlg-options').querySelector(k==='arrowup'?'button:last-child':'button')?.focus(); return;
  }
  if (game.state.dialogue && !panelOpen && !nml.open && !dialogue.reading() && !e.repeat && /^[1-9]$/.test(k)) { const b = document.querySelector(`#dlg-options button[data-n="${k}"]`); if (b) b.click(); return; }
  if (nml.open) { if (k === 'escape' || k === 'm') { e.preventDefault(); if (!nml.close()) shell.pause(); } return; } // lot 3 : carte régionale au premier plan
  if(k==='escape' && game.state.combat && !panelOpen) {
    if (!$('cbt-choix').hidden) { ouvrirTactiques(false); return; }
    if(game.state.combat.preview?.confirme || game.state.combat.mode!=='direct'){game.combat.setMode('direct');return;}
  }
  if (k === 'escape') { if (panelOpen) openPanel(panelOpen); else if (game.state.dialogue) dialogue.back(); else shell.pause(); }
  if (k === 'tab' && !panelOpen && !game.state.dialogue) { e.preventDefault(); foldKeys(); return; }
  if (k === 'e' && !panelOpen && !e.repeat && !$('act').hidden) { $('act').click(); return; }
  if (panelOpen === 'carte' && isSteel(world, game.state.location) && /^(arrowup|arrowdown|pageup|pagedown)$/.test(k)) { e.preventDefault(); const c = (steelCouche || coucheOf(world, game.state.location)) + (/up$/.test(k) ? 1 : -1); steelCouche = Math.max(1, Math.min(4, c)); panelKey = ''; renderPanel(); return; }
  if (k === 'i') openPanel('sac'); if (k === 'j') openPanel('journal'); if (k === 'm') openPanel('carte'); if (k === 'h') toggleMini();
  if (!panelOpen && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName || '')) {
    if (e.key === '+' || e.key === '=') { e.preventDefault(); applyZoom(Math.round((view.zoom() + ZOOM_STEP) * 100) / 100); return; }
    if (e.key === '-') { e.preventDefault(); applyZoom(Math.round((view.zoom() - ZOOM_STEP) * 100) / 100); return; }
    if (e.key === '0' && !game.state.dialogue) { e.preventDefault(); applyZoom(1); return; }
  }
});

// ---------- v9 : objectif suivi, musique de Dusk-Town ----------
function currentObjective() {
  const s = game.state, q = tracked(s);
  const st = q && progress(q, s).current;
  if (st) return st.text;
  return editorStory.currentObjective();
}
// ---------- v10 lot 1 : menu principal, pause, sauvegardes, options ----------
const START_SNAP = game.snapshot(); // « Nouveau jeu » : état de départ (perso par défaut, Dusk-Town ; la création viendra au lot 2)
function applyOptions(o) {
  const B = document.body.classList;
  B.toggle('contrast', o.contrast); B.toggle('readable', o.readable); B.toggle('reduce-motion', o.reduceMotion);
  B.toggle('ts-115', o.textSize === 115); B.toggle('ts-130', o.textSize === 130);
}
// Le cadre du Terminal passe avant tout : aucune image du jeu n'est demandée avant qu'il soit posé. Ensuite, pendant que le joueur lit le menu,
// on charge le lieu le plus probable : celui de la dernière sauvegarde (Continuer), sinon le départ d'une nouvelle partie.
if (window.__nmlMenu && window.__nmlMenu.cadrePret) await window.__nmlMenu.cadrePret;
imagesAutorisees = true;
{ const d = window.__nmlMenu && window.__nmlMenu.derniere, cible = d && world.LOCATIONS[d.location] ? d.location : START_SNAP.location; chargeur.lieu(cible); }
let rencontreUrl = false;
shell = createShell({ game, world, $, applyOptions, terminal: window.__nmlMenu && window.__nmlMenu.terminal, pretLieu: lieuPret,
  prepare: (id, progres) => chargeur.lieu(id, progres), ligneChargement, departNouvelle: () => START_SNAP.location, onStart(rec, draft) {
  if (!rec) { // nouveau jeu : création -> Dusk-Town ; PV, PA et dollars dérivés du personnage
    game.restore(START_SNAP, true);
    if (draft) { const c = buildCharacter(draft), dv = derived(draft), s = game.state;
      s.character = c; Object.assign(s.player, { maxHp: dv.maxHp, hp: dv.hp, money: dv.money, inv: { [originOf(draft).item]: 1 } }); Object.assign(s.flags, raceFlags(c)); }
  }
  if (panelOpen) openPanel(panelOpen); dialogue.render();
  { const id = new URLSearchParams(location.search).get('rencontre'); if (id && !rencontreUrl) { rencontreUrl = true; setTimeout(() => { const r = rencontres.entrerMaintenant(id); if (!r.ok) say('Rencontre inconnue : ' + id); }, 400); } } // ?rencontre=<id> : scène forcée (test, DEV)
  const wantMini = shell.options.minimal; if (wantMini !== document.body.classList.contains('mini')) toggleMini();
} });
const lancement = new URLSearchParams(location.search);
if (lancement.get('dev')==='1' && lancement.has('essai')) {
  const nom=lancement.get('essai');
  import('./core/detours.js').then(({ETAPES,lancerEssai})=>{
    if (Object.hasOwn(ETAPES,nom)) shell.essai(ETAPES[nom][0],()=>lancerEssai(game,nom));
  });
}
game.on(ev => {
  if (ev.type !== 'transition') return;
  const L = world.LOCATIONS[ev.to];
  if (ev.from === 'sv_poutres' && ev.to === 'steel_lower') game.state.flags.lt_fosse_ouverte = true; // Lower-Town : la Fosse s'ouvre depuis le bas [plan]
  if (L.arrive && L.arrive.from === ev.from) setTimeout(() => say(L.arrive.text), 50);
  if (ev.to === 'steel_center' && !game.state.flags.q_steel) { game.state.flags.q_steel = true; setTimeout(() => say('Journal : quête mise à jour. Tu es dans Steel-Megalopolis.'), 3600); }
  if (!shell.isOpen()) shell.autosave();
});
// v12 : mutant à la douane de Steel. Le soldat le repère à vue et l'interpelle [décision] ; le combat n'existe pas : scène provisoire (steel.js, COMBAT_HOOKS)
function steelWatch() {
  const s = game.state; if (s.location !== 'steel_route' || !s.flags.race_mutant || s.dialogue || shell.isOpen()) return;
  const h = world.NPCS.find(n => n.id === 'halloran'), d = Math.hypot(s.player.x - h.x, s.player.z - h.z);
  if (d < 8 && !s.flags._halloran_near) { s.flags._halloran_near = true; s.player.path = []; s.player.pending = null; game.startScene('halloran', { x: s.player.x, z: s.player.z }); }
  if (d > 11) s.flags._halloran_near = false;
}
setInterval(steelWatch, 200);
$('k-menu').addEventListener('click', () => { if (game.state.dialogue) game.closeDialogue(); if (panelOpen) openPanel(panelOpen); shell.pause(); });
window.__nml.shell = shell; window.__nmlCartePrete = true;
