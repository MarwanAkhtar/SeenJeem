// Clubs, fixtures and the pool of incidents each fixture draws from. All clubs, sponsors and players are invented.
const NUM=[1,2,4,5,3,6,8,10,7,9,11];
const team=(id,name,kit,gk,ink,edge,c,names,heads)=>({id,name,kit,gk,ink,edge,c,players:names.split(' ').map((n,i)=>({name:n,num:NUM[i],head:heads[i],scale:[1.03,1,1.02,1.03,.99,1,.985,.98,.985,1.01,.98][i],boot:[[1,1,1],[.25,.25,.27],[1,.35,.2],[1,1,1],[.95,1,.3],[1,1,1],[.3,.55,1],[1,1,1],[.2,.2,.22],[1,.5,.65],[1,1,1]][(i*3+names.length)%11]}))});
export const TEAMS={
 falcons:team('falcons','الصقور','falcons','gk2','#ffffff',null,'#0c7a3c','وليد راكان ثامر كمارا بدر نواف يزيد سالم هتان ماجد زياد',[4,1,7,3,9,2,10,11,5,8,0]),
 storm:team('storm','العاصفة','storm','gk1','#ffffff',null,'#1440b4','جاسم طلال أوكور مشعل فهيد عناد ريان لوكا تركي دياكو باسل',[12,2,6,9,1,8,5,11,7,3,10]),
 palms:team('palms','النخيل','palms','gk1','#14234e',null,'#f2c40f','حمود عايض سعد جابر مرزوق فلاح غانم عمر شاهين يوسف أنس',[8,9,4,1,7,12,2,10,5,11,3]),
 lions:team('lions','الأسود','lions','gk1','#ffffff','#141414','#c0121f','نايف مامو صقر بندر رائد كوستا حسام إياد سيف عبود نوح',[7,3,5,9,4,11,1,2,8,6,10]),
 knights:team('knights','الفرسان','knights','gk2','#15171b',null,'#f1f2f3','عادل حاتم منصور إيفان داود قاسم رامي كريم أمير لؤي زين',[10,5,1,11,12,8,4,9,2,7,0]),
 waves:team('waves','الموج','waves','gk2','#0c2340',null,'#62b5e8','خليفة سلطان عيسى راشد مبارك نادر حارث عمار بلال جواد سامي',[9,4,12,2,10,1,7,5,3,8,11]),
 castle:team('castle','القلعة','castle','gk1','#d9ae4a',null,'#6d0f2a','ضاري مساعد فرج تيو سلمان عقاب هادي ناجي وائل بوبا كنان',[2,8,3,11,5,7,9,4,1,6,12]),
 volcano:team('volcano','البركان','volcano','gk2','#111111',null,'#ee6410','مهند حازم أداما شادي جلال رعد عصام ميرو أكرم زاهر تيم',[1,12,6,10,9,4,2,11,8,5,0]),
};
export const MATCHES=[
 {id:'m1',league:'دوري الحواري',home:'palms',away:'waves',mood:'day',ref:'refb',n:7,lv:1,time:22,var:0,note:'بداية هادية بدون فار'},
 {id:'m2',league:'دوري الدرجة الأولى',home:'knights',away:'castle',mood:'dusk',ref:'refy',n:8,lv:2,time:18,var:0,note:'لاعبين يحبون التمثيل'},
 {id:'m3',league:'دوري النخبة',home:'falcons',away:'storm',mood:'night',ref:'refy',n:8,lv:2,time:16,var:2,note:'أول مباراة لك مع الفار'},
 {id:'m4',league:'نصف نهائي الكأس',home:'lions',away:'knights',mood:'day',ref:'refc',n:9,lv:3,time:14,var:2,note:'التحامات قوية وأعصاب مشدودة'},
 {id:'m5',league:'نهائي الكأس',home:'storm',away:'volcano',mood:'night',ref:'refy',n:10,lv:3,time:12,var:2,note:'كل قرار بشبر'},
];
const P=(lv,f,v,o={},w=1)=>({lv,f,v,o,w});
export const POOL=[
 P(1,'tackle','clean'),P(1,'tackle','clean',{box:1}),P(1,'tackle','careless',{},1.4),P(1,'tackle','careless',{box:1},1.3),P(1,'hand','wide',{},1.3),P(1,'hand','close'),P(1,'touch','gk'),P(1,'touch','def'),P(1,'touch','none'),P(1,'offside','off',{wide:1}),P(1,'offside','on',{wide:1}),P(1,'corner','fair',{},.7),P(1,'brawl','shove'),P(1,'air','fair',{},.8),P(1,'adv','careless'),P(1,'back','kick'),P(1,'dogso','red'),P(1,'pen','goal',{},.6),
 P(2,'tackle','reckless',{},1.3),P(2,'tackle','dive'),P(2,'tackle','dive',{box:1},1.3),P(2,'hand','chest'),P(2,'hand','outside'),P(2,'touch','mate'),P(2,'offside','off'),P(2,'offside','on'),P(2,'line','in'),P(2,'line','out'),P(2,'air','elbow'),P(2,'air','push'),P(2,'corner','hold'),P(2,'corner','push'),P(2,'gkone','ball'),P(2,'gkone','foul',{},1.2),P(2,'pen','early'),P(2,'pen','save',{},.7),P(2,'back','head',{},.8),P(2,'gk8','slow'),P(2,'gk8','ok',{},.6),P(2,'dogso','cover'),
 P(3,'tackle','careless',{edge:1},1.4),P(3,'tackle','sfp',{},1.4),P(3,'tackle','reckless',{box:1}),P(3,'dogso','box'),P(3,'offside','off',{tight:1},1.3),P(3,'offside','on',{tight:1},1.3),P(3,'offside','passive'),P(3,'offside','fromdef'),P(3,'handgoal','arm',{},1.2),P(3,'handgoal','chest'),P(3,'brawl','headbutt',{},1.2),P(3,'brawl','fake'),P(3,'pen','rebound'),P(3,'pen','double'),P(3,'pen','feint'),P(3,'gkone','dive',{},1.2),P(3,'adv','reckless',{},1.2),P(3,'back','deflect',{},.8),P(3,'air','elbow',{box:1}),P(3,'air','push',{box:1}),
];
export function draw(m,rand){ // no family twice in a row, all families spread out, harder ones favoured later
  const out=[],used={}; const pool=POOL.filter(p=>p.lv<=m.lv&&(m.var||!(p.f==='offside'&&p.o.tight))); for(let i=0;i<m.n;i++){ const prog=i/m.n; const c=pool.map(p=>{ let w=p.w*(p.lv===m.lv?2.1:p.lv===m.lv-1?1:.45); w*=[1,.10,.012][used[p.f]||0]??0; if(out.at(-1)?.f===p.f)w=0; if(used[p.f+p.v])w*=.05; if(i===0&&(p.lv>1&&m.lv<3||/adv|pen|gk8/.test(p.f)))w=0; if(p.f==='pen'&&i<2)w=0; return w; }); let t=rand()*c.reduce((a,b)=>a+b,0),k=0; while(k<c.length-1&&(t-=c[k])>0)k++; const p=pool[k]; used[p.f]=(used[p.f]||0)+1; used[p.f+p.v]=1; out.push({f:p.f,v:p.v,...p.o}); } return out; }
export const HEADLINES=[
 [9.2,['«ما عليه كلام»: حكم المباراة يخرج بتصفيق الجمهورين','المدربين اتفقوا على شي لأول مرة: الحكم كان نجم اللقاء']],
 [8,['حكم واثق يدير المباراة بهدوء ويقفل باب الجدل','المحللين دوروا على غلطة وتعبوا']],
 [6.8,['أداء جيد وقرارين يحتاجون جلسة شاي طويلة','الحكم عدّى المباراة على خير، والبرامج لقت لها موضوع']],
 [5.5,['جدل تحكيمي: رئيس النادي يطلب المايك قبل ما يبدأ المؤتمر','الجمهور يطلب من الحكم يغير نظارته']],
 [0,['ليلة صعبة: الحكم طلع من البوابة الخلفية','لجنة الحكام: «بنراجع الأداء» والجمهور: «راجعوا كل شي»']],
];
