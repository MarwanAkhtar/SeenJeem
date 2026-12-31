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
 {id:'m6',league:'ديربي المدينة',home:'falcons',away:'lions',mood:'dusk',ref:'refy',n:9,lv:4,time:12,var:2,note:'التحامات ومشادات من أول دقيقة',bias:{tackle:1.8,brawl:2.4,air:1.6}},
 {id:'m7',league:'كأس السوبر',home:'castle',away:'storm',mood:'night',ref:'refy',n:9,lv:4,time:12,var:2,note:'أهداف على الحافة وتسلل بالسنتي',bias:{offside:2.2,line:2,hand:1.6}},
 {id:'m8',league:'نصف نهائي أبطال القارة',home:'palms',away:'volcano',mood:'day',ref:'refb',n:10,lv:4,time:11,var:2,note:'كل شي يصير داخل المنطقة',bias:{pen:2,gkone:2,dogso:1.8,corner:1.8,gk:1.6}},
 {id:'m9',league:'النهائي القاري',home:'knights',away:'falcons',mood:'night',ref:'refy',n:10,lv:4,time:11,var:2,so:1,note:'تعادل، وبعده ركلات الترجيح'},
];
// other jobs in refereeing, each a short game of its own
export const GAMES=[
 {k:'flag',n:'حكم الراية',d:'اركض على الخط مع آخر مدافع، وارفع الراية على المتسلل بس.',img:'assets/img/g-flag.webp'},
 {k:'var',n:'غرفة الفار',d:'الحكم أعلن قراره. ست حالات، وأنت تثبتها أو تصححها قبل ما ينتهي الوقت.',img:'assets/img/g-var.webp'},
 {k:'pens',n:'ركلات الترجيح',d:'هدف، ضاعت، ولا تُعاد؟ قراراتك هي اللي تحدد البطل.',img:'assets/img/g-pens.webp'},
 {k:'rush',n:'تحدي السرعة',d:'لقطة وقرار بثواني. ثلاث غلطات وتطلع.',img:'assets/img/g-rush.webp'},
];
// the penalty shoot-out has its own outcomes: nothing is played on after the kick
const so=(call,title,why,law='المادة 10: ركلات الترجيح')=>({call,title,why,law});
export const SO={
 goal:so('goal','ركلة صحيحة','قدم الحارس على الخط، والمسدد لمسها مرة وحدة، والكرة دخلت.'),
 save:so('miss','تصدي صحيح','جزء من قدم الحارس كان على الخط لحظة التسديد. الركلة ضاعت.'),
 wide:so('miss','طلعت برا','الحارس على خطه، والكرة مرت برا القائم. الركلة ضاعت.'),
 early:so('retake','الحارس تقدم وصدها','ترك الخط بقدميه الثنتين قبل التسديد ثم صدها. تُعاد الركلة، والحارس ينبَّه أول مرة وينذر إذا كررها.'),
 earlygoal:so('goal','الحارس تقدم والكرة دخلت','مخالفة الحارس ما تضر المسدد. الكرة دخلت، فالهدف صحيح.'),
 earlywide:so('miss','تقدم الحارس وطلعت برا','الحارس تقدم لكنه ما لمس الكرة. ما تُعاد إلا إذا أثر بوضوح على المسدد.'),
 barin:so('goal','ضربت العارضة وعبرت','نزلت بكاملها ورا الخط ثم ارتدت لبرا. عبورها يكفي.'),
 barout:so('miss','نزلت على الخط','جزء من الكرة بقى فوق الخط، فما عبرت بالكامل. الركلة ضاعت.'),
 backin:so('goal','القائم ثم ظهر الحارس','الكرة لسا تتحرك من نفس الركلة، والمسدد ما لمسها مرة ثانية. هدف.'),
 double:so('retake','لمستين من غير قصد','زلق المسدد ولمسها بقدميه الثنتين ودخلت. بدون قصد ودخلت: تُعاد الركلة.'),
 feint:so('void','خداع ممنوع','وقف تماماً بعد نهاية ركضته ثم سدد. الركلة تنحسب ضايعة والمسدد ياخذ إنذار.'),
};
// lv = how far into the career it appears, w = how often, trap = only makes sense once the easy tells are gone, k = easy to read
const P=(lv,f,v,o={},w=1)=>({lv,f,v,o,w}), X=(lv,f,v,o={},w=1)=>({lv,f,v,o,w,trap:1});
export const POOL=[
 P(1,'tackle','clean',{},1.2),P(1,'tackle','clean',{box:1},1.2),P(1,'tackle','careless',{},1.1),P(1,'tackle','careless',{box:1},1.1),P(1,'hand','wide',{},1.1),P(1,'hand','close',{},1.1),P(1,'touch','gk'),P(1,'touch','def'),P(1,'touch','none'),P(1,'offside','off',{wide:1}),P(1,'offside','on',{wide:1}),P(1,'corner','fair',{},.8),P(1,'brawl','shove'),P(1,'air','fair',{},1.1),P(1,'adv','careless'),P(1,'back','kick'),P(1,'dogso','red'),P(1,'pen','goal',{},.5),
 P(2,'tackle','reckless',{},1.2),P(2,'tackle','dive'),P(2,'tackle','dive',{box:1},1.3),P(2,'hand','chest'),P(2,'hand','outside'),P(2,'touch','mate'),P(2,'offside','off'),P(2,'offside','on'),P(2,'line','in'),P(2,'line','out'),P(2,'air','elbow'),P(2,'air','push'),P(2,'corner','hold'),P(2,'corner','push'),P(2,'gkone','ball',{},1.2),P(2,'gkone','foul',{},1.2),P(2,'pen','early'),P(2,'pen','save',{},.8),P(2,'back','head',{},.6),P(2,'gk8','slow'),P(2,'gk8','ok',{},.8),P(2,'dogso','cover'),
 P(3,'tackle','careless',{edge:1},1.3),P(3,'tackle','sfp',{},1.2),P(3,'tackle','reckless',{box:1}),P(3,'dogso','box'),P(3,'offside','off',{tight:1},1.3),P(3,'offside','on',{tight:1},1.3),P(3,'offside','passive'),P(3,'offside','fromdef'),P(3,'handgoal','arm',{},1.1),P(3,'handgoal','chest',{},1.1),P(3,'brawl','headbutt',{},1.1),P(3,'brawl','fake'),P(3,'pen','rebound'),P(3,'pen','double',{},.8),P(3,'pen','feint',{},.8),P(3,'gkone','dive',{},1.2),P(3,'adv','reckless',{},1.1),P(3,'back','deflect',{},.8),P(3,'air','elbow',{box:1},.8),P(3,'air','push',{box:1},.8),
 X(1,'tackle','late',{},1.4),X(2,'tackle','late',{box:1},1.4),X(2,'tackle','through',{},1.2),X(2,'tackle','careless',{edge:2},1.4),X(2,'tackle','last',{},1.1),X(2,'tackle','last',{box:1},1.1),
 X(1,'hand','shoulder',{},1.3),X(2,'hand','support',{},1.1),X(2,'hand','wide',{edge:1},1.2),X(2,'handgoal','mate',{},1.2),X(2,'screen','block',{},1.2),X(2,'screen','clear',{},1.2),X(2,'square','on',{},1.2),X(2,'square','off',{},1.2),X(2,'offside','deflect',{},1.2),
 X(1,'touch','defmate'),X(1,'touch','matedef'),X(2,'air','tool',{},1.3),X(1,'corner','mutual',{},1.2),X(2,'corner','nopush',{},1.2),X(1,'back','slice'),X(1,'back','chest',{},.6),X(2,'dogso','away',{},1.2),X(1,'adv','nochance',{},1.2),
 P(1,'high','fair'),P(1,'high','danger',{},1.1),P(2,'high','hit',{},1.1),P(1,'gkarea','out',{},1.1),P(1,'gkarea','in',{},1.1),P(2,'gkblock','block',{},1.1),P(2,'gkblock','steal',{},1.1),P(2,'idgoal','direct',{},1.2),P(2,'idgoal','touch',{},1.2),P(2,'idgoal','tap',{},.7),P(2,'offside','off',{step:1}),P(2,'offside','on',{step:1}),P(2,'pen','barin',{},.8),P(2,'pen','barout',{},.8),P(2,'pen','backin',{},.8),
 X(2,'pen','earlygoal'),X(2,'pen','earlywide',{},.8),X(2,'pen','encgoal'),X(2,'pen','rebok'),
];
// three levels: how fine the margins are, how long you may think, how much help you get
export const LEVELS=[
 {k:1,n:'سهل',d:'مخالفات واضحة ووقت مريح',h:()=>0,time:1.1,zoom:28,flag:1,varFalse:0},
 {k:2,n:'صعب',d:'فروق بسيطة ومواقف تخدعك',h:m=>m.id==='m5'?1:[.55,.55,.72,.88,1][m.lv]??.85,time:.8,zoom:40,flag:.70,varFalse:.3},
 {k:3,n:'نخبة',d:'كل قرار بالسنتي، بدون مساعدة',h:()=>1,time:.55,zoom:50,flag:.55,varFalse:.4},
];
export const level=k=>LEVELS.find(l=>l.k===k)||LEVELS[1];
export function draw(m,rand){ // no family twice in a row, all families spread out, harder ones favoured later
  const hard=(m.h||0)>.4, top=Math.min(m.lv,3), reach=m.lv+(hard?1:0), fam=f=>({screen:'offside',square:'offside',handgoal:'hand',high:'air',gkarea:'gk',gkblock:'gk',back:'gk',gk8:'gk',idgoal:'line'})[f]||f; const out=[],used={}; const pool=POOL.filter(p=>p.lv<=reach&&(hard||!p.trap)&&!(hard&&p.o.wide&&m.lv>1)&&(m.var||!(p.f==='offside'&&p.o.tight||p.f==='square'))); for(let i=0;i<m.n;i++){ const prog=i/m.n; const c=pool.map(p=>{ const F=fam(p.f); let w=p.w*(p.trap?2.2:p.lv>=top?2.1:p.lv===top-1?1:.45)*(m.bias?.[F]||1); w*=(m.bias?.[F]?[1,.4,.12]:[1,.14,.02])[used[F]||0]??0; if(out.length&&fam(out.at(-1).f)===F)w=0; if(used[p.f+p.v])w*=.05; if(i===0&&(p.lv>1&&m.lv<3&&!hard||/adv|pen|gk8/.test(p.f)))w=0; if(p.f==='pen'&&i<2)w=0; return w; }); let t=rand()*c.reduce((a,b)=>a+b,0),k=0; while(k<c.length-1&&(t-=c[k])>0)k++; const p=pool[k]; used[fam(p.f)]=(used[fam(p.f)]||0)+1; used[p.f+p.v]=1; out.push({f:p.f,v:p.v,...p.o}); } return out; }
export const HEADLINES=[
 [9.2,['«ما عليه كلام»: حكم المباراة يخرج بتصفيق الجمهورين','المدربين اتفقوا على شي لأول مرة: الحكم كان نجم اللقاء']],
 [8,['حكم واثق يدير المباراة بهدوء ويقفل باب الجدل','المحللين دوروا على غلطة وتعبوا']],
 [6.8,['أداء جيد وقرارين يحتاجون جلسة شاي طويلة','الحكم عدّى المباراة على خير، والبرامج لقت لها موضوع']],
 [5.5,['جدل تحكيمي: رئيس النادي يطلب المايك قبل ما يبدأ المؤتمر','الجمهور يطلب من الحكم يغير نظارته']],
 [0,['ليلة صعبة: الحكم طلع من البوابة الخلفية','لجنة الحكام: «بنراجع الأداء» والجمهور: «راجعوا كل شي»']],
];
