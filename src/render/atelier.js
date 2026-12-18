// Motifs peints directement à la résolution de la texture, sans fichier à charger.
import { hasard, lavis } from './patine.js';

export function panneau(g,w,h,titre,teinte='#dbae6e',fond='#203330') {
  g.fillStyle='#261b17';g.fillRect(0,0,w,h);
  g.fillStyle=fond;g.fillRect(3,3,w-6,h-6);
  g.lineWidth=2;g.strokeStyle=teinte;g.strokeRect(7,7,w-14,h-14);
  g.fillStyle=teinte;g.font='bold '+Math.floor(h*.55)+'px Georgia, serif';
  g.textAlign='center';g.textBaseline='middle';g.fillText(titre,w/2,h*.54,w*.83);
  for(const x of [12,w-12])for(const y of [12,h-12]){
    g.fillStyle='#c48d52';g.beginPath();g.arc(x,y,2,0,7);g.fill();
  }
  user(g,w,h);
}
function user(g,w,h) {
  const r=hasard(602);
  for(let i=0;i<w*h/25;i++){
    g.fillStyle=i%2?'#ffe9a838':'#23130f45';
    g.fillRect(r()*w,r()*h,1+r()*4,1+r()*1.5);
  }
}
export function fenetre(g,w,h,bleu=false) {
  const ciel=g.createLinearGradient(0,0,0,h);
  ciel.addColorStop(0,bleu?'#486583':'#df9754');ciel.addColorStop(1,bleu?'#b8d5d9':'#ffe6b4');
  g.fillStyle=ciel;g.fillRect(0,0,w,h);
  g.fillStyle='#342521';
  for(let x=0;x<w;x+=w/3)g.fillRect(x,0,6,h);
  for(let y=0;y<h;y+=h/2)g.fillRect(0,y,w,5);
  for(let i=0;i<8;i++){
    g.fillStyle=i%2?'#433124e8':'#503723ee';g.fillRect(0,3+i*21,w,16);
    g.fillStyle='#936749';g.fillRect(0,3+i*21,w,2);
  }
  g.lineWidth=15;g.strokeStyle='#251919';g.strokeRect(0,0,w,h);
  g.lineWidth=3;g.strokeStyle='#9f7649';g.strokeRect(5,5,w-10,h-10);
  user(g,w,h);
}

export function plafonnier(g,w,h,froid) {
  g.scale(w/160,h/240);
  g.fillStyle='#241b17';g.fillRect(77,0,6,128);
  g.fillStyle='#120f0e';g.fillRect(61,1,38,10);g.fillRect(64,104,32,28);
  const a=g.createLinearGradient(22,0,135,0);
  for(const [x,c] of [[0,'#1f1b18'],[.32,'#967c54'],[.46,'#653f29'],[.82,'#251d18'],[1,'#94613a']])a.addColorStop(x,c);
  g.fillStyle=a;g.beginPath();g.moveTo(57,120);g.lineTo(103,120);
  g.lineTo(149,173);g.lineTo(11,173);g.fill();
  g.fillStyle='#120e0a';g.fillRect(9,173,142,7);
  g.fillStyle=froid?'#d8ffff':'#ffd797';g.beginPath();g.ellipse(80,181,64,7,0,0,7);g.fill();
  g.fillStyle='#fff9dc';g.beginPath();g.arc(80,183,16,0,7);g.fill();
  lavis(g,80,185,69,55,froid?'#daffffb0':'#ffb93dc7');
}

export function lanterne(g,w,h) {
  g.scale(w/120,h/182);g.fillStyle='#311c17';g.fillRect(57,0,6,28);
  g.fillStyle='#af381e';g.fillRect(55,136,9,39);
  g.fillStyle='#e6aa45';g.fillRect(51,146,17,5);
  const rad=g.createRadialGradient(58,85,5,60,78,66);
  for(const [x,c] of [[0,'#ffec93'],[.44,'#ff8028'],[.76,'#ef3014'],[1,'#6a0d0e']])rad.addColorStop(x,c);
  g.fillStyle=rad;g.beginPath();g.ellipse(60,79,51,59,0,0,7);g.fill();
  for(let i=-5;i<=5;i++){
    const dx=Math.sqrt(1-(i/6)**2)*50;g.fillStyle='#641e1385';g.fillRect(60-dx,79+10*i,2*dx,2);
  }
  for(const y of [17,130]){g.fillStyle='#45201b';g.fillRect(34,y,52,10);g.fillStyle='#f9b051';g.fillRect(35,y+2,49,2)}
  lavis(g,60,94,41,38,'#ffdc729f');
}

export function bidon(g,w,h) {
  g.scale(w/84,h/105);
  g.strokeStyle='#342219';g.lineWidth=9;g.strokeRect(24,7,43,20);
  g.strokeStyle='#cbb68b';g.lineWidth=4;g.strokeRect(22,6,43,20);
  g.fillStyle='#6b2e1a';g.fillRect(4,10,18,14);
  const a=g.createLinearGradient(0,24,76,80);
  ['#ddd1a9','#9d997a','#665c43','#4e4531'].forEach((v,i)=>a.addColorStop(i/3,v));
  g.fillStyle=a;g.fillRect(2,20,78,83);
  g.strokeStyle='#37241d';g.lineWidth=4;g.strokeRect(2,20,78,83);
  g.lineWidth=3;g.strokeStyle='#c5b88a';g.strokeRect(6,23,61,73);
  g.beginPath();g.moveTo(14,86);g.lineTo(56,44);g.moveTo(14,44);g.lineTo(56,86);g.stroke();
  g.fillStyle='#b14729';g.fillRect(1,28,69,10);
  g.fillStyle='#fff0c1';g.fillRect(9,24,4,16);g.fillRect(17,24,4,16);
  user(g,84,105);
}
export function colis(g,w,h) {
  const a=g.createLinearGradient(0,0,w,h);a.addColorStop(0,'#d0a578');a.addColorStop(1,'#64452d');
  g.fillStyle=a;g.fillRect(1,1,w-2,h-2);
  g.strokeStyle='#36251b';g.lineWidth=4;g.strokeRect(2,2,w-4,h-4);
  g.fillStyle='#412d23';g.fillRect(w*.25,0,6,h);g.fillRect(w*.74,0,6,h);g.fillRect(0,h*.36,w,5);
  g.fillStyle='#ede1c5';g.fillRect(w*.39,h*.48,w*.27,h*.29);user(g,w,h);
}

export function etagere(g,w,h) {
  const r=hasard(207);
  g.fillStyle='#211516';g.fillRect(0,0,w,h);
  for(let j=1;j<=3;j++){
    const y=h*j/3-9;
    for(let i=9;i<w-19;i+=17+r()*6){
      const t=19+r()*16;
      g.fillStyle=['#854231','#9c733e','#364e3f','#684137'][Math.floor(r()*4)];
      g.fillRect(i,y-t,13,t);g.fillRect(i+4,y-t-12,5,14);
      g.fillStyle='#eed298';g.fillRect(i+3,y-t-12,7,2);g.fillRect(i+1,y-17,11,11);
      g.fillStyle='#ffffff57';g.fillRect(i+2,y-t,2,t);
    }
    g.fillStyle='#855233';g.fillRect(0,y,w,8);g.fillStyle='#ce9763';g.fillRect(0,y,w,2);
  }
  user(g,w,h);
}
