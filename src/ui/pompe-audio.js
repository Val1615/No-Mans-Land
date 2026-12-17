// Le résultat doit aussi rester compréhensible en mode muet ou si le navigateur refuse l'audio.
export function bindPumpAudio(game, music, volume) {
  let sound;
  function play(name) {
    sound?.pause();
    if (music.muted || !volume() || typeof Audio === 'undefined') return;
    sound = new Audio('./assets/audio/atelier/' + name + '.mp3');
    sound.volume = Math.min(1, Math.max(0, volume() / 100));
    sound.play().catch(() => {});
  }
  music.addEventListener('volumechange', () => { if (music.muted) sound?.pause(); });
  game.on(ev => {
    const f = game.state.flags;
    if (ev.type === 'dialogue_open' && ev.npc === 'pompe' && !f.pompe_pose && !f.pompe_rate) play('sifflement');
    if (ev.type === 'flag' && ev.flag === 'pompe_lente') play('gouttes');
    if (ev.type === 'flag' && (ev.flag === 'pompe_nette' || (ev.flag === 'pompe_pose' && f.pompe_marche))) play('debit');
    if (ev.type === 'restore' || ev.type === 'transition') sound?.pause();
  });
}
