'use strict';
(() => {
  let route='home';
  function navigate(name){PF.Engine.stop();route=name;PF.UI[name]();document.getElementById('main')?.focus({preventScroll:true});}
  const actions={
    home:()=>navigate('home'),missions:()=>navigate('missions'),guide:()=>navigate('guide'),achievements:()=>navigate('achievements'),victory:()=>navigate('victory'),
    mission:el=>{const id=Number(el.dataset.id);if(!PF.State.unlocked(id))return;PF.Engine.stop();route='intro';PF.UI.intro(id);document.querySelector('.level-intro .primary')?.focus({preventScroll:true});},
    play:()=>{if(PF.State.data.run){route='game';PF.Engine.resume();}else if(PF.State.count===5)navigate('victory');else{PF.Engine.stop();route='intro';PF.UI.intro(Math.min(5,PF.State.count+1));}},
    start:el=>{route='game';PF.Engine.start(Number(el.dataset.id));},
    next:()=>PF.Engine.next(),pause:()=>PF.UI.pause(),info:()=>PF.UI.info(),animate:()=>PF.Engine.animate(),
    settings:()=>PF.UI.settings(),how:()=>PF.UI.how(),credits:()=>PF.UI.credits(),close:()=>PF.UI.close(),
    sound:()=>{PF.State.data.settings.sound=!PF.State.data.settings.sound;PF.State.save();document.querySelectorAll('[data-action="sound"]').forEach(el=>{el.innerHTML=PF.UI.icon(PF.State.data.settings.sound?'sound':'mute');el.setAttribute('aria-label',(PF.State.data.settings.sound?'Désactiver':'Activer')+' le son');el.title=el.getAttribute('aria-label');});PF.Audio.play();},
    'save-settings':()=>{PF.State.data.name=document.getElementById('player-name').value.trim().slice(0,18)||'NOVA';PF.State.data.settings.sound=document.getElementById('setting-sound').checked;PF.State.data.settings.motion=document.getElementById('setting-motion').checked;PF.State.save();PF.UI.close();PF.UI.motion();const player=document.querySelector('.player');if(player){player.querySelector('strong').textContent=PF.State.data.name;player.querySelector('.avatar').textContent=PF.State.data.name.charAt(0).toUpperCase();}document.querySelectorAll('[data-action="sound"]').forEach(el=>{el.innerHTML=PF.UI.icon(PF.State.data.settings.sound?'sound':'mute');el.setAttribute('aria-label',(PF.State.data.settings.sound?'Désactiver':'Activer')+' le son');});if(route==='home')PF.UI.home();PF.Audio.play();},
    'reset-confirm':()=>PF.UI.modal('Recommencer l’aventure ?',`<p>Cette action efface le score, les XP, les succès et la progression de <strong>PixelForge dans ce navigateur</strong>. Les préférences de son et d’animation sont conservées.</p><div class="button-row"><button class="btn" data-action="settings">Annuler</button><button class="btn danger" data-action="reset">Effacer et recommencer</button></div>`),
    reset:()=>{PF.Engine.stop();PF.State.reset();PF.UI.close();navigate('home');},
    leave:()=>{PF.UI.close();navigate('home');},
    'clear-order':()=>PF.Engine.clearOrder(),'check-order':()=>PF.Engine.checkOrder(),
    'select-packet':()=>{document.querySelector('.portal:not(:disabled)')?.focus();document.getElementById('announcer').textContent='Carte sélectionnée. Choisissez son portail.';}
  };
  document.addEventListener('click',e=>{const el=e.target.closest('button');if(!el||el.disabled)return;if(document.getElementById('modal').open&&!el.closest('#modal'))return;if(el.dataset.answer!==undefined)PF.Engine.answer(el.dataset.answer,el);else if(el.dataset.token)PF.Engine.token(el.dataset.token);else if(el.dataset.slot!==undefined)PF.Engine.removeToken(Number(el.dataset.slot));else if(el.dataset.action){if(!['sound','next','check-order'].includes(el.dataset.action))PF.Audio.play();actions[el.dataset.action]?.(el);}});
  document.addEventListener('submit',e=>{if(e.target.id==='checks-form'){e.preventDefault();PF.Engine.answer([...e.target.querySelectorAll('input:checked')].map(x=>x.value));}if(e.target.id==='firewall-form'){e.preventDefault();PF.Engine.answer(Object.fromEntries(new FormData(e.target)));}});
  document.addEventListener('dragstart',e=>{if(e.target.id==='packet-card'&&!PF.State.data.run?.solved){e.dataTransfer.setData('text/plain','pixelforge-packet');e.dataTransfer.effectAllowed='move';}});
  document.addEventListener('dragover',e=>{const p=e.target.closest('[data-portal]');if(p&&!p.disabled){e.preventDefault();e.dataTransfer.dropEffect='move';p.classList.add('drag-over');}});
  document.addEventListener('dragleave',e=>e.target.closest('[data-portal]')?.classList.remove('drag-over'));
  document.addEventListener('drop',e=>{const p=e.target.closest('[data-portal]');if(p&&!p.disabled){e.preventDefault();p.classList.remove('drag-over');if(e.dataTransfer.getData('text/plain')==='pixelforge-packet')PF.Engine.answer(p.dataset.portal,p);}});
  document.addEventListener('dragend',()=>document.querySelectorAll('.drag-over').forEach(e=>e.classList.remove('drag-over')));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&PF.Engine.active&&!document.getElementById('modal').open){e.preventDefault();PF.UI.pause();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)PF.Audio.suspend();else PF.Audio.resume();PF.UI.motion();});
  document.getElementById('modal').addEventListener('close',()=>PF.UI.onClose());
  PF.UI.home();
})();
