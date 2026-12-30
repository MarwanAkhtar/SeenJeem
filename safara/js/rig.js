// Skeleton maths. Every bone has an identity rest rotation, so a bone's local
// quaternion is simply "how far it turned from the bind pose" in body axes:
// +Z forward, +Y up, +X the character's left.
export const NB = 22;
export const B = { Pelvis:0, Spine:1, Spine1:2, Spine2:3, Neck:4, Head:5, LClav:6, LArm:7, LFore:8, LHand:9, RClav:10, RArm:11, RFore:12, RHand:13, LThigh:14, LCalf:15, LFoot:16, LToe:17, RThigh:18, RCalf:19, RFoot:20, RToe:21 };
export const PAR = [-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20];
export const POSE = NB * 4 + 3;               // quats + pelvis position
export const REST = [];                        // bind-pose joint positions
export const OFF = [];                         // offset from parent
let FPAR = [], FOFF = [], FREST = [];          // finger bones

export function initRig(man) {
  man.bones.forEach((n, i) => {
    const s = man.skel[n];
    if (i < NB) { REST[i] = s.p; }
    else { FREST[i - NB] = s.p; FPAR[i - NB] = man.bones.indexOf(s.par); }
  });
  for (let i = 0; i < NB; i++) { const p = PAR[i]; OFF[i] = p < 0 ? [0,0,0] : [REST[i][0]-REST[p][0], REST[i][1]-REST[p][1], REST[i][2]-REST[p][2]]; }
  FREST.forEach((r, i) => { const p = FPAR[i], q = p < NB ? REST[p] : FREST[p - NB]; FOFF[i] = [r[0]-q[0], r[1]-q[1], r[2]-q[2]]; });
}
export const fingers = () => ({ par: FPAR, off: FOFF, rest: FREST });

