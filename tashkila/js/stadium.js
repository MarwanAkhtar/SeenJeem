// Pitch, goals, stands, crowd, sky and lights. Everything is built in code; textures live in assets/.
import * as THREE from 'three';
import { texture, Human, fans, ANISO, headReady } from './people.js';
import { GoalNet } from './net.js';
import { clips } from './moves.js';
import { POSE, sample, normalize } from './rig.js';

export const FIELD={L:52.5,W:34}; const LW=.12;
const G=(c)=>c.replace(/\s+/g,' ');
export const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;

export const MOODS={
  day:   {sun:[-.42,.74,.52], sunC:0xfff1dc, sunI:3.7, hemi:[0xbcd8ff,0x5b7a3c,.95], env:.55, sky:['#2f74c0','#9cc7ea','#dfeaf0'], fog:0xc6d8e4, fogD:.0014, crowd:[.98,.96,.93], exp:.90, lamps:0, stars:0},
  night: {sun:[-.60,.62,.50], sunC:0xf3f6ff, sunI:2.5, hemi:[0x8ea6cc,0x33451f,.55], env:.34, sky:['#02040a','#070d18','#101a2a'], fog:0x0c1420, fogD:.0030, crowd:[.60,.63,.70], exp:1.52, lamps:1, stars:1, sun2:[-.30,.70,-.64], sun2I:1.75, sun3:[.72,.60,.10], sun3I:1.15},
  dusk:  {sun:[-.80,.30,.40], sunC:0xffc48c, sunI:3.3, hemi:[0x9fb0dc,0x55532f,1.1], env:.62, sky:['#243f78','#d98a5e','#ffcf94'], fog:0xb98f78, fogD:.0024, crowd:[.80,.66,.56], exp:1.34, lamps:.75, stars:0, sun3:[.72,.60,.10], sun3I:.7},
};

