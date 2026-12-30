// Start-up: loads the assets, picks a drawing quality, and runs the loop.
import { loadPeople, preload, setAniso } from './people.js';
import { loadMoves } from './moves.js';
import { View, QUALITY } from './view.js';
import { Stadium } from './stadium.js';
import { Stage } from './stage.js';
import { Brain } from './brain.js';
import { Game } from './game.js';
import { UI } from './ui.js';
import { Sound } from './audio.js';
import { LEDS, CLUBS } from './clubs.js';

const bar=document.getElementById('lbar'),txt=document.getElementById('ltext'),prog=(p,t)=>{bar.style.width=p*100+'%';if(t)txt.textContent=t};
const ls=(()=>{try{const s=window.localStorage;s.setItem('pk11.t','1');s.removeItem('pk11.t');return s}catch(e){return null}})();
const store={write(){try{const{write,...d}=this;ls?.setItem('pk11.save',JSON.stringify(d))}catch(e){}}}; try{Object.assign(store,JSON.parse(ls?.getItem('pk11.save')||'{}'))}catch(e){}
const opt={hard:'normal',replay:true,q:'auto',...(store.opt||{})};
const query=new URLSearchParams(location.search);
function pickQuality(){ const forced=query.get('q')||(opt.q!=='auto'&&opt.q)||store.autoQ; if(QUALITY[forced])return forced; const m=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches; let soft=false; try{const g=document.createElement('canvas').getContext('webgl2'),e=g?.getExtension('WEBGL_debug_renderer_info'),n=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'';soft=/swiftshader|llvmpipe|software/i.test(n)}catch(e){} if(soft)return'low'; return m?'mid':'high'; }
async function boot(){
  if(!document.createElement('canvas').getContext('webgl2'))throw new Error('webgl');
  prog(.06); const sound=new Sound(); if(opt.mute)sound.on=false; const kits=['gk1','gk2','refy',...CLUBS.map(c=>c.kit)]; let n=0; const step=()=>prog(.1+.5*Math.min(1,++n/14)); await Promise.all([loadPeople().then(step).then(()=>loadMoves()).then(step),sound.load(step),document.fonts.load('800 40px Alexandria','سالم').then(step),document.fonts.load('40px Anton','10').then(step),document.fonts.load('24px Ruqaa','سالم')].map(p=>Promise.resolve(p).catch(e=>console.warn(e)))); prog(.64,'اللاعبين يسخنون');
  setAniso(8); await preload(kits,[0,1,2,3,4,5,6,7,8,9,10,11,12]); prog(.82,'الجمهور يدخل'); await new Promise(r=>setTimeout(r,30));
  const view=new View(document.getElementById('gl'),pickQuality()); view.fx.vig=.42; const st=new Stadium(view.scene,view.q); st.setMood('night',view.r); st.ledDraw(LEDS.map(l=>l[0]),LEDS.map(l=>[l[1],l[2]])); st.screenDraw((x,w,h)=>{x.fillStyle='#07110c';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.textAlign='center';x.font='400 300px Anton';x.fillText('11',w/2,h*.66);x.fillStyle='#ff5a36';x.font='800 76px Alexandria';x.fillText('ركلات الجزاء',w/2,h*.9)});
  const stage=new Stage(view,st), brain=new Brain(ls), ui=new UI(); prog(.92); await new Promise(r=>setTimeout(r,30)); const g=new Game({view,st,stage,brain,ui,sound,store,opt,late:true}); ui.bind(g); g.home(); window.__game=g; g.resized=()=>{ if(g.phase==='aim'||g.phase==='run')g.shootCam(); else if(g.phase==='kaim'||g.phase==='krun')g.keepCam(); };
  let last=performance.now(),acc=0,cnt=0,slowT=0; const loop=now=>{ requestAnimationFrame(loop); const dt=Math.max(0,(now-last)/1000); last=now; if(document.hidden)return; if(!g.paused&&!window.__hold)g.frame(Math.min(dt,.05)*(window.__speed||1));
    // adaptive resolution, then a lighter preset next time if that is not enough
    if(dt<.2){acc+=dt;cnt++} if(acc>1.2){ const fps=cnt/acc; acc=cnt=0; if(g.paused||query.get('q'))return; if(fps<38&&view.scale>.6){view.scale=Math.max(.6,view.scale-.12);view.resize()} else if(fps<26){ if(++slowT>4&&opt.q==='auto'&&!store.autoQ){store.autoQ=view.qname==='high'?'mid':'low';store.write()} } else if(fps>57&&view.scale<1&&slowT<2){view.scale=Math.min(1,view.scale+.06);view.resize()} } };
  g.frame(.016); prog(1); document.body.classList.remove('loading'); requestAnimationFrame(t=>{last=t;loop(t)}); document.addEventListener('visibilitychange',()=>{ last=performance.now(); sound.ctx&&(document.hidden?sound.ctx.suspend():sound.ctx.resume()); });
}
boot().catch(e=>{ console.error(e); prog(1,e.message==='webgl'?'جهازك أو متصفحك ما يدعم الرسم الثلاثي الأبعاد. جرّب متصفح ثاني.':'صار خطأ وإحنا نحمّل اللعبة. حدّث الصفحة وجرّب مرة ثانية.'); });
