const $=id=>document.getElementById(id),esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const COL=['#e8453c','#2f81f7','#2e9b4f','#f5a623','#a371f7','#14b8a6','#ec4899','#8b5a2b','#64748b','#84cc16','#1e3a8a','#eab308','#7f1d1d','#06b6d4'];
const CATS=Object.keys(MK);
let S=JSON.parse((x=>/أكل ومشروبات|فواكه وخضار|⚽ رياضات/.test(x)?'null':x)(localStorage.getItem('ard_state')||'null')),tick=null,last=0;const used=JSON.parse(localStorage.getItem('mk_used')||'{}');
const save=()=>{localStorage.setItem('ard_state',JSON.stringify(S));localStorage.setItem('mk_used',JSON.stringify(used))};
function shuf(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const cname=k=>k.replace(/^[^\u0600-\u06FFA-Za-z0-9]+\s*/,'');
/* ---------- setup ---------- */
$('np').innerHTML=[3,4,5,6,7,8,9,10,11,12,13,14].map(n=>`<option value="${n}"${n===6?' selected':''}>${n} لاعبين</option>`).join('');
function drawSetup(){const n=+$('np').value,old=[...document.querySelectorAll('.prow')].map(r=>[r.querySelector('input').value,r.querySelector('select').value]);
  $('pl').innerHTML=Array.from({length:n},(_,i)=>`<div class="prow"><i style="background:${COL[i]}"></i><input placeholder="اسم اللاعب ${i+1}" maxlength="14" value="${esc((old[i]||[])[0]||'')}"><select><option value="">🎲 فئة عشوائية</option>${CATS.map(k=>`<option${(old[i]||[])[1]===k?' selected':''}>${esc(k)}</option>`).join('')}</select><span class="cq" role="button" tabindex="0" title="شرح الفئة">؟</span></div>`).join('')}
$('np').onchange=drawSetup;drawSetup();
/* ---------- board ---------- */
function layout(n){const rows={3:[3],4:[2,2],5:[3,2],6:[3,3],7:[4,3],8:[4,4],9:[3,3,3],10:[5,5],11:[4,4,3],12:[4,4,4],13:[5,4,4],14:[5,5,4]}[n];const C=Math.max(...rows),R=rows.length,own=Array(R*C).fill(-1);let k=0;rows.forEach((w,r)=>{const off=Math.floor((C-w)/2);for(let c=0;c<w;c++)own[r*C+off+c]=k++});return {R,C,own}}
function nbrs(p){const {R,C,own}=S;const set=new Set();own.forEach((o,k)=>{if(o!==p)return;const r=Math.floor(k/C),c=k%C;for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){const rr=r+dr,cc=c+dc;if(rr<0||cc<0||rr>=R||cc>=C)continue;const q=own[rr*C+cc];if(q!==p&&q>=0)set.add(q)}});return [...set]}
const alive=()=>S.P.map((p,i)=>i).filter(i=>S.own.includes(i));
function drawBoard(){const {R,C,own}=S;$('bd').style.gridTemplateColumns=`repeat(${C},1fr)`;
  const tg=S.cur!=null&&S.phase==='pick'?new Set(nbrs(S.cur)):new Set();const firstCell={};own.forEach((o,k)=>{if(firstCell[o]==null)firstCell[o]=k});
  const cnt={};own.forEach(o=>{if(o>=0)cnt[o]=(cnt[o]||0)+1});
  $('bd').innerHTML=own.map((o,k)=>{if(o<0)return '<div></div>';const p=S.P[o],fe=(window.CATART&&CATART[cname(p.cat)]||[])[0];const lab=firstCell[o]===k;
    return `<div class="cl${o===S.cur?' cur':''}${tg.has(o)?' tg':''}" data-o="${o}" style="background:linear-gradient(160deg,${COL[p.c]},${COL[p.c]}bb)">${lab?`${fe?`<img class="ci" src="fe/${fe}.webp">`:''}<div class="pn">${esc(p.n)}</div><div class="pk">${esc(cname(p.cat))}</div>`:''}</div>`}).join('');
  $('bd').querySelectorAll('.cl.tg').forEach(e=>e.onclick=()=>duel(S.cur,+e.dataset.o));
  const A=alive();
  if(A.length===1){$('bar').innerHTML=`👑 ${esc(S.P[A[0]].n)} سيطر على الأرض كلها!`;$('bctl').innerHTML=`<button class="bA" onclick="$('bset').click()">لعبة جديدة</button>`;return}
  if(S.cur==null){$('bar').innerHTML=`مين يبدأ؟<small>اضغط القرعة عشان نختار لاعب عشوائي</small>`;$('bctl').innerHTML=`<button class="bA" id="bRnd">🎲 القرعة</button>`;$('bRnd').onclick=rnd}
  else{$('bar').innerHTML=`<span style="color:${COL[S.P[S.cur].c]}">${esc(S.P[S.cur].n)}</span>، اختار جارك اللي تبي تتحداه<small>تتحداه في فئته هو. المربعات اللي تلمع هي جيرانك</small>`;$('bctl').innerHTML=`<button class="bP" id="bRnd">🎲 قرعة ثانية</button>`;$('bRnd').onclick=rnd}
  pubIdle()}
