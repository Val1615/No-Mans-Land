import { visage } from './illustrations.js';
// Un échange = une ouverture. La mémoire locale disparaît à la fermeture ou à la restauration.
export function dialogueUI({ $, game, sprites, options }) {
  const panel = $('dialogue'), portrait = $('dlg-portrait'), line = $('dlg-text');
  const box = $('dlg-options'), log = $('dlg-log'), recall = $('dlg-recall');
  let session, key, timer, full, scroll = 0, version = 0;
  function reveal() {
    if (!timer) return false;
    clearInterval(timer); timer = null; line.textContent = full;
    return true;
  }
  function speak(text) {
    reveal(); full = text || ''; line.textContent = full;
    if (options()?.textMode !== 'defilant' || options().reduceMotion || !full) return;
    let i = 0; line.textContent = '';
    timer = setInterval(() => {
      i += 2; line.textContent = full.slice(0, i);
      if (i >= full.length) reveal();
    }, 16);
  }
  function record(who, text) {
    const row = document.createElement('p'), tag = document.createElement('b');
    tag.textContent = who; row.append(tag, document.createTextNode(text)); log.append(row);
    while (log.childElementCount > 60) log.firstChild.remove();
  }
  function history(open) {
    reveal();
    if (open) scroll = panel.scrollTop;
    log.hidden = !open; line.hidden = box.hidden = open;
    recall.textContent = open ? 'Reprendre' : 'Relire';
    recall.setAttribute('aria-expanded', String(open));
    if(open) log.scrollTop=log.scrollHeight;
    panel.scrollTop = open ? 0 : scroll;
  }
  recall.onclick = () => history(log.hidden);
  line.onclick = reveal;
  function back() {
    if (!log.hidden) history(false);
    else game.closeDialogue();
  }
  $('dlg-close').onclick = () => game.closeDialogue();
  function answer(o, stamp) {
    if (stamp !== version || session !== game.state.dialogue || !log.hidden || reveal()) return false;
    const r = game.choose(o.index);
    if (!r?.ok) return false;
    record('Vous', o.label);
    key = null;
    render();
    return true;
  }
  function render() {
    const n = game.currentNode(), d = game.state.dialogue;
    if (!n) {
      if (session) { reveal(); log.replaceChildren(); session = key = null; version++; }
      panel.hidden = true; return;
    }
    const next = JSON.stringify([d.tree, d.node, d.editorNode, n.text, n.options.map(o => [o.index, o.label])]);
    if (session === d && key === next) return;
    const fresh = session !== d;
    if (fresh) { session = d; log.replaceChildren(); }
    const stamp = ++version;
    key = next; panel.hidden = false; scroll = 0; history(false);
    const npc = n.npc, id = npc.portraitDe || npc.sprite;
    const file = npc.illustration || (npc.portrait !== false && id &&
      (sprites['portrait-' + id]?.file || (id.startsWith('gen_') ? 'generated' : 'reused') + '/portrait-' + id + '.webp'));
    const face = visage(id);
    $('dlg-face').hidden = !face;
    $('dlg-face').dataset.face = face;
    $('dlg-sac').textContent = n.options.some(o=>o.action?.startsWith('buy:')) ? 'Acheter' : 'Sac';
    portrait.hidden = !!face || !file;
    if (file && !face) {
      portrait.onerror = () => { portrait.hidden = true; };
      portrait.classList.toggle('object', !!npc.illustration);
      const url = './assets/' + file;
      if (portrait.getAttribute('src') !== url) portrait.src = url;
    } else portrait.removeAttribute('src');
    $('dlg-name').textContent = npc.name;
    $('dlg-place').textContent = game.location.name.split('·').pop().trim();
    record(npc.name, n.text); speak(n.text);
    box.replaceChildren();
    for (const [k, o] of n.options.entries()) {
      const b = document.createElement('button');
      b.dataset.index = o.index; b.dataset.n = k + 1;
      const tag = /^\[([^\]]+)\]\s*/.exec(o.label);
      if (tag) {
        const test = document.createElement('span'); test.className = 'ability';
        test.textContent = tag[0]; b.append(test);
      }
      b.append(document.createTextNode(o.label.slice(tag?.[0].length || 0)));
      b.onkeydown = e => {
        if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
        e.preventDefault();
        const all = box.children;
        all[(k + (e.key==='ArrowDown'?1:-1) + all.length) % all.length].focus();
      };
      b.onclick = () => answer(o, stamp);
      box.append(b);
    }
    panel.scrollTop = box.scrollTop = 0;
  }
  return { render, back, reveal, answer: o => answer(o, version), reading: () => !log.hidden };
}
