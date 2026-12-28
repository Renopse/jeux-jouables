/* Interface de Boucle Infinie */
const E=ENGINE,C=E.CARDS,T=TEXT,PAN=ART.PAN,U=-1;
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('boucle-'+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem('boucle-'+k,JSON.stringify(v));}catch(e){}}};
AI.setBook(BOOK);
/* le bot réfléchit dans un Worker pour ne pas figer l'écran ; repli sur le fil principal */
let WK=null,wid=0;const wcb={};
try{WK=new Worker(URL.createObjectURL(new Blob([document.getElementById('core').textContent+';AI.setBook(BOOK);const mem={};onmessage=e=>{const d=e.data;let r=null;try{if(d.k==="move"){const m=mem[d.g]=mem[d.g]||{};r=AI.choose(d.S,d.lvl,m);}else r=AI.threat(d.S,d.pl);}catch(x){r={err:String(x)};}postMessage({id:d.id,r});};'],{type:'text/javascript'})));WK.onmessage=e=>{const f=wcb[e.data.id];delete wcb[e.data.id];f&&f(e.data.r);};WK.onerror=()=>{WK=null;};}catch(e){WK=null;}
function think(k,o,cb){if(!WK){setTimeout(()=>cb(k==='move'?AI.choose(o.S,o.lvl,ui.mem):AI.threat(o.S,o.pl)),0);return;}const id=++wid;wcb[id]=cb;WK.postMessage({id,k,g:gen,...o});}
/* ---------- verbes ---------- */
const VERBS={draw:['Piocher','de la pioche vers votre main'],discard:['Défausser','de votre main (ou de la pioche) vers votre défausse'],move:['Déplacer','vers une case voisine ; si elle est occupée, les deux cartes échangent leurs places'],sac:['Sacrifier','du plateau vers la défausse (ce n’est pas défausser)'],recover:['Récupérer','de votre défausse vers votre main'],bounce:['Remonter','de votre plateau vers votre main'],play:['Jouer gratuitement','sans payer, sur une case vide'],act:['Activer','résoudre l’effet d’une carte sans attendre sa condition']};
const IP={draw:'<rect x="6" y="3" width="12" height="16" rx="2"/><path d="M12 7v7M9 11l3 3 3-3"/>',discard:'<path d="M4 15v4a2 2 0 002 2h12a2 2 0 002-2v-4M12 3v11M8 10l4 4 4-4"/>',move:'<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',sac:'<path d="M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 1-5 1-8z"/>',recover:'<path d="M4 15v4a2 2 0 002 2h12a2 2 0 002-2v-4M12 15V4M8 8l4-4 4 4"/>',bounce:'<path d="M7 20h7a5 5 0 000-10H5M9 6l-4 4 4 4"/>',play:'<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M12 8l1.2 2.6 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4z" fill="currentColor"/>',swap:'<path d="M4 8h13M14 4l4 4-4 4M20 16H7M10 12l-4 4 4 4"/>',act:'<path d="M13 2L5 14h6l-1 8 8-12h-6z" fill="currentColor"/>'};
const BASE={mill:'discard',oppDiscard:'discard',oppMove:'move',oppSac:'sac',oppBounce:'bounce',steal:'recover'};
const icon=(o,cls='')=>`<svg class="ic k-${BASE[o]||o} ${/^opp|steal|swap/.test(o)?'opm':''} ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[BASE[o]||o]||IP.act}</svg>`;
function ribbon(c){const s=(c.arr||c.do||[]).map(x=>icon(x.o)+(x.n>1?`<small class="k-${BASE[x.o]||x.o}">${x.n}</small>`:'')).join('');
  const nb=(c.w?c.w.e.length:1)+(c.arr||c.do||[]).length;return `<span class="rib${nb>3?" many":""}">${c.w?c.w.e.map(e=>icon(e)).join('')+'<span class="ar">▶</span>':'<span class="ar">✦</span>'}${s}</span>`;}
