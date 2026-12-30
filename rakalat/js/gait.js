// Walking, running and looking: turns captured motion clips into a body that moves freely.
import { POSE, V, Q, sample, blend, blendUpper, normalize, getQ } from './rig.js';
import { clips } from './moves.js';

const TAU=Math.PI*2;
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
export function toWorld(r,p,s=1){const c=Math.cos(r.yaw),n=Math.sin(r.yaw);return[r.x+(p[0]*c+p[2]*n)*s,p[1]*s,r.z+(-p[0]*n+p[2]*c)*s]}
export function toLocal(r,p,s=1){const c=Math.cos(r.yaw),n=Math.sin(r.yaw),x=p[0]-r.x,z=p[2]-r.z;return[(x*c-z*n)/s,p[1]/s,(x*n+z*c)/s]}
export function lookAt(pose,r,pt,w){ const l=toLocal(r,pt),yaw=Math.atan2(l[0],l[2]); if(Math.abs(yaw)>2.4)w*=.3; const y=clamp(yaw,-1.2,1.2)*w,p=clamp(Math.atan2(1.6-l[1],Math.hypot(l[0],l[2])),-.7,.6)*w*.8; const pel=getQ(pose,0),py=Math.atan2(2*(pel[3]*pel[1]+pel[0]*pel[2]),1-2*(pel[1]*pel[1]+pel[0]*pel[0])); const yy=clamp(y-py*w*.8,-1.25,1.25);
  pose.set(Q.mul(Q.mul(Q.ax(0,1,0,yy*.22),Q.ax(1,0,0,p*.1)),getQ(pose,3)),12); pose.set(Q.mul(Q.mul(Q.ax(0,1,0,yy*.32),Q.ax(1,0,0,p*.35)),getQ(pose,4)),16); pose.set(Q.mul(Q.mul(Q.ax(0,1,0,yy*.42),Q.ax(1,0,0,p*.5)),getQ(pose,5)),20); }

// ---- free-moving bodies used after the whistle, in intros and by the referee ----
export class Mover{
  constructor(x,z,yaw=0){ this.x=x;this.z=z;this.yaw=yaw;this.v=0;this.dir=yaw;this.ph=Math.random();this.tx=x;this.tz=z;this.max=2;this.face=null;this.acts=[];this.seed=Math.random()*9;this.idle='idle';this.vx=0;this.vz=0;this.w=0; }
  go(x,z,max=1.6){this.tx=x;this.tz=z;this.max=max;return this}
  play(clip,t,o={}){ this.acts=this.acts.filter(a=>a.layer!==o.layer||t-a.t<.02); this.acts.push({clip,t,in:.25,out:.3,...o}); return this; }
  step(dt){ const dx=this.tx-this.x,dz=this.tz-this.z,d=Math.hypot(dx,dz); let s=d>.12?Math.min(this.max,d*1.8):0; const ax=(d>1e-3?dx/d*s:0)-this.vx,az=(d>1e-3?dz/d*s:0)-this.vz,k=1-Math.exp(-dt*5); this.drive(this.vx+ax*k,this.vz+az*k,dt); }
  drive(vx,vz,dt){ this.vx=vx;this.vz=vz;this.x+=vx*dt;this.z+=vz*dt;this.v=Math.hypot(vx,vz); if(this.v>.15)this.dir=Math.atan2(vx,vz); let want=this.v>.7&&!this.lockFace?this.dir:(this.face!=null?this.face:this.yaw); this.yaw+=clamp(angd(this.yaw,want)*(1-Math.exp(-dt*7)),-7*dt,7*dt); this.ph=(this.ph+this.v/stride(this.v)*dt)%1; }
  pose(out,t,look){ const r={x:this.x,z:this.z,yaw:this.yaw}; locoPose(out,this.v,this.v>.3?angd(this.yaw,this.dir):0,this.ph,t,this); let full=0; for(const a of this.acts){const c=clips[a.clip],s=(t-a.t)*(a.rate||1)+(a.at||0);if(!c||t<a.t)continue;const end=a.loop||a.hold?1e9:(a.until??a.t+(c.dur-(a.at||0))/(a.rate||1));let w=sm((t-a.t)/a.in)*(1-sm((t-end+a.out)/a.out));if(a.until&&(a.loop||a.hold))w*=1-sm((t-a.until)/a.out);if(w<=0)continue;sample(c,s,t3);normalize(t3);if(a.layer==='up')blendUpper(out,t3,w*(a.w??1));else{blend(out,t3,w);full=Math.max(full,w)}normalize(out)} if(look&&full<.9)lookAt(out,r,look,.8*(1-full)); return r; }
}