// ---- small vector / quaternion helpers (plain arrays) ----
export const V = {
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  len:a=>Math.hypot(a[0],a[1],a[2]), norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},
  lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t], dist:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
};
export const Q = {
  id:()=>[0,0,0,1],
  mul:(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],
  inv:q=>[-q[0],-q[1],-q[2],q[3]],
  rot:(q,v)=>{const[x,y,z,w]=q,tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx]},
  ax:(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]},
  // yaw (Y) * pitch (X, + = lean forward) * roll (Z, + = lean towards +X, the character's left)
  ypr:(yaw,pitch,roll)=>{const d=Math.PI/180;return Q.mul(Q.mul(Q.ax(0,1,0,yaw*d),Q.ax(1,0,0,pitch*d)),Q.ax(0,0,1,-roll*d))},
  slerp:(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=1;if(d<0){d=-d;s=-1}let u=1-t,v=t;if(d<.9995){const o=Math.acos(d),i=1/Math.sin(o);u=Math.sin(u*o)*i;v=Math.sin(t*o)*i}v*=s;const r=[a[0]*u+b[0]*v,a[1]*u+b[1]*v,a[2]*u+b[2]*v,a[3]*u+b[3]*v],l=1/Math.hypot(r[0],r[1],r[2],r[3]);return[r[0]*l,r[1]*l,r[2]*l,r[3]*l]},
  basis:(x,y,z)=>{ // columns
    const m00=x[0],m10=x[1],m20=x[2],m01=y[0],m11=y[1],m21=y[2],m02=z[0],m12=z[1],m22=z[2],t=m00+m11+m22;let q;
    if(t>0){const s=.5/Math.sqrt(t+1);q=[(m21-m12)*s,(m02-m20)*s,(m10-m01)*s,.25/s]}
    else if(m00>m11&&m00>m22){const s=2*Math.sqrt(1+m00-m11-m22);q=[.25*s,(m01+m10)/s,(m02+m20)/s,(m21-m12)/s]}
    else if(m11>m22){const s=2*Math.sqrt(1+m11-m00-m22);q=[(m01+m10)/s,.25*s,(m12+m21)/s,(m02-m20)/s]}
    else{const s=2*Math.sqrt(1+m22-m00-m11);q=[(m02+m20)/s,(m12+m21)/s,.25*s,(m10-m01)/s]}
    return q}
};
// rotation taking direction a (with side axis ha) to direction b (with side axis hb)
function frameRot(a, ha, b, hb) {
  const f=(d,h)=>{d=V.norm(d);h=V.norm(V.sub(h,V.mul(d,V.dot(h,d))));return[d,h,V.cross(d,h)]};
  const[A,H,T]=f(a,ha),[C,I,U]=f(b,hb);
  // R = [C I U] * [A H T]^T
  const row=i=>[C[i]*A[0]+I[i]*H[0]+U[i]*T[0], C[i]*A[1]+I[i]*H[1]+U[i]*T[1], C[i]*A[2]+I[i]*H[2]+U[i]*T[2]];
  const r0=row(0),r1=row(1),r2=row(2);
  return Q.basis([r0[0],r1[0],r2[0]],[r0[1],r1[1],r2[1]],[r0[2],r1[2],r2[2]]);
}
// forward kinematics in character space
export function fk(pose, upto = NB) {
  const W = [], X = [];
  for (let i = 0; i < upto; i++) {
    const l=[pose[i*4],pose[i*4+1],pose[i*4+2],pose[i*4+3]], p=PAR[i];
    if (p<0) { W[i]=l; X[i]=[pose[NB*4],pose[NB*4+1],pose[NB*4+2]]; }
    else { W[i]=Q.mul(W[p],l); X[i]=V.add(X[p],Q.rot(W[p],OFF[i])); }
  }
  return { W, X };
}
const LIMB = { LL:[14,15,16,17,3], RL:[18,19,20,21,3], LA:[7,8,9], RA:[11,12,13] };
export function solveLimb(root, tgt, limb, pole) {
  const [a,b,c]=LIMB[limb], L1=V.len(OFF[b]), L2=V.len(OFF[c]);
  let d=V.sub(tgt,root), D=V.len(d); const mx=(L1+L2)*.999; if(D>mx){d=V.mul(d,mx/D);D=mx} if(D<.12){D=.12}
  const u=V.norm(d), ca=Math.max(-1,Math.min(1,(L1*L1+D*D-L2*L2)/(2*L1*D))), sa=Math.sqrt(1-ca*ca);
  let p=V.sub(pole,V.mul(u,V.dot(pole,u))); if(V.len(p)<1e-4)p=Math.abs(u[1])>.7?[0,0,1]:[0,1,0]; p=V.norm(V.sub(p,V.mul(u,V.dot(p,u))));
  const K=V.add(V.mul(u,ca*L1),V.mul(p,sa*L1)); const T=V.mul(u,D), k2=V.sub(T,K);
  const arm=limb[1]==='A', h0=arm?V.norm(V.cross(OFF[b],[0,0,1])):[1,0,0], h=V.norm(V.cross(p,u)); // side axis: cross(upper,lower) direction
  return { up:frameRot(OFF[b],h0,K,h), lo:frameRot(OFF[c],h0,k2,h), knee:V.add(root,K), end:V.add(root,T) };
}
const setQ=(pose,i,q)=>{pose[i*4]=q[0];pose[i*4+1]=q[1];pose[i*4+2]=q[2];pose[i*4+3]=q[3]};
export const getQ=(pose,i)=>[pose[i*4],pose[i*4+1],pose[i*4+2],pose[i*4+3]];

// Pull one hand/foot to a target in character space (weight 0..1), keeping the bend plane.
export function reach(pose, limb, tgt, w, pole) {
  if (w<=0) return;
  const [a,b,c]=LIMB[limb], {W,X}=fk(pose), t=V.lerp(X[c],tgt,w), par=PAR[a];
  const mid=V.sub(X[b],V.lerp(X[a],X[c],.5)); const pl=pole||(V.len(mid)>.02?mid:(limb[1]==='A'?[0,-.4,-1]:[0,0,1]));
  const s=solveLimb(X[a],t,limb,pl);
  setQ(pose,a,Q.mul(Q.inv(W[par]),s.up)); setQ(pose,b,Q.mul(Q.inv(s.up),s.lo)); setQ(pose,c,Q.mul(Q.inv(s.lo),W[c]));
}