function costPips(c){const k=c.cost||{},r=[];if(k.d)r.push(icon('discard')+k.d);if(k.s)r.push(icon('sac')+k.s);if(k.b)r.push(icon('bounce')+k.b);if(k.x)r.push('↺'+k.x);if(k.cd)r.push('≥'+k.cd+icon('discard'));if(k.cb)r.push('≥'+k.cb+'▦');if(k.co)r.push('≥'+k.co+'▦');if(k.hm!=null)r.push('≤'+k.hm+'✋');return r.length?`<span class="cost">${r.map(x=>`<span>${x}</span>`).join('')}</span>`:'';}
const artOf=i=>ART.svg(C[i].id,C[i].pan);
const cardHtml=(i,o={})=>`<button class="card ${o.cls||''}" style="--pc:${PAN[C[i].pan].a}" data-c="${i}" ${o.attr||''} aria-label="${esc(T.full(C[i]))}">${artOf(i)}<span class="nm">${esc(C[i].n)}</span>${o.cost?costPips(C[i]):''}${ribbon(C[i])}${o.badge?`<span class="badge">${o.badge}</span>`:''}</button>`;
function rich(t){return esc(t).replace(/(piochez|pioche(?=,| )(?! ?\())|(défauss(?:ez|e|er))|(déplac(?:ez|e|er|ée?))|(sacrifi(?:ez|e|er|ée?))|(récupér(?:ez|er|ée?)|récupère|volez)|(remont(?:ez|e|er|ée?))|(jou(?:ez|e|er|ée?)\b)|(activez)/gi,(m,a,b,c,d,e,f,g,h)=>{const k=a?'draw':b?'discard':c?'move':d?'sac':e?'recover':f?'bounce':g?'play':'act';return /^(pioche|défausse)$/i.test(m)?m:`<b class="k-${k}">${m}</b>`;});}
/* ---------- état ---------- */
let S=null,gen=0,ui={sheet:null,moves:[]},undo=[];
const NET={mode:'solo',me:0,code:null,peer:null,conn:null,host:null,status:'',err:'',names:['Vous','Oracle']};
const LVN=['Novice','Initié','Oracle'];
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,2600);}
const nm=i=>i>=0?C[i].n:'une carte';
/* ---------- sons : une note par verbe, la boucle fait monter la gamme ---------- */
let AC=null;const NOTE={draw:0,recover:2,play:4,move:7,bounce:9,act:12,discard:-3,mill:-3,sac:-5};
function snd(k,up=0){if(store.get('mute',false))return;try{AC=AC||new(window.AudioContext||webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type='triangle';o.frequency.value=330*Math.pow(2,((NOTE[k]||0)+up)/12);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.13,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.35);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+.36);}catch(e){}}
/* ---------- coups ---------- */
const REVEAL=['draw','mill','reshuffle','oppDiscard'];
function runMove(m,pid){
  if(!S||S.win!=null||S.cur!==pid)return'Ce n’est pas votre tour.';
  const L=E.legal(S),ok=L.find(x=>x.a===m.a&&x.c===m.c&&x.p===m.p&&x.i===m.i);if(!ok)return'Coup impossible.';
  const snap=E.clone(S),turn=S.turn,n0=S.log.length,mv0=ui.moves.slice();
  if(ui.mt!==S.turn){ui.moves=[];ui.mt=S.turn;}
  const rec={...ok};if(ok.a==='res')rec.k=S.pend[ok.i].c;ui.moves.push(rec);
  E.apply(S,ok);
  const nl=S.log.slice(n0);nl.forEach(l=>{if(['draw','mill','discard','move','sac','recover','bounce','act'].includes(l.k))snd(l.k,Math.min(12,ui.moves.length/3|0));if(l.k==='place'||l.k==='gift')snd('play',Math.min(12,ui.moves.length/3|0));if(l.k==='loop')[0,4,7,12,16,19].forEach((n,q)=>setTimeout(()=>snd('draw',n),q*110));});
  if(S.turn!==turn||nl.some(l=>REVEAL.includes(l.k)))undo=[];else undo.push({s:snap,mv:mv0});
  if(ui.pz!=null&&S.turn!==turn&&S.win==null)ui.fail=true;
  return null;
}
function doUndo(pid){if(!undo.length||S.cur!==pid)return;const u=undo.pop();S=u.s;ui.moves=u.mv;changed();}
function act(m){
  if(NET.mode==='guest'){if(NET.host&&NET.host.open)NET.host.send({t:'m',m});else toast('Connexion perdue avec l’hôte.');return;}
  const e=runMove(m,viewer());if(e){toast(e);return;}changed();
}
const viewer=()=>NET.mode==='local'?S.cur:NET.me;
let botT=null;
function changed(){ui.sheet=null;render();broadcast();if(S.win!=null){onEnd();return;}if(NET.mode==='solo'&&ui.pz==null&&S.cur!==NET.me)botStep();if(NET.mode!=='guest')save();}
function botStep(){clearTimeout(botT);const g=gen;botT=setTimeout(()=>{if(g!==gen||!S||S.win!=null||S.cur===NET.me)return;const ref=S;think('move',{S,lvl:NET.lvl},m=>{if(g!==gen||S!==ref||S.win!=null||S.cur===NET.me)return;const L=E.legal(S);let e=runMove(m,S.cur);if(e)e=runMove(L[0],S.cur);if(!e)changed();});},S.ph==='main'?700:S.hold?420:620);}
/* présage : l'adversaire pourrait boucler dès sa prochaine pioche (informations publiques) */
function omen(){if(!S||S.win!=null||ui.pz!=null||store.get('noomen',false)||S.ph!=='main'||S.cur!==viewer())return null;if(ui.omt!==S.turn){ui.omt=S.turn;ui.om=null;const g=gen,t=S.turn;think('threat',{S,pl:1-S.cur},x=>{if(g===gen&&S&&S.turn===t&&Array.isArray(x)){ui.om=x;render();}});}return ui.om;}
/* ---------- parties ---------- */
function reset(){gen++;clearTimeout(botT);undo=[];ui={sheet:null,moves:[],mem:{},pz:null};}
function newSolo(lvl){reset();closeNet();NET.mode='solo';NET.lvl=lvl;NET.me=Math.random()<.5?0:1;NET.names=[];NET.names[NET.me]=myName()||'Vous';NET.names[1-NET.me]=LVN[lvl];S=E.newGame(Math.random()*2**31|0);changed();if(NET.me===1)toast(LVN[lvl]+' commence.');}
function newLocal(){reset();closeNet();NET.mode='local';NET.names=['Joueur 1','Joueur 2'];S=E.newGame(Math.random()*2**31|0);ui.cover=0;changed();}
function startPuzzle(i){const p=PUZZLES[i];reset();closeNet();NET.mode='solo';NET.lvl=0;NET.me=0;NET.names=['Vous','Énigme '+(i+1)];S=E.newGame(p.seed||i+1);S.p[0]={b:p.b.slice(),h:p.h.slice(),d:p.d.slice()};S.p[1]={b:Array(9).fill(-2),h:[],d:[]};const used=new Set([...p.b,...p.h,...p.d]);S.deck=S.deck.concat([...Array(E.N).keys()].filter(c=>!S.deck.includes(c))).filter(c=>!used.has(c));S.log=[];ui.pz=i;ui.mem={};changed();}
function save(){if(NET.mode==='solo'&&ui.pz==null&&S&&S.win==null)store.set('save',{S,lvl:NET.lvl,me:NET.me,names:NET.names,v:E.VERSION});}
function resume(){const s=store.get('save');if(!s||s.v!==E.VERSION)return;reset();NET.mode='solo';NET.lvl=s.lvl;NET.me=s.me;NET.names=s.names;S=s.S;changed();}
const myName=()=>store.get('name','');
function quit(){reset();closeNet();S=null;NET.mode='solo';render();}
function onEnd(){
  if(ui.ended)return;ui.ended=true;clearTimeout(botT);const mine=NET.mode==='local'||S.win===NET.me;
  if(NET.mode==='solo'&&ui.pz==null)store.set('save',null);
  if(S.win>=0&&mine){const k=[...new Set(S.cycle)].sort((a,b)=>a-b).map(i=>C[i].id).join('+'),g=store.get('grim',{});ui.fresh=!g[k];g[k]=(g[k]||0)+1;store.set('grim',g);}
  if(ui.pz!=null&&S.win===0){const d=store.get('pz',{});d[PUZZLES[ui.pz].id]=1;store.set('pz',d);}
  if(NET.mode==='solo'&&ui.pz==null){const st=store.get('stats',{});const q=st[NET.lvl]=st[NET.lvl]||[0,0];q[S.win===NET.me?0:1]++;store.set('stats',st);}
  sendGame();render();
}
/* ---------- formulaires partagés « Jeux jouables » ---------- */
const FORM={action:'https://docs.google.com/forms/d/e/1FAIpQLSefkUPeCIZba-5x42CTYerjVR5bwCQd6EMdini0qW-qYxzghA/formResponse',e:{jeu:'entry.1920235885',version:'entry.157449768',pseudo:'entry.819056228',type:'entry.863097991',commentaire:'entry.1290281517',contexte:'entry.822375313'},types:['Bug','Interface','Règle ou équilibrage','Erreur sur le matériel','Autre']};
const GAMES={action:'https://docs.google.com/forms/d/e/1FAIpQLScd9r26LJ8K5S16NX7Ja17Zr3qmZal2Xl3HWK-tQpsu0ulD7g/formResponse',e:{jeu:'entry.1143671763',version:'entry.2076394480',partie:'entry.1756075576'}};
const LIVE=/github\.io$/.test(location.hostname);
/* partie anonyme : sert à l'équilibrage */
function sendGame(){if(!LIVE||NET.mode==='guest'||ui.pz!=null)return;const b=new FormData();b.set(GAMES.e.jeu,'Boucle Infinie');b.set(GAMES.e.version,E.VERSION);b.set(GAMES.e.partie,JSON.stringify({mode:NET.mode,lvl:NET.lvl,humain:NET.mode==='solo'?S.win===NET.me:null,tours:S.turn,boucle:[...new Set(S.cycle||[])].map(i=>C[i].id),joues:S.log.filter(l=>l.k==='place').map(l=>[l.p,C[l.c].id,l.free?1:0])}));fetch(GAMES.action,{method:'POST',mode:'no-cors',body:b}).catch(()=>{});}
/* ---------- en ligne : PeerJS, l'hôte fait autorité et masque la main adverse ---------- */
const PEER_URL='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const INVITE=((location.hash.match(/j([A-Z0-9]{5})/i)||[])[1]||'').toUpperCase(),TBC=/bctest/.test(location.hash);
const loadPeer=()=>window.Peer?Promise.resolve(window.Peer):new Promise((r,j)=>{const s=document.createElement('script');s.src=PEER_URL;s.onload=()=>window.Peer?r(window.Peer):j();s.onerror=j;document.head.appendChild(s);});
function closeNet(){try{NET.peer&&NET.peer.destroy();}catch(e){}Object.assign(NET,{peer:null,conn:null,host:null,code:null,status:'',err:''});}
function fakeConn(bc,me,to){const h={};bc.addEventListener('message',e=>{if(e.data.to===me&&h.data)h.data(e.data.d);});return{open:true,send:d=>bc.postMessage({to,d}),on:(k,f)=>h[k]=f};}
async function hostGame(){reset();closeNet();S=null;NET.mode='host';NET.me=0;const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';NET.code=[...Array(5)].map(()=>A[Math.random()*A.length|0]).join('');NET.status='Ouverture…';render();
  const got=c=>{if(NET.conn&&NET.conn.open&&NET.conn!==c&&S){}NET.conn=c;c.on('data',m=>{if(!m)return;if(m.t==='hello'){NET.names=[myName()||'Hôte',String(m.name||'Invité').slice(0,18)];if(!S){S=E.newGame(Math.random()*2**31|0);}changed();}else if(m.t==='m'&&S){const e=runMove(m.m,1);if(e)c.send({t:'err',e});else changed();}else if(m.t==='undo'&&S)doUndo(1);else if(m.t==='again'&&S&&S.win!=null){again();}});c.on('close',()=>{toast('L’adversaire s’est déconnecté. Il peut revenir avec le même code.');});};
  if(TBC){NET.code='TESTT';const bc=new BroadcastChannel('boucle');NET.peer={destroy(){bc.close();}};got(fakeConn(bc,'h','g'));NET.status='ready';render();return;}
  let Peer;try{Peer=await loadPeer();}catch(e){NET.err='La connexion n’a pas pu se charger.';render();return;}
  const p=NET.peer=new Peer('boucle-'+NET.code.toLowerCase(),{debug:0});p.on('open',()=>{NET.status='ready';render();});p.on('connection',got);p.on('error',e=>{NET.err='Connexion impossible ('+(e&&e.type)+').';if(!S)render();});}
