// The website: opening shot, how to play, the three modes, the clubs, questions and footer.
import { CLUBS, STYLES } from '../club/data.js';
import { crestURL } from '../crest.js';
import { IC, esc } from './kit.js';

export const MODES = [
  { k: 'career', n: 'المسيرة', d: 'أسس ناديك، اختر اسمه وشعاره وطقمه، وابدأ من الدرجة الأولى. تشتري وتبيع وتدرب لين ترفع كأس دوري الأضواء.', img: 'm-career', b: 'ابدأ المسيرة' },
  { k: 'draft', n: 'واحد من أربعة', d: 'نعطيك أربعة لاعبين لكل مركز وتختار واحد. بعدها كأس من أربع مباريات، والخسارة تطلعك.', img: 'm-draft', b: 'اختر تشكيلتك' },
  { k: 'quick', n: 'مباراة سريعة', d: 'اختر أي ناديين من التسعة عشر، حدد الصعوبة، وانزل الملعب على طول.', img: 'm-quick', b: 'العب مباراة' },
];
const STEPS = [
  ['s-pick', 'اختر لاعبينك', 'كل لاعب له سرعة وتسديد وتمرير وعمر وسعر. لاعب في غير مركزه يعطيك أقل من مستواه.'],
  ['s-plan', 'ارسم خطتك', 'سبع رسوم، وخمس مؤشرات من الضغط لخط الدفاع. كل خصم له أسلوب، ولكل أسلوب شي يضربه.'],
  ['s-play', 'العبها أو درّبها', 'حرّك لاعبينك بنفسك داخل الملعب، أو اجلس على الدكة وغيّر الخطة وبدّل، أو احسب النتيجة على طول.'],
  ['s-grow', 'كبّر ناديك', 'بعد كل جولة: فلوس وتدريب وإصابات وعروض. اللاعب الصغير يكبر إذا لعب.'],
];
const KEYS = [
  ['التحرك', 'الأسهم', 'اسحب يسار الشاشة'], ['تمرير / بدّل اللاعب', 'S', 'تمرير'], ['تسديد / اقطع الكورة', 'D', 'تسديد'], ['بينية / الحارس يطلع', 'W', 'بينية'], ['كورة عالية / زحلقة', 'A', 'عالية'], ['سرعة', 'Shift أو E', 'سرعة'], ['مراوغة', 'C', 'مراوغة'], ['بدّل اللاعب', 'المسافة أو Q', 'بدّل، لما الكورة عندهم'], ['غيّر الكاميرا', 'V', 'زر الكاميرا'],
];
const FAQ = [
  ['لازم ألعب المباريات بنفسي؟', 'لا. قبل كل مباراة تختار: تلعبها، أو تدرّب من الدكة بسرعة مضاعفة، أو تحسب النتيجة على طول. وتقدر تبدّل بين اللعب والتدريب في نص المباراة.'],
  ['كيف تأثر الخطة؟', 'فعلياً. الضغط العالي يخطف الكورة بدري لكنه يتعب اللاعبين ويفتح المساحة وراهم، والعرضيات تحتاج مهاجم قوي، والهجمة المرتدة تحتاج سرعة. قبل كل مباراة عندك تقرير عن أسلوب الخصم.'],
  ['اللاعبين والأندية حقيقيين؟', 'لا، كلهم من تأليفنا. الحركات نفسها مأخوذة من لاعبين حقيقيين بأجهزة التقاط الحركة.'],
  ['تنحفظ مسيرتي؟', 'نعم، على نفس الجهاز ونفس المتصفح، وتنحفظ بعد كل جولة لوحدها.'],
  ['كم مدة المباراة؟', 'ست دقايق تقريباً، وتقدر تخليها أربع أو عشر من الإعدادات.'],
  ['أقدر ألعب بيد تحكم؟', 'نعم. وصّلها بالكمبيوتر أو الجوال وتشتغل على طول.'],
  ['الصورة تتقطع عندي', 'افتح الإعدادات وخل جودة الصورة خفيفة. اللعبة أيضاً تخفف الدقة لوحدها إذا حست إن الجهاز تعبان.'],
];
export function siteHTML({ c, sound }) {
  const m = c?.match, op = m && c.meta(c.opp);
  return `<div class="home" id="top">
  <header class="nav"><button class="logo" data-go="top">التشكيلة</button><nav aria-label="أقسام الموقع"><button data-go="how">طريقة اللعب</button><button data-go="modes">الأوضاع</button><button data-go="clubs">الأندية</button><button data-go="faq">أسئلة</button></nav><span class="tools"><button class="ib" data-a="snd" aria-label="الصوت">${sound ? IC.snd : IC.mute}</button><button class="ib" data-a="set" aria-label="الإعدادات">${IC.gear}</button><button class="btn go sm" data-a="start">ابدأ</button></span></header>
  <section class="hero"><div><h1>التشكيلة</h1><p class="sl">ابنِ فريقك من الصفر. اختر اللاعبين، ارسم الخطة، وانزل الملعب تلعبها بنفسك.</p>
    <div class="hm">${c ? `<button class="btn go big" data-a="career">كمّل مع ${esc(c.club.n)}</button>` : `<button class="btn go big" data-a="career">ابدأ مسيرتك</button>`}<button class="btn dk big" data-a="quick">مباراة سريعة</button></div>
    <p class="up">${op ? `الجولة ${c.round + 1}: ${esc(c.club.n)} ضد ${op.n}` : c?.done ? 'خلص الموسم، شف وين وصلت' : 'تلعب من المتصفح، بدون تحميل'}</p></div></section>
  <section class="how" id="how"><div class="wrap"><h2>كيف تلعب</h2><ol class="steps">${STEPS.map(([i, t, d]) => `<li><img src="assets/img/${i}.webp" width="960" height="720" loading="lazy" alt=""><div><h3>${t}</h3><p>${d}</p></div></li>`).join('')}</ol>
    <h3 class="kh">التحكم داخل الملعب</h3><table class="keys"><thead><tr><th>الحركة</th><th>كمبيوتر</th><th>جوال</th></tr></thead><tbody>${KEYS.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table><p class="kn">كل ما طوّلت على الزر زادت القوة. وإذا تحب WASD، حرّك فيها وصارت J للتمرير وK للتسديد وI للبينية وL للعالية.</p></div></section>
  <section class="modes" id="modes"><div class="wrap"><h2>ثلاث طرق تلعب فيها</h2><div class="mg">${MODES.map(m => `<article class="mc ${m.k}"><img src="assets/img/${m.img}.webp" width="1280" height="800" loading="lazy" alt=""><div><h3>${m.n}</h3><p>${m.d}</p><button class="btn go" data-a="${m.k}" data-mode="${m.k}">${m.b}</button></div></article>`).join('')}</div></div></section>
  <section class="clubs" id="clubs"><div class="wrap"><h2>تسعة عشر نادي، وكل واحد له أسلوب</h2><p class="lead">اضغط على أي نادي تشوف كيف يلعب ووش اللي يضربه.</p>${[1, 2].map(d => `<h3>${d === 1 ? 'دوري الأضواء' : 'الدرجة الأولى'}</h3><div class="cg">${CLUBS.filter(c => c.div === d).map(c => `<button data-club="${c.id}" style="--k:${c.kit.p}"><img src="${crestURL(c.crest, 128)}" width="64" height="64" alt=""><b>${c.n}</b><span>${STYLES[c.style].n}</span></button>`).join('')}</div>`).join('')}</div></section>
  <section class="fq" id="faq"><div class="wrap"><h2>أسئلة قبل الصافرة</h2><div class="fqs">${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>
  <footer><div class="wrap"><b class="logo">التشكيلة</b><p class="fin2">الفريق عليك، والباقي على الملعب.</p><button class="btn go big" data-a="start">ابدأ الحين</button><p class="cred">الأندية واللاعبين والرعاة من تأليفنا. مجسمات الأشخاص من مكتبة Microsoft Rocketbox برخصة MIT، ومعها حركات ملتقطة من لاعبين حقيقيين من CMU Graphics Lab Motion Capture Database. الرسم ثلاثي الأبعاد بمكتبة three.js. الخطوط Alexandria وAnton.</p></div></footer></div>`;
}
