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
const { DEFAULT_DRAFT, buildCharacter, raceFlags } = await load('src/data/character.js');
const { sprites } = await chargerCatalogue(async file => JSON.parse(fs.readFileSync(file)));
const world = {...data, DIALOGUES, ITEMS};
const game = createGame(world, sprites);
const s = game.state;
s.character = buildCharacter(DEFAULT_DRAFT);
Object.assign(s.flags, raceFlags(s.character));
const start = game.snapshot();
const reset = () => { game.closeDialogue(); assert(game.restore(start)); };

// Les mêmes tirages initiaux servent à chaque stratégie et aux deux versions.
// Lancer depuis la racine du jeu avec node --experimental-vm-modules tests/mesure-rodeur.mjs
const resultats = [];
for (const strategie of ['attendre','tirer','menacer','reculer']) {
  let intactes=0, pv=0, tours=0, tirs=0;
  for (let n=1; n<=100; n++) {
    reset();
    let seed = Math.imul(n,2654435761) >>> 0;
    game.setRng(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
    s.player.inv={bidon:4,pistolet:1};
    s.player.hp=24;
    const c=game.combat;
    c.equip('pistolet');
    assert(game.startCombat('rodeur').ok);
    for(let i=0; i<800 && s.combat; i++) {
      if(s.combat.phase==='joueur' && !c.player().path.length) {
        if(strategie==='tirer') {
          while(s.combat && c.evaluer('rodeur')?.ok) {
            assert(c.attack('rodeur').ok);
            tirs++;
          }
        }
        if(strategie==='menacer' && s.combat.tour===1) {
          c.setMode('intimider');
          assert(c.attack('rodeur').ok);
        }
        if(strategie==='reculer' && s.combat.prise) {
          const r=c.unit('rodeur');
          const q=c.reachable().find(o=>o.pa<=2 && Math.max(Math.abs(o.i-r.i),Math.abs(o.j-r.j))>1);
          assert(c.moveTo(q.i+.5,q.j+.5).ok);
        }
        if(s.combat && !c.player().path.length) assert(c.endTurn().ok);
      }
      game.step(.05);
    }
    assert(!s.combat);
    intactes+=Number(s.player.inv.bidon===4);
    pv+=24-s.player.hp;
    tours+=s.combatLast.tour;
  }
  resultats.push({strategie,intactesSur100:intactes,pertePV:pv/100,tours:tours/100,tirs:tirs/100});
}
console.table(resultats);
