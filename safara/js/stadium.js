// Pitch, goals, stands, crowd, sky and lights. Everything is built in code; textures live in assets/.
import * as THREE from 'three';
import { texture, Human, fans, ANISO } from './people.js?v=d323dc2c';
import { clips } from './moves.js?v=d323dc2c';
import { POSE, sample, normalize } from './rig.js?v=d323dc2c';
import { GU, NOISE, ROOF, hook } from './gfx.js?v=d323dc2c';

export const FIELD={L:52.5,W:34}; const LW=.12;
const G=(c)=>c.replace(/\s+/g,' ');
// Skies are photographed HDRIs (Poly Haven, CC0). L = the lights that match each one: the sun, or the floodlight banks in the four corners. r is how wide the light is, so how soft its shadows get.
const BANKS=[[-.56,.68,.47],[.57,.67,-.47],[.55,.69,.48],[-.58,.66,-.46]], bank=(c,i)=>BANKS.map((d,k)=>({d,c,i:i*[1.75,.70,1.10,.50][k],r:.036}));
export const MOODS={
  day:  {sky:'day',  sunAz:215.9,skyK:.80, L:[{d:[-.495,.616,.613],c:0xfff0d6,i:5.8,r:.021}], roof:.94,cloud:.34, hemi:[0xbcd8ff,0x5b6a3c,.34],env:.62,ground:0x4b6430,bowl:0x7b8492,fog:0xbdd0de,fogD:.0013,amb:[.50,.56,.66],exp:1.36,lamps:0,  wet:.10,rain:0,haze:[.0007,.0,0],shaft:[1,.93,.80,.9],  gr:{s:[.96,.99,1.06],h:[1.03,1.005,.965],k:[1.03,1.03,.0,1.]}},
  dusk: {sky:'gold', sunAz:217.0,skyK:.74, L:[{d:[-.797,.454,.398],c:0xffb974,i:6.4,r:.026},{d:[.55,.70,-.46],c:0xeef2ff,i:.85,r:.05}], roof:.96,cloud:.12, hemi:[0xc4cbe8,0x6c6a44,.36],env:.62,ground:0x55602c,bowl:0x857f80,fog:0xd8bfa4,fogD:.0013,amb:[.56,.53,.56],exp:1.36,lamps:.55,wet:.16,rain:0,haze:[.0006,.0002,.6],shaft:[1,.70,.38,1.5], gr:{s:[.95,.985,1.09],h:[1.05,1.0,.925],k:[.98,1.04,.0,1.]}},
  eve:  {sky:'eve',  sunAz:240.2,skyK:.42, L:bank(0xf6f1ff,1.42), roof:0,cloud:0, hemi:[0xc3b0dc,0x5c5a44,.30],env:.62,ground:0x44572c,bowl:0x57505e,fog:0x9a84a4,fogD:.0013,amb:[.44,.38,.47],exp:1.68,lamps:.9, wet:.18,rain:0,haze:[0,.00085,1],shaft:[0,0,0,0], gr:{s:[.98,.955,1.09],h:[1.05,.99,.965],k:[1.08,1.06,.0,1.]}},
  night:{sky:'night',sunAz:0,    skyK:.034,L:bank(0xf1f5ff,1.72), roof:0,cloud:0, hemi:[0x9db4d8,0x4c6436,.26],env:.50,ground:0x3a5a26,bowl:0x272f3c,fog:0x0d1624,fogD:.0012,amb:[.30,.34,.41],exp:1.62,lamps:1,stars:1,wet:.34,rain:0,haze:[0,.00095,1],shaft:[0,0,0,0], gr:{s:[.92,.985,1.14],h:[1.02,1.005,.985],k:[1.08,1.08,.0,1.]}},
  rain: {sky:'night',sunAz:90,   skyK:.050,L:bank(0xe8f0ff,1.50), roof:0,cloud:0, hemi:[0x93a9c8,0x3c5236,.30],env:.70,ground:0x2c4a24,bowl:0x262e3a,fog:0x1a2532,fogD:.0021,amb:[.27,.31,.37],exp:1.78,lamps:1,stars:0,wet:1,rain:1,haze:[0,.0019,.9],shaft:[0,0,0,0], gr:{s:[.90,1.0,1.13],h:[.985,1.005,1.02],k:[1.0,1.10,.002,1.]}},
  cloud:{sky:'cloud',sunAz:217,  skyK:.80, L:[{d:[-.34,.84,.42],c:0xe6edf6,i:1.7,r:.20}], roof:.55,cloud:0, hemi:[0xc8d2de,0x55603c,.55],env:1.0,ground:0x42562e,bowl:0x6f7680,fog:0xb4bfc8,fogD:.0019,amb:[.50,.53,.57],exp:1.56,lamps:.5,wet:.50,rain:.55,haze:[0,.0003,.5],shaft:[0,0,0,0], gr:{s:[.95,1.0,1.06],h:[.99,1.005,1.01],k:[1.0,1.06,.002,1.]}},
};
export const skyTexture=n=>{const t=texture(`sky_${MOODS[n].sky}.webp`,false);t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t};

