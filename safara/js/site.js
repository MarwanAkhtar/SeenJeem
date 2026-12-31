// The website around the game: hero, how to play, fixtures, training categories, questions and footer.
import { TEAMS, MATCHES, GAMES, POOL, LEVELS, level } from './data.js?v=d323dc2c';

export const LINK='https://marwanakhtar.github.io/SeenJeem/safara/';
export const CATS=[
  {k:'tackle', f:['tackle'],               n:'التدخلات والتمثيل', d:'نظيف، متهور، ولا يمثّل عليك؟'},
  {k:'offside',f:['offside','screen','square'], n:'التسلل',       d:'الراية ارتفعت. توافق مساعدك؟'},
  {k:'hand',   f:['hand','handgoal'],      n:'لمسة اليد',         d:'ذراع أو كتف؟ وداخل المنطقة؟'},
  {k:'pen',    f:['pen'],                  n:'ركلات الجزاء',      d:'راقب قدم الحارس وارتداد الكرة'},
  {k:'line',   f:['line','touch','idgoal'], n:'خط المرمى',        d:'عبرت كلها؟ وآخر لمسة لمين؟'},
  {k:'dogso',  f:['dogso','gkone','adv'],  n:'الفرصة المحققة',    d:'إنذار، طرد، ولا تتيح الفرصة؟'},
  {k:'air',    f:['air','corner','high'],  n:'الكرات العالية',    d:'كوع، دفعة، ورجل مرفوعة عند الراس'},
  {k:'gk',     f:['back','gk8','gkarea','gkblock'], n:'الحارس',    d:'مسكها برا منطقته؟ وأحد أعاقه؟'},
  {k:'brawl',  f:['brawl'],                n:'المشادات',          d:'نطحة، دفعة، أو تمثيل خلف الكرة'},
];
// five incidents of one kind, never the same case twice in a row
export function drill(key,rand=Math.random,hard=false){
  const cat=CATS.find(c=>c.k===key), pool=POOL.filter(p=>cat.f.includes(p.f)&&(hard?!p.o.wide:!p.trap)); const out=[]; let bag=[];
  while(out.length<5){ if(!bag.length)bag=pool.map(p=>[rand(),p]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]); const p=bag.pop(); const last=out.at(-1); if(last&&last.f===p.f&&last.v===p.v)continue; out.push({f:p.f,v:p.v,...p.o}); }
  return out; }

const CASES=new Set(POOL.map(p=>p.f+p.v)).size;
const STEPS=[
  ['s-run','اركض مع اللعب','كل ما كنت أقرب وزاويتك أوضح، زادت نقاط التمركز. إذا وقفت، الحكم يركض لوحده لمكان مناسب.'],
  ['s-whistle','صفّر على الصح','شفت مخالفة؟ صفّر. ما فيه شي؟ خل اللعب يكمل. مو كل سقوط خطأ.'],
  ['s-card','أعلن قرارك','ركلة حرة أو جزاء أو تسلل، وبطاقة إذا تستاهل. الوقت يمشي والجمهور ينتظر.'],
  ['s-var','راجع الفار','في المباريات الكبيرة شف اللقطة بالبطيء من عدة كاميرات. في التسلل وقّف على لحظة التمريرة وارسم الخط.'],
];
const KEYS=[
  ['التحرك','الأسهم أو WASD','الدائرة على اليسار'],
  ['الصافرة','زر المسافة','الزر الأصفر'],
  ['إتاحة الفرصة','E','زر فرصة'],
  ['لف الكاميرا','اسحب بالماوس','اسحب على الشاشة'],
];
const FAQ=[
  ['وش أدوار التحكيم الثانية؟','في حكم الراية تركض على الخط وترفع الراية على التسلل. في غرفة الفار تراجع قرارات حكم ثاني وتصحح الغلط. في ركلات الترجيح تحسم كل ركلة. وفي تحدي السرعة تجاوب بثواني لين تغلط ثلاث مرات.'],
  ['وش الفرق بين المستويات؟','في السهل المخالفة واضحة. في الصعب الفروق بسيطة واللاعبين كلهم يعترضون بنفس الطريقة. في النخبة كل شي بالسنتي، والوقت أقصر، والمساعد يغلط أكثر.'],
  ['أحتاج أحمّل شي؟','لا. اللعبة تفتح من المتصفح على الكمبيوتر والجوال. أول مرة تاخذ وقت أطول شوي لين يجهز الملعب واللاعبين.'],
  ['متى أقدر أستخدم الفار؟','من دوري النخبة وفوق، وفي المباراة السريعة والتدريب. معك مراجعتين بطلبك، وغرفة الفار ممكن توقفك في هدف أو جزاء أو طرد. توصيتها ما تعني إن قرارك غلط، أحياناً الصح إنك تثبت عليه.'],
  ['القوانين حقيقية؟','مبنية على قوانين اللعبة لموسم 2026/27، ومع كل قرار رقم المادة وشرحها. اللعبة للمتعة والتدريب، وليست مرجع رسمي.'],
  ['تنحفظ نتايجي؟','نعم، على نفس الجهاز ونفس المتصفح.'],
  ['الصورة تتقطع عندي','افتح الإعدادات وخل جودة الصورة خفيفة. اللعبة أيضاً تخفف الدقة لوحدها إذا حست إن الجهاز تعبان.'],
];
const LOCAL=5; // fixtures before the summit season
const dot=c=>`<i style="background:${c}"></i>`;

