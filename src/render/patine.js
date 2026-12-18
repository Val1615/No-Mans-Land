// Dessin au sol en coordonnées du quartier. Aucun changement de la grille de jeu.
export function hasard(seed) {
  return () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296;
}

export function lavis(g,x,y,w,h,teinte,angle=0) {
  g.save();
  g.translate(x,y); g.rotate(angle); g.scale(w,h);
  const a=g.createRadialGradient(0,0,0,0,0,1);
  a.addColorStop(0,teinte); a.addColorStop(1,'transparent');
  g.fillStyle=a; g.fillRect(-1,-1,2,2);
  g.restore();
}

function trait(g,x,y,X,Y,color,width) {
  g.strokeStyle=color; g.lineWidth=width; g.beginPath();
  g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
}

function tapis(g,x,y,w,h) {
  g.save();g.translate(x,y);g.rotate(-.048);
  g.fillStyle='#281812a0';g.fillRect(.04,.04,w,h);
  g.fillStyle='#8c4232';g.fillRect(0,0,w,h);
  for(let i=0;i<5;i++){
    const t=.035+i*.047;
    g.strokeStyle=['#d39259','#472924','#e6b07a','#35272a','#b97855'][i];
    g.lineWidth=.039;g.strokeRect(t,t,w-2*t,h-2*t);
  }
  for(let j=.42;j<h-.25;j+=.36) for(let i=.42;i<w-.25;i+=.36){
    g.save();g.translate(i,j);g.rotate(Math.PI/4);
    g.fillStyle='#472f29';g.fillRect(-.116,-.116,.232,.232);
    g.fillStyle='#da9960';g.fillRect(-.056,-.056,.112,.112);g.restore();
  }
  for(let v=.04;v<w;v+=.052) trait(g,v,h,v+.04,h+.12,'#c1926a',.023);
  g.restore();
}

function asphalte(g,a,r) {
  // Deux traces de roues se déportent dans la poussière.
  const horizontal=a.w>a.d;
  g.save();g.translate(a.x,a.z);
  if(!horizontal) { g.translate(a.w,0);g.rotate(Math.PI/2); }
  const w=Math.max(a.w,a.d),h=Math.min(a.w,a.d);
  for(const z of [0,h]) {
    const grad=g.createLinearGradient(0,z-.9,0,z+.9);
    grad.addColorStop(0,'#97603200');grad.addColorStop(.5,'#b8834e8a');grad.addColorStop(1,'#97603200');
    g.fillStyle=grad;g.fillRect(0,z-.9,w,1.8);
    for(let i=0;i<w*12;i++) lavis(g,r()*w,z+r()-.5,r()+.18,.08+r()*.36,'#d7ad7260');
  }
  for(let i=0;i<w;i+=.115) {
    for(const offset of [-.87,.87]){
      const z=h*.52+offset+Math.sin(i*.22)*.46,alpha=.07+.18*r();
      trait(g,i,z,i+.05,z+.26,'rgba(24,18,17,'+alpha+')',.078);
    }
    if(i%4<1.6 && r()>.28)trait(g,i,h*.5,i+.12,h*.5,'#dfba7768',.06+r()*.07);
  }
  for(let i=.4;i<w;i+=2.1+r()*3) {
    let x=i,y=r()*h;
    for(let j=0;j<12;j++){
      const dx=x+r()*.42,dy=y+(r()-.47)*.76;
      trait(g,x,y,dx,dy,'#21191499',.046);trait(g,x,y+.05,dx,dy+.05,'#e1ba792e',.035);
      x=dx;y=dy;
    }
  }
  g.restore();
}

