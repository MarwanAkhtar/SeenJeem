// Realistic humans (Microsoft Rocketbox, MIT) drawn as skinned meshes with a custom, cheap skeleton.
import * as THREE from 'three';
import { GU, hook } from './gfx.js?v=d323dc2c';
import { NB, PAR, OFF, REST, B, initRig, fingers } from './rig.js?v=d323dc2c';

const pend=[]; export const texturesReady=()=>Promise.all(pend);
export function preload(kits,hds){ kits.forEach(k=>texture(`kit_${k}.webp`)); texture('body_n.webp',false); texture('body2_n.webp',false); texture('body_m.webp',false); texture('body2_m.webp',false); texture('grass.webp'); texture('grass_n.webp',false); texture('ball.webp'); texture('ball_n.webp',false); hds.forEach(k=>headMaterials(k)); return Promise.all([texturesReady(),fans.promise]); }
export const fans={img:null}; fans.promise=new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>{fans.img=i;r()};i.src='assets/fans.webp'});
// binary data travels as base64 inside a json array
export const packed=u=>fetch(u).then(r=>r.json()).then(([s])=>{const t=atob(s),b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i);return b.buffer});
const A='assets/'; let man, bin; const geo={}, tex={}; const TL=new THREE.TextureLoader();
export let ANISO=4; export const setAniso=v=>ANISO=v;
export function texture(url,srgb=true){ if(tex[url])return tex[url]; let done; pend.push(new Promise(r=>done=r)); const t=TL.load(A+url,done,undefined,done); t.flipY=false; t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace; t.anisotropy=ANISO; t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; return tex[url]=t; }
export async function loadPeople(){
  const [m,b]=await Promise.all([fetch(A+'people.json').then(r=>r.json()),packed(A+'people.data.json')]);
  man=m; bin=b; initRig(m); return m;
}
export const heads=()=>man.heads;
function geometry(name){
  if(geo[name])return geo[name]; const m=man.meshes[name],n=m.nv; let o=m.off; const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(bin,o,n*3),3)); o+=n*12;
  g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(bin,o,n*4),4,true)); o+=n*4;
  g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(bin,o,n*2),2,true)); o+=n*4;
  g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(bin,o,n*4),4)); o+=n*4;
  g.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(bin,o,n*4),4,true)); o+=n*4;
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin,o,m.ni),1)); m.groups.forEach(([mt,s,c],i)=>g.addGroup(s,c,i));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),1.6); g.boundingBox=new THREE.Box3(new THREE.Vector3(-1.4,-.4,-1.4),new THREE.Vector3(1.4,2.4,1.4)); return geo[name]=g;
}
// --- finger poses -----------------------------------------------------------
const FP={}; // name -> [30 quats]
function fingerPose(name){
  if(FP[name])return FP[name]; const curl={relax:[14,18,14],open:[-4,2,0],fist:[72,88,60],point:[72,88,60],card:[38,55,40],grip:[45,50,30],ball:[18,16,12]}[name]||[14,18,14], r=[];
  for(let i=0;i<30;i++){ const L=i<15,k=i%15,d=Math.floor(k/3),s=k%3; let a=curl[s]*Math.PI/180; if(name==='point'&&d===1)a=.03; if(d===0)a*=.45;
    // curl axis: across the palm, perpendicular to the finger and roughly forward/back
    const {off}=fingers(), v=off[L?4:19]||[L?1:-1,-1,0], l=Math.hypot(...v), f=v.map(x=>x/l), palm=[L?-.62:.62,-.62,-.2]; 
    let ax=[f[1]*palm[2]-f[2]*palm[1],f[2]*palm[0]-f[0]*palm[2],f[0]*palm[1]-f[1]*palm[0]]; const al=Math.hypot(...ax)||1; ax=ax.map(x=>x/al); if(d===0)ax=[ax[0]*.5,(L?-1:1)*.7,ax[2]*.5]; const n=Math.hypot(...ax),q=Math.sin(a/2)/n; r.push([ax[0]*q,ax[1]*q,ax[2]*q,Math.cos(a/2)]); }
  return FP[name]=r;
}
class RigSkeleton extends THREE.Skeleton{
  constructor(){ const b=[]; for(let i=0;i<NB+30;i++)b.push(new THREE.Bone()); super(b,b.map(()=>new THREE.Matrix4())); this.dirty=true; }
  // last frame's pose, so the camera knows how fast every limb moved
  history(){ if(this.prevT)return this.prevT; const t=this.boneTexture; this.prev=new Float32Array(this.boneMatrices.length); this.prev.set(this.boneMatrices); this.prevT=new THREE.DataTexture(this.prev,t.image.width,t.image.height,THREE.RGBAFormat,THREE.FloatType); this.prevT.needsUpdate=true; return this.prevT; }
  keep(){ if(!this.prevT)return; this.prev.set(this.boneMatrices); this.prevT.needsUpdate=true; }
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
const WETSKIN='roughnessFactor=mix(roughnessFactor,roughnessFactor*.42,uWet*uRainK);diffuseColor.rgb*=mix(1.,mix(.62,.90,gSkin),uWet*uRainK);';
function bodyMaterial(kit,layout,u){
  const m=new THREE.MeshStandardMaterial({map:texture(`kit_${kit}.webp`),normalMap:texture(layout===2?'body2_n.webp':'body_n.webp',false),roughness:.78,metalness:0,side:THREE.DoubleSide}); m.shadowSide=THREE.FrontSide; m.normalScale.set(1.15,1.15); m.defines.SKINL=''; m.defines.GAO='';
  const orm={value:texture(layout===2?'body2_m.webp':'body_m.webp',false)};
  return hook(m,'body',s=>{ Object.assign(s.uniforms,u,{uOrm:orm,uRainK:GU.uRain});
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uSkin,uBoot;uniform sampler2D uNum,uOrm;uniform float uCell,uRainK;float isSkin=0.,isBoot=0.,kNear=0.;vec3 orm;')
     .replace('#include <map_fragment>',`vec4 sd=texture2D(map,vMapUv); float am=sd.a; isSkin=smoothstep(.32,.4,am)*(1.-smoothstep(.62,.72,am)); isBoot=1.-smoothstep(.22,.3,am); orm=texture2D(uOrm,vMapUv).rgb;
      vec3 dc=sd.rgb*mix(vec3(1.),uSkin,isSkin)*mix(vec3(1.),uBoot,isBoot);
      if(uCell>=0.){ vec2 q=vec2((.62-vMapUv.x)/.24,(.425-vMapUv.y)/.24); vec2 cell=vec2(mod(uCell,4.),floor(uCell/4.));
        if(q.x>.01&&q.x<.99&&q.y>.01&&q.y<.99){ vec4 nc=texture2D(uNum,(cell+q)*.25); dc=mix(dc,nc.rgb,nc.a);} 
        vec2 r=vec2((vMapUv.x-.153)/.036,(vMapUv.y-.142)/.044); if(r.x>0.&&r.x<1.&&r.y>0.&&r.y<1.){ vec4 nc=texture2D(uNum,(cell+vec2(.12+r.x*.76,.29+r.y*.66))*.25); dc=mix(dc,nc.rgb,nc.a);} }
      // knitted jersey: rows of tiny holes that fade out before they can shimmer
      vec2 kn=vMapUv*vec2(300.,330.); float fw=max(fwidth(kn.x),fwidth(kn.y)); kNear=(1.-smoothstep(.16,.55,fw))*(1.-isSkin)*(1.-isBoot); kn.x+=.5*step(.5,fract(kn.y*.5)); vec2 kf=fract(kn)-.5; float hole=smoothstep(.36,.16,length(kf*vec2(1.,1.25)));
      dc*=1.-hole*.34*kNear; dc*=.94+.12*texture2D(uDet,vMapUv*3.).b; if(isSkin>.5){dc*=.90+.20*texture2D(uDet,vMapUv*9.).b;dc=mix(vec3(dot(dc,vec3(.3,.6,.1))),dc,.86)*1.05;}
      gSkin=isSkin; gThin=mix(orm.b*.30*(1.-isBoot),orm.b*.75,isSkin); gTr=mix(vec3(.75),vec3(1.,.26,.12),isSkin); gAO=mix(1.,orm.r,.92);
      diffuseColor.rgb*=dc;`)
     .replace('#include <roughnessmap_fragment>','float swt=texture2D(uDet,vMapUv*5.).b; float roughnessFactor=mix(mix(orm.g,mix(.60,.40,smoothstep(.35,.65,swt)),isSkin),.30+.25*swt,isBoot);'+WETSKIN)
     .replace('#include <normal_fragment_maps>',`vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.; mapN.xy*=normalScale; mapN.xy+=kf*hole*1.5*kNear; mapN.xy+=(texture2D(uDet,vMapUv*22.).rg-.5)*mix(.10,.55,isSkin)*(1.-smoothstep(.0035,.016,fwidth(vMapUv.x)*4.)); normal=normalize(tbn*mapN);`)
     .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      { float fz=pow(1.-saturate(dot(normal,geometryViewDir)),3.); reflectedLight.indirectDiffuse+=(irradiance+iblIrradiance)*RECIPROCAL_PI*material.diffuseColor*fz*.55*(1.-isBoot)*(1.-isSkin); }`); });
}
// skin keeps its real highlights (forehead, nose, lips), eyes shine, hair scatters instead of mirroring
const headMats={};
function headMaterials(k){
  if(headMats[k])return headMats[k]; const h=man.heads[k], orm={value:texture(`h${k}_m.webp`,false)};
  const a=new THREE.MeshStandardMaterial({map:texture(`h${k}.webp`),normalMap:texture(`h${k}_n.webp`,false),roughness:.56}); a.normalScale.set(1.1,1.1); a.defines.SKINL=''; a.defines.GAO='';
  hook(a,'head',s=>{ Object.assign(s.uniforms,{uOrm:orm,uRainK:GU.uRain});
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uOrm;uniform float uRainK;vec3 orm;float sk=1.,eye=0.;')
     .replace('#include <map_fragment>',`#include <map_fragment>
      orm=texture2D(uOrm,vMapUv).rgb; eye=1.-smoothstep(.066,.074,length(vMapUv-vec2(.262,.932))); sk=max(smoothstep(.013,.034,dot(diffuseColor.rgb,vec3(.3,.59,.11))),eye); gSkin=sk*(1.-eye); gThin=orm.b*.85*sk*(1.-eye); gAO=orm.r; diffuseColor.rgb*=mix(1.,.93+.14*texture2D(uDet,vMapUv*7.).b,gSkin);`)
     .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(.96,orm.g-.10*smoothstep(.42,.66,texture2D(uDet,vMapUv*6.).b)*gSkin,sk);`+WETSKIN)
     .replace('#include <normal_fragment_maps>',`vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.; mapN.xy*=normalScale; mapN.xy+=(texture2D(uDet,vMapUv*8.).rg-.5)*.42*gSkin*(1.-smoothstep(.0015,.0075,fwidth(vMapUv.x)*3.)); normal=normalize(tbn*mapN);`)
     .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=mix(.22,1.,sk); material.specularF90*=mix(.15,1.,sk);')
     .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular*mix(1.,.08,eye),vec3(.75)); reflectedLight.directDiffuse*=mix(1.,.72,eye);'); }); // a wet eye glints, it does not glow
  const r=[a];
  if(h.hair){const o=new THREE.MeshStandardMaterial({map:texture(`h${k}_o.webp`),roughness:.96,alphaTest:.38,side:THREE.DoubleSide});o.shadowSide=THREE.DoubleSide; o.defines.SKINL=''; hook(o,'hair',s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ngThin=.35;gTr=vec3(1.3,1.,.75);').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=.22; material.specularF90*=.15;')}); r.push(o)}
  return headMats[k]=r;
}
const lum=c=>c[0]*.3+c[1]*.59+c[2]*.11;
export class Human{
  constructor({kit='falcons',layout=1,head=0,cell=-1,atlas=null,boot=[1,1,1],scale=1,gloves=false}){
    this.root=new THREE.Group(); this.root.scale.setScalar(scale); this.scale=scale; this.sk=new RigSkeleton(); this.sk.computeBoneTexture();
    const base=layout===2?[.68,.42,.31]:[.55,.30,.17], h=man.heads[head].skin; // tint arms/legs to match the face
    this.u={uSkin:{value:new THREE.Color(...h.map((v,i)=>Math.min(2.1,v/base[i]*(layout===1?1.28:1.1))))},uBoot:{value:new THREE.Color(...boot)},uNum:{value:atlas||BLANK},uCell:{value:cell}};
    this.body=layout===2?'body2':'body'; this.head=head; this.lod=-1; this.bm=bodyMaterial(kit,layout,this.u); this.hm=headMaterials(head);
    const mk=(g,m)=>{const s=new THREE.SkinnedMesh(g,m);s.bindMode='detached';s.bind(this.sk,new THREE.Matrix4());s.castShadow=true;s.receiveShadow=true;this.root.add(s);return s};
    this.mb=mk(geometry(this.body),this.bm); this.mh=mk(geometry('h'+head),this.hm); this.setLod(1); this.hand('relax','relax'); this.root.traverse(o=>o.matrixAutoUpdate=true);
  }
  setKit(kit,atlas,cell){ this.bm.map=texture(`kit_${kit}.webp`); if(atlas)this.u.uNum.value=atlas; this.u.uCell.value=cell??-1; }
  setLod(l){ if(l===this.lod)return; this.lod=l; const s=['','_m','_l'][l]; this.mb.geometry=geometry(this.body+s); this.mh.geometry=geometry('h'+this.head+s); }
  hand(l,r){ this.hl=fingerPose(l); this.hr=fingerPose(r); this.hn=[l,r]; }
  apply(pose){ writeBones(this.sk,pose,this.hl,this.hr,true); }
  joint(i,v){ const M=this.sk.boneMatrices,o=i*16,r=REST[i]; v.set(M[o]*r[0]+M[o+4]*r[1]+M[o+8]*r[2]+M[o+12],M[o+1]*r[0]+M[o+5]*r[1]+M[o+9]*r[2]+M[o+13],M[o+2]*r[0]+M[o+6]*r[1]+M[o+10]*r[2]+M[o+14]); return v.applyMatrix4(this.root.matrixWorld); }
  dispose(){ this.sk.prevT?.dispose(); this.onDispose?.(); this.sk.dispose(); this.bm.dispose(); }
}