function rnd(){const A=alive();let k=0;const spin=setInterval(()=>{S.cur=A[Math.floor(Math.random()*A.length)];drawBoard();if(++k>12){clearInterval(spin);save()}},90)}
/* ---------- duel ---------- */
function deck(k){const U=new Set(used[k]||[]);let L=MK[k].map((x,i)=>i).filter(i=>!U.has(i));if(!L.length){used[k]=[];L=MK[k].map((x,i)=>i)}const LS=new Set(L);
  const by=l=>shuf(L.filter(i=>MK[k][i][0]===l));const dv=(S.dv||'n');let O;if(dv==='e')O=[...by(1),...by(2),...by(3)];else if(dv==='h')O=[...shuf(L.filter(i=>MK[k][i][0]>=2)),...by(1)];else if(/شعارات أندية|لاعبين|جنسية اللاعب|ملعب أي نادي/.test(k)){const m=by(2),h=by(3);O=[];m.forEach((x,j)=>{O.push(x);if(j%2===1&&h.length)O.push(h.pop())});O.push(...h,...by(1))}else{const m=shuf(L.filter(i=>MK[k][i][0]<=2)),h=by(3);O=[];m.forEach((x,j)=>{O.push(x);if(j%7===6&&h.length)O.push(h.pop())});O.push(...h)}return O.concat(shuf(MK[k].map((x,i)=>i).filter(i=>!LS.has(i))))}
function src(code){const [k,c,n]=code.split(':');if(k==='txt')return `<div class="txw">${esc(code.slice(4))}</div>`;if(/^(fd|an|kt|sp|hs|el|tl|cl|sc|fn|fv|mu|zl|zm|jb|gm)$/.test(k))return `<img class="ph" src="${k}/${c}.webp">`;if(k==="shp")return `<img class="ph" src="sh/${c}.svg">`;if(k==='fe')return `<img class="fe" src="fe/${c}.webp">`;if(k==='cur')return `<div class="capw"><img src="flags/${c}.svg"><div class="cn">${n}</div></div>`;if(k==='map')return `<div class="mapw">${mapSvg(c)}</div>`;if(k==='cap')return `<div class="capw"><img src="flags/${c}.svg"><div class="cn">${n}</div></div>`;return k==='flag'?`<img src="flags/${c}.svg">`:k==='club'?`<img src="clubs/${c}.webp">`:k==='logo'?`<img src="logos/${c}.svg">`:k==='pl'?`<img class="ph" src="pl/${c}.webp">`:k==='lm'?`<img class="ph" src="lm/${c}.webp">`:`<img src="ps/${c}.webp">`}
function duel(a,b,F){const fin=F||(alive().length===2?{w:[0,0],r:1,cats:[S.P[b].cat,S.P[a].cat,shuf(CATS.filter(k=>k!==S.P[a].cat&&k!==S.P[b].cat))[0]]}:null);const cat=fin?fin.cats[fin.r-1]:S.P[b].cat;
  S.D={p:[a,b],n:[S.P[a].n,S.P[b].n],t:[S.T,S.T],ok:[0,0],turn:0,run:false,cat,ucat:S.P[a].cat,deck:deck(cat),pos:0,show:false,lock:0,fin};S.phase='duel';save();show()}
function item(){return MK[S.D.cat][S.D.deck[S.D.pos]]}
function drawDuel(){const D=S.D;$('vs').innerHTML=(D.fin?`🏆 النهائي · الجولة ${D.fin.r} من 3 (${D.fin.w[0]}-${D.fin.w[1]}) · `:'')+`⚔️ <span style="color:${COL[S.P[D.p[0]].c]}">${esc(D.n[0])}</span> ضد <span style="color:${COL[S.P[D.p[1]].c]}">${esc(D.n[1])}</span> · فئة ${esc(cname(D.cat))}`;
  $('k1').textContent=D.n[0];$('k2').textContent=D.n[1];[0,1].forEach(i=>{$('t'+(i+1)).textContent=Math.max(0,D.t[i]).toFixed(D.t[i]<10?1:0);$('s'+(i+1)).textContent='✅ '+D.ok[i];$('c'+(i+1)).classList.toggle('on',D.turn===i);$('c'+(i+1)).classList.toggle('low',D.t[i]<10);$('c'+(i+1)).style.borderColor=D.turn===i?COL[S.P[D.p[i]].c]:''});
  const it=item();$('it').innerHTML=RV&&D.lock>Date.now()?src(rvc(RV.c))+rvHTML():D.run||D.pos>0?src(it[1]):'<div style="color:#2b1a14;font-size:30px;font-weight:900">جاهزين؟ 🔥</div>';if(!(RV&&D.lock>Date.now()))imgWait();try{preload(D.deck.slice(D.pos,D.pos+4).map(i=>MK[D.cat][i][1]))}catch(e){}$('ans').textContent=D.show?it[2]:'';$('bGo').textContent=D.run?'⏸️ وقّف':'▶️ ابدأ';pub()}
