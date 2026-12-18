import fs from 'node:fs';
import {game,s,reset,load,assert} from './contexte-detours.mjs';
const {consequences}=await load('src/render/decors.js');
const {lancerEssai}=await load('src/core/detours.js');
const {valid,buildCharacter,DEFAULT_DRAFT,derived,originOf,raceFlags}=await load('src/data/character.js');
const c=game.combat;
const step=n=>{for(let i=0;i<n*20;i++) game.step(.05);};
function action(r){
 assert(r.ok,JSON.stringify([s.location,r]));
 for(let i=0;i<1200&&(s.player.pending||s.player.path.length);i++)game.step(.05);
 assert(!s.player.pending);
}
function choix(re){
 const o=game.currentNode()?.options.find(o=>re.test(o.label));
 assert(o,JSON.stringify([String(re),s.dialogue,game.currentNode()?.options.map(q=>q.label)]));
 assert(game.choose(o.index).ok);
}
function porte(id){const d=game.doorById(id);action(game.useDoor(id));assert.equal(s.location,game.doorById(d.target.doorId).location);}
const essai=nom=>{reset();assert(lancerEssai(game,nom));};
function tour(){
 assert(c.endTurn().ok);
 for(let i=0;i<400 && s.combat?.phase==='ennemi';i++)game.step(.05);
}
for(const lieu of ['passage','rue','moteur']){
 essai(lieu);game.setRng(()=>.99);tour();
 assert(s.combat.prise);assert.equal(s.player.inv.bidon,4);
 let jets=0;game.setRng(()=>{jets++;return .99});
 for(let j=0;j<20;j++)c.previewAttack('rodeur');
 assert.equal(jets,0);
 assert(!c.attack('rodeur').touche);tour();
 assert.equal(s.combatLast.issue,lieu==='moteur'?'victoire':'vol');
 essai(lieu);c.unit('rodeur').bras=true;tour();assert(!s.combat?.prise);
}
essai('rue');assert(c.moveTo(14.5,20.5).ok);step(4);tour();assert(c.moveTo(12.5,22.5).ok);step(2);
assert.equal(s.combatLast.issue,'fuite');
console.log('PASS prise, bras, tir manqué, moteur, bord et aperçus');
essai('duo');
// Chercher un mur haut du quartier entre deux cases dégagées.
let mur=false;
for(let i=1;i<39&&!mur;i++)for(let j=1;j<39&&!mur;j++){
 if(c.hauteur(i,j)!==2||c.hauteur(i-1,j+1)||c.hauteur(i+1,j-1))continue;
 assert(!c.visee({i:i-1,j:j+1},{i:i+1,j:j-1}).vue);mur=true;
}
assert(mur);
essai('rue');
for(const [arme,portee] of [['pistolet',8],['fusil',15]]){
 const u=c.player(),v=c.unit('rodeur');
 Object.assign(u,{arme,i:2,j:17});
 for(const offset of [-1,0,1]){
  Object.assign(v,{i:u.i+portee+offset,j:17});
  const ev=c.previewAttack('rodeur');
  assert.equal(ev.malPortee,offset===1?4:0);
 }
}
console.log('PASS mur haut adjacent et portées 7/8/9 et 14/15/16');
for(const cas of ['axe','hors','sol','fuite','sansPA','temoin']){
 essai(cas==='temoin'?'temoin':'duo');game.setRng(()=>.99);
 const g=c.unit('guetteur'),t=c.unit('tireur');
 if(cas==='hors')g.j++;
 if(cas==='sol'||cas==='fuite'){g.actif=false;g.retraite=cas==='fuite';if(!g.retraite)g.pv=0;}
 if(cas==='sansPA')t.paMax=3;
 s.log.length=0; const b=0;
 assert.equal(c.evaluerDe('tireur','joueur').raison==='allie_sur_axe',['axe','sansPA'].includes(cas));
 tour();
 assert(t.pa>=0);assert(t.i!==g.i||t.j!==g.j);
 assert.equal(!!s.log.slice(b).find(e=>e.angle),cas==='axe');
 if(cas==='sansPA')assert(s.log.slice(b).some(e=>e.type==='retenue'));
}
essai('duo');game.setRng(()=>0);c.unit('tireur').pv=7;c.setMode('intimider');
assert(c.attack('tireur').touche);assert.equal(s.combatLast.issue,'victoire');
essai('duo');c.unit('tireur').actif=false;tour();assert.equal(s.combatLast.issue,'victoire');
console.log('PASS ligne de tir, retenue, reddition, décrochage sans appui (graine 41)');
for(const pompe of [{},{pompe_pose:true,pompe_marche:true},{pompe_pose:true,pompe_clinique:true}])
 for(const incident of ['vol','fuite','aucun'])
  for(const ordre of [['mara_in','bar_in'],['bar_in','mara_in']]){
   reset();Object.assign(s.flags,pompe);
   if(incident!=='aucun')s.flags['combat_rodeur_'+incident]=true;
   for(const loc of ordre){
    const snap=game.snapshot();snap.location=loc;
    Object.assign(snap.player,game.doorById(loc+'_door').threshold);
    game.restore(snap);step(2);game.ouvrirDialogue(loc==='bar_in'?'ileana':'bruno');step(8);
    assert(!s.vieEntendue[loc]);game.closeDialogue();step(38);
    assert.equal(!!s.vieEntendue[loc],incident!=='aucun');
    assert.equal(!!s.flags[loc==='bar_in'?'a_comptoir':'a_volet'],incident==='vol');
    assert.equal(consequences(s).clinique,!!pompe.pompe_clinique);
    assert.equal(consequences(s).marche,!!pompe.pompe_marche);
   }
  }
