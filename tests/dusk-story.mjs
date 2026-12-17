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