function pub(){if(!S||!S.room||!S.D)return;const D=S.D;RT.pub('st',{n:D.n,t:D.t.map(x=>Math.max(0,Math.round(x))),turn:D.turn,run:D.run,ok:D.ok,cat:D.cat,cur:D.deck.slice(D.pos,D.pos+8).map(i=>MK[D.cat][i][2]),started:D.run||D.pos>0},true)}
function pubIdle(){if(!S||!S.room)return;RT.pub('st',{n:['—','—'],t:[0,0],turn:-1,run:false,ok:[0,0],cat:'ما فيه مواجهة الحين',cur:[],started:false},true)}
let WAIT=false,WT=0;function imgWait(){const im=document.querySelector('#it img:not(.rvimg)');if(!im||im.complete){WAIT=false;return}WAIT=true;clearTimeout(WT);const done=()=>{WAIT=false;last=performance.now()};im.addEventListener('load',done,{once:true});im.addEventListener('error',done,{once:true});WT=setTimeout(done,5000)}function preload(L){for(const c0 of L)for(const c of new Set([c0,rvc(c0)])){const m=/src="([^"]+)"/.exec(src(c));if(m)new Image().src=m[1]}}let pt=0;function loop(){const D=S.D,now=performance.now(),dt=(now-last)/1000;last=now;if(!D||!D.run)return;if(WAIT||(RV&&RV.ok&&D.lock>Date.now()))return;D.t[D.turn]-=dt;if(D.t[D.turn]<=0){D.t[D.turn]=0;D.run=false;clearInterval(tick);drawDuel();finish(1-D.turn);return}
  $('t'+(D.turn+1)).textContent=D.t[D.turn].toFixed(D.t[D.turn]<10?1:0);$('c'+(D.turn+1)).classList.toggle('low',D.t[D.turn]<10);if(now-pt>1000){pt=now;pub();save()}}
function run(on){if(!S.D)return;S.D.run=on;clearInterval(tick);if(on){last=performance.now();tick=setInterval(loop,100)}save();drawDuel()}
function nextItem(){const D=S.D;(used[D.cat]=used[D.cat]||[]).push(D.deck[D.pos]);if(new Set(used[D.cat]).size>=MK[D.cat].length)used[D.cat]=[];D.pos++;if(D.pos>=D.deck.length)D.deck=D.deck.concat(deck(D.cat));D.show=false}
let RV=null,lastCmd='';function rvHTML(){return `<div class="rvw"><div class="rva ${RV.ok?'g':'p'}">${RV.ok?'✅':'⏭️'} ${esc(RV.a)}</div></div>`}
function rvc(c){const m=/^zm:(.+)$/.exec(c);return m&&window.ZMFULL&&ZMFULL[m[1]]?ZMFULL[m[1]]:c}function reveal(okk,ms){if(/^zm:/.test(item()[1]))ms=Math.max(ms,2500);const D=S.D;RV={a:item()[2],ok:okk,c:item()[1]};D.lock=Date.now()+ms;setTimeout(()=>{if(S.D===D){D.lock=0;RV=null;drawDuel()}},ms)}
function ok(){const D=S.D;if(!D||!D.run||D.lock>Date.now())return;reveal(true,1200);D.ok[D.turn]++;nextItem();D.turn=1-D.turn;save();drawDuel()}
function pass(){const D=S.D;if(!D||!D.run||D.lock>Date.now())return;reveal(false,3000);nextItem();save();drawDuel()}
function finish(w){const D=S.D,W=D.p[w],L=D.p[1-w];
  if(D.fin){D.fin.w[w]++;if(D.fin.w[w]<2){const F=D.fin;F.r++;$('wT').innerHTML=`🏆 ${esc(S.P[W].n)} فاز بالجولة ${F.r-1}<div style="font-size:20px;margin-top:6px">النتيجة ${F.w[0]}-${F.w[1]} · الجولة الجاية في فئة ${esc(cname(F.cats[F.r-1]))}</div>`;$('wC').innerHTML=`<button class="bA" id="wN">▶️ الجولة ${F.r}</button>`;$('mw').classList.remove('hide');$('wN').onclick=()=>{$('mw').classList.add('hide');duel(D.p[0],D.p[1],F)};S.D=null;save();return}}
  S.P[W].cat=D.ucat;S.own=S.own.map(o=>o===L?W:o);S.last={w:W,l:L};S.D=null;S.phase='pick';S.cur=null;save();
  const A=alive();$('wT').innerHTML=A.length===1?`👑 ${esc(S.P[W].n)} سيطر على الأرض كلها!`:`🏆 ${esc(S.P[W].n)} فاز وأخذ أرض ${esc(S.P[L].n)}<div style="font-size:20px;margin-top:6px">فئته الحين: ${esc(cname(S.P[W].cat))}</div>`;
  $('wC').innerHTML=A.length===1?`<button class="bA" id="wB">شوف الأرض</button>`:`<button class="bY" id="wK">⚔️ ${esc(S.P[W].n)} يكمل ويتحدى</button><button class="bA" id="wR">🎲 قرعة جديدة</button>`;
  $('mw').classList.remove('hide');const close=()=>{$('mw').classList.add('hide');show()};
  if($('wB'))$('wB').onclick=close;if($('wK'))$('wK').onclick=()=>{S.cur=W;save();close()};if($('wR'))$('wR').onclick=()=>{close();rnd()}}