const lvl=dif=>`<div class="lvs"><span class="lab">صعوبة المواقف</span><div class="seg">${LEVELS.map(l=>`<button data-lv="${l.k}" class="${l.k===dif?'on':''}" aria-pressed="${l.k===dif}">${l.n}</button>`).join('')}</div><p class="lvd">${level(dif).d}</p></div>`;
export function siteHTML({IC,career,sound,dif,best={}}){
  const next=MATCHES.findIndex(m=>!(career[m.id]>=6)), nm=MATCHES[next];
  const fixture=(m,i)=>{ const H=TEAMS[m.home],A=TEAMS[m.away],open=i===0||career[MATCHES[i-1].id]>=6,best=career[m.id];
    return `<button class="fxc${i===next?' next':''}" data-i="${i}" ${open?'':'disabled'}><span class="lg">${m.league}</span>
      <span class="vs"><span>${dot(H.c)}${H.name}</span><span>${dot(A.c)}${A.name}</span></span>
      <span class="nt">${m.note}</span><span class="nt">${m.n} مواقف${m.var?' مع الفار':''}${m.so?' وركلات ترجيح':''}</span>
      <span class="rt">${best?`أفضل تقييم <b class="num">${best.toFixed(1)}</b>`:open?`${IC.whistle}ابدأ`:'يفتح بتقييم 6 في اللي قبلها'}</span></button>`; };
  return `
  <header class="nav"><button class="logo" data-go="top">صافرة</button>
    <nav aria-label="أقسام الموقع"><button data-go="how">طريقة اللعب</button><button data-go="matches">المباريات</button><button data-go="roles">أدوار ثانية</button><button data-go="train">التدريب</button><button data-go="faq">أسئلة</button></nav>
    <span class="tools"><button class="ib" data-a="snd" aria-label="الصوت">${sound?IC.snd:IC.mute}</button><button class="ib" data-a="set" aria-label="الإعدادات">${IC.gear}</button><button class="btn go sm" data-a="start">ابدأ</button></span></header>

  <section class="hero" id="top"><div>
    <h1>صافرة</h1>
    <p class="sl">أنت حكم المباراة. اركض مع اللعب، صفّر على الصح، وواجه اعتراض اللاعبين والفار والجمهور.</p>
    <div class="hm"><button class="btn go big" data-a="start">${IC.whistle}ابدأ المباراة</button><button class="btn dk big" data-go="how">طريقة اللعب</button></div>
    ${lvl(dif)}
    <p class="up">${nm?`مباراتك الجاية: ${TEAMS[nm.home].name} ضد ${TEAMS[nm.away].name}، ${nm.league}`:'خلصت كل المباريات. زر ابدأ يعطيك مباراة سريعة.'}</p></div></section>

  <section class="how2" id="how"><div class="wrap"><h2>كيف تلعب</h2>
    <ol class="steps">${STEPS.map(([i,t,d])=>`<li><img src="assets/img/${i}.webp" width="960" height="600" loading="lazy" alt=""><div><h3>${t}</h3><p>${d}</p></div></li>`).join('')}</ol>
    <table class="keys"><thead><tr><th>التحكم</th><th>كمبيوتر</th><th>جوال</th></tr></thead><tbody>${KEYS.map(r=>`<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div></section>

  <section class="mt" id="matches"><div class="wrap"><h2>من دوري الحواري إلى النهائي القاري</h2><p class="lead">تسع مباريات، وكل وحدة أصعب من اللي قبلها. جب تقييم 6 من 10 عشان تفتح الجاية.</p>
    <h3>الموسم المحلي</h3><div class="fx">${MATCHES.slice(0,LOCAL).map(fixture).join('')}</div>
    <h3>بعد الكأس</h3><div class="fx f4">${MATCHES.slice(LOCAL).map((m,i)=>fixture(m,i+LOCAL)).join('')}</div>
    <div class="qk"><p><b>مباراة سريعة</b>فريقين عشوائيين و6 مواقف متنوعة، وما تأثر على مسيرتك.</p><button class="btn go" data-a="quick">العب الحين</button></div></div></section>

  <section class="gm" id="roles"><div class="wrap"><h2>التحكيم مو صافرة وبس</h2><p class="lead">أربع ألعاب مستقلة، كلها مفتوحة من البداية وتمشي على نفس مستوى الصعوبة.</p>
    <div class="gms">${GAMES.map(g=>`<button class="gc" data-game="${g.k}"><img src="${g.img}" width="960" height="600" loading="lazy" alt=""><span class="gt"><b>${g.n}</b><span>${g.d}</span><span class="rt">${best[g.k]!==undefined?`أفضل رقم <b class="num">${g.k==='rush'?best[g.k]:(+best[g.k]).toFixed(1)}</b>`:`${IC.play}العب`}</span></span></button>`).join('')}</div></div></section>

  <section class="tr" id="train"><div class="wrap"><h2>اختر نوع الموقف وتدرّب عليه</h2><p class="lead">خمسة مواقف ورا بعض من نفس النوع، وبعد كل قرار تشوف الإعادة وشرح القانون. في اللعبة ${CASES} حالة مختلفة.</p>
    <div class="cats">${CATS.map(c=>`<button class="cat" data-cat="${c.k}"><img src="assets/img/c-${c.k}.webp" width="960" height="600" loading="lazy" alt=""><span><b>${c.n}</b>${c.d}</span></button>`).join('')}</div></div></section>

  <section class="fq" id="faq"><div class="wrap two"><div><h2>أسئلة قبل الصافرة</h2>${FAQ.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
    <div class="sc100"><h3>كيف ينحسب تقييمك</h3><p>كل موقف من 100 نقطة، ومتوسطك يتحول لتقييم من 10 مثل تقييم الحكام.</p>
      <div class="bars">${[['القرار',60],['البطاقة',20],['التوقيت',10],['التمركز',10]].map(([n,v])=>`<div><span>${n}</span><i style="width:${v/60*100}%"></i><b class="num">${v}</b></div>`).join('')}</div></div></div></section>

  <footer><div class="wrap"><p class="logo">صافرة</p><p class="fin">الملعب جاهز، والكل ينتظر صافرتك.</p>
    <div class="hm"><button class="btn go" data-a="start">${IC.whistle}ابدأ المباراة</button><button class="btn dk" data-a="copy">انسخ رابط اللعبة</button><button class="btn dk" data-a="set">الإعدادات</button></div>
    <p class="cred">الفرق واللاعبين والرعاة من الخيال. مجسمات البشر: Microsoft Rocketbox برخصة MIT. حركات الركض والركل: قاعدة CMU للحركة. المحرك: three.js. الخطوط: Alexandria وAnton.</p></div></footer>`;
}
