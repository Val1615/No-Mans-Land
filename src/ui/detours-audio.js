// Sons brefs générés localement. Un seul bus, coupé au départ ou au chargement.
export function bindDetoursAudio(game, music, volume) {
  let audio, bus;
  function couper(){
    bus?.disconnect();
    bus=null;
  }
  function note(hz,fin,duree,gain,type='sine',retard=0) {
    const t=audio.currentTime+retard;
    const o=audio.createOscillator(), g=audio.createGain();
    o.type=type;
    o.frequency.setValueAtTime(hz,t);
    o.frequency.exponentialRampToValueAtTime(fin,t+duree);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(gain,t+Math.min(.03,duree/4));
    g.gain.exponentialRampToValueAtTime(.0001,t+duree);
    o.connect(g).connect(bus);
    o.start(t); o.stop(t+duree);
    o.onended=()=>{o.disconnect();g.disconnect();};
  }
  music.addEventListener('volumechange',()=>{if(music.muted)couper();});
  game.on(e=>{
    if(['restore','transition','combat_fin'].includes(e.type)) couper();
    const verrou=e.type==='combat_fin' && game.state.combat?.phares;
    if(!verrou && !['moteur','phares','annonce_marche'].includes(e.type))return;
    if(music.muted||!volume()||!globalThis.AudioContext)return;
    audio??=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    couper();
    bus=audio.createGain();
    bus.gain.value=Math.min(1,volume()/100);
    bus.connect(audio.destination);
    if(verrou){
      note(640,90,.08,.14,'triangle');
      note(310,70,.12,.19,'triangle',.13);
    }else if(e.type==='annonce_marche'){
      note(640,640,.22,.11);note(480,480,.31,.1,'sine',.21);
    }else{
      const k=e.type==='phares'?1.5:1;
      for(let i=0;i<18;i++)note((49+i)*k,(54+i)*k,.24,.055+i*.004,'triangle',i*.085);
    }
  });
}
