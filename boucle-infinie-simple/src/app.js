/* Interface de Boucle Infinie, version simple */
const E=ENGINE,C=E.CARDS,T=TEXT,PAN=ART.PAN,U=-1;
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('boucle-simple-'+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem('boucle-simple-'+k,JSON.stringify(v));}catch(e){}}};
AI.setBook(BOOK);
/* le bot réfléchit dans un Worker ; repli sur le fil principal */
let WK=null,wid=0;const wcb={};
try{WK=new Worker(URL.createObjectURL(new Blob([document.getElementById('core').textContent+';AI.setBook(BOOK);const mem={};onmessage=e=>{const d=e.data;let r=null;try{r=AI.choose(d.S,d.lvl,mem[d.g]=mem[d.g]||{});}catch(x){r={err:String(x)};}postMessage({id:d.id,r});};'],{type:'text/javascript'})));WK.onmessage=e=>{const f=wcb[e.data.id];delete wcb[e.data.id];f&&f(e.data.r);};WK.onerror=()=>{WK=null;};}catch(e){WK=null;}
function think(o,cb){if(!WK){setTimeout(()=>cb(AI.choose(o.S,o.lvl,ui.mem)),0);return;}const id=++wid;wcb[id]=cb;WK.postMessage({id,g:gen,...o});}
/* ---------- les six verbes ---------- */
const PLACE=['','','Rang II : posez-la au 2e étage ou plus haut, au-dessus d’une carte.','Rang III : posez-la tout en haut, au-dessus d’une carte.'];
const VERBS={draw:['Piocher','de la pioche vers votre main'],play:['Jouer gratuitement','une carte de votre main sur une case vide, sans payer son coût, en plus de votre action. Les étages restent obligatoires'],playd:['Jouer depuis la défausse','pareil, avec n’importe quelle carte de la défausse commune'],move:['Déplacer','une de vos cartes vers une case voisine, sans tenir compte des étages ; si elle est occupée, les deux cartes échangent leurs places'],bounce:['Remonter','une de vos cartes en jeu revient dans votre main'],kill:['Détruire','une carte adverse part à la défausse : celle d’en face, ou celle de votre choix si la carte le dit']};
const CARD='<rect x="5.5" y="3" width="13" height="18" rx="2.2"/><path d="M12 7.5v8M9 12.8l3 3 3-3"/>';
const IP={draw:'<rect x="5.5" y="3" width="13" height="18" rx="2.2" fill="currentColor" fill-opacity=".28"/>',
discard:'<g fill="currentColor" fill-opacity=".3" stroke-width="1.9"><path d="M10.6 3.2L5 4.2a1.8 1.8 0 00-1.5 2.1l2 12.6a1.8 1.8 0 002.1 1.5l2.2-.4 1.3-4.1-2.7-3 2.6-3.4-1.9-2.8z"/><path d="M14.6 3.6l4.4.8a1.8 1.8 0 011.5 2.1l-2 12.6a1.8 1.8 0 01-2.1 1.5l-3-.5 1.4-4.2-2.6-2.9 2.6-3.5-1.8-2.7z"/></g>',
move:'<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',bounce:'<path d="M7 20h7a5 5 0 000-10H5M9 6l-4 4 4 4"/>',play:CARD,
kill:'<circle cx="12" cy="12" r="7.6"/><path d="M12 1.6v5M12 17.4v5M1.6 12h5M17.4 12h5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>'};
IP.playd='<g stroke="var(--discard)" transform="translate(-2 1.5) scale(.86)">'+IP.discard+'</g><g transform="translate(12 0)"><rect x="4" y="1" width="16" height="21" rx="3" fill="#0e0a1f" stroke="none"/>'+CARD+'</g>';IP.back=IP.bounce;
/* détruire : viseur ; au choix : viseur avec étoile */
IP.killc=IP.kill.replace(/<circle cx="12" cy="12" r="1.6".*$/,'<path d="M12 8.2l1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4z" fill="currentColor" stroke-width=".8"/>');
const COL={back:'bounce',playd:'play',killc:'kill'},wide={playd:1};
const icon=(o,cls='')=>`<svg class="ic k-${COL[o]||o} ${wide[o]?'wide':''} ${cls}" viewBox="0 0 ${wide[o]?34:24} 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[o]}</svg>`;
const ribbon=c=>`<span class="rib">${c.w?icon(c.w.e,c.w.opp?'opm':'')+'<span class="ar">▶</span>':'<span class="ar">✦</span>'}${icon(c.do.o)}${c.do.n>1?`<small class="k-draw">${c.do.n}</small>`:''}</span>`;
const artOf=i=>ART.svg(C[i].id,C[i].pan);
const RN=['','I','II','III'],rang=i=>`<span class="rg r${C[i].r}" aria-label="Rang ${C[i].r}">${RN[C[i].r]}</span>`,costHtml=i=>{const n=E.cost(i);return n?`<span class="cost"><span>${icon('discard').repeat(n)}</span></span>`:'';};
const cardHtml=(i,o={})=>`<button class="card ${o.cls||''}" style="--pc:${PAN[C[i].pan].a}" data-c="${i}" aria-label="${esc(T.full(C[i]))}">${artOf(i)}${rang(i)}${o.cost?costHtml(i):''}<span class="nm">${esc(C[i].n)}</span>${ribbon(C[i])}${o.badge?`<span class="badge">${o.badge}</span>`:''}</button>`;
const rich=t=>esc(t).replace(/(gratuitement une carte de la défausse|jouez gratuitement|joue gratuitement|jouez)|(piochez|piocher)|(déplacez)|(remontez-la|remontez)|(détruisez|détruit)/g,(m,a,b,c,d)=>`<b class="k-${a?'play':b?'draw':c?'move':d?'bounce':'kill'}">${m}</b>`);
/* la roue : les trois pièces d'une boucle */
const ROUE=[['play','move'],['move','bounce'],['bounce','play']],role=i=>i<0||!C[i].w||C[i].w.opp||C[i].w.self?-1:ROUE.findIndex(r=>r[0]===C[i].w.e&&r[1]===C[i].do.o);
const roue=b=>{const on=new Set(b.map(role));return `<span class="roue" aria-label="Pièces de la roue en jeu : ${[0,1,2].filter(k=>on.has(k)).length} sur 3">${ROUE.map((r,k)=>`<i class="${on.has(k)?'on':''}">${icon(r[0])}<em>▸</em>${icon(r[1])}</i>`).join('')}</span>`;};
/* ---------- état ---------- */
let S=null,gen=0,ui={sheet:null},undo=[];
const NET={mode:'solo',me:0,code:null,peer:null,conn:null,host:null,status:'',err:'',names:['Vous','Oracle']};
const LVN=['Novice','Initié','Oracle'];
let toastT;function toast(t,ms){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,ms||2600);}
const nm=i=>i>=0?C[i].n:'une carte';
let AC=null;const NOTE={draw:0,play:4,move:7,bounce:9,kill:-5};
function snd(k,up=0){if(store.get('mute',false))return;try{AC=AC||new(window.AudioContext||webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type='triangle';o.frequency.value=330*Math.pow(2,((NOTE[k]||0)+up)/12);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.13,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.35);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+.36);}catch(e){}}
/* ---------- coups ---------- */
function runMove(m,pid){
  if(!S||S.win!=null||S.cur!==pid)return'Ce n’est pas votre tour.';
  const ok=E.legal(S).find(x=>x.a===m.a&&x.c===m.c&&x.p===m.p&&x.i===m.i);if(!ok)return'Coup impossible.';
  const snap=E.clone(S),turn=S.turn,n0=S.log.length;E.apply(S,ok);const nl=S.log.slice(n0),up=S.trace.length;let q=0;
  nl.forEach(l=>{const k=l.k==='place'?'play':l.k;if(NOTE[k]!=null)setTimeout(()=>snd(k,Math.min(12,up)),q++*110);if(l.k==='loop')[0,4,7,12,16,19].forEach((n,i)=>setTimeout(()=>snd('draw',n),i*110));});
  if(nl.some(l=>l.k==='fin'))toast('La pioche est vide : dernier tour !',3500);
  if(S.turn!==turn||nl.some(l=>l.k==='draw'))undo=[];else undo.push(snap);
  if(ui.pz!=null&&S.turn!==turn&&S.win==null)ui.fail=true;return null;}
