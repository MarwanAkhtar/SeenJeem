// Deterministic play engine: a scenario is a pure function of time, so the VAR room can scrub it freely.
import { NB, POSE, B, V, Q, fk, sample, blend, blendUpper, normalize, reach, mirror, getQ } from './rig.js?v=d323dc2c';
import { clips } from './moves.js?v=d323dc2c';

export const HZ=60; const TAU=Math.PI*2;
const clamp=(x,a,b)=>x<a?a:x>b?b:x, sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}; export { clamp, sm };
export const angd=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
export function rng(seed){let s=seed>>>0||1;const f=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};f.r=(a,b)=>a+(b-a)*f();f.i=(a,b)=>Math.floor(f.r(a,b+1));f.pick=a=>a[Math.floor(f()*a.length)];f.chance=p=>f()<p;return f}

// ---- walking / running ----------------------------------------------------
const GAIT=[['walk',1.01],['walkf',1.5],['jog',2.41],['run',2.88],['sprint',5.84]], STR=[1.21,1.6,1.85,2.11,3.5];
export function stride(v){ if(v<=1.01)return 1.21; for(let i=0;i<4;i++){const a=GAIT[i][1],b=GAIT[i+1][1];if(v<b)return STR[i]+(STR[i+1]-STR[i])*(v-a)/(b-a)} return 3.5+Math.min(.75,(v-5.84)*.28); }
const t1=new Float32Array(POSE),t2=new Float32Array(POSE),t3=new Float32Array(POSE);
export function locoPose(out,v,rel,phase,t,o={}){ // rel: travel direction relative to facing (radians, + = to the left)
  const idle=clips[o.idle||'idle']; sample(idle,t+(o.seed||0)*3.1,out); if(v<.05)return normalize(out);
  let back=Math.abs(rel)>1.85, leg=back?angd(Math.PI,rel):rel; leg=clamp(leg,-1.15,1.15); const ph=back?1-phase:phase;
  let i=0; while(i<3&&v>GAIT[i+1][1])i++; const a=clips[GAIT[i][0]],b=clips[GAIT[i+1][0]],u=clamp((v-GAIT[i][1])/(GAIT[i+1][1]-GAIT[i][1]),0,1);
  sample(a,ph*a.dur,t1); sample(b,ph*b.dur,t2); blend(t1,t2,u); if(v>6.2){t1[89]-=.0}
  if(leg){ const q=Q.ax(0,1,0,leg*.85),qi=Q.ax(0,1,0,-leg*.85/3); const p=Q.mul(q,getQ(t1,0)); t1.set(p,0); for(const s of[1,2,3])t1.set(Q.mul(qi,getQ(t1,s)),s*4); }
  if(o.arms!==undefined){} blend(out,t1,sm(v/.9)); return normalize(out);
}
// ---- one player's scripted performance ------------------------------------
export class Track{
  constructor(sim,o){ this.sim=sim; Object.assign(this,{team:0,role:'field',seed:Math.random()*10,way:[],acts:[],faces:[],reaches:[],idle:'idle',look:'ball',hands:null,scale:1},o); this.key=o.key; }
  path(...p){ for(const q of p)this.way.push(q); return this; }                      // [t,x,z]
  act(clip,t,o={}){ this.acts.push({clip,t,in:.14,out:.22,rate:1,...o}); this.dirty=true; return this; } // full body unless layer:'up'
  face(t0,t1,what){ this.faces.push([t0,t1,what]); return this; }                     // 'ball' | angle | key
  touch(limb,t,pt,w=.12,w2){ this.reaches.push({limb,t,pt,w,w2:w2||w}); return this; }  // IK contact at time t with a point (array or fn)
  // position by smooth interpolation through way points
  build(T){
    const n=this.n=Math.ceil(T*HZ)+2, W=this.way; W.sort((a,b)=>a[0]-b[0]); if(W.length<1)W.push([0,0,0]); const X=this.X=new Float32Array(n),Z=this.Z=new Float32Array(n),S=this.S=new Float32Array(n),D=this.D=new Float32Array(n),Y=this.Y=new Float32Array(n),P=this.P=new Float32Array(n),AF=this.AF=new Float32Array(n),AL=this.AL=new Float32Array(n);
    const m=W.length, tan=k=>{ if(m<2)return[0,0]; const s=(a,b)=>{const d=W[b][0]-W[a][0];return[(W[b][1]-W[a][1])/d,(W[b][2]-W[a][2])/d]}; if(W[k][3])return[W[k][3],W[k][4]]; if(k===0)return s(0,1); if(k===m-1)return W[k].stop?[0,0]:s(m-2,m-1); const a=s(k-1,k),b=s(k,k+1),la=Math.hypot(...a),lb=Math.hypot(...b); if(la<.05||lb<.05)return[0,0]; return[(a[0]+b[0])/2,(a[1]+b[1])/2]; };
    const tn=W.map((_,k)=>tan(k)); let k=0;
    for(let i=0;i<n;i++){ const t=i/HZ; while(k<m-2&&t>=W[k+1][0])k++; if(m<2||t<=W[0][0]){X[i]=W[0][1]+(m>1?tn[0][0]*(t-W[0][0]):0);Z[i]=W[0][2]+(m>1?tn[0][1]*(t-W[0][0]):0)}else if(t>=W[m-1][0]){const e=t-W[m-1][0],c=(1-Math.exp(-2.6*e))/2.6;X[i]=W[m-1][1]+tn[m-1][0]*c;Z[i]=W[m-1][2]+tn[m-1][1]*c}
      else{const a=W[k],b=W[k+1],d=b[0]-a[0],u=(t-a[0])/d,u2=u*u,u3=u2*u;const h=(q,j)=>(2*u3-3*u2+1)*a[q]+(u3-2*u2+u)*d*tn[k][j]+(-2*u3+3*u2)*b[q]+(u3-u2)*d*tn[k+1][j];X[i]=h(1,0);Z[i]=h(2,1)} }
    this.motion(n); }
  motion(n){ const {X,Z,S,D,Y,P,AF,AL}=this; let ph=(this.seed*.37)%1, yaw=null, lastDir=null;
    for(let i=0;i<n;i++){ const a=Math.max(0,i-2),b=Math.min(n-1,i+2),dx=(X[b]-X[a])*HZ/(b-a),dz=(Z[b]-Z[a])*HZ/(b-a); S[i]=Math.hypot(dx,dz); D[i]=S[i]>.12?Math.atan2(dx,dz):(lastDir??(this.yaw0??0)); lastDir=D[i]; }
    for(let i=0;i<n;i++){ const t=i/HZ; let want=S[i]>.6?D[i]:null; const f=this.faces.find(f=>t>=f[0]&&t<f[1]); const look=f?f[2]:(want===null?this.look:null);
      if(look!==null&&look!==undefined){ if(typeof look==='number')want=look; else { let p; if(look==='ball')p=this.sim.ballAt(t); else {const o=this.sim.byKey[look]; p=o?.X?[o.X[Math.min(i,o.n-1)],0,o.Z[Math.min(i,o.n-1)]]:null} if(p&&Math.hypot(p[0]-X[i],p[2]-Z[i])>.35)want=Math.atan2(p[0]-X[i],p[2]-Z[i]); } }
      if(want===null)want=yaw??this.yaw0??0; if(yaw===null)yaw=want; const d=angd(yaw,want),mx=(S[i]>3?5.5:7.5)/HZ; yaw+=clamp(d*.16,-mx,mx); Y[i]=yaw;
      const v=S[i]; ph+=v/stride(v)/HZ; P[i]=ph; const j=Math.max(0,i-6),k=Math.min(n-1,i+6),dt=(k-j)/HZ; AF[i]=(S[k]-S[j])/dt; AL[i]=v>1.5?angd(D[j],D[k])/dt*v:0; }
    this.y0=Y[0]; }
  idx(t){ const x=clamp(t*HZ,0,this.n-1.001),i=Math.floor(x); return[i,x-i]; }
  root(t){ const[i,u]=this.idx(t),L=a=>a[i]+(a[i+1]-a[i])*u; const y=this.Y[i]+angd(this.Y[i],this.Y[i+1])*u; return{x:L(this.X),z:L(this.Z),yaw:y,v:L(this.S),dir:this.D[i],ph:L(this.P),af:L(this.AF),al:L(this.AL)}; }
  // full pose at scenario time t. warp: speed factor while the game is being stopped
  pose(t,out,o={}){
    const r=this.root(t), v=r.v*(o.k??1), ta=o.ta??t; locoPose(out,v,v>.3?angd(r.yaw,r.dir):0,((r.ph%1)+1)%1,o.clock??t,this);
    let full=0;
    for(const a of this.acts){ const c=clips[a.clip]; if(!c){console.warn('clip',a.clip);continue} const s=(ta-a.t)*a.rate+(a.at||0); if(ta<a.t-a.in*.5)continue; const end=a.loop?1e9:(a.until??(a.t+(c.dur-(a.at||0))/a.rate)); let w=sm((ta-a.t+a.in*.5)/a.in); if(!a.hold)w*=1-sm((ta-end+a.out)/a.out); if(a.gkidle){const b=this.sim.ballAt(t);w*=1-sm((Math.hypot(b[0]-r.x,b[2]-r.z)-24)/10)} if(w<=0)continue;
      if(a.loop){ sample(c,s,t3) } else sample(c,Math.max(0,s),t3); normalize(t3);
      if(a.layer==='up')blendUpper(out,t3,w*(a.w??1)); else { blend(out,t3,w); full=Math.max(full,w); } normalize(out); }
    // lean into acceleration and turns
    if(full<1&&v>.4){ const k=(1-full)*(o.k??1),pi=clamp(r.af*.016,-.14,.16)*k, ro=clamp(r.al*.020,-.22,.22)*k; if(Math.abs(pi)+Math.abs(ro)>.004){ const q=Q.mul(Q.ax(1,0,0,pi),Q.ax(0,0,1,-ro)); out.set(Q.mul(q,getQ(out,0)),0); const p=Q.rot(q,[out[88],out[89],out[90]]); out[88]=p[0];out[89]=p[1]-.0;out[90]=p[2]; } }
    // eyes on the ball
    if(this.look&&full<.95&&!o.nolook){ const bp=typeof this.look==='string'&&this.look!=='ball'?this.sim.headOf(this.look,t):this.sim.ballAt(t); if(bp)lookAt(out,r,bp,.8*(1-full)*(this.lookW??1)); }
    for(const c of this.reaches){ const d=ta-c.t; const w=d<0?sm(1+d/c.w):sm(1-d/c.w2); if(w<=0)continue; const p=typeof c.pt==='function'?c.pt(t):c.pt; if(!p)continue; reach(out,c.limb,toLocal(r,p,this.scale),w,c.pole); normalize(out); }
    return r; }
  joint(t,j){ const p=new Float32Array(POSE),r=this.pose(t,p); return toWorld(r,fk(p).X[j],this.scale); }
  joints(t){ const p=new Float32Array(POSE),r=this.pose(t,p); return fk(p).X.map(x=>toWorld(r,x,this.scale)); }
}
export function toWorld(r,p,s=1){const c=Math.cos(r.yaw),n=Math.sin(r.yaw);return[r.x+(p[0]*c+p[2]*n)*s,p[1]*s,r.z+(-p[0]*n+p[2]*c)*s]}
export function toLocal(r,p,s=1){const c=Math.cos(r.yaw),n=Math.sin(r.yaw),x=p[0]-r.x,z=p[2]-r.z;return[(x*c-z*n)/s,p[1]/s,(x*n+z*c)/s]}
export function lookAt(pose,r,pt,w){ const l=toLocal(r,pt),yaw=Math.atan2(l[0],l[2]); if(Math.abs(yaw)>2.4)w*=.3; const y=clamp(yaw,-1.2,1.2)*w,p=clamp(Math.atan2(1.6-l[1],Math.hypot(l[0],l[2])),-.7,.6)*w*.8; const pel=getQ(pose,0),py=Math.atan2(2*(pel[3]*pel[1]+pel[0]*pel[2]),1-2*(pel[1]*pel[1]+pel[0]*pel[0])); const yy=clamp(y-py*w*.8,-1.25,1.25);
  pose.set(Q.mul(Q.mul(Q.ax(0,1,0,yy*.22),Q.ax(1,0,0,p*.1)),getQ(pose,3)),12); pose.set(Q.mul(Q.mul(Q.ax(0,1,0,yy*.32),Q.ax(1,0,0,p*.35)),getQ(pose,4)),16); pose.set(Q.mul(Q.mul(Q.ax(0,1,0,yy*.42),Q.ax(1,0,0,p*.5)),getQ(pose,5)),20); }

