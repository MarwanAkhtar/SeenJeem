// The keeper's memory. Eight small predictors each guess where the next penalty goes; whichever has been
// right lately gets the loudest voice (multiplicative weights with a fixed share). No tricks: it never sees the aim.
import { clamp, sm } from './flight.js';
export const COL=z=>z<-1.12?0:z>1.12?2:1, ROW=y=>y>1.18?1:0, ZONE=(z,y)=>COL(z)+3*ROW(y);
const PRIOR=[.25,.09,.22,.17,.08,.19]; const PEN=[2.6];
const norm=a=>{const s=a.reduce((x,y)=>x+y,0);return a.map(v=>v/s)};
const N=6, KEY='pk11.brain.v1';
const EXPERTS=['prior','freq','recent','last','last2','after','moment','versus','far'];
const SAY_COL=['يسارك','النص','يمينك'], SAY_ROW=['تحت','فوق'];
export const zoneName=z=>z%3===1?(z<3?'النص على الأرض':'النص فوق'):`${SAY_COL[z%3]} ${SAY_ROW[z/3|0]}`;
export const colName=c=>SAY_COL[c];

export class Brain{
  constructor(store){ this.store=store; this.clear(); this.load(); }
  clear(){ this.h=[]; this.w=EXPERTS.map((e,i)=>i===0?3:1); this.w=norm(this.w); this.seen=0; this.stut=[]; this.right=[]; this.pre=null; }
  wipe(){ this.clear(); this.save(); }
  load(){ try{ const s=JSON.parse(this.store?.getItem(KEY)||'null'); if(s&&Array.isArray(s.h)&&s.w?.length===EXPERTS.length)Object.assign(this,{h:s.h,w:s.w,seen:s.seen||s.h.length,stut:s.stut||[],right:s.right||[]}); }catch(e){} }
  save(){ try{ this.store?.setItem(KEY,JSON.stringify({h:this.h,w:this.w,seen:this.seen,stut:this.stut,right:this.right})); }catch(e){} }
  // one expert's distribution over the six zones: weighted counts on top of a prior
  dist(e,ctx){ const h=this.h,n=h.length,c=PRIOR.map(p=>p*PEN[0]); const add=(z,w)=>{c[z]+=w;c[(z+3)%6]+=w*.12}; const L=h[n-1],M=h[n-2];
    if(e==='prior')return[...PRIOR];
    if(e==='far'){ if(L){ const k=L.z%3; for(let z=0;z<N;z++)c[z]*=z%3===k?.35:1.35; let sw=0,al=0; for(let i=Math.max(1,n-14);i<n;i++){al++;if(h[i].z%3!==h[i-1].z%3)sw++} if(al>2){const p=(sw+.6)/(al+1.2);for(let z=0;z<N;z++)c[z]=PRIOR[z]*(z%3===k?(1-p)*2.2:p*1.1)} } return norm(c); }
    for(let i=0;i<n;i++){ const s=h[i],age=n-1-i; let w=0;
      if(e==='freq')w=.93**age; else if(e==='recent')w=1.5*.66**age;
      else if(e==='last')w=i>0&&L&&h[i-1].z%3===L.z%3?1.5*.95**age:0;
      else if(e==='last2')w=i>1&&M&&h[i-1].z%3===L.z%3&&h[i-2].z%3===M.z%3?2.1*.96**age:0;
      else if(e==='after')w=i>0&&L&&h[i-1].r===L.r&&(h[i-1].z%3===L.z%3)?1.6*.95**age:i>0&&L&&h[i-1].r===L.r?.4*.95**age:0;
      else if(e==='moment')w=s.m===ctx.m?1.3*.95**age:0;
      else if(e==='versus')w=i>0&&L&&h[i-1].k===L.k?1.3*.94**age:0;
      if(w>0)add(s.z,w); }
    return norm(c); }
  // what does the keeper expect next? ctx.m: 'calm' | 'must' | 'win'
  predict(ctx){ const D=EXPERTS.map(e=>this.dist(e,ctx)),p=Array(N).fill(0); D.forEach((d,i)=>d.forEach((v,z)=>p[z]+=v*this.w[i])); this.pre={D,p,ctx}; const cols=[0,1,2].map(c=>p[c]+p[c+3]); const best=cols.indexOf(Math.max(...cols)); return{zones:p,cols,best,conf:cols[best],high:[0,1,2].map(c=>p[c+3]/(p[c]+p[c+3]))}; }
  // shot: {z,y (goal line), res:'goal'|'save'|'miss', keeper: column the keeper went to, stutter, bit}
  learn(shot,ctx){ const z=ZONE(clamp(shot.z,-3.6,3.6),clamp(shot.y,0,2.4)); if(!this.pre)this.predict(ctx); const {D,p}=this.pre; const cols=[0,1,2].map(c=>p[c]+p[c+3]),hit=cols.indexOf(Math.max(...cols))===z%3; this.right.push(hit?1:0); if(this.right.length>30)this.right.shift();
    this.w=norm(this.w.map((w,i)=>{const d=D[i],col=d[z%3]+d[z%3+3];return w*Math.pow(col*.75+d[z]*.25*3,1.15)})); const share=.045; this.w=this.w.map(w=>w*(1-share)+share/this.w.length);
    this.h.push({z,x:+clamp(shot.z,-3.66,3.66).toFixed(2),y:+clamp(shot.y,0,2.44).toFixed(2),r:shot.res==='goal'?1:0,m:ctx.m,k:shot.keeper??1}); if(this.h.length>90)this.h.shift(); this.seen++; if(shot.stutter)this.stut.push(shot.bit?1:0); if(this.stut.length>12)this.stut.shift(); this.pre=null; this.save(); return hit; }
  spot(c){ let s=0,w=0; this.h.forEach((q,i)=>{if(q.z%3===c){const k=.9**(this.h.length-i);s+=Math.abs(q.x)*k;w+=k}}); return c===1?0:(c===0?-1:1)*(s+2.75*1.2)/(w+1.2); }
  bite(){ return .72*Math.pow(.62,this.stut.length); } // how likely a stutter still fools it
  accuracy(n=12){ const r=this.right.slice(-n); return r.length?r.reduce((a,b)=>a+b,0)/r.length:0; }
  lead(){ let b=0; this.w.forEach((w,i)=>{if(w>this.w[b])b=i}); return EXPERTS[b]; }
  // one true sentence about what it has picked up
  insight(){ const n=this.h.length,h=this.h,L=h[n-1]; if(n<3)return n?'ما عندي عنك شي كافي، بس قاعد أكتب.':'أول مرة أشوفك. أعطني كم ركلة وبعرفك.';
    const cnt=[0,1,2].map(c=>h.slice(-12).filter(q=>q.z%3===c).length),m=Math.min(12,n),top=cnt.indexOf(Math.max(...cnt)),hi=h.slice(-12).filter(q=>q.z>2).length; const pct=x=>`${x} من آخر ${m}`; const lead=this.lead();
    const next=(f)=>{const c=[0,0,0];for(let i=1;i<n;i++)if(f(h[i-1],i))c[h[i].z%3]++;const t=c[0]+c[1]+c[2];const b=c.indexOf(Math.max(...c));return t>=2&&c[b]/t>=.6?{b,t,c:c[b]}:null};
    if(cnt[top]/m>=.6)return`${pct(cnt[top])} رحت ${SAY_COL[top]}. ${top===1?'النص صار مكاني.':'هذي زاويتك المفضلة وأنا عارفها.'}`;
    if(lead==='after'||lead==='versus'){ const a=next(q=>q.r===L.r&&q.z%3===L.z%3); if(a)return`بعد ما ${L.r?'تسجل':'تضيّع'} من ${SAY_COL[L.z%3]}، تروح ${SAY_COL[a.b]}. لاحظتها ${a.c} مرات.`; const b=next(q=>!q.r); if(b)return`إذا ضيّعت، الركلة اللي بعدها غالبًا ${SAY_COL[b.b]}.`; }
    if(lead==='last'||lead==='last2'||lead==='far'){ let sw=0,t=0;for(let i=Math.max(1,n-10);i<n;i++){t++;if(h[i].z%3!==h[i-1].z%3)sw++} if(sw/t>=.75)return'ما تكرر نفس الزاوية مرتين ورا بعض. حتى هذي عادة.'; if(sw/t<=.3)return'إذا مشت معك زاوية تكررها. بستناك فيها.'; const a=next(q=>q.z%3===L.z%3); if(a)return`بعد ${SAY_COL[L.z%3]} تجي ${SAY_COL[a.b]}. حفظت ترتيبك.`; }
    if(hi/m>=.7)return`${pct(hi)} رفعت الكورة. بقفز لك فوق.`; if(hi/m<=.2)return'أغلب تسديداتك على الأرض. بنزل لك بدري.';
    if(this.stut.length>=3)return'حركة التمويه حقتك صارت معروفة عندي.';
    return this.accuracy()<.4?'صعب أتوقعك إلى الآن. كمّل كذا وبتعبني.':`غالبًا بين ${SAY_COL[top]} و${SAY_COL[cnt.indexOf([...cnt].sort((a,b)=>b-a)[1])]}. قربت أفهمك.`; }
}