console.log('PASS 18 combinaisons pompe, bagarre, vol, deux ordres, interruption');
for(const [profil,origin,favs] of [['combattant','recuperatrice',['observation','armes','melee']],['négociateur','caravanier',['troc','parole','observation']],['récupérateur','fermiere',['mecanique','observation','discretion']]]){
 reset();game.setRng(()=>.99);
 const draft={...DEFAULT_DRAFT,origin,favs},dv=derived(draft);
 assert(valid(draft));s.character=buildCharacter(draft);Object.assign(s.flags,raceFlags(s.character));
 Object.assign(s.player,{hp:dv.hp,maxHp:dv.maxHp,money:dv.money,inv:{[originOf(draft).item]:1}});
 porte('j_q1_sud');porte('d_citerne_door');action(game.talkTo('sol'));
 choix(/travail/);choix(/Combien/);choix(/donne/);choix(/Compris/);
 porte('citerne_in_door');porte('j_q4_nord');choix(/Courir/);choix(/boitant/);
 assert.equal(c.player().arme,'mains');tour();assert(s.combat.prise);tour();assert.equal(s.player.inv.bidon,3);
 if(profil!=='combattant'){
  porte('bar_door');step(7);assert(!s.flags.a_comptoir);
  if(profil==='négociateur'){
   action(game.talkTo('hector'));choix(/bidon/);choix(/nom/);game.closeDialogue();assert(s.flags.a_piste);
  }else{step(20);assert(s.flags.a_comptoir);}
  game.restore(game.snapshot());porte('bar_in_door');
  assert(consequences(s).caisse);action(game.useSpot('caisse_sol'));
  assert(!consequences(s).caisse && consequences(s).reprise);
  assert.equal(s.player.inv.bidon,4);assert(!game.useSpot('caisse_sol').ok);
 }
 porte('j_q1_est');assert(!s.dialogue);action(game.useSpot('poste'));choix(/Poser/);game.closeDialogue();
 assert.equal(s.player.money-dv.money,profil==='combattant'?8:12);
 assert(!game.useSpot('poste').ok);assert(!s.player.inv.bidon);
 game.restore(game.snapshot());
 assert.equal(consequences(s).livraison,profil==='combattant'?3:4);
 assert(!consequences(s).caisse);
 console.log('PASS campagne',profil,dv.money,s.player.money,dv.hp,s.player.hp,s.transitions);
}
for(const [type,jet,tarif] of [['direct',.5,20],['Discours',.5,10],['Discours',.99,0],['Discours',0,20],['Intimider',0,30],['Intimider',.99,0]]){
 essai('barrage');s.player.credits=0;s.character.skills.parole=30;
 const jets=[jet,1-jet-.001];game.setRng(()=>Math.max(0,jets.shift()??0));
 action(game.talkTo('ag_ahlam'));
 if(type!=='direct')choix(new RegExp(type));
 game.closeDialogue();game.restore(game.snapshot());
 assert.equal(!!s.flags.cl_barrage,tarif===0);
 assert.equal(consequences(s).tarif,tarif);
 if(tarif){
  const refus=game.useDoor('a_sud');assert(!refus.ok);
  action(game.talkTo('ag_ahlam'));if(type!=='direct')assert(!game.currentNode().options.some(o=>o.test));
  choix(new RegExp('Payer '+tarif));assert(!s.flags.cl_barrage);game.closeDialogue();
  s.player.credits=tarif;action(game.talkTo('ag_ahlam'));choix(new RegExp('Payer '+tarif));game.closeDialogue();
  assert.equal(s.player.credits,0);assert(s.flags.cl_barrage);
  assert.equal(consequences(s).tarif,0);
 }
 action(game.talkTo('ag_ahlam'));assert(!game.currentNode().options.some(o=>o.action?.includes('paycr')));game.closeDialogue();
 porte('a_sud');
}
essai('barrage');s.player.credits=0;step(7);assert(!s.flags.ag_entendu);
action(game.talkTo('ag_livreur'));step(4);assert(!s.flags.ag_entendu);
game.closeDialogue();
for(let i=0;i<2400;i++){
 game.step(.05);
 const p=s.npcs.ag_livreur.position,g=game.grids.steel_asia;
 if(p.z<26)assert(g.free(...g.toCell(p.x,p.z)));
}
assert(s.flags.ag_entendu);assert(!s.flags.cl_barrage);
assert(s.npcs.ag_livreur.position.z<3,JSON.stringify(s.npcs.ag_livreur.position));
assert(!game.useDoor('a_sud').ok);
porte('a_nord');porte('l_sud_est');assert.equal(s.location,'steel_china');assert(!s.flags.cl_barrage);
console.log('PASS refus, prix 0/10/20/30, aller par Lower-Town, observation 120 s et interruption');
const {createVoyage}=await load('src/core/voyage.js');
reset();game.setRng(()=>.99);
const d={...DEFAULT_DRAFT,race:'augmente',origin:'flic',favs:['parole','observation','armes']};
assert(valid(d));s.character=buildCharacter(d);Object.assign(s.flags,raceFlags(s.character));
Object.assign(s.player,{...derived(d),inv:{[originOf(d).item]:1}});
const v=createVoyage({game,manifest:JSON.parse(fs.readFileSync('assets/ui/maps/manifest.json')),rng:()=>.99});
v.region();const h=s.heures;
porte('j_q1_nord');porte('s_atelier_door');action(game.talkTo('ezequiel'));
choix(/tenté la porte/);choix(/Et toi/);choix(/finir/);game.closeDialogue();
porte('atelier_in_door');porte('j_q3_sud');porte('grocery_door');action(game.talkTo('anselme'));
choix(/cric/);choix(/Payer/);game.closeDialogue();porte('grocery_in_door2');porte('j_q1_est');
assert(!game.useDoor('j_q2_est').ok);porte('t_guet_door');action(game.talkTo('teo'));
choix(/camions/);choix(/Cinq dollars/);game.closeDialogue();porte('guet_in_door');porte('j_q2_ouest');
porte('j_q1_nord');assert(s.flags.q_signal&&s.flags.q_cric);action(game.startScene('porte',{x:28,z:5.8}));
for(let i=0;i<10&&s.dialogue;i++)choix(/./);
assert(s.flags.q_fin);porte('j_q3_sud');porte('j_q1_est');action(game.useDoor('j_q2_est'));
assert(v.partir().ok);v.tick(1e6);assert.equal(s.location,'steel_route');
porte('r_douane_door');assert(!game.useDoor('douane_in_est').ok);
action(game.talkTo('odile'));choix(/Entrer/);choix(/Merci/);game.closeDialogue();
action(game.useDoor('douane_in_est'));assert(s.dialogue);
for(let i=0;i<10&&s.dialogue;i++)choix(/./);
porte('douane_in_est');porte('c_sud_est');assert.equal(s.location,'steel_asia');
action(game.moveTo(24,29));step(25);assert(s.flags.ag_entendu);assert(!s.flags.cl_barrage);
porte('a_nord');porte('l_sud_est');assert.equal(s.location,'steel_china');
console.log('PASS campagne Steel, cases, heures, dollars, crédits',v.appels,s.heures-h,s.player.money,s.player.credits);
reset();s.flags.a_fini=true;
assert.equal(consequences(s).livraison,0); // pas de quantité inventée pour une ancienne sauvegarde
essai('bar');
assert(!consequences(s).caisse);step(2);game.ouvrirDialogue('ileana');step(8);
assert(!consequences(s).caisse);game.closeDialogue();step(30);
assert(consequences(s).caisse);action(game.talkTo('hector'));game.closeDialogue();
game.ouvrirDialogue('poste');choix(/Poser/);game.closeDialogue();
assert(!consequences(s).caisse);assert.equal(consequences(s).livraison,3);
essai('nuit');assert(!s.combat);assert.equal(s.heures,22);assert(consequences(s).eau);
essai('clinique');assert.equal(s.location,'clinic_in');assert(consequences(s).clinique);
essai('caisse');assert(!s.combat);assert(consequences(s).caisse);
essai('poste');assert.equal(s.location,'dusk_q2');assert.equal(s.player.inv.bidon,4);
assert.equal(consequences(s).livraison,0);
console.log('PASS conséquences visuelles, scènes DEV, interruption et anciennes sauvegardes');
