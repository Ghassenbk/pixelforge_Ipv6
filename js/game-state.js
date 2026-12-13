/* Scripts classiques : fonctionne aussi directement depuis file://. */
'use strict';
window.PF = { levels: [], version: 1 };
(() => {
  const KEY = 'pixelforge.ipv6.v1';
  const fresh = () => ({ version: 1, name: 'NOVA', rewards: {}, completed: {}, achievements: [], run: null, settings: { sound: false, motion: !window.matchMedia('(prefers-reduced-motion: reduce)').matches } });
  const safeNumber = n => Number.isFinite(n) && n >= 0;
  let storageOK = true;
  function read() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (!raw || raw.version !== 1) return fresh();
      const s = fresh();
      if (typeof raw.name === 'string') s.name = raw.name.slice(0, 18) || 'NOVA';
      for (const [k,v] of Object.entries(raw.rewards || {})) {
        if (/^[1-5]-\d+$/.test(k) && v && safeNumber(v.points) && v.points <= 100 && v.xp === 50) s.rewards[k] = v;
      }
      for (let i = 1; i <= 5; i++) {
        const c = raw.completed?.[i];
        if (c && safeNumber(c.mistakes) && safeNumber(c.score) && (i === 1 || s.completed[i-1])) s.completed[i] = c;
      }
      s.achievements = Array.isArray(raw.achievements) ? raw.achievements.filter(x => ['first','portals','identity','multicast','guardian','perfect','master'].includes(x)) : [];
      if (typeof raw.settings?.sound === 'boolean') s.settings.sound = raw.settings.sound;
      if (typeof raw.settings?.motion === 'boolean') s.settings.motion = raw.settings.motion;
      const r = raw.run;
      if (r && Number.isInteger(r.id) && r.id >= 1 && r.id <= 5 && (r.id === 1 || s.completed[r.id-1]) && Number.isInteger(r.step) && r.step >= 0 && r.step < 12 && safeNumber(r.mistakes) && safeNumber(r.wrong) && safeNumber(r.points) && typeof r.solved === 'boolean') s.run = r;
      return s;
    } catch (_) { storageOK = false; return fresh(); }
  }
  let data = read();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); storageOK = true; } catch (_) { storageOK = false; } };
  PF.State = {
    get data() { return data; }, get storageOK() { return storageOK; }, save,
    get xp() { return Object.values(data.rewards).reduce((n,r)=>n+r.xp,0) + Object.keys(data.completed).length*100; },
    get score() { return Object.values(data.rewards).reduce((n,r)=>n+r.points,0); },
    get count() { return Object.keys(data.completed).length; },
    unlocked(id) { return id === 1 || !!data.completed[id-1]; },
    start(id) { if (!this.unlocked(id)) return false; data.run = {id,step:0,wrong:0,mistakes:0,points:0,solved:false}; save(); return true; },
    wrong() { const r = data.run; if (!r || r.solved) return; r.wrong++; r.mistakes++; save(); },
    correct() {
      const r=data.run; if (!r || r.solved) return 0;
      const points=Math.max(40,100-r.wrong*20), key=`${r.id}-${r.step}`;
      const previous=data.rewards[key]?.points || 0;
      if (points>previous) data.rewards[key]={points,xp:50};
      r.points+=points; r.solved=true; save(); return Math.max(0,points-previous);
    },
    advance() { const r=data.run; if (!r?.solved) return false; r.step++; r.solved=false; r.wrong=0; save(); return true; },
    complete() {
      const r=data.run; if (!r || !r.solved || r.step !== PF.levels[r.id-1].steps.length-1) return false;
      const previous=data.completed[r.id];
      if (!previous || r.points>previous.score) data.completed[r.id]={score:r.points,mistakes:r.mistakes};
      const award=id=>{if(!data.achievements.includes(id))data.achievements.push(id);};
      award(['first','portals','identity','multicast','guardian'][r.id-1]);
      if(r.mistakes===0)award('perfect');
      if(Object.keys(data.completed).length===5)award('master');
      const result={...r}; data.run=null; save(); return result;
    },
    reset() { const settings={...data.settings}; data=fresh(); data.settings=settings; save(); }
  };
})();
