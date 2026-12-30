// The goalkeeper's body: stance on the line, dives built for the exact spot being reached for, contact with the ball, getting up.
import { NB, POSE, B, V, STAND, keyClip, mirrorClip, sample, blend, blendUpper, normalize, reach, fk } from './rig.js';
import { clips } from './moves.js';
import { Mover, lookAt, toWorld, toLocal, sm, clamp } from './gait.js';
import { GX, R } from './flight.js';

export const LINE=GX-.28, YAW=-Math.PI/2, RAD=Math.PI/180; // stands on the line facing the taker; body left is world +z
const RDY={p:[0,.70,-.02],pr:[0,22,0],sp:[0,22,0],hd:[0,-26,0],lf:[.27,.1,.02,0,14,0],rf:[-.27,.1,.02,0,-14,0],lk:[.4,0,1],rk:[-.4,0,1],lh:[.38,-.34,.36],rh:[-.38,-.34,.36],le:[1,-.4,-.6],re:[-1,-.4,-.6]};
const mid=(clip,t)=>{ const p=new Float32Array(POSE); sample(clip,t,p); normalize(p); const X=fk(p).X; return V.lerp(X[B.LHand],X[B.RHand],.5); };

// time a keeper needs from the first push until the hands are there
export const diveTime=(D,H)=>{ D=Math.abs(D); return D<1.05?.26+D*.13+Math.max(0,H-1.9)*.18:.30+D*.112+Math.max(0,H-1.5)*.05; };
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
function ground(out){ for(let it=0;it<2;it++){ const X=fk(out).X; for(const[L,s,e,h]of[['LA',B.LArm,B.LFore,B.LHand],['RA',B.RArm,B.RFore,B.RHand]])if(X[h][1]<.075||X[e][1]<.065){ const t=[X[h][0],Math.max(.08,X[h][1]),X[h][2]+(it?.05:0)]; reach(out,L,t,1,X[e][1]<.065?[0,1,.5]:undefined); } for(const[L,f]of[['LL',B.LFoot],['RL',B.RFoot]])if(X[f][1]<.08)reach(out,L,[X[f][0],.085,X[f][2]],1); normalize(out); } }
const side=(k,s)=>s<0?mirrorClip(k):k;
let UP,CEL; function extras(){ if(UP)return; const rest={p:[0,.17,0],pr:[0,12,80],sp:[0,26,-14],hd:[4,-6,-12],lf:[-.66,.12,.18,36,0,0,1],rf:[-.50,.22,.36,36,0,0,1],lk:[.2,-.3,1],rk:[0,.4,1],lh:[.14,.12,.32],rh:[-.02,.16,.34],le:[.4,-1,-.2],re:[-.4,.5,-.6]};
  const kneel={p:[-.22,.46,.05],pr:[0,34,20],sp:[0,26,0],hd:[0,-20,0],lf:[-.12,.12,-.34,58,0,0],lk:[.2,-1,.7],rf:[-.40,.1,.26,0,-10,0],rk:[-.3,.4,1],lh:[.20,.09,.34,1],rh:[-.20,-.10,.36],le:[1,.4,-.2],re:[-1,-.5,-.4]};
  UP=keyClip([[0,rest],[.42,{...rest,p:[-.06,.24,.0],pr:[0,24,58],sp:[0,36,0],lf:[-.40,.12,-.10,40,0,0],rf:[-.46,.12,.26,8,-10,0],rk:[-.3,1,.6],lh:[.30,.06,.36,1],rh:[-.04,.08,.46,1],le:[1,.5,0],re:[-1,.5,.2]}],[.85,kneel],[1.25,{...STAND,p:[-.24,.72,.06],pr:[0,22,4],sp:[0,20,0],hd:[0,-16,0],lf:[-.10,.1,-.05,6,8,0],rf:[-.38,.1,.18,0,-8,0]}],[1.65,{...STAND,p:[-.24,.885,.04],lf:[-.12,.085,.0,0,8,0],rf:[-.35,.085,.04,0,-8,0]}]],{fps:60}); }