async function joinGame(code){reset();closeNet();S=null;NET.mode='guest';NET.me=1;NET.code=code.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);NET.status='Connexion…';render();
  const data=m=>{if(m.t==='s'){const was=S&&S.win!=null;S=m.S;NET.names=m.names;ui.canUndo=m.u;ui.sheet=null;if(S.win==null)ui.ended=false;render();if(S.win!=null)onEnd();}else if(m.t==='err')toast(m.e);};
  const open=c=>{NET.host=c;c.send({t:'hello',name:myName()});};
  if(TBC){const bc=new BroadcastChannel('boucle'),c=fakeConn(bc,'g','h');NET.peer={destroy(){bc.close();}};c.on('data',data);open(c);return;}
  let Peer;try{Peer=await loadPeer();}catch(e){NET.err='La connexion n’a pas pu se charger.';render();return;}
  const p=NET.peer=new Peer({debug:0});p.on('error',e=>{NET.err=e&&e.type==='peer-unavailable'?'Aucune partie avec ce code.':'Connexion impossible.';render();});p.on('open',()=>{const c=p.connect('boucle-'+NET.code.toLowerCase(),{reliable:true,serialization:'json'});c.on('open',()=>open(c));c.on('data',data);c.on('close',()=>toast('Connexion perdue avec l’hôte.'));});}
