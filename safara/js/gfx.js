// The light everything on the pitch shares: soft shadows that widen with distance, the stand's own shadow, light inside skin and grass,
// baked occlusion, and the procedural noise that breaks up every surface. Loaded before any material is made.
import * as THREE from 'three';
const C=THREE.ShaderChunk, V4=THREE.Vector4;
// ---- shared by every shader -------------------------------------------------
export const GU={uT:{value:0},uWet:{value:0},uRain:{value:0},uRoof:{value:new V4(0,1,0,0)},uCloud:{value:new V4(0,0,0,0)},uShW:{value:new THREE.Vector2(3.2,44)},uDet:{value:null},
  uMir:{value:null},uMirVP:{value:new THREE.Matrix4()},uMirK:{value:0},uHaze:{value:new V4(0,0,0,0)},
  uGrS:{value:new THREE.Vector3(1,1,1)},uGrH:{value:new THREE.Vector3(1,1,1)},uGrK:{value:new V4(1,1,0,1)}}; // split tone for shadows and highlights; saturation, contrast, black lift, gamma
export const NOISE=/*glsl*/`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
float fbm3(vec2 p){float a=.57,s=0.;for(int i=0;i<3;i++){s+=a*vn(p);p=p*2.13+9.7;a*=.5;}return s;}`;
// The roof edge is a rounded rectangle 31 m up. A point is in the sun when the way to the sun leaves through that opening.
export const ROOF=/*glsl*/`uniform vec4 uRoof,uCloud;uniform float uT;
float openAt(vec2 q){q=abs(q)-vec2(48.5,31.5);return length(max(q,0.))+min(max(q.x,q.y),0.)-17.1;}
float roofVis(vec3 p){if(uRoof.w<=0.)return 1.;float k=(30.4-p.y)/max(uRoof.y,.08);if(k<0.)return 1.;float d=openAt(p.xz+uRoof.xz*k),w=.35+k*.011;return 1.-uRoof.w*smoothstep(-w,w,d);}`;
const TONE=/*glsl*/`uniform vec3 uGrS,uGrH;uniform vec4 uGrK;
vec3 agxC(vec3 x){vec3 a=x*x,b=a*a;return 15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;}
vec3 filmic(vec3 c){const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
 const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
 vec3 v=A*max(c,vec3(0.));v=clamp(log2(max(v,vec3(1e-10))),-12.47393,4.026069);v=agxC((v+12.47393)/16.5);v=pow(max(v,vec3(0.)),vec3(1.34*uGrK.y))*1.05;float l=dot(v,vec3(.2126,.7152,.0722));v=l+(v-l)*1.34*uGrK.x;v=clamp(B*v,0.,1.);
 l=dot(v,vec3(.2126,.7152,.0722));v*=mix(uGrS,uGrH,smoothstep(.06,.70,l));v=pow(v,vec3(uGrK.w))*(1.-uGrK.z)+uGrK.z*vec3(.9,1.,1.15);return clamp(v,0.,1.);}`; // display-referred result