// ---- hand-keyed clips: a key is a set of body targets, solved with IK ----
// p pelvis [x,y,z]  pr pelvis [yaw,pitch,roll]  sp spine [yaw,pitch,roll]  hd head [yaw,pitch,roll]
// lf/rf foot [x,y,z,pitch,yaw,roll]  lk/rk knee pole  lh/rh hand [x,y,z] in chest space  le/re elbow pole  lw/rw hand twist
export const STAND = { p:[0,.885,0], pr:[0,0,0], sp:[0,3,0], hd:[0,0,0], lf:[.11,.085,.0,0,8,0], rf:[-.11,.085,-.02,0,-8,0], lk:[.15,0,1], rk:[-.15,0,1], lh:[.30,-.55,.08], rh:[-.30,-.55,.08], le:[.35,-.1,-1], re:[-.35,-.1,-1], lw:0, rw:0 };
const CH = Object.keys(STAND);
export function solveKey(k) {
  const pose=new Float32Array(POSE);
  const P=Q.ypr(...k.pr); setQ(pose,0,P); pose[88]=k.p[0]; pose[89]=k.p[1]; pose[90]=k.p[2];
  const s=k.sp, sq=Q.ypr(s[0]/3,s[1]/3,s[2]/3); for(const i of[1,2,3])setQ(pose,i,sq);
  const h=k.hd; setQ(pose,4,Q.ypr(h[0]*.4,h[1]*.4,h[2]*.4)); setQ(pose,5,Q.ypr(h[0]*.6,h[1]*.6,h[2]*.6));
  for(const i of[6,10])setQ(pose,i,[0,0,0,1]);
  let {W,X}=fk(pose,14); const ch=W[3], cp=X[3];
  for(const [L,ft,kn,a] of[['LL',k.lf,k.lk,14],['RL',k.rf,k.rk,18]]){
    const hip=V.add(X[0],Q.rot(P,OFF[a])), r=solveLimb(hip,ft,L,kn);
    setQ(pose,a,Q.mul(Q.inv(P),r.up)); setQ(pose,a+1,Q.mul(Q.inv(r.up),r.lo));
    const fw=ft[6]?Q.mul(r.lo,Q.ypr(ft[4],ft[3],ft[5])):Q.ypr(ft[4],ft[3],ft[5]); setQ(pose,a+2,Q.mul(Q.inv(r.lo),fw));
    setQ(pose,a+3,[0,0,0,1]);
  }
  for(const [L,hd,el,a,tw] of[['LA',k.lh,k.le,7,k.lw],['RA',k.rh,k.re,11,k.rw]]){
    // clavicle follows high reaches a little
    const side=a===7?1:-1, up=Math.max(0,hd[1]-.05)*26; setQ(pose,a-1,Q.ypr(0,0,-side*up)); const cw=Q.mul(ch,getQ(pose,a-1)), cx=V.add(cp,Q.rot(ch,OFF[a-1]));
    const sh=V.add(cx,Q.rot(cw,OFF[a])), base=V.add(cp,Q.rot(ch,[0,.17,0])), t=V.add(base,Q.rot(ch,hd));
    const r=solveLimb(sh,t,L,Q.rot(ch,el));
    setQ(pose,a,Q.mul(Q.inv(cw),r.up)); setQ(pose,a+1,Q.mul(Q.inv(r.up),r.lo)); setQ(pose,a+2,tw?(()=>{const ax=V.norm(OFF[a+2]);return Q.ax(ax[0],ax[1],ax[2],tw*Math.PI/180)})():[0,0,0,1]);
  }
  return pose;
}
// hands can be keyed in ground space ([x,y,z,1]); convert once so they interpolate with the torso
function toChest(k,h){ const P=Q.ypr(...k.pr),s=k.sp,sq=Q.ypr(s[0]/3,s[1]/3,s[2]/3); let w=P,x=[...k.p]; for(const i of[1,2,3]){x=V.add(x,Q.rot(w,OFF[i]));w=Q.mul(w,sq)} x=V.add(x,Q.rot(w,[0,.17,0])); return Q.rot(Q.inv(w),V.sub(h.slice(0,3),x)); }
export function keyClip(keys, {fps=30, loop=false, smooth=true}={}) {
  const ks=[]; let last={...STAND};
  for(const [t,k] of keys){ last={...last,...k}; for(const h of['lh','rh'])if(last[h][3])last[h]=toChest(last,last[h]); ks.push({t,k:last}); }
  const T=ks[ks.length-1].t, F=Math.max(2,Math.round(T*fps)+1), data=new Float32Array(F*POSE);
  const at=(i)=>ks[Math.max(0,Math.min(ks.length-1,i))];
  for(let f=0;f<F;f++){
    const t=f/fps; let i=0; while(i<ks.length-2&&t>=ks[i+1].t)i++;
    const a=at(i),b=at(i+1),pa=at(i-1),nb=at(i+2),d=b.t-a.t||1,u=Math.min(1,Math.max(0,(t-a.t)/d)),o={};
    const h=(p0,p1,p2,p3)=>{ // monotone-ish Hermite with time-aware tangents
      const s1=(p2-p1)/d, s0=a.t>pa.t?(p1-p0)/(a.t-pa.t):0, s2=nb.t>b.t?(p3-p2)/(nb.t-b.t):0;
      let m1=a===pa?0:(s0*s1<=0?0:(s0+s1)/2), m2=b===nb?0:(s1*s2<=0?0:(s1+s2)/2); const lim=3*Math.abs(s1); m1=Math.sign(m1)*Math.min(Math.abs(m1),lim); m2=Math.sign(m2)*Math.min(Math.abs(m2),lim);
      const u2=u*u,u3=u2*u; return (2*u3-3*u2+1)*p1+(u3-2*u2+u)*d*m1+(-2*u3+3*u2)*p2+(u3-u2)*d*m2; };
    for(const c of CH){ const A=a.k[c]; if(typeof A==='number')o[c]=h(pa.k[c],A,b.k[c],nb.k[c]); else o[c]=A.map((v,j)=>h(pa.k[c][j],v,b.k[c][j],nb.k[c][j])); }
    data.set(solveKey(o),f*POSE);
  }
  fixSigns(data,F);
  return { data, frames:F, fps, dur:T, loop };
}
export function fixSigns(d,F){for(let f=1;f<F;f++)for(let i=0;i<NB;i++){const a=(f-1)*POSE+i*4,b=f*POSE+i*4;if(d[a]*d[b]+d[a+1]*d[b+1]+d[a+2]*d[b+2]+d[a+3]*d[b+3]<0)for(let k=0;k<4;k++)d[b+k]*=-1}}
export function sample(clip,t,out){
  const n=clip.frames; let x=t*clip.fps; if(clip.loop){x%=(n-1);if(x<0)x+=n-1}else x=Math.max(0,Math.min(n-1,x));
  const i=Math.min(n-2,Math.floor(x)),u=x-i,a=i*POSE,b=a+POSE,d=clip.data;
  for(let k=0;k<POSE;k++)out[k]=d[a+k]+(d[b+k]-d[a+k])*u;
  return out;
}
export function blend(out,b,w){ // out = nlerp(out,b,w)
  if(w<=0)return out; if(w>=1){out.set(b);return out}
  for(let i=0;i<NB;i++){const k=i*4;let s=out[k]*b[k]+out[k+1]*b[k+1]+out[k+2]*b[k+2]+out[k+3]*b[k+3]<0?-w:w;for(let j=0;j<4;j++)out[k+j]=out[k+j]*(1-w)+b[k+j]*s}
  for(let k=88;k<91;k++)out[k]+=(b[k]-out[k])*w; return out;
}
const UP=[1,2,3,4,5,6,7,8,9,10,11,12,13];
export function blendUpper(out,b,w,from=1){ if(w<=0)return; for(const i of UP){if(i<from)continue;const k=i*4,f=i===1?w*.5:w;let s=out[k]*b[k]+out[k+1]*b[k+1]+out[k+2]*b[k+2]+out[k+3]*b[k+3]<0?-f:f;for(let j=0;j<4;j++)out[k+j]=out[k+j]*(1-f)+b[k+j]*s} }
export function normalize(p){for(let i=0;i<NB;i++){const k=i*4,l=1/(Math.hypot(p[k],p[k+1],p[k+2],p[k+3])||1);p[k]*=l;p[k+1]*=l;p[k+2]*=l;p[k+3]*=l}return p}
const MIR=[0,1,2,3,4,5,10,11,12,13,6,7,8,9,18,19,20,21,14,15,16,17];
export function mirror(p,out=new Float32Array(POSE)){for(let i=0;i<NB;i++){const s=MIR[i]*4,k=i*4;out[k]=p[s];out[k+1]=-p[s+1];out[k+2]=-p[s+2];out[k+3]=p[s+3]}out[88]=-p[88];out[89]=p[89];out[90]=p[90];return out}
export function mirrorClip(c){const d=new Float32Array(c.data.length);for(let f=0;f<c.frames;f++)mirror(c.data.subarray(f*POSE,(f+1)*POSE),d.subarray(f*POSE,(f+1)*POSE));return{...c,data:d}}
