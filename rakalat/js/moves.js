// Motion library: captured human motion (CMU mocap + Rocketbox) plus hand-keyed football actions.
import { NB, POSE, B, keyClip, mirrorClip, fk, STAND, V, sample, normalize } from './rig.js';
// binary data travels as base64 inside a json array
export const packed=u=>fetch(u).then(r=>r.json()).then(([s])=>{const t=atob(s),b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i);return b.buffer});
export const clips = {}; let ready;
export function loadMoves(raw){ return ready??=(async()=>{
  const [m,b]=raw||await Promise.all([fetch('assets/moves.json').then(r=>r.json()),packed('assets/moves.data.json')]); const s=new Int16Array(b);
  for(const n in m){ const c=m[n],d=new Float32Array(c.f*POSE); for(let f=0;f<c.f;f++)for(let k=0;k<POSE;k++)d[f*POSE+k]=s[c.o+f*POSE+k]/(k<NB*4?32767:8000); clips[n]={data:d,frames:c.f,fps:(c.f-1)/c.d,dur:c.d,loop:!!c.l,stride:c.s}; }
  build(); for(const n of Object.keys(clips))if(!clips[n].loop||/gk|agony|hold/.test(n))clips[n+'_m']=mirrorClip(clips[n]);
})(); }

function build(){
  const K=(n,keys,o)=>{clips[n]=keyClip(keys,o)};
  // --- goalkeeper ---
  const rdy={p:[0,.70,-.02],pr:[0,22,0],sp:[0,22,0],hd:[0,-26,0],lf:[.27,.1,.02,0,14,0],rf:[-.27,.1,.02,0,-14,0],lk:[.4,0,1],rk:[-.4,0,1],lh:[.38,-.34,.36],rh:[-.38,-.34,.36],le:[1,-.4,-.6],re:[-1,-.4,-.6]};
  K('gkready',[[0,rdy],[.5,{...rdy,p:[.03,.73,-.02]}],[1,{...rdy,p:[0,.69,-.02]}],[1.5,{...rdy,p:[-.03,.73,-.02]}],[2,rdy]],{loop:true});
  const hold={...STAND,p:[0,.875,0],sp:[0,6,0],hd:[0,4,0],lh:[.13,-.24,.34],rh:[-.13,-.24,.34],le:[1,-.6,-.4],re:[-1,-.6,-.4]};
  K('gkhold',[[0,hold],[1.2,{...hold,sp:[8,6,0],hd:[22,0,0]}],[2.6,{...hold,sp:[-6,6,0],hd:[-24,0,0]}],[4,hold]],{loop:true});
  K('gkcatch',[[0,rdy],[.18,{...rdy,p:[0,.60,.02],lh:[.12,-.42,.46],rh:[-.12,-.42,.46]}],[.4,{...rdy,p:[0,.72,0],sp:[0,34,0],lh:[.12,-.26,.30],rh:[-.12,-.26,.30]}],[.8,hold]]);
  K('gkpick',[[0,rdy],[.25,{p:[0,.50,.02],pr:[0,44,0],sp:[0,40,0],hd:[0,-20,0],lf:[.16,.1,.10,0,10,0],rf:[-.16,.12,-.22,30,-10,0],lh:[.10,.12,.42,1],rh:[-.10,.12,.42,1]}],[.5,{p:[0,.62,0],pr:[0,30,0],sp:[0,34,0],lh:[.11,-.30,.34],rh:[-.11,-.30,.34]}],[.95,hold]]);
  // --- upper-body layers (used on top of running legs) ---
  const L=(n,k,t=.18)=>K(n,[[0,STAND],[t,{...STAND,...k}],[2,{...STAND,...k}]]);
  L('pull',{sp:[-14,14,0],lh:[.14,-.10,.56],le:[1,-.5,-.2],rh:[-.34,-.38,-.12]}); L('pull2',{sp:[0,18,0],lh:[.20,-.05,.50],rh:[-.20,-.05,.50],le:[1,-.3,-.2],re:[-1,-.3,-.2]});
  L('pulled',{sp:[10,-24,0],hd:[0,-18,0],lh:[.52,.06,.16],rh:[-.50,.16,.10],le:[1,-.2,-.6],re:[-1,-.2,-.6]},.22);
  L('armwide',{sp:[0,2,-6],lh:[.56,.12,.12],le:[.4,-1,-.4],rh:[-.44,-.28,.04]},.2); L('armup',{sp:[0,0,-4],lh:[.32,.46,.10],le:[1,-.1,-.3],rh:[-.42,-.30,.04]},.2);
  L('armsback',{sp:[0,8,0],lh:[.10,-.46,-.24],rh:[-.08,-.44,-.24],le:[1,.1,-.6],re:[-1,.1,-.6]},.25); L('armstuck',{sp:[10,4,0],lh:[.16,-.30,.16],rh:[-.14,-.28,.18],le:[.8,-1,-.3],re:[-.8,-1,-.3]},.2);
  L('appeal',{sp:[0,-6,0],hd:[0,-10,0],lh:[.44,.30,.26],rh:[-.44,.30,.26],le:[1,-.4,-.3],re:[-1,-.4,-.3]},.3); L('handclaim',{sp:[0,0,0],hd:[0,-6,0],rh:[-.24,.40,.12],re:[-1,-.2,.1],lh:[.0,.22,.28],le:[1,0,.4]},.3);
  L('cele',{sp:[0,-10,0],hd:[0,-14,0],lh:[.54,.10,.02],rh:[-.54,.10,.02],le:[0,-1,-.3],re:[0,-1,-.3]},.3); L('headhands',{sp:[0,4,0],hd:[0,10,0],lh:[.13,.26,.02],rh:[-.13,.26,.02],le:[1,.4,.4],re:[-1,.4,.4]},.35);
  L('innocent',{sp:[0,2,0],lh:[.42,.02,.30],rh:[-.42,.02,.30],le:[.7,-1,-.4],re:[-.7,-1,-.4]},.3);
}
// where a joint is (in character space) at time t of a clip
export function jointAt(clip,t,j){ const p=new Float32Array(POSE); sample(clip,t,p); normalize(p); return fk(p).X[j]; }
export { B, V };
