// Keeper dives built for the exact spot being reached for (from the penalties game), plus getting up again.
import { NB, POSE, B, V, STAND, keyClip, mirrorClip, sample, normalize, reach, fk } from '../rig.js';
import { clamp } from '../gait.js';
const RAD=Math.PI/180;
const RDY={p:[0,.70,-.02],pr:[0,22,0],sp:[0,22,0],hd:[0,-26,0],lf:[.27,.1,.02,0,14,0],rf:[-.27,.1,.02,0,-14,0],lk:[.4,0,1],rk:[-.4,0,1],lh:[.38,-.34,.36],rh:[-.38,-.34,.36],le:[1,-.4,-.6],re:[-1,-.4,-.6]};
const mid=(clip,t)=>{ const p=new Float32Array(POSE); sample(clip,t,p); normalize(p); const X=fk(p).X; return V.lerp(X[B.LHand],X[B.RHand],.5); };

// time a keeper needs from the first push until the hands are there
const diveTime=(D,H)=>{ D=Math.abs(D); return D<1.05?.26+D*.13+Math.max(0,H-1.9)*.18:.30+D*.112+Math.max(0,H-1.5)*.05; };
function bigDive(D,H,T){ // D>0, to the keeper's left
  let ax=D,ay=H,clip; for(let it=0;it<3;it++){
    const th=clamp(98-24*ay+(ay<.4?2:0),46,96), s=Math.sin(th*RAD),c=Math.cos(th*RAD), L=1.13; const px=Math.max(.35,ax-L*s), py=clamp(ay-L*c,.24,1.32), dn=[-s,-c];
    const foot=(l,up,z)=>[px+dn[0]*l-c*up*0,Math.max(.1,py+dn[1]*l+up),z], air=Math.max(.16,T*.52);
    clip=keyClip([[0,RDY],
      [T*.30,{p:[.10+px*.05,.60,.0],pr:[0,16,14],sp:[0,14,6],hd:[8,-10,0],lf:[.46,.1,.05,0,34,0],rf:[-.25,.1,.0,8,-10,0],lh:[.44,-.12,.36],rh:[-.18,-.10,.42]}],
      [T*.52,{p:[px*.36,Math.max(.56,.62+(py-.62)*.42),.02],pr:[0,8,th*.50],sp:[0,4,th*.10],hd:[14,-4,-6],lf:[.50,.11,.05,18,34,0],rf:[-.10,.22,-.06,45,0,0],lh:[.36,.34,.30],rh:[.02,.36,.34],le:[.6,-1,-.2],re:[-.5,.2,-.8]}],
      [T,{p:[px,py,.02],pr:[0,3,th],sp:[0,-8,3],hd:[18,0,-10],lf:[...foot(.80,-.05,-.12),42,0,0,1],rf:[...foot(.60,.17,-.10),46,0,0,1],lk:[.2,-.3,1],rk:[0,.4,1],lh:[.17,.63,.16],rh:[.03,.65,.18],le:[.4,-1,-.2],re:[-.4,.5,-.6]}],
      [T+air*.62+.05,{p:[px+.34,.25,.0],pr:[0,6,84],sp:[0,2,-4],hd:[14,0,-14],lf:[px-.40,.12,-.06,42,0,0,1],rf:[px-.26,.34,.02,44,0,0,1],lh:[.16,.54,.24],rh:[.02,.56,.26]}],
      [T+air*.62+.32,{p:[px+.52,.175,.0],pr:[0,10,82],sp:[0,12,-12],hd:[4,-6,-12],lf:[px-.20,.12,.06,40,0,0,1],rf:[px-.06,.25,.24,40,0,0,1],lh:[.16,.34,.32],rh:[.0,.38,.34]}],
      [T+1.25,{p:[px+.56,.17,.0],pr:[0,12,80],sp:[0,26,-14],lf:[px-.10,.12,.18,36,0,0,1],rf:[px+.06,.22,.36,36,0,0,1],lh:[.14,.12,.32],rh:[-.02,.16,.34]}]],{fps:60});
    const h=mid(clip,T); ax+=(D-h[0])*.9; ay+=(H-h[1])*.8; }
  clip.rest=T+1.0; return clip; }
