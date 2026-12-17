import { QUESTS, progress, tracked } from '../data/quests.js';
import { esc, portrait } from './illustrations.js';

// Descriptifs conditionnels pour ne pas révéler une information encore inconnue.
const affaires={
  rappel: f=>['Pulse Plaza', f.rappel_pistes?'gen_pp_isaure':null,'Sans implant, Noor ne peut pas suivre le rythme imposé par le Feed.'],
  pompe: f=>['La Pompe',f.pompe_aide?'gen_mara':null, f.pompe_aide?'La pompe siffle à chaque coup de levier. Mara craint que le Service nous entende.':'Des traces de seaux remontent l’avenue.'],
  porte: f=>['Le Scellé',f.q_start&&!f.q_cric?'anselme':null, f.q_start?'La porte du laboratoire résiste à toutes les tentatives.':'L’atelier du Scellé pourrait abriter un témoin.'],
  benito: ()=>['La Pompe','anselme','Dans la boîte à gants, un carnet de livraison au nom d’Anselme.']
};
export function journalQuests(s, selected, extra='') {
  const active=tracked(s), quests=QUESTS.filter(q=>q.visible(s));
  const open=quests.filter(q=>!s.flags[q.end]), closed=quests.filter(q=>s.flags[q.end]);
  if(active) open.sort((a,b)=>Number(b===active)-Number(a===active));
  const q=quests.find(q=>q.id===selected)||active||closed[0];
  const info=x=>affaires[x.id]?.(s.flags)||[x.source,null,''];
  const row=x=>`<button class="dossier" data-quest="${x.id}" aria-pressed="${x===q}"><span class="surtitre">${esc(info(x)[0])}</span>
    <span>${esc(x.title)}${active===x&&x!==q?' ◆':''}</span></button>`;
  const list=open.map(row).join('')+(closed.length?`<details ${closed.includes(q)?'open':''}><summary>Affaires classées · ${closed.length}</summary>${closed.map(row).join('')}</details>`:'');
  if(!q) return '<section class="vide"><h2>Journal</h2><p>Aucune affaire en cours.</p>'+extra+'</section>';
  const [lieu,who,texte]=info(q), {steps,current,finished}=progress(q,s);
  const history=steps.filter(t=>s.flags[t.done]).map(t=>'<li>✓　'+esc(t.text)+'</li>').join('');
  return `<div class="journal"><div class="dossiers">${list}</div>
    <section class="affaire" aria-live="polite"><h2>${esc(q.title)}</h2>
    <div class="surtitre">${esc(lieu)}　//　${finished?'Terminée':q===active?'Suivie':'En cours'}</div>
    ${texte?'<p>'+esc(texte)+'</p>':''}
    ${current?`<div class="surtitre">//　Objectif</div><p class="objectif">${esc(current.text)}</p>`:''}
    ${!finished&&q!==active?'<button data-track="'+q.id+'" class="principal">Suivre cette quête</button>':''}
    ${history?'<ul>'+history+'</ul>':''}${extra}</section>
    ${who?portrait(who):''}</div>`;
}