// Turns an expectation into a decision and drives the keeper's body.
export class Mind{
  constructor(brain,keeper,rand=Math.random){ this.b=brain; this.k=keeper; this.r=rand; this.set({}); }
  // react: seconds to read the ball, quick: dive speed, dare: how willing to gamble early, reach: late hand correction
  set(o){ Object.assign(this,{react:.12,quick:1,dare:.55,reach:1,grip:19,adapt:.5},o); this.k.reach=this.reach; this.k.grip=this.grip; }
  prepare(ctx){ const e=this.b.predict(ctx),r=this.r; this.e=e; const c=e.cols, known=clamp(this.b.h.length/7,0,1); const sure=sm((e.conf-.40)/.34)*known; let p=c.map(v=>Math.pow(v,1.25+1.5*sure)); const s=p[0]+p[1]+p[2]; p=p.map(v=>v/s);
    const x=r(); let col=x<p[0]?0:x<p[0]+p[1]?1:2; const gamble=r()<clamp(this.dare+.42*sure,0,.90); const hi=e.high[col],high=r()<clamp((hi-.5)*(1.4+sure)+.5,.04,.96); this.plan={mode:gamble?'guess':'read',col,sure,z:this.b.spot(col)+(r()-.5)*.35,y:high?1.62+r()*.3:.42+r()*.35,high,lead:0,done:false,bit:false}; const P=this.plan; if(col===1&&gamble){P.z=(r()-.5)*.5;P.y=high?1.75:.7}
    this.k.tz=clamp((sure>.3?(col-1)*.22*sure:0)+(r()-.5)*.12,-.3,.3); P.slack=(r()-.5)*.07; return P; }
  stutter(){ const P=this.plan; if(!P||P.done)return false; if(P.mode==='guess'&&this.r()<this.b.bite()){ P.bit=true; P.at=.12+this.r()*.1; return true; } return false; }
  // eta: seconds until the strike (<=0 once struck, counting up as -time since)
  update(dt,eta,ball,arrive){ const P=this.plan,k=this.k; if(!P||P.done&&!P.watch)return; k.alert=clamp(k.alert+dt*1.6,0,1);
    if(P.bit&&!P.done){ P.at-=dt; if(P.at<=0){ k.go(P.z,P.y,this.quick); P.done=true; P.watch=false; return; } }
    if(!P.done&&P.mode==='guess'){ const T=P.col===1?.30:.30+Math.abs(P.z)*.112; const lead=clamp(T/this.quick-.44+.05*P.sure+P.slack,-.02,.30); if(eta<=lead){ if(P.col===1&&!P.sure){P.mode='read';P.late=.02} else { k.go(P.z,P.y,this.quick); P.done=true; P.watch=true; P.guess=true; } } }
    if(!P.done&&eta<=0&&-eta>=this.react+(P.late||0)&&ball.live){ const a=arrive(); if(a){ const err=.16,wrong=this.r()<.14; /* read off the hips: early, but not always right */ k.go(clamp((wrong?-a.z:a.z)+(this.r()-.5)*err*3,-3.6,3.6),clamp(a.y+(this.r()-.5)*err,.15,2.5),this.quick); P.done=true; P.watch=!wrong; P.read=true; } }
    if(P.done&&P.watch&&eta<=0&&ball.live&&-eta>.12){ const a=arrive(); if(a&&-eta>.15)k.adapt(a.z,a.y,this.adapt); if(a)k.track({live:true,p:ball.p,at:[a.x,a.y,a.z]},()=>a.t); if(ball.p[0]>GXK)P.watch=false; } }
}
const GXK=52.4;
