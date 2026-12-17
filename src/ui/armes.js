import { ARMES, ORDRE_ARMES, openingWeapon } from '../data/combat.js';
import { RACES, ATTRS } from '../data/character.js';
import { esc, portrait, objet } from './illustrations.js';

function fiche(s) {
  const c=s.character, p=s.player;
  const stats=c ? ATTRS.map(([id,n])=>'<span>'+esc(n)+' <b>'+c.attrs[id]+'</b></span>').join('') : '';
  return `<section class="survivant">${c?portrait(c.portrait,'./assets/portraits/'+c.portrait+'.webp'):''}
    <div><h2>${esc(c?.name || 'Voyageur')}</h2><p class="solde">${p.hp} / ${p.maxHp} PV <i>//</i> ${p.money} $ <i>//</i> ${p.credits || 0} cr</p>
    ${c?`<details><summary>${esc(RACES[c.race]?.name)} · ${c.ap} PA · ${c.implant?'Implant IO':'Sans implant'}</summary><div class="attributs">${stats}</div></details>`:''}</div></section>`;
}
function armeInfo(id,p,locked) {
  const a=ARMES[id], current=openingWeapon(p), auto=p.preferredWeapon!==current;
  const lines=[['Dégâts',a.degats.join('–')],['Coût',a.pa+' PA'],['Portée utile',a.type==='tir'?a.portee+' m':'Au contact']];
  if (a.chargeur) lines.push(['Chargeur', a.chargeur]);
  const rows=lines.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('');
  return `<dl>${rows}</dl>`+(locked ? '<p>Équipement verrouillé en combat.</p>' :
    `<button class="principal" data-equip="${id}" ${current===id&&!auto?'disabled':''}>${current===id&&!auto?'✓ Équipé':id==='mains'?'Combattre à mains nues':'Équiper'}</button>
    <button class="lien" data-equip="" aria-pressed="${auto}">${auto?'✓ ':''}Choix automatique</button>`);
}
export function inventory(s, items, selected, offers=[], merchant='') {
  const p=s.player, current=openingWeapon(p);
  const keys=Object.keys(p.inv).filter(k=>p.inv[k]>0);
  const ids=[...ORDRE_ARMES.filter(k=>keys.includes(k)), ...keys.filter(k=>!ORDRE_ARMES.includes(k)), 'mains'];
  const id=ids.includes(selected)?selected:ids.includes(current)&&current!=='mains'?current:ids[0];
  const name=k=>ARMES[k]?.nom || items[k]?.name || k;
  const list=ids.map(k=>`<button class="choix" data-item="${esc(k)}" aria-pressed="${k===id}">
     ${objet(k,items[k])}<span>${esc(name(k))}</span><small>${p.inv[k]>1?'×'+p.inv[k]:''}${k===current?' ✓':''}</small></button>`).join('');
  const buy=offers.map(o=>{
    const [,k,prix]=o.action.split(';')[0].split(':');
    return `<button class="choix" data-buy="${o.index}">${objet(k,items[k])}<span>${esc(o.label.replace(/\s*\(\d+ \$\)/,''))}</span><b>${esc(prix)} $</b></button>`;
  }).join('');
  const it=items[id];
  const objInfo=(it?.quest?'<p class="surtitre">Objet de quête</p>':'')+(it?.detail?'<p>'+esc(it.detail)+'</p>':'')+
    (it?.use?'<button data-use="'+esc(id)+'" class="principal">'+esc(it.use.verb || 'Utiliser')+'</button>':'');
  return `<div class="sac${buy?' commerce':''}">${fiche(s)}<section class="contenu"><h2>Objets</h2>${list}</section>
    <section class="inspection" aria-live="polite">${objet(id,it)}<h2>${esc(name(id))}</h2>
      ${ARMES[id]?armeInfo(id,p,s.combat||s.combatPending):objInfo}</section>
    ${buy?`<section class="ventes"><div class="surtitre">Acheter chez</div><h2>${esc(merchant)}</h2>${buy}</section>`:''}</div>`;
}
