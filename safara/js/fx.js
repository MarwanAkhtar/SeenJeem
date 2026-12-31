// Everything small that moves through the air: torn grass, soil, drops, rain, splashes, dust in the light, flare smoke in the stands, confetti.
import * as THREE from 'three';
import { GU, NOISE, ROOF } from './gfx.js?v=d323dc2c';
import { B } from './rig.js?v=d323dc2c';
const V3=THREE.Vector3, V4=THREE.Vector4, R=Math.random, TAU=Math.PI*2, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const FU={uFT:{value:0},uPA:{value:new V3(.5,.5,.5)},uPS:{value:new V3(1,1,1)},uCP:{value:new V3()},uRn:{value:0},uMo:{value:0},uParty:{value:0},uFocus:{value:new V3()},uC1:{value:new THREE.Color(1,.8,.1)},uC2:{value:new THREE.Color(1,1,1)},uFl:{value:[0,1,2,3].map(()=>new V4(0,-99,0,0))},uFlC:{value:[0,1,2,3].map(()=>new THREE.Color(1,.2,.1))}};
const HEAD=`uniform float uFT,uRn,uMo,uParty;uniform vec3 uPA,uPS,uCP,uFocus,uC1,uC2;\n${NOISE}\n${ROOF}\n`;
const OUT='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
function quads(n,at){ const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),3)); g.setIndex([0,1,2,2,1,3]); for(const k in at){const[s,f]=at[k],a=new Float32Array(n*s);for(let i=0;i<n;i++){const v=f(i);for(let j=0;j<s;j++)a[i*s+j]=v[j]}g.setAttribute(k,new THREE.InstancedBufferAttribute(a,s))} g.instanceCount=n; return g; }
const R4=()=>[R(),R(),R(),R()];
// grass lines, for the white dust that jumps off them
const near=(d,w=.09)=>Math.abs(d)<w;
export function onLine(x,z){ const a=Math.abs(x),b=Math.abs(z),L=52.5,W=34; if(a>L+.05||b>W+.05)return false; if(near(b-W+.06)||near(a-L+.06)||near(a))return true; if(b<20.2&&near(a-36.06))return true; if(a>36&&near(b-20.1))return true; if(b<9.2&&near(a-47.06))return true; if(a>47&&near(b-9.1))return true; if(near(Math.hypot(x,z)-9.09)||Math.hypot(a-41.5,b)<.14)return true; return a<36&&near(Math.hypot(a-41.5,b)-9.09); }
export class FX{
  constructor(scene,q){ const k=this.k=q.parts; this.scene=scene; this.group=new THREE.Group(); scene.add(this.group); this.clock=0; this.wet=0; this.P=new V3(); this.st=new WeakMap(); this.fl=[0,0,0,0];
    const mk=(g,vs,fs,o={})=>{const m=new THREE.ShaderMaterial({uniforms:{...GU,...FU},vertexShader:HEAD+vs,fragmentShader:HEAD+fs.replace(/\}\s*$/,OUT+'}'),transparent:true,depthWrite:false,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending,side:THREE.DoubleSide});const e=new THREE.Mesh(g,m);e.frustumCulled=false;e.renderOrder=o.order||12;e.visible=false;this.group.add(e);return e};
    // ---- a pool of simulated bits. kind: 0 blade, 1 soil, 2 drop, 3 puff
    const n=this.n=Math.round(520*k); this.d=Array.from({length:n},()=>({l:0})); this.i=0;
    const g=this.g=quads(n,{aP:[4,()=>[0,-99,0,0]],aC:[4,()=>[1,1,1,0]],aV:[4,()=>[0,0,0,0]]}); for(const a of['aP','aC','aV'])g.attributes[a].setUsage(THREE.DynamicDrawUsage);
    this.bits=mk(g,`attribute vec4 aP,aC,aV;varying vec2 q;varying vec4 c;varying float kd;varying vec3 lit;
      void main(){ float kind=floor(aV.w*.1),rot=(aV.w-kind*10.)*6.2832; vec4 v=viewMatrix*vec4(aP.xyz,1.); vec2 p=position.xy; q=p; kd=kind; float s=aP.w; float px=max(-v.z*.0011,0.);
        if(kind<.5){p*=vec2(max(s*.13,px*.6),max(s,px));p=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*p;}
        else if(kind<1.5){p*=max(s,px*.8);p=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*p;}
        else if(kind<2.5){vec3 e=(viewMatrix*vec4(aV.xyz,0.)).xyz;float l=length(e.xy);vec2 d=l>.01?e.xy/l:vec2(0.,1.);p=d*p.y*(max(s,px*.7)+min(l*.011,.16))+vec2(-d.y,d.x)*p.x*max(s,px*.7);}
        else {p*=s;p=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*p;}
        v.xy+=p; c=aC; float up=clamp(aP.y*2.,0.,1.); lit=uPA*mix(.75,1.,up)+uPS*roofVis(aP.xyz)*.62; gl_Position=projectionMatrix*v; }`,
     `varying vec2 q;varying vec4 c;varying float kd;varying vec3 lit; void main(){ float a=1.; vec3 k=c.rgb*lit; float l=length(q);
        if(kd<.5)a=smoothstep(1.,.6,abs(q.x)+abs(q.y)*.55);
        else if(kd<1.5){float n=vn(q*2.6+c.rg*90.);a=smoothstep(.95,.7,l+n*.45);k*=.65+.6*(q.y*.5+.5);}
        else if(kd<2.5){a=smoothstep(1.,.2,l);k*=.55+1.6*smoothstep(.75,.0,length(q-vec2(-.2,.3)));}
        else {float n=fbm3(q*1.7+c.r*70.+c.a*2.);a=smoothstep(1.,.1,l)*smoothstep(.18,.85,n+.28*(1.-l));a*=a;}
        a*=c.a; if(a<.004)discard; gl_FragColor=vec4(k,a); }`,{order:14});
    // ---- rain around the camera, thin and bright against the floodlights; none under the roof
    this.rain=mk(quads(Math.round(4200*k),{aS:[4,R4]}),`attribute vec4 aS;varying vec2 q;varying float a;varying vec3 lit;
      void main(){ vec3 X=vec3(26.,17.,26.); float sp=mix(8.5,11.5,aS.w); vec3 dir=normalize(vec3(.10,-1.,.06)),p=aS.xyz*X+dir*sp*uFT; vec3 c=uCP-X*.5; p=mod(p-c,X)+c; vec3 w=uCP-p; float d=length(w); vec3 s=normalize(cross(dir,w/d));
        q=position.xy; float near=smoothstep(1.6,4.5,d); a=step(aS.x*.5+aS.z*.5,.12+.88*uRn)*near*smoothstep(13.,8.,d)*step(openAt(p.xz),-.5)*step(0.,p.y)*min(uRn*2.,1.); p+=dir*position.y*(.10+.12*aS.y)+s*position.x*(.0011+.00055*d);
        lit=uPA*1.25+uPS*.3; vec4 v=viewMatrix*vec4(p,1.); gl_Position=a>.01?projectionMatrix*v:vec4(2.,2.,2.,1.); }`,
     `varying vec2 q;varying float a;varying vec3 lit;void main(){float k=max(1.-q.x*q.x,0.)*smoothstep(1.,.3,abs(q.y))*a*.26;gl_FragColor=vec4(lit*vec3(1.25,1.32,1.42),k);}`,{order:16});
    // ---- where drops hit: a tiny crown that opens and falls
    this.splash=mk(quads(Math.round(1100*k),{aS:[4,R4]}),`attribute vec4 aS;varying vec2 q;varying float l,a;varying vec3 lit;
      void main(){ float t=uFT*mix(2.2,3.2,aS.w)+aS.x*9.,id=floor(t); l=fract(t); vec2 h=vec2(h21(vec2(id*.37+aS.y*91.,aS.z*53.)),h21(vec2(id*.71+aS.z*37.,aS.y*77.+4.))); float rr=sqrt(h.x)*mix(5.,13.,aS.z),an=h.y*6.2832; vec3 p=vec3(uFocus.x+cos(an)*rr,.012,uFocus.z+sin(an)*rr);
        q=position.xy; a=step(aS.x,uRn)*step(openAt(p.xz),-.5); vec4 v=viewMatrix*vec4(p,1.); float s=mix(.007,.017,aS.y)*(.5+l); v.xy+=vec2(q.x*s,(q.y*.5+.5)*s*1.5*(1.-l*l)); lit=uPA*1.2+uPS*.3; gl_Position=a>.01?projectionMatrix*v:vec4(2.,2.,2.,1.); }`,
     `varying vec2 q;varying float l,a;varying vec3 lit;void main(){float w=abs(q.x),h=q.y*.5+.5;float k=smoothstep(.34,.05,abs(w-.25-.6*h))*smoothstep(1.,.2,h)*(1.-l)*.42*a;gl_FragColor=vec4(lit*1.35,k);}`,{order:13});
    // ---- dust by day, insects under the lamps by night
    this.motes=mk(quads(Math.round(150*k),{aS:[4,R4]}),`attribute vec4 aS;varying vec2 q;varying float a;varying vec3 lit;
      void main(){ vec3 X=vec3(18.,7.,18.),p=aS.xyz*X+vec3(uFT*.11,-uFT*.02,uFT*.07)+vec3(sin(uFT*.7+aS.w*40.),cos(uFT*.5+aS.x*40.),sin(uFT*.6+aS.y*40.))*mix(.18,.6,step(.5,uMo-1.)); vec3 c=uCP-X*.5; p=mod(p-c,X)+c; vec4 v=viewMatrix*vec4(p,1.); float d=-v.z; q=position.xy; v.xy+=q*(.0035+.0011*d)*(.6+aS.w);
        a=smoothstep(.8,2.5,d)*smoothstep(9.,5.,d)*step(.25,p.y)*(.55+.45*sin(uFT*2.+aS.y*60.)); lit=uMo>1.5?uPA*1.2:uPS*roofVis(p); gl_Position=projectionMatrix*v; }`,
     `varying vec2 q;varying float a;varying vec3 lit;void main(){float k=smoothstep(1.,0.,length(q));gl_FragColor=vec4(lit*k*k*a*.16,1.);}`,{add:1,order:15});
    // ---- flares held up in the stands
    const nf=Math.round(26*k)*4; this.smoke=mk(quads(nf,{aS:[4,R4],aI:[1,i=>[i%4]]}),`attribute vec4 aS;attribute float aI;uniform vec4 uFl[4];uniform vec3 uFlC[4];varying vec2 q;varying float l,sd;varying vec3 lit;
      void main(){ int k=int(aI+.5); vec4 s=uFl[k]; float on=s.w; l=fract(aS.x+uFT*mix(.085,.13,aS.y)); vec3 p=s.xyz+vec3((aS.z-.5)*3.6*(1.-.3*l),l*(8.+3.*aS.w),(aS.w-.5)*3.6)+vec3(-sign(s.x)*l*l*7.,0.,l*l*3.*sin(aS.z*9.)); float z=(.7+l*4.2)*(.55+.45*on)*step(.02,on),r=aS.z*6.28+uFT*(aS.w-.5)*.25; vec4 v=viewMatrix*vec4(p,1.); v.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy*z; q=position.xy; sd=aS.y*50.;
        vec3 c=uFlC[k]; lit=c*(uPA*1.5+uPS*roofVis(p)*.7)+c*smoothstep(.22,.0,l)*2.6; l=1.-(1.-l)*min(on*1.4,1.); gl_Position=on>.02?projectionMatrix*v:vec4(2.,2.,2.,1.); }`,
     `varying vec2 q;varying float l,sd;varying vec3 lit;void main(){float r=length(q),n=fbm3(q*1.35+sd+vec2(0.,-uFT*.05));float a=smoothstep(1.,.25,r)*smoothstep(.26,.78,n+.22*(1.-r))*smoothstep(0.,.05,l)*pow(1.-l,1.2)*.50;if(a<.004)discard;gl_FragColor=vec4(lit*(.72+.5*n),a);}`,{order:11});
    // ---- paper falling after a final
    this.paper=mk(quads(Math.round(900*k),{aS:[4,R4]}),`attribute vec4 aS;varying vec2 q;varying vec3 c;
      void main(){ vec3 X=vec3(20.,11.,20.),p=aS.xyz*X; p.y-=uFT*mix(.7,1.25,aS.w); p.xz+=vec2(sin(uFT*1.3+aS.w*50.),cos(uFT*1.1+aS.y*50.))*.35; vec3 o=uCP-X*.5; o.y=-.1; p=mod(p-o,X)+o; float r1=uFT*(2.+4.*aS.y)+aS.z*40.,r2=uFT*(1.5+3.*aS.x)+aS.w*40.; vec3 a=vec3(cos(r1),sin(r1)*.6,sin(r1)*.8),b=normalize(cross(a,vec3(sin(r2),cos(r2),.3))); q=position.xy; float d=length(p-uCP); vec3 w=p+a*q.x*.020+b*q.y*.034;
        float n=abs(cross(a,b).y); vec3 k=aS.x<.45?uC1:aS.x<.8?uC2:vec3(1.,.78,.18); c=k*(uPA*.9+uPS*roofVis(p)*n*.6)*(.7+.6*n); gl_Position=aS.y<uParty&&d>.9?projectionMatrix*viewMatrix*vec4(w,1.):vec4(2.,2.,2.,1.); }`,
     `varying vec2 q;varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`,{order:15}); }
  mood(m){ const s=m.L[0],b=m.L.length>2?m.L.reduce((a,l)=>a+l.i,0)*.17:0; const c=new THREE.Color(s.c); FU.uPA.value.set(...m.amb).multiplyScalar(.62).addScalar(b); FU.uPS.value.set(c.r,c.g,c.b).multiplyScalar(m.roof>.3?s.i*.32:0); FU.uRn.value=m.rain; FU.uMo.value=m.rain?0:m.roof>.6?1:m.lamps>.8?2:0; this.wet=m.wet; this.rained=m.rain; this.rain.visible=this.splash.visible=m.rain>.02; this.motes.visible=FU.uMo.value>0; this.clear(); }
  // colours of the two sets of supporters, for flares and paper
  teams(h,a){ FU.uC1.value.set(h); FU.uC2.value.set(a); const P=[[66.8,5.4,-13],[67.2,5.4,12],[-67,5.4,-11],[50,5.4,48]],C=FU.uFlC.value; P.forEach((p,i)=>{FU.uFl.value[i].set(...p,0);C[i].set(i===3?a:h).lerp(new THREE.Color(1,1,1),.10)}); this.fl.fill(0); }
  flare(sec=9,away){ for(let i=0;i<4;i++)if(away===undefined||(i===3)===!!away)this.fl[i]=Math.max(this.fl[i],sec+i*.9); }
  party(on){ this.pt=on?1:0; }
  clear(){ for(const d of this.d)d.l=0; this.st=new WeakMap(); this.lb=null; }
  // one bit: kind, place, speed, size, colour, life, weight
  put(kind,x,y,z,vx,vy,vz,s,c,life,g=9.8,dr=.6){ const d=this.d[this.i=(this.i+1)%this.n],k=.78+R()*.44; Object.assign(d,{rest:0,kind,x,y,z,vx,vy,vz,s,l:life,m:life,g,dr,r:R(),w:(R()-.5)*3,c0:c[0]*k,c1:c[1]*k,c2:c[2]*k,a:c[3]??1,gr:0}); return d; }
  // turf torn up at a point, thrown along (dx,dz)
  turf(x,z,dx,dz,n,pow=1){ const w=this.wet>.5; n=Math.ceil(n*this.k); for(let i=0;i<n;i++){ const a=R()*TAU,q=R()*1.1*pow,u=R(); this.put(u<.74?0:1,x+(R()-.5)*.16,.03,z+(R()-.5)*.16,dx*(.25+R()*.75)+Math.cos(a)*q,(.7+R()*2.1)*pow,dz*(.25+R()*.75)+Math.sin(a)*q,u<.74?.014+R()*.020:.006+R()*.012,u<.60?[.13,.27,.045]:u<.74?[.34,.34,.13]:[.085,.06,.03],1.6+R()*2.2,9.8,1.6); }
    if(onLine(x,z)){ for(let i=0;i<4*this.k;i++)this.puff(x,z,dx*.2,dz*.2,.10,[.86,.88,.86,.34]); for(let i=0;i<8*this.k;i++)this.put(1,x,.03,z,dx*.4*R()+(R()-.5)*1.2,.6+R()*1.4,dz*.4*R()+(R()-.5)*1.2,.004+R()*.004,[.9,.92,.9],1.2,9.8,2); }
    else if(!w&&pow>.8)this.puff(x,z,dx*.25,dz*.25,.12,[.34,.30,.20,.10]); if(w)this.water(x,z,dx,dz,n*1.3,pow); }
  water(x,z,dx,dz,n,pow=1,y=.03){ n=Math.ceil(n*this.k); for(let i=0;i<n;i++){ const a=R()*TAU,q=R()*1.5*pow; this.put(2,x+(R()-.5)*.14,y,z+(R()-.5)*.14,dx*(.3+R()*.8)+Math.cos(a)*q,(.8+R()*2.4)*pow,dz*(.3+R()*.8)+Math.sin(a)*q,.0035+R()*.0055,[.86,.95,1.05,.62],.9+R()*.5,9.8,.4); } if(pow>.7&&R()<.8)this.puff(x,z,dx*.3,dz*.3,.13,[.8,.88,.95,.10]); }
  puff(x,z,vx,vz,s,c){ const d=this.put(3,x+(R()-.5)*.1,.06,z+(R()-.5)*.1,vx+(R()-.5)*.5,.25+R()*.35,vz+(R()-.5)*.5,s*(.6+R()*.5),c,.38+R()*.34,-.05,3.4); d.gr=.32+R()*.3; }
  // what people and the ball do to the ground, read from the picture itself so replays show the same thing
  actors(dt,list,ball,cam){ const P=this.P,wet=this.wet; for(const h of list){ if(!h.root.visible)continue; const p=h.root.position,dc=p.distanceTo(cam.position)*cam.fov/50; if(dc>24)continue; let s=this.st.get(h); if(!s){this.st.set(h,s={x:p.x,z:p.z,l:9,r:9,q:0});continue} const vx=(p.x-s.x)/dt,vz=(p.z-s.z)/dt,v=Math.hypot(vx,vz); s.x=p.x;s.z=p.z; if(v>13)continue;
      const py=h.pose[89]; if(py<.42&&v>1.1){ s.q+=dt*v*(wet>.5?9:6); while(s.q>1){ s.q--; const j=R()<.5?B.Pelvis:R()<.5?B.LFoot:B.RFoot; h.joint(j,P); if(P.y<.36)this.turf(P.x,P.z,vx*.55,vz*.55,2,.5+v*.10); } }
      for(const[j,k]of[[B.LFoot,'l'],[B.RFoot,'r']]){ h.joint(j,P); const y=P.y; if(y<.115&&s[k]>=.115&&v>3.2&&py>.6)this.turf(P.x-vx*.02,P.z-vz*.02,-vx*.10,-vz*.10,v>5.5?3:1.4,.34+v*.045); s[k]=y; } }
    if(ball){ const[x,y,z]=ball,b=this.lb; if(b&&dt>0){ const vx=(x-b.x)/dt,vy=(y-b.y)/dt,vz=(z-b.z)/dt,v=Math.hypot(vx,vz); if(v<45){ if(y<.22&&b.vy<-1.3&&vy>b.vy+1.2)this.turf(x,z,vx*.10,vz*.10,3+Math.min(7,-b.vy),clamp(.25-b.vy*.10,.3,1.1)); if(wet>.5&&y<.16&&v>4){ b.q+=dt*v*2.2; while(b.q>1){b.q--;this.water(x,z,vx*.35,vz*.35,1.6,.30+v*.022)} } const a=v-b.v; if(y<.4&&a>5&&b.v<9)this.turf(x,z,vx*.12,vz*.12,6+Math.min(10,a*.4),.6+a*.02); Object.assign(b,{x,y,z,vx,vy,vz,v}); } else this.lb=null; } else this.lb={x,y,z,vx:0,vy:0,vz:0,v:99,q:0}; } }
  // water shaken out of the net, the bar or a shirt
  shake(p,n=40,s=1){ if(this.wet<.5)return; for(let i=0;i<n*this.k;i++)this.put(2,p[0]+(R()-.5)*.5*s,p[1]+(R()-.5)*1.3*s,p[2]+(R()-.5)*1.6*s,(R()-.5)*2.4,(R()-.3)*1.8,(R()-.5)*2.4,.004+R()*.005,[.9,.97,1.05,.7],.8+R()*.4,9.8,.5); }
  step(dt,cam,focus){ this.clock+=dt; FU.uFT.value=this.clock; FU.uCP.value.copy(cam.position); const f=FU.uFocus.value,d=cam.getWorldDirection(this.P),t=clamp(cam.position.y/Math.max(.09,-d.y),3,16)*.62; f.set(cam.position.x+d.x*t,0,cam.position.z+d.z*t);
    let any=0; this.fl.forEach((v,i)=>{this.fl[i]=Math.max(0,v-dt);const w=FU.uFl.value[i],to=v>0?1:0;w.w+=(to-w.w)*(1-Math.exp(-dt*(to?1.6:.35)));if(w.w>.02)any=1}); this.smoke.visible=!!any; const pa=FU.uParty; pa.value+=((this.pt||0)-pa.value)*(1-Math.exp(-dt*1.2)); this.paper.visible=pa.value>.01;
    const A=this.g.attributes,a=A.aP.array,c=A.aC.array,v=A.aV.array; let n=0; for(let i=0;i<this.n;i++){ const q=this.d[i],o=i*4; if(q.l<=0){if(a[o+3]){a[o+3]=0;c[o+3]=0;n=1}continue} n=1; q.l-=dt; if(!q.rest){ const k=Math.exp(-q.dr*dt); q.vx*=k;q.vz*=k;q.vy=q.vy*(q.g>0?1:k)-q.g*dt; q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt; q.r+=q.w*dt; if(q.y<.02&&q.vy<0){ if(q.kind===2)q.l=0; else if(q.kind<2){ if(q.kind===1&&q.vy<-1.4){q.vy*=-.28;q.vx*=.5;q.vz*=.5;q.y=.02}else{q.rest=1;q.y=.022} } } } q.s+=q.gr*dt; a[o]=q.x;a[o+1]=q.y;a[o+2]=q.z;a[o+3]=q.s; c[o]=q.c0;c[o+1]=q.c1;c[o+2]=q.c2; const lf=q.l/q.m; c[o+3]=q.a*(q.kind===3?lf*Math.min(1,(1-lf)*9):clamp(lf*3)); v[o]=q.vx;v[o+1]=q.vy;v[o+2]=q.vz;v[o+3]=q.kind*10+(((q.r%1)+1)%1)*.999; if(q.l<=0)q.rest=0; }
    this.bits.visible=!!n; if(n)A.aP.needsUpdate=A.aC.needsUpdate=A.aV.needsUpdate=true; }
}
