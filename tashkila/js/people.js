// Realistic humans (Microsoft Rocketbox, MIT) drawn as skinned meshes with a custom, cheap skeleton.
import * as THREE from 'three';
import { NB, PAR, OFF, REST, B, initRig, fingers } from './rig.js';

const pend=[]; export const texturesReady=()=>Promise.all(pend);
export function preload(){ for(const k of['kit_base','kit_maskA','kit_maskB','body_n','grass_n','ball_n'])texture(k+'.webp',false); texture('grass.webp'); texture('ball.webp'); return Promise.all([texturesReady(),fans.promise]); }
export const fans={img:null}; fans.promise=new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>{fans.img=i;r()};i.src='assets/fans.webp'});
const A='assets/'; let man; const geo={}, tex={}, src={}; const S=1/15000; /* positions are stored as whole numbers */ const TL=new THREE.TextureLoader();
export let ANISO=4; export const setAniso=v=>ANISO=v;
export function texture(url,srgb=true){ if(tex[url])return tex[url]; let done; pend.push(new Promise(r=>done=r)); const t=TL.load(A+url,done,undefined,done); t.flipY=false; t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace; t.anisotropy=ANISO; t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; return tex[url]=t; }
const unpack=s=>{const t=atob(s),b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i);return b.buffer};
export async function loadPeople(){
  const [m,b]=await Promise.all([fetch(A+'people.json').then(r=>r.json()),fetch(A+'body.json').then(r=>r.json())]);
  man=m; const buf=unpack(b.d); for(const n in b.m)src[n]={m:b.m[n],b:buf}; initRig(m); return m;
}
// a head is only downloaded when somebody wears it
const hp={}; export const headReady=k=>!!src['h'+k];
export function loadHead(k){ return hp[k]??=(async()=>{ const j=await fetch(A+`h${k}.json`).then(r=>r.json()),b=unpack(j.d); headMaterials(k); await Promise.all(headTex[k]); for(const n in j.m)src['h'+k+n]={m:j.m[n],b}; })(); }
export const loadHeads=(a,step)=>Promise.all([...new Set(a)].map(k=>loadHead(k).then(()=>step?.())));
export const heads=()=>man.heads;
function geometry(name){
  if(geo[name])return geo[name]; const {m,b:bin}=src[name],n=m.nv; let o=m.off; const g=new THREE.BufferGeometry(),q=new Int16Array(bin,o,n*3),P=new Float32Array(n*3); for(let i=0;i<n*3;i++)P[i]=q[i]*S;
  g.setAttribute('position',new THREE.BufferAttribute(P,3)); o+=n*6; o+=(4-o%4)%4;
  g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(bin,o,n*4),4,true)); o+=n*4;
  g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(bin,o,n*2),2,true)); o+=n*4;
  g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(bin,o,n*4),4)); o+=n*4;
  g.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(bin,o,n*4),4,true)); o+=n*4;
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin,o,m.ni),1)); m.groups.forEach(([mt,s,c],i)=>g.addGroup(s,c,i));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),1.6); g.boundingBox=new THREE.Box3(new THREE.Vector3(-1.4,-.4,-1.4),new THREE.Vector3(1.4,2.4,1.4)); return geo[name]=g;
}
// keeper gloves: the hands of the body mesh, padded outwards along their normals
function gloved(name){ const key=name+'_g'; if(geo[key])return geo[key]; const src=geometry(name),g=src.clone(),p=g.attributes.position,n=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight; const hand=i=>i>=NB||i===B.LHand||i===B.RHand;
  for(let i=0;i<p.count;i++){ let w=0,f=0; for(let k=0;k<4;k++){const j=si.getComponent(i,k),x=sw.getComponent(i,k);if(hand(j)){w+=x;if(j>=NB)f+=x}} if(w<.05)continue; const d=(.0085+.0065*f)*w; const L=REST[B.LHand],Q=REST[B.RHand],H=p.getX(i)>0?L:Q; const ax=[p.getX(i)-H[0],p.getY(i)-H[1],p.getZ(i)-H[2]],s=1+.10*w; p.setXYZ(i,H[0]+ax[0]*s+n.getX(i)*d,H[1]+ax[1]*s+n.getY(i)*d,H[2]+ax[2]*s+n.getZ(i)*d); }
  g.boundingSphere=src.boundingSphere; g.boundingBox=src.boundingBox; return geo[key]=g; }
