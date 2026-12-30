// Shirts, shorts and socks are painted on the graphics card from a neutral cloth template and a short description of the kit.
import * as THREE from 'three';
import { texture, ANISO } from './people.js';
import { drawCrest } from './crest.js';

export const PATTERNS={plain:'سادة',stripes:'مقلم',pin:'خيوط',hoops:'عرضي',half:'نصفين',sash:'وشاح',geo:'معينات',chest:'صدر',fade:'تدرج',centre:'خط بالنص',check:'مربعات',wave:'موج',chev:'سبعة',sleeve:'أكمام'};
const PID=Object.keys(PATTERNS);
const FS=`precision highp float; varying vec2 v; uniform sampler2D tB,tA,tM,tD; uniform vec3 uP,uS,uT,uSh,uSo,uSl,uGl; uniform float uPat,uGk,uRag,uPx;
float cur(float y){ float a[11],b[11]; a[0]=30.5;a[1]=34.;a[2]=38.;a[3]=42.;a[4]=44.5;a[5]=47.;a[6]=49.5;a[7]=52.;a[8]=55.;a[9]=58.;a[10]=60.6; b[0]=34.4;b[1]=40.;b[2]=41.;b[3]=43.;b[4]=45.4;b[5]=46.;b[6]=45.5;b[7]=42.;b[8]=40.3;b[9]=38.6;b[10]=33.; if(y<=a[0])return b[0]; for(int i=0;i<10;i++)if(y<a[i+1])return mix(b[i],b[i+1],(y-a[i])/(a[i+1]-a[i])); return b[10]; }
float odd(float x){return step(.5,fract(x*.5));}
vec3 shirt(vec2 q){ float X=q.x,Y=q.y,dx=X-50.; vec3 c=uP; bool front=Y>47.; float h=front?Y-47.:46.-Y; // h: distance down from the shoulder
  if(uPat<.5)return c;
  if(uPat<1.5){ c=mix(uP,uS,odd(floor((dx+3.45)/6.9))); }
  else if(uPat<2.5){ float k=dx/3.45; c=mix(uP,uP*.5+uS*.5,step(abs(k-floor(k+.5)),.075)); }
  else if(uPat<3.5){ c=mix(uP,uS,1.-odd(floor(h/4.6))); }
  else if(uPat<4.5){ c=dx>0.?uS:uP; }
  else if(uPat<5.5){ float d=abs(dx+(h-20.)*.62); if(front)c=mix(uP,uS,step(d,4.2)); }
  else if(uPat<6.5){ float k=mod(floor((X+Y)/3.2)+floor((X-Y)/3.2),2.); c=mix(uP,mix(uP,uS,.16)*.92,step(k,.5)); }
  else if(uPat<7.5){ c=mix(uP,uS,step(12.,h)*step(h,20.6)); }
  else if(uPat<8.5){ float g=clamp((h-7.)/34.,0.,1.); g=smoothstep(0.,1.,g); float n=fract(sin(dot(floor(q*vec2(5.,2.4)),vec2(12.9,78.2)))*43758.5); c=mix(uP,uS,clamp(g+(n-.5)*.16*step(.02,g),0.,1.)); }
  else if(uPat<9.5){ c=mix(uP,uS,step(abs(dx),4.4)); c=mix(c,uT,step(abs(abs(dx)-5.1),.42)); }
  else if(uPat<10.5){ float k=mod(floor((dx+3.6)/7.2)+floor(h/7.2),2.); c=mix(uP,uS,k); }
  else if(uPat<11.5){ float k=h+1.7*sin(X*.52); c=mix(uP,mix(uP,uS,.62),step(fract(k/6.4),.42)); }
  else if(uPat<12.5){ float k=h-abs(dx)*-.62-11.; c=mix(uP,uS,step(0.,k)*step(k,4.6)); c=mix(c,uT,step(0.,k-5.6)*step(k-5.6,1.)); }
  if(!front&&(uPat<1.6||uPat>2.6)&&(uPat<4.6||uPat>5.6)&&uPat!=6.&&uPat!=8.&&uPat!=11.){ float bx=step(abs(dx),9.6)*step(4.,h)*step(h,31.); c=mix(c,uP,bx); } // clean panel for the number
  return c; }
vec3 toLin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
void main(){ vec4 b0=texture2D(tB,v); vec3 mA=texture2D(tA,v).rgb; vec2 mM=texture2D(tM,v).rg; float al=mM.g; vec3 acc=vec3(0.); float w=0.;
  for(int i=0;i<3;i++)for(int j=0;j<3;j++){ vec2 q=(v+(vec2(float(i),float(j))-1.)*uPx/3.)*100.; float XM=min(q.x,100.-q.x),Y=q.y; vec3 c=uP;
    c=mix(c,shirt(q),step(.01,mA.r)); vec3 sl=uSl; c=mix(c,sl,mA.g);
    float cv=abs(XM-cur(Y)); if(uRag>.5&&cv<.75&&Y>30.3&&Y<60.8)c=mix(c,uT,max(mA.r,mA.g)); if(XM<28.&&XM>25.5)c=mix(c,uT,mA.g);
    float r=length(vec2((q.x-50.)/3.9,(Y-47.)/3.)); if(r<1.28&&r>.78)c=uT;
    vec3 sh=uSh; if(Y>19.2&&XM<28.4)sh=uT; if(abs(XM-14.2-sin(Y*.1)*1.2)<1.1&&Y<19.2)sh=uT; c=mix(c,sh,mA.b*(1.-mA.r));
    vec3 so=uSo; if((Y>33.2&&Y<36.2)||(Y>37.2&&Y<38.))so=uT; c=mix(c,so,mM.r);
    acc+=c; w+=1.; } acc/=w;
  float weave=1.+.03*(mod(floor(gl_FragCoord.x*.5)+floor(gl_FragCoord.y*.5),2.)-.5)*2.;
  vec3 o=clamp(acc*(.93*b0.r*1.35*weave)+.012,0.,1.);
  vec2 q=v*100.; float XM=min(q.x,100.-q.x); float skin=step(.4,al)*step(al,.6)*(1.-smoothstep(.3,.7,mM.r)), boot=step(al,.3);
  if(uGk>.5&&skin>.5&&q.y>58.4&&XM<30.){ float l=dot(b0.rgb,vec3(.333)); float fr=.80+.35*(l/.45-.35); bool arm=q.y<84.5; vec3 k=arm?uP*clamp(fr,.7,1.08):uGl*clamp(fr,.7,1.1); if(q.y>83.6&&q.y<85.6)k=uT*clamp(fr,.7,1.1); o=k; al=1.; skin=0.; }
  o=mix(o,b0.rgb,max(skin,boot));
  vec2 d=(q-vec2(36.,51.))/vec2(28.,17.); if(d.x>0.&&d.x<1.&&d.y>0.&&d.y<1.){ vec4 k=texture2D(tD,d); o=mix(o,k.rgb/max(k.a,.001)*(.93*b0.r*1.35),k.a); }
  gl_FragColor=vec4(toLin(o),al); }`;