// ---- the ball ---------------------------------------------------------------
export const BR=.11, GR=9.81;
export class Ball{ // list of segments; each owns [t0,t1)
  constructor(sim){ this.sim=sim; this.seg=[]; }
  add(s){ this.seg.push(s); this.seg.sort((a,b)=>a.t0-b.t0); return this; }
  roll(t0,t1,a,b,fr=.35){ return this.add({k:'roll',t0,t1,a,b,fr}); }                    // along the ground, slowing down
  fly(t0,t1,a,b,curl=0){ return this.add({k:'fly',t0,t1,a,b,curl}); }                    // ballistic, a/b = [x,y,z]
  bounce(t0,a,v,T=3,e=.55,fr=1.1,net){ return this.add({k:'bounce',t0,t1:t0+T,a,v,e,fr,net}); }   // free flight with bounces and rolling friction
  carry(t0,t1,who,gap=.62){ return this.add({k:'carry',t0,t1,who,gap}); }                // dribbled
  held(t0,t1,who){ return this.add({k:'held',t0,t1,who}); }
  still(t0,t1,p){ return this.add({k:'still',t0,t1,p}); }
  at(t){ const S=this.seg; if(!S.length)return[0,BR,0]; let s=S[0]; for(const q of S){if(q.t0<=t)s=q; else break} return this.eval(s,Math.max(s.t0,t)); }
  eval(s,t){ const d=s.t1-s.t0,u=clamp((t-s.t0)/d,0,1);
    switch(s.k){
      case'still':return[...s.p];
      case'roll':{const e=u*(1+s.fr)-s.fr*u*u;return[s.a[0]+(s.b[0]-s.a[0])*e,BR,s.a[1]+(s.b[1]-s.a[1])*e]}
      case'fly':{const vy=(s.b[1]-s.a[1])/d+GR*d/2,x=(t<=s.t1?t:s.t1)-s.t0,y=s.a[1]+vy*x-GR*x*x/2,dx=s.b[0]-s.a[0],dz=s.b[2]-s.a[2],c=s.curl*Math.sin(Math.PI*u),l=Math.hypot(dx,dz)||1;return[s.a[0]+dx*u-dz/l*c,Math.max(BR,y),s.a[2]+dz*u+dx/l*c]}
      case'bounce':{ if(!s.c){s.c=[];let[x,y,z]=s.a,[vx,vy,vz]=s.v;const n=Math.ceil((s.t1-s.t0)*120)+2;for(let i=0;i<n;i++){s.c.push([x,y,z]);x+=vx/120;z+=vz/120;vy-=GR/120;y+=vy/120;if(y<BR){y=BR;if(vy<-.9){vy=-vy*s.e;vx*=.82;vz*=.82}else{vy=0;const f=Math.max(0,1-s.fr/120/Math.max(.3,Math.hypot(vx,vz))*1.6);vx*=f;vz*=f}} const lim=s.net;if(lim){if(x>lim){x=lim;vx*=-.10;vz*=.3} if(x>52.7&&Math.abs(z)>3.5){z=Math.sign(z)*3.5;vz*=-.1} if(x>52.7&&y>2.3){y=2.3;vy*=-.1}}}} const x=clamp((t-s.t0)*120,0,s.c.length-1.001),i=Math.floor(x);return V.lerp(s.c[i],s.c[i+1],x-i)}
      case'carry':{const a=this.sim.byKey[s.who],r=a.root(t),ph=((r.ph*1)%1+1)%1,dir=r.dir,w=.5-.5*Math.cos(ph*TAU),g=s.gap+(Math.min(r.v,7)*.055)*w,sd=.10*Math.sin(ph*TAU);return[r.x+Math.sin(dir)*g+Math.cos(dir)*sd,BR,r.z+Math.cos(dir)*g-Math.sin(dir)*sd]}
      case'held':{const a=this.sim.byKey[s.who];if(!a.X){const w=a.way.at(-1);return[w[1],1,w[2]]}const J=a.joints(t),l=J[B.LHand],r=J[B.RHand],R=a.root(t);const f=toWorld({x:0,z:0,yaw:R.yaw},[0,0,1]);return[(l[0]+r[0])/2+f[0]*.10,(l[1]+r[1])/2-.02,(l[2]+r[2])/2+f[2]*.10]}
    } }
  build(T){ // rolling orientation, precomputed so replays can run backwards
    const n=this.n=Math.ceil(T*HZ)+2; this.R=new Float32Array(n*4); let q=[0,0,0,1],p=this.at(0); for(let i=0;i<n;i++){const c=this.at(i/HZ),dx=c[0]-p[0],dz=c[2]-p[2],l=Math.hypot(dx,dz); if(l>1e-5){const a=clamp(l/BR*(c[1]>.3?.35:1),0,.9);q=Q.mul(Q.ax(dz/l,0,-dx/l,a),q)} this.R.set(q,i*4); p=c;} }
  rot(t){ const i=clamp(Math.round(t*HZ),0,this.n-1)*4; return[this.R[i],this.R[i+1],this.R[i+2],this.R[i+3]]; }
}
// ---- scenario container -------------------------------------------------------
const F433=[[-46,0],[-30,-20],[-33,-7],[-33,7],[-30,20],[-17,0],[-10,-11],[-8,11],[8,-21],[12,0],[8,21]];
export const CTX={drop:[0,0],h:0}; // players already sent off, per simulated team
export class Sim{
  constructor(o){ Object.assign(this,{T:9,flipX:false,flipZ:false},o); this.rand=rng(this.seed||1); this.list=[]; this.byKey={}; this.ball=new Ball(this); this.events=[]; this.cache={t:-1}; }
  add(key,o){ const a=new Track(this,{key,...o}); this.list.push(a); this.byKey[key]=a; return a; }
  ballAt(t){ return this.ball.at(t); }
  headOf(k,t){ const a=this.byKey[k]; if(!a?.X)return null; const r=a.root(t); return[r.x,1.6,r.z]; }
  event(t,type,o={}){ this.events.push({t,type,...o}); this.events.sort((a,b)=>a.t-b.t); }
  // tracks must be built in dependency order; scenarios call this as they go
  bake(...keys){ for(const k of keys){const a=this.byKey[k]; a.build(this.T+4)} }
  finish(){ // everyone else keeps shape around the ball
    const T=this.T+4; for(const a of this.list)if(!a.X&&a.way.length)a.build(T); this.fill(T); for(const a of this.list)a.motion(a.n); this.ball.build(T); return this; }
  fill(T){ const n=Math.ceil(T*HZ)+2, R=this.rand, hot=this.hot||[0,0], keep=(this.keep??6)*(1-.38*CTX.h); const used=[0,1].map(tm=>this.list.filter(a=>a.team===tm)); const extras=[];
    for(const tm of[0,1]){ const s=tm===0?1:-1; const free=[]; F433.forEach((p,i)=>free.push({i,x:p[0]*s,z:p[1]*(tm?-1:1)})); if(used[tm].some(a=>a.role==='gk'))free.shift(); else {const g=free.shift(); extras.push({tm,gk:true,...g})}
      const b0=this.ballAt(2.5); for(const a of used[tm]){ if(a.role==='gk')continue; const x=a.X?a.X[60]:hot[0],z=a.Z?a.Z[60]:hot[1]; let bi=0,bd=1e9; free.forEach((f,k)=>{const d=Math.hypot(f.x+b0[0]*.55-x,f.z-z);if(d<bd){bd=d;bi=k}}); free.splice(bi,1); } const max=Math.max(3,(this.fillN?.[tm]??free.length)-CTX.drop[tm]); free.slice(0,max).forEach(f=>extras.push({tm,...f})); }
    const offs=this.lineX; extras.forEach((e,k)=>{ const a=this.add('x'+e.tm+'_'+e.i,{team:e.tm,role:e.gk?'gk':'field',extra:true}); const s=e.tm===0?1:-1; const X=new Float32Array(n),Z=new Float32Array(n); let x,z,vx=0,vz=0; const j1=R.r(-3,3),j2=R.r(-4,4),w1=R.r(.3,.8),ph=R.r(0,6);
      for(let i=0;i<n;i++){ const t=i/HZ,b=this.ballAt(t); let tx,tz; if(e.gk){ tx=-s*(51.2-Math.min(9,Math.abs(b[0]+s*52.5)*.09)); tz=clamp(b[2]*.12,-2.4,2.4); } else { tx=e.x+b[0]*.62+j1+Math.sin(t*w1+ph)*1.2; tz=e.z*.82+b[2]*.38+j2+Math.cos(t*w1*.8+ph)*1.2; if(this.shape)[tx,tz]=this.shape(e,tx,tz,t,b)||[tx,tz]; tx=e.tm===1?Math.min(tx,43.5+j1*.7):Math.max(tx,-43.5+j1*.7); tx=clamp(tx,-49,49); if(offs!==undefined&&e.tm===0&&tx>offs-1.5)tx=offs-1.5-R.i(0,1)*0; if(e.tm===1&&offs!==undefined&&tx>offs-.2)tx=offs-.2; tz=clamp(tz,-32.5,32.5); const dx=tx-hot[0],dz=tz-hot[1],d=Math.hypot(dx,dz); if(d<keep){const q=keep/Math.max(d,.3);tx=hot[0]+dx*q;tz=hot[1]+dz*q} }
        if(i===0){x=tx;z=tz} const mx=e.gk?3.2:5.6, k1=2.2; let ax=(tx-x)*k1-vx*2.6,az=(tz-z)*k1-vz*2.6; const am=Math.hypot(ax,az),A=e.gk?6:5.5; if(am>A){ax*=A/am;az*=A/am} vx+=ax/HZ;vz+=az/HZ; const v=Math.hypot(vx,vz);if(v>mx){vx*=mx/v;vz*=mx/v} const slow=v<.35?.0:1; x+=vx/HZ*slow;z+=vz/HZ*slow; X[i]=x;Z[i]=z; }
      a.n=n;a.X=X;a.Z=Z;for(const q of['S','D','Y','P','AF','AL'])a[q]=new Float32Array(n); if(e.gk)a.act('gkready',-1,{loop:true,in:.2,w:1,gkidle:1}); a.motion(n); });
    // simple separation so shirts do not intersect
    const L=this.list.filter(a=>a.extra&&a.role!=='gk'); for(let i=0;i<n;i+=1)for(const a of L)for(const b of this.list){ if(a===b)continue; const dx=a.X[i]-b.X[i],dz=a.Z[i]-b.Z[i],d=Math.hypot(dx,dz); if(d<1.1&&d>.01){const q=(1.1-d)/d;a.X[i]+=dx*q;a.Z[i]+=dz*q} }
    for(const a of L)for(let p=0;p<2;p++){for(const A of[a.X,a.Z]){let s=A[0];for(let i=0;i<n;i++){s+=(A[i]-s)*.12;A[i]=s}s=A[n-1];for(let i=n-1;i>=0;i--){s+=(A[i]-s)*.12;A[i]=s}}}
  }
  // canonical -> pitch coordinates (which way they attack, which side)
  wx(p){ let[x,y,z]=p; if(this.flipZ)z=-z; if(this.flipX){x=-x;z=-z} return[x,y,z]; }
  wroot(r){ let{x,z,yaw}=r; if(this.flipZ){z=-z;yaw=Math.PI-yaw} if(this.flipX){x=-x;z=-z;yaw+=Math.PI} return{x,z,yaw}; }
  iw(x,z){ if(this.flipX){x=-x;z=-z} if(this.flipZ)z=-z; return[x,z]; }
}
// ---- free-moving bodies used after the whistle, in intros and by the referee ----
export class Mover{
  constructor(x,z,yaw=0){ this.x=x;this.z=z;this.yaw=yaw;this.v=0;this.dir=yaw;this.ph=Math.random();this.tx=x;this.tz=z;this.max=2;this.face=null;this.acts=[];this.seed=Math.random()*9;this.idle='idle';this.vx=0;this.vz=0;this.w=0; }
  go(x,z,max=1.6){this.tx=x;this.tz=z;this.max=max;return this}
  play(clip,t,o={}){ this.acts=this.acts.filter(a=>a.layer!==o.layer||t-a.t<.02); this.acts.push({clip,t,in:.25,out:.3,...o}); return this; }
  step(dt){ const dx=this.tx-this.x,dz=this.tz-this.z,d=Math.hypot(dx,dz); let s=d>.12?Math.min(this.max,d*1.8):0; const ax=(d>1e-3?dx/d*s:0)-this.vx,az=(d>1e-3?dz/d*s:0)-this.vz,k=1-Math.exp(-dt*5); this.drive(this.vx+ax*k,this.vz+az*k,dt); }
  drive(vx,vz,dt){ this.vx=vx;this.vz=vz;this.x+=vx*dt;this.z+=vz*dt;this.v=Math.hypot(vx,vz); if(this.v>.15)this.dir=Math.atan2(vx,vz); let want=this.v>.7&&!this.lockFace?this.dir:(this.face!=null?this.face:this.yaw); this.yaw+=clamp(angd(this.yaw,want)*(1-Math.exp(-dt*7)),-7*dt,7*dt); this.ph=(this.ph+this.v/stride(this.v)*dt)%1; }
  pose(out,t,look){ const r={x:this.x,z:this.z,yaw:this.yaw}; locoPose(out,this.v,this.v>.3?angd(this.yaw,this.dir):0,this.ph,t,this); let full=0; for(const a of this.acts){const c=clips[a.clip],s=(t-a.t)*(a.rate||1)+(a.at||0);if(!c||t<a.t)continue;const end=a.loop||a.hold?1e9:(a.until??a.t+(c.dur-(a.at||0))/(a.rate||1));let w=sm((t-a.t)/a.in)*(1-sm((t-end+a.out)/a.out));if(a.until&&(a.loop||a.hold))w*=1-sm((t-a.until)/a.out);if(w<=0)continue;sample(c,s,t3);normalize(t3);if(a.layer==='up')blendUpper(out,t3,w*(a.w??1));else{blend(out,t3,w);full=Math.max(full,w)}normalize(out)} if(look&&full<.9)lookAt(out,r,look,.8*(1-full)); return r; }
}