function smallDive(D,H,T){ // up to about a metre to the left: collapse, block or jump
  const px=D*.60, lean=D*26, low=H<.75, up=Math.max(0,H-1.72); const hy=Math.max(.13,H);
  const main=low?{p:[px,.44+.10*D,.08],pr:[0,30,lean*.8],sp:[0,34,lean*.2],hd:[0,-6,0],lf:[px+.34,.1,.10,0,30,0],rf:[px-.36,.12,-.14,32,-20,0],lk:[.8,.2,1],rk:[-.5,-.3,1]}
    :{p:[px,.80+Math.min(.40,up)*.95+(H>1.2?.06:-.06),.03],pr:[0,10-up*14,lean],sp:[0,up>.05?-8:12,lean*.25],hd:[0,up>.05?-14:4,0],lf:[px+.26,.1+up*.8,.02,up>.05?34:0,14,0],rf:[px-.28,.11+up*.9,-.04,up>.05?38:12,-14,0]};
  const hz=low?.40:H>1.8?.24:.38, hands={lh:[D+.10,hy,hz,1],rh:[D-.10,hy,hz,1],le:low?[1,.3,-.4]:[1,-.6,-.4],re:low?[-1,.3,-.4]:[-1,-.6,-.4]};
  const land={...STAND,p:[px,.74,.04],pr:[0,16,lean*.3],sp:[0,18,0],hd:[0,-8,0],lf:[px+.24,.1,.04,0,14,0],rf:[px-.26,.1,-.04,0,-14,0],lh:[.24,-.24,.36],rh:[-.24,-.24,.36],le:[1,-.5,-.5],re:[-1,-.5,-.5]};
  const clip=keyClip([[0,RDY],[T*.42,{p:[px*.4,low?.56:.60,.02],pr:[0,20,lean*.5],lf:[.27+px*.8,.1,.04,0,18,0],rf:[-.27+px*.2,.1,.0,8,-14,0],lh:[.22,low?-.46:-.14+up*.3,.40],rh:[-.22,low?-.46:-.14+up*.3,.40]}],[T,{...main,...hands}],[T+.14,{...main,...hands}],[T+.55,low?{...main,...hands,p:[px,.42,.10],lh:[D+.1,.16,.36,1],rh:[D-.1,.16,.36,1]}:land],[T+1.2,land]],{fps:60}); clip.rest=T+.75; return clip; }
const cache=new Map();
export function diveClip(D,H){ const s=D<0?-1:1,a=Math.min(3.35,Math.abs(D)); H=clamp(H,.12,2.45); const T=diveTime(a,H),key=`${Math.round(a*12)}_${Math.round(H*12)}_${s}`; let c=cache.get(key); if(!c){ c=a<1.05?smallDive(a,H,T):bigDive(a,H,T); if(s<0)c={...mirrorClip(c),rest:c.rest}; c.T=T; c.big=a>=1.05; if(cache.size>90)cache.clear(); cache.set(key,c); } return c; }
// nothing may sink into the grass: arms and feet are lifted back onto it
export function ground(out){ for(let it=0;it<2;it++){ const X=fk(out).X; for(const[L,s,e,h]of[['LA',B.LArm,B.LFore,B.LHand],['RA',B.RArm,B.RFore,B.RHand]])if(X[h][1]<.075||X[e][1]<.065){ const t=[X[h][0],Math.max(.08,X[h][1]),X[h][2]+(it?.05:0)]; reach(out,L,t,1,X[e][1]<.065?[0,1,.5]:undefined); } for(const[L,f]of[['LL',B.LFoot],['RL',B.RFoot]])if(X[f][1]<.08)reach(out,L,[X[f][0],.085,X[f][2]],1); normalize(out); } }
const side=(k,s)=>s<0?mirrorClip(k):k;
let UP,CEL; function extras(){ if(UP)return; const rest={p:[0,.17,0],pr:[0,12,80],sp:[0,26,-14],hd:[4,-6,-12],lf:[-.66,.12,.18,36,0,0,1],rf:[-.50,.22,.36,36,0,0,1],lk:[.2,-.3,1],rk:[0,.4,1],lh:[.14,.12,.32],rh:[-.02,.16,.34],le:[.4,-1,-.2],re:[-.4,.5,-.6]};
  const kneel={p:[-.22,.46,.05],pr:[0,34,20],sp:[0,26,0],hd:[0,-20,0],lf:[-.12,.12,-.34,58,0,0],lk:[.2,-1,.7],rf:[-.40,.1,.26,0,-10,0],rk:[-.3,.4,1],lh:[.20,.09,.34,1],rh:[-.20,-.10,.36],le:[1,.4,-.2],re:[-1,-.5,-.4]};
  UP=keyClip([[0,rest],[.42,{...rest,p:[-.06,.24,.0],pr:[0,24,58],sp:[0,36,0],lf:[-.40,.12,-.10,40,0,0],rf:[-.46,.12,.26,8,-10,0],rk:[-.3,1,.6],lh:[.30,.06,.36,1],rh:[-.04,.08,.46,1],le:[1,.5,0],re:[-1,.5,.2]}],[.85,kneel],[1.25,{...STAND,p:[-.24,.72,.06],pr:[0,22,4],sp:[0,20,0],hd:[0,-16,0],lf:[-.10,.1,-.05,6,8,0],rf:[-.38,.1,.18,0,-8,0]}],[1.65,{...STAND,p:[-.24,.885,.04],lf:[-.12,.085,.0,0,8,0],rf:[-.35,.085,.04,0,-8,0]}]],{fps:60}); }

const up={}; export function UPC(D){ extras(); const s=D<0?-1:1; return up[s]??=side(UP,s); }
