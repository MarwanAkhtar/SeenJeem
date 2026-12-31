// The people on the pitch: binds simulated tracks to the realistic bodies, plus the officials, the ball and small props.
import * as THREE from 'three';
import { Human, nameAtlas, texture } from './people.js?v=d323dc2c';
import { POSE, B, sample, normalize } from './rig.js?v=d323dc2c';
import { clips } from './moves.js?v=d323dc2c';
import { BR } from './sim.js?v=d323dc2c';

export const HEADS=[0,1,2,3,4,5,6,7,8,9,10,11,12];
const GROUND=/slide|trip|dive|fall|agony|spread|getup|faceheld|slip/;
export class Cast{
  constructor(scene,q){ this.scene=scene; this.q=q; this.teams=[null,null]; this.pool=[[],[]]; this.v=new THREE.Vector3();
    this.ballM=new THREE.Mesh(new THREE.SphereGeometry(BR,q.low?24:40,q.low?16:28),new THREE.MeshStandardMaterial({map:texture('ball.webp'),normalMap:texture('ball_n.webp',false),roughness:.42})); this.ballM.castShadow=true; this.ballM.receiveShadow=true; scene.add(this.ballM);
    const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(0,0,0,.62)');g.addColorStop(.5,'rgba(0,0,0,.28)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
    this.blobM=new THREE.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false,opacity:.75,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}); this.blobG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2); this.blobs=new THREE.Group(); scene.add(this.blobs); this.ballB=new THREE.Mesh(this.blobG,this.blobM); this.ballB.renderOrder=1; this.blobs.add(this.ballB);
    this.officials(); }
  officials(){ // referee + two assistants
    this.ref=this.mk({kit:'refy',layout:2,head:5,boot:[.25,.25,.27]}); this.ars=[this.mk({kit:'refy',layout:2,head:8,boot:[.25,.25,.27]}),this.mk({kit:'refy',layout:2,head:12,boot:[.25,.25,.27]})]; this.ref.hand('relax','grip');
    const gm=new THREE.MeshStandardMaterial({color:0x222222,roughness:.6}); this.flags=this.ars.map((h,k)=>{h.hand('relax','grip');const g=new THREE.Group();const st=new THREE.Mesh(new THREE.CylinderGeometry(.009,.011,.56,8),gm);st.position.y=.2;const cg=new THREE.PlaneGeometry(.36,.30,8,4);cg.translate(.18,.32,0);const p=cg.attributes.position,c=[];for(let i=0;i<p.count;i++){const a=(Math.floor((p.getX(i)+.001)/.0901)+Math.floor((p.getY(i)-.17+.001)/.0751))%2;c.push(...(a?[1,.78,.02]:[.9,.10,.04]))}cg.setAttribute('color',new THREE.Float32BufferAttribute(c,3));const cl=new THREE.Mesh(cg,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.8}));g.add(st,cl);g.cloth=cl;g.traverse(o=>o.castShadow=true);this.scene.add(g);return g});
    const card=c=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.078,.112,.002),new THREE.MeshStandardMaterial({color:c,roughness:.4,emissive:c,emissiveIntensity:.35}));m.castShadow=true;m.visible=false;this.scene.add(m);return m}; this.cards={y:card(0xffd400),r:card(0xe30613)};
    const wm=new THREE.Group(); const w1=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.018,14).rotateZ(Math.PI/2),new THREE.MeshStandardMaterial({color:0x111111,roughness:.3,metalness:.3})),w2=new THREE.Mesh(new THREE.BoxGeometry(.012,.009,.034),w1.material);w2.position.set(0,.006,.016);wm.add(w1,w2);wm.visible=false;this.scene.add(wm);this.whistle=wm; }
  mk(o){ const h=new Human(o); h.pose=new Float32Array(POSE); h.o=o; this.scene.add(h.root); h.blob=new THREE.Mesh(this.blobG,this.blobM); h.blob.renderOrder=1; h.blob.scale.set(.9,1,.9); this.blobs.add(h.blob); return h; }
  // team: {kit,gk,num color, players:[{num,name,head,scale,boot}]} slot 0 is the keeper
  setTeams(home,away){ [home,away].forEach((t,k)=>{ this.pool[k].forEach(h=>{this.scene.remove(h.root);this.blobs.remove(h.blob);h.dispose()}); this.teams[k]=t; const at=nameAtlas(t.players,t.ink||'#fff',t.edge), ag=nameAtlas(t.players,'#fff','#111'); this.pool[k]=t.players.map((p,i)=>this.mk({kit:i?t.kit:t.gk,head:p.head,cell:i,atlas:i?at:ag,boot:p.boot,scale:p.scale||1})); this.pool[k][0].hand('open','open'); }); }
  // give every simulated player a body. sc.att = which real team attacks towards +x
  bind(sc,prefer={}){ const sim=sc.sim,used=[new Set(sc.banned?.[0]||[]),new Set(sc.banned?.[1]||[])]; const out=used.map(u=>new Set(u)); this.sc=sc; this.map=[]; const PF={att:[9,10,8,7],st:[9,8,10],m1:[6,8,10],m2:[7,10,6],def:[3,4,2,5],d2:[4,3,2],d3:[2,5],gk:[0],gk0:[0]}; const rk=a=>/^(att|def|gk)$/.test(a.key)||a.key===sc.vic||a.key===sc.off?0:a.extra?2:1; const L=[...sim.list].sort((a,b)=>rk(a)-rk(b));
    for(const a of L){ const T=a.team===0?sc.att:1-sc.att,u=used[T]; let slot=a.role==='gk'?0:null; if(slot===null){ if(prefer[a.key]!==undefined&&!u.has(prefer[a.key]))slot=prefer[a.key]; else { for(const c of(PF[a.key]||[]))if(!u.has(c)){slot=c;break} if(slot===null)for(let i=1;i<11;i++)if(!u.has(i)){slot=i;break} } } if(slot===null)continue; u.add(slot); const h=this.pool[T][slot]; h.track=a; h.team=T; h.slot=slot; h.player=this.teams[T].players[slot]; a.h=h; a.scale=h.scale; this.map.push(h); }
    this.pool.forEach((p,T)=>p.forEach((h,i)=>{const on=used[T].has(i)&&!out[T].has(i);h.root.visible=h.blob.visible=on;if(!on)h.track=null})); return this; }
  place(h,r,pose){ h.root.position.set(r.x,0,r.z); h.root.rotation.y=r.yaw; h.root.updateMatrixWorld(); h.apply(pose); h.r=r; const y=pose[89],w=y<.5?1.35:.9; h.blob.position.set(r.x+(pose[88]*Math.cos(r.yaw)+pose[90]*Math.sin(r.yaw)),.006,r.z+(-pose[88]*Math.sin(r.yaw)+pose[90]*Math.cos(r.yaw))); h.blob.scale.set(w,1,w); }
  // a wet ball shines
  mood(m){ this.ballM.material.roughness=.42-.26*Math.min(1,m.wet); this.blobM.opacity=m.roof>.6?.66:.80; }
  // everyone who can move on the screen
  all(){ const L=[]; for(const h of this.map||[])if(h.root.visible)L.push(h); for(const h of[this.ref,...this.ars])if(h.root.visible)L.push(h); return L; }
  // exact script at time t (replays, VAR)
  script(t,cl){ const sim=this.sc.sim; for(const h of this.map){ const r=h.track.pose(t,h.pose,{clock:cl}); this.place(h,sim.wroot(r),h.pose); } this.setBall(sim.wx(sim.ballAt(t)),sim.ball.rot(t)); }
  setBall(p,q){ this.ballM.position.set(p[0],p[1],p[2]); if(q)this.ballM.quaternion.set(q[0],q[1],q[2],q[3]); this.ballB.position.set(p[0],.007,p[2]); const s=.34+Math.min(.6,p[1]*.25); this.ballB.scale.set(s,1,s); this.ballB.visible=p[1]<2.6; }
  lods(cam){ const d0=this.q.lod[0]*(60/cam.fov),d1=this.q.lod[1]*(60/cam.fov); const f=h=>{if(!h.root.visible)return;const d=h.root.position.distanceTo(cam.position);h.setLod(d<d0?0:d<d1?1:2)}; this.map?.forEach(f); f(this.ref); this.ars.forEach(f); }
  // nobody may stand in front of the lens: bystanders too close to the camera are left out of the shot
  clear(cam,mode,keep){ const lim=mode==='script'?2.7:mode==='cine'?1.75:1.15; for(const h of this.map||[]){ if(!h.track||!h.r)continue; const d=Math.hypot(h.root.position.x-cam.x,h.root.position.z-cam.z),on=d>(keep(h)?.75:lim)||cam.y>3; if(h.root.visible!==on)h.root.visible=h.blob.visible=on; } }
  // props follow the hands
  prop(h,obj,o={}){ const M=h.sk.boneMatrices,i=(o.left?B.LHand:B.RHand)*16,m=new THREE.Matrix4().fromArray(M,i); m.setPosition(0,0,0); h.joint(o.left?B.LHand:B.RHand,this.v); obj.quaternion.setFromRotationMatrix(m).premultiply(h.root.quaternion); obj.position.copy(this.v); }
}
