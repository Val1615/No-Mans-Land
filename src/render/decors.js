import * as THREE from 'three';
import { patiner, hasard, lavis } from './patine.js';
import { panneau, fenetre, plafonnier, lanterne, bidon, colis, etagere } from './atelier.js';

// Les conséquences sont relues à chaque image. Un retour de sauvegarde
// dans le même lieu ne force pas une reconstruction du décor.
export function consequences(s) {
  const f=s.flags;
  const eau=!!f.pompe_pose;
  return {
    eau, clinique:eau && !!f.pompe_clinique, marche:eau && !!f.pompe_marche,
    caisse:!!(f.combat_rodeur_vol && !f.a_repris && !f.a_fini &&
      (f.a_comptoir || f.a_volet || f.a_piste) && s.player.inv.bidon===3),
    reprise:!!f.a_repris,
    livraison:f.a_fini?(f.a_livre4?4:f.a_livre3?3:0):0,
    tarif:f.cl_barrage?0:f.cl_barrage_30?30:f.cl_barrage_10?10:20
  };
}

// Les personnages découpés ne reçoivent pas les lumières de Three.
// Relèvement des demi-teintes et lumière rasante calculée sur la silhouette.
export function reliefActeur(m) {
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
      #ifdef USE_MAP
        vec2 delta = max(fwidth(vMapUv) * .81, vec2(.002));
        float contour = 1. - texture2D(map, vMapUv + vec2(-delta.x,delta.y)).a;
        float haut = smoothstep(.12,.95,vMapUv.y);
        diffuseColor.rgb *= mix(.91,1.28,haut);
        diffuseColor.rgb += contour * (.035 + .18 * haut) * vec3(1.,.72,.45);
      #endif`);
  };
  m.customProgramCacheKey=()=> 'relief-acteur-2175';
}

