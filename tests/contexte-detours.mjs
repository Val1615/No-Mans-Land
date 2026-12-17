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

export {game,s,start,reset,load,data,world,sprites,assert};
