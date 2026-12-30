// Stadium sound: looping crowd bed and chant, one-shots, all routed through one master gain.
const FILES=['amb','chant','cheer','boo','ooh','whistle','kick','thud','bar','net','beep','tick','page'];
export class Sound{
  constructor(){ this.b={}; this.on=true; this.vol=.8; this.lv={amb:.35,chant:0}; }
  async load(progress){ this.raw={}; await Promise.all(FILES.map(async f=>{ try{ this.raw[f]=await (await fetch(`assets/snd/${f}.mp3`)).arrayBuffer(); }catch(e){} progress?.(); })); }
  start(){ if(this.ctx&&this.ctx.state!=='running')this.ctx.resume?.(); return this.ready??=this.open(); }
  async open(){ // only from a user gesture
    const A=window.AudioContext||window.webkitAudioContext; if(!A)return; try{ this.ctx=new A(); }catch(e){ return; }
    const c=this.ctx; this.out=c.createGain(); this.out.gain.value=this.on?this.vol:0; const k=c.createDynamicsCompressor(); k.threshold.value=-14; k.ratio.value=4; this.out.connect(k); k.connect(c.destination); c.resume?.().catch?.(()=>{});
    await Promise.all(FILES.map(async f=>{ if(this.raw[f])try{ this.b[f]=await c.decodeAudioData(this.raw[f].slice(0)); }catch(e){} })); this.loop('amb',18); this.loop('chant',144/15.6); this.raw={}; this.done=true; }
  loop(n,T){ if(!this.b[n])return; const c=this.ctx,s=c.createBufferSource(),g=c.createGain(); s.buffer=this.b[n]; s.loop=true; s.loopStart=.08; s.loopEnd=Math.min(this.b[n].duration-.01,.08+T); g.gain.value=0; s.connect(g); g.connect(this.out); s.start(0,.08); this['g_'+n]=g; g.gain.setTargetAtTime(this.lv[n],c.currentTime,.8); }
  level(n,v,tc=.7){ this.lv[n]=v; const g=this['g_'+n]; if(g)g.gain.setTargetAtTime(v,this.ctx.currentTime,tc); }
  play(n,v=1,rate=1,pan=0,delay=0){ if(this.ready&&!this.done){ this.ready.then(()=>this.done&&this.play(n,v,rate,pan,delay)); return; } if(!this.ctx||!this.b[n]||!this.on)return; const c=this.ctx,s=c.createBufferSource(),g=c.createGain(); s.buffer=this.b[n]; s.playbackRate.value=rate; g.gain.value=v; let t=g; if(c.createStereoPanner){t=c.createStereoPanner();t.pan.value=Math.max(-1,Math.min(1,pan));g.connect(t)} s.connect(g); t.connect(this.out); s.start(c.currentTime+delay); return s; }
  whistle(kind='short'){ if(kind==='short')this.play('whistle',.8); if(kind==='tap')this.play('whistle',.6,1.03); if(kind==='end')[0,.75,1.5].forEach((d,i)=>this.play('whistle',.8,i===2?.94:1,0,d)); }
  mute(m){ this.on=!m; if(this.out)this.out.gain.setTargetAtTime(m?0:this.vol,this.ctx.currentTime,.05); }
  duck(k){ if(this.out&&this.on)this.out.gain.setTargetAtTime(this.vol*k,this.ctx.currentTime,.25); }
}