const single=s=>{if(s.ph!=='chain')return null;const L=E.legal(s).filter(m=>m.a==='res');return L.length===1?L[0]:null;}; // un seul effet possible : on l'ouvre directement
function doUndo(pid){if(!undo.length||S.cur!==pid)return;let s=undo.pop();while((single(s)||s.hold!=null)&&undo.length)s=undo.pop();S=s;ui.sel=null;changed(1);}
function act(m){ui.sel=null;
  if(NET.mode==='guest'){if(NET.host&&NET.host.open)NET.host.send({t:'m',m});else toast('Connexion perdue avec l’hôte.');return;}
  const e=runMove(m,viewer());if(e){toast(e);return;}changed();}
const viewer=()=>NET.mode==='local'?S.cur:NET.me;
let botT=null;
const shut=()=>{if(!ui.sheet||ui.sheet.k!=='fb')ui.sheet=null;};
function changed(noauto){let n=0;if(!noauto&&!(NET.mode==="solo"&&S.cur!==NET.me))while(S.win==null&&single(S)&&n++<2)if(runMove(single(S),S.cur))break;
  shut();render();broadcast();if(S.win!=null){onEnd();return;}if(NET.mode==='solo'&&ui.pz==null&&S.cur!==NET.me)botStep();if(NET.mode!=='guest')save();}
function botStep(){clearTimeout(botT);const g=gen;botT=setTimeout(()=>{if(g!==gen||!S||S.win!=null||S.cur===NET.me)return;const ref=S;think({S,lvl:NET.lvl},m=>{if(g!==gen||S!==ref||S.win!=null||S.cur===NET.me)return;if(runMove(m,S.cur))runMove(E.legal(S)[0],S.cur);changed();});},S.ph==='main'?900:S.ph==="hold"?650:750);}
/* ---------- parties ---------- */
function reset(){gen++;clearTimeout(botT);undo=[];ui={sheet:null,mem:{},pz:null};}
function newSolo(lvl){reset();closeNet();NET.mode='solo';NET.lvl=lvl;NET.me=Math.random()<.5?0:1;NET.names=[];NET.names[NET.me]=myName()||'Vous';NET.names[1-NET.me]=LVN[lvl];S=E.newGame(Math.random()*2**31|0);changed();if(NET.me===1)toast(LVN[lvl]+' commence.');}
function newLocal(){reset();closeNet();NET.mode='local';NET.names=['Joueur 1','Joueur 2'];S=E.newGame(Math.random()*2**31|0);ui.cover=0;changed();}
function startPuzzle(i){const p=PUZZLES[i];reset();closeNet();NET.mode='solo';NET.lvl=0;NET.me=0;NET.names=['Vous','Énigme '+(i+1)];S=E.newGame(i+1);S.p=[{b:p.b.slice(),h:p.h.slice()},{b:Array(9).fill(-2),h:[]}];S.d=p.d.slice();const u=new Set([...p.b,...p.h,...p.d]);S.deck=[...Array(E.N).keys()].filter(c=>!u.has(c)).sort((a,b)=>(a*7919+i)%97-(b*7919+i)%97);S.log=[];ui.pz=i;changed();}
function save(){if(NET.mode==='solo'&&ui.pz==null&&S&&S.win==null)store.set('save',{S,lvl:NET.lvl,me:NET.me,names:NET.names,v:E.VERSION});}
function resume(){const s=store.get('save');if(!s||s.v!==E.VERSION)return;reset();NET.mode='solo';NET.lvl=s.lvl;NET.me=s.me;NET.names=s.names;S=s.S;changed();}
const myName=()=>store.get('name','');
function quit(){reset();closeNet();S=null;NET.mode='solo';render();}
function onEnd(){
  if(ui.ended)return;ui.ended=true;clearTimeout(botT);
  if(NET.mode==='solo'&&ui.pz==null){store.set('save',null);const st=store.get('stats',{}),q=st[NET.lvl]=st[NET.lvl]||[0,0];q[S.win===NET.me?0:1]++;store.set('stats',st);}
  if(ui.pz!=null&&S.win===0){const d=store.get('pz',{});d[ui.pz]=1;store.set('pz',d);}
  sendGame();render();}
