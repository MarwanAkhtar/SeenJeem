// The penalty taker: waits, runs up, strikes the ball (captured motion with real foot locking) and reacts.
// Everything is worked out for a right-footed taker; a left-footed one is the mirror image.
import { POSE, sample, blend, blendUpper, normalize, reach, mirror, fk } from './rig.js';
import { clips } from './moves.js';
import { locoPose, stride, Mover, lookAt, toLocal, sm, clamp } from './gait.js';
import { SPOT } from './flight.js';

// t0: where the run blends into the clip, hit: strike, ball: where the ball sits in body space at the strike, st: which foot is planted when
const KICK={
  kick: {t0:.27,hit:.835,ball:[-.47,.11,.235],end:1.62,st:[['R',.10,.48],['L',.70,1.32]]},
  kick2:{t0:.22,hit:.750,ball:[-.565,.11,.17],end:1.30,st:[['R',.12,.42],['L',.62,.98],['R',1.05,1.5]]},
};
const FT={L:[16,17],R:[20,21]};
const curves={};
export function rootCurve(name){ // how the body must travel so that the planted foot stays where it is
  if(curves[name])return curves[name]; const c=clips[name],K=KICK[name],H=1/120,n=Math.ceil(c.dur/H)+1,p=new Float32Array(POSE),F=[]; for(let i=0;i<n;i++){sample(c,i*H,p);normalize(p);F.push(fk(p).X)}
  const vx=new Float32Array(n).fill(NaN),vz=new Float32Array(n).fill(NaN); for(const[f,a,b]of K.st){const[j,k]=FT[f];for(let i=Math.max(1,Math.round(a/H));i<=Math.min(n-2,Math.round(b/H));i++){vx[i]=-(F[i+1][j][0]+F[i+1][k][0]-F[i-1][j][0]-F[i-1][k][0])/(4*H);vz[i]=-(F[i+1][j][2]+F[i+1][k][2]-F[i-1][j][2]-F[i-1][k][2])/(4*H)}}
  for(const v of[vx,vz]){let a=-1;for(let i=0;i<n;i++)if(!Number.isNaN(v[i])){if(a<0)for(let k=0;k<i;k++)v[k]=v[i];else for(let k=a+1;k<i;k++)v[k]=v[a]+(v[i]-v[a])*(k-a)/(i-a);a=i}for(let k=a+1;k<n;k++)v[k]=v[a]*Math.exp(-(k-a)*H*7)}
  const X=new Float32Array(n),Z=new Float32Array(n); for(let i=1;i<n;i++){X[i]=X[i-1]+(vx[i]+vx[i-1])*H/2;Z[i]=Z[i-1]+(vz[i]+vz[i-1])*H/2} const at=(A,t)=>{const x=clamp(t/H,0,n-1.001),i=Math.floor(x);return A[i]+(A[i+1]-A[i])*(x-i)};
  return curves[name]={x:t=>at(X,t),z:t=>at(Z,t),v0:vz[Math.round(K.t0/H)]}; }
// phase of the jog that looks most like the clip where it takes over
const joins={}; const A=new Float32Array(POSE),T=new Float32Array(POSE);
function join(name,v){ const key=name+v.toFixed(1); if(joins[key]!==undefined)return joins[key]; sample(clips[name],KICK[name].t0,A); normalize(A); const a=fk(A).X; let best=0,bd=1e9; for(let i=0;i<60;i++){locoPose(T,v,0,i/60,0);const b=fk(T).X;let d=0;for(const j of[15,16,17,19,20,21])d+=(a[j][0]-b[j][0])**2*.4+(a[j][1]-b[j][1])**2+(a[j][2]-b[j][2])**2;if(d<bd){bd=d;best=i/60}} return joins[key]=best; }