// what the ball can hit: [from, to, radius, kind]
const CAPS=[[B.LFore,B.LHand,.055,'arm'],[B.RFore,B.RHand,.055,'arm'],[B.LArm,B.LFore,.065,'arm'],[B.RArm,B.RFore,.065,'arm'],[B.Pelvis,B.Spine2,.165,'body'],[B.Spine2,B.Neck,.15,'body'],[B.Neck,B.Head,.12,'head'],[B.LThigh,B.LCalf,.09,'leg'],[B.LCalf,B.LFoot,.062,'leg'],[B.LFoot,B.LToe,.055,'leg'],[B.RThigh,B.RCalf,.09,'leg'],[B.RCalf,B.RFoot,.062,'leg'],[B.RFoot,B.RToe,.055,'leg']];

export class Keeper{
  constructor(){ extras(); this.pose=new Float32Array(POSE); this.k=new Float32Array(POSE); this.t2=new Float32Array(POSE); this.scale=1.05; this.m=new Mover(LINE,0,YAW); this.root={x:LINE,z:0,yaw:YAW}; this.J0=null; this.J1=[]; this.reach=1; this.reset(); }
  reset(z=0){ this.state='ready'; this.t=0; this.z=z; this.tz=z; this.dive=null; this.hold=false; this.touches=0; this.touched=null; this.look=null; this.alert=0; this.hop=0; this.kb=9; this.aim=null; this.root={x:LINE,z,yaw:YAW}; Object.assign(this.m,{x:LINE,z,yaw:YAW,dir:YAW,v:0,vx:0,vz:0,tx:LINE,tz:z,acts:[],face:YAW,max:1.4,lockFace:true,idle:'idle2'}); this.J0=null; }
  // z,y: where on the goal line the hands should go; skill >1 is quicker
  go(z,y,skill=1){ if(this.state!=='ready')return; const D=(z-this.root.z)/this.scale,H=y/this.scale; this.clip=diveClip(D,H); this.adapted=false; this.D=D; this.H=H; this.rate=skill; this.T=this.clip.T/skill; this.k.set(this.pose); this.kb=0; this.state='dive'; this.t=0; this.aim=[z,y]; }
  // the ball is seen while the body is already moving: bend the dive towards it, within limits
  adapt(z,y,m){ if(this.state!=='dive'||this.adapted||this.t*this.rate>this.clip.T*.72)return; this.adapted=true; const D=this.D+clamp((z-this.z)/this.scale-this.D,-m*.6,m*.6),H=this.H+clamp(y/this.scale-this.H,-m,m); if(D*this.D<0)return; const u=this.t*this.rate/this.clip.T,c=diveClip(D,H); if(c.big!==this.clip.big&&u>.4)return; this.clip=c; this.D=D; this.H=H; this.t=u*c.T/this.rate; this.T=c.T/this.rate; this.k.set(this.pose); this.kb=0; }
  // a late correction of the hands towards the real ball
  track(ball,arrive){ this.ball=ball; this.arrive=arrive; }
  step(dt,clock){ this.t+=dt; this.kb+=dt; const out=this.pose; let r=this.root;
    if(this.state==='ready'){ this.z+=clamp(this.tz-this.z,-1.1*dt,1.1*dt); const mv=Math.abs(this.tz-this.z)>.01; this.m.z=this.z; r=this.m.pose(out,clock,null); r.x=LINE; r.z=this.z; const a=this.alert; if(a>0){ sample(clips.gkready,clock*(1.1+a*.9),this.t2); normalize(this.t2); blend(out,this.t2,sm(a)); if(this.hop>0){ this.hop-=dt; const u=1-this.hop/.34; out[89]+=Math.sin(Math.PI*clamp(u,0,1))*.07-(u>.8?.03:0); } if(mv){ const w=Math.sin(clock*11)*.04; out[89]+=Math.abs(w); } normalize(out); } if(this.gest){ const g=this.gest,c=clips[g.c],s=clock-g.t; const w=sm(s/.2)*(1-sm((s-g.d+.25)/.25)); if(s>g.d)this.gest=null; else{ sample(c,s,this.t2); normalize(this.t2); g.up?blendUpper(out,this.t2,w):blend(out,this.t2,w); normalize(out);} } if(this.look)lookAt(out,r,this.look,.7); }
    else if(this.state==='dive'){ const s=this.t*this.rate; sample(this.clip,s,out); normalize(out); if(this.kb<.12){blend(out,this.k,1-sm(this.kb/.12));normalize(out)} r={x:LINE,z:this.z,yaw:YAW};
      if(this.ball&&!this.hold){ const b=this.ball,e=b.p[0]-LINE; if(b.live&&e<1.9&&e>-7){ // hands go for the ball itself
          const X=fk(out).X, l=toLocal(r,b.at?b.at:b.p,this.scale); const tt=this.arrive?this.arrive():0; const w0=sm(1-(tt-.0)/.24)*sm((this.t+.02)/(this.T*.55)); for(const[L,j,ox] of[['LA',B.LHand,.085],['RA',B.RHand,-.085]]){ const tgt=[l[0]+ox*(this.clip.big?.5:1)-Math.sign(this.D||1)*.06,l[1]+(this.clip.big?(L===(this.D>0?'LA':'RA')?-.05:.07):-.02),Math.max(.12,Math.min(.55,l[2]))-.04],d=V.dist(tgt,X[j]),mx=.60*this.reach; const k=w0*(d<mx?1:Math.max(0,1-(d-mx)/.35)); if(k>.01){ const pt=d>mx?V.add(X[j],V.mul(V.sub(tgt,X[j]),mx/d)):tgt; reach(out,L,pt,k); } } normalize(out); } }
      if(s>=this.clip.rest){ if(this.clip.big){ this.state='down'; this.k.set(out); this.kb=0; this.t=0; } else if(s>=this.clip.rest+.1){ this.stand(out,r); } } }
    else if(this.state==='down'){ sample(this.clip,this.clip.dur,out); normalize(out); if(this.kb<.2){blend(out,this.k,1-sm(this.kb/.2));normalize(out)} r={x:LINE,z:this.z,yaw:YAW}; if(this.hold)this.cuddle(out); if(this.t>(this.lie??.5)){ this.state='up'; this.t=0; this.base=out[88]; this.k.set(out); this.kb=0; } }
    else if(this.state==='up'){ const c=side(UP,this.D),k=sample(c,this.t,out); normalize(k); out[88]+=this.base; if(this.kb<.25){blend(out,this.k,1-sm(this.kb/.25));normalize(out)} r={x:LINE,z:this.z,yaw:YAW}; if(this.hold)this.cuddle(out); if(this.t>=c.dur)this.stand(out,r); }
    else { this.m.lockFace=false; this.m.step(dt); r=this.m.pose(out,clock,this.look); if(this.kb<.4){blend(out,this.k,1-sm(this.kb/.4));normalize(out)} if(this.hold){sample(clips.gkhold,clock,this.t2);normalize(this.t2);blendUpper(out,this.t2,1);normalize(out)} }
    if(this.state!=='ready'&&this.state!=='after')ground(out);
    this.root=r; const X=fk(out).X; this.J0=this.J1.length?this.J1:null; this.J1=X.map(p=>toWorld(r,p,this.scale)); for(const[h,f]of[[B.LHand,B.LFore],[B.RHand,B.RFore]]){ const a=this.J1[f],b=this.J1[h],d=V.norm(V.sub(b,a)); this.J1[h===B.LHand?NB:NB+1]=V.add(b,V.mul(d,.09)); } if(!this.J0)this.J0=this.J1; this.fr=0; this.dt=dt; return r; }
  // the standing body takes over where the clip ended
  stand(out,r){ const off=toWorld(r,[out[88],0,0],this.scale); this.k.set(out); this.k[88]=0; this.kb=0; this.state='after'; this.t=0; Object.assign(this.m,{x:off[0],z:off[2],yaw:YAW,dir:YAW,v:0,vx:0,vz:0,tx:off[0],tz:off[2],acts:[],face:YAW,ph:0}); }
  cuddle(out){ const X=fk(out).X,c=X[3],P=[c[0]+(X[5][0]-c[0])*.2,Math.max(.16,c[1]+.02),c[2]+.30]; reach(out,'LA',[P[0]+(this.D>0?.02:.12),P[1]-.02,P[2]],.9); reach(out,'RA',[P[0]-(this.D>0?.12:.02),P[1]+.02,P[2]],.9); normalize(out); }
  gesture(c,clock,d=1.2,up=true){ this.gest={c,t:clock,d,up}; }
  hands(){ const J=this.J1; return V.lerp(J[NB],J[NB+1],.5); }
  // called from inside the ball's integration; returns true on a touch
  hit(ball,h){ if(!this.J0||ball.held||ball.p[0]<GX-2.6||ball.inside&&ball.p[0]>GX+.7)return false; this.fr=Math.min(1,this.fr+h/this.dt); const u=this.fr,p=ball.p; const P=i=>V.lerp(this.J0[i],this.J1[i],u), W=i=>V.mul(V.sub(this.J1[i],this.J0[i]),1/this.dt);
    if(ball.t-(this.lastT??-1)<.05&&ball.t>=(this.lastT??0))return false;
    const gl=.112*this.scale, dl=[],G=[NB,NB+1]; for(const g of G)dl.push(V.dist(p,P(g))); const near=Math.min(...dl);
    if(near<gl+R){ const g=G[dl.indexOf(near)],c=P(g),n=V.norm(V.sub(p,c)),hv=W(g),both=Math.max(...dl)<gl+R+.13,rel=V.sub(ball.v,hv),sp=V.len(rel); this.lastT=ball.t; this.touches++; const square=-V.dot(V.norm(rel),n);
      if(both&&sp<(this.grip??19)&&square>.45){ this.hold=true; ball.held=this; ball.live=false; ball.v=[0,0,0]; ball.ev.push({k:'catch',p:[...p],v:sp}); this.touched='catch'; return true; }
      this.deflect(ball,n,hv,both?.95:.72,.28,both?1.2:.8); const wide=Math.sign(p[2]-0)||1; ball.v[2]+=wide*(1.6+Math.random()*1.6)*(both?1:.5); if(ball.v[1]<1.5)ball.v[1]+=Math.random()*1.6; ball.ev.push({k:'save',p:[...p],v:sp,g}); this.touched='hand'; return true; }
    for(const[a,b,rad,kind]of CAPS){ const A=P(a),C=P(b),d=V.sub(C,A),l=V.dot(d,d)||1,t=clamp(V.dot(V.sub(p,A),d)/l,0,1),q=V.add(A,V.mul(d,t)),D=V.dist(p,q); if(D<rad*this.scale+R){ const n=V.norm(V.sub(p,q)),hv=W(b),sp=V.len(V.sub(ball.v,hv)); this.lastT=ball.t; this.touches++; this.deflect(ball,n,hv,kind==='arm'?.7:kind==='leg'?.85:.95,kind==='body'?.25:.4,0); for(let i=0;i<3;i++)ball.p[i]+=n[i]*(rad*this.scale+R-D); ball.ev.push({k:'block',p:[...p],v:sp,kind}); this.touched??='body'; return true; } }
    return false; }
  deflect(ball,n,hv,m,e,push){ const rel=V.sub(ball.v,hv),vn=V.dot(rel,n); if(vn<0){ const j=-(1+e)*vn*m; ball.v=V.add(ball.v,V.mul(n,j)); } ball.v[0]-=push*2.2; ball.w=ball.w.map(x=>x*.4); }
}