function broadcast(){if(NET.mode!=='host'||!NET.conn||!S)return;const X=E.clone(S);X.deck=X.deck.map(()=>U);X.hist=[];X.p[0].h=X.p[0].h.map(()=>U);X.log=X.log.map(l=>l.p===0&&l.k==='draw'?{...l,cs:l.cs.map(()=>U)}:l);X.rng=0;try{NET.conn.send({t:'s',S:X,names:NET.names,u:undo.length>0});}catch(e){}}
function again(){if(NET.mode==='guest'){NET.host.send({t:'again'});return;}if(ui.pz!=null)return startPuzzle(ui.pz);if(NET.mode==='solo')return newSolo(NET.lvl);if(NET.mode==='local')return newLocal();const n=NET.names;gen++;undo=[];ui={sheet:null,moves:[],mem:{},pz:null};S=E.newGame(Math.random()*2**31|0);S.cur=0;NET.names=n;changed();}
/* ---------- rendu ---------- */
function rects(){const r={};document.querySelectorAll('.game [data-c]').forEach(e=>{const b=e.getBoundingClientRect();if(b.width)r[e.dataset.c]=b;});return r;}
function flip(old){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;document.querySelectorAll('.game [data-c]').forEach(e=>{const o=old[e.dataset.c],b=e.getBoundingClientRect();if(!b.width)return;if(!o){e.animate([{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'none'}],{duration:220});return;}const dx=o.left-b.left,dy=o.top-b.top;if(Math.abs(dx)+Math.abs(dy)<3)return;e.animate([{transform:`translate(${dx}px,${dy}px) scale(${o.width/b.width},${o.height/b.height})`,transformOrigin:'0 0',zIndex:9},{transform:'none',transformOrigin:'0 0',zIndex:9}],{duration:280,easing:'cubic-bezier(.2,.8,.3,1)'});});}
function render(){const a=$('#app');if(!S){a.innerHTML=home();sheet();return;}const old=rects(),hs=$('.hand')?$('.hand').scrollLeft:0;a.innerHTML=game();const h=$('.hand');if(h)h.scrollLeft=hs;flip(old);sheet();}
function home(){
  if(NET.mode==='host'||NET.mode==='guest')return lobby();
  const deco=['athena','quetzal','kitsune','odin','bastet','cernunnos','phenix'].map(id=>E.IX[id]).filter(i=>i!=null),sv=store.get('save'),st=store.get('stats',{}),lv=store.get('lvl',0),gr=Object.keys(store.get('grim',{})).length,pz=Object.keys(store.get('pz',{})).length;
  return `<div class="home"><div class="hero"><div class="ring">${deco.map((i,k)=>`<i style="transform:rotate(${k*360/deco.length}deg) translateY(-106px) rotate(${-k*360/deco.length}deg)"><span>${artOf(i)}</span></i>`).join('')}</div><h1><b>∞</b>Boucle<br>Infinie</h1></div>
  ${INVITE?`<div class="panel"><p class="sub">On vous invite dans la partie <b>${INVITE}</b>.</p><div class="row" style="margin-top:8px"><button class="btn" data-a="join" data-v="${INVITE}">Rejoindre</button></div></div>`:''}
  ${sv&&sv.v===E.VERSION?'<button class="btn" data-a="resume">Reprendre la partie en cours</button>':''}
  ${pz?'':'<div class="panel"><p style="margin:0 0 10px"><b>Première fois ?</b> Une énigme apprend le jeu en deux minutes : tout est posé, il ne manque que votre tour.</p><div class="row"><button class="btn" data-a="pz" data-v="0">Ouvrir la première énigme</button></div></div>'}<div class="panel"><div class="seg" role="group" aria-label="Niveau">${LVN.map((n,i)=>`<button data-a="lvl" data-v="${i}" class="${lv===i?'on':''}">${n}</button>`).join('')}</div><div class="row" style="margin-top:10px"><button class="btn" data-a="solo">Jouer contre ${LVN[lv]}</button></div>${st[lv]?`<p class="sub" style="margin-top:8px">${LVN[lv]} : ${st[lv][0]} victoire${st[lv][0]>1?'s':''}, ${st[lv][1]} défaite${st[lv][1]>1?'s':''}</p>`:''}</div>
  <div class="row"><button class="btn sec" data-a="puzzles">Énigmes ${pz}/${PUZZLES.length}</button><button class="btn sec" data-a="grim">Grimoire (${gr})</button></div>
  <div class="panel"><div class="row"><input id="name" maxlength="18" placeholder="Votre prénom" value="${esc(myName())}" aria-label="Votre prénom"></div><div class="row" style="margin-top:10px"><button class="btn sec" data-a="host">Créer en ligne</button><button class="btn sec" data-a="local">Même téléphone</button></div><div class="row" style="margin-top:10px;flex-wrap:nowrap"><input id="code" maxlength="5" placeholder="Code reçu" autocapitalize="characters" aria-label="Code de la partie"><button class="btn sec" data-a="joincode">Rejoindre</button></div></div>
  <div class="row"><button class="btn sec" data-a="rules">Règles</button><button class="btn sec" data-a="all">Les ${E.N} cartes</button><button class="btn sec" data-a="fb">Donner un avis</button></div><p class="sub" style="text-align:center">Prototype v${E.VERSION}</p></div>`;}