export class Striker{
  constructor(){ this.pose=new Float32Array(POSE); this.raw=new Float32Array(POSE); this.k=new Float32Array(POSE); this.root={x:0,z:0,yaw:0}; this.m=new Mover(0,0,0); this.reset(1); }
  reset(foot=1,o={}){ this.foot=foot; this.o={dist:2.7,clip:'kick',ang:.42,v:2.9,rate:1.12,...o}; this.state='wait'; this.t=0; this.kt=0; this.hit=false; this.stut=0; this.stuts=0; this.look=null; this.plan(); const s=this.at(0); Object.assign(this.m,{x:s[0],z:s[1],yaw:this.yaw,v:0,vx:0,vz:0,acts:[],tx:s[0],tz:s[1],max:2,face:this.yaw,idle:o.idle||'idle',dir:this.yaw}); this.d=0; this.spd=0; }
  plan(){ const {clip,ang,dist}=this.o,K=KICK[clip],c=rootCurve(clip); this.K=K; this.c=c; this.dir=[Math.cos(ang),Math.sin(ang)]; this.yaw=Math.atan2(this.dir[0],this.dir[1]); this.side=[Math.cos(this.yaw),-Math.sin(this.yaw)]; const f=this.dir,s=this.side,b=K.ball;
    this.rc=[SPOT[0]-s[0]*b[0]-f[0]*b[2],SPOT[2]-s[1]*b[0]-f[1]*b[2]]; this.rb=this.clipRoot(K.t0); this.start=[this.rb[0]-f[0]*dist,this.rb[1]-f[1]*dist]; this.len=dist; }
  clipRoot(t){ const c=this.c,K=this.K,dx=c.x(t)-c.x(K.hit),dz=c.z(t)-c.z(K.hit),f=this.dir,s=this.side; return[this.rc[0]+s[0]*dx+f[0]*dz,this.rc[1]+s[1]*dx+f[1]*dz]; }
  at(d){ return[this.start[0]+this.dir[0]*d,this.start[1]+this.dir[1]*d]; }
  // the shot is only known once the swipe is made; a small change of body angle is all that gives it away
  go(o={}){ if(this.state!=='wait')return; const s=this.at(0); Object.assign(this.o,o); const st=this.start; this.plan(); this.start=st; const dx=this.rb[0]-s[0],dz=this.rb[1]-s[1]; this.len=Math.hypot(dx,dz); this.dirR=[dx/this.len,dz/this.len]; this.yawR=Math.atan2(dx,dz); this.state='run'; this.t=0; this.d=0; this.spd=.2; this.phJ=join(this.o.clip,2.6); }
  stutter(){ if(this.state!=='run'||this.stuts>=2||this.len-this.d<.35)return false; this.stut=.42; this.stuts++; return true; }
  eta(){ if(this.state==='run'){ const r=this.len-this.d; return r/Math.max(1.4,(this.spd+this.o.v)/2)+(this.K.hit-this.K.t0)/this.o.rate+this.stut*.6; } if(this.state==='kick')return Math.max(0,(this.K.hit-this.kt)/this.o.rate); return this.state==='wait'?9:0; }
  step(dt,clock){ this.t+=dt; const out=this.raw; let r;
    if(this.state==='wait'){ this.m.step(dt); r=this.m.pose(out,clock,this.look); }
    else if(this.state==='run'){ let want=this.o.v; if(this.stut>0){this.stut-=dt;want=.45} this.spd+=(want-this.spd)*(1-Math.exp(-dt*(this.stut>0?11:3.4))); this.d+=this.spd*dt; const left=this.len-this.d; const ph=((this.phJ-left/stride(this.spd)*1)%1+1)%1; r={x:this.start[0]+this.dirR[0]*Math.min(this.d,this.len),z:this.start[1]+this.dirR[1]*Math.min(this.d,this.len),yaw:this.yawR+(this.yaw-this.yawR)*sm(this.d/this.len)}; locoPose(out,this.spd,0,ph,clock,this.m); if(this.look)lookAt(out,r,this.look,.75);
      if(left<=0){ this.state='kick'; this.kt=this.K.t0-left/this.spd*this.o.rate; this.k.set(out); this.kb=0; } }
    if(this.state==='kick'){ const pk=this.kt; this.kt+=(r?0:dt)*this.o.rate; this.kb+=dt; const c=clips[this.o.clip]; const q=this.clipRoot(this.kt); r={x:q[0],z:q[1],yaw:this.yaw}; sample(c,this.kt,out); normalize(out); const w=1-sm(this.kb/.16); if(w>0){blend(out,this.k,w);normalize(out)}
      if(!this.hit&&this.kt>=this.K.hit){ this.hit=true; this.contact=true; }
      if(this.kt<this.K.hit+.06)lookAt(out,r,[SPOT[0],0,SPOT[2]],.6);
      if(this.kt>=this.K.end){ this.state='after'; Object.assign(this.m,{x:r.x,z:r.z,yaw:r.yaw,vx:0,vz:0,v:0,tx:r.x,tz:r.z,acts:[],face:r.yaw,dir:r.yaw,ph:0}); this.k.set(out); this.kb=0; } }
    else if(this.state==='after'){ this.kb+=dt; this.m.step(dt); r=this.m.pose(out,clock,this.look); const w=1-sm(this.kb/.45); if(w>0){blend(out,this.k,w);normalize(out)} }
    if(this.foot>0){ this.pose.set(out); this.root=r; } else { mirror(out,this.pose); this.root={x:r.x,z:-r.z,yaw:Math.PI-r.yaw}; } return this.root; }
  // commands in world space
  walk(x,z,max=1.5,face){ const f=this.foot; this.m.go(x,z*f,max); if(face!=null)this.m.face=f>0?face:Math.PI-face; }
  act(clip,clock,o){ this.m.play(this.foot>0||!clips[clip+'_m']?clip:clip,clock,o); }
  lookAt(p){ this.look=p?(this.foot>0?p:[p[0],p[1],-p[2]]):null; }
}