export function patiner(canvas,loc,sprites,heure) {
  const g=canvas?.getContext?.('2d');
  if(!g?.createLinearGradient)return;
  const {w,d}=loc.size, r=hasard(9424+loc.id.length);
  const jour=heure%24, interieur=loc.kind==='interior', dusk=/^dusk_q/.test(loc.id);
  const marche=loc.id==='steel_asia';
  if(!interieur&&!dusk&&!marche)return;
  g.save();g.scale(canvas.width/w,canvas.height/d);
  if(interieur){
    if(loc.id==='mara_in')tapis(g,.54,3.15,2.32,2.35);
    if(loc.id==='bar_in')tapis(g,2,2.3,4.2,1.78);
    for(let i=0;i<12;i++){
      g.lineWidth=.1;g.strokeStyle='rgba(12,9,15,'+(.23/(1+i*.7))+')';
      g.strokeRect(.05+i*.1,.05+i*.1,w-.1-i*.2,d-.1-i*.2);
    }
    for(const p of loc.props){
      const size=sprites[p.furn]?.footprint_m;
      if(size)lavis(g,p.x+size[0]/2,p.z+size[1]/2,size[0]*.91,size[1]*.92,'#160d0fcc');
    }
    for(let j=0;j<w*d*3;j++)lavis(g,r()*w,r()*d,.12+r()*.35,.035+r()*.11,'#1c120d26',r()*2);
  }
  if(dusk){
    for(const a of loc.ground.zones||[])if(a.kind==='asphalt')asphalte(g,a,r);
    for(let i=0;i<190;i++)lavis(g,w*r(),d*r(),1+r()*3,.25+r()*1.5,i%2?'#f8cb8418':'#401c1827',-.35);
    for(const b of loc.buildings){
      if(b.fond||b.w<2||b.d<2)continue;
      const x=b.x,z=b.z,W=b.w,D=b.d;
      // Ombre projetée à bord progressif, les avant-toits gardent une ombre de contact.
      const k=Math.max(0,Math.sin((jour-6)*Math.PI/12));
      const dx=Math.cos((jour-6)*Math.PI/12)*3.3-.9,dz=1.6+(1-k)*1.6;
      for(let i=0;i<7;i++){
        const a=.87+i*.042;
        g.fillStyle='rgba(35,21,31,'+(.038+.041*k)+')';
        g.beginPath();g.moveTo(x,z+D);g.lineTo(x+W,z+D);
        if(dx>0){g.lineTo(x+W,z);g.lineTo(x+W+dx*a,z+dz*a)}
        g.lineTo(x+W+dx*a,z+D+dz*a);g.lineTo(x+dx*a,z+D+dz*a);
        if(dx<=0){g.lineTo(x+dx*a,z+dz*a);g.lineTo(x,z)}
        g.closePath();g.fill();
      }
      for(let i=0;i<7;i++){
        const s=i*.095;
        g.fillStyle='#1b10151a';g.fillRect(x-s,z-s,W+2*s,D+2*s);
      }
    }
    for(let i=0;i<380;i++){
      const x=r()*w,z=r()*d;
      for(let j=0;j<8;j++){
        const px=x+r()*.85,pz=z+r()*.45,v=r()*.087+.024;
        g.fillStyle='#28191488';g.fillRect(px+.04,pz+.05,v,v);
        g.fillStyle=j%3?'#5c4531b0':'#e0c3979a';g.fillRect(px,pz,v,v*.8);
      }
    }
    for(const p of loc.props)if(p.sprite!=='bush') lavis(g,p.x,p.z,.8,.42,'#25151ae8');
  }
  if(marche){
    for(let x=0;x<w;x+=1.35)for(let y=26;y<d;y+=1.35){
      g.strokeStyle='#14121755';g.lineWidth=.042;g.strokeRect(x,y,1.35,1.35);
    }
    for(let i=0;i<48;i++){
      const x=r()*w,z=26+r()*10;
      lavis(g,x,z,.5+r()*2,.1+r()*.6,'#2833448a');
      for(let j=0;j<18;j++)trait(g,x+r()*.6,z+r()*.9,x+r()*1.2,z+r()*.8,'#e1b09c22',.022);
    }
    for(let x=17;x<31;x+=.62){
      if(x>22&&x<26)continue;
      trait(g,x,34.8,x+.28,34.3,'#e0a045cf',.26);
    }
    for(let i=0;i<280;i++){
      const x=12+r()*24,y=26+r()*9;
      trait(g,x,y,x+.05+r()*.1,y+r()*.09,i%2?'#f6ba5880':'#b95e4780',.062);
    }
  }
  g.restore();
}