// --- finger poses -----------------------------------------------------------
const FP={}; // name -> [30 quats]
function fingerPose(name){
  if(FP[name])return FP[name]; const curl={relax:[14,18,14],open:[-4,2,0],fist:[72,88,60],point:[72,88,60],card:[38,55,40],grip:[45,50,30],ball:[18,16,12],save:[4,8,6]}[name]||[14,18,14], r=[];
  for(let i=0;i<30;i++){ const L=i<15,k=i%15,d=Math.floor(k/3),s=k%3; let a=curl[s]*Math.PI/180; if(name==='point'&&d===1)a=.03; if(d===0)a*=.45;
    // curl axis: across the palm, perpendicular to the finger and roughly forward/back
    const {off}=fingers(), v=off[L?4:19]||[L?1:-1,-1,0], l=Math.hypot(...v), f=v.map(x=>x/l), palm=[L?-.62:.62,-.62,-.2]; 
    let ax=[f[1]*palm[2]-f[2]*palm[1],f[2]*palm[0]-f[0]*palm[2],f[0]*palm[1]-f[1]*palm[0]]; const al=Math.hypot(...ax)||1; ax=ax.map(x=>x/al); if(d===0)ax=[ax[0]*.5,(L?-1:1)*.7,ax[2]*.5]; const n=Math.hypot(...ax),q=Math.sin(a/2)/n; r.push([ax[0]*q,ax[1]*q,ax[2]*q,Math.cos(a/2)]); }
  return FP[name]=r;
}
class RigSkeleton extends THREE.Skeleton{
  constructor(){ const b=[]; for(let i=0;i<NB+30;i++)b.push(new THREE.Bone()); super(b,b.map(()=>new THREE.Matrix4())); this.dirty=true; }
  update(){ if(this.dirty&&this.boneTexture){this.boneTexture.needsUpdate=true;this.dirty=false} }
}
const wq=new Float32Array((NB+30)*4), wx=new Float32Array((NB+30)*3);
export const joints=wx;
export function writeBones(sk,pose,hl,hr,full){
  const M=sk.boneMatrices;
  const put=(i,x,y,z,w,px,py,pz,r)=>{ const o=i*16,x2=x+x,y2=y+y,z2=z+z,xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx_=w*x2,wy=w*y2,wz=w*z2;
    const a=1-yy-zz,b=xy+wz,c=xz-wy,d=xy-wz,e=1-xx-zz,f=yz+wx_,g=xz+wy,h=yz-wx_,k=1-xx-yy;
    M[o]=a;M[o+1]=b;M[o+2]=c;M[o+3]=0;M[o+4]=d;M[o+5]=e;M[o+6]=f;M[o+7]=0;M[o+8]=g;M[o+9]=h;M[o+10]=k;M[o+11]=0;
    M[o+12]=px-(a*r[0]+d*r[1]+g*r[2]);M[o+13]=py-(b*r[0]+e*r[1]+h*r[2]);M[o+14]=pz-(c*r[0]+f*r[1]+k*r[2]);M[o+15]=1; };
  const step=(i,p,lx,ly,lz,lw,off,r)=>{ const a=p*4,ax=wq[a],ay=wq[a+1],az=wq[a+2],aw=wq[a+3];
    const x=aw*lx+ax*lw+ay*lz-az*ly,y=aw*ly-ax*lz+ay*lw+az*lx,z=aw*lz+ax*ly-ay*lx+az*lw,w=aw*lw-ax*lx-ay*ly-az*lz;
    const tx=2*(ay*off[2]-az*off[1]),ty=2*(az*off[0]-ax*off[2]),tz=2*(ax*off[1]-ay*off[0]),b=p*3;
    const px=wx[b]+off[0]+aw*tx+ay*tz-az*ty,py=wx[b+1]+off[1]+aw*ty+az*tx-ax*tz,pz=wx[b+2]+off[2]+aw*tz+ax*ty-ay*tx;
    const c=i*4,d=i*3; wq[c]=x;wq[c+1]=y;wq[c+2]=z;wq[c+3]=w; wx[d]=px;wx[d+1]=py;wx[d+2]=pz; put(i,x,y,z,w,px,py,pz,r); };
  wq[0]=pose[0];wq[1]=pose[1];wq[2]=pose[2];wq[3]=pose[3];wx[0]=pose[88];wx[1]=pose[89];wx[2]=pose[90]; put(0,wq[0],wq[1],wq[2],wq[3],wx[0],wx[1],wx[2],REST[0]);
  for(let i=1;i<NB;i++){const k=i*4;step(i,PAR[i],pose[k],pose[k+1],pose[k+2],pose[k+3],OFF[i],REST[i])}
  const F=fingers();
  for(let i=0;i<30;i++){ const q=(i<15?hl:hr)[i]; step(NB+i,F.par[i],q[0],q[1],q[2],q[3],F.off[i],F.rest[i]); }
  sk.dirty=true;
}
// --- number / name atlas, one per team -------------------------------------
export function nameAtlas(list,color,edge){ // list: [{num,name}]
  const S=1024,c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'); x.fillStyle=color; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
  list.forEach((p,i)=>{ const cx=(i%4)*256,cy=(i>>2)*256; x.save(); x.beginPath(); x.rect(cx+2,cy+2,252,252); x.clip(); x.direction='rtl';
    x.font='800 40px Alexandria, sans-serif'; const w=x.measureText(p.name).width; if(w>220)x.font=`800 ${40*220/w}px Alexandria, sans-serif`; x.fillText(p.name,cx+128,cy+34);
    x.direction='ltr'; x.font='400 176px Anton, Impact, sans-serif'; if(edge){x.strokeStyle=edge;x.lineWidth=8;x.strokeText(String(p.num),cx+128,cy+158)} x.fillText(String(p.num),cx+128,cy+158); x.restore(); });
  const t=new THREE.CanvasTexture(c); t.flipY=false; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=ANISO; return t;
}
const BLANK=(()=>{const d=new THREE.DataTexture(new Uint8Array([0,0,0,0]),1,1);d.needsUpdate=true;return d})();
function bodyMaterial(kit,layout,u){
  const m=new THREE.MeshStandardMaterial({map:kit,normalMap:texture(layout===2?'body2_n.webp':'body_n.webp',false),roughness:.78,metalness:0,side:THREE.DoubleSide}); m.shadowSide=THREE.FrontSide; m.normalScale.set(1.0,1.0);
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uSkin,uBoot;uniform sampler2D uNum;uniform float uCell;')
     .replace('#include <map_fragment>',`vec4 sd=texture2D(map,vMapUv); float am=sd.a; float isSkin=smoothstep(.32,.4,am)*(1.-smoothstep(.62,.72,am)); float isBoot=1.-smoothstep(.22,.3,am);
      vec3 dc=sd.rgb*mix(vec3(1.),uSkin,isSkin)*mix(vec3(1.),uBoot,isBoot);
      if(uCell>=0.){ vec2 q=vec2((.62-vMapUv.x)/.24,(.425-vMapUv.y)/.24); vec2 cell=vec2(mod(uCell,4.),floor(uCell/4.));
        if(q.x>.01&&q.x<.99&&q.y>.01&&q.y<.99){ vec4 nc=texture2D(uNum,(cell+q)*.25); dc=mix(dc,nc.rgb,nc.a);} 
        vec2 r=vec2((vMapUv.x-.153)/.036,(vMapUv.y-.142)/.044); if(r.x>0.&&r.x<1.&&r.y>0.&&r.y<1.){ vec4 nc=texture2D(uNum,(cell+vec2(.12+r.x*.76,.29+r.y*.66))*.25); dc=mix(dc,nc.rgb,nc.a);} }
      diffuseColor.rgb*=dc;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(roughness,.52,isSkin),.34,isBoot);'); };
  m.customProgramCacheKey=()=>'body'; return m;
}
// hair scatters light instead of mirroring it: anything as dark as hair loses its plastic shine
const matte=(a,b)=>s=>{ s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`float sk=smoothstep(${a.toFixed(3)},${b.toFixed(3)},dot(diffuseColor.rgb,vec3(.3,.59,.11))); float roughnessFactor=mix(.98,roughness,sk);`).replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=mix(.22,1.,sk); material.specularF90*=mix(.15,1.,sk);'); };
const headMats={}, headTex={};
function headMaterials(k){
  if(headMats[k])return headMats[k]; const h=man.heads[k],n0=pend.length;
  const a=new THREE.MeshStandardMaterial({map:texture(`h${k}.webp`),normalMap:texture(`h${k}_n.webp`,false),roughness:.56}); a.onBeforeCompile=matte(.013,.034); a.customProgramCacheKey=()=>'head'; const r=[a];
  if(h.hair){const o=new THREE.MeshStandardMaterial({map:texture(`h${k}_o.webp`),roughness:.96,alphaTest:.38,side:THREE.DoubleSide});o.shadowSide=THREE.DoubleSide;o.onBeforeCompile=matte(9,10);o.customProgramCacheKey=()=>'hair';r.push(o)}
  headTex[k]=pend.splice(n0); return headMats[k]=r;
}
// the same face under another sun: darker or lighter skin, hair colour untouched
function tinted(ms,t){ const m=ms[0].clone(); m.onBeforeCompile=s=>{ matte(.013,.034)(s); s.uniforms.uTn={value:new THREE.Vector3(...t)}; s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uTn;').replace('#include <map_fragment>','#include <map_fragment>\n{ float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); float k=smoothstep(.012,.05,l)*smoothstep(1.02,1.3,diffuseColor.r/max(diffuseColor.b,.001)); diffuseColor.rgb*=mix(vec3(1.),uTn,k); }'); }; m.customProgramCacheKey=()=>'headT'; return[m,...ms.slice(1)]; }
const lum=c=>c[0]*.3+c[1]*.59+c[2]*.11;
export class Human{
  constructor({kit=null,layout=1,head=0,cell=-1,atlas=null,boot=[1,1,1],scale=1,gloves=false,tint=null}){
    this.root=new THREE.Group(); this.root.scale.setScalar(scale); this.scale=scale; this.sk=new RigSkeleton(); this.sk.computeBoneTexture();
    const base=layout===2?[.68,.42,.31]:[.55,.30,.17], h=man.heads[head].skin.map((v,i)=>v*(tint?tint[i]:1)); // tint arms/legs to match the face
    this.u={uSkin:{value:new THREE.Color(...h.map((v,i)=>Math.min(2.1,v/base[i]*(layout===1?1.28:1.1))))},uBoot:{value:new THREE.Color(...boot)},uNum:{value:atlas||BLANK},uCell:{value:cell}};
    this.body=layout===2?'body2':'body'; this.gloves=gloves; this.head=head; this.lod=-1; this.bm=bodyMaterial(kit,layout,this.u); this.hm=tint?tinted(headMaterials(head),tint):headMaterials(head);
    const mk=(g,m)=>{const s=new THREE.SkinnedMesh(g,m);s.bindMode='detached';s.bind(this.sk,new THREE.Matrix4());s.castShadow=true;s.receiveShadow=true;this.root.add(s);return s};
    this.mb=mk(geometry(this.body),this.bm); this.mh=mk(geometry('h'+head),this.hm); this.setLod(1); this.hand('relax','relax'); this.root.traverse(o=>o.matrixAutoUpdate=true);
  }
  setKit(kit,atlas,cell){ this.bm.map=kit; if(atlas)this.u.uNum.value=atlas; this.u.uCell.value=cell??-1; }
  setLod(l){ if(l===this.lod)return; this.lod=l; const s=['','_m','_l'][l]; this.mb.geometry=this.gloves?gloved(this.body+s):geometry(this.body+s); this.mh.geometry=geometry('h'+this.head+s); }
  hand(l,r){ this.hl=fingerPose(l); this.hr=fingerPose(r); this.hn=[l,r]; }
  apply(pose){ writeBones(this.sk,pose,this.hl,this.hr,true); }
  joint(i,v){ const M=this.sk.boneMatrices,o=i*16,r=REST[i]; v.set(M[o]*r[0]+M[o+4]*r[1]+M[o+8]*r[2]+M[o+12],M[o+1]*r[0]+M[o+5]*r[1]+M[o+9]*r[2]+M[o+13],M[o+2]*r[0]+M[o+6]*r[1]+M[o+10]*r[2]+M[o+14]); return v.applyMatrix4(this.root.matrixWorld); }
  dispose(){ this.sk.dispose(); this.bm.dispose(); if(this.hm!==headMats[this.head])this.hm[0].dispose(); }
}