function lobby(){const l=/^https?:$/.test(location.protocol)?location.origin+location.pathname+'#j'+NET.code:'';return `<div class="home"><h1 style="text-align:center;margin-top:30px">Partie en ligne</h1><div class="panel" style="text-align:center">${NET.err?`<p>${esc(NET.err)}</p>`:NET.mode==='host'?`<p class="sub">Code de la partie</p><p class="t" style="font-size:44px;letter-spacing:.12em;margin:6px 0">${NET.code}</p>${NET.status==='ready'?'<p>En attente de votre adversaire…</p>':'<p>Ouverture…</p>'}<button class="btn" data-a="copy" data-v="${l}">Copier le lien d’invitation</button>`:`<p>Connexion à ${NET.code}…</p>`}</div><button class="btn sec" data-a="quit">Retour</button></div>`;}
function who(l){const v=viewer();return l.p===v?'Vous':NET.names[l.p]||'Adversaire';}
function logLine(l){const w=`<b>${esc(who(l))}</b>`,n=(l.cs||[]).map(nm).join(', '),by=l.by!=null?`<b>${esc(nm(l.by))}</b>`:w,mine=l.p===viewer()||ui.pz!=null;switch(l.k){case'draw':return`${by} ${icon('draw')} ${mine?esc(n):l.cs.length+' carte'+(l.cs.length>1?'s':'')}`;case'play':return`${w} joue <b>${esc(nm(l.c))}</b>`;case'swap':return`${by} change de camp contre <b>${esc(nm(l.c))}</b>`;case'gift':return`${w} recouvre ${esc(nm(l.over))} avec <b>${esc(nm(l.c))}</b>`;case'cover':return`${esc(nm(l.c))} est recouvert ${icon('sac')}`;case'mill':return`${by} ${icon('discard')} ${esc(n)}`;case'discard':return`${by} ${icon('discard')} ${esc(n)}`;case'move':return`${by} ${icon('move')} ${esc(n)}`;case'sac':return`${by} ${icon('sac')} ${esc(nm(l.c))}`;case'bounce':return`${by} ${icon('bounce')} ${esc(nm(l.c))}`;case'recover':return`${by} ${icon('recover')} ${esc(nm(l.c))}`;case'act':return`${by} ${icon('act')} ${esc(nm(l.c))}`;case'oppDiscard':return`${by} fait défausser ${esc(n)}`;case'place':return l.free?`${icon('play')} ${esc(nm(l.c))} arrive gratuitement`:null;case'loop':return'∞ La boucle est bouclée';case'pay':return`paie avec ${esc(n)}`;case'reshuffle':return'Les défausses reforment la pioche';default:return l.t2?esc(l.t2):null;}}
const why=c=>{const me=S.p[viewer()],k=C[c].cost||{},n=me.b.filter(x=>x>=0).length;if(me.h.length-1<(k.d||0))return'Pas assez de cartes en main pour payer.';if(n<(k.s||0)+(k.b||0))return'Pas assez de cartes sur votre plateau pour payer.';if(me.d.length<Math.max(k.x||0,k.cd||0))return'Pas assez de cartes dans votre défausse.';return`Condition non remplie : ${T.cost(C[c]).toLowerCase()}.`;};
function game(){
  const v=viewer(),o=1-v,me=S.p[v],op=S.p[o],my=S.cur===v&&S.win==null,L=my?E.legal(S):[];
  const picks=new Set(L.filter(m=>m.a==='pick').map(m=>m.c)),cells=new Set(L.filter(m=>m.a==='cell').map(m=>m.p)),pend={};if(my)S.pend.forEach(p=>pend[p.c]=(pend[p.c]||0)+1);
  const chain=my&&S.ph==='chain',dpick=[...picks].some(c=>me.d.includes(c)||op.d.includes(c)),fxs=S.fx&&S.fx.t!=null?E.stepsOf(S.fx)[S.fx.i]:null,oppCell=!!fxs&&fxs.o!=='play'&&op.b.includes(S.fx.t),om0=omen()||[],choosing=picks.size||cells.size;
  const cell=(b,p,mine)=>{const c=b[p],t=mine?!oppCell:oppCell,hit=S.hold?cells.has(mine?p:p+9):t&&cells.has(p);let cls='';if(c>=0){if(picks.has(c))cls='tgt';else if(chain&&pend[c]&&mine)cls='glow';else if(choosing&&!cells.size)cls='dim';if(S.fx&&S.fx.t===c)cls='glow';if(!mine&&om0.includes(c)&&S.ph==='main')cls='omen';}
    return `<div class="cell ${mine?'r'+(p/3|0):''} ${hit?'tgt':''}">${c>=0?cardHtml(c,{cls,badge:chain&&mine&&pend[c]>1?'×'+pend[c]:''}):mine&&p%3===1&&!hit?`<span class="z">${['Ciel','Terre','Enfers'][p/3|0]}</span>`:''}${hit?`<button class="hit" data-cell="${S.hold&&!mine?p+9:p}" aria-label="Case ${p+1}"></button>`:''}</div>`;};
  const log=S.log.map(logLine).filter(Boolean).slice(-(innerWidth>899?14:5));
  let msg='',btn='';
  const u=NET.mode==='guest'?ui.canUndo:undo.length;const ub=u?'<button class="btn sec" data-a="undo" aria-label="Annuler">↶</button>':'';
  if(S.win!=null)msg='Partie terminée.';
  else if(!my)msg=`${esc(NET.names[S.cur])} joue…`;
  else if(S.ph==='main'){const om=omen();msg=ui.pz!=null?'<b>Énigme.</b> Bouclez à l’infini ce tour-ci.':om?`<b class="k-sac">Présage !</b> ${esc(NET.names[o])} peut boucler dès sa prochaine pioche. Recouvrez une carte signalée.`:'<b>À vous.</b> Piochez, ou touchez une carte pour la jouer.';btn=L.some(m=>m.a==='draw')?`<button class="btn" data-a="draw">Piocher ${E.R.DRAW}</button>`:'<span class="sub">Main pleine :<br>jouez une carte</span>';}
  else if(S.ph==='limit')msg=`Main pleine : défaussez jusqu’à ${E.R.LIMIT} cartes.`;
  else if(S.hold){const n=S.hold.need,i=S.hold.paid.length;msg=i<n.length?`<b>${esc(nm(S.hold.c))}</b> : ${({d:'défaussez une carte de votre main',s:'sacrifiez une carte',b:'remontez une carte',x:'choisissez une carte de votre défausse à remettre sous la pioche'})[n[i]]}${n.length>1?` (${i+1}/${n.length})`:''}.`:`Où poser <b>${esc(nm(S.hold.c))}</b> ? Sur votre plateau, ou par-dessus une carte adverse pour la sacrifier.`;btn=ub;}
  else if(S.fx){const s=E.stepsOf(S.fx)[S.fx.i];msg=`<b>${esc(nm(S.fx.c))}</b> : ${S.fx.t!=null?`où ${s.o==='play'?'jouer':'déplacer'} ${esc(nm(S.fx.t))} ?`:rich(T.step(s))+'.'}`;btn=(L.some(m=>m.a==='skip')?'<button class="btn sec" data-a="skip">Passer</button>':'')+ub;if(dpick)btn='<button class="btn" data-a="pickd">Choisir</button>'+btn;}
  else if(chain){msg='Touchez une carte <b>illuminée</b> pour déclencher son effet.';btn=ub+'<button class="btn sec" data-a="end">Finir</button>';}
  if(S.hold&&S.hold.need[S.hold.paid.length]==='x')btn='<button class="btn" data-a="pickd">Choisir</button>'+btn;
  const dup=chain?S.pend.map((p,i)=>({p,i})).filter(q=>q.p.x&&E.usesThat[q.p.c]&&S.pend.filter(z=>z.c===q.p.c).length>1):[];const off=chain?[...new Set(S.pend.filter(p=>!me.b.includes(p.c)&&!dup.some(q=>q.p===p)).map(p=>p.c))]:[];
  const playable=new Set(L.filter(m=>m.a==='play').map(m=>m.c));
  return `<div class="game"><div class="top"><button data-a="menu" aria-label="Menu">☰</button><span class="t">${ui.pz!=null?'Énigme '+(ui.pz+1):'Tour '+Math.ceil(S.turn/2)}</span><button data-a="wheel">Roue</button><button data-a="rules">Règles</button></div>
  ${ui.pz!=null&&PUZZLES[ui.pz].intro?`<div class="panel pzh">${coach()}</div>`:ui.pz!=null?`<div class="panel pzh"><p><b>Un seul tour pour trouver l’infini.</b> Piochez ou jouez une carte, puis enchaînez les effets jusqu’à revenir au même plateau.</p><p class="sub">Appui long sur une carte : son texte. Menu ☰ : un indice.</p></div>`:''}<div class="opp" ${ui.pz!=null?'style="display:none"':''}><div class="mini">${op.b.map((c,p)=>cell(op.b,p,false)).join('')}</div><div class="inf"><div class="st"><span class="chip">${esc(NET.names[o])}</span><span class="chip">${op.h.length} en main</span><button class="chip" data-a="dis" data-v="${o}">Défausse ${op.d.length}</button></div><div class="log" aria-live="polite">${log.map(x=>`<div>${x}</div>`).join('')}</div></div></div>
  <div class="board">${me.b.map((c,p)=>cell(me.b,p,true)).join('')}</div>
  <div><div class="bar"><div class="msg" aria-live="polite">${msg}</div>${btn}</div>${off.length||dup.length?`<div class="pend">${dup.map(q=>`<button data-idx="${q.i}"><i>${artOf(q.p.c)}</i>${esc(nm(q.p.c))} : ${esc(q.p.x.map(nm).join(', '))}</button>`).join('')}${off.map(c=>`<button data-res="${c}"><i>${artOf(c)}</i>${esc(nm(c))}</button>`).join('')}</div>`:''}<div class="row" style="justify-content:space-between;font-size:13.5px"><span class="sub">Main ${me.h.length} · Pioche ${S.deck.length}</span><button class="chip ${dpick?'glow':''}" data-a="${dpick?'pickd':'dis'}" data-v="${v}">Votre défausse ${me.d.length}</button></div></div>
  <div class="hand">${me.h.map(c=>c<0?'':`<div class="hc ${my&&S.ph==='main'&&!playable.has(c)?'no':''}">${cardHtml(c,{cost:1,cls:picks.has(c)?'tgt':choosing?'dim':''})}</div>`).join('')}</div></div>
  ${NET.mode==='local'&&ui.cover!==S.cur&&S.win==null?`<div class="cover"><h1>${esc(NET.names[S.cur])}</h1><p>Prenez le téléphone. ${esc(NET.names[1-S.cur])} ne regarde plus.</p><button class="btn" data-a="uncover">Je suis prêt</button></div>`:''}
  ${S.win!=null&&!ui.hideWin?winHtml():ui.fail&&S.win==null?`<div class="win"><div><h2>Pas encore l’infini</h2><p class="path">Le tour s’est terminé sans boucle. Cherchez comment revenir exactement au même plateau.</p><button class="btn" data-a="again">Réessayer</button><button class="btn sec" data-a="hint">Un indice</button><button class="btn sec" data-a="quit">Accueil</button></div></div>`:''}`;}
