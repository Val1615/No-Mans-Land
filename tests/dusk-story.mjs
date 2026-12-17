// Exécution sans navigateur, dans les vrais modules du jeu. Aucun remplacement du moteur ni du pathfinding.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import assert from 'node:assert/strict';

const downloaded = new Set();
class Image {
  set src(url) { downloaded.add(url); queueMicrotask(() => this.onload()); }
}
const context = vm.createContext({console, Image, setInterval, clearInterval, performance});
const modules = new Map();
function source(file) {
  if (!modules.has(file)) modules.set(file, new vm.SourceTextModule(fs.readFileSync(file, 'utf8'), {context,identifier:file}));
  return modules.get(file);
}
async function load(file) {
  const m = source(path.resolve(file));
  if (m.status === 'unlinked') await m.link((s, ref) => source(path.resolve(path.dirname(ref.identifier),
    s === 'three' ? path.resolve('vendor/three.module.js') : s.split('?')[0])));
  if (m.status !== 'evaluated') await m.evaluate();
  return m.namespace;
}
const data = await load('src/data/dusk_town.js');
const { DIALOGUES, ITEMS } = await load('src/data/dialogues_town.js');
const { createGame } = await load('src/core/game.js');
const { chargerCatalogue } = await load('src/core/catalogue.js');
const { createChargeur } = await load('src/core/chargement.js');
const { journalQuests } = await load('src/ui/journal.js');
const { tracked, progress } = await load('src/data/quests.js');
const { CARAVANE } = await load('src/data/rencontres_caravane.js');
const { DEFAULT_DRAFT, buildCharacter, raceFlags } = await load('src/data/character.js');
const { sprites, bman, iman, sols } = await chargerCatalogue(async file => JSON.parse(fs.readFileSync(file)));
const urls = {...sols};
for (const [k,v] of Object.entries({...bman, ...iman})) urls[k] = './assets/' + v.file;
const loader = createChargeur({world:data,urls,entree:k => bman[k] || iman[k]});
await loader.lieu('dusk_q1');
const first = downloaded.size;
await loader.arrierePlan('dusk_q1');
assert(downloaded.size > first && downloaded.size < Object.keys(urls).length);
const initial = [...downloaded];
assert(initial.every(file => fs.existsSync(file)), initial.filter(f => !fs.existsSync(f)).join(', '));
console.log('La Pompe',first,'avec voisins',initial.length,'images uniques,',initial.reduce((n,f)=>n+fs.statSync(f).size,0),'octets, catalogue',new Set(Object.values(urls)).size);
await loader.arrierePlan('dusk_q1');
assert.equal(downloaded.size, initial.length);
await loader.lieu('steel_center');
assert(loader.pret('steel_center') && downloaded.size > initial.length);
const world = {...data, DIALOGUES, ITEMS};
const game = createGame(world, sprites);
const s = game.state;
s.character = buildCharacter(DEFAULT_DRAFT);
Object.assign(s.flags, raceFlags(s.character));
const start = game.snapshot();
const reset = () => { game.closeDialogue(); assert(game.restore(start)); };
function walk(r) {
  assert(r.ok, JSON.stringify(r));
  for (let i=0; i<1800 && (s.player.pending || s.player.path.length); i++) game.step(1/30);
  assert(!s.player.pending && !s.player.path.length);
}
function door(id) { walk(game.useDoor(id)); assert.equal(s.location, game.doorById(game.doorById(id).target.doorId).location); }
function talk(id) { walk(game.talkTo(id)); assert.equal(s.dialogue.npc, id); }
function spot(id) { walk(game.useSpot(id)); }
function pick(next) {
  const n = game.currentNode();
  const o = n.options.find(o => o.next === next || o.pass === next || o.action === next);
  assert(o, JSON.stringify([next,n.text,n.options.map(o=>o.label)]));
  assert(game.choose(o.index).ok);
}
function accept() {
  door('mara_house_door'); talk('mara'); pick('pompe'); pick('aide'); game.closeDialogue(); door('mara_in_door');
  assert.equal(tracked(s).id,'pompe');
  assert(!journalQuests(s).includes('Essayer la pompe'));
}
function rubber() {
  spot('joint_pneus'); assert.equal(s.player.inv.rustine,1);
  assert(!game.useSpot('joint_pneus').ok);
}
function resume() { game.closeDialogue(); const copy = game.snapshot(); reset(); assert(game.restore(copy)); }
function report() { door('mara_house_door'); talk('mara'); pick('bilan'); }
assert(!game.useSpot('joint_pneus').ok);
spot('pompe'); pick('traces'); pick('end'); assert(s.discovered.mara_house);
accept(); rubber();
s.trackedQuest = 'pompe'; s.flags.q_start = true;
resume(); assert.equal(tracked(s).id,'pompe');
assert.equal(s.trackedQuest, 'pompe');
spot('pompe'); game.setRng(()=>.99); pick('net'); assert(s.flags.pompe_nette);
resume(); assert(!s.player.inv.rustine); report(); resume(); talk('mara'); pick('bilan');
pick('give:water:2;flag:pompe_fin'); assert.equal(s.player.inv.water,2);
assert.equal(tracked(s).id,'porte');
talk('mara'); assert(!game.currentNode().options.some(o=>o.next==='bilan'));
console.log('PASS plein débit, reprise après interruption, récompense unique et relève du suivi');
reset(); accept(); rubber(); spot('pompe'); game.setRng(()=>.5); pick('net');
assert(s.flags.pompe_lente); game.closeDialogue(); report(); pick('don'); game.closeDialogue();
door('mara_in_door'); door('clinic_door'); talk('vera');
const dollars = s.player.money;
pick('apres'); assert.equal(s.player.hp,s.player.maxHp); assert.equal(s.player.money,dollars);
game.closeDialogue(); s.player.hp--; talk('vera'); assert(!game.currentNode().options.some(o=>o.next==='apres'));
console.log('PASS débit réduit, don à la clinique et gratuité non renouvelable');
reset(); accept(); rubber(); spot('pompe'); game.setRng(()=>0); const hp = s.player.hp; pick('net');
assert(s.flags.pompe_rate); assert.equal(s.player.hp,hp-2); resume();
spot('pompe'); assert(!game.currentNode().options.some(o=>o.test)); game.closeDialogue();
door('mara_house_door'); talk('mara'); pick('main'); pick('bilan'); pick('give:water;flag:pompe_fin');
assert.equal(s.player.inv.water,1); assert(!s.player.inv.rustine);
console.log('PASS échec persistant, pas de relance et recours à Mara');
reset(); accept(); door('grocery_door'); talk('anselme'); pick('manchon'); pick('accord'); game.closeDialogue();
door('grocery_in_door'); assert(!game.useSpot('joint_pneus').ok);
spot('pompe'); pick('marque'); assert(!s.player.inv.manchon); game.closeDialogue();
door('mara_house_door'); talk('mara'); pick('prix'); pick('end'); assert(s.flags.pompe_fin);
door('mara_in_door'); door('grocery_door'); s.flags.q_start=true; s.player.money=0;
talk('anselme'); pick('q_cric'); pick('pret'); assert.equal(s.player.inv.cric,1); assert(s.flags.q_cric);
game.closeDialogue(); talk('anselme'); assert(!game.currentNode().options.some(o=>o.next==='q_cric'));
console.log('PASS marché, retour et prêt unique du cric sans argent');
reset(); s.flags.pompe_aide = true; rubber(); s.flags.origine_fermiere = true; spot('pompe'); assert(game.choose(game.currentNode().options.find(o => o.next === 'net').index).ok); assert(s.flags.pompe_nette);
reset(); s.character.attrs.intelligence = 3; door('mara_house_door'); talk('mara'); pick('vide'); pick('aide');
assert.equal(s.player.inv.water,1); game.closeDialogue(); talk('mara'); assert(!game.currentNode().options.some(o=>o.next==='vide'));
console.log('PASS sauvegarde antérieure, origine de l’oasis et intelligence basse');
for (const before of [true,false]) {
  reset(); door('grocery_door'); s.player.inv.carnet_chauffeur = 1;
  if (before) { talk('anselme'); pick('carnet'); assert(!game.currentNode().options.some(o=>o.next==='benito')); pick('attente'); game.closeDialogue(); assert.equal(tracked(s).id,'benito'); }
  game.agir(CARAVANE.dialogues.rc_remedios.carnet.enter);
  resume(); talk('anselme'); if (!before) pick('carnet'); pick('benito'); resume();
  assert(s.flags.benito_prevenu && s.player.inv.carnet_chauffeur);
  assert(!tracked(s)); talk('anselme'); assert(!game.currentNode().options.some(o=>['carnet','benito'].includes(o.next)));
}
console.log('PASS carnet, preuve de Remedios et deux ordres de visite');
reset(); s.flags.q_start=true;
for (const step of ['q_cric','q_signal','q_fin','q_steel']) {
  assert.equal(progress(tracked(s),s).current.done,step);
  s.flags[step]=true;
}
assert(!tracked(s)); s.flags.a_debut=true; s.flags.b_debut=true; assert.equal(tracked(s).id,'eau');
s.flags.a_fini=true; assert.equal(tracked(s).id,'dette'); s.flags.b_fini=true; assert(!tracked(s));
console.log('PASS journal des quatre autres affaires, sans objectif fantôme');

