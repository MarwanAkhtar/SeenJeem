// Ball flight and contact physics for one penalty. Pure maths: no drawing in here.
// World axes: the goal line is x = 52.5, the bar is up (+y), the taker sees +z on the right.
export const R=.11, SPOT=[41.5,R,0], GX=52.5, HW=3.66, BAR=2.44, PR=.06, PX=GX-PR, DEPTH=2.05, NETH=2.28;
const G=9.81, DRAG=.0106, LIFT=.0064;
export const clamp=(x,a,b)=>x<a?a:x>b?b:x, sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}, mix=(a,b,t)=>a+(b-a)*t;

export class Ball{
  constructor(){ this.p=[...SPOT]; this.v=[0,0,0]; this.w=[0,0,0]; this.q=[0,0,0,1]; this.live=false; this.held=null; this.ev=[]; this.inside=false; this.t=0; }
  place(p=SPOT){ this.p=[...p]; this.v=[0,0,0]; this.w=[0,0,0]; this.live=false; this.held=null; this.ev=[]; this.inside=false; this.over=false; this.t=0; this.touch=0; return this; }
  kick(v,w){ this.v=[...v]; this.w=[...w]; this.live=true; this.t=0; }
  speed(){ return Math.hypot(...this.v); }
  acc(v,w){ const s=Math.hypot(v[0],v[1],v[2]),k=DRAG*s; return[-k*v[0]+LIFT*(w[1]*v[2]-w[2]*v[1]),-G-k*v[1]+LIFT*(w[2]*v[0]-w[0]*v[2]),-k*v[2]+LIFT*(w[0]*v[1]-w[1]*v[0])]; }
  // one frame; hit(ball,dt) lets the keeper get in the way at every sub-step
  step(dt,hit){ if(!this.live){ return; } const n=Math.max(1,Math.ceil(dt/(1/480))),h=dt/n; for(let i=0;i<n;i++){ if(this.held)break; this.sub(h); hit?.(this,h); } }
  sub(h){ const {p,v,w}=this; this.t+=h; const a=this.acc(v,w); if(p[1]>R+.002||v[1]>.05||true){ for(let i=0;i<3;i++){ v[i]+=a[i]*h; p[i]+=v[i]*h; } }
    // grass
    if(p[1]<R){ p[1]=R; if(v[1]<0){ const hit=-v[1]; v[1]=hit>.55?hit*.55:0; if(hit>1.2)this.ev.push({k:'bounce',v:hit}); const f=hit>.55?.90:1; v[0]*=f; v[2]*=f; w[0]=mix(w[0],v[2]/R,.35); w[2]=mix(w[2],-v[0]/R,.35); w[1]*=.8; } const s=Math.hypot(v[0],v[2]),d=Math.min(s,(this.inside?2.8:.75)*h); if(s>1e-4){ v[0]-=v[0]/s*d; v[2]-=v[2]/s*d; } if(Math.abs(v[1])<.02){ w[0]=v[2]/R; w[2]=-v[0]/R; } }
    // frame of the goal
    if(Math.abs(p[0]-PX)<.4){ for(const s of[-1,1])if(p[1]<BAR+PR*2)this.pole(p[0]-PX,p[2]-s*(HW+PR),0,2,'post'); if(Math.abs(p[2])<HW+PR*2)this.pole(p[0]-PX,p[1]-(BAR+PR),0,1,'bar'); }
    // did it cross
    if(!this.inside&&!this.over&&p[0]>GX+R){ if(Math.abs(p[2])<HW&&p[1]<BAR&&p[1]>0){ this.inside=true; this.ev.push({k:'goal',p:[...p],v:this.speed()}); } else { this.over=true; this.ev.push({k:'out',p:[...p]}); } }
    this.net(h);
    const s=Math.hypot(w[0],w[1],w[2]); if(s>.01){ const an=s*h/2,k=Math.sin(an)/s,c=Math.cos(an),q=this.q,x=w[0]*k,y=w[1]*k,z=w[2]*k; this.q=[c*q[0]+x*q[3]+y*q[2]-z*q[1],c*q[1]-x*q[2]+y*q[3]+z*q[0],c*q[2]+x*q[1]-y*q[0]+z*q[3],c*q[3]-x*q[0]-y*q[1]-z*q[2]]; const l=Math.hypot(...this.q); this.q=this.q.map(v=>v/l); }
  }
  pole(a,b,i,j,k){ const d=Math.hypot(a,b),m=R+PR; if(d>=m||d<1e-6)return; const n=[a/d,b/d],vn=this.v[i]*n[0]+this.v[j]*n[1]; this.p[i]+=n[0]*(m-d); this.p[j]+=n[1]*(m-d); if(vn<0){ const e=1.74; this.v[i]-=e*vn*n[0]; this.v[j]-=e*vn*n[1]; this.w=this.w.map(x=>x*.5); if(!this.lastPole||this.t-this.lastPole>.03)this.ev.push({k,v:-vn,p:[...this.p]}); this.lastPole=this.t; } }
  // the net gives way like a spring with heavy damping, so the cloth can bulge around the ball
  net(h){ const {p,v}=this; if(!this.inside){ if(this.over){ // outside of the net: roof and sides from above/beside
        const x=p[0]-GX; if(x>0&&x<DEPTH+.1){ if(Math.abs(p[2])<HW+.1&&p[1]>1.9&&p[1]-R<BAR-x*.08&&v[1]<0){ v[1]*=-.12; v[0]*=.6; v[2]*=.6; p[1]=BAR-x*.08+R; } const e=Math.abs(p[2])-(HW+.08+R); if(e<0&&e>-.35&&p[1]<BAR-.1&&v[2]*Math.sign(p[2])<0){ v[2]*=-.15; v[0]*=.5; if(!this.sideNet){this.sideNet=1;this.ev.push({k:'sidenet',v:4,p:[...p]})} } } } return; }
    const x=p[0]-GX, pen=(d,i,s)=>{ if(d<=0)return; const out=v[i]*s; v[i]=out>0?s*Math.max(0,out-(d*300+out*11)*(1+d*5)*h):s*Math.max(out-d*26*h,-1.1); const o=[0,1,2].filter(k=>k!==i); for(const k of o)v[k]*=1-Math.min(.9,4.2*h); if(!this.netHit){ this.netHit=1; this.ev.push({k:'net',p:[...p],v:this.speed(),i,s}); } };
    pen(x+R-DEPTH,0,1); pen(p[2]+R-(HW+.04),2,1); pen(-(p[2]-R)-(HW+.04),2,-1); pen(p[1]+R-(BAR-(BAR-NETH)*clamp(x/DEPTH,0,1)),1,1); if(x<R+.02&&v[0]<0&&this.netHit){ v[0]*=.9; } }
  drain(){ const e=this.ev; this.ev=[]; return e; }
}
// Launch velocity that makes the ball arrive at height y and width z on the goal line.
const spinOf=(curl,back,az)=>[-Math.sin(az)*back,curl,Math.cos(az)*back];
export function solve(tgt,speed,curl=0,back=8,from=SPOT){ let yw=Math.atan2(tgt[2]-from[2],GX-from[0]), pt=Math.atan2(tgt[1]-from[1],GX-from[0])+.06, r=null;
  for(let i=0;i<14;i++){ const v=[Math.cos(pt)*Math.cos(yw)*speed,Math.sin(pt)*speed,Math.cos(pt)*Math.sin(yw)*speed], w=spinOf(curl,back,yw); r=fly(from,v,w); r.v0=v; r.w0=w; const ez=tgt[2]-r.z, ey=tgt[1]-r.y; if(Math.abs(ez)+Math.abs(ey)<.004)break; const D=GX-from[0]; yw+=clamp(ez/D,-.2,.2)*.95; pt+=clamp(ey/D,-.2,.2)*.95; pt=clamp(pt,-.02,.9); }
  return r; }