/* première énigme : accompagnement pas à pas */
function coach(){const x=E.IX,n=S.trace.length,b=c=>`<b>${esc(nm(x[c]))}</b>`;let t;
  if(S.ph==='main')t=`Chaque carte est une flèche : ${icon('discard')} ▶ ${icon('draw')} se lit « quand je défausse, je pioche ». Touchez ${b('jorogumo')} dans votre main et jouez-la.`;
  else if(S.hold&&S.hold.paid.length<S.hold.need.length)t=`Son coût : défausser une carte. Bonne nouvelle, <b>payer déclenche aussi vos cartes</b>. Défaussez ${b('pythie')}.`;
  else if(S.hold)t=`Posez ${b('jorogumo')} à côté de ${b('fujin')}. Elle réagit aux cartes qui bougent près d’elle.`;
  else if(n===0)t=`Vous avez défaussé : deux cartes s’illuminent. Piochez avec ${b('athena')}, puis touchez ${b('fujin')}.`;
  else if(S.fx)t=S.fx.c===x.fujin?`Déplacez une carte pour qu’elle arrive <b>à côté</b> de ${b('jorogumo')}. Échanger deux cartes marche aussi.`:`${b('jorogumo')} vous fait défausser… ce qui relance ${b('athena')} et ${b('fujin')}.`;
  else t=n<5?'Défausser ▶ piocher et déplacer ▶ défausser… Vous voyez le cercle ? Continuez.':'Ça tourne ! Ramenez toutes les cartes exactement à leur place : ce sera l’infini.';
  return `<p>${t}</p><p class="sub">Appui long sur une carte : son texte.</p>`;}
function winHtml(){
  if(S.win<0)return `<div class="win"><div><h2>Partie nulle</h2><button class="btn" data-a="again">Rejouer</button><button class="btn sec" data-a="quit">Accueil</button></div></div>`;
  const cy=[...new Set(S.cycle)],v=viewer(),mine=NET.mode==='local'||S.win===NET.me,n=cy.length;
  return `<div class="win"><div><div class="wr"><div class="in">${cy.map((c,i)=>{const a=i/n*2*Math.PI-Math.PI/2;return `<i style="left:${50+38*Math.cos(a)}%;top:${50+38*Math.sin(a)}%"><span>${artOf(c)}</span></i>`;}).join('')}</div><div class="inf8">∞</div></div>
  <h2>${ui.pz!=null?'Énigme résolue !':NET.mode==='local'?esc(NET.names[S.win])+' gagne !':mine?'Vous avez trouvé l’infini !':esc(NET.names[S.win])+' a bouclé'}</h2><p class="path">${S.cycle.slice(0,12).map(nm).map(esc).join(' → ')}${S.cycle.length>12?' …':''} → ∞</p>${ui.fresh?'<p><b class="k-recover">Nouvelle boucle ajoutée à votre grimoire.</b></p>':''}
  ${ui.pz!=null?(ui.pz+1<PUZZLES.length?'<button class="btn" data-a="nextpz">Énigme suivante</button>':''):'<button class="btn" data-a="again">Rejouer</button>'}<button class="btn sec" data-a="seeboard">Voir le plateau</button><button class="btn sec" data-a="quit">Accueil</button></div></div>`;}
/* ---------- feuilles ---------- */
const li=(c,x='')=>`<button class="li" ${x||`data-a="info" data-v="${c}"`}><i>${artOf(c)}</i><span class="d"><b class="t">${esc(C[c].n)}</b>${T.parts(C[c]).map(p=>rich(p.t)).join(' ')}</span></button>`;
function big(c){const k=C[c];return `<div class="big"><div class="bart" style="--pc:${PAN[k.pan].a}">${artOf(c)}</div><div><h2>${esc(k.n)}</h2><div class="pan">${PAN[k.pan].n}</div><div class="ctext"><p><b>Coût :</b> ${rich(T.cost(k))}</p>${T.parts(k).map(p=>`<p>${rich(p.t)}</p>`).join('')}</div></div></div>`;}
function sheet(){const el=$('#sheet'),s=ui.sheet;if(!s){el.hidden=true;el.innerHTML='';return;}const keep=el.dataset.k===s.k&&el.firstChild?el.firstChild.scrollTop:0;el.dataset.k=s.k;let h='';
  if(s.k==='card'){const c=s.c,can=S&&S.win==null&&S.cur===viewer()&&S.ph==='main'&&S.p[viewer()].h.includes(c); const ok=can&&E.canPlay(S,c);h=big(c)+(can?`<div class="row" style="margin-top:14px"><button class="btn" data-a="play" data-v="${c}" ${ok?'':'disabled'}>Jouer cette carte</button></div>${ok?'':`<p class="sub" style="margin-top:8px">${why(c)}</p>`}`:'');}
  if(s.k==='dis'||s.k==='pickd'){const p=s.k==='pickd'?viewer():s.v,d=s.k==='pickd'?S.p[0].d.concat(S.p[1].d):S.p[p].d,pk=s.k==='pickd'?new Set(E.legal(S).filter(m=>m.a==='pick').map(m=>m.c)):null,l=pk?d.filter(c=>pk.has(c)):d.slice().reverse();h=`<h2>${pk?'Choisissez une carte':'Défausse de '+esc(p===viewer()&&NET.mode!=='local'?'vous':NET.names[p])}</h2>${l.length?l.map(c=>li(c,pk?`data-pick="${c}"`:'')).join(''):'<p class="sub">Vide pour l’instant.</p>'}`;}
  if(s.k==='rules')h=RULES();
  if(s.k==='all')h=`<h2>Les ${E.N} cartes</h2>`+Object.keys(PAN).map(p=>`<h3>${PAN[p].n}</h3>`+C.map((c,i)=>c.pan===p?li(i):'').join('')).join('');
  if(s.k==='wheel')h=`<h2>La roue des verbes</h2><p class="sub">Chaque carte est une flèche. Trait plein : votre plateau. Pointillé : votre main. Une boucle est un chemin fermé.</p>${wheel()}`;
  if(s.k==='grim'){const g=store.get('grim',{}),k=Object.keys(g);h=`<h2>Grimoire des boucles</h2>${k.length?`<p class="sub">${k.length} boucle${k.length>1?'s':''} découverte${k.length>1?'s':''}.</p>`+k.reverse().map(x=>{const ids=x.split('+').map(i=>E.IX[i]).filter(i=>i!=null);return `<div class="li"><span style="display:flex;gap:4px;flex-wrap:wrap">${ids.map(i=>`<i>${artOf(i)}</i>`).join('')}</span><span class="d">${ids.map(nm).map(esc).join(', ')}${g[x]>1?` <span class="sub">×${g[x]}</span>`:''}</span></div>`;}).join(''):'<p>Chaque boucle avec laquelle vous gagnez s’inscrit ici. Il en existe des centaines.</p>'}`;}
  if(s.k==='puzzles'){const d=store.get('pz',{});h=`<h2>Énigmes</h2><p class="sub">Une main, un plateau, un seul tour : trouvez la boucle infinie. Le petit nombre indique combien de cartes elle utilise.</p><div class="pz" style="margin-top:12px">${PUZZLES.map((p,i)=>`<button data-a="pz" data-v="${i}" class="${d[p.id]?'ok':''}">${i+1}<small>${p.n} cartes</small></button>`).join('')}</div>`;}
  if(s.k==='menu')h=`<h2>Menu</h2><div class="row"><button class="btn sec" data-a="all">Les ${E.N} cartes</button><button class="btn sec" data-a="grim">Grimoire</button></div><div class="row" style="margin-top:10px"><button class="btn sec" data-a="mute">${store.get('mute',false)?'Activer le son':'Couper le son'}</button><button class="btn sec" data-a="fb">Donner un avis</button></div><div class="row" style="margin-top:10px"><button class="btn sec" data-a="omen">Présages : ${store.get('noomen',false)?'non':'oui'}</button></div><div class="row" style="margin-top:10px">${ui.pz!=null?'<button class="btn sec" data-a="hint">Un indice</button><button class="btn sec" data-a="again">Recommencer</button>':''}<button class="btn sec" data-a="quit">Quitter la partie</button></div>`;
  if(s.k==='hint'){const p=PUZZLES[ui.pz];h=`<h2>Indice</h2><p>Les cartes qui font tourner cette boucle :</p>${p.cyc.map(c=>li(c)).join('')}`;}
  if(s.k==='fb')h=`<h2>Donner un avis</h2><div class="seg" style="flex-wrap:wrap">${FORM.types.map((t,i)=>`<button data-a="fbt" data-v="${i}" class="${(ui.fbt||0)===i?'on':''}">${t}</button>`).join('')}</div><p><textarea id="fbx" rows="5" style="width:100%;font:inherit;color:inherit;background:#0004;border:1px solid var(--line);border-radius:12px;padding:10px" placeholder="Une carte trop forte, une boucle surprenante, un texte pas clair…">${esc(ui.fbx||'')}</textarea></p><button class="btn" data-a="fbs">Envoyer</button>`;
  el.innerHTML=`<div class="sh" role="dialog" aria-modal="true"><button class="x" data-a="close" aria-label="Fermer">✕</button>${h}</div>`;el.hidden=false;el.firstChild.scrollTop=keep;}