for (const route of ['libre','bol','ration','signale']) {
  reset();
  const entry = game.doorById('pp_sud').threshold;
  assert(game.restore({...start,location:'steel_pulse',player:{...start.player,x:entry.x,z:entry.z-1}}));
  talk('pp_noor'); pick('retard'); pick('raison'); game.closeDialogue();
  assert.equal(tracked(s).id,'rappel');
  assert.match(world.CLOSED_TEXT.pp_ecran_feed(s),/rouge/);
  talk('pp_isaure'); pick('sync');
  s.character.skills.electronique=40;
  game.setRng(()=>route==='libre'?.99:0); pick('libre'); resume();
  if (route!=='libre') {
    assert(s.flags.rappel_rate && !s.flags.rappel_fin);
    assert.match(progress(tracked(s),s).current.text,/Voir Pham/);
    talk('pp_isaure'); assert(!game.currentNode().options.some(o=>o.next==='sync')); game.closeDialogue();
  }
  if (route==='bol'||route==='ration') {
    talk('pp_pham'); pick('paycr:2');
    assert.equal(s.dialogue.node,'pauvre'); assert(!s.flags.rappel_fin);
    pick('start'); s.player.inv.ration=1; s.player.credits=2;
    pick(route==='bol'?'paycr:2':'take:ration');
    assert.equal(s.player.credits,route==='bol'?0:2); assert.equal(s.player.inv.ration||0,route==='bol'?1:0);
  }
  if (route==='signale') {
    talk('pp_vasseur'); pick('formulaire'); pick('end'); assert(!s.flags.rappel_fin);
    talk('pp_vasseur'); pick('formulaire'); pick('signe'); assert.equal(s.player.credits,4);
  }
  resume();
  assert(s.flags.rappel_fin); assert(!tracked(s));
  assert.doesNotMatch(world.CLOSED_TEXT.pp_ecran_feed(s),/rouge/);
  talk('pp_vasseur'); assert(!game.currentNode().options.some(o=>o.next==='formulaire')); game.closeDialogue();
  talk('pp_isaure'); assert.doesNotMatch(game.currentNode().text,/Essaie Pham/); game.closeDialogue();
  talk('pp_noor'); assert.match(game.currentNode().text,route==='signale'?/bracelet/:route==='libre'?/applaudi/:/bouillon/);
  console.log('PASS Pulse Plaza',route);
}

