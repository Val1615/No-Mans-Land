import { FOYERS, humeur } from '../data/vie_dusk.js';
import { buildGrid } from './grid.js';
import { findPath } from './path.js';

export function creerVie(state,world,sprites,advance,emit) {
  let lieu, scene, terrain;
  function reset() {
    if(scene) for(const n of [scene.mobile,scene.autre]) {
      const pose=state.npcs[n.id];
      if(!pose) continue;
      delete pose.position;
      delete pose.parole;
      if(n.faceTo) pose.heading=Math.atan2(n.faceTo[0]-n.x,n.faceTo[1]-n.z);
    }
    lieu=scene=terrain=null;
  }
  function entree() {
    reset();
    lieu=state.location;
    const f=FOYERS[lieu];
    if(!f || world.testing) return;
    const gens=world.NPCS.filter(n=>n.location===lieu);
    const mobile=gens.find(n=>n.id===f.mobile), autre=gens.find(n=>n.id===f.autre);
    if(!mobile||!autre) return;
    const obstacles=gens.filter(n=>n!==mobile).map(n=>({x:n.x-.3,z:n.z-.3,w:.6,d:.6}));
    terrain=buildGrid(world.LOCATIONS[lieu],world.DOORS,sprites,obstacles);
    const a=state.npcs[mobile.id];
    a.position={x:mobile.x,z:mobile.z,heading:a.heading,path:[]};
    scene={f,mobile,autre,a,b:state.npcs[autre.id],temps:1.3,phase:'depart',vus:new Set()};
  }
  function grid(base) {
    if(!scene || lieu!==state.location) return base;
    const p=scene.a.position;
    return {...terrain,free:(i,j)=>{
      if(!terrain.free(i,j)) return false;
      const w=terrain.toWorld(i,j);
      return Math.hypot(w.x-p.x,w.z-p.z)>.57;
    }};
  }
  function step(dt) {
    if(lieu!==state.location) entree();
    if(!scene) return;
    const {a,b,mobile,autre,f}=scene, p=a.position;
    a.parole=b.parole='';
    p.marche=false;
    const pl=state.player;
    if(state.dialogue || state.combat || pl.pending?.kind==='talk') return;
    if(scene.phase==='fini' && !p.path.length) return;
    if(f.approche && !scene.sujet && Math.hypot(pl.x-autre.x,pl.z-autre.z)>f.approche) return;
    const sujet=humeur(state,f);
    if(scene.sujet!==sujet) {
      scene.sujet=sujet; scene.ligne=-1; scene.temps=1.3;
      scene.phase='depart'; p.path=[];
    }
    if(scene.phase==='sortie' && !p.path.length) {
      const route=findPath(terrain,p,{x:f.sortie[0],z:f.sortie[1]});
      if(!route) { scene.phase='fini'; return; }
      p.path=route.slice(1); scene.phase='fini';
    }
    if(p.path.length) {
      const suivant=p.path[0];
      if([pl,...pl.path].some(q=>Math.hypot(q.x-suivant.x,q.z-suivant.z)<.65)) {
        // Le porteur laisse passer le joueur. S’il stationne, essayer de le contourner.
        if (f.sortie && !pl.path.length && (scene.attente=(scene.attente||0)+dt)>.8) {
          scene.attente=0;
          const libre={...terrain,free:(i,j)=>{
            const q=terrain.toWorld(i,j);
            return terrain.free(i,j) && Math.hypot(q.x-pl.x,q.z-pl.z)>=.65;
          }};
          const route=findPath(libre,p,p.path.at(-1));
          if(route) p.path=route.slice(1);
        }
        return;
      }
      advance(p,dt*f.vitesse);
      a.heading=p.heading; p.marche=!!p.path.length;
      return;
    }
    scene.temps-=dt;
    if(scene.phase==='parle' && scene.ligne>=0 && scene.temps>0) {
      // Ne valider un indice que si le joueur en a vu la dernière réplique.
      if(scene.ligne===f.echanges[sujet].length-1 && Math.hypot(pl.x-p.x,pl.z-p.z)<=7)
        scene.ecoute=(scene.ecoute||0)+dt;
      (scene.ligne%2?b:a).parole=f.echanges[sujet][scene.ligne];
      return;
    }
    if(scene.temps>0) return;
    if(scene.phase==='depart'||scene.phase==='retour') {
      const arrive=scene.phase==='depart';
      const but=arrive?{x:f.halte[0],z:f.halte[1]}:mobile;
      const route=findPath(terrain,p,but);
      if(!route){ scene.temps=10; return; }
      p.path=route.slice(1);
      scene.phase=arrive?'parle':'depart'; scene.ligne=-1;
      scene.temps=arrive ? .4 : 15;
      return;
    }
    a.heading=Math.atan2(autre.x-p.x,autre.z-p.z);
    b.heading=Math.atan2(p.x-autre.x,p.z-autre.z);
    if(!scene.vus.has(sujet) && ++scene.ligne<f.echanges[sujet].length) {
      scene.ecoute=0;
      scene.temps=2+f.echanges[sujet][scene.ligne].length*.045;
    } else {
      if(f.signal && (sujet==='vol'||sujet==='detour') && scene.ecoute>=1)
        state.flags[f.signal]=true;
      scene.vus.add(sujet);
      if(f.sortie){
        emit({type:'annonce_marche',text:'« Déchargement au nord. Laissez passer les porteurs. »'});
        scene.phase='sortie'; return;
      }
      if((sujet==='alerte'||sujet==='vol') && scene.ecoute>=1) (state.vieEntendue??={})[lieu]=true;
      scene.phase='retour'; scene.temps=scene.ligne<0?6:1.4;
    }
  }
  return {grid, step, reset};
}