let quad,cam,mat,scene; const cache=new Map();
function init(){ scene=new THREE.Scene(); cam=new THREE.Camera(); mat=new THREE.ShaderMaterial({vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{tB:{value:texture('kit_base.webp',false)},tA:{value:texture('kit_maskA.webp',false)},tM:{value:texture('kit_maskB.webp',false)},tD:{value:null},uP:{value:new THREE.Vector3()},uS:{value:new THREE.Vector3()},uT:{value:new THREE.Vector3()},uSh:{value:new THREE.Vector3()},uSo:{value:new THREE.Vector3()},uSl:{value:new THREE.Vector3()},uGl:{value:new THREE.Vector3()},uPat:{value:0},uGk:{value:0},uRag:{value:1},uPx:{value:1/1024}}}); quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat); quad.frustumCulled=false; scene.add(quad); }
export const preloadKit=()=>{ texture('kit_base.webp',false); texture('kit_maskA.webp',false); texture('kit_maskB.webp',false); };
const hex=h=>{h=h.replace('#','');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
export const lum=h=>{const c=hex(h).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722};
export const ink=(bg)=>lum(bg)>.36?'#12161c':'#ffffff';
export function decal(k){ const c=document.createElement('canvas'); c.width=1024; c.height=622; const x=c.getContext('2d'),u=1024/28,P=(X,Y)=>[(X-36)*u,(Y-51)*u]; // same units as the template
  if(k.crest){ const[a,b]=P(54.7,56.6),s=5.0*u; drawCrest(x,k.crest,a-s/2,b-s/2,s); }
  const tx=k.tx||ink(k.pat==='chest'?k.s:k.p); if(k.sp){ x.fillStyle=tx; x.textAlign='center'; x.textBaseline='middle'; x.direction='rtl'; x.font=`800 ${4.1*u}px Alexandria, sans-serif`; let w=x.measureText(k.sp).width; if(w>17.5*u)x.font=`800 ${4.1*u*17.5*u/w}px Alexandria, sans-serif`; const[a,b]=P(50,63.6); x.fillText(k.sp,a,b); }
  if(!k.gk){ x.fillStyle=tx; const[a,b]=P(45.2,56.4); for(let q=0;q<3;q++){ const i=a+(q*.62-.9)*u; x.beginPath(); x.moveTo(i,b+.5*u); x.lineTo(i+.35*u,b+.5*u); x.lineTo(i+.75*u,b-.5*u); x.lineTo(i+.4*u,b-.5*u); x.fill(); } }
  const t=new THREE.CanvasTexture(c); t.flipY=false; t.premultiplyAlpha=true; t.colorSpace=THREE.NoColorSpace; return t; }
// kit: {p,s,t,pat,sh,so,sl,tx,sp,crest,gk,gl}
export function kitTexture(renderer,k,size=1024){ const key=size+JSON.stringify(k); const hit=cache.get(key); if(hit){ cache.delete(key); cache.set(key,hit); return hit.texture; } if(!quad)init();
  const u=mat.uniforms,set=(n,h)=>u[n].value.set(...hex(h)); set('uP',k.p); set('uS',k.s); set('uT',k.t); set('uSh',k.sh||k.p); set('uSo',k.so||k.p); set('uSl',k.sl||(k.pat==='sleeve'?k.s:k.pat==='half'?k.p:k.p)); set('uGl',k.gl||'#f4f4f4'); u.uPat.value=Math.max(0,PID.indexOf(k.pat||'plain')); if(k.pat==='sleeve')u.uPat.value=0; u.uGk.value=k.gk?1:0; u.uRag.value=k.rag===0?0:1; u.uPx.value=1/size; const d=u.tD.value=decal(k);
  const rt=new THREE.WebGLRenderTarget(size,size,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:ANISO}); rt.texture.colorSpace=THREE.SRGBColorSpace; const old=renderer.getRenderTarget(),tm=renderer.toneMapping,sm=renderer.shadowMap.autoUpdate; renderer.toneMapping=THREE.NoToneMapping; renderer.shadowMap.autoUpdate=false; renderer.setRenderTarget(rt); renderer.render(scene,cam); renderer.setRenderTarget(old); renderer.toneMapping=tm; renderer.shadowMap.autoUpdate=sm; d.dispose();
  cache.set(key,rt); return rt.texture; }
export function trimKits(keep=14){ while(cache.size>keep){ const[k,rt]=cache.entries().next().value; rt.dispose(); cache.delete(k); } }