// --- pitch ---------------------------------------------------------------
const LINES=`
      float ln(float d,float w){float a=fwidth(d)*.9+.004;return 1.-smoothstep(w-a*.5,w+a*.5,abs(d));}
      float seg(vec2 p,vec2 a,vec2 b){vec2 d=abs(p-(a+b)*.5)-abs(b-a)*.5;return max(d.x,d.y);}
      float box(float d){float a=max(fwidth(d),.006);return 1.-smoothstep(-a*.5,a*.5,d);}
      float lines(vec2 p){ float w=${LW/2}; vec2 q=abs(p); float r=0.; float L=52.5,W=34.;
        r=max(r,box(max(seg(q,vec2(0.,W-w*2.),vec2(L,W)),-1.)));                 // touchlines
        r=max(r,box(seg(q,vec2(L-w*2.,0.),vec2(L,W))));                           // goal lines
        r=max(r,box(seg(q,vec2(-1.,0.),vec2(w,W))));                               // halfway
        float dc=length(p); r=max(r,ln(dc-9.15+w,w)); r=max(r,1.-smoothstep(.10,.13,dc));
        r=max(r,box(seg(q,vec2(L-16.5,20.16-w*2.),vec2(L,20.16)))); r=max(r,box(seg(q,vec2(L-16.5,0.),vec2(L-16.5+w*2.,20.16))));
        r=max(r,box(seg(q,vec2(L-5.5,9.16-w*2.),vec2(L,9.16)))); r=max(r,box(seg(q,vec2(L-5.5,0.),vec2(L-5.5+w*2.,9.16))));
        float ds=length(q-vec2(L-11.,0.)); r=max(r,1.-smoothstep(.10,.13,ds)); if(q.x<L-16.5)r=max(r,ln(ds-9.15+w,w));
        float k=length(q-vec2(L,W)); if(q.x<L&&q.y<W)r=max(r,ln(k-1.+w,w));
        return r; }`;