const FORM={action:'https://docs.google.com/forms/d/e/1FAIpQLSefkUPeCIZba-5x42CTYerjVR5bwCQd6EMdini0qW-qYxzghA/formResponse',e:{jeu:'entry.1920235885',version:'entry.157449768',pseudo:'entry.819056228',type:'entry.863097991',commentaire:'entry.1290281517',contexte:'entry.822375313'},types:['Bug','Interface','Règle ou équilibrage','Erreur sur le matériel','Autre']};
const GAMES={action:'https://docs.google.com/forms/d/e/1FAIpQLScd9r26LJ8K5S16NX7Ja17Zr3qmZal2Xl3HWK-tQpsu0ulD7g/formResponse',e:{jeu:'entry.1143671763',version:'entry.2076394480',partie:'entry.1756075576'}};
const LIVE=/github\.io$/.test(location.hostname);
function sendGame(){if(!LIVE||NET.mode==='guest'||ui.pz!=null)return;const b=new FormData();b.set(GAMES.e.jeu,'Boucle Infinie');b.set(GAMES.e.version,E.VERSION);b.set(GAMES.e.partie,JSON.stringify({mode:NET.mode,lvl:NET.lvl,humain:NET.mode==='solo'?S.win===NET.me:null,tours:S.turn,fin:S.how,score:S.score||null,pioche:S.deck.length,boucle:[...new Set(S.cycle||[])].map(i=>C[i].id),detruites:S.log.filter(l=>l.k==='kill').length,joues:S.log.filter(l=>l.k==='place').map(l=>[l.p,C[l.c].id,l.free])}));fetch(GAMES.action,{method:'POST',mode:'no-cors',body:b}).catch(()=>{});}
const PEER_URL='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const INVITE=((location.hash.match(/j([A-Z0-9]{5})/i)||[])[1]||'').toUpperCase(),TBC=/bctest/.test(location.hash);
const loadPeer=()=>window.Peer?Promise.resolve(window.Peer):new Promise((r,j)=>{const s=document.createElement('script');s.src=PEER_URL;s.onload=()=>window.Peer?r(window.Peer):j();s.onerror=j;document.head.appendChild(s);});
function closeNet(){try{NET.peer&&NET.peer.destroy();}catch(e){}Object.assign(NET,{peer:null,conn:null,host:null,code:null,status:'',err:''});}
function fakeConn(bc,me,to){const h={};bc.addEventListener('message',e=>{if(e.data.to===me&&h.data)h.data(e.data.d);});return{open:true,send:d=>bc.postMessage({to,d}),on:(k,f)=>h[k]=f};}
async function hostGame(){reset();closeNet();S=null;NET.mode='host';NET.me=0;const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';NET.code=[...Array(5)].map(()=>A[Math.random()*A.length|0]).join('');NET.status='Ouverture…';render();
  const got=c=>{if(NET.conn&&NET.conn.open&&NET.conn!==c&&S){}NET.conn=c;c.on('data',m=>{if(!m)return;if(m.t==='hello'){NET.names=[myName()||'Hôte',String(m.name||'Invité').slice(0,18)];if(!S){S=E.newGame(Math.random()*2**31|0);}changed();}else if(m.t==='m'&&S){const e=runMove(m.m,1);if(e)c.send({t:'err',e});else changed();}else if(m.t==='undo'&&S)doUndo(1);else if(m.t==='again'&&S&&S.win!=null){again();}});c.on('close',()=>{toast('L’adversaire s’est déconnecté. Il peut revenir avec le même code.');});};
  if(TBC){NET.code='TESTT';const bc=new BroadcastChannel('boucle-simple');NET.peer={destroy(){bc.close();}};got(fakeConn(bc,'h','g'));NET.status='ready';render();return;}
  let Peer;try{Peer=await loadPeer();}catch(e){NET.err='La connexion n’a pas pu se charger.';render();return;}
  const p=NET.peer=new Peer('boucles-'+NET.code.toLowerCase(),{debug:0});p.on('open',()=>{NET.status='ready';render();});p.on('connection',got);p.on('error',e=>{NET.err='Connexion impossible ('+(e&&e.type)+').';if(!S)render();});}
async function joinGame(code){reset();closeNet();S=null;NET.mode='guest';NET.me=1;NET.code=code.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);NET.status='Connexion…';render();
  const data=m=>{if(m.t==='s'){const was=S&&S.win!=null;S=m.S;NET.names=m.names;ui.canUndo=m.u;shut();if(S.win==null)ui.ended=false;render();if(S.win!=null)onEnd();}else if(m.t==='err')toast(m.e);};
  const open=c=>{NET.host=c;c.send({t:'hello',name:myName()});};
  if(TBC){const bc=new BroadcastChannel('boucle-simple'),c=fakeConn(bc,'g','h');NET.peer={destroy(){bc.close();}};c.on('data',data);open(c);return;}
  let Peer;try{Peer=await loadPeer();}catch(e){NET.err='La connexion n’a pas pu se charger.';render();return;}
  const p=NET.peer=new Peer({debug:0});p.on('error',e=>{NET.err=e&&e.type==='peer-unavailable'?'Aucune partie avec ce code.':'Connexion impossible.';render();});p.on('open',()=>{const c=p.connect('boucles-'+NET.code.toLowerCase(),{reliable:true,serialization:'json'});c.on('open',()=>open(c));c.on('data',data);c.on('close',()=>toast('Connexion perdue avec l’hôte.'));});}
