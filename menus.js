// قوائم الألعاب داخل سين جيم: الحكام (safara/) والبلنتيات (rakalat/) والتشكيلة (tashkila/).
// المباريات والفئات والفرق تنقرأ من ملفات اللعبة نفسها، فأي تحديث للعبة يبان هنا لوحده.
// لإضافة لعبة جديدة: زر في #mnav و#imenus، قسم في index.html، ودالة رسم في RENDER.
(()=>{
const SJ=window.SJ,ART=window.SJ_MART,$=id=>document.getElementById(id);if(!SJ||!ART)return;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const PAGES={refs:'mRefs',pens:'mPens',team:'mTeam'},SCREEN={setup:'setup',mRefs:'refs',mPens:'pens',mTeam:'team'};
const DIR={refs:'safara/',pens:'rakalat/',team:'tashkila/'},FIRST={refs:'rkM',pens:'pnM',team:'tmM'}; // مجلد كل لعبة، وأول صف في قائمتها
const svg=a=>`<svg viewBox="0 0 160 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${a}</svg>`;
const LOCK='<span class="lk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>';
const cases=n=>n===1?'حالة وحدة':n===2?'حالتين':n<=10?n+' حالات':n+' حالة';
const FILES={
  refs:()=>Promise.all([import('./safara/js/data.js'),import('./safara/js/site.js')]).then(([d,s])=>({...d,CATS:s.CATS})),
  pens:()=>import('./rakalat/js/clubs.js'),
  team:()=>Promise.all([import('./tashkila/js/club/data.js'),import('./tashkila/js/ui/site.js'),import('./tashkila/js/crest.js')]).then(([d,s,c])=>({CLUBS:d.CLUBS,STYLES:d.STYLES,MODES:s.MODES,crestURL:c.crestURL}))};
const load={};const data=k=>load[k]??=FILES[k]().catch(e=>{delete load[k];throw e});

// بطاقة بنفس شكل بطاقات الفئات
const tile=(o,i)=>{SJ.DESC[o.n]=o.d;return `<button class="pk${o.cls?' '+o.cls:''}" style="--cc:${o.cc};--i:${i}" data-go="${esc(o.go||'')}" data-k="${esc(o.k||'')}" data-n="${esc(o.n)}"${o.on===undefined?'':` aria-pressed="${o.on}"`}><div class="art ill">${svg(o.art)}</div><div class="lbl">${esc(o.n)}</div>${o.lock?LOCK:''}${o.on?'<span class="badge">✓</span>':''}${o.b?`<small>${esc(o.b)}</small>`:''}<span class="info-i" role="button" tabindex="0" data-info="${esc(o.n)}" aria-label="وصف ${esc(o.n)}">؟</span></button>`};

// صفوف متساوية ومتوسطة مهما كان عدد البطاقات: max = أكثر عدد في الصف على الشاشة الكبيرة
const cols=(id,max)=>{const g=$(id),n=g.children.length;for(const[v,m]of[['--nd',max],['--nt',5],['--nm',n===4?2:3]])g.style.setProperty(v,Math.max(1,Math.ceil(n/Math.ceil(n/m))||1))};

/* ---- قائمة الحكام ---- */
const MC=['#2e8b57','#c2571a','#1e3f8a','#b3121a','#6a2c91'],CC={tackle:'#2e7d32',offside:'#1f6fb2',hand:'#d9622b',pen:'#0f8a7e',line:'#3d8b40',dogso:'#c62828',air:'#2f5fb3',gk:'#c98a12',brawl:'#6a3fb0'},GC={flag:'#c98a12',var:'#1f6fb2',rush:'#c62828',pens:'#0f8a7e'};
let nextM=null;
async function refs(){
  const{TEAMS,MATCHES,POOL,CATS,GAMES=[]}=await data('refs'),car=read('safra.career',{}),easy=read('safra.opt',{}).dif===1,top=read('safra.best',{}),won=m=>(car[m.id]||0)>=6;
  const ni=MATCHES.findIndex(m=>!won(m));nextM=MATCHES[ni]||null;let i=0;
  $('rkM').innerHTML=MATCHES.map((m,k)=>{const open=!k||won(MATCHES[k-1]),H=TEAMS[m.home],A=TEAMS[m.away];
    return tile({n:m.league,go:open?'m:'+k:'',lock:!open,cls:(open?'':'lock')+(k===ni?'next':''),cc:MC[k%5],art:ART.match(m,H,A),b:car[m.id]?'تقييم '+car[m.id].toFixed(1):open?'جاهزة':'مقفلة',
      d:`${H.name} ضد ${A.name}: ${m.note}. ${m.n} مواقف${m.var?' مع الفار':''}.${open?'':' تفتح بتقييم 6 في المباراة اللي قبلها.'}`},i++)}).join('')
    +tile({n:'مباراة سريعة',go:'quick',cc:'#c98a12',art:ART.get('quick'),b:'عشوائي',d:'فريقين عشوائيين و6 مواقف متنوعة مع الفار، وما تأثر على مسيرتك.'},i++);
  $('rkGbox').classList.toggle('hide',!GAMES.length); // ألعاب التحكيم القصيرة، إذا اللعبة فيها GAMES
  $('rkG').innerHTML=GAMES.map(g=>tile({n:g.n,go:'game:'+g.k,cc:GC[g.k]||'#6a2c91',art:ART.get('g_'+g.k),b:top[g.k]===undefined?'لعبة':g.k==='rush'?'أفضل '+top.rush:'تقييم '+(+top[g.k]).toFixed(1),d:g.d},i++)).join('');
  $('rkT').innerHTML=CATS.map(c=>tile({n:c.n,go:'cat:'+c.k,cc:CC[c.k]||'#7a1418',art:ART.get(c.k),b:cases(new Set(POOL.filter(p=>c.f.includes(p.f)&&(easy?!p.trap:!p.o?.wide)).map(p=>p.f+p.v+JSON.stringify(p.o||{}))).size),d:c.d+' خمسة مواقف ورا بعض، وبعد كل قرار الإعادة وشرح القانون.'},i++)).join('');
  cols('rkM',6);cols('rkG',6);cols('rkT',9);
  const n=MATCHES.filter(won).length;
  $('rkDots').innerHTML=MATCHES.map((m,k)=>`<i class="${k<n?'on':''}"></i>`).join('');
  $('rkNext').textContent=nextM?`مباراتك الجاية: ${TEAMS[nextM.home].name} ضد ${TEAMS[nextM.away].name}`:'خلصت كل المباريات 🏆';
}
/* ---- قائمة البلنتيات ---- */
const MODES=[
  {k:'solo',n:'تحدي ساهر',cc:'#d9622b',d:'تسدد على حارس يحفظ طريقتك ويستخدمها ضدك. معك ثلاث محاولات ضايعة وبس.'},
  {k:'cup',n:'كأس الركلات',cc:'#c98a12',d:'ثمانية فرق وثلاث جولات للكأس. تسدد ركلة، وبعدها توقف حارس وتصد ركلتهم.'},
  {k:'lab',n:'المختبر',cc:'#1f6fb2',d:'تدريب مفتوح تشوف فيه وين يتوقعك الحارس قبل ما تسدد.'}];
let club=null;
async function pens(anim=true){
  const{CLUBS}=await data('pens'),sv=read('pk11.save',{}),best=(sv.best&&sv.best.pts)||0;let i=0;
  if(!club||!CLUBS.some(c=>c.id===club))club=(sv.opt&&sv.opt.club)||'falcons';
  const B={solo:best?'أعلى نقاط '+best:'3 محاولات',cup:sv.cups?'كؤوسك '+sv.cups:'8 فرق',lab:'تدريب'};
  $('pnM').innerHTML=MODES.map(m=>tile({...m,k:'',go:'start:'+m.k,art:ART.get(m.k),b:B[m.k]},i++)).join('');
  $('pnC').innerHTML=CLUBS.map(c=>tile({n:c.name,k:c.id,on:c.id===club,cc:c.c==='#f1f2f3'?'#6b7686':c.c,art:ART.club(c),d:'تلعب بقميص '+c.name+' في كل طرق اللعب.'},i++)).join('');
  if(!anim)document.querySelectorAll('#mPens .pk').forEach(b=>b.style.animation='none');
  $('pnClub').textContent='فريقك: '+CLUBS.find(c=>c.id===club).name;
}
/* ---- قائمة التشكيلة ---- */
const TC={career:'#c98a12',draft:'#6a2c91',quick:'#2e7d32'};
// لون البطاقة من ألوان النادي: أول لون مو أسود، ويتغمق شوي إذا فاتح عشان الاسم الأبيض يبان
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),lum=h=>{const[r,g,b]=rgb(h).map(v=>(v/255)**2.2);return .21*r+.72*g+.07*b};
const tint=c=>{const h=[c.crest.a,c.kit.p,c.crest.c,c.crest.b].find(h=>lum(h)>.03)||'#7a1418',k=Math.min(1,(.26/lum(h))**(1/2.2));return `rgb(${rgb(h).map(v=>Math.round(v*k)).join(' ')})`};
async function team(){
  const{CLUBS,STYLES,MODES,crestURL}=await data('team'),sv=read('tashkila.v1',null),me=sv&&sv.v===1&&sv.club?sv:null,cup=(read('tashkila.draft',null)||{}).stage==='cup';let i=0;
  const B={career:me?'الموسم '+me.season:'ناديك',draft:cup?'كمّل الكأس':'كأس',quick:'مباراة'};
  $('tmM').innerHTML=MODES.map(m=>tile({n:m.n,go:'mode:'+m.k,cc:TC[m.k]||'#7a1418',art:ART.get('t_'+m.k),b:B[m.k],d:m.d},i++)).join('');
  const row=(id,div)=>{$(id).innerHTML=CLUBS.filter(c=>c.div===div).map(c=>{const S=STYLES[c.style];return tile({n:c.n,go:'club:'+c.id,cc:tint(c),art:ART.crest(crestURL(c.crest,256),c.kit.p),b:S.n,d:`مباراة سريعة ضد ${c.n}. ${S.see}. ${S.hurt}`},i++)}).join('');cols(id,5)}; // خمسة في الصف عشان اسم الأسلوب ما يركب على علامة ؟
  row('tmA',1);row('tmB',2);
  $('tmNext').textContent=me?`${me.club.n}، ${me.div===1?'دوري الأضواء':'الدرجة الأولى'}، الموسم ${me.season}`:'أسس ناديك وابدأ من الدرجة الأولى';
  $('tmStart').textContent=me?'كمّل المسيرة':'ابدأ المسيرة';
}
const RENDER={refs,pens,team};
async function render(k){
  try{await RENDER[k]()}
  catch(e){console.warn(e);const g=$(FIRST[k]);if(!g.children.length)g.innerHTML=`<p class="mempty">ما قدرت أجيب القائمة، تأكد من النت. <a href="${DIR[k]}">افتح اللعبة نفسها</a></p>`}
}

/* ---- تشغيل اللعبة ---- */
function launch(k,go,name){
  const u=new URLSearchParams({sj:go,n:name});if(k==='pens'&&club)u.set('club',club);
  const url=DIR[k]+'#'+u.toString().replace(/\+/g,'%20');
  try{SJ.SFX.open()}catch(e){}
  if(RM){location.href=url;return}
  const c=$('curtain');c.classList.remove('go');c.classList.add('hold');setTimeout(()=>location.href=url,560);
}
addEventListener('pageshow',e=>{if(!e.persisted)return;$('curtain').classList.remove('hold');const k=SCREEN[on];if(RENDER[k])render(k)}); // رجوع بزر المتصفح

for(const[k,id]of Object.entries(PAGES))$(id).addEventListener('click',e=>{
  if(e.target.closest('.info-i'))return;
  const b=e.target.closest('.pk');if(!b)return;
  if(b.dataset.k){club=b.dataset.k;const[x,y]=SJ.center(b);SJ.burst(x,y,16,['#ffe9a8','#e7b84a','#fff']);pens(false);return}
  if(b.dataset.go)launch(k,b.dataset.go,b.dataset.n);else SJ.toastMsg('تفتح لما تجيب تقييم 6 في المباراة اللي قبلها 🔒');
});
$('rkStart').onclick=()=>launch('refs','start',nextM?nextM.league:'مباراة سريعة');
$('rkQuick').onclick=()=>launch('refs','quick','مباراة سريعة');
$('pnStart').onclick=()=>launch('pens','start:solo','تحدي ساهر');
$('pnCup').onclick=()=>launch('pens','start:cup','كأس الركلات');
$('tmStart').onclick=()=>launch('team','mode:career','المسيرة');
$('tmQuick').onclick=()=>launch('team','mode:quick','مباراة سريعة');

/* ---- التنقل بين القوائم ---- */
let on='intro';
const setHash=h=>{try{history.replaceState(null,'',location.pathname+location.search+(h?'#'+h:''))}catch(e){}};
const open=k=>SJ.show(PAGES[k]||'setup');
document.querySelectorAll('[data-menu]').forEach(b=>{
  const k=b.dataset.menu;b.insertAdjacentHTML('afterbegin',svg(ART.get(k)));
  b.onclick=()=>{if(b.closest('#intro')){SJ.doShow(PAGES[k]||'setup');SJ.leaveIntro()}else if(on!==(PAGES[k]||'setup'))open(k)};
});
document.querySelectorAll('.mbulbs').forEach(m=>{const n=26;let h='';for(let k=0;k<n;k++){const t=k/n*4,[x,y]=t<1?[t,0]:t<2?[1,t-1]:t<3?[3-t,1]:[0,4-t];h+=`<b class="bulb" style="left:${(x*100).toFixed(1)}%;top:${(y*100).toFixed(1)}%;--k:${k}"></b>`}m.insertAdjacentHTML('beforeend',h)});
addEventListener('sj:show',e=>{
  on=e.detail;const k=SCREEN[on];$('mnav').classList.toggle('hide',!k);
  document.querySelectorAll('#mnav [data-menu]').forEach(b=>b.dataset.menu===(k==='setup'?'sj':k)?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  setHash(RENDER[k]?k:'');if(RENDER[k])render(k);
});
const byHash=()=>{const h=location.hash.slice(1);if(RENDER[h]&&on!==PAGES[h]){$('intro').classList.add('hide');SJ.doShow(PAGES[h])}};
byHash();addEventListener('hashchange',byHash);
document.documentElement.classList.remove('skipIntro');
(window.requestIdleCallback||setTimeout)(()=>{for(const k in FILES)data(k).catch(()=>{})});
})();