const EVO={draw:'draw',mill:'discard',discard:'discard',move:'move',sac:'sac',recover:'recover',bounce:'bounce',play:'play',act:'act',oppMove:'move',oppSac:'sac',oppBounce:'bounce',steal:'recover'};
function wheel(){const N=['draw','discard','recover','play','sac','bounce','move'],R=128,cx=190,cy=180,pos={act:[cx,cy]};N.forEach((k,i)=>{const a=i/7*6.2832-1.5708;pos[k]=[cx+R*Math.cos(a),cy+R*Math.sin(a)];});
  const me=S?S.p[viewer()]:null,ar=[],cnt={};const add=(i,dash)=>{const c=C[i],src=c.w?c.w.e:['play'];src.forEach(e=>{[...new Set((c.arr||c.do).map(s=>EVO[s.o]).filter(Boolean))].forEach(t=>{const A=pos[e],B=pos[t];if(!A||!B||e===t)return;const key=e+t,k=cnt[key]=(cnt[key]||0)+1,mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy),off=16+k*13,q=[mx-dy/l*off,my+dx/l*off];const sh=(p,z)=>{const vx=z[0]-p[0],vy=z[1]-p[1],m=Math.hypot(vx,vy);return[p[0]+vx/m*25,p[1]+vy/m*25];};const a=sh(A,q),b=sh(B,q);ar.push(`<path d="M${a}Q${q} ${b}" fill="none" stroke="var(--${e})" stroke-width="${dash?2:3.4}" ${dash?'stroke-dasharray="5 6" opacity=".65"':''} marker-end="url(#ah)"/><text x="${(a[0]+2*q[0]+b[0])/4}" y="${(a[1]+2*q[1]+b[1])/4}" fill="#fff" stroke="#221a45" stroke-width="3.5" paint-order="stroke" font-size="11.5" font-weight="700" text-anchor="middle">${esc(c.n.replace(/^(Le|La|Les) /,''))}</text>`);});});};
  if(me){me.b.forEach(c=>c>=0&&add(c));me.h.forEach(c=>c>=0&&add(c,1));}
  return `<svg class="wheel" viewBox="0 0 380 360" role="img" aria-label="Roue des verbes"><defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker></defs>${ar.join('')}${[...N,'act'].map(k=>`<g transform="translate(${pos[k]})"><circle r="23" fill="#14102a" stroke="var(--${k})" stroke-width="2.5"/><g class="k-${k}" transform="translate(-10 -15) scale(.84)" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${IP[k]}</g><text y="16" text-anchor="middle" font-size="9.5" fill="#fff" font-weight="700">${VERBS[k][0].split(' ')[0]}</text></g>`).join('')}</svg>`;}