function broadcast(){if(NET.mode!=='host'||!NET.conn||!S)return;const X=E.clone(S);X.deck=X.deck.map(()=>U);X.hist=[];X.p[0].h=X.p[0].h.map(()=>U);X.log=X.log.map(l=>l.p===0&&l.k==='draw'?{...l,cs:l.cs.map(()=>U)}:l);X.rng=0;try{NET.conn.send({t:'s',S:X,names:NET.names,u:undo.length>0});}catch(e){}}
function again(){if(NET.mode==='guest'){NET.host.send({t:'again'});return;}if(ui.pz!=null)return startPuzzle(ui.pz);if(NET.mode==='solo')return newSolo(NET.lvl);if(NET.mode==='local')return newLocal();const n=NET.names;gen++;undo=[];ui={sheet:null,mem:{},pz:null};S=E.newGame(Math.random()*2**31|0);S.cur=0;NET.names=n;changed();}
function rects(){const r={};document.querySelectorAll('.game [data-c]').forEach(e=>{const b=e.getBoundingClientRect();if(b.width)r[e.dataset.c]=b;});return r;}
/* pioche animée : un dos de carte part de la pioche vers la main (ou vers la défausse) de celui qui pioche */
function flyDraws(nl){const skip=new Set(),dk=$('.deck .bks');if(!dk||matchMedia('(prefers-reduced-motion: reduce)').matches)return skip;
  const a=dk.getBoundingClientRect(),v=viewer(),W=innerWidth;let q=0;
  nl.forEach(l=>{if(l.k!=='draw')return;l.cs.forEach(c=>{const mine=l.k==='draw'&&l.p===v,t=l.k==='mill'?$('.disc .top'):mine?document.querySelector(`.hand [data-c="${c}"]`):$('.oh');if(!t||q>9)return;
    const b=t.getBoundingClientRect(),d=q++*150,w=mine?b.width:a.width*(l.k==='mill'?1:.6),x=Math.max(-10,Math.min(W-w+10,b.left+b.width/2-w/2)),y=b.top+b.height/2-w*a.height/a.width/2,f=document.createElement('div');
    f.className='fly bk';f.textContent='∞';f.style.cssText=`left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;document.body.appendChild(f);
    const an=f.animate([{transform:'none',opacity:1},{transform:`translate(${(x-a.left)*.5}px,${(y-a.top)*.5-18}px) scale(${(1+w/a.width)/2}) rotate(${l.p===v?6:-6}deg)`,opacity:1,offset:.5},{transform:`translate(${x-a.left}px,${y-a.top}px) scale(${w/a.width})`,opacity:mine?1:.35}],{duration:520,delay:d,easing:'cubic-bezier(.3,.7,.3,1)',fill:'both'});
    an.onfinish=an.oncancel=()=>f.remove();setTimeout(()=>f.remove(),d+1500);
    if(mine){skip.add(String(c));t.animate([{opacity:0},{opacity:0,offset:.9},{opacity:1}],{duration:d+560});}
    else if(l.k==='draw')t.animate([{transform:'none'},{transform:'scale(1.18)'},{transform:'none'}],{duration:260,delay:d+430});});});
  return skip;}
function flip(old,skip){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;document.querySelectorAll('.game [data-c]').forEach(e=>{if(skip.has(e.dataset.c))return;const o=old[e.dataset.c],b=e.getBoundingClientRect();if(!b.width)return;if(!o){e.animate([{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'none'}],{duration:220});return;}const dx=o.left-b.left,dy=o.top-b.top;if(Math.abs(dx)+Math.abs(dy)<3)return;e.animate([{transform:`translate(${dx}px,${dy}px) scale(${o.width/b.width},${o.height/b.height})`,transformOrigin:'0 0',zIndex:9},{transform:'none',transformOrigin:'0 0',zIndex:9}],{duration:280,easing:'cubic-bezier(.2,.8,.3,1)'});});}
function render(){const a=$('#app');if(!S){a.innerHTML=home();sheet();return;}const old=rects(),hs=$('.hand')?$('.hand').scrollLeft:0;a.innerHTML=game();const from=ui.seen==null||ui.seen>S.log.length?S.log.length:ui.seen,nl=S.log.slice(from);ui.seen=S.log.length;const h=$('.hand');if(h)h.scrollLeft=nl.some(l=>l.k==='draw'&&l.p===viewer())?h.scrollWidth:hs;flip(old,flyDraws(nl));sheet();}
function home(){
  if(NET.mode==='host'||NET.mode==='guest')return lobby();
  const deco=['athena','quetzal','susanoo','odin','thor','cernunnos','osiris'].map(id=>E.IX[id]).filter(i=>i!=null),sv=store.get('save'),st=store.get('stats',{}),lv=store.get('lvl',0),pz=Object.keys(store.get('pz',{})).length;
  return `<div class="home"><div class="hero"><div class="ring">${deco.map((i,k)=>`<i style="transform:rotate(${k*360/deco.length}deg) translateY(-106px) rotate(${-k*360/deco.length}deg)"><span>${artOf(i)}</span></i>`).join('')}</div><h1><b>∞</b>Boucle<br>Infinie<small>version simple</small></h1></div>
  ${INVITE?`<div class="panel"><p class="sub">On vous invite dans la partie <b>${INVITE}</b>.</p><div class="row" style="margin-top:8px"><button class="btn" data-a="join" data-v="${INVITE}">Rejoindre</button></div></div>`:''}
  ${sv&&sv.v===E.VERSION?'<button class="btn" data-a="resume">Reprendre la partie en cours</button>':''}
  <div class="panel"><p style="margin:0"><b>Réunissez les trois pièces de la roue</b> pour créer une boucle infinie, ou ayez le plus de cartes en jeu quand la pioche est vide.</p><div class="rl">${roue([E.IX.sleipnir,E.IX.susanoo,E.IX.freyja])}</div></div>
  <div class="panel"><div class="seg" role="group" aria-label="Niveau">${LVN.map((n,i)=>`<button data-a="lvl" data-v="${i}" class="${lv===i?'on':''}">${n}</button>`).join('')}</div><div class="row" style="margin-top:10px"><button class="btn" data-a="solo">Jouer contre ${LVN[lv]}</button></div>${st[lv]?`<p class="sub" style="margin-top:8px">${LVN[lv]} : ${st[lv][0]} victoire${st[lv][0]>1?'s':''}, ${st[lv][1]} défaite${st[lv][1]>1?'s':''}</p>`:''}</div>
  <div class="row"><button class="btn sec" data-a="rules">Règles</button><button class="btn sec" data-a="all">Les ${E.N} cartes</button>${PUZZLES.length?`<button class="btn sec" data-a="puzzles">Énigmes ${pz}/${PUZZLES.length}</button>`:''}</div>
  <div class="panel"><div class="row"><input id="name" maxlength="18" placeholder="Votre prénom" value="${esc(myName())}" aria-label="Votre prénom"></div><div class="row" style="margin-top:10px"><button class="btn sec" data-a="host">Créer en ligne</button><button class="btn sec" data-a="local">Même téléphone</button></div><div class="row" style="margin-top:10px;flex-wrap:nowrap"><input id="code" maxlength="5" placeholder="Code reçu" autocapitalize="characters" aria-label="Code de la partie"><button class="btn sec" data-a="joincode">Rejoindre</button></div></div>
  <div class="row"><button class="btn sec" data-a="fb">Donner un avis</button><a class="btn sec" style="text-align:center;text-decoration:none" href="../boucle-infinie/">Version complète</a></div><p class="sub" style="text-align:center">Prototype ${E.VERSION}</p></div>`;}
function lobby(){const l=/^https?:$/.test(location.protocol)?location.origin+location.pathname+'#j'+NET.code:'';return `<div class="home"><h1 style="text-align:center;margin-top:30px">Partie en ligne</h1><div class="panel" style="text-align:center">${NET.err?`<p>${esc(NET.err)}</p>`:NET.mode==='host'?`<p class="sub">Code de la partie</p><p class="t" style="font-size:44px;letter-spacing:.12em;margin:6px 0">${NET.code}</p>${NET.status==='ready'?'<p>En attente de votre adversaire…</p>':'<p>Ouverture…</p>'}<button class="btn" data-a="copy" data-v="${l}">Copier le lien d’invitation</button>`:`<p>Connexion à ${NET.code}…</p>`}</div><button class="btn sec" data-a="quit">Retour</button></div>`;}
function who(l){const v=viewer();return l.p===v?'Vous':NET.names[l.p]||'Adversaire';}
function logLine(l){const w=`<b>${esc(who(l))}</b>`,b=x=>`<b>${esc(nm(x))}</b>`,by=l.by!=null?b(l.by):w;switch(l.k){
  case'draw':return `${l.react?w+', ':''}${by} ${icon('draw')} ${l.p===viewer()?esc(l.cs.map(nm).join(', ')):l.cs.length+' carte'+(l.cs.length>1?'s':'')}`;
  case'place':return l.free?`${by} ${icon('play')} ${b(l.c)}`:`${w} : ${icon('play')} ${b(l.c)}`;
  case'pay':return `${b(l.c)} ${icon('discard')} ${esc(l.cs.map(nm).join(', '))}`;case'cover':return `${b(l.o)} remplace ${b(l.c)}`;case'kill':return `${by} ${icon('kill')} ${b(l.c)}${l.back?' (remonte en main)':''}`;
  case'move':return `${by} ${icon('move')} ${esc(l.cs.map(nm).join(', '))}`;case'bounce':return `${by} ${icon('bounce')} ${b(l.c)}`;
  case'pass':return w+' passe';case'fin':return'<b>Pioche vide : dernier tour !</b>';case'loop':return'<b>∞ Boucle !</b>';case'count':return`<b>Comptage : ${l.sc.join(' à ')}</b>`;}return null;}
function game(){
  const v=viewer(),o=1-v,me=S.p[v],op=S.p[o],my=S.cur===v&&S.win==null,L=my?E.legal(S):[],pz=ui.pz!=null;
  const picks=new Set(L.filter(m=>m.a==='pick').map(m=>m.c)),cells=new Set(L.filter(m=>m.a==='cell').map(m=>m.p)),res=new Set(L.filter(m=>m.a==='res').map(m=>S.pend[m.i]));
  const main=my&&S.ph==='main',sel=main&&me.h.includes(ui.sel)?ui.sel:null;const play=new Set(L.filter(m=>m.a==='play').map(m=>m.c));if(sel!=null&&play.has(sel))E.spots(S,sel).forEach(p=>cells.add(p));
  const put=sel??(S.hold!=null?S.hold:S.fx&&S.fx.t!=null&&C[S.fx.c].do.o!=='move'?S.fx.t:null),aim=put!=null&&!C[put].w&&C[put].do.o==='kill';
  const dpick=S.fx&&S.fx.t==null&&C[S.fx.c].do.o==='playd',men=my&&!pz?AI.menace(S,o):[],busy=picks.size||cells.size;
  const cell=(b,p,mine)=>{const c=b[p],hit=mine&&cells.has(p),foe=mine&&aim&&op.b[p]!==-2?op.b[p]:null;let cls='';if(c>=0){if(picks.has(c))cls='tgt';else if(mine&&res.has(c))cls='glow';else if(S.fx&&mine&&(S.fx.t??S.fx.c)===c)cls='glow';else if(!mine&&men.includes(c))cls='omen';else if(busy&&!hit&&mine)cls='dim';}
    return `<div class="cell ${hit?'tgt':''}" ${mine&&c===-2&&!hit&&p%3===0?`data-e="${['3e étage','2e étage','1er étage'][p/3|0]}"`:''}>${c>=0?cardHtml(c,{cls}):''}${hit?`<button class="hit" data-cell="${p}" aria-label="Case ${p+1}">${foe!=null&&foe>=0?`${icon('kill')}<span>${esc(nm(foe))}</span>`:''}</button>`:''}</div>`;};
  const miss=[0,1,2].filter(k=>!me.b.some(c=>role(c)===k));let msg='',btn='';const ub=(NET.mode==='guest'?ui.canUndo:undo.length)?'<button class="btn sec" data-a="undo" aria-label="Annuler">↶</button>':'',say=c=>`<b>${esc(nm(c))}</b> : ${rich(T.text(C[c]))}`;
  if(S.win!=null)msg='Partie terminée.';
  else if(!my)msg=`${esc(NET.names[S.cur])} joue…`;
  else if(main){
    if(sel!=null){msg=say(sel)+(play.has(sel)?(E.cost(sel)?` <b>Coût :</b> ${icon('discard').repeat(E.cost(sel))}`:'')+' Touchez une case.':` <b class="k-warn">${me.h.length<=E.cost(sel)?'Pas assez de cartes en main pour payer.':PLACE[C[sel].r]}</b>`);}
    else{msg=pz?'<b>Énigme.</b> Bouclez ce tour-ci.':S.fin!=null?`<b>Dernier tour !</b> On compte ensuite les cartes en jeu : ${E.score(S,v)} contre ${E.score(S,o)}.`:men.length?men.full?`<b class="k-warn">Alerte !</b> La boucle adverse est prête : détruisez une pièce maintenant.`:`<b class="k-warn">Danger !</b> ${esc(NET.names[o])} boucle s’il pose ${[0,1,2].filter(k=>!op.b.some(c=>role(c)===k)).map(k=>icon(ROUE[k][0])+' ▸ '+icon(ROUE[k][1])).join(' ')||'une pièce de plus'}.`:`<b>À vous.</b> ${miss.length===1?`Il vous manque ${icon(ROUE[miss[0]][0])} ▸ ${icon(ROUE[miss[0]][1])} pour boucler.`:miss.length?'Piochez, ou touchez une carte pour la jouer.':'Votre roue est prête : jouez une carte pour la lancer !'}`;}}

  else if(S.ph==='limit')msg=`Trop de cartes : défaussez jusqu’à ${E.R.LIMIT}.`;
  else if(S.ph==='pay'){msg=`<b>${esc(nm(S.hold))}</b> : choisissez ${E.cost(S.hold)-S.paid.length>1?'2 cartes':'une carte'} de votre main à défausser.`;btn=ub;}
  else if(S.hold!=null){msg=`Où poser <b>${esc(nm(S.hold))}</b> ?`;btn=ub;}
  else if(S.fx){msg=S.fx.t==null?say(S.fx.c):`Où ${C[S.fx.c].do.o==='move'?'déplacer':'jouer'} <b>${esc(nm(S.fx.t))}</b> ?`;btn=(dpick?'<button class="btn" data-a="pickd">Choisir</button>':'')+(S.fx.t==null?'<button class="btn sec" data-a="skip">Passer</button>':'')+ub;}
  else{msg='Plusieurs effets : touchez celui à résoudre en premier.';btn=ub+'<button class="btn sec" data-a="end">Finir</button>';}
  const off=[...res].filter(c=>!me.b.includes(c)),nd=S.deck.length,topc=S.d.length?S.d[S.d.length-1]:null,log=S.log.map(logLine).filter(Boolean).slice(-(innerWidth>899?14:4)),canDraw=main&&sel==null;
  const mid=`<div class="mid"><span class="sub">En jeu <b>${E.score(S,v)}</b>${pz?'':` contre <b>${E.score(S,o)}</b>`}</span><button class="deck ${canDraw?'on':''}" ${main?'data-a="draw"':'disabled'} aria-label="Pioche, ${nd} cartes"><span class="bks">${nd?[0,1,2].slice(0,nd>16?3:nd>6?2:1).reverse().map(i=>`<span class="bk" style="transform:translate(${-i*3}px,${-i*2}px)">∞</span>`).join(''):''}</span><span class="lb"><b>${main?nd?'Piocher '+Math.min(nd,E.R.DRAW):'Passer':'Pioche'}</b>${nd?nd+' carte'+(nd>1?'s':''):'vide'}</span></button><button class="disc" data-a="${dpick?'pickd':'dis'}" aria-label="Défausse commune, ${S.d.length} cartes"><span class="lb"><b>Défausse</b>${S.d.length} carte${S.d.length>1?'s':''}</span><span class="top ${dpick?'glow':''}" ${topc!=null?`data-c="${topc}"`:''}>${topc!=null?artOf(topc):icon('discard')}</span></button></div>`;
  return `<div class="game"><div class="top"><button data-a="menu" aria-label="Menu">☰</button><span class="t">${pz?'Énigme '+(ui.pz+1):'Tour '+Math.ceil(S.turn/2)}</span><button data-a="rules">Règles</button><button data-a="fb" class="fbb">Avis</button></div>
  ${pz?`<div class="panel pzh"><p><b>Un seul tour pour boucler.</b> Il faut les trois pièces de la roue en jeu et une carte jouée pour la lancer.</p><p class="sub">Appui long sur une carte : son texte en grand.</p></div>`:`<div class="opp"><div class="mini">${op.b.map((c,p)=>cell(op.b,p,false)).join('')}</div><div class="inf"><div class="st"><span class="chip">${esc(NET.names[o])}</span><span class="chip oh">${op.h.length} en main</span></div>${roue(op.b)}<div class="log" aria-live="polite">${log.map(x=>`<div>${x}</div>`).join('')}</div></div></div>`}
  ${mid}<div class="board">${me.b.map((c,p)=>cell(me.b,p,true)).join('')}</div>
  <div><div class="mr">${roue(me.b)}</div><div class="bar"><div class="msg" aria-live="polite">${msg}</div>${btn}</div>${off.length?`<div class="pend">${off.map(c=>`<button data-res="${c}"><i>${artOf(c)}</i>${esc(nm(c))}</button>`).join('')}</div>`:''}</div>
  <div class="hand">${me.h.map(c=>c<0?'':`<div class="hc ${main&&!play.has(c)?'no':''}">${cardHtml(c,{cost:1,cls:c===sel?'glow':picks.has(c)?'tgt':S.fx?'dim':''})}</div>`).join('')}</div></div>
  ${NET.mode==='local'&&ui.cover!==S.cur&&S.win==null?`<div class="cover"><h1>${esc(NET.names[S.cur])}</h1><p>Prenez le téléphone. ${esc(NET.names[1-S.cur])} ne regarde plus.</p><button class="btn" data-a="uncover">Je suis prêt</button></div>`:''}
  ${S.win!=null&&!ui.hideWin?winHtml():ui.fail&&S.win==null?`<div class="win"><div><h2>Pas encore l’infini</h2><p class="path">Le tour s’est terminé sans boucle.</p><button class="btn" data-a="again">Réessayer</button><button class="btn sec" data-a="hint">Un indice</button><button class="btn sec" data-a="quit">Accueil</button></div></div>`:''}`;}
function winHtml(){
  const end='<button class="btn sec" data-a="seeboard">Voir le plateau</button><button class="btn sec" data-a="fb">Donner un avis</button><button class="btn sec" data-a="quit">Accueil</button></div></div>';
  if(S.win<0)return `<div class="win"><div><h2>Égalité parfaite</h2><button class="btn" data-a="again">Rejouer</button>${end}`;
  const loc=NET.mode==='local',m=loc?S.win:NET.me,w=S.win===m,n=esc(NET.names[S.win]);
  if(S.how==='count')return `<div class="win"><div><h2>${loc?n+' gagne !':w?'Vous gagnez au comptage !':n+' gagne au comptage'}</h2><p class="score"><b>${S.score[m]}</b> – <b>${S.score[1-m]}</b></p><p class="path">La pioche est vide : le plus de cartes en jeu l’emporte${S.score[0]===S.score[1]?', puis le plus de cartes en main':''}.</p><button class="btn" data-a="again">Rejouer</button>${end}`;
  const cy=[...new Set(S.cycle)];
  return `<div class="win"><div><div class="wr"><div class="in">${cy.map((c,i)=>{const a=i/cy.length*2*Math.PI-Math.PI/2;return `<i style="left:${50+38*Math.cos(a)}%;top:${50+38*Math.sin(a)}%"><span>${artOf(c)}</span></i>`;}).join('')}</div><div class="inf8">∞</div></div><h2>${ui.pz!=null?'Énigme résolue !':loc?n+' gagne !':w?'Vous avez trouvé l’infini !':n+' a bouclé'}</h2><p class="path">${cy.map(c=>`${esc(nm(c))} (${icon(C[c].w?C[c].w.e:'play')} ▸ ${icon(C[c].do.o)})`).join(' → ')} → ∞</p>${ui.pz!=null?(ui.pz+1<PUZZLES.length?'<button class="btn" data-a="nextpz">Énigme suivante</button>':''):'<button class="btn" data-a="again">Rejouer</button>'}${end}`;}
/* ---------- feuilles ---------- */
const li=(c,x='')=>`<button class="li" ${x||`data-a="info" data-v="${c}"`}><i>${artOf(c)}</i><span class="d"><b class="t">${RN[C[c].r]} · ${esc(C[c].n)}</b>${rich(T.text(C[c]))}</span></button>`;
const isK=i=>COL[C[i].do.o]==='kill'||C[i].do.o==='kill',GROUPS=[['La roue : jouer ▸ déplacer',i=>role(i)===0],['La roue : déplacer ▸ remonter',i=>role(i)===1],['La roue : remonter ▸ jouer',i=>role(i)===2],['Détruire',isK],['Arrivée : effet immédiat',i=>!C[i].w&&!isK(i)],['Réactions',i=>C[i].w&&role(i)<0&&!isK(i)]];
function sheet(force){const el=$('#sheet'),s=ui.sheet;if(!s){el.hidden=true;el.innerHTML='';return;}if(!force&&s.k==='fb'&&el.dataset.k==='fb'&&el.firstChild)return;const keep=el.dataset.k===s.k&&el.firstChild?el.firstChild.scrollTop:0;el.dataset.k=s.k;let h='';
  if(s.k==='card'){const k=C[s.c];h=`<div class="big"><div class="bart" style="--pc:${PAN[k.pan].a}">${artOf(s.c)}</div><div><h2>${esc(k.n)}</h2><div class="ctext"><p class="sub">Rang ${RN[k.r]}${E.cost(s.c)?` · coût : défaussez ${E.cost(s.c)} carte${E.cost(s.c)>1?'s':''}`:' · sans coût'}</p><p>${rich(T.text(k))}</p>${k.do.o==='kill'?'<p class="sub">En face : la même case sur le plateau adverse.</p>':''}</div></div></div>`;}
  if(s.k==='dis'||s.k==='pickd'){const pk=s.k==='pickd',l=S.d.slice().reverse();h=`<h2>${pk?'Choisissez une carte':'Défausse commune'}</h2>${l.length?l.map(c=>li(c,pk?`data-pick="${c}"`:'')).join(''):'<p class="sub">Vide pour l’instant.</p>'}`;}
  if(s.k==='rules')h=RULES();
  if(s.k==='all')h=`<h2>Les ${E.N} cartes</h2>`+GROUPS.map(g=>`<h3>${g[0]}</h3>`+C.map((c,i)=>g[1](i)?li(i):'').join('')).join('');
  if(s.k==='puzzles'){const d=store.get('pz',{});h=`<h2>Énigmes</h2><p class="sub">Une main, un plateau, un seul tour : bouclez.</p><div class="pz" style="margin-top:12px">${PUZZLES.map((p,i)=>`<button data-a="pz" data-v="${i}" class="${d[i]?'ok':''}">${i+1}</button>`).join('')}</div>`;}
  if(s.k==='menu')h=`<h2>Menu</h2><div class="row"><button class="btn sec" data-a="all">Les ${E.N} cartes</button><button class="btn sec" data-a="mute">${store.get('mute',false)?'Activer le son':'Couper le son'}</button></div><div class="row" style="margin-top:10px">${ui.pz!=null?'<button class="btn sec" data-a="hint">Un indice</button><button class="btn sec" data-a="again">Recommencer</button>':''}<button class="btn sec" data-a="quit">Quitter la partie</button></div>`;
  if(s.k==='hint')h=`<h2>Indice</h2><p>Les cartes qui font tourner cette boucle :</p>${PUZZLES[ui.pz].cyc.map(c=>li(c)).join('')}`;
  if(s.k==='fb')h=`<h2>Donner un avis</h2><p class="sub">Une idée, un bug, une règle à revoir ? La version, votre plateau et les derniers coups sont joints. La partie continue derrière.</p><div class="seg" style="flex-wrap:wrap">${FORM.types.map((t,i)=>`<button data-a="fbt" data-v="${i}" class="${(ui.fbt||0)===i?'on':''}">${t}</button>`).join('')}</div><p><textarea id="fbx" rows="5" style="width:100%;font:inherit;color:inherit;background:#0004;border:1px solid var(--line);border-radius:12px;padding:10px" placeholder="Une carte trop forte, une boucle surprenante, un texte pas clair…">${esc(ui.fbx||'')}</textarea></p><div class="row"><button class="btn" data-a="fbs">${LIVE?'Envoyer':'Copier mon avis'}</button></div>`;
  el.innerHTML=`<div class="sh" role="dialog" aria-modal="true"><button class="x" data-a="close" aria-label="Fermer">✕</button>${h}</div>`;el.hidden=false;el.firstChild.scrollTop=keep;}
const RULES=()=>`<h2>Règles</h2><h3>Deux façons de gagner</h3><ul><li><b>La boucle</b> : vos effets s’enchaînent en rond, sans fin. Vous gagnez aussitôt.</li><li><b>Le comptage</b> : quand la pioche est vide, le plus de cartes en jeu gagne.</li></ul>
<h3>À votre tour, une seule action</h3><ul><li><b>Piocher</b> ${E.R.DRAW} cartes, ou</li><li><b>jouer</b> une carte de votre main, en payant son coût.</li></ul>
<h3>Le rang : coût et étage</h3><div class="etg"><span class="e3"><b class="rg r3">III</b> 3e étage · coût ${icon('discard')}${icon('discard')}</span><span class="e2"><b class="rg r2">II</b> 2e étage ou plus · coût ${icon('discard')}</span><span class="e1"><b class="rg r1">I</b> n’importe quel étage · sans coût</span></div>
<p>On construit <b>de bas en haut</b> : une carte se pose sur la rangée du bas ou juste au-dessus d’une autre carte, jamais plus bas que son rang. Payer, c’est défausser des cartes de votre main.</p><p>Vous pouvez remplacer une de vos cartes : elle part à la défausse. Si une carte disparaît, celles du dessus restent en place.</p>
<h3>Une carte, un effet</h3><p><b>✦ Arrivée</b> : l’effet a lieu une fois, quand la carte arrive en jeu. <b>▶ Quand…</b> : l’effet a lieu chaque fois que la condition se produit. Piocher et détruire en face se font tout seuls et aussitôt ; les autres effets viennent ensuite, dans l’ordre de votre choix, et sont facultatifs.</p>
<h3>Les verbes</h3>${Object.keys(VERBS).map(k=>`<div class="verb">${icon(k)}<span><b class="k-${COL[k]||k}">${VERBS[k][0]}</b> : ${VERBS[k][1]}.</span></div>`).join('')}
<p><b>En face</b> : la même case, sur le plateau adverse. L’endroit où vous posez une carte choisit donc sa cible.</p>
<h3>La roue, pour boucler</h3><p>Réunissez ces trois pièces en jeu, puis lancez-les en jouant une carte :</p><div class="rl">${roue([E.IX.sleipnir,E.IX.susanoo,E.IX.freyja])}</div>
<p>Vous jouez une carte, donc vous en déplacez une, donc vous en remontez une, donc vous en jouez une… et ainsi de suite. Dès que le même effet revient avec <b>les mêmes cartes en jeu et au moins les mêmes en main</b>, c’est gagné. Le jeu le voit tout seul.</p><p>La carte qui tourne peut être une des trois pièces elle-même : trois cartes suffisent donc. Seth ou Orphée (« Arrivée : déplacez une carte ») peuvent remplacer la première, puisqu’ils sont remontés et rejoués.</p><p><b>La petite roue :</b> Brigid et La Selkie (« Arrivée : remontez une autre carte ») se remontent l’une l’autre. Avec une pièce ${icon('bounce')} ▸ ${icon('play')}, elles bouclent aussi. Et deux cartes « Arrivée : jouez gratuitement une carte de votre main » (Dana, Les Valkyries, Coatlicue) peuvent remplacer cette pièce : chacune rejoue l’autre.</p><p><b>Exemple :</b> Sleipnir, Susanoo et Freyja sont en jeu, vous jouez La Pythie. Sleipnir déplace une carte, Susanoo remonte La Pythie, Freyja la rejoue, Sleipnir réagit de nouveau : c’est gagné.</p>
<h3>Se défendre</h3><p>Deux pièces en face ? Danger : détruisez-en une. Gardez en main une carte ${icon('kill')} ou ${icon('killc')} pour ce moment. Une pièce posée <b>face à une case déjà occupée</b> est plus difficile à viser : aucune carte ne peut y arriver.</p>
<h3>Précisions</h3><ul><li>${E.R.LIMIT} cartes en main au plus à la fin de votre tour.</li><li>Une carte réagit aussi à sa propre arrivée.</li><li>Si une carte quitte le jeu avant son effet, l’effet est perdu.</li><li>Un effet « jouez gratuitement » a besoin d’une case vide.</li><li>Vos cartes réagissent à vos actions, sauf celles qui disent « l’adversaire ».</li><li>Un échange déclenche une seule fois « quand vous déplacez une carte », mais les deux cartes ont bougé.</li><li>La défausse est commune et la pioche ne se remélange pas. Quand elle est vide à la fin d’un tour, l’autre joueur joue un dernier tour. À égalité, le plus de cartes en main l’emporte.</li></ul>`;
/* ---------- actions ---------- */
const open=k=>()=>{ui.sheet={k};sheet();};
const A={close(){ui.sheet=null;sheet();},menu:open('menu'),rules:open('rules'),all:open('all'),puzzles:open('puzzles'),fb:open('fb'),hint:open('hint'),dis:open('dis'),pickd:open('pickd'),info(v){ui.sheet={k:'card',c:+v};sheet();},
  lvl(v){store.set('lvl',+v);keepName();render();},solo(){keepName();newSolo(store.get('lvl',0));},resume,local(){newLocal();},host(){keepName();hostGame();},join(v){keepName();joinGame(v);},joincode(){const c=$('#code').value.trim();keepName();if(c.length<5)return toast('Entrez le code à 5 caractères.');joinGame(c);},
  copy(v){navigator.clipboard.writeText(v||NET.code).then(()=>toast('Lien copié.'),()=>toast(v||NET.code));},
  quit(){quit();},again(){again();},pz(v){startPuzzle(+v);},nextpz(){startPuzzle(ui.pz+1);},seeboard(){ui.hideWin=true;render();},uncover(){ui.cover=S.cur;render();},
  draw(){act({a:'draw'});},skip(){act({a:'skip'});},end(){if(ui.sure!==S.log.length){ui.sure=S.log.length;toast('Il reste des effets. Touchez encore « Finir » pour les abandonner.');return;}act({a:'end'});},undo(){if(NET.mode==='guest')NET.host.send({t:'undo'});else doUndo(viewer());},mute(){store.set('mute',!store.get('mute',false));sheet();},
  fbt(v){ui.fbx=$('#fbx').value;ui.fbt=+v;sheet(1);},fbs(){const t=$('#fbx').value.trim();if(!t)return toast('Écrivez votre avis d’abord.');if(!LIVE){const x=`Boucle Infinie v${E.VERSION} · ${FORM.types[ui.fbt||0]}\n${t}\n${fbctx()}`;return navigator.clipboard.writeText(x).then(()=>toast('Avis copié : collez-le à Claude.'),()=>toast('Copie impossible : sélectionnez le texte.'));}const b=new FormData(),e=FORM.e;b.set(e.jeu,'Boucle Infinie');b.set(e.version,E.VERSION);b.set(e.pseudo,myName()||'Anonyme');b.set(e.type,FORM.types[ui.fbt||0]);b.set(e.commentaire,t);b.set(e.contexte,fbctx());fetch(FORM.action,{method:'POST',mode:'no-cors',body:b}).then(()=>{ui.fbx='';ui.sheet=null;sheet();toast('Merci, c’est envoyé.');},()=>toast('Envoi impossible, réessayez.'));}
};
function fbctx(){if(!S)return'accueil';const id=c=>c>=0?C[c].id:0,v=viewer();return JSON.stringify({tour:S.turn,moi:v,b:S.p.map(p=>p.b.map(id)),main:S.p[v].h.map(id),def:S.d.slice(-8).map(id),pz:ui.pz,log:S.log.slice(-15).map(l=>[l.p,l.k,l.by!=null?id(l.by):0,l.k==='draw'?l.cs.length:(l.cs||(l.c!=null?[l.c]:[])).map(id).join('+')])});}
document.addEventListener('input',e=>{if(e.target.id==='fbx')ui.fbx=e.target.value;});
function keepName(){const n=$('#name');if(n)store.set('name',n.value.trim().slice(0,18));}
let lp=null,lpd=false;
document.addEventListener('pointerdown',e=>{const c=e.target.closest('.game [data-c]');lpd=false;if(c)lp=setTimeout(()=>{lpd=true;A.info(c.dataset.c);},420);});
['pointerup','pointercancel','scroll'].forEach(k=>document.addEventListener(k,()=>clearTimeout(lp),true));
document.addEventListener('contextmenu',e=>{if(e.target.closest('.game'))e.preventDefault();});
document.addEventListener('click',e=>{if(lpd){lpd=false;return;}
  if(e.target.id==='sheet')return A.close();
  const t=e.target.closest('[data-a],[data-c],[data-cell],[data-res],[data-pick]');if(!t)return;const d=t.dataset;
  if(d.a)return A[d.a](d.v);
  if(d.cell!=null){const p=+d.cell;if(S.ph==='main'){const c=ui.sel;ui.want=p;act({a:'play',c});if(S.ph==='hold')act({a:'cell',p});return;}return act({a:'cell',p});}
  if(d.pick!=null){ui.sheet=null;return act({a:'pick',c:+d.pick});}
  const c=+(d.res??d.c);if(!S||S.win!=null||S.cur!==viewer())return A.info(c);
  const L=E.legal(S),me=S.p[viewer()];
  if(S.ph==='main'&&me.h.includes(c)){ui.sel=ui.sel===c?null:c;return render();}
  if(L.some(m=>m.a==='pick'&&m.c===c)){const pay=S.ph==='pay';act({a:'pick',c});if(pay&&NET.mode!=='guest'&&S.ph==='hold'&&ui.want!=null&&E.legal(S).some(m=>m.p===ui.want))act({a:'cell',p:ui.want});return;}
  const r=L.find(m=>m.a==='res'&&S.pend[m.i]===c);if(r)return act(r);A.info(c);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ui.sheet)A.close();});
render();