// A chip: the launch angle is fixed and the pace is what gets solved.
export function solveChip(tgt,pitch=.60,from=SPOT){ let sp=12.5,yw=Math.atan2(tgt[2]-from[2],GX-from[0]),r=null; for(let i=0;i<16;i++){ const v=[Math.cos(pitch)*Math.cos(yw)*sp,Math.sin(pitch)*sp,Math.cos(pitch)*Math.sin(yw)*sp],w=spinOf(0,22,yw); r=fly(from,v,w); r.v0=v; r.w0=w; const far=r.path.find(q=>q[2]<R+.001&&q[0]>.3); const ey=far?-(GX-far[1])*.8-.4:tgt[1]-r.y; if(Math.abs(ey)<.01)break; sp+=clamp(far?-ey*.5:ey*1.1,-1.2,1.2); yw+=(tgt[2]-r.z)/11*.9; } return r; }
// free flight (with bounces) from the spot to the goal line
export function fly(from,v0,w){ const b=flyBall; b.p=[...from]; b.v=[...v0]; b.w=[...w]; let t=0; const h=1/240; const path=[]; while(b.p[0]<GX&&t<2.5){ const a=b.acc(b.v,b.w); for(let i=0;i<3;i++){b.v[i]+=a[i]*h;b.p[i]+=b.v[i]*h} if(b.p[1]<R){b.p[1]=R;if(b.v[1]<0)b.v[1]=b.v[1]<-.55?-b.v[1]*.55:0;b.v[0]*=.985;b.v[2]*=.985} t+=h; path.push([t,...b.p]); if(b.v[0]<2)break; } return{t,y:b.p[1],z:b.p[2],path,v:[...b.v]}; }
const flyBall=new Ball();
export const at=(path,t)=>{ if(!path.length)return SPOT; const i=clamp(Math.floor(t*240)-1,0,path.length-1); return path[i].slice(1); };
