// Les illustrations sont des atlas sans texte. L'identité et les règles viennent des données.
export const esc = text => String(text ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const portraits = new Map([['gen_mara','mara'],['gen_pp_isaure','isaure'],['anselme','anselme'],['portraits-v2-0','rafael']]);
export const visage = id => portraits.get(id) || '';
export function portrait(id, fallback = '') {
  const who = visage(id);
  if (who) return '<span class="buste" data-face="'+who+'" aria-hidden="true"></span>';
  return fallback ? '<img class="portrait" src="'+esc(fallback)+'" alt="">' : '';
}
const objets = new Set(['fusil','pistolet','poignard','pince','rustine','water']);
export function objet(id, item) {
  if (objets.has(id)) return '<span class="objet" data-art="'+id+'" aria-hidden="true"></span>';
  if (item?.icon) return '<img class="objet" src="./assets/'+esc(item.icon)+'" alt="">';
  const lines = id === 'mains' ? 'M6 17v-6a2 2 0 0 1 4 0V6a2 2 0 0 1 4 0v3a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v5l-4 5H9l-6-6a2 2 0 0 1 3-2' :
    id === 'ration' ? 'M5 5h14v14H5z M5 8h14M5 16h14M10 12h4' : 'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4M12 11v10M8 5l9 4';
  return '<svg class="objet" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="'+lines+'"/></svg>';
}
