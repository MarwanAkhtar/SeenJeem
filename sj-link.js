// جسر سين جيم: ينضاف لصفحة كل لعبة (عن طريق tools/sync-games.py).
// ١) يفتح الشي اللي اخترته من قوائم سين جيم على طول، مثل  safara/#sj=cat:offside
// ٢) يحط زر الرجوع لسين جيم في الصفحة الرئيسية للعبة.
(()=>{
const D=document,q=s=>D.querySelector(s);
const AT=['safara','rakalat','tashkila'].find(g=>location.pathname.includes('/'+g+'/')),UI=AT!=='rakalat'; // اللعبتين اللي صفحتهم الرئيسية داخل #ui
const G={
  safara:{menu:'refs',bar:'#bootbar',msg:'#bootmsg',
    btn:(k,v)=>({cat:`.home [data-cat="${v}"]`,m:`.home .fxc[data-i="${v}"]`,game:`.home [data-game="${v}"]`,quick:'.home [data-a="quick"]',start:'.home [data-a="start"]'})[k],
    ready:()=>window.__ready, home:()=>!!q('#ui .home')},
  rakalat:{menu:'pens',bar:'#lbar',msg:'#ltext',
    btn:(k,v)=>k==='start'?`[data-start="${v}"]`:'',
    ready:()=>!D.body.classList.contains('loading'), home:()=>!D.body.classList.contains('playing')},
  tashkila:{menu:'team',bar:'#bootbar',msg:'#boot',
    btn:(k,v)=>({mode:`.home [data-mode="${v}"]`,club:`.home [data-club="${v}"]`})[k],
    press:(b,k,v)=>k==='club'?window.app.quick.open(v):b.click(), // النادي يفتح المباراة السريعة ضده على طول
    ready:()=>D.body.classList.contains('ready'), home:()=>!!q('#ui .home')}}[AT];
if(!G)return;
const P=new URLSearchParams(location.hash.slice(1)),ok=v=>/^[\w-]*$/.test(v||'');
const [kind,val]=(P.get('sj')||'').split(':'),club=P.get('club'),name=(P.get('n')||'').slice(0,40);
if(kind)history.replaceState(null,'',location.pathname+location.search); // عشان تحديث الصفحة ما يعيد التشغيل

const css=D.createElement('style');
css.textContent=`
#sjBack{position:fixed;z-index:60;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));display:none;align-items:center;gap:8px;min-height:44px;padding:6px 18px 6px 14px;border-radius:14px;
 font:800 17px/1.2 Alexandria,system-ui,sans-serif;color:#5c0d10;text-decoration:none;background:linear-gradient(180deg,#ffe9a8,#e7b84a 55%,#b07d2a);box-shadow:0 5px 0 #7a5216,0 12px 24px rgba(0,0,0,.45)}
@media(max-width:640px){.home .hero,#site .hero{padding-bottom:88px!important}}
#sjBack.on{display:inline-flex}#sjBack:hover{filter:brightness(1.08)}#sjBack:active{transform:translateY(4px);box-shadow:0 1px 0 #7a5216}
#sjBack:focus-visible{outline:3px solid #fff;outline-offset:3px}#sjBack svg{width:20px;height:20px}
#sjWait{position:fixed;inset:0;z-index:9999;display:grid;place-content:center;justify-items:center;gap:18px;padding:24px;text-align:center;color:#fbf0d6;font:800 20px/1.4 Alexandria,system-ui,sans-serif;
 background:radial-gradient(circle at 50% 45%,#c0262a 0,#6b0f12 45%,#1a0304 100%);transition:opacity .35s}
#sjWait.off{opacity:0;pointer-events:none}#sjWait b{font-size:clamp(34px,8vw,64px);line-height:1.6;font-weight:900;color:#ffe9a8}#sjWait p{margin:0;opacity:.85;font-size:17px}
#sjWait i{display:block;width:min(320px,70vw);height:14px;border-radius:99px;background:#3d0709;box-shadow:0 0 0 3px #e7b84a;overflow:hidden}#sjWait i u{display:block;height:100%;width:4%;border-radius:99px;background:linear-gradient(180deg,#ffe9a8,#e7b84a);transition:width .3s}`;
D.head.append(css);

const back=D.createElement('a');back.id='sjBack';back.href='../#'+G.menu;
back.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>رجوع لسين جيم';
D.body.append(back);
const sync=()=>back.classList.toggle('on',G.home()&&!q('#sjWait:not(.off)'));
new MutationObserver(sync).observe(UI?q('#ui'):D.body,UI?{childList:true}:{attributes:true,attributeFilter:['class']});
addEventListener('pointerdown',()=>{try{window.__game&&window.__game.sound.start()}catch(e){}},{capture:true}); // صوت الجوال يحتاج لمسة

if(kind&&ok(val)&&ok(club)&&G.btn(kind,val)){
  const w=D.createElement('div');w.id='sjWait';w.setAttribute('role','status');
  w.innerHTML='<b></b><i><u></u></i><p>نجهز الملعب</p>';w.querySelector('b').textContent=name||'ثواني ونبدأ';D.body.append(w);
  const u=w.querySelector('u'),t0=Date.now();let clicked=false;
  const end=()=>{clearInterval(t);w.classList.add('off');setTimeout(()=>w.remove(),400);sync()};
  const t=setInterval(()=>{
    const m=(q(G.msg)||{}).textContent||'';
    if(/ما يدعم|ما قدرنا|خطأ/.test(m)||Date.now()-t0>120000)return end(); // خل اللعبة تعرض رسالتها
    const s=(q(G.bar)||{style:{}}).style,p=parseFloat(s.width)||100*parseFloat((/scaleX\(([\d.]+)/.exec(s.transform)||[])[1])||0;u.style.width=Math.max(4,p)+'%';
    if(clicked)return G.home()?0:end();
    if(!G.ready())return;
    if(club){const c=q(`.club[data-id="${club}"]`);if(c&&c.getAttribute('aria-checked')!=='true')c.click()}
    const b=q(G.btn(kind,val));
    if(!b||b.disabled)return end();
    clicked=true;if(G.press)G.press(b,kind,val);else b.click();
  },80);
}
sync();
})();
