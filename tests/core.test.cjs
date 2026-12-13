/* Tests sans dépendances : node tests/core.test.cjs */
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
let checks=0;
const eq=(a,b,message)=>{assert.equal(a,b,message);checks++;};
function boot(store=new Map(),denied=false){
  const context={console,setInterval,clearInterval};
  context.window=context;
  context.matchMedia=()=>({matches:false});
  context.localStorage={getItem:k=>{if(denied)throw Error('blocked');return store.get(k)||null;},setItem:(k,v)=>{if(denied)throw Error('blocked');store.set(k,v);}};
  vm.createContext(context);
  for(const file of ['game-state.js','scenes.js',...Array.from({length:5},(_,i)=>`levels/level${i+1}.js`),'engine.js'])vm.runInContext(readFileSync(path.join(root,'js',file),'utf8'),context,{filename:file});
  return {PF:context.PF,store};
}
let {PF,store}=boot();
eq(PF.levels.length,5,'Cinq niveaux');
eq(PF.levels.reduce((n,l)=>n+l.steps.length,0),24,'Vingt-quatre défis');
eq(PF.State.start(5),false,'Verrouillage du boss');
eq(PF.State.start(1),true,'Mission initiale accessible');
eq(PF.State.advance(),false,'Pas de saut avant validation');
eq(PF.State.complete(),false,'Pas de validation anticipée de mission');
const expected=[['correct','correct','correct'],['lla','ula','gua','lla','ula','gua'],[['rs','ra','slaac','dad'],'correct','correct'],['correct','correct','correct','correct'],['correct',['addresses','routes','service'],'correct',{direction:'in',source:'echo',destination:'nova',protocol:'udp',port:'7777',action:'allow'},'correct','correct','correct','correct']];
for(const l of PF.levels){
  for(let i=0;i<l.steps.length;i++){
    const s=l.steps[i];
    eq(PF.Engine.isCorrect(s,expected[l.id-1][i]),true,`Bonne réponse ${l.id}/${i+1}`);
    if(s.type==='choice'){
      eq(s.choices.filter(([,key])=>PF.Engine.isCorrect(s,key)).length,1,'Une seule réponse correcte');
      for(const [,key] of s.choices)if(key!==s.answer){eq(PF.Engine.isCorrect(s,key),false,'Distracteur refusé');eq(typeof s.hints[key],'string','Explication du distracteur');}
    }
    if(s.type==='portal')eq(['lla','ula','gua'].filter(k=>PF.Engine.isCorrect(s,k)).length,1,'Un portail exact');
    if(s.scene){
      for(const solved of [false,true]){
        const svg=PF.Scene.render(s.scene,s.mode,solved);
        eq(svg.includes('<svg'),true,'Diagramme SVG présent');
        eq(svg.includes('undefined')||svg.includes('NaN'),false,'Diagramme sans valeur invalide');
      }
    }
  }
}
function permutations(xs){return xs.length?xs.flatMap((v,i)=>permutations(xs.filter((_,j)=>j!==i)).map(t=>[v,...t])):[[]];}
eq(permutations(['rs','ra','slaac','dad']).filter(v=>PF.Engine.isCorrect(PF.levels[2].steps[0],v)).length,1,'Une seule séquence valide parmi 24');
const keys=['addresses','routes','service','nat'];
eq(Array.from({length:16},(_,mask)=>keys.filter((_,i)=>mask&(1<<i))).filter(v=>PF.Engine.isCorrect(PF.levels[4].steps[1],v)).length,1,'Une seule combinaison valide sur 16');
const fw=PF.levels[4].steps[3];
let validRules=0;
for(const direction of ['in','out'])for(const source of ['echo','any'])for(const destination of ['nova','server'])for(const protocol of ['udp','tcp','all'])for(const port of ['7777','443','all'])for(const action of ['allow','deny'])if(PF.Engine.isCorrect(fw,{direction,source,destination,protocol,port,action}))validRules++;
eq(validRules,1,'Une seule règle valide parmi 144');
eq(PF.Engine.isCorrect(fw,{}),false,'Règle incomplète refusée');
eq(PF.Scene.render('identity','sequence',true,2).includes('M535 173H165'),true,'RA du routeur vers le PC');
eq(PF.Scene.render('nat','blocked',true).includes('PASSAGE AUTORISÉ'),false,'Diagnostic NAT ne répare pas encore la route');
PF.State.reset();
for(let id=1;id<=5;id++){
  eq(PF.State.start(id),true,`Mission ${id} accessible après déblocage`);
  const level=PF.levels[id-1];
  for(let step=0;step<level.steps.length;step++){
    eq(PF.State.correct(),100,'Première réussite : 100 points');
    const score=PF.State.score,xp=PF.State.xp;
    eq(PF.State.correct(),0,'Double clic sans double attribution');
    PF.State.wrong();eq(PF.State.score,score,'Pas de pénalité après validation');eq(PF.State.xp,xp,'XP stables après validation');
    if(id===3&&step===1){({PF,store}=boot(store));eq(PF.State.data.run.id,3,'Mission restaurée');eq(PF.State.data.run.step,1,'Étape restaurée');eq(PF.State.data.run.solved,true,'Réussite restaurée');}
    if(step<level.steps.length-1)eq(PF.State.advance(),true,'Passage au défi suivant');
  }
  eq(PF.State.complete().id,id,'Mission terminée');
  eq(PF.State.count,id,'Progression exacte');
}
eq(PF.State.score,2400,'Score maximum');eq(PF.State.xp,1700,'XP maximum');eq(PF.State.data.achievements.length,7,'Sept succès');
PF.State.start(1);PF.State.wrong();PF.State.correct();eq(PF.State.score,2400,'Rejouer moins bien ne dégrade pas le score');eq(PF.State.xp,1700,'Pas de cumul artificiel des XP');
({PF}=boot(store));eq(PF.State.count,5,'Cinq missions restaurées');eq(PF.State.score,2400,'Score restauré');
PF.State.reset();eq(PF.State.count,0,'Réinitialisation');eq(PF.State.score,0,'Score réinitialisé');eq(PF.State.xp,0,'XP réinitialisés');
PF.State.start(1);for(let i=0;i<8;i++)PF.State.wrong();eq(PF.State.correct(),40,'Plancher du score');eq(PF.State.score,40,'Points avec erreurs');
PF.State.start(1);eq(PF.State.correct(),60,'Amélioration du meilleur score par défi');eq(PF.State.score,100,'Meilleur score enregistré');eq(PF.State.xp,50,'XP attribués une seule fois');
const broken=boot(new Map([['pixelforge.ipv6.v1','{bad json']]));eq(broken.PF.State.count,0,'Sauvegarde endommagée tolérée');broken.PF.State.start(1);eq(broken.PF.State.storageOK,true,'Sauvegarde réparée');
const blocked=boot(new Map(),true);blocked.PF.State.start(1);blocked.PF.State.correct();eq(blocked.PF.State.score,100,'Jeu fonctionnel sans stockage');eq(blocked.PF.State.storageOK,false,'Indisponibilité signalée');
const html=readFileSync(path.join(root,'index.html'),'utf8');
for(const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)){if(!match[1].includes(':')){readFileSync(path.join(root,match[1]));checks++;}}
eq(/type="module"|https?:\/\//.test(html),false,'Page sans module ou ressource distante');
console.log(`${checks} vérifications réussies. 24 défis, 5 missions, 144 règles de pare-feu, 24 ordres possibles.\nScore parfait : 2400. XP : 1700. Sauvegarde, reprise, rejouabilité et absence de stockage validées.`);