export const FILMIC=TONE;
C.tonemapping_pars_fragment=C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',TONE+'\nvec3 CustomToneMapping(vec3 color){color=filmic(color*toneMappingExposure);return mix(color/12.92,pow((color+.055)/1.055,vec3(2.4)),step(.04045,color));}');
// ---- soft shadows -----------------------------------------------------------
export function shadowQuality(find,taps){ // called once, before the first material compiles
  const a=C.shadowmap_pars_fragment, i=a.indexOf('float getShadow('), j=a.indexOf('vec2 cubeToUV'); const cut=j<0?a.length:j;
  let tail=a.slice(cut), depth=0, end=i; for(let k=a.indexOf('{',i);k<a.length;k++){if(a[k]==='{')depth++;if(a[k]==='}'&&--depth===0){end=k+1;break}} tail=a.slice(end);
  C.shadowmap_pars_fragment=`${NOISE}\n${ROOF}
uniform vec2 uShW;uniform sampler2D uDet;uniform float uWet;
float gSkin=0.,gThin=0.,gAO=1.;vec3 gTr=vec3(1.,.30,.14);
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float cloudVis(vec3 p){return uCloud.x<=0.?1.:1.-uCloud.x*smoothstep(.40,.62,texture2D(uDet,p.xz*.0038+uT*vec2(.0011,.0004)).b);}
vec3 worldOf(){return cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz;}
vec2 vogel(int i,float n,float a){float r=sqrt((float(i)+.5)/n);a+=float(i)*2.399963;return r*vec2(cos(a),sin(a));}
`+a.slice(0,i)+`float getShadow(sampler2D shadowMap,vec2 shadowMapSize,float shadowIntensity,float shadowBias,float shadowRadius,vec4 shadowCoord){
  vec3 c=shadowCoord.xyz/shadowCoord.w;c.z+=shadowBias;vec2 e=abs(c.xy-.5);float m=max(e.x,e.y);if(m>.5||c.z>1.)return 1.;
  float a=ign(gl_FragCoord.xy)*6.28318,tx=1./shadowMapSize.x,sw=max(shadowRadius*2.4/uShW.y,2.*tx),zb=0.,nb=0.; // how far away is whatever blocks the light?
  for(int i=0;i<${find};i++){float z=unpackRGBAToDepth(texture2D(shadowMap,c.xy+vogel(i,${find}.,a)*sw)),k=step(z,c.z-sw/uShW.x*.5);zb+=z*k;nb+=k;}
  if(nb<.5)return 1.;
  float w=clamp((c.z-zb/nb)*uShW.x*shadowRadius,1.15*tx,sw*1.6),b=w/uShW.x*.85,s=0.; // near the feet the edge is sharp, by the head it is soft
  for(int i=0;i<${taps};i++)s+=step(c.z-b,unpackRGBAToDepth(texture2D(shadowMap,c.xy+vogel(i,${taps}.,a)*w)));
  return mix(1.,s/${taps}.,shadowIntensity*(1.-smoothstep(.43,.5,m)));}
`+tail+`
#ifdef SKINL
 // light that enters skin or a blade of grass, spreads, and leaves somewhere else
 void sssDirect(vec3 L,vec3 raw,float sv,vec3 N,vec3 G,vec3 V,PhysicalMaterial m,inout ReflectedLight r){float nl=dot(N,L);vec3 n3=vec3(mix(nl,dot(G,L),.7),mix(nl,dot(G,L),.35),nl);vec3 w=vec3(.30,.15,.09)*gSkin;
  vec3 wrap=max((n3+w)/((1.+w)*(1.+w)),0.);vec3 sh=mix(vec3(sv),pow(vec3(sv),vec3(.66,.90,1.)),gSkin);vec3 lit=wrap*sh-max(nl,0.)*sv;
  r.directDiffuse+=raw*max(mix(vec3(0.),lit,gSkin),-.5*max(nl,0.)*sv)*m.diffuseColor*RECIPROCAL_PI;
  float t=pow(saturate(dot(V,-normalize(L+N*.28))),3.5)*1.3+.22*saturate(.35-nl*.65);r.directDiffuse+=raw*gTr*m.diffuseColor*RECIPROCAL_PI*(t*2.4*gThin*(1.-.45*gSkin)*mix(.45,1.,sv));}
#endif
`; }
// ---- one sun loop for all: roof shadow, soft shadow, then the light inside ----
{ const s=C.lights_fragment_begin, i=s.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), j=s.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); C.lights_fragment_begin=s.slice(0,i)+`#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight; vec3 gWorld=worldOf();
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		float sv_UNROLLED_LOOP_INDEX = 1.;
		#if UNROLLED_LOOP_INDEX == 0
		directLight.color *= roofVis( gWorld ) * cloudVis( gWorld );
		#endif
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		if ( receiveShadow && max( directLight.color.r, directLight.color.g ) > .001 ) sv_UNROLLED_LOOP_INDEX = getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] );
		#endif
		#ifdef SKINL
		sssDirect( directLight.direction, directLight.color, sv_UNROLLED_LOOP_INDEX, geometryNormal, nonPerturbedNormal, geometryViewDir, material, reflectedLight );
		#endif
		directLight.color *= sv_UNROLLED_LOOP_INDEX;
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
`+s.slice(j); }
C.aomap_fragment+=/*glsl*/`
#ifdef GAO
 {vec3 aoc=mix(vec3(gAO),pow(vec3(gAO),vec3(.70,.95,1.08)),gSkin);reflectedLight.indirectDiffuse*=aoc;reflectedLight.directDiffuse*=mix(1.,gAO,.30);float dv=saturate(dot(geometryNormal,geometryViewDir));reflectedLight.indirectSpecular*=computeSpecularOcclusion(dv,gAO,material.roughness);reflectedLight.directSpecular*=mix(.35,1.,gAO);}
#endif
`;
// every material can read the shared values
const share=s=>Object.assign(s.uniforms,GU);
THREE.Material.prototype.onBeforeCompile=function gfxShared(s){share(s)};
export const hook=(m,key,f)=>{m.onBeforeCompile=s=>{share(s);f(s)};m.customProgramCacheKey=()=>key;return m};
// ---- procedural detail: pores, weave and grain from noise, made once ----------
export function detail(){ if(GU.uDet.value)return; const N=256,P=(x,p)=>((x%p)+p)%p; let seed=7; const R=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  const grid=n=>{const g=new Float32Array(n*n);for(let i=0;i<g.length;i++)g[i]=R();return(x,y)=>{const X=x*n,Y=y*n,i=Math.floor(X),j=Math.floor(Y);let f=X-i,q=Y-j;f=f*f*(3-2*f);q=q*q*(3-2*q);const a=g[P(j,n)*n+P(i,n)],b=g[P(j,n)*n+P(i+1,n)],c=g[P(j+1,n)*n+P(i,n)],d=g[P(j+1,n)*n+P(i+1,n)];return(a+(b-a)*f)*(1-q)+(c+(d-c)*f)*q}};
  const o=[4,8,16,32,64,128].map(grid), cells=34, pts=[...Array(cells*cells)].map(()=>[R(),R(),R()]); const H=new Float32Array(N*N),F=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){ const u=x/N,v=y/N; let f=0,a=.5; for(let k=0;k<5;k++){f+=a*o[k](u,v);a*=.5} F[y*N+x]=f; // broad noise; pores are the borders between small cells
    const cx=u*cells,cy=v*cells,ix=Math.floor(cx),iy=Math.floor(cy); let d1=9,d2=9; for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const p=pts[P(iy+j,cells)*cells+P(ix+i,cells)],dx=ix+i+p[0]-cx,dy=iy+j+p[1]-cy,d=Math.sqrt(dx*dx+dy*dy);if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d} H[y*N+x]=Math.min(1,(d2-d1)*2.6)*.7+o[5](u,v)*.3; }
  const D=new Uint8Array(N*N*4); for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,gx=H[y*N+P(x+1,N)]-H[y*N+P(x-1,N)],gy=H[P(y+1,N)*N+x]-H[P(y-1,N)*N+x];D[i*4]=128-gx*92;D[i*4+1]=128-gy*92;D[i*4+2]=Math.min(255,F[i]*262);D[i*4+3]=H[i]*255}
  const t=new THREE.DataTexture(D,N,N); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true; GU.uDet.value=t; }
