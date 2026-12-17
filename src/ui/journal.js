import { QUESTS, progress, tracked } from '../data/quests.js';

export function journalQuests(s) {
  const active = tracked(s);
  const quests = QUESTS.filter(q => q.visible(s));
  const sections = quests.map(q => {
    const { current, steps, finished } = progress(q, s);
    const status = finished ? 'Terminée' : active === q ? 'Suivie' : 'En cours';
    const track = finished || active === q ? '' : '<button data-track="' + q.id + '">Suivre</button>';
    const history = steps.filter(st => st.done && s.flags[st.done]).map(st => '<li class="done"><span>[x] ' + st.text + '</span></li>').join('');
    const task = current ? '<li class="cur"><span>&gt; ' + current.text + '</span></li>' : '';
    return { finished, html: '<section class="quest-file"><div class="lbl">' + q.source + ' · ' + status + '</div><div class="quest-title">' +
      q.title + track + '</div><ul class="quest">' + task + history + '</ul></section>' };
  });
  const group = done => sections.filter(c => c.finished === done).map(c => c.html).join('');
  const done = group(true);
  return group(false) + (done ? '<details><summary>Affaires classées</summary>' + done + '</details>' : '');
}