// --- pitch ---------------------------------------------------------------
function pitchMaterial(q){
  const g=texture('grass.webp'), n=texture('grass_n.webp',false); for(const t of[g,n]){t.wrapS=t.wrapT=THREE.RepeatWrapping}
  const m=new THREE.MeshStandardMaterial({map:g,normalMap:n,roughness:.93,metalness:0}); m.normalScale.set(.75,.75);
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,q.ledU);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vWP;uniform sampler2D uLed;uniform float uLedX;\n${NOISE}
      float ln(float d,float w){float f=length(vec2(dFdx(d),dFdy(d)))+.004;w=max(w,f*.46);return clamp((w+f*.5-abs(d))/f,0.,1.);}
      vec2 fpx; // size of a pixel on the grass along x and z, taken from the plain position so it never drops to nothing on top of a line
      float bar(vec2 q,vec2 a,vec2 b){vec2 d=abs(q-(a+b)*.5)-abs(b-a)*.5,e=max(vec2(0.),fpx*.46-.06),c=clamp((e+fpx*.5-d)/fpx,0.,1.);return c.x*c.y;}
      float lines(vec2 p){ vec2 gx=dFdx(p),gy=dFdy(p); fpx=vec2(length(vec2(gx.x,gy.x)),length(vec2(gx.y,gy.y)))+.004; float w=${LW/2}; vec2 q=abs(p); float r=0.; float L=52.5,W=34.;
        r=max(r,bar(q,vec2(-1.,W-w*2.),vec2(L,W)));                 // touchlines
        r=max(r,bar(q,vec2(L-w*2.,0.),vec2(L,W)));                           // goal lines
        r=max(r,bar(q,vec2(-1.,0.),vec2(w,W)));                               // halfway
        float dc=length(p); r=max(r,ln(dc-9.15+w,w)); r=max(r,1.-smoothstep(.10,.13,dc));
        r=max(r,bar(q,vec2(L-16.5,20.16-w*2.),vec2(L,20.16))); r=max(r,bar(q,vec2(L-16.5,0.),vec2(L-16.5+w*2.,20.16)));
        r=max(r,bar(q,vec2(L-5.5,9.16-w*2.),vec2(L,9.16))); r=max(r,bar(q,vec2(L-5.5,0.),vec2(L-5.5+w*2.,9.16)));
        float ds=length(q-vec2(L-11.,0.)); r=max(r,1.-smoothstep(.10,.13,ds)); if(q.x<L-16.5)r=max(r,ln(ds-9.15+w,w));
        float k=length(q-vec2(L,W)); if(q.x<L&&q.y<W)r=max(r,ln(k-1.+w,w));
        return r; }`)
     .replace('#include <map_fragment>',`
      vec2 wp=vWP.xz; float dist=length(cameraPosition-vWP); vec2 u1=wp/1.7, u2=vec2(wp.x*.83+wp.y*.55,-wp.x*.55+wp.y*.83)/3.9;
      vec3 ga=texture2D(map,u1).rgb, gb=texture2D(map,u2).rgb; float far=smoothstep(6.,34.,dist);
      vec3 gc=mix(ga*.62+gb*.38,vec3(.043,.108,.0155)+(gb-.03)*.3,far*.72); gc*=1.10; gc=mix(gc,vec3(dot(gc,vec3(.3,.6,.1)))*vec3(.90,1.10,.55),.22); gc*=.86;
      float bx_=(52.5-abs(wp.x)+vn(wp*1.7)*.05)/11.; float bb=smoothstep(.0,.020,fract(bx_))*(1.-smoothstep(.5,.520,fract(bx_)));
      vec3 vd=normalize(cameraPosition-vWP); float lean=mix(-1.,1.,bb)*clamp(vd.x*1.25+.18*sign(vd.x),-1.,1.); 
      float cross_=smoothstep(.0,.02,fract(wp.y/11.334))*(1.-smoothstep(.5,.52,fract(wp.y/11.334)));
      gc*=1.+.25*lean+ (bb-.5)*.34 + (cross_-.5)*.06; float gv=dot(mix(ga,gb,.35),vec3(.3,.6,.1))/.085; gc*=mix(mix(1.,.35+.65*gv,.9),1.,smoothstep(8.,30.,dist)); float dn=vn(wp*.9)*.5+vn(wp*3.7)*.3+vn(wp*11.)*.2; gc*=.74+.52*dn;
      float mac=fbm(wp*.16); gc*=.86+.28*mac; gc=mix(gc,gc*vec3(1.22,1.06,.8),smoothstep(.55,.85,fbm(wp*.09+9.))*.4);
      vec2 aq=abs(wp); float wear=exp(-pow(length((aq-vec2(50.8,0.))*vec2(.55,.26)),2.)*1.6)*.55+exp(-pow(length(wp)*.30,2.))*.16+exp(-pow(length((aq-vec2(41.0,0.))*vec2(.62,.95)),2.))*.55+exp(-pow(length((aq-vec2(52.2,0.))*vec2(1.1,.42)),2.))*.5;
      float wn=fbm(wp*2.6); gc=mix(gc,vec3(.115,.088,.040)*(.7+.6*wn),clamp(wear*smoothstep(.38,.68,wn),0.,.62));
      float out_=step(52.9,aq.x)+step(34.4,aq.y); gc*=out_>0.?.93:1.;
      float ll=lines(wp); float bld=dot(ga,vec3(.33))*11.; float cov=ll*clamp(mix(.62+.5*bld,1.05,smoothstep(3.,18.,dist)),0.,1.);
      gc=mix(gc,vec3(.80,.82,.80)*(.86+.14*mac),clamp(cov,0.,.97)*.94);
      diffuseColor.rgb*=gc; float gloss=(1.-ll)*(.5+.5*mac);`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.95,.66,gloss*smoothstep(4.,16.,dist));')
     .replace('#include <emissivemap_fragment>',`float lb=max(0.,1.-(56.6-aq.x)/5.); if(aq.x<56.6&&aq.y<36.){ vec3 lc=textureLod(uLed,vec2((wp.y+36.1)/60.8+uLedX,.5),6.6).rgb; totalEmissiveRadiance+=gc*lc*lb*lb*2.2*step(0.,wp.x); }`)
     .replace('#include <normal_fragment_maps>',`vec3 mapN=texture2D(normalMap,vWP.xz/1.7).xyz*2.-1.; mapN.xy*=normalScale*(1.-smoothstep(5.,26.,length(cameraPosition-vWP))); normal=normalize((viewMatrix*vec4(normalize(vec3(mapN.x,mapN.z,-mapN.y)),0.)).xyz);`);
    if(q.wet)s.fragmentShader=s.fragmentShader;
  }; return m;
}
// ring of real 3D blades around the point of interest; positions wrap so they never swim
export class Blades{
  constructor(n,R=3.2){ this.R=R; const b=new THREE.BufferGeometry(); const w=.0045,h=1; const P=[],I=[]; for(let k=0;k<4;k++){const a=k*1.7+.4,c=Math.cos(a),s=Math.sin(a),ox=k?Math.cos(k*2.1)*.011:0,oz=k?Math.sin(k*2.1)*.011:0,hh=h*(1-.13*k),o=k*5; for(const[x,y]of[[-w,0],[w,0],[-w*.8,.5],[w*.8,.5],[0,1]])P.push(ox+x*c+y*y*.006*s,y*hh,oz+x*s-y*y*.006*c); I.push(o,o+1,o+2,o+2,o+1,o+3,o+2,o+3,o+4)} b.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); b.setIndex(I);
    const g=new THREE.InstancedBufferGeometry(); g.index=b.index; g.setAttribute('position',b.attributes.position); const a=new Float32Array(n*4); for(let i=0;i<n;i++){a[i*4]=Math.random();a[i*4+1]=Math.random();a[i*4+2]=Math.random();a[i*4+3]=Math.random()} g.setAttribute('aR',new THREE.InstancedBufferAttribute(a,4)); g.instanceCount=n;
    this.u={uC:{value:new THREE.Vector3()},uR:{value:R},uT:{value:0}};
    const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,side:THREE.DoubleSide}); m.onBeforeCompile=s=>{Object.assign(s.uniforms,this.u);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aR;uniform vec3 uC;uniform float uR,uT;varying float vH;varying vec4 vR;varying vec2 vW;')
       .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(vec3(0.,1.,0.));')
       .replace('#include <begin_vertex>',`vec2 o=(aR.xy-.5)*2.*uR; vec2 w=o+floor((uC.xz-o)/(2.*uR)+.5)*2.*uR; float d=length(w-uC.xz)/uR; float s=1.-smoothstep(.62,1.,d);
         float an=aR.z*6.283, hh=(.020+.017*aR.w)*s; float hy=position.y; vec2 dir=vec2(cos(an),sin(an)); float bend=(.35+.5*fract(aR.z*7.7))*hh*hy*hy; bend+=sin(uT*1.7+w.x*1.3+w.y)*.0016*hy;
         float wd=1.+smoothstep(2.,9.,length(cameraPosition-vec3(w.x,0.,w.y)))*1.6; vec2 lp=vec2(dir.x*position.x-dir.y*position.z,dir.y*position.x+dir.x*position.z)*wd; vec3 transformed=vec3(w.x+lp.x+dir.x*bend,hy*hh,w.y+lp.y+dir.y*bend); vH=hy; vR=aR; vW=w;`)
       .replace('#include <project_vertex>','vec4 mvPosition=viewMatrix*vec4(transformed,1.); gl_Position=projectionMatrix*mvPosition;').replace('#include <worldpos_vertex>','vec4 worldPosition=vec4(transformed,1.);');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vH;varying vec4 vR;varying vec2 vW;').replace('#include <color_fragment>',`vec3 gcol=mix(vec3(.020,.054,.007),vec3(.044,.100,.016),vR.w)*mix(.50,1.40,vH); if(vR.z>.988)gcol=mix(gcol,vec3(.10,.10,.045),.6);
         vec2 q=abs(vW); float bb=step(fract((52.5-abs(vW.x))/11.),.5); gcol*=1.+(bb-.5)*.5;
         float L=52.5,W=34.; float dl=min(min(abs(q.y-W+.06),abs(q.x-L+.06)),abs(vW.x)); if(q.y<20.16&&q.x>L-16.6)dl=min(dl,abs(q.x-L+16.44)); if(q.x>L-16.5)dl=min(dl,abs(q.y-20.1)); if(q.y<9.16&&q.x>L-5.6)dl=min(dl,abs(q.x-L+5.44)); if(q.x>L-5.5)dl=min(dl,abs(q.y-9.1)); dl=min(dl,abs(length(vW)-9.09)); if(q.x>L+.02||q.y>W+.02)dl=9.;
         if(dl<.06)gcol=mix(gcol,vec3(.78),.86); diffuseColor.rgb=gcol;`).replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); vec3 nonPerturbedNormal=normal;'); };
    this.mesh=new THREE.Mesh(g,m); this.mesh.frustumCulled=false; this.mesh.receiveShadow=true; }
  update(c,t,R){ this.u.uC.value.copy(c); this.u.uT.value=t; if(R)this.u.uR.value=R; }
}
// --- goals ---------------------------------------------------------------
function netTexture(){ const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'); x.clearRect(0,0,128,128); x.strokeStyle='#fff'; x.lineWidth=7; x.beginPath(); for(let i=0;i<=1;i++){x.moveTo(i*128,0);x.lineTo(i*128,128);x.moveTo(0,i*128);x.lineTo(128,i*128)} x.stroke(); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=ANISO; t.colorSpace=THREE.SRGBColorSpace; return t; }
export const GOAL={w:7.32,h:2.44,d:2.0};
function goal(side,netU){
  const g=new THREE.Group(), pm=new THREE.MeshStandardMaterial({color:0xf4f6f7,roughness:.32,metalness:.05}), r=.06, W=GOAL.w/2+r, H=GOAL.h+r;
  const cyl=(a,b,rad=r)=>{const d=new THREE.Vector3().subVectors(b,a),m=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,d.length(),16),pm);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=m.receiveShadow=true;g.add(m)};
  const v=(x,y,z)=>new THREE.Vector3(x,y,z); cyl(v(0,0,-W),v(0,H,-W));cyl(v(0,0,W),v(0,H,W));cyl(v(0,H,-W-r),v(0,H,W+r));
  for(const s of[-1,1]){cyl(v(.02,H,s*W),v(1.0,H-.02,s*W),.022);cyl(v(1.0,H-.02,s*W),v(GOAL.d,.03,s*W),.022);cyl(v(.02,.03,s*W),v(GOAL.d,.03,s*W),.022)} cyl(v(GOAL.d,.03,-W),v(GOAL.d,.03,W),.022);
  // net: roof + back + sides, displaced where the ball hits
  const pos=[],uv=[],idx=[]; const quad=(f,nu,nv,su,sv)=>{const o=pos.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=f(i/nu,j/nv);pos.push(...p);uv.push(i/nu*su,j/nv*sv)}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*(nu+1)+i;idx.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1)}};
  const prof=t=>{const a=.98,b=Math.hypot(1,GOAL.h);const s=t*(a+b);if(s<a)return[s,H-.03*Math.sin(s*3)];const k=(s-a)/b;return[a+k*(GOAL.d-a)-.13*Math.sin(k*3.14),H*(1-k)]}; const cell=.12;
  quad((u,t)=>{const[x,y]=prof(t);return[x,y,(u-.5)*2*W]},36,22,2*W/cell,3.6/cell);
  for(const s of[-1,1])quad((u,t)=>{const y=H*(1-t),mx=y>H-.01?1:1+(1-y/H)*(GOAL.d-1);return[u*mx,y,s*(W+.02*Math.sin(u*3)*Math.sin(t*3))]},10,14,1.6/cell,H/cell);
  const ng=new THREE.BufferGeometry(); ng.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ng.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); ng.setIndex(idx); ng.computeVertexNormals();
  const nm=new THREE.MeshStandardMaterial({map:netTexture(),transparent:true,side:THREE.DoubleSide,roughness:.9,depthWrite:false,opacity:.92}); nm.onBeforeCompile=s=>{Object.assign(s.uniforms,netU);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec4 uHit;uniform float uHT;').replace('#include <begin_vertex>',`vec3 transformed=position; float hd=distance(position.yz,uHit.yz); float am=uHit.w*exp(-hd*hd*1.1)*exp(-uHT*1.7); float wv=cos(uHT*13.-hd*3.2)*.45+.55; transformed.x+=am*wv*step(0.,uHT)*smoothstep(0.,.9,position.x); transformed.y+=am*.25*sin(uHT*11.-hd*2.)*step(0.,uHT)*smoothstep(0.,.5,position.x);`)};
  const net=new THREE.Mesh(ng,nm); net.renderOrder=3; g.add(net); g.position.x=side*(FIELD.L-.06+.0); if(side<0)g.rotation.y=Math.PI; return g;
}
// --- rounded-rectangle path for the bowl ----------------------------------
function ringPoint(s,d){ // s in [0,1), d = distance outside the pitch-side base rectangle
  const a=57.5-9,b=40.5-9,r=9+d; const qa=Math.PI/2*r, segs=[2*b,qa,2*a,qa,2*b,qa,2*a,qa]; const base=[2*b,Math.PI/2*9,2*a,Math.PI/2*9,2*b,Math.PI/2*9,2*a,Math.PI/2*9], T=base.reduce((x,y)=>x+y); let l=((s%1)+1)%1*T,i=0; while(l>base[i]){l-=base[i];i=(i+1)%8} const u=l/base[i]; const c=[[a,-b],[a,b],[-a,b],[-a,-b]];
  if(i%2===0){const k=i/2; if(k===0)return[a+r,-b+2*b*u,1,0]; if(k===1)return[a-2*a*u,b+r,0,1]; if(k===2)return[-a-r,b-2*b*u,-1,0]; return[-a+2*a*u,-b-r,0,-1];}
  const k=(i-1)/2, a0=[0,Math.PI/2,Math.PI,Math.PI*1.5][k]+u*Math.PI/2, cc=[c[1],c[2],c[3],c[0]][k]; return[cc[0]+Math.cos(a0)*r,cc[1]+Math.sin(a0)*r,Math.cos(a0),Math.sin(a0)];
}
const TIERS=[{y:1.15,d:2.5,n:20,rise:.42,dep:.80},{y:12.2,d:17.5,n:18,rise:.56,dep:.80}];
export class Stadium{
  constructor(scene,q){ this.q=q; this.scene=scene; this.group=new THREE.Group(); scene.add(this.group); this.netU=[0,1].map(()=>({uHit:{value:new THREE.Vector4(1.6,1,0,0)},uHT:{value:-1}}));
    q.ledU={uLed:{value:null},uLedX:{value:0}}; const pm=pitchMaterial(q); const p=new THREE.Mesh(new THREE.PlaneGeometry(130,98,1,1),pm); p.rotation.x=-Math.PI/2; p.receiveShadow=true; this.group.add(p); this.pitch=p;
    this.goals=[new GoalNet(this.group,q.low),new GoalNet(this.group,q.low)]; this.goals[0].g.position.x=-52.44; this.goals[0].g.rotation.y=Math.PI; this.flags(); this.stands(); this.boards(); this.sky(); this.lights(); if(q.blades){this.blades=new Blades(q.blades);this.group.add(this.blades.mesh)} }
  flags(){ const pole=new THREE.CylinderGeometry(.016,.016,1.5,8),pm=new THREE.MeshStandardMaterial({color:0xf2d23a,roughness:.5}),fm=new THREE.MeshStandardMaterial({color:0xe33b1c,side:THREE.DoubleSide,roughness:.8}); this.fl=[]; for(const x of[-1,1])for(const z of[-1,1]){const a=new THREE.Mesh(pole,pm);a.position.set(x*52.5,.75,z*34);a.castShadow=true;const g=new THREE.PlaneGeometry(.45,.32,8,1);g.translate(.225,0,0);const f=new THREE.Mesh(g,fm);f.position.set(x*52.5,1.33,z*34);f.castShadow=true;this.fl.push(f);this.group.add(a,f)} }
  stands(){
    const S=this.q.low?132:200, con=new THREE.MeshStandardMaterial({color:0x8f949b,roughness:.95}), seat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}); const pos=[],col=[],idx=[]; const push=(s,d,y,c)=>{const[x,z]=ringPoint(s,d);pos.push(x,y,z);col.push(...c)};
    const strip=(rows)=>{ for(let r=0;r<rows.length-1;r++){ const [A,Bq]=[rows[r],rows[r+1]],o=pos.length/3; for(let i=0;i<=S;i++){push(i/S,A[0],A[1],A[2]);push(i/S,Bq[0],Bq[1],A[3]||A[2])} for(let i=0;i<S;i++){const a=o+i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)} } };
    this.seatC=new THREE.Color(0x17407c); const sc=[.018,.05,.145],tr=[.17,.175,.185],wal=[.34,.35,.37];
    strip([[-.2,0,[.08,.09,.11]],[-.2,1.05,[.42,.44,.47]],[0,1.05,wal],[1.6,1.0,tr],[TIERS[0].d,1.0,tr]]);
    TIERS.forEach((t,k)=>{const rows=[]; for(let i=0;i<t.n;i++){const d=t.d+i*t.dep,y=t.y+i*t.rise; rows.push([d,y,tr],[d+t.dep*.56,y,sc],[d+t.dep*.60,y+.42,sc],[d+t.dep*.70,y+.42,sc],[d+t.dep*.72,y+.02,tr],[d+t.dep,y,tr])} strip(rows);
      if(k===0)strip([[t.d+t.n*t.dep,t.y+t.n*t.rise-.4,tr],[t.d+t.n*t.dep+.6,9.4,[.10,.11,.13]],[TIERS[1].d-1.2,9.4,[.08,.09,.10]],[TIERS[1].d-1.2,10.4,[.13,.14,.16]],[TIERS[1].d-1.2,12.6,[.36,.38,.41]],[TIERS[1].d-1.0,12.6,wal],[TIERS[1].d-1.0,12.1,wal],[TIERS[1].d,12.1,tr]]);
      else strip([[t.d+t.n*t.dep,t.y+t.n*t.rise,tr],[t.d+t.n*t.dep+.2,27.5,[.075,.082,.095]],[t.d+t.n*t.dep+3,27.5,[.07,.075,.09]]]);});
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); const m=new THREE.Mesh(g,seat); seat.side=THREE.DoubleSide; m.receiveShadow=false; this.group.add(m); this.bowl=m;
    // roof: outer rim to a cantilevered inner edge, with a glazed front strip and trusses
    const rp=[],ri=[],rc=[]; const prof=[[34,27.6,.30],[34,29.2,.8],[20,31.6,.85],[9,31.2,.85],[8.2,30.7,.6],[8.2,30.2,.35],[20,29.9,.62],[34,27.6,.5]]; prof.forEach((p,r)=>{for(let i=0;i<=S;i++){const[x,z]=ringPoint(i/S,p[0]);rp.push(x,p[1],z);rc.push(p[2],p[2]*1.01,p[2]*1.03)}}); for(let r=0;r<prof.length-1;r++)for(let i=0;i<S;i++){const a=r*(S+1)+i,b=a+S+1;ri.push(a,b,a+1,a+1,b,b+1)}
    const rg=new THREE.BufferGeometry(); rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3)); rg.setAttribute('color',new THREE.Float32BufferAttribute(rc,3)); rg.setIndex(ri); rg.computeVertexNormals(); const roof=new THREE.Mesh(rg,this.roofM=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})); this.group.add(roof);
    const nT=this.q.low?36:56, tg=new THREE.BoxGeometry(.28,.5,27), tm=new THREE.MeshStandardMaterial({color:0x6d747d,roughness:.5,metalness:.5}), ti=new THREE.InstancedMesh(tg,tm,nT); const o=new THREE.Object3D(); for(let i=0;i<nT;i++){const[x,z,nx,nz]=ringPoint((i+.5)/nT,20.5);o.position.set(x,29.6,z);o.lookAt(x+nx,29.55,z+nz);o.updateMatrix();ti.setMatrixAt(i,o.matrix)} this.group.add(ti);
    // lamps along the roof edge
    const nL=this.q.low?120:200; const lg=new THREE.PlaneGeometry(.95,.55), lm=this.lampM=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false,fog:false,side:THREE.DoubleSide}); const li=new THREE.InstancedMesh(lg,lm,nL); for(let i=0;i<nL;i++){const[x,z,nx,nz]=ringPoint((i+.5)/nL,8.0);o.position.set(x,30.0,z);o.lookAt(x*.1,0,z*.1);o.updateMatrix();li.setMatrixAt(i,o.matrix)} this.lamps=li; this.group.add(li);
    this.screens();
  }
  screens(){ const c=this.scr=document.createElement('canvas'); c.width=1024; c.height=512; this.scrT=new THREE.CanvasTexture(c); this.scrT.colorSpace=THREE.SRGBColorSpace; const m=new THREE.MeshBasicMaterial({map:this.scrT,toneMapped:false,color:0xbfbfbf}); const fr=new THREE.MeshStandardMaterial({color:0x14171c,roughness:.6}); for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(16,8),m);p.position.set(s*76.2,24.4,0);p.lookAt(0,10,0);const b=new THREE.Mesh(new THREE.BoxGeometry(17,9,.5),fr);b.position.copy(p.position);b.quaternion.copy(p.quaternion);b.translateZ(-.3);this.group.add(b,p)} }
  boards(){ const W=4096,H=64,c=document.createElement('canvas'); c.width=W; c.height=H; this.led=c; const t=this.ledT=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=THREE.RepeatWrapping; t.anisotropy=ANISO; const m=this.ledM=new THREE.MeshBasicMaterial({map:t,toneMapped:false,color:0xa8a8a8}); const back=new THREE.MeshStandardMaterial({color:0x15181d,roughness:.7});
    const mk=(len,x,z,ry,rep,off)=>{const g=new THREE.PlaneGeometry(len,.95);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*rep+off);const p=new THREE.Mesh(g,m);p.position.set(x,.50,z);p.rotation.y=ry;const b=new THREE.Mesh(new THREE.BoxGeometry(len,.98,.16),back);b.position.copy(p.position);b.quaternion.copy(p.quaternion);b.translateZ(-.09);b.receiveShadow=true;this.group.add(p,b)}; mk(104,0,-38.6,0,1.7,0);mk(104,0,38.6,Math.PI,1.7,.3);mk(27,56.6,-22.5,-Math.PI/2,.444,.0);mk(17.9,56.6,0,-Math.PI/2,.2944,.444);mk(27,56.6,22.5,-Math.PI/2,.444,.7384);mk(17,-56.2,0,Math.PI/2,.28,.62);mk(27,-56.2,-21.6,Math.PI/2,.44,.2);mk(27,-56.2,21.6,Math.PI/2,.44,.7);
    this.q.ledU.uLed.value=t; this.ribbon();
    // dugouts and VAR monitor
    const gl=new THREE.MeshStandardMaterial({color:0x9fc3d8,transparent:true,opacity:.28,roughness:.1,metalness:.1,side:THREE.DoubleSide}); for(const s of[-1,1]){const g=new THREE.CylinderGeometry(1.7,1.7,11,20,1,true,Math.PI*.98,Math.PI*.62);g.rotateZ(Math.PI/2);const d=new THREE.Mesh(g,gl);d.position.set(s*14,.55,-41.2);d.rotation.x=.2;this.group.add(d);const b=new THREE.Mesh(new THREE.BoxGeometry(10.6,.45,.6),new THREE.MeshStandardMaterial({color:0x1b2b47,roughness:.7}));b.position.set(s*14,.35,-41.4);b.castShadow=true;this.group.add(b)}
    const st=new THREE.Mesh(new THREE.BoxGeometry(.5,1.1,.4),back);st.position.set(0,.55,-36.6);st.castShadow=true;const mo=new THREE.Mesh(new THREE.BoxGeometry(.78,.5,.07),back);mo.position.set(0,1.34,-36.6);mo.castShadow=true;const sc=new THREE.Mesh(new THREE.PlaneGeometry(.70,.40),new THREE.MeshBasicMaterial({map:this.scrT,toneMapped:false}));sc.position.set(0,1.34,-36.56);this.group.add(st,mo,sc);
  }
  // narrow LED strip along the front of the upper tier
  ribbon(){ const S=400,p=[],u=[],id=[]; for(let i=0;i<=S;i++){const[x,z]=ringPoint(i/S,TIERS[1].d-1.42);p.push(x,10.75,z,x,11.75,z);u.push(i/S*6,0,i/S*6,1)} for(let i=0;i<S;i++){const a=i*2;id.push(a,a+1,a+2,a+1,a+3,a+2)} const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setIndex(id); this.group.add(this.rib=new THREE.Mesh(g,this.ribM=new THREE.MeshBasicMaterial({map:this.ledT,toneMapped:false,color:0x8a8a8a,side:THREE.DoubleSide}))); }
  ledDraw(items,cols){ const x=this.led.getContext('2d'),W=this.led.width,H=this.led.height; const n=items.length; for(let i=0;i<n;i++){const c=cols[i%cols.length],a=i*W/n; x.fillStyle=c[0]; x.fillRect(a,0,W/n+1,H); x.fillStyle=c[1]; x.font='800 42px Alexandria, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.direction='rtl'; x.fillText(items[i],a+W/n/2,H/2+3);} this.ledT.needsUpdate=true; }
  screenDraw(f){ const x=this.scr.getContext('2d'); f(x,1024,512); this.scrT.needsUpdate=true; }
  sky(){ this.skyU={uA:{value:new THREE.Color()},uB:{value:new THREE.Color()},uC:{value:new THREE.Color()},uS:{value:new THREE.Vector3()},uSC:{value:new THREE.Color()},uN:{value:0},uT:{value:0}};
    const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:this.skyU,vertexShader:'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
      fragmentShader:`varying vec3 vD;uniform vec3 uA,uB,uC,uS,uSC;uniform float uN,uT;${NOISE}
       void main(){vec3 d=normalize(vD);float h=max(d.y,0.);vec3 c=mix(uC,uB,smoothstep(0.,.16,h));c=mix(c,uA,smoothstep(.10,.75,h));float sd=max(dot(d,normalize(uS)),0.);
        if(uN<.5){c+=uSC*(pow(sd,420.)*6.+pow(sd,14.)*.16+pow(sd,3.)*.05);vec2 p=d.xz/(h+.12)*.75+vec2(uT*.004,0.);float f=fbm(p*1.15);f=smoothstep(.50,.86,f+.10*fbm(p*5.));float li=fbm(p*1.15+normalize(uS).xz*.12);vec3 cl=mix(uC*1.02,vec3(1.)*mix(.72,1.,smoothstep(.7,.35,li))+uSC*.12*pow(sd,4.),.62);c=mix(c,cl,f*smoothstep(.02,.22,h)*.82);}
        else{vec2 p=d.xz/(h+.2)*42.;vec2 i=floor(p);float s=h21(i);vec2 f=fract(p)-.5;c+=vec3(.75,.82,1.)*smoothstep(.12,.0,length(f))*step(.968,s)*smoothstep(.15,.6,h)*.7;c+=vec3(.10,.13,.18)*exp(-h*5.);}
        gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}); this.skyM=new THREE.Mesh(new THREE.SphereGeometry(400,32,20),m); this.skyM.frustumCulled=false; this.skyM.renderOrder=-10; this.group.add(this.skyM); }
  lights(){ const s=this.sun=new THREE.DirectionalLight(0xffffff,4); s.castShadow=true; const z=this.q.shadow; s.shadow.mapSize.set(z,z); s.shadow.bias=-.00025; s.shadow.normalBias=.022; s.shadow.radius=this.q.low?2:3; this.group.add(s,s.target); this.sun2=new THREE.DirectionalLight(0xffffff,0); if(!this.q.low){this.sun2.castShadow=true;this.sun2.shadow.mapSize.set(z/2,z/2);this.sun2.shadow.bias=-.0004;this.sun2.shadow.normalBias=.025;this.sun2.shadow.radius=4} this.group.add(this.sun2,this.sun2.target); this.sun3=new THREE.DirectionalLight(0xffffff,0); this.group.add(this.sun3,this.sun3.target); this.hemi=new THREE.HemisphereLight(0xffffff,0x445533,1); this.group.add(this.hemi); this.shadowR=22; }
  setMood(name,renderer){ const m=this.mood=MOODS[name],u=this.skyU; u.uA.value.set(m.sky[0]);u.uB.value.set(m.sky[1]);u.uC.value.set(m.sky[2]);u.uS.value.set(...m.sun).normalize();u.uSC.value.set(m.sunC);u.uN.value=m.stars;
    this.sun.color.set(m.sunC);this.sun.intensity=m.sunI;this.dir=new THREE.Vector3(...m.sun).normalize(); this.dir2=m.sun2?new THREE.Vector3(...m.sun2).normalize():null; this.sun2.visible=!!m.sun2; this.sun2.color.set(m.sunC); this.sun2.intensity=m.sun2?m.sun2I:0; this.sun3.visible=!!m.sun3; if(m.sun3){this.sun3.color.set(m.sunC);this.sun3.intensity=m.sun3I;this.sun3.position.set(...m.sun3).multiplyScalar(60);} this.hemi.color.set(m.hemi[0]);this.hemi.groundColor.set(m.hemi[1]);this.hemi.intensity=m.hemi[2]; this.scene.fog=new THREE.FogExp2(m.fog,m.fogD); renderer.toneMappingExposure=m.exp; this.bowl.material.color.setScalar(name==='night'?.34:.75); this.roofM.color.set(name==='night'?0x222932:name==='dusk'?0xb59a86:0xb9c0c8); this.lampM.color.setScalar(m.lamps?.15+m.lamps*5.5:.35);
    // image based light from the sky, the grass and the dark bowl
    const es=new THREE.Scene(); const sk=this.skyM.clone(); es.add(sk); const gr=new THREE.Mesh(new THREE.CircleGeometry(90,32),new THREE.MeshBasicMaterial({color:name==='night'?0x2c4a1c:0x4b7430})); gr.rotation.x=-Math.PI/2; gr.position.y=-1.6; es.add(gr); const bw=new THREE.Mesh(new THREE.CylinderGeometry(80,60,26,32,1,true),new THREE.MeshBasicMaterial({color:name==='night'?0x1c2430:0x6b7280,side:THREE.BackSide})); bw.position.y=11; es.add(bw); if(m.lamps>.5)for(let i=0;i<4;i++){const l=new THREE.Mesh(new THREE.PlaneGeometry(34,5),new THREE.MeshBasicMaterial({color:new THREE.Color(9,9.4,10).multiplyScalar(m.lamps),side:2}));const a=i*Math.PI/2+.78;l.position.set(Math.cos(a)*60,30,Math.sin(a)*60);l.lookAt(0,0,0);es.add(l)}
    const pg=new THREE.PMREMGenerator(renderer); this.env?.dispose(); this.env=pg.fromScene(es,.02,.1,500); this.scene.environment=this.env.texture; this.scene.environmentIntensity=m.env; pg.dispose(); if(this.crowd)this.crowdU.uL.value.set(...m.crowd); }
  focus(p,r=22){ // keep the shadow map tight around the action
    this.shadowR+=(r-this.shadowR)*.08; const set=(l,d,R)=>{const c=l.shadow.camera; if(Math.abs(c.right-R)>.3){c.left=c.bottom=-R;c.right=c.top=R;c.near=1;c.far=140;c.updateProjectionMatrix()} const tx=2*R/l.shadow.mapSize.x*2; const x=Math.round(p.x/tx)*tx,z=Math.round(p.z/tx)*tx; l.target.position.set(x,0,z);l.position.set(x+d.x*70,d.y*70,z+d.z*70);l.target.updateMatrixWorld();l.updateMatrixWorld()}; set(this.sun,this.dir,this.shadowR); if(this.dir2)set(this.sun2,this.dir2,this.shadowR); }
  // --- crowd: one billboard per seat, images taken from the real 3D people --------------
  buildCrowd(renderer,home,away){
    const CW=128,CH=256,cols=16,A=document.createElement('canvas'); A.width=cols*CW;A.height=4*CH; const ax=A.getContext('2d',{willReadFrequently:false});
    // supporters in the club shirts are photographed here from the player models
    const rt=new THREE.WebGLRenderTarget(6*CW,4*CH,{samples:4}); rt.texture.colorSpace=THREE.SRGBColorSpace; const sc=new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff,0x777788,2.3)); const dl=new THREE.DirectionalLight(0xffffff,1.6); dl.position.set(1,3,2); sc.add(dl); const cam=new THREE.OrthographicCamera(-.55,.55,1.1,-1.1,.1,20); cam.position.set(0,-.15,6); cam.lookAt(0,1.05,0);
    const P=[['sit',1],['idle2',2],['clap',.55],['armsup',.9]],pose=new Float32Array(POSE); const st=[renderer.toneMapping,renderer.getClearAlpha(),renderer.shadowMap.enabled]; const cc=new THREE.Color(); renderer.getClearColor(cc); renderer.toneMapping=THREE.NoToneMapping; renderer.setClearColor(0,0); renderer.setRenderTarget(rt); renderer.clear(); renderer.autoClear=false; rt.scissorTest=true; const hs=[4,9,12,2,8,11,0,1,3,6,7,10,13,14].filter(headReady).slice(0,6);
    for(let k=0;k<6;k++){const h=new Human({kit:k<4?home:away,head:hs[k],layout:1});h.setLod(1);sc.add(h.root);h.root.rotation.y=(k*29%40-20)/60;P.forEach(([n,t],r)=>{sample(clips[n],t+k*.17,pose);normalize(pose);h.apply(pose);rt.viewport.set(k*CW,(3-r)*CH,CW,CH);rt.scissor.set(k*CW,(3-r)*CH,CW,CH);renderer.setRenderTarget(rt);renderer.render(sc,cam)});sc.remove(h.root);h.dispose()}
    const buf=new Uint8Array(6*CW*4*CH*4); renderer.readRenderTargetPixels(rt,0,0,6*CW,4*CH,buf); renderer.setRenderTarget(null); renderer.autoClear=true; renderer.toneMapping=st[0]; renderer.setClearColor(cc,st[1]); rt.dispose();
    const id=new ImageData(6*CW,4*CH); for(let y=0;y<4*CH;y++)id.data.set(buf.subarray((4*CH-1-y)*6*CW*4,(4*CH-y)*6*CW*4),y*6*CW*4);
    const draw=()=>{ax.clearRect(0,0,A.width,A.height); if(fans.img)ax.drawImage(fans.img,0,0); ax.putImageData(id,10*CW,0)}; draw();
    const t=this.crowdT||new THREE.CanvasTexture(A); if(this.crowdT){t.image=A} t.colorSpace=THREE.SRGBColorSpace; t.generateMipmaps=true; t.anisotropy=2; t.needsUpdate=true; this.crowdT=t;
    if(this.crowd)return this.crowdU.uMap.value=t;
    const seats=[]; TIERS.forEach((tr,k)=>{for(let r=0;r<tr.n;r++){const d=tr.d+r*tr.dep+.30,n=Math.floor((330+d*6.2)/.62);for(let i=0;i<n;i++){const s=i/n; if((s*56)%1<.055)continue; const[x,z,nx,nz]=ringPoint(s,d); seats.push([x,tr.y+r*tr.rise,z,nx,nz,s])}}}); const max=this.q.crowd, keep=Math.min(.93,max/seats.length), a=[],b=[]; let n=0;
    const step=1; for(const s of seats){ if(Math.random()>keep)continue; const awayEnd=s[5]>.155&&s[5]<.27, R=Math.random(); let col=awayEnd?(R<.62?14+Math.floor(Math.random()*2):Math.floor(Math.random()*10)):(R<.40?10+Math.floor(Math.random()*4):Math.floor(Math.random()*10)); if((col===8||col===9)&&Math.random()<.45)col=Math.floor(Math.random()*4); a.push(s[0],s[1],s[2],Math.atan2(-s[3],-s[4])); b.push(col,Math.random(),awayEnd?1:0,.82+Math.random()*.34); n++; }
    const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-.55,0,0,.55,0,0,.55,2.2,0,-.55,2.2,0],3)); g.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,1,0,0,0],2)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('a',new THREE.InstancedBufferAttribute(new Float32Array(a),4)); g.setAttribute('b',new THREE.InstancedBufferAttribute(new Float32Array(b),4)); g.instanceCount=n; t.flipY=false;
    this.crowdU={uMap:{value:t},uT:{value:0},uE:{value:new THREE.Vector2(.12,.12)},uL:{value:new THREE.Vector3(1,1,1)},uSun:{value:new THREE.Vector3(0,1,0)},uSI:{value:1},uFlash:{value:0},uFog:{value:new THREE.Color()},uFD:{value:.002}};
    const m=new THREE.ShaderMaterial({uniforms:this.crowdU,side:THREE.DoubleSide,vertexShader:`attribute vec4 a,b;uniform float uT;uniform vec2 uE;varying vec2 vUv;varying float vS,vF,vD;varying vec2 vR;
      float h(float n){return fract(sin(n*127.1)*43758.5453);}
      void main(){ float e=b.z>.5?uE.y:uE.x; float ph=b.y*31.; float t=uT*(1.1+.5*h(b.y+.3)); float beat=floor(t*1.6+ph); float r=h(beat*.17+b.y*7.); float mood=e*1.25-h(b.y*3.7+.1)*.9+ .10*sin(uT*.31+a.x*.09);
        float row=0.; if(mood>-.52)row=r<.18?1.:0.; if(mood>-.25)row=r<.45?1.:(r<.7?2.:0.); if(mood>.10)row=r<.5?2.:(r<.72?1.:3.); if(mood>.42)row=r<.72?3.:2.;
        float hop=(row>2.5?1.:.25)*step(.5,row)*e*abs(sin(uT*7.+ph*3.))*.16; vec3 p=position; float w=.93+.14*h(b.y*9.); p*=w; if(row<.5)p.y-=.16; float c=cos(a.w),s=sin(a.w); vec3 q=vec3(a.x+p.x*c+p.z*s,a.y+p.y+hop,a.z-p.x*s+p.z*c);
        vUv=vec2((b.x+uv.x)/16.,(row+uv.y)/4.); vS=b.w*mix(.55,1.,smoothstep(.1,1.1,position.y)); vR=b.xy; vec4 mv=viewMatrix*vec4(q,1.); vF=-mv.z; vD=a.y; gl_Position=projectionMatrix*mv; }`,
      fragmentShader:`uniform sampler2D uMap;uniform vec3 uL,uFog;uniform float uFD,uFlash,uT;varying vec2 vUv;varying float vS,vF,vD;varying vec2 vR; float h(float n){return fract(sin(n*127.1)*43758.5453);}
      void main(){ vec4 c=texture2D(uMap,vUv,-.6); if(c.a<.42)discard; float sh=vD>11.?mix(.62,.36,smoothstep(12.,23.,vD)):mix(1.06,.46,smoothstep(1.,9.5,vD)); float g_=dot(c.rgb,vec3(.3,.59,.11)); vec3 tn=mix(vec3(1.),vec3(h(vR.y*5.1),h(vR.y*8.3+.2),h(vR.y*11.7+.4))*1.5+.15,.34); vec3 k=mix(vec3(g_),c.rgb,.80)*tn*uL*vS*sh*1.02; float fl=step(.9994-uFlash*.0012,h(floor(uT*9.)*.013+vR.y*13.7)); k+=fl*vec3(7.)*smoothstep(.10,.0,length(vUv*vec2(16.,4.)-floor(vUv*vec2(16.,4.))-vec2(.5,.45))); float f=1.-exp(-uFD*uFD*vF*vF); k=mix(k,uFog,f); gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
    this.crowd=new THREE.Mesh(g,m); this.crowd.frustumCulled=false; this.group.add(this.crowd); this.crowdN=n; if(this.mood)this.crowdU.uL.value.set(...this.mood.crowd);
  }
  update(t,cam,focus){ this.now=t; for(const u of this.netU)u.uHT.value=u.t0===undefined?-1:t-u.t0; this.skyU.uT.value=t; if(this.crowd){const u=this.crowdU;u.uT.value=t;u.uFog.value.set(this.mood.fog);u.uFD.value=this.mood.fogD} this.skyM.position.copy(cam.position); this.ledT.offset.x=(t*.012)%1; this.q.ledU.uLedX.value=this.ledT.offset.x; if(this.blades){const h=cam.position.y; this.blades.mesh.visible=h<1.15; if(this.blades.mesh.visible){const d=new THREE.Vector3();cam.getWorldDirection(d);const R=Math.min(5.2,1.7+h*1.7);const k=R*.82/Math.max(.2,Math.hypot(d.x,d.z));this.blades.update(new THREE.Vector3(cam.position.x+d.x*k,0,cam.position.z+d.z*k),t,R)}} this.fl.forEach((f,k)=>{const p=f.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,Math.sin(t*6+k-x*9)*.05*x/.45)}p.needsUpdate=true;f.rotation.y=.5+Math.sin(t*.7+k)*.25}); }
  // the ball in either net. p: world position
  nets(dt,p,live){ this.goals[1].update(dt,{p,live}); this.goals[0].update(dt,{p:[-p[0],p[1],-p[2]],live}); }
  excite(h,a){ if(!this.crowdU)return; const e=this.crowdU.uE.value; e.x+=(h-e.x)*.06; e.y+=(a-e.y)*.06; }
  hitNet(side,y,z,pow,t){ const u=this.netU[side>0?1:0]; u.uHit.value.set(1.6,y,side>0?z:-z,pow); u.t0=this.now||0; }
}