export function decorVivant({world,loc,sol,sprites,light,state,portes,batiments,meubles,items}) {
  const c=sol.material.map?.image;
  if(!c?.getContext)return null;
  const heure=state.heures??8;
  patiner(c,loc,sprites,heure);
  const dedans=loc.kind==='interior', dusk=/^dusk_q/.test(loc.id);
  const asia=loc.id==='steel_asia', pompe=loc.id==='dusk_q1';
  const nuit=light.lune||0, froid=loc.id==='clinic_in', {w,d}=loc.size;
  const actions=[],sources=[],r=hasard(120);
  const right=new THREE.Vector3(.824,0,-.566);
  const ajouter=o=>{world.add(o);return o};
  const plan=new THREE.PlaneGeometry(1,1);
  function motif(W,H,draw){
    const toile=document.createElement('canvas');
    toile.width=W;toile.height=H;
    draw(toile.getContext('2d'),W,H);
    const t=new THREE.CanvasTexture(toile);t.colorSpace=THREE.SRGBColorSpace;
    return t;
  }
  const flou=motif(96,96,g=>lavis(g,48,48,48,48,'#ffffff'));
  const halo=motif(128,128,g=>{
    lavis(g,64,64,64,64,'#ffffff46');
    lavis(g,64,64,32,32,'#ffffff5c');
    lavis(g,64,64,14,14,'#ffffffad');
  });
  function solImage(map,x,z,largeur,prof,couleur,alpha,plus=false) {
    const m=new THREE.MeshBasicMaterial({map,color:couleur,transparent:true,opacity:alpha,depthWrite:false,
      blending:plus?THREE.AdditiveBlending:THREE.NormalBlending});
    const p=ajouter(new THREE.Mesh(plan,m));p.scale.set(largeur,prof,1);
    p.rotation.x=-Math.PI/2;p.position.set(x,.016,z);p.renderOrder=plus?.3:.1;return p;
  }
  function image(map,x,y,z,W,H,ordre=5) {
    const m=new THREE.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false});
    const p=ajouter(new THREE.Sprite(m));p.scale.set(W,H,1);p.position.set(x,y,z);p.renderOrder=ordre;
    return p;
  }
  function eclat(x,y,z,taille,couleur,intensite,ordre){
    const p=image(halo,x,y,z,taille,taille,ordre);
    p.material.blending=THREE.AdditiveBlending;p.material.color.set(couleur);p.material.opacity=intensite;return p;
  }
  function applique(map,x,y,z,W,H,cote=false) {
    const m=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false});
    const p=ajouter(new THREE.Mesh(plan,m));p.scale.set(W,H,1);
    if(dedans){if(cote)x=.215;else z=.215}
    if(cote)p.rotation.y=Math.PI/2;
    p.position.set(x,y,z);p.renderOrder=4;return p;
  }
  function fil(coords,couleur,ordre=4) {
    const m=new THREE.LineBasicMaterial({color:couleur,transparent:true,depthTest:false,opacity:.87,depthWrite:false});
    const p=ajouter(new THREE.Line(new THREE.BufferGeometry().setFromPoints(coords.map(v=>new THREE.Vector3(...v))),m));
    p.renderOrder=ordre;return p;
  }
  function attacher(o,parent,offset=.2) {
    if(!parent){o.visible=false;return}
    actions.push(()=>{
      o.renderOrder=parent.renderOrder+offset;
      o.visible=parent.visible && parent.material.opacity>.55;
    });
  }
  function enseigne(texte,couleur,fond) {
    return motif(300,78,(g,a,b)=>panneau(g,a,b,texte,couleur,fond));
  }
  // Une marge floutée et obscurcie prolonge chaque sol sans devenir cliquable.
  if((dusk||asia||dedans)&&!loc.ground.marge) {
    const bord=dedans?24:26, W=w+2*bord,H=d+2*bord;
    const resolution=dedans?320:1152;
    const map=motif(resolution,Math.round(resolution*H/W),(g,a,b)=>{
      const ax=a*bord/W,ay=b*bord/H,dx=a-ax*2,dz=b-ay*2;
      if(dedans){
        g.fillStyle='#0c0d10';g.fillRect(0,0,a,b);
        lavis(g,a/2,b/2,dx*1.25,dz*1.05,froid?'#35434b':'#463426');
        lavis(g,a/2,b/2,dx*.91,dz*.8,'#080606');
      }else{
        g.fillStyle=asia?'#151419':'#604731';g.fillRect(0,0,a,b);
        g.imageSmoothingEnabled=true;
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          g.save();g.translate(ax+(i===1?2:0)*dx,ay+(j===1?2:0)*dz);
          g.scale(i?-1:1,j?-1:1);g.drawImage(c,0,0,dx,dz);g.restore();
        }
        for(let i=0;i<6000;i++){
          const x=r()*a,y=r()*b;
          if(x>ax&&x<a-ax&&y>ay&&y<b-ay)continue;
          g.fillStyle=i%3?'#1f162428':'#f9d1a42b';
          g.fillRect(x,y,r()*5+.8,r()*1.75+.5);
        }
        for(const [x,y,X,Y] of [[ax,0,0,0],[a-ax,0,a,0],[0,ay,0,0],[0,b-ay,0,b]]){
          const q=g.createLinearGradient(x,y,X,Y);
          q.addColorStop(0,'#0b0c1600');q.addColorStop(.12,'#0b0c165e');q.addColorStop(.5,'#0b0c16d2');q.addColorStop(.94,'#0b0c16ff');
          g.fillStyle=q;g.fillRect(0,0,a,b);
        }
        if(asia) {
          // Ne pas reproduire le marquage du barrage dans la rue suivante.
          g.drawImage(c,0,Math.floor(c.height*.776),c.width,Math.ceil(c.height*.09),ax,ay+dz,dx,dz*.09);
        }
        g.fillStyle='#0c091825';g.fillRect(0,0,a,b);
      }
    });
    const fond=solImage(map,w/2,d/2,W,H,'white',1);
    fond.position.y=-.065;fond.renderOrder=1;
    fond.material.dispose();
    // Le sol hors carte ne reçoit aucune lumière mobile.
    const environnement=new THREE.Color(light.hemi[0]).multiplyScalar(light.hemi[2]);
    environnement.add(new THREE.Color(light.sun[0]).multiplyScalar(.61*light.sun[1])).multiplyScalar(1/Math.PI);
    fond.material=new THREE.MeshBasicMaterial({map,color:dedans?'white':environnement});
  }
  if(dedans){
    // Transition sombre sous les murs et plinthes sur les parois du fond.
    const foyer=['bar_in','mara_in','clinic_in','grocery_in'].includes(loc.id);
    if(foyer) {
      const bar=loc.id==='bar_in', maison=loc.id==='mara_in';
      const [x,z]=bar?[3.05,2.1]:maison?[1.24,3.8]:froid?[5.3,3.1]:[2.7,5.25];
      const couleur=froid?'#bceaff':'#ffb457';
      sources.push({x,z,force:.68,bleu:froid});
      const lampe=world.children.find(o=>o.isPointLight);
      if(lampe){lampe.position.set(x,2.38,z);lampe.intensity=froid?22:17;lampe.distance=7.5}
      for(const s of meubles) {
        const distance=Math.hypot(s.position.x-x,s.position.z-z);
        s.material.color.set(froid?'#e1f3fc':'#fbe1c8').multiplyScalar(.69+.68*Math.exp(-distance*.55));
      }
      const douille=motif(160,240,(g,a,b)=>plafonnier(g,a,b,froid));
      image(douille,x,2.6,z,.74,1.12,90001);
      eclat(x,2.22,z,2.9,couleur,.67,90002);
      solImage(halo,x,z,6,6,couleur,.36,true);
      const store=motif(244,180,(g,a,b)=>fenetre(g,a,b,froid||heure%24>=19||heure%24<7));
      applique(store,.135,1.8,maison?2:3.3,maison?1.18:2,1.28,true);
      const rai=motif(256,256,(g,a,b)=>{
        for(let i=0;i<8;i++){
          const grad=g.createLinearGradient(0,0,a,0);
          grad.addColorStop(0,'#ffffff');grad.addColorStop(1,'#ffffff00');
          g.fillStyle=grad;g.beginPath();g.moveTo(6,10+i*20);g.lineTo(a,72+i*22);
          g.lineTo(a,80+i*22);g.lineTo(6,17+i*20);g.fill();
        }
      });
      solImage(rai,1.66,maison?2.45:3.85,3.2,2.5,froid||heure%24>=19?'#8baed9':'#ffd78d',.29,true);
      const bois=motif(64,24,(g,a,b)=>{
        g.fillStyle='#38251b';g.fillRect(0,0,a,b);g.fillStyle='#996645';g.fillRect(0,0,a,3);
      });
      for(const y of [.14,2.92]){
        applique(bois,w/2,y,.12,w,.18);applique(bois,.12,y,d/2,d,.18,true);
      }
      if(bar){
        const bouteilles=motif(368,186,etagere);
        for(const X of [2.4,5.7])applique(bouteilles,X,1.63,.15,2.4,1.18);
        applique(enseigne('LE PASSAGE'),4.1,2.52,.17,2.9,.65);
        applique(enseigne('BAR','#eed8a8','#73372a'),.14,1.82,6.6,1.26,.57,true);
      }else if(froid)applique(enseigne('SOINS','#d5e8dc','#2c514a'),5,2.2,.15,2,.61);
      else if(maison){
        const calendrier=motif(114,148,(g,W,H)=>{
          g.fillStyle='#beab82';g.fillRect(0,0,W,H);g.fillStyle='#6b3223';g.fillRect(0,0,W,40);
          g.fillStyle='#f9deb1';g.font='bold 30px Georgia';g.fillText('2175',24,31);
          for(let j=0;j<5;j++)for(let i=0;i<7;i++){
            g.fillStyle=i===6?'#954d39':'#65513f';g.fillRect(8+i*14,52+j*18,9,10);
          }
        });
        applique(calendrier,1.85,1.85,.14,.54,.72);
      }
      else applique(enseigne('ÉPICERIE'),4.5,2.42,.15,2.26,.58);
      if(froid||bar){
        const jerrican=motif(84,105,bidon);
        for(const i of [0,1]){
          const b=image(jerrican,froid?6.6+i*.44:5.25+i*.42,.36,froid?.95:1.04,.42,.55,8);
          actions.push((q)=>{b.visible=froid?q.clinique:q.marche});
        }
      }
    }
  }

  if(dusk){
    for(const door of portes.filter(o=>o.location===loc.id && o.buildingId)){
      const b=batiments.find(o=>o.userData.buildingId===door.buildingId);
      if(!b)continue;
      const {x,z,side}=door.opening;
      const clinique=door.buildingId==='clinic',teinte=clinique?'#9ae6ff':'#ffb45c';
      if(nuit>.04){
        const reflet=eclat(x,.47,z,2.4,teinte,nuit*.62,8);attacher(reflet,b);
        const lueur=solImage(halo,door.threshold.x,door.threshold.z,5.1,4.6,teinte,nuit*.52,true);
        const fente=applique(motif(64,8,(g,a,h)=>{g.fillStyle=teinte;g.fillRect(0,0,a,h)}),x,.16,z,.9,.047,side!=='south');
        fente.material.opacity=nuit;attacher(fente,b,.25);
        actions.push(()=>{reflet.visible=reflet.visible&&!state.combat;fente.visible=reflet.visible;lueur.visible=reflet.visible});
        sources.push({x,z,force:nuit*.7,bleu:clinique});
      }
      if(!pompe||side!=='south')continue;
      const label={bar:'LE PASSAGE',grocery:'ÉPICERIE',clinic:'✚  SOINS'}[door.buildingId];
      if(label){
        const plaque=applique(enseigne(label,clinique?'#e7e5cd':'#ffe6b0',clinique?'#355a56':'#502a20'),x,2.57,z+.02,2.6,.59);
        attacher(plaque,b,.3);
        plaque.material.color.setScalar(1-.38*nuit);
      }
    }
    for(const p of loc.props){
      if(p.sprite!=='lamp'||nuit<.05)continue;
      const taille=sprites[p.sprite].height_m;
      const l=eclat(p.x,.65*taille,p.z,4.6,'#ffb343',.92*nuit,8);
      l.position.addScaledVector(right,.31);
      const support=items.find(a=>a.obj.position.x===p.x && a.obj.position.z===p.z)?.obj;
      if(support)attacher(l,support);
      const empreinte=solImage(halo,p.x,p.z,9,8,'#ffaf55',.67*nuit,true);
      sources.push({x:p.x,z:p.z,force:nuit});
      actions.push(()=>{l.visible=empreinte.visible=!state.combat});
    }
  }
  if(pompe) {
    const levier=items.find(a=>a.obj.userData.interaction?.id==='pompe')?.obj;
    const coffre=items.find(a=>a.obj.userData.interaction?.id==='caisse_sol')?.obj;
    if(levier){
      const {x,z}=levier.position;
      const eau=solImage(motif(192,96,g=>{
        for(let i=0;i<32;i++)lavis(g,96+r()*100-50,48+r()*45-21,24,16,'#466164c9');
        for(let i=0;i<72;i++){g.fillStyle='#bad3cb6e';g.fillRect(30+r()*130,26+r()*44,2+r()*9,1)}
      }),x-.35,z+.48,3.8,2.35,'#b3dae4',.88);
      const jet=image(motif(80,144,g=>{
        g.fillStyle='#a5d6e5';g.beginPath();g.ellipse(39,112,30,10,0,0,7);g.fill();
        g.fillStyle='#fffcec';g.fillRect(36,12,5,100);
        g.fillStyle='#b8e3f0';g.fillRect(41,28,5,79);
      }),x,.73,z,.32,.49);
      const stock=image(motif(84,105,bidon),x+1,.32,z-.16,.48,.6);
      actions.push((q,t)=>{
        eau.visible=jet.visible=q.eau && levier.visible;
        stock.visible=q.marche;stock.renderOrder=levier.renderOrder+.1;
        jet.position.copy(levier.position).addScaledVector(right,-.13);jet.position.y=.73;
        jet.renderOrder=levier.renderOrder+.2;jet.material.opacity=.8+.17*Math.sin(10*t);
      });
    }
    if(coffre){
      const {x,z}=coffre.position;
      const charge=image(motif(84,105,bidon),x,.88,z,.47,.59);
      const vide=image(motif(160,80,(g,a,b)=>{
        g.fillStyle='#311f15';g.fillRect(0,0,a,b);g.fillStyle='#8c6847';g.fillRect(4,4,a-8,b-8);
        g.fillStyle='#392017';g.fillRect(8,38,144,6);g.fillRect(76,4,8,72);
      }),x,.68,z+.09,.84,.42);
      const reflet=solImage(halo,x,z,2.6,2.6,'#ffda82',.25,true);
      actions.push(q=>{
        charge.visible=reflet.visible=q.caisse && coffre.visible;
        vide.visible=q.reprise&&coffre.visible;
        charge.renderOrder=coffre.renderOrder+.1;vide.renderOrder=coffre.renderOrder-.1;
      });
    }
  }
  if(loc.id==='dusk_q2'){
    const sacs=loc.props.find(p=>p.sprite==='sandbags' && p.x===44.5);
    if(sacs){
      const texture=motif(84,105,bidon);
      for(let i=0;i<4;i++){
        const charge=image(texture,sacs.x-.91+.5*i,.34,sacs.z+.44,.43,.57,9);
        const tas=items.find(a=>a.obj.position.x===sacs.x&&a.obj.position.z===sacs.z);
        actions.push(q=>{
          charge.visible=i<q.livraison;
          if(tas)charge.renderOrder=tas.obj.renderOrder+.12;
        });
      }
    }
  }
  let paquet;
  if(asia) {
    // Réverbération sur les dalles, lignes de lanternes suspendues aux halles.
    const rouge=motif(120,182,lanterne);
    const reflet=motif(128,256,g=>{
      lavis(g,64,100,64,120,'#ffc58666');
      for(let j=0;j<90;j++){g.fillStyle=j%3?'#ffc2705b':'#ffc7972d';g.fillRect(24+r()*54,30+r()*183,3+r()*27,1+r()*3)}
    });
    for(const [x,z] of [[12,26],[20,26],[28,26]]){
      const b=batiments.find(o=>o.userData.buildingId==='ag_halle'+((x-12)/8));
      const points=[];
      for(let i=0;i<=24;i++)points.push([x+i/3,3.25-.52*Math.sin(i*Math.PI/24),z]);
      const corde=fil(points,'#31151a');attacher(corde,b);
      for(const j of [1,4,7]){
        const X=x+j,Y=3-.52*Math.sin(j*Math.PI/8);
        const l=image(rouge,X,Y,z,.57,.88);
        const haloL=eclat(X,Y,z,3.3,'#fd5616',.81,10);
        attacher(l,b,.31);attacher(haloL,b,.32);
        const p=solImage(reflet,X,z+1.6,2.7,5.4,'#ff7737',.65,true);
        sources.push({x:X,z,force:.82});
        actions.push((q,t)=>{l.material.rotation=.04*Math.sin(t*1.35+j);p.material.opacity=.6+.06*Math.sin(t*1.8+X)});
      }
    }
    for(const [x,z] of [[19.4,33.6],[27.6,33.8]]){
      const signal=image(motif(64,220,(g,a,b)=>{
        g.fillStyle='#201b21';g.fillRect(17,0,31,b);
        for(let i=0;i<6;i++){
          g.fillStyle='#c39847';g.fillRect(22,67+i*25,21,11);
        }
        g.fillStyle='#45362c';g.fillRect(2,0,60,67);g.fillStyle='#15161a';g.fillRect(6,5,52,54);
        g.fillStyle='white';g.beginPath();g.arc(32,32,21,0,7);g.fill();
      }),x+.65,1.08,z+.34,.53,1.92,9000);
      const feu=eclat(x+.65,1.84,z+.34,3,'#ff4728',.8,9001);
      const flaque=solImage(reflet,x+.6,z+.85,2.3,3.3,'#f96141',.65,true);
      actions.push(q=>{
        const color=q.tarif?'#ff6439':'#8de6b0';
        feu.material.color.set(color);flaque.material.color.set(color);signal.material.color.set(color);
      });
    }
    const tarif=image(enseigne('20 CR'),29.36,1.12,34,2,.61,9002);
    let actuel;
    actions.push(q=>{
      if(q.tarif===actuel)return;
      actuel=q.tarif;
      const t=tarif.material.map, c=t.image;
      panneau(c.getContext('2d'),c.width,c.height,actuel?actuel+' CR':'LIBRE',actuel?'#ffcf84':'#94fac5','#201c1c');
      t.needsUpdate=true;
    });
    paquet=image(motif(120,90,colis),0,0,0,.52,.39);
  }
  // Ombres de contact regroupées en une passe, indépendantes du tri des silhouettes.

  const nombre=128;
  const geometrie=new THREE.PlaneGeometry(1,1);geometrie.rotateX(-Math.PI/2);
  const ombres=ajouter(new THREE.InstancedMesh(geometrie,new THREE.MeshBasicMaterial({
    map:flou,color:'#130e17',transparent:true,opacity:.73,depthWrite:false
  }),nombre));
  ombres.frustumCulled=false;ombres.renderOrder=.6;
  const matrix=new THREE.Matrix4();
  const teinte=new THREE.Color();
  const base=new THREE.Color(light.actor||'#ffffff');
  const chaud=new THREE.Color(1,.51,.22),frais=new THREE.Color(.42,.81,1);
  // Réactions visuelles pilotées par la dernière attaque résolue.
  let attaque,instant,impact,sangle;
  function actualiser(t,personnes) {
    const combat=state.combat;
    if(!combat)attaque=null;
    if(combat?.dernier && combat.dernier!==attaque) {
      attaque=combat.dernier; instant=t;
      const origine=combat.units.find(u=>u.id===attaque.auteur);
      if(origine && attaque.type==='tir' && t){
        if(!impact)impact=eclat(0,0,0,1.8,'#ffb35a',0,80001);
        impact.position.set(origine.x,1.1,origine.z);
      }
    }
    const age=attaque?t-instant:Infinity;
    if(impact){
      impact.visible=!!(combat && attaque?.type==='tir' && t && age>=0 && age<.16);
      if(impact.visible)impact.material.opacity=.85*(1-age/.16);
    }
    if(combat?.prise){
      if(!sangle)sangle=fil([[0,0,0],[0,0,0],[0,0,0]],'#ffca73',80000);
      const prise=combat.units.find(u=>u.id===combat.prise.auteur);
      if(prise){
        const {x,z}=state.player,points=sangle.geometry.attributes.position;
        points.setXYZ(0,x,.9,z);points.setXYZ(1,(x+prise.x)/2,.77,(z+prise.z)/2);points.setXYZ(2,prise.x,.94,prise.z);
        points.needsUpdate=true;sangle.frustumCulled=false;
      }
    }
    if(sangle)sangle.visible=!!combat?.prise;
    const q=consequences(state);
    if(paquet)paquet.visible=false;
    for(const fn of actions)fn(q,t);
    let index=0;
    for(const s of personnes){
      if(!s.visible || !s.parent || s.userData.gabarit)continue;
      const p=s.position,u=s.userData,y=(u.hsol||0)+.023;
      if(index+1<nombre){
        matrix.makeScale(.87,1,.58).setPosition(p.x,y,p.z);
        ombres.setMatrixAt(index++,matrix);
        matrix.makeScale(dusk?1.57:1.16,1,dusk?.88:.58).setPosition(p.x-(dusk?.42:.14),y,p.z+.12);
        ombres.setMatrixAt(index++,matrix);
      }
      if(dusk||asia||dedans){
        teinte.copy(base);
        let k=0,bleu=false;
        for(const a of sources){
          const m=a.force/(1+((p.x-a.x)**2+(p.z-a.z)**2)*.24);
          if(m>k){k=m;bleu=a.bleu}
        }
        if(dedans)teinte.multiplyScalar(.84);
        if(asia)teinte.lerp(frais,.22);
        const rebond=bleu?frais:chaud;
        teinte.r+=rebond.r*k;teinte.g+=rebond.g*k;teinte.b+=rebond.b*k;
        if(u.npc&&state.npcs[u.npc]?.parole)teinte.multiplyScalar(1.22);
        if(t && combat && attaque?.touche && age>=0 && age<.26 && attaque.cible===(u.unit||u.actor==='player'&&'joueur')){
          const k=1-age/.26;teinte.r+=.65*k;teinte.b*=1-.39*k;teinte.g*=1-.39*k;
        }
        s.material.color.copy(teinte);
      }
      if(paquet&&u.npc==='ag_livreur'){
        paquet.visible=true;paquet.position.copy(p).addScaledVector(right,u.shown*.109);
        paquet.position.y+=.86;paquet.renderOrder=s.renderOrder+.25;
        paquet.material.rotation=s.material.rotation;
      }
    }
    ombres.count=index;ombres.instanceMatrix.needsUpdate=true;
  }
  return actualiser;
}
