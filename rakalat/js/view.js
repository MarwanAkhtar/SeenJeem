// Renderer, quality presets and the final film pass (bloom, grade, vignette, grain, depth of field for close-ups).
import * as THREE from 'three';
export const QUALITY={
  low:   {low:true, shadow:1024,msaa:0,bloom:false,px:1.0,crowd:13000, blades:0,    lod:[9,26],  post:false},
  mid:   {low:true, shadow:2048,msaa:4,bloom:true, px:1.25,crowd:19000,blades:9000, lod:[13,34], post:true},
  high:  {low:false,shadow:3072,msaa:4,bloom:true, px:1.75,crowd:27000,blades:42000,lod:[18,46],post:true},
};
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class View{
  constructor(canvas,qname){ const q=this.q=QUALITY[qname]; this.qname=qname; const r=this.r=new THREE.WebGLRenderer({canvas,antialias:!q.post,powerPreference:'high-performance',stencil:false}); r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; r.toneMapping=q.post?THREE.NoToneMapping:THREE.ACESFilmicToneMapping; r.outputColorSpace=THREE.SRGBColorSpace; r.info.autoReset=true;
    this.scene=new THREE.Scene(); this.cam=new THREE.PerspectiveCamera(50,1,.12,600); this.scene.add(this.cam); this.scale=1; this.time=0; this.fx={desat:0,vig:.32,dof:0,focus:10,fade:0,tint:new THREE.Color(1,1,1),scan:0,near:.12};
    if(q.post)this.initPost(); this.resize(); addEventListener('resize',()=>this.resize()); }
  initPost(){ this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)); this.quad.frustumCulled=false; this.qs=new THREE.Scene(); this.qs.add(this.quad); this.qc=new THREE.Camera();
    const M=(fs,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'precision highp float;varying vec2 v;'+fs,uniforms:u,depthTest:false,depthWrite:false});
    this.mBright=M('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x+=2)for(int y=-1;y<=1;y+=2)c+=min(texture2D(t,v+vec2(x,y)*p*.5).rgb,vec3(14.));c*=.25;float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.15,2.6,l);gl_FragColor=vec4(c,1.);}',{t:{value:null},p:{value:new THREE.Vector2()}});
    this.mDown=M('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/8.,1.);}',{t:{value:null},p:{value:new THREE.Vector2()}});
    this.mUp=M('uniform sampler2D t,t2;uniform vec2 p;void main(){vec3 c=vec3(0.);c+=texture2D(t,v+vec2(-p.x*2.,0.)).rgb+texture2D(t,v+vec2(p.x*2.,0.)).rgb+texture2D(t,v+vec2(0.,p.y*2.)).rgb+texture2D(t,v-vec2(0.,p.y*2.)).rgb;c+=(texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb)*2.;gl_FragColor=vec4(c/12.*.9+texture2D(t2,v).rgb,1.);}',{t:{value:null},t2:{value:null},p:{value:new THREE.Vector2()}});
    this.mFin=M(`uniform sampler2D t,b,d;uniform vec2 p;uniform float uE,uB,uV,uD,uDof,uF,uN,uFa,uFade,uTm,uScan,uNr,uPx;uniform vec3 uTint;
      float lin(float z){return uN*uFa/(uFa-z*(uFa-uN));}
      vec3 aces(vec3 x){x*=1.6667;mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777);mat3 o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(o*x,0.,1.);}
      float coc(float z){float c=(1./uF-1./z)*uF*uDof*2.2;return clamp(c>0.?c:-c*uNr,0.,1.);}
      float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
      void main(){ vec3 c=texture2D(t,v).rgb;
        if(uDof>.001){float z=lin(texture2D(d,v).r);float co=coc(z);if(co>.03){vec3 s=c;float w=1.;float rn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;for(int i=0;i<22;i++){float f=float(i)+.5;float r=sqrt(f/22.)*co*uPx;float a=f*2.39996+rn;vec2 o=vec2(cos(a),sin(a))*r*p;float z2=lin(texture2D(d,v+o).r);float c2=coc(z2);float k=z2>z-.4?1.:c2;s+=min(texture2D(t,v+o).rgb,vec3(6.))*k;w+=k;}c=s/w;}}
        c+=texture2D(b,v).rgb*uB; c*=uE; vec2 q=v-.5; c*=1.-dot(q,q)*uV*1.7; c=aces(c); 
        float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.10-uD); c=mix(c,c*c*(3.-2.*c),.16); c*=mix(vec3(.985,.995,1.03),vec3(1.02,1.,.975),smoothstep(.1,.8,l)); c*=uTint;
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h(v*913.+uTm)-.5)*.022; if(uScan>0.)c*=1.-uScan*.07*step(.5,fract(gl_FragCoord.y*.25)); gl_FragColor=vec4(c*(1.-uFade),1.); }`,
      {t:{value:null},b:{value:null},d:{value:null},p:{value:new THREE.Vector2()},uE:{value:1},uB:{value:.32},uV:{value:.5},uD:{value:0},uDof:{value:0},uF:{value:10},uN:{value:.1},uFa:{value:600},uFade:{value:0},uTm:{value:0},uTint:{value:new THREE.Color(1,1,1)},uScan:{value:0},uNr:{value:.12},uPx:{value:11}}); }
  resize(){ const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,this.q.px)*this.scale; this.r.setPixelRatio(dpr); this.r.setSize(w,h,false); this.cam.aspect=w/h; this.cam.updateProjectionMatrix(); if(!this.q.post)return;
    const W=Math.max(2,Math.floor(w*dpr)),H=Math.max(2,Math.floor(h*dpr)); this.W=W;this.H=H; for(const k of['rt',...(this.mips||[])])(typeof k==='string'?this[k]:k)?.dispose?.();
    this.rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:this.q.msaa,depthTexture:new THREE.DepthTexture(W,H,THREE.UnsignedIntType)}); this.mips=[]; let a=W>>1,b=H>>1; for(let i=0;i<5&&a>4&&b>4;i++){this.mips.push(new THREE.WebGLRenderTarget(a,b,{type:THREE.HalfFloatType,depthBuffer:false}),new THREE.WebGLRenderTarget(a,b,{type:THREE.HalfFloatType,depthBuffer:false}));a>>=1;b>>=1} }
  pass(m,to){ this.quad.material=m; this.r.setRenderTarget(to); this.r.render(this.qs,this.qc); }
  render(dt){ const r=this.r,f=this.fx; this.time+=dt; if(!this.q.post){r.setRenderTarget(null);r.render(this.scene,this.cam);return}
    r.setRenderTarget(this.rt); r.render(this.scene,this.cam); const n=this.mips.length/2; const sm=r.shadowMap.autoUpdate; r.shadowMap.autoUpdate=false;
    this.mBright.uniforms.t.value=this.rt.texture; this.mBright.uniforms.p.value.set(1/this.W,1/this.H); this.pass(this.mBright,this.mips[0]);
    for(let i=1;i<n;i++){const s=this.mips[(i-1)*2];this.mDown.uniforms.t.value=s.texture;this.mDown.uniforms.p.value.set(1/s.width,1/s.height);this.pass(this.mDown,this.mips[i*2])}
    let last=this.mips[(n-1)*2]; for(let i=n-2;i>=0;i--){this.mUp.uniforms.t.value=last.texture;this.mUp.uniforms.t2.value=this.mips[i*2].texture;this.mUp.uniforms.p.value.set(.5/last.width,.5/last.height);this.pass(this.mUp,this.mips[i*2+1]);last=this.mips[i*2+1]}
    const u=this.mFin.uniforms; u.t.value=this.rt.texture;u.b.value=last.texture;u.d.value=this.rt.depthTexture;u.p.value.set(1/this.W,1/this.H);u.uE.value=r.toneMappingExposure;u.uV.value=f.vig;u.uD.value=f.desat;u.uDof.value=f.dof;u.uF.value=f.focus;u.uN.value=this.cam.near;u.uFa.value=this.cam.far;u.uFade.value=f.fade;u.uTm.value=this.time%10;u.uTint.value.copy(f.tint);u.uScan.value=f.scan;u.uNr.value=f.near;u.uPx.value=11*this.H/900; this.pass(this.mFin,null); r.shadowMap.autoUpdate=sm; }
}
