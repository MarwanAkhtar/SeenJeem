// Everything that stands on the pitch, plus the recorder that makes replays possible.
import * as THREE from 'three';
import { Human, nameAtlas, texture } from './people.js';
import { POSE, sample, normalize } from './rig.js';
import { clips } from './moves.js';
import { Keeper, LINE } from './keeper.js';
import { Striker } from './striker.js';
import { Ball, SPOT, R, GX } from './flight.js';

const V3=THREE.Vector3, FR=4+3+4+3+3+POSE*2; // ball p,q · striker root · keeper root
export class Stage{
  constructor(view,stadium){ this.view=view; this.st=stadium; this.scene=view.scene; this.K=new Keeper(); this.S=new Striker(); this.ball=new Ball(); this.t=0; this.scale=1; this.v=new V3(); this.humans=[]; this.props(); this.rec={buf:new Float32Array(FR*60*9),n:0,cap:60*9,marks:{}}; }
  props(){ const q=this.view.q; const bm=new THREE.MeshPhysicalMaterial({map:texture('ball.webp'),normalMap:texture('ball_n.webp',false),roughness:.40,clearcoat:.35,clearcoatRoughness:.3}); this.ballM=new THREE.Mesh(new THREE.SphereGeometry(R,q.low?24:44,q.low?16:30),bm); this.ballM.castShadow=this.ballM.receiveShadow=true; this.scene.add(this.ballM);
    const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31); g.addColorStop(0,'rgba(0,0,0,.66)'); g.addColorStop(.5,'rgba(0,0,0,.28)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,64,64);
    this.blobM=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,toneMapped:false}); this.blobG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2); this.ballB=new THREE.Mesh(this.blobG,this.blobM); this.ballB.renderOrder=1; this.scene.add(this.ballB);
    this.ref=this.person({kit:'refy',layout:2,head:5,boot:[.25,.25,.27]}); this.ref.hand('relax','grip'); this.crumbs(); }
  person(o){ const h=new Human(o); h.pose=new Float32Array(POSE); h.blob=new THREE.Mesh(this.blobG,this.blobM); h.blob.renderOrder=1; this.scene.add(h.root,h.blob); this.humans.push(h); return h; }
  drop(h){ if(!h)return; this.scene.remove(h.root,h.blob); this.humans.splice(this.humans.indexOf(h),1); h.dispose(); }
  // taker: {kit,ink,edge,num,name,head,boot,scale}  keeper: {kit,head,num,name}
  cast(taker,keeper){ const k=JSON.stringify([taker.kit,taker.num,taker.name,taker.head]),g=JSON.stringify([keeper.kit,keeper.head,keeper.name]); if(k!==this.tk){ this.drop(this.hS); this.hS=this.person({kit:taker.kit,head:taker.head,atlas:nameAtlas([taker],taker.ink||'#fff',taker.edge),cell:0,boot:taker.boot,scale:taker.scale||1}); this.tk=k; } if(g!==this.gk){ this.drop(this.hK); this.hK=this.person({kit:keeper.kit,head:keeper.head,atlas:nameAtlas([keeper],'#fff','#111'),cell:0,gloves:true,scale:this.K.scale,boot:keeper.boot||[1,1,1]}); this.hK.hand('save','save'); this.gk=g; } }
  // the two teams wait together on the halfway line
  bench(a,b){ this.row?.forEach(h=>this.drop(h)); this.row=[]; if(this.view.q.blades===0)return; [a,b].forEach((t,s)=>{ const at=nameAtlas(t.players.slice(1,8),t.ink||'#fff',t.edge); for(let i=0;i<7;i++){ const p=t.players[i+1],h=this.person({kit:t.kit,head:p.head,atlas:at,cell:i,boot:p.boot,scale:p.scale}); h.setLod(2); h.fix=2; sample(clips[i%3?'idle':'hips'],i*.7,h.pose); normalize(h.pose); this.put(h,{x:-.6+(i%2)*.15,z:(s?1:-1)*(3.4+i*.62),yaw:Math.PI/2+(i%3-1)*.12},h.pose); this.row.push(h); } }); }
  crumbs(){ const n=60,g=new THREE.BufferGeometry(); this.cp=new Float32Array(n*3).fill(-5); this.cv=new Float32Array(n*3); g.setAttribute('position',new THREE.BufferAttribute(this.cp,3)); this.cr=new THREE.Points(g,new THREE.PointsMaterial({color:0x3d5a1e,size:.028,sizeAttenuation:true})); this.cr.frustumCulled=false; this.scene.add(this.cr); this.cl=0; }
  spray(x,z,n=26,p=1){ this.cl=1.2; for(let i=0;i<60;i++){ const k=i*3,on=i<n; this.cp[k]=x+(Math.random()-.5)*.2; this.cp[k+1]=on?.02:-5; this.cp[k+2]=z+(Math.random()-.5)*.2; this.cv[k]=(Math.random()*.9+.5)*2.2*p; this.cv[k+1]=(Math.random()*1.8+.6)*p; this.cv[k+2]=(Math.random()-.5)*2*p; } }
  put(h,r,pose){ h.root.position.set(r.x,0,r.z); h.root.rotation.y=r.yaw; h.root.updateMatrixWorld(); h.apply(pose); const c=Math.cos(r.yaw),s=Math.sin(r.yaw),k=h.scale,y=pose[89]; h.blob.position.set(r.x+(pose[88]*c+pose[90]*s)*k,.006,r.z+(-pose[88]*s+pose[90]*c)*k); const w=y<.5?1.45:.95; h.blob.scale.set(w,1,w); h.blob.visible=y<1.15&&h.root.visible; }
  reset(o={}){ this.ball.place(); this.K.reset(0); this.S.reset(o.foot||1,o); this.rec.n=0; this.rec.marks={}; this.acc=0; this.st.goal.still=0; this.hK?.hand('save','save'); }
  mark(k){ if(this.rec.marks[k]===undefined)this.rec.marks[k]=this.rec.n; }
  // the game runs in fixed ticks and is drawn between them, so slow motion stays smooth. idle: nothing worth keeping yet
  step(dt,mind,idle){ this.acc=(this.acc||0)+dt; const H=1/60; while(this.acc>=H){ this.acc-=H; this.tick(H,mind); if(idle&&this.rec.n>2){ this.rec.buf.copyWithin(0,(this.rec.n-2)*FR,this.rec.n*FR); this.rec.n=2; } } if(this.rec.n)this.draw(this.rec.n-2+this.acc*60); this.st.goal.update(dt,this.ball.live||this.ball.p[0]>GX-.6?this.ball:null); this.dust(dt); }
  tick(h,mind){ this.t+=h; const {S,K,ball}=this; S.step(h,this.t); mind?.(h); K.step(h,this.t); ball.step(h,(b,q)=>K.hit(b,q)); if(K.hold){ const p=K.hands(); ball.p[0]=p[0]-(K.state==='after'?.10:.05); ball.p[1]=Math.max(R,p[1]+(K.state==='dive'?.02:0)); ball.p[2]=p[2]; } this.record(); }
  dust(dt){ if(this.cl>0){ this.cl-=dt; for(let i=0;i<60;i++){const k=i*3;if(this.cp[k+1]<0)continue;this.cv[k+1]-=9.8*dt;for(let j=0;j<3;j++)this.cp[k+j]+=this.cv[k+j]*dt;if(this.cp[k+1]<.005){this.cp[k+1]=.005;this.cv[k]*=.5;this.cv[k+2]*=.5}} if(this.cl<=0)this.cp.fill(-5); this.cr.geometry.attributes.position.needsUpdate=true; } }
  setBall(p,q){ this.ballM.position.set(p[0],p[1],p[2]); this.ballM.quaternion.set(q[0],q[1],q[2],q[3]); this.ballB.position.set(p[0],.0065,p[2]); const s=.34+Math.min(.6,p[1]*.25); this.ballB.scale.set(s,1,s); this.ballB.visible=p[1]<2.4; }
  record(){ const r=this.rec; if(r.n>=r.cap)return; const b=r.buf,o=r.n*FR,{S,K,ball}=this; b.set(ball.p,o); b.set(ball.q,o+4); b.set([S.root.x,S.root.z,S.root.yaw],o+8); b.set([K.root.x,K.root.z,K.root.yaw],o+11); b[o+14]=ball.live?1:0; b.set(S.pose,o+17); b.set(K.pose,o+17+POSE); r.n++; }
  // show recorded frame f (fractional)
  draw(f){ const r=this.rec,b=r.buf; f=Math.max(0,Math.min(r.n-1.001,f)); const i=Math.floor(f),u=f-i,a=i*FR,c=a+FR,L=k=>b[a+k]+(b[c+k]-b[a+k])*u; const p=[L(0),L(1),L(2)],q=[L(4),L(5),L(6),L(7)]; let d=0; for(let k=4;k<8;k++)d+=b[a+k]*b[c+k]; if(d<0)for(let k=0;k<4;k++)q[k]=b[a+4+k]*(1-u)-b[c+4+k]*u; const l=Math.hypot(...q)||1; for(let k=0;k<4;k++)q[k]/=l;
    const ang=k=>{let e=b[c+k]-b[a+k];if(e>Math.PI)e-=Math.PI*2;if(e<-Math.PI)e+=Math.PI*2;return b[a+k]+e*u}; const ps=this._a??=new Float32Array(POSE); for(const[h,o,rt]of[[this.hS,17,8],[this.hK,17+POSE,11]]){ for(let k=0;k<POSE;k++)ps[k]=L(o+k); for(let j=0;j<22;j++){const m=j*4;let dd=0;for(let k=0;k<4;k++)dd+=b[a+o+m+k]*b[c+o+m+k];if(dd<0)for(let k=0;k<4;k++)ps[m+k]=b[a+o+m+k]*(1-u)-b[c+o+m+k]*u} normalize(ps); this.put(h,{x:L(rt),z:L(rt+1),yaw:ang(rt+2)},ps); } this.setBall(p,q); this.at=p; return p; }
  replay(f,dt){ const p=this.draw(f); this.st.goal.update(dt,{p,live:true}); return p; }
  referee(dt){ const h=this.ref; const t=this.t; sample(clips.idle2,t,h.pose); normalize(h.pose); this.put(h,{x:43.8,z:8.6,yaw:-2.25},h.pose); }
  lods(cam){ const q=this.view.q,k=60/cam.fov; for(const h of this.humans){ if(h.fix!==undefined)continue; const d=h.root.position.distanceTo(cam.position); h.setLod(d<q.lod[0]*k?0:d<q.lod[1]*k?1:2); } }
  hide(on){ for(const h of[this.hS,this.hK]){if(h)h.root.visible=h.blob.visible=!on} }
}
export { LINE, SPOT };