$('bOk').onclick=ok;$('bPass').onclick=pass;$('bGo').onclick=()=>run(!S.D.run);$('bShow').onclick=()=>{S.D.show=!S.D.show;drawDuel()};
$('bBack').onclick=()=>{if(!confirm('تلغي المواجهة وترجع للأرض؟'))return;run(false);S.D=null;S.phase='pick';save();show()};
document.addEventListener('keydown',e=>{if(!S||!S.D||$('game').classList.contains('hide'))return;if(e.key==='Enter'||e.key==='ArrowUp')ok();else if(e.key===' '){e.preventDefault();pass()}});
/* ---------- flow ---------- */
function show(){$('setup').classList.add('hide');const d=S.phase==='duel'&&S.D;$('board').classList.toggle('hide',!!d);$('game').classList.toggle('hide',!d);if(d){S.D.run=false;drawDuel()}else drawBoard()}
let rtOn=false;function rtStart(){if(rtOn)return;rtOn=true;RT.connect(S.room,s=>{$('rst').textContent=s==='on'?'🟢 متصل':'⏳ جاري الاتصال…';if(s==='on'){S.D?pub():pubIdle()}});RT.on('cmd',d=>{if(d.id){if(d.id===lastCmd)return;lastCmd=d.id}if(!S.D)return;if(d.k==='ok')ok();else if(d.k==='pass')pass();else if(d.k==='go')run(!S.D.run)})}
$('bqr').onclick=()=>{if(!S)return;$('qH').innerHTML=qrSVG(location.href.replace(/[^/]*$/,'').replace(/[?#].*$/,'')+'mkhost.html?r='+S.room,240);$('mqr').classList.remove('hide')};$('bQx').onclick=()=>$('mqr').classList.add('hide');
$('start').onclick=()=>{const rows=[...document.querySelectorAll('.prow')];const P=[];const pool=shuf(CATS);let pi=0;const taken=new Set(rows.map(r=>r.querySelector('select').value).filter(Boolean));
  for(const [i,r] of rows.entries()){const n=r.querySelector('input').value.trim();if(!n){r.querySelector('input').focus();return}let c=r.querySelector('select').value;if(!c){while(taken.has(pool[pi%pool.length])&&pi<pool.length*2)pi++;c=pool[pi++%pool.length];taken.add(c)}P.push({n,cat:c,c:i})}
  const L=layout(P.length);S={P,...L,T:+$('tm').value,dv:$('dv').value,cur:null,phase:'pick',D:null,room:(S&&S.room)||Math.random().toString(36).slice(2,7)};save();rtStart();show();$('bqr').click()};
$('bset').onclick=()=>{if(S&&S.D)run(false);$('mw').classList.add('hide');$('board').classList.add('hide');$('game').classList.add('hide');$('setup').classList.remove('hide');if(S&&S.P){$('np').value=S.P.length;drawSetup();document.querySelectorAll('.prow').forEach((r,i)=>{r.querySelector('input').value=S.P[i].n;r.querySelector('select').value=S.P[i].cat})}};
$('bclr').onclick=()=>{if(!confirm('أكيد تبي ترجع كل الصور والأسئلة من جديد؟'))return;for(const k in used)delete used[k];save();alert('رجعت كل الأسئلة ✅')};
if(S&&S.P&&S.own){rtStart();show()}
