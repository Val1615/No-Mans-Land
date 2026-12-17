import { ARMES, ORDRE_ARMES, openingWeapon } from '../data/combat.js';

// La fiche et le moteur emploient la même table. La portée de tir est la portée utile.
export function weaponPicker(s) {
  const available = ORDRE_ARMES.filter(id => s.player.inv[id] > 0);
  if (!available.length || s.combat) return '';
  const current = openingWeapon(s.player);
  const preferred = s.player.preferredWeapon === current;
  const rows = [...available, 'mains'].map(id => {
    const a = ARMES[id];
    const range = a.type === 'tir' ? a.portee + ' m utiles · chargeur ' + a.chargeur : 'au contact';
    return '<button data-equip="' + id + '" aria-pressed="' + (current === id) + '"><span>' +
      (current === id ? '✓ ' : '') + a.nom + '</span><span>' + a.pa + ' PA · ' +
      a.degats.join('–') + ' dégâts · ' + range + '</span></button>';
  });
  return '<section class="weapon-picker"><div class="lbl">Au prochain combat</div>' + rows.join('') +
    '<button data-equip="" aria-pressed="' + !preferred + '">Choix automatique' +
    (preferred ? '' : ' · actif') + '</button></section>';
}