// Vérifie le contrat DOM du dialogue sans prétendre rendre des pixels.
class Element {
  constructor() {
    this.hidden=false; this.children=[]; this.dataset={}; this.classList={toggle(){}};
  }
  setAttribute(k,v) { this[k]=v; }
  getAttribute(k) { return this[k]; }
  removeAttribute(k) { delete this[k]; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren() { this.children=[]; }
  get childElementCount() { return this.children.length; }
}
const html = fs.readFileSync('index.html','utf8');
const elements = new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
const $ = id => { assert(elements.has(id),id); return elements.get(id); };
context.document = {createElement:()=>new Element(),createTextNode:t=>t};
const { dialogueUI } = await load('src/ui/dialogue.js');
const prefs = { textMode:'defilant' };
const ui = dialogueUI({$,game,sprites,options:()=>prefs});
reset(); door('mara_house_door'); talk('mara'); ui.render();
const button = $('dlg-options').children[0];
assert.equal($('dlg-face').dataset.face,'mara'); assert($('dlg-portrait').hidden);
button.onclick(); assert.equal(s.dialogue.node,'start'); assert($('dlg-text').textContent.length>20);
button.onclick(); assert.equal(s.dialogue.node,'pompe');
button.onclick(); assert.equal(s.dialogue.node,'pompe');
$('dlg-recall').onclick(); assert(ui.reading() && $('dlg-options').hidden);
assert.equal($('dlg-log').childElementCount,3);
$('dlg-options').children[0].onclick(); assert(!s.flags.pompe_aide);
ui.back(); assert(!ui.reading()); assert.equal(s.dialogue.node,'pompe');
prefs.textMode='instant'; $('dlg-options').children[0].onclick(); assert(s.flags.pompe_aide);
ui.back(); ui.render(); assert.equal($('dlg-log').childElementCount,0);
talk('bruno'); ui.render(); assert.equal($('dlg-log').childElementCount,1);
console.log('PASS dialogue, texte progressif, bouton périmé, relecture sans choix, nouvel échange');
for (const n of data.NPCS) assert(DIALOGUES[n.dialogue]?.start, n.id);
for (const [tree,nodes] of Object.entries(DIALOGUES)) {
  for (const [id,node] of Object.entries(nodes)) {
    if (!node.options) continue;
    for(const o of node.options) {
      assert.notEqual(o.label?.trim(), 'Et sinon ?', tree+'.'+id);
      if(o.next?.includes('/')) {
        const [target, dest]=o.next.split('/');
        assert(DIALOGUES[target]?.[dest], tree+'.'+id+' -> '+o.next);
      }
    }
  }
}
console.log('PASS entrées statiques des dialogues et références entre arbres');

const { inventory } = await load('src/ui/armes.js');
reset(); assert(!game.combat.equip('fusil'));
s.player.inv = {fusil:1,pistolet:1,poignard:1};
const pistol=inventory(s,ITEMS,'pistolet');
for (const value of ['4–7','3 PA','8 m','Chargeur','data-equip="pistolet"']) assert(pistol.includes(value),value);
assert(!inventory(s,ITEMS,'barre').includes('data-equip="barre"'));
assert(!s.player.preferredWeapon);
assert(game.combat.equip('pistolet')); resume();
const equipment=game.snapshot();
for(const [choice,expected] of [['pistolet','pistolet'],['mains','mains'],['','fusil'],['poignard','poignard']]) {
  game.restore(equipment);
  if(choice!=='pistolet') assert(game.combat.equip(choice));
  game.startCombat('rodeur');
  assert.equal(game.combat.player().arme,expected);
  if (choice==='pistolet') assert.equal(game.combat.player().charge,6);
  assert(!game.combat.equip('fusil'));
}
game.restore(equipment); delete s.player.inv.pistolet; game.startCombat('rodeur');
assert.equal(game.combat.player().arme,'fusil');
console.log('PASS préparation du combat, persistance, chargeur, indisponibilité et verrouillage en combat');

// Les données du carnet et du sac sont produites directement par le jeu.
reset();
s.flags.pompe_aide = s.flags.q_start = true;
s.trackedQuest = 'pompe';
assert(journalQuests(s).includes('data-face="mara"'));
assert(journalQuests(s,'porte').includes('data-track="porte"'));
s.flags.q_steel = true;
const archived = journalQuests(s,'porte');
assert(archived.includes('Affaires classées') && !archived.includes('data-track="porte"'));
s.flags.rappel_debut = true;
assert(!journalQuests(s,'rappel').includes('data-face="isaure"'));
s.flags.rappel_pistes = true;
assert(journalQuests(s,'rappel').includes('data-face="isaure"'));
s.player.inv = {water:2, fusil:1};
const offerHtml = inventory(s,ITEMS,'water',[{index:3, action:'buy:water:4', label:'Eau (4 $)'}],'A & B');
for (const value of ['data-buy="3"', '4 $', 'A &amp; B', '×2', 'data-art="water"']) assert(offerHtml.includes(value),value);
assert(!inventory(s,ITEMS,'water').includes('data-buy='));
game.startCombat('rodeur');
assert(!inventory(s,ITEMS,'fusil').includes('data-equip='));
console.log('PASS carnet, suivi, portraits selon les rencontres, achats et sac verrouillé en combat');

// Combat tactique : les aperçus ne doivent jamais consommer les jets ou les PA.
{
  const c=game.combat;
  function duel(rng=()=>0) {
    reset(); game.setRng(rng);
    s.player.inv={bidon:4,pistolet:1};
    assert(c.equip('pistolet'));
    assert(game.startCombat('rodeur').ok);
    return c.unit('rodeur');
  }
  let jets=0;
  let ennemi=duel(()=>{jets++;return 0;});
  let me=c.player();
  const tir=c.previewAttack('rodeur');
  assert(!c.setMode('inconnu'));
  assert(c.setMode('jambes'));
  const vise=c.previewAttack('rodeur');
  assert.equal(vise.chance,tir.chance-10);
  assert.equal(vise.pa,tir.pa+1); assert.equal(jets,0);
  assert(c.attack('rodeur').touche);
  assert.equal(me.charge,5); assert.equal(me.pa,me.paMax-4);
  assert(ennemi.jambes);
  c.setMode('jambes'); assert.equal(c.attack('rodeur').raison,'deja_blesse');
  assert.equal(me.charge,5); assert.equal(jets,2);
  assert(c.reachable(ennemi).filter(x=>x.pa>0).every(x=>x.pa>=2));
  c.endTurn(); assert.equal(me.garde,20); assert(!c.setMode('bras'));
  for(let i=0;i<100 && s.combat?.phase==='ennemi';i++) game.step(.1);
  assert.equal(me.garde,0); assert.equal(s.combat.tour,2);
  ennemi=duel(); me=c.player();
  c.setMode('bras'); assert(c.attack('rodeur').touche);
  assert.equal(c.evaluerDe('rodeur','joueur').chance,25);
  c.setMode('tete'); assert.equal(c.attack('rodeur').degats,8);
  assert.equal(ennemi.panique,2);
  c.endTurn();assert.equal(ennemi.pa,ennemi.paMax-2);
  console.log('PASS visée, blessures, coût de fuite, garde et panique au tour suivant');
  ennemi=duel(()=>.99); me=c.player();
  c.setMode('intimider');
  const normal=c.previewAttack('rodeur').chance;
  s.character.effects.intimidate=true;
  assert(c.previewAttack('rodeur').chance>normal);
  s.character.effects.intimidate=false;
  assert(!c.attack('rodeur').touche);
  assert.equal(me.pa,me.paMax-3);assert.equal(me.charge,6);
  c.setMode('intimider');assert.equal(c.attack('rodeur').raison,'deja_menace');
  ennemi=duel(); ennemi.arme='defenses';
  c.setMode('intimider'); assert.equal(c.attack('rodeur').raison,'animal');
  ennemi.arme='barre';assert(c.attack('rodeur').touche);
  assert.equal(s.combat,null);assert(s.flags.combat_rodeur_victoire);
  assert.equal(s.player.inv.bidon,4);
  console.log('PASS intimidation, trait, refus des bêtes, échec sans relance, victoire sans tir');
  function laisserApprocher(lieu='dusk_q1') {
    reset();game.setRng(()=>.99);
    s.location=lieu;s.player.inv={bidon:4,pistolet:1};s.flags.a_debut=true;
    assert(game.startCombat('rodeur').ok);
    c.endTurn();
    for(let i=0;i<150 && s.combat?.phase==='ennemi';i++) game.step(.05);
    assert.equal(s.combat.prise?.objet,'bidon');
    assert.equal(s.player.inv.bidon,4);
  }
  for(const lieu of ['dusk_q1','dusk_q2']) {
    laisserApprocher(lieu);
    c.attack('rodeur');assert(s.combat.prise); // coup manqué
    c.endTurn();
    assert.equal(s.combatLast.issue,'vol');
    assert.equal(s.player.inv.bidon,3);
    assert(s.flags.combat_rodeur_vol && s.flags.a_rodeur_paye);
    assert(!data.TRIGGERS.find(t=>t.scene==='raid').if(s,()=>0));
    game.ouvrirDialogue('poste');
    const choix=game.currentNode().options;
    assert.equal(choix.length,1);assert.match(choix[0].label,/rôdeur/);
    const avant=s.player.money;game.choose(choix[0].index);
    assert.equal(s.player.money,avant+8);
  }
  laisserApprocher();game.setRng(()=>0);assert(c.attack('rodeur').touche);
  assert(!s.combat.prise);
  laisserApprocher();
  const r=c.unit('rodeur');
  const q=c.reachable().find(o=>o.pa<=2 && Math.max(Math.abs(o.i-r.i),Math.abs(o.j-r.j))>1);
  assert(c.moveTo(q.i+.5,q.j+.5).ok);assert(!s.combat.prise);
  for(let i=0;i<300 && s.combat;i++){
    game.step(.05);if(s.combat?.phase==='joueur'&&!c.player().path.length)c.endTurn();
  }
  assert.equal(s.combatLast.issue,'victoire');assert.equal(s.player.inv.bidon,4);
  laisserApprocher();c.surrender();assert.equal(s.player.inv.bidon,3);
  laisserApprocher();game.setRng(()=>0);c.setMode('intimider');
  assert(c.attack('rodeur').touche);assert.equal(s.player.inv.bidon,4);
  assert.equal(s.combatLast.issue,'victoire');
  console.log('PASS prise du bidon annoncée, vol, interruption, recul, intimidation, livraison');
  for(const issue of ['defaite','reddition']) {
    duel();s.flags.a_debut=true;c.finish(issue);assert.equal(s.player.inv.bidon,3);
    assert(s.flags.a_rodeur_paye);
    for(const ancien of [false,true]) {
      if(ancien) delete s.flags.a_rodeur_paye;
      assert(!data.TRIGGERS.find(t=>t.scene==='raid').if(s,()=>0));
      game.ouvrirDialogue('poste');
      const choix=game.currentNode().options;
      assert.equal(choix.length,1);assert.match(choix[0].label,/rôdeur/);
      if(ancien) {const avant=s.player.money;game.choose(choix[0].index);assert.equal(s.player.money,avant+8);}
      game.closeDialogue();
    }
  }
  console.log('PASS attribution du bidon perdu, pas de double perte, anciennes sauvegardes');
}
{
  // Groupe sur une vraie grille ouverte. Le tireur doit se décaler pour contourner un mur.
  const {createCombat}=await load('src/core/combat.js');
  const {ENCOUNTERS}=await load('src/data/combat.js');

  function essai(ennemis,obstacles=[]) {
    const terrain={free:(i,j)=>!obstacles.some(o=>Math.floor(i/2)===o.x && Math.floor(j/2)===o.z)};
    const state={location:'terrain',flags:{},player:{x:12.5,z:12.5,hp:30,maxHp:30,inv:{pistolet:1}},character:{ap:8,initiative:12,attrs:{force:6},skills:{armes:90}}};
    const events=[];
    const c=createCombat({state,grids:{terrain},emit:e=>events.push(e),rand:()=>0,coverOf:()=>obstacles,act:()=>{}});
    ENCOUNTERS.essai={ennemis,issues:{}};
    c.start('essai');
    return {c,state,events};
  }
  const soldat={nom:'Garde',id:'g',pv:14,pa:6,initiative:5,arme:'pistolet',dx:4,dz:0,competences:{armes:60}};
  const chef={...soldat,id:'chef',dx:2,dz:1,rendSous:.25};
  let groupe=essai([soldat,chef]);
  groupe.c.setMode('intimider');groupe.c.attack('g');
  assert.equal(groupe.c.unit('g').panique,2);
  assert(groupe.c.unit('chef').actif);
  groupe=essai([{...soldat,pv:1},chef]);groupe.c.attack('g');
  assert.equal(groupe.c.unit('chef').panique,2);
  groupe.c.setMode('intimider');groupe.c.attack('chef');
  assert.equal(groupe.state.combatLast.issue,'victoire');
  groupe=essai([{...soldat,pa:7,dx:4}],[{x:14,z:12,w:1,d:1,h:2}]);
  groupe.c.endTurn();groupe.c.step(.1);
  assert(groupe.events.some(e=>e.angle));
  assert(groupe.c.unit('g').pa>=3);
  delete ENCOUNTERS.essai;
  console.log('PASS chef de groupe, panique collective et recherche d’un angle de tir');
}
{
  reset(); game.setRng(null);
  const dedans=(loc,flags={})=>{const snap=game.snapshot();snap.location=loc;snap.player.x=loc==='mara_in'?3.5:5;snap.player.z=6;snap.flags=flags;game.restore(snap,true);};
  const avance=t=>{for(let k=0;k<t*20;k++)game.step(.05);};
  dedans('mara_in',{pompe_clinique:true,pompe_pose:true});
  avance(5);assert.match(s.npcs.bruno.parole,/Vera/);
  assert(s.npcs.bruno.position.x<3);
  avance(3);assert.match(s.npcs.mara.parole,/Pleines/);
  dedans('bar_in');avance(3);
  const pos=s.npcs.ileana.position;
  assert(pos.marche && pos.x<8.9);
  const x=pos.x;
  assert(game.talkTo('ileana').ok);avance(3);
  assert.equal(pos.x,x);assert.equal(s.dialogue?.npc,'ileana');
  assert(!s.npcs.ileana.parole);game.closeDialogue();avance(5);
  assert(pos.x<x);assert(!('npcs' in game.snapshot()));
  reset();assert(!s.npcs.ileana.position);
  dedans('mara_in',{combat_rodeur_vol:true});
  avance(5);assert.match(s.npcs.bruno.parole,/bidon/);
  reset();dedans('bar_in',{combat_rodeur_vol:true});
  avance(7);assert.match(s.npcs.ileana.parole,/bidon/);
  reset();dedans('mara_in',{combat_rodeur_fuite:true});
  avance(5);assert.match(s.npcs.bruno.parole,/cognait/);
  avance(14);assert(s.vieEntendue.mara_in);
  const a=game.snapshot();reset();game.restore(a,true);
  avance(5);assert.match(s.npcs.bruno.parole,/chaussette/);
  assert(!s.vieEntendue.bar_in);
  reset();
  console.log('PASS scène chez Mara, conversation au bar, arrêt et reprise des déplacements');
}
