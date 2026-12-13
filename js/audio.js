'use strict';
(() => {
  let context;
  PF.Audio = {
    play(kind='click') {
      if(!PF.State.data.settings.sound || document.hidden) return;
      try {
        context ||= new (window.AudioContext || window.webkitAudioContext)();
        if(context.state==='suspended') context.resume().catch(()=>{});
        const notes=kind==='success'?[523,659,784]:kind==='victory'?[392,523,659,784,1047]:kind==='error'?[180,140]:[600];
        notes.forEach((hz,i)=>{
          const o=context.createOscillator(),g=context.createGain(),t=context.currentTime+i*.09;
          o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.055,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+.19);
          o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+.2);
        });
      } catch (_) { /* Le jeu reste jouable sans Web Audio. */ }
    },
    suspend(){if(context?.state==='running')context.suspend().catch(()=>{});},
    resume(){if(context?.state==='suspended' && PF.State.data.settings.sound)context.resume().catch(()=>{});}
  };
})();