const RULES=()=>`<h2>Règles</h2>
<p><b>But :</b> créer une boucle infinie, un enchaînement d’effets qui revient au même état et peut continuer sans fin.</p>
<h3>À votre tour, une seule action</h3><ul><li><b>Piocher ${E.R.DRAW} cartes</b>, ou</li><li><b>jouer une carte</b> de votre main : payez, posez, puis résolvez les effets déclenchés.</li></ul>
<p>Payer compte comme une vraie action : défausser pour payer déclenche « chaque fois que vous défaussez ». Sur votre plateau, vous posez où vous voulez ; une carte recouverte est sacrifiée.</p>
<p><b>Pour gêner l’adversaire</b>, posez votre carte par-dessus une des siennes. La sienne part dans sa défausse, la vôtre lui appartient désormais, sans effet d’arrivée.</p>
<h3>Les cartes s’illuminent</h3><p>Quand sa condition est remplie, une carte s’illumine. Résolvez les effets un par un, dans l’ordre que vous voulez. Chaque effet est facultatif, mais un effet commencé se termine. Vos cartes ne réagissent qu’à vos actions, sauf si elles disent « un joueur ». Si l’adversaire déplace une de vos cartes, elle ne réagit pas. « Puis » veut dire « si vous l’avez fait ».</p>
<h3>Gagner</h3><p>Vous gagnez dès que le même effet se présente une deuxième fois dans le tour et que <b>tout est revenu à sa place</b> :</p><ul><li>les deux plateaux sont identiques à la première fois ;</li><li>chaque carte jouée entre-temps est revenue où elle était (plateau, main ou défausse) ;</li><li>vous avez au moins autant de cartes en main et en défausse, et votre adversaire au moins autant dans sa défausse.</li></ul>
<h3>À table, sans écran</h3><p>Annoncez « Boucle ! », posez un jeton sur la carte dont l’effet va se résoudre, photographiez le plateau, puis faites un tour complet à voix haute. L’adversaire contrôle.</p><h3>Les verbes</h3>${Object.keys(VERBS).map(k=>`<div class="verb">${icon(k)}<span><b class="k-${k}">${VERBS[k][0]}</b> : ${VERBS[k][1]}.</span></div>`).join('')}
<h3>Précisions</h3><ul><li>${E.R.LIMIT} cartes en main au plus en fin de tour. Main pleine, vous ne pouvez pas choisir de piocher, sauf si rien n’est jouable. Défausser l’excédent ne déclenche rien.</li><li>Un effet déclenché se résout même si sa carte a quitté le plateau.</li><li>« Coût 1 ou moins » : le nombre de cartes à payer ; une condition compte pour 1.</li><li>Une carte prise à l’adversaire est désormais à vous. Échanger deux cartes entre les plateaux ne déclenche rien.</li><li>Agir sur une carte adverse compte comme votre action.</li><li>Si « la » peut désigner plusieurs cartes, choisissez-en une.</li><li>« Un joueur » : pendant le tour adverse, l’effet se résout tout seul.</li><li>Piocher ou défausser plusieurs cartes d’un coup ne compte qu’une fois.</li><li>« Une autre carte » : autre que celle qui porte l’effet. « Une carte différente » : autre que celle qui a déclenché l’effet.</li><li>Une carte qui active ne peut pas être activée, ni une carte dont l’effet parle de « la » carte.</li><li>Carte ou case voisine : en haut, en bas, à gauche ou à droite.</li><li>Pioche vide : les deux défausses la reforment.</li></ul>`;
/* ---------- actions ---------- */
const A={
  close(){ui.sheet=null;sheet();},menu(){ui.sheet={k:'menu'};sheet();},rules(){ui.sheet={k:'rules'};sheet();},wheel(){ui.sheet={k:'wheel'};sheet();},all(){ui.sheet={k:'all'};sheet();},grim(){ui.sheet={k:'grim'};sheet();},puzzles(){ui.sheet={k:'puzzles'};sheet();},fb(){ui.sheet={k:'fb'};sheet();},hint(){ui.sheet={k:'hint'};sheet();},
  info(v){ui.sheet={k:'card',c:+v};sheet();},dis(v){ui.sheet={k:'dis',v:+v};sheet();},pickd(){ui.sheet={k:'pickd'};sheet();},
  lvl(v){store.set('lvl',+v);keepName();render();},solo(){keepName();newSolo(store.get('lvl',0));},resume,local(){newLocal();},host(){keepName();hostGame();},join(v){keepName();joinGame(v);},joincode(){const c=$('#code').value.trim();keepName();if(c.length<5)return toast('Entrez le code à 5 caractères.');joinGame(c);},
  copy(v){navigator.clipboard.writeText(v||NET.code).then(()=>toast('Lien copié.'),()=>toast(v||NET.code));},
  quit(){quit();},again(){again();},pz(v){startPuzzle(+v);},nextpz(){startPuzzle(ui.pz+1);},seeboard(){ui.hideWin=true;render();},uncover(){ui.cover=S.cur;render();},
  draw(){act({a:'draw'});},play(v){act({a:'play',c:+v});},skip(){act({a:'skip'});},end(){if(S.pend.length&&ui.sure!==S.log.length){ui.sure=S.log.length;toast('Il reste des effets à résoudre. Touchez encore « Finir » pour terminer le tour.');return;}act({a:'end'});},undo(){if(NET.mode==='guest')NET.host.send({t:'undo'});else doUndo(viewer());},
  omen(){store.set('noomen',!store.get('noomen',false));ui.omt=null;render();},mute(){store.set('mute',!store.get('mute',false));sheet();},
  fbt(v){ui.fbx=$('#fbx').value;ui.fbt=+v;sheet();},fbs(){const t=$('#fbx').value.trim();if(!t)return toast('Écrivez votre avis d’abord.');if(!LIVE)return toast('L’envoi marche seulement sur la page publiée.');const b=new FormData(),e=FORM.e;b.set(e.jeu,'Boucle Infinie');b.set(e.version,E.VERSION);b.set(e.pseudo,myName()||'Anonyme');b.set(e.type,FORM.types[ui.fbt||0]);b.set(e.commentaire,t);b.set(e.contexte,S?JSON.stringify({tour:S.turn,b:S.p.map(p=>p.b.map(c=>c>=0?C[c].id:0)),main:S.p[viewer()].h.map(c=>c>=0?C[c].id:0),pz:ui.pz}):'accueil');fetch(FORM.action,{method:'POST',mode:'no-cors',body:b}).then(()=>{ui.fbx='';ui.sheet=null;sheet();toast('Merci, c’est envoyé.');},()=>toast('Envoi impossible, réessayez.'));}
};
function keepName(){const n=$('#name');if(n)store.set('name',n.value.trim().slice(0,18));}
let lp=null,lpd=false;
document.addEventListener('pointerdown',e=>{const c=e.target.closest('.game [data-c]');lpd=false;if(c)lp=setTimeout(()=>{lpd=true;A.info(c.dataset.c);},420);});
['pointerup','pointercancel','scroll'].forEach(k=>document.addEventListener(k,()=>clearTimeout(lp),true));
document.addEventListener('contextmenu',e=>{if(e.target.closest('.game'))e.preventDefault();});
document.addEventListener('click',e=>{if(lpd){lpd=false;return;}
  if(e.target.id==='sheet')return A.close();
  const t=e.target.closest('[data-a],[data-c],[data-cell],[data-res],[data-pick],[data-idx]');if(!t)return;const d=t.dataset;
  if(d.a)return A[d.a](d.v);
  if(d.cell!=null)return act({a:'cell',p:+d.cell});
  if(d.idx!=null)return act({a:'res',i:+d.idx});
  if(d.pick!=null){ui.sheet=null;return act({a:'pick',c:+d.pick});}
  const c=+(d.res??d.c);
  if(!S||S.win!=null||S.cur!==viewer())return A.info(c);
  const L=E.legal(S);
  if(L.some(m=>m.a==='pick'&&m.c===c))return act({a:'pick',c});
  if(S.ph==='chain'){const m=L.find(m=>m.a==='res'&&S.pend[m.i].c===c);if(m)return act(m);}
  A.info(c);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ui.sheet)A.close();});
render();
