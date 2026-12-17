// Depuis la racine à mesurer. Le chargeur lit les modules de cwd, même sur les anciens commits.
import {game,s,reset,load,assert} from './contexte-detours.mjs';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const rev=execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim();
const essais=fs.existsSync('src/core/detours.js')?await load('src/core/detours.js'):null;
const terrains=essais?['rue','passage','moteur','duo','temoin']:['historique'];
const rows=['id,revision,scene,profil,graine,strategie,terrain,tours,tirs,pv_perdus,pa_inutilises,bidons_restants,argent_net,issue,temps_subi_ms,anomalie,paires,repetitions,sorties_2pa,cout_recul,simulation_ms'];
const trace=process.argv[3];
if(trace) fs.writeFileSync(trace,'');
const c=game.combat;
for(const terrain of terrains) {
 const duo=['duo','temoin'].includes(terrain);
 for(const strategie of duo?['attendre','tirer','menacer']:['attendre','tirer','menacer','reculer','bras','jambes','adapter','rompre']) {
  for(let n=1;n<=100;n++) {
   reset();
   let seed=Math.imul(n,2654435761)>>>0;
   game.setRng(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
   s.player.hp=24;
   s.player.inv={bidon:4,pistolet:1};s.flags.a_debut=true;
   const dollars=s.player.money;
   if(essais) assert(essais.lancerEssai(game,terrain));
   else { c.equip('pistolet');assert(game.startCombat('rodeur').ok); }
   const id=[rev,terrain,strategie,n].join('-');
   let tirs=0,reste=0,rep=0,temps=0,sorties='non applicable',cout='non applicable';
   const tours=[];
   for(let i=0;i<1200 && s.combat;i++){
    const u=c.player(),combat=s.combat;
    if(combat.phase==='joueur'&&!u.path.length) {
     const cible=combat.units.find(v=>v.actif&&!v.joueur);
     const tour=combat.tour;
     let t=tours.at(-1);
     if(!t||t.tour!==tour){
      t={id,tour,cible:cible.id,prise:!!combat.prise,actions:[],couts:[]};
      if(trace) {
       t.offre={};
       for(const m of ['direct','bras','jambes','intimider']){
        c.setMode(m);const ev=c.previewAttack(cible.id);
        t.offre[m]=ev.ok?[ev.pa,ev.chance]:ev.raison;
       }
       t.cases=c.reachable().length-1;c.setMode('direct');
      }
      tours.push(t);
     }
     function agir(mode) {
      c.setMode(mode);
      if(!c.evaluer(cible.id)?.ok)return false;
      const r=c.attack(cible.id);assert(r.ok);
      if(mode!=='intimider')tirs++;
      t.actions.push(mode+'@'+cible.id);t.couts.push(r.pa);
      (t.effets??=[]).push([r.touche,r.degats]);return true;
     }
     if(!t.actions.length) {
      if(strategie==='tirer')while(s.combat&&cible.actif&&agir('direct')){}
      if(strategie==='menacer'&&tour===1)agir('intimider');
      if(['bras','jambes'].includes(strategie))agir(strategie);
      if(strategie==='adapter'&&terrain==='moteur'&&combat.prise)agir('direct');
      if(['adapter','reculer','rompre'].includes(strategie)&&s.combat&&!combat.phares&&(combat.prise||strategie==='rompre')){
       const libres=c.reachable().filter(q=>q.pa>0&&Math.max(Math.abs(q.i-cible.i),Math.abs(q.j-cible.j))>1);
       sorties=libres.filter(q=>q.pa<=2).length;
       const q=strategie==='rompre'?libres.sort((a,b)=>a.i-b.i||b.j-a.j)[0]:libres.find(q=>q.pa<=2);
       if(q) {
        const r=c.moveTo(q.i+.5,q.j+.5);assert(r.ok);cout=r.cout;
        t.actions.push('pas@'+q.i+':'+q.j);t.couts.push(cout);
       } else if(strategie==='adapter')agir('intimider');
      }
     }
     t.fin=[u.i,u.j,u.pa];
     if(s.combat&&!u.path.length) {reste+=u.pa;t.actions.push('fin');assert(c.endTurn().ok);}
    }
    if(s.combat&&(s.combat.phase==='ennemi'||c.player().path.length))temps+=50;
    game.step(.05);
   }
   assert(!s.combat,id);
   for(let j=1;j<tours.length;j++) if(tours[j].actions.join()===tours[j-1].actions.join())rep++;
   if(trace)fs.appendFileSync(trace,tours.map(t=>JSON.stringify(t)).join('\n')+'\n');
   const bidons=s.player.inv.bidon;
   if(!duo) {game.ouvrirDialogue('poste');game.choose(game.currentNode().options[0].index);assert.equal(s.player.money-dollars,bidons===4?12:8);}
   rows.push([id,rev,duo?'duo':'Sol','défaut',n,strategie,terrain,s.combatLast.tour,tirs,24-s.player.hp,reste,duo?'non applicable':bidons,duo?'non applicable':s.player.money-dollars,s.combatLast.issue,'inconnu','aucune',Math.max(0,tours.length-1),rep,sorties,cout,temps].join(','));
  }
 }
}
fs.writeFileSync(process.argv[2]||'mesures.csv',rows.join('\n')+'\n');
console.log(rows.length-1,'essais',rev);