function pitchMaterial(q){
  const g=texture('grass.webp'), n=texture('grass_n.webp',false); for(const t of[g,n]){t.wrapS=t.wrapT=THREE.RepeatWrapping}
  const m=new THREE.MeshStandardMaterial({map:g,normalMap:n,roughness:.93,metalness:0}); m.normalScale.set(.85,.85); m.defines.SKINL=''; m.defines.GAO=''; if(q.planar)m.defines.MIRROR='';
  return hook(m,'pitch'+(q.planar?1:0),s=>{ s.uniforms.uRainK=GU.uRain;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vWP;uniform float uRainK,uMirK;uniform sampler2D uMir;uniform mat4 uMirVP;float hgt=1.,pud=0.,cov=0.,far=0.,soil=0.;${LINES}`)
     .replace('void main() {',`
      // rings that raindrops leave on standing water
      vec2 ripples(vec2 p){vec2 r=vec2(0.);for(int k=0;k<2;k++){float fk=float(k);vec2 q=p*(2.3+fk*1.1)+fk*7.31,id=floor(q),f=fract(q)-.5;float h=h21(id+fk*31.),t=fract(uT*(1.1+.5*h)+h*7.);vec2 d=f-(vec2(h21(id+3.3),h21(id+9.1))-.5)*.5;float l=length(d);r+=d/max(l,.01)*sin((l-t*.46)*30.)*smoothstep(.12,.0,abs(l-t*.46))*(1.-t);}return r;}
      void main() {`)
     .replace('#include <map_fragment>',`
      vec2 wp=vWP.xz; vec3 Vv=cameraPosition-vWP; float dist=length(Vv); Vv/=dist; vec2 u1=wp/1.7, u2=vec2(wp.x*.83+wp.y*.55,-wp.x*.55+wp.y*.83)/3.9;
      vec3 ga=texture2D(map,u1).rgb, gb=texture2D(map,u2).rgb; far=smoothstep(7.,40.,dist); hgt=dot(mix(ga,gb,.4),vec3(3.85,7.7,1.28)); // a bright blade is a tall one
      // colour from noise at three sizes: the ground beneath, patches, tufts
      float mac=texture2D(uDet,wp*.0371).b*.6+texture2D(uDet,vec2(wp.y,-wp.x)*.0217+.31).b*.4, mes=texture2D(uDet,wp*.105).b, mic=texture2D(uDet,wp*.41+.17).b;
      vec3 gc=mix(vec3(.050,.101,.0165),vec3(.092,.130,.029),smoothstep(.44,.74,mac*.62+mes*.38)*.62); gc=mix(gc,vec3(.031,.076,.0145),smoothstep(.54,.33,mes)*.55);
      vec3 bl=mix(ga,gb,.4)/vec3(.0359,.0990,.0112); gc*=mix(mix(vec3(1.),bl,.82),vec3(1.),far*.82); gc*=.84+.32*mic; gc*=.80+.40*mac;
      // mowing: every other strip leans away from the camera and catches more light
      float bb=smoothstep(.0,.012,fract(wp.x/10.5))*(1.-smoothstep(.5,.512,fract(wp.x/10.5))), s2=bb*2.-1.; float lean=s2*clamp(Vv.z*1.05+Vv.x*.45+.16*sign(Vv.z),-1.,1.);
      float cr=smoothstep(.0,.02,fract(wp.y/11.334))*(1.-smoothstep(.5,.52,fract(wp.y/11.334)));
      gc*=1.+.20*lean+.05*s2+(cr-.5)*.05; gc.r*=1.+.05*lean;
      // wear in the goalmouths, on the spots and along the assistants' line
      vec2 aq=abs(wp); float wear=exp(-pow(length((aq-vec2(50.8,0.))*vec2(.55,.26)),2.)*1.6)*.62+exp(-pow(length(wp)*.30,2.))*.18+exp(-pow(length(aq-vec2(41.5,0.))*.9,2.))*.34+exp(-pow((aq.y-35.3)*1.6,2.))*.22*step(aq.x,52.);
      float wn=texture2D(uDet,wp*.61+.4).b; soil=clamp(wear*smoothstep(.36,.68,wn),0.,.66); gc=mix(gc,vec3(.108,.082,.044)*(.55+.9*wn)*(.7+.5*hgt*.6),soil);
      if(uWet>.02){ float low=mes*.55+mac*.30+wear*.42; pud=smoothstep(.485,.565,low)*smoothstep(.55,1.,uWet)*smoothstep(1.9,.5,hgt*(1.-far)+far*.7); gc*=mix(1.,.70,uWet); gc=mix(gc,gc*.5+vec3(.006,.0055,.004),pud); }
      float ll=lines(wp); cov=ll*clamp(mix(.50+.52*hgt,1.04,smoothstep(3.,20.,dist)),0.,1.)*(1.-.35*soil)*(.93+.14*mic);
      gc=mix(gc,vec3(.74,.77,.74)*(.80+.24*mac)*mix(1.,.86,uWet),clamp(cov,0.,.97)*.95);
      gAO=mix(mix(.36,1.,smoothstep(.10,1.25,hgt)),.86,far); gAO=mix(gAO,1.,max(cov*.6,pud)); gThin=(1.-cov)*(1.-soil)*(1.-pud)*.62*mix(smoothstep(.4,1.5,hgt)*1.2,.8,far); gTr=vec3(1.05,1.18,.42);
      diffuseColor.rgb*=gc;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.96,.66,smoothstep(.35,1.7,hgt)*(1.-far)+far*.35); roughnessFactor=mix(roughnessFactor,.80,cov); roughnessFactor=mix(roughnessFactor,roughnessFactor*.80,uWet); roughnessFactor=mix(roughnessFactor,.06,pud);')
     .replace('#include <normal_fragment_maps>',`vec3 mapN=texture2D(normalMap,vWP.xz/1.7).xyz*2.-1.; mapN.xy*=normalScale*(1.-smoothstep(5.,30.,length(cameraPosition-vWP)));
      vec2 un=(texture2D(uDet,vWP.xz*.19).rg-.5)*.10+(vec2(texture2D(uDet,vWP.xz*.037+.004).b,texture2D(uDet,vWP.xz*.037+vec2(0.,.004)).b)-texture2D(uDet,vWP.xz*.037).b)*1.1; mapN.xy+=un; mapN.y+=(smoothstep(.0,.012,fract(vWP.x/10.5))*(1.-smoothstep(.5,.512,fract(vWP.x/10.5)))-.5)*.14;
      if(pud>0.){ vec2 rp=uRainK>.01?ripples(vWP.xz)*uRainK*.16*(1.-smoothstep(5.,17.,length(cameraPosition-vWP))):vec2(0.); mapN.xy=mix(mapN.xy,rp,pud); }
      normal=normalize((viewMatrix*vec4(normalize(vec3(mapN.x,mapN.z,-mapN.y)),0.)).xyz);`)
     .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.directSpecular*=(.42+.30*uWet)*(1.-.88*smoothstep(0.,.25,pud));')
     .replace('#include <opaque_fragment>',`
      #ifdef MIRROR
      if(uMirK>0.){ // the stadium seen from below the grass, smeared by the blades and clear in the puddles
        vec4 cp=uMirVP*vec4(vWP,1.); vec2 mu=cp.xy/cp.w*.5+.5; vec3 nw=(vec4(normal,0.)*viewMatrix).xyz; float nv=max(Vv.y,0.),F=.02+.98*pow(1.-nv,5.);
        float st=mix(.050+.040*(1.-far),.0035,pud),ja=ign(gl_FragCoord.xy); mu+=nw.xz*mix(.020,.055,pud); vec3 rc=vec3(0.); float lod=mix(3.2,.4,pud);
        for(int i=0;i<6;i++){ float t=(float(i)+ja)/6.-.5; rc+=min(textureLod(uMir,mu+vec2(t*st*.18*(mod(float(i),2.)*2.-1.),t*st*2.),lod).rgb,vec3(1.8)); }
        float k=F*mix(uWet*.62*(1.-.5*cov)*(.6+.4*smoothstep(.3,1.4,hgt)),1.,pud)*uMirK; outgoingLight=outgoingLight*(1.-k)+rc/6.*k; }
      #endif
      #include <opaque_fragment>`); });
}
// ring of real 3D blades around the point of interest; positions wrap so they never swim
export class Blades{
  constructor(n,R=3.2){ this.R=R; const b=new THREE.BufferGeometry(); const w=.0045,h=1; const P=[],I=[]; for(let k=0;k<4;k++){const a=k*1.7+.4,c=Math.cos(a),s=Math.sin(a),ox=k?Math.cos(k*2.1)*.011:0,oz=k?Math.sin(k*2.1)*.011:0,hh=h*(1-.13*k),o=k*5; for(const[x,y]of[[-w,0],[w,0],[-w*.8,.5],[w*.8,.5],[0,1]])P.push(ox+x*c+y*y*.006*s,y*hh,oz+x*s-y*y*.006*c); I.push(o,o+1,o+2,o+2,o+1,o+3,o+2,o+3,o+4)} b.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); b.setIndex(I);
    const g=new THREE.InstancedBufferGeometry(); g.index=b.index; g.setAttribute('position',b.attributes.position); const a=new Float32Array(n*4); for(let i=0;i<n;i++){a[i*4]=Math.random();a[i*4+1]=Math.random();a[i*4+2]=Math.random();a[i*4+3]=Math.random()} g.setAttribute('aR',new THREE.InstancedBufferAttribute(a,4)); g.instanceCount=n;
    this.u={uC:{value:new THREE.Vector3()},uR:{value:R},uBT:{value:0}};
    const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,side:THREE.DoubleSide}); m.defines.SKINL=''; m.defines.GAO=''; hook(m,'blades',s=>{Object.assign(s.uniforms,this.u);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aR;uniform vec3 uC;uniform float uR,uBT;varying float vH;varying vec4 vR;varying vec2 vW;')
       .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(vec3(0.,1.,0.));')
       .replace('#include <begin_vertex>',`vec2 o=(aR.xy-.5)*2.*uR; vec2 w=o+floor((uC.xz-o)/(2.*uR)+.5)*2.*uR; float d=length(w-uC.xz)/uR; float s=1.-smoothstep(.62,1.,d);
         float an=aR.z*6.283, hh=(.020+.017*aR.w)*s; float hy=position.y; vec2 dir=vec2(cos(an),sin(an)); float bend=(.35+.5*fract(aR.z*7.7))*hh*hy*hy; bend+=sin(uBT*1.7+w.x*1.3+w.y)*.0016*hy;
         float wd=1.+smoothstep(2.,9.,length(cameraPosition-vec3(w.x,0.,w.y)))*1.6; vec2 lp=vec2(dir.x*position.x-dir.y*position.z,dir.y*position.x+dir.x*position.z)*wd; vec3 transformed=vec3(w.x+lp.x+dir.x*bend,hy*hh,w.y+lp.y+dir.y*bend); vH=hy; vR=aR; vW=w;`)
       .replace('#include <project_vertex>','vec4 mvPosition=viewMatrix*vec4(transformed,1.); gl_Position=projectionMatrix*mvPosition;').replace('#include <worldpos_vertex>','vec4 worldPosition=vec4(transformed,1.);');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vH;varying vec4 vR;varying vec2 vW;').replace('#include <color_fragment>',`vec3 gcol=mix(vec3(.036,.082,.0135),vec3(.098,.158,.036),vR.w)*mix(.62,1.30,vH); if(vR.z>.975)gcol=mix(gcol,vec3(.21,.19,.085),.7); gcol*=mix(1.,.74,uWet); gAO=mix(.25,1.,smoothstep(0.,.75,vH)); gThin=1.05*vH; gTr=vec3(1.05,1.18,.42);
         vec2 q=abs(vW); float bb=smoothstep(.0,.012,fract(vW.x/10.5))*(1.-smoothstep(.5,.512,fract(vW.x/10.5))); gcol*=1.+(bb-.5)*.24;
         float L=52.5,W=34.; float dl=min(min(abs(q.y-W+.06),abs(q.x-L+.06)),abs(vW.x)); if(q.y<20.16&&q.x>L-16.6)dl=min(dl,abs(q.x-L+16.44)); if(q.x>L-16.5)dl=min(dl,abs(q.y-20.1)); if(q.y<9.16&&q.x>L-5.6)dl=min(dl,abs(q.x-L+5.44)); if(q.x>L-5.5)dl=min(dl,abs(q.y-9.1)); dl=min(dl,abs(length(vW)-9.09)); if(q.x>L+.02||q.y>W+.02)dl=9.;
         if(dl<.06){gcol=mix(gcol,vec3(.74),.86);gThin*=.3;} diffuseColor.rgb=gcol;`).replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); vec3 nonPerturbedNormal=normal;').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.72,.34,uWet);'); });
    this.mesh=new THREE.Mesh(g,m); this.mesh.frustumCulled=false; this.mesh.receiveShadow=true; }
  update(c,t,R){ this.u.uC.value.copy(c); this.u.uBT.value=t; if(R)this.u.uR.value=R; }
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
  const nm=new THREE.MeshStandardMaterial({map:netTexture(),transparent:true,side:THREE.DoubleSide,roughness:.9,depthWrite:false,opacity:.92}); nm.defines.SKINL=''; hook(nm,'net',s=>{Object.assign(s.uniforms,netU); s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ngThin=.5;gTr=vec3(1.);');s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec4 uHit;uniform float uHT;').replace('#include <begin_vertex>',`vec3 transformed=position; float hd=distance(position.yz,uHit.yz); float am=uHit.w*exp(-hd*hd*1.1)*exp(-uHT*1.7); float wv=cos(uHT*13.-hd*3.2)*.45+.55; transformed.x+=am*wv*step(0.,uHT)*smoothstep(0.,.9,position.x); transformed.y+=am*.25*sin(uHT*11.-hd*2.)*step(0.,uHT)*smoothstep(0.,.5,position.x);`)});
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
    const pm=pitchMaterial(q); const p=new THREE.Mesh(new THREE.PlaneGeometry(130,98,1,1),pm); p.rotation.x=-Math.PI/2; p.receiveShadow=true; this.group.add(p); this.pitch=p;
    this.group.add(goal(1,this.netU[1]),goal(-1,this.netU[0])); this.flags(); this.stands(); this.boards(); this.sky(); this.lights(); if(q.blades){this.blades=new Blades(q.blades);this.group.add(this.blades.mesh)} }
  flags(){ const pole=new THREE.CylinderGeometry(.016,.016,1.5,8),pm=new THREE.MeshStandardMaterial({color:0xf2d23a,roughness:.5}),fm=new THREE.MeshStandardMaterial({color:0xe33b1c,side:THREE.DoubleSide,roughness:.8}); this.fl=[]; for(const x of[-1,1])for(const z of[-1,1]){const a=new THREE.Mesh(pole,pm);a.position.set(x*52.5,.75,z*34);a.castShadow=true;const g=new THREE.PlaneGeometry(.45,.32,8,1);g.translate(.225,0,0);const f=new THREE.Mesh(g,fm);f.position.set(x*52.5,1.33,z*34);f.castShadow=true;this.fl.push(f);this.group.add(a,f)} }
  stands(){
    const S=this.q.low?132:200, con=new THREE.MeshStandardMaterial({color:0x8f949b,roughness:.95}), seat=this.standMat(); const pos=[],col=[],idx=[]; const push=(s,d,y,c)=>{const[x,z]=ringPoint(s,d);pos.push(x,y,z);col.push(...c)};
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
  // concrete and seats: stains and streaks from noise, darkness under the overhang
  standMat(){ const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}); m.defines.GAO=''; return hook(m,'stand',s=>{ s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 wp=worldOf(); float dO=openAt(wp.xz)+8.1, al=wp.x*.7+wp.z*.9, n1=texture2D(uDet,vec2(al*.021,wp.y*.05)).b, n2=texture2D(uDet,vec2(al*.23,wp.y*.013)).b, n3=texture2D(uDet,vec2(al*.31,wp.y*.33+dO*.21)).b;
      float grey=1.-smoothstep(.02,.09,max(diffuseColor.b-diffuseColor.r,0.)); float dirt=.62+.52*n1; dirt*=mix(1.,.55+.75*n2,smoothstep(.25,.75,grey)); diffuseColor.rgb*=mix(1.,dirt,.35+.55*grey)*(.86+.28*n3);
      gAO=wp.y<10.3?mix(1.,.20,smoothstep(6.5,17.5,dO)):mix(1.,.42,smoothstep(19.,34.,dO)); if(wp.y>10.3&&wp.y<12.4)gAO=.8;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.42,.93,grey)*(.85+.3*n3);')
     .replace('#include <normal_fragment_maps>','vec3 wb=vec3(texture2D(uDet,vec2(al*.23,wp.y*.21)).rg-.5,0.)*.22*grey; normal=normalize(normal+(viewMatrix*vec4(wb.x,wb.y,wb.x,0.)).xyz);'); }); }
  screens(){ const c=this.scr=document.createElement('canvas'); c.width=1024; c.height=512; this.scrT=new THREE.CanvasTexture(c); this.scrT.colorSpace=THREE.SRGBColorSpace; const m=new THREE.MeshBasicMaterial({map:this.scrT,toneMapped:false,color:0xbfbfbf}); const fr=new THREE.MeshStandardMaterial({color:0x14171c,roughness:.6}); for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(16,8),m);p.position.set(s*76.2,24.4,0);p.lookAt(0,10,0);const b=new THREE.Mesh(new THREE.BoxGeometry(17,9,.5),fr);b.position.copy(p.position);b.quaternion.copy(p.quaternion);b.translateZ(-.3);this.group.add(b,p)} }
  boards(){ const W=4096,H=64,c=document.createElement('canvas'); c.width=W; c.height=H; this.led=c; const t=this.ledT=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=THREE.RepeatWrapping; t.anisotropy=ANISO; const m=this.ledM=new THREE.MeshBasicMaterial({map:t,toneMapped:false,color:0xd8d8d8}); const back=new THREE.MeshStandardMaterial({color:0x15181d,roughness:.7});
    const mk=(len,x,z,ry,rep,off)=>{const g=new THREE.PlaneGeometry(len,.95);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*rep+off);const p=new THREE.Mesh(g,m);p.position.set(x,.50,z);p.rotation.y=ry;const b=new THREE.Mesh(new THREE.BoxGeometry(len,.98,.16),back);b.position.copy(p.position);b.quaternion.copy(p.quaternion);b.translateZ(-.09);b.receiveShadow=true;this.group.add(p,b)}; mk(104,0,-38.6,0,1.7,0);mk(104,0,38.6,Math.PI,1.7,.3);mk(27,56.2,-21.6,-Math.PI/2,.44,.1);mk(27,56.2,21.6,-Math.PI/2,.44,.5);mk(27,-56.2,-21.6,Math.PI/2,.44,.2);mk(27,-56.2,21.6,Math.PI/2,.44,.7);
    { const S=this.q.low?132:200,P=[],U=[],I=[]; for(let i=0;i<=S;i++){const[x,z]=ringPoint(i/S,16.22);P.push(x,10.72,z,x,11.72,z);U.push(i/S*10,0,i/S*10,1)} for(let i=0;i<S;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)} const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); const rb=this.ribM=new THREE.MeshBasicMaterial({map:t,toneMapped:false,color:0x8a8a8a,side:THREE.DoubleSide}); this.group.add(new THREE.Mesh(g,rb)); }
    // dugouts and VAR monitor
    const gl=new THREE.MeshStandardMaterial({color:0x9fc3d8,transparent:true,opacity:.28,roughness:.1,metalness:.1,side:THREE.DoubleSide}); for(const s of[-1,1]){const g=new THREE.CylinderGeometry(1.7,1.7,11,20,1,true,Math.PI*.98,Math.PI*.62);g.rotateZ(Math.PI/2);const d=new THREE.Mesh(g,gl);d.position.set(s*14,.55,-41.2);d.rotation.x=.2;this.group.add(d);const b=new THREE.Mesh(new THREE.BoxGeometry(10.6,.45,.6),new THREE.MeshStandardMaterial({color:0x1b2b47,roughness:.7}));b.position.set(s*14,.35,-41.4);b.castShadow=true;this.group.add(b)}
    const st=new THREE.Mesh(new THREE.BoxGeometry(.5,1.1,.4),back);st.position.set(0,.55,-36.6);st.castShadow=true;const mo=new THREE.Mesh(new THREE.BoxGeometry(.78,.5,.07),back);mo.position.set(0,1.34,-36.6);mo.castShadow=true;const sc=new THREE.Mesh(new THREE.PlaneGeometry(.70,.40),new THREE.MeshBasicMaterial({map:this.scrT,toneMapped:false}));sc.position.set(0,1.34,-36.56);this.group.add(st,mo,sc);
  }
  ledDraw(items,cols){ const x=this.led.getContext('2d'),W=this.led.width,H=this.led.height; const n=items.length; for(let i=0;i<n;i++){const c=cols[i%cols.length],a=i*W/n; x.fillStyle=c[0]; x.fillRect(a,0,W/n+1,H); x.fillStyle=c[1]; x.font='800 42px Alexandria, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.direction='rtl'; x.fillText(items[i],a+W/n/2,H/2+3);} this.ledT.needsUpdate=true; }
  screenDraw(f){ const x=this.scr.getContext('2d'); f(x,1024,512); this.scrT.needsUpdate=true; }
  sky(){ this.skyU={uMap:{value:null},uOff:{value:0},uK:{value:1},uS:{value:new THREE.Vector3(0,1,0)},uSC:{value:new THREE.Color()},uN:{value:0},uFogC:{value:new THREE.Color()}};
    const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:this.skyU,vertexShader:'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
      fragmentShader:`varying vec3 vD;uniform sampler2D uMap;uniform float uOff,uK,uN;uniform vec3 uS,uSC,uFogC;${NOISE}
       void main(){vec3 d=normalize(vD);float el=asin(clamp(d.y,-1.,1.)),u=fract((atan(d.z,d.x)-uOff)/6.2831853);vec3 e=texture2D(uMap,vec2(u,clamp(1.-el/1.5707963,.001,.997))).rgb;vec3 c=(exp2(e*log2(1.+8.*24.))-1.)/8.*uK; // stored as a logarithm, so the bright parts survive
        float n=fbm3(d.xz/(abs(d.y)+.22)*9.);c*=.965+.07*n;float sd=max(dot(d,uS),0.);c+=uSC*(pow(sd,2600.)*60.+pow(sd,260.)*.9+pow(sd,22.)*.05);
        if(uN>.5){vec2 p=d.xz/(max(d.y,0.)+.2)*46.,i=floor(p),f=fract(p)-.5;float s=h21(i);c+=vec3(.75,.83,1.)*smoothstep(.13,.0,length(f-(vec2(h21(i+7.),h21(i+13.))-.5)*.6))*step(.962,s)*smoothstep(.15,.6,d.y)*(.10+.75*pow(fract(s*317.),4.));}
        gl_FragColor=vec4(mix(c,uFogC,smoothstep(.10,-.02,d.y)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}); this.skyM=new THREE.Mesh(new THREE.SphereGeometry(400,32,20),m); this.skyM.frustumCulled=false; this.skyM.renderOrder=-10; this.group.add(this.skyM); }
  lights(){ const z=this.q.shadow; this.suns=[0,1,2,3].slice(0,Math.max(2,this.q.sh)).map(i=>{const l=new THREE.DirectionalLight(0xffffff,1); if(i<this.q.sh){l.castShadow=true;const k=i?.67:1;l.shadow.mapSize.set(z*k,z*k);l.shadow.bias=-.00018;l.shadow.normalBias=.018} l.dir=new THREE.Vector3(0,1,0); this.group.add(l,l.target); return l}); this.sun=this.suns[0]; this.hemi=new THREE.HemisphereLight(0xffffff,0x445533,1); this.group.add(this.hemi); this.shadowR=22; }
  setMood(name,renderer){ const m=this.mood=MOODS[name],u=this.skyU,s0=m.L[0]; this.moodName=name; u.uMap.value=skyTexture(name); u.uOff.value=Math.atan2(s0.d[2],s0.d[0])-m.sunAz*Math.PI/180; u.uK.value=m.skyK; u.uS.value.set(...s0.d).normalize(); u.uSC.value.set(s0.c).multiplyScalar(m.roof>.6?1:0); u.uN.value=m.stars||0; u.uFogC.value.set(m.fog);
    // the same light for every device: fewer lamps are simply stronger
    const n=Math.min(m.L.length,this.suns.length),tot=m.L.reduce((a,l)=>a+l.i,0),part=m.L.slice(0,n).reduce((a,l)=>a+l.i,0); this.suns.forEach((l,i)=>{const d=m.L[i];l.visible=i<n;if(!d||i>=n)return;l.color.set(d.c);l.intensity=d.i*(m.L.length>2?tot/part:1);l.dir.set(...d.d).normalize();l.shadow.radius=d.r;});
    GU.uRoof.value.set(this.sun.dir.x,this.sun.dir.y,this.sun.dir.z,m.roof); GU.uCloud.value.x=m.cloud; GU.uWet.value=m.wet; GU.uRain.value=m.rain; GU.uGrS.value.set(...m.gr.s); GU.uGrH.value.set(...m.gr.h); GU.uGrK.value.set(...m.gr.k);
    this.hemi.color.set(m.hemi[0]);this.hemi.groundColor.set(m.hemi[1]);this.hemi.intensity=m.hemi[2]; this.scene.fog=new THREE.FogExp2(m.fog,m.fogD); renderer.toneMappingExposure=m.exp; this.roofM.color.set({day:0xb4bcc6,dusk:0xb79a7e,eve:0x6f6478,night:0x343c48,rain:0x323a44,cloud:0x9aa2aa}[name]); this.lampM.color.setScalar(m.lamps?.15+m.lamps*7.5:.35); this.ledM.color.setScalar({day:.85,dusk:.95,eve:1.0,night:1.05,rain:1.05,cloud:.9}[name]); this.ribM.color.setScalar({day:.42,dusk:.55,eve:.62,night:.60,rain:.60,cloud:.5}[name]);
    // image based light: the photographed sky, the grass, the dark bowl and the lamps around the roof
    const es=new THREE.Scene(); const sk=this.skyM.clone(); es.add(sk); const gr=new THREE.Mesh(new THREE.CircleGeometry(90,32),new THREE.MeshBasicMaterial({color:m.ground})); gr.rotation.x=-Math.PI/2; gr.position.y=-1.6; es.add(gr); const bw=new THREE.Mesh(new THREE.CylinderGeometry(80,60,26,32,1,true),new THREE.MeshBasicMaterial({color:m.bowl,side:THREE.BackSide})); bw.position.y=11; es.add(bw); if(m.lamps>.5)for(let i=0;i<4;i++){const l=new THREE.Mesh(new THREE.PlaneGeometry(34,5),new THREE.MeshBasicMaterial({color:new THREE.Color(9,9.4,10).multiplyScalar(m.lamps),side:2}));const a=i*Math.PI/2+.78;l.position.set(Math.cos(a)*60,30,Math.sin(a)*60);l.lookAt(0,0,0);es.add(l)}
    const pg=new THREE.PMREMGenerator(renderer); this.env?.dispose(); this.env=pg.fromScene(es,.02,.1,500); this.scene.environment=this.env.texture; this.scene.environmentIntensity=m.env; pg.dispose(); if(this.crowd)this.crowdLight(); this.onMood?.(m,name); }
  crowdLight(){ const m=this.mood,u=this.crowdU,s=m.L[0]; u.uL.value.set(...m.amb); u.uSun.value.copy(this.sun.dir); u.uSunC.value.set(s.c).multiplyScalar(m.roof>.6?s.i*.40:m.roof?.35:0); u.uBank.value=m.L.length>2?1:m.L.length>1?.35:0; }
  focus(p,r=22){ // keep the shadow maps tight around the action
    this.shadowR+=(r-this.shadowR)*.08; const R=this.shadowR; GU.uShW.value.set(139/(2*R),2*R); for(const l of this.suns){ if(!l.visible)continue; const d=l.dir; if(!l.castShadow){l.position.set(p.x+d.x*70,d.y*70,p.z+d.z*70);l.target.position.set(p.x,0,p.z);l.target.updateMatrixWorld();l.updateMatrixWorld();continue} const c=l.shadow.camera; if(Math.abs(c.right-R)>.001){c.left=c.bottom=-R;c.right=c.top=R;c.near=1;c.far=140;c.updateProjectionMatrix()} const tx=2*R/l.shadow.mapSize.x*2; const x=Math.round(p.x/tx)*tx,z=Math.round(p.z/tx)*tx; l.target.position.set(x,0,z);l.position.set(x+d.x*70,d.y*70,z+d.z*70);l.target.updateMatrixWorld();l.updateMatrixWorld(); } }
  // --- crowd: one billboard per seat, images taken from the real 3D people --------------
  buildCrowd(renderer,home,away){
    const CW=128,CH=256,cols=16,A=document.createElement('canvas'); A.width=cols*CW;A.height=4*CH; const ax=A.getContext('2d',{willReadFrequently:false});
    // supporters in the club shirts are photographed here from the player models
    const rt=new THREE.WebGLRenderTarget(6*CW,4*CH,{samples:4}); rt.texture.colorSpace=THREE.SRGBColorSpace; const sc=new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff,0x777788,2.3)); const dl=new THREE.DirectionalLight(0xffffff,1.6); dl.position.set(1,3,2); sc.add(dl); const cam=new THREE.OrthographicCamera(-.55,.55,1.1,-1.1,.1,20); cam.position.set(0,-.15,6); cam.lookAt(0,1.05,0);
    const P=[['sit',1],['idle2',2],['clap',.55],['armsup',.9]],pose=new Float32Array(POSE); const st=[renderer.toneMapping,renderer.getClearAlpha(),renderer.shadowMap.enabled]; const cc=new THREE.Color(),kp=[GU.uRoof.value.w,GU.uWet.value,GU.uCloud.value.x]; GU.uRoof.value.w=GU.uWet.value=GU.uCloud.value.x=0; renderer.getClearColor(cc); renderer.toneMapping=THREE.NoToneMapping; renderer.setClearColor(0,0); renderer.setRenderTarget(rt); renderer.clear(); renderer.autoClear=false; rt.scissorTest=true; const hs=[4,9,12,2,8,11];
    for(let k=0;k<6;k++){const h=new Human({kit:k<4?home:away,head:hs[k],layout:1});h.setLod(1);sc.add(h.root);h.root.rotation.y=(k*29%40-20)/60;P.forEach(([n,t],r)=>{sample(clips[n],t+k*.17,pose);normalize(pose);h.apply(pose);rt.viewport.set(k*CW,(3-r)*CH,CW,CH);rt.scissor.set(k*CW,(3-r)*CH,CW,CH);renderer.setRenderTarget(rt);renderer.render(sc,cam)});sc.remove(h.root);h.dispose()}
    const buf=new Uint8Array(6*CW*4*CH*4); renderer.readRenderTargetPixels(rt,0,0,6*CW,4*CH,buf); renderer.setRenderTarget(null); renderer.autoClear=true; renderer.toneMapping=st[0]; renderer.setClearColor(cc,st[1]); [GU.uRoof.value.w,GU.uWet.value,GU.uCloud.value.x]=kp; rt.dispose();
    const id=new ImageData(6*CW,4*CH); for(let y=0;y<4*CH;y++)id.data.set(buf.subarray((4*CH-1-y)*6*CW*4,(4*CH-y)*6*CW*4),y*6*CW*4);
    const draw=()=>{ax.clearRect(0,0,A.width,A.height); if(fans.img)ax.drawImage(fans.img,0,0); ax.putImageData(id,10*CW,0)}; draw();
    const t=this.crowdT||new THREE.CanvasTexture(A); if(this.crowdT){t.image=A} t.colorSpace=THREE.SRGBColorSpace; t.generateMipmaps=true; t.anisotropy=2; t.needsUpdate=true; this.crowdT=t;
    if(this.crowd)return this.crowdU.uMap.value=t;
    const seats=[]; TIERS.forEach((tr,k)=>{for(let r=0;r<tr.n;r++){const d=tr.d+r*tr.dep+.30,n=Math.floor((330+d*6.2)/.62);for(let i=0;i<n;i++){const s=i/n; if((s*56)%1<.055)continue; const[x,z,nx,nz]=ringPoint(s,d); seats.push([x,tr.y+r*tr.rise,z,nx,nz,s])}}}); const max=this.q.crowd, keep=Math.min(.93,max/seats.length), a=[],b=[]; let n=0;
    const step=1; for(const s of seats){ if(Math.random()>keep)continue; const awayEnd=s[5]>.155&&s[5]<.27, R=Math.random(); let col=awayEnd?(R<.62?14+Math.floor(Math.random()*2):Math.floor(Math.random()*10)):(R<.40?10+Math.floor(Math.random()*4):Math.floor(Math.random()*10)); if((col===8||col===9)&&Math.random()<.45)col=Math.floor(Math.random()*4); a.push(s[0],s[1],s[2],Math.atan2(-s[3],-s[4])); b.push(col,Math.random(),awayEnd?1:0,.82+Math.random()*.34); n++; }
    const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-.55,0,0,.55,0,0,.55,2.2,0,-.55,2.2,0],3)); g.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,1,0,0,0],2)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('a',new THREE.InstancedBufferAttribute(new Float32Array(a),4)); g.setAttribute('b',new THREE.InstancedBufferAttribute(new Float32Array(b),4)); g.instanceCount=n; t.flipY=false;
    this.crowdU={uMap:{value:t},uT:{value:0},uE:{value:new THREE.Vector2(.12,.12)},uL:{value:new THREE.Vector3(1,1,1)},uSun:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color()},uBank:{value:0},uRoof:GU.uRoof,uCloud:GU.uCloud,uFT:GU.uT,uFlash:{value:0},uFog:{value:new THREE.Color()},uFD:{value:.002}};
    const m=new THREE.ShaderMaterial({uniforms:this.crowdU,side:THREE.DoubleSide,vertexShader:`attribute vec4 a,b;${ROOF}
 uniform vec2 uE;varying vec2 vUv;varying float vS,vF,vD,vRv,vAo;varying vec2 vR;varying vec3 vN,vTg;
      float h(float n){return fract(sin(n*127.1)*43758.5453);}
      void main(){ float e=b.z>.5?uE.y:uE.x; float ph=b.y*31.; float t=uT*(1.1+.5*h(b.y+.3)); float beat=floor(t*1.6+ph); float r=h(beat*.17+b.y*7.); float mood=e*1.25-h(b.y*3.7+.1)*.9+ .10*sin(uT*.31+a.x*.09);
        float row=0.; if(mood>-.52)row=r<.18?1.:0.; if(mood>-.25)row=r<.45?1.:(r<.7?2.:0.); if(mood>.10)row=r<.5?2.:(r<.72?1.:3.); if(mood>.42)row=r<.72?3.:2.;
        float hop=(row>2.5?1.:.25)*step(.5,row)*e*abs(sin(uT*7.+ph*3.))*.16; vec3 p=position; float w=.93+.14*h(b.y*9.); p*=w; if(row<.5)p.y-=.16; float c=cos(a.w),s=sin(a.w); vec3 q=vec3(a.x+p.x*c+p.z*s,a.y+p.y+hop,a.z-p.x*s+p.z*c);
        vUv=vec2((b.x+uv.x)/16.,(row+uv.y)/4.); vS=b.w*mix(.34,1.,smoothstep(.15,1.25,position.y)); vN=vec3(s,0.,c); vTg=vec3(c,0.,-s); vRv=roofVis(q); float dO=openAt(a.xz)+8.1; vAo=a.y<11.?mix(1.,.22,smoothstep(6.,17.5,dO)):mix(1.,.46,smoothstep(19.,33.,dO)); vR=b.xy; vec4 mv=viewMatrix*vec4(q,1.); vF=-mv.z; vD=a.y; gl_Position=projectionMatrix*mv; }`,
      fragmentShader:`uniform sampler2D uMap;uniform vec3 uL,uFog,uSun,uSunC;uniform float uFD,uFlash,uT,uBank;varying vec2 vUv;varying float vS,vF,vD,vRv,vAo;varying vec2 vR;varying vec3 vN,vTg; float h(float n){return fract(sin(n*127.1)*43758.5453);}
      void main(){ vec4 c=texture2D(uMap,vUv,-.6); if(c.a<.42)discard; float nx=(fract(vUv.x*16.)-.5)*2.5; vec3 N=normalize(vN*sqrt(max(1.-nx*nx,.08))+vTg*nx+vec3(0.,.30,0.)); vec3 alb=c.rgb; float gl=dot(alb,vec3(.3,.6,.1)); alb=mix(vec3(gl),alb,.86);
        vec3 k=alb*vS*(uL*vAo*(.80+.40*N.y)+uSunC*max(dot(N,uSun),0.)*vRv+uBank*vAo*vec3(.62,.66,.72)*(.30+.55*max(dot(N,normalize(vN*.8+vec3(0.,.9,0.))),0.)+.35*max(dot(N,normalize(vTg+vec3(0.,.7,0.)+vN*.3)),0.))); float fl=step(.9994-uFlash*.0012,h(floor(uT*9.)*.013+vR.y*13.7)); k+=fl*vec3(2.4)*smoothstep(.2,.0,length(vUv*vec2(16.,4.)-floor(vUv*vec2(16.,4.))-vec2(.5,.45))); float f=1.-exp(-uFD*uFD*vF*vF); k=mix(k,uFog,f); gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
    this.crowd=new THREE.Mesh(g,m); this.crowd.frustumCulled=false; this.group.add(this.crowd); this.crowdN=n; if(this.mood)this.crowdLight();
  }
  update(t,cam,focus){ this.now=t; for(const u of this.netU)u.uHT.value=u.t0===undefined?-1:t-u.t0; GU.uT.value=t; if(this.crowd){const u=this.crowdU;u.uT.value=t;u.uFog.value.set(this.mood.fog);u.uFD.value=this.mood.fogD} this.skyM.position.copy(cam.position); this.ledT.offset.x=(t*.012)%1; if(this.blades){const h=cam.position.y; this.blades.mesh.visible=h<1.15; if(this.blades.mesh.visible){const d=new THREE.Vector3();cam.getWorldDirection(d);const R=Math.min(5.2,1.7+h*1.7);const k=R*.82/Math.max(.2,Math.hypot(d.x,d.z));this.blades.update(new THREE.Vector3(cam.position.x+d.x*k,0,cam.position.z+d.z*k),t,R)}} this.fl.forEach((f,k)=>{const p=f.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,Math.sin(t*6+k-x*9)*.05*x/.45)}p.needsUpdate=true;f.rotation.y=.5+Math.sin(t*.7+k)*.25}); }
  excite(h,a){ if(!this.crowdU)return; const e=this.crowdU.uE.value; e.x+=(h-e.x)*.06; e.y+=(a-e.y)*.06; }
  hitNet(side,y,z,pow,t){ const u=this.netU[side>0?1:0]; u.uHit.value.set(1.6,y,side>0?z:-z,pow); u.t0=this.now||0; }
}
