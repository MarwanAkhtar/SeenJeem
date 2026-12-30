// Clubs, players, prices, styles and difficulty. Every club, player and sponsor is invented.
import { FORMS, BASE, fit } from '../sim/forms.js';
import { rng, clamp } from '../sim/util.js';

export const POS = { GK: 'حارس', CB: 'قلب دفاع', LB: 'ظهير أيسر', RB: 'ظهير أيمن', DM: 'محور', CM: 'وسط', AM: 'صانع ألعاب', LW: 'جناح أيسر', RW: 'جناح أيمن', ST: 'مهاجم' };
export const PS = { GK: 'حارس', CB: 'دفاع', LB: 'ظ.يسار', RB: 'ظ.يمين', DM: 'محور', CM: 'وسط', AM: 'صانع', LW: 'ج.يسار', RW: 'ج.يمين', ST: 'مهاجم' };
export const LINE = { GK: 'g', CB: 'd', LB: 'd', RB: 'd', DM: 'm', CM: 'm', AM: 'm', LW: 'a', RW: 'a', ST: 'a' };
export const ATT = [['pac', 'السرعة'], ['sho', 'التسديد'], ['pas', 'التمرير'], ['dri', 'المراوغة'], ['def', 'الدفاع'], ['phy', 'القوة']];
// how far each skill sits from a player's overall, by position, and how much it counts
const W = { GK: { gk: 0, phy: -6, pac: -22, sho: -45, pas: -14, dri: -30, def: -35 }, CB: { pac: -6, sho: -26, pas: -10, dri: -16, def: 5, phy: 5 }, LB: { pac: 4, sho: -20, pas: -2, dri: -3, def: 1, phy: -2 }, RB: { pac: 4, sho: -20, pas: -2, dri: -3, def: 1, phy: -2 }, DM: { pac: -5, sho: -12, pas: 2, dri: -2, def: 3, phy: 3 }, CM: { pac: -2, sho: -5, pas: 4, dri: 2, def: -5, phy: -1 }, AM: { pac: 1, sho: 2, pas: 5, dri: 5, def: -24, phy: -8 }, LW: { pac: 7, sho: 0, pas: 0, dri: 6, def: -28, phy: -10 }, RW: { pac: 7, sho: 0, pas: 0, dri: 6, def: -28, phy: -10 }, ST: { pac: 3, sho: 6, pas: -5, dri: 1, def: -36, phy: 2 } };
const C = { GK: { gk: .88, pas: .06, phy: .06 }, CB: { def: .42, phy: .24, pac: .16, pas: .12, dri: .06 }, LB: { def: .28, pac: .26, pas: .18, dri: .14, phy: .14 }, RB: { def: .28, pac: .26, pas: .18, dri: .14, phy: .14 }, DM: { def: .32, pas: .26, phy: .20, dri: .12, pac: .10 }, CM: { pas: .32, dri: .20, sho: .14, def: .14, pac: .10, phy: .10 }, AM: { pas: .30, dri: .28, sho: .22, pac: .14, phy: .06 }, LW: { pac: .28, dri: .28, sho: .22, pas: .18, phy: .04 }, RW: { pac: .28, dri: .28, sho: .22, pas: .18, phy: .04 }, ST: { sho: .40, pac: .20, dri: .16, phy: .16, pas: .08 } };
export const KEYS = pos => Object.entries(C[pos]).sort((a, b) => b[1] - a[1]).map(e => e[0]);
export const rate = (pos, a) => { let s = 0; for (const k in C[pos]) s += C[pos][k] * (a[k] - W[pos][k]); return Math.round(s); };

const FIRST = 'وليد راكان ثامر بدر نواف يزيد سالم هتان ماجد زياد جاسم طلال مشعل فهيد عناد ريان تركي باسل حمود عايض سعد جابر مرزوق فلاح غانم عمر شاهين يوسف أنس نايف صقر بندر رائد حسام إياد سيف عبود نوح عادل حاتم منصور داود قاسم رامي كريم أمير لؤي زين خليفة سلطان عيسى راشد مبارك نادر حارث عمار بلال جواد سامي ضاري مساعد فرج سلمان عقاب هادي ناجي وائل كنان مهند حازم شادي جلال رعد عصام أكرم زاهر تيم غازي فواز نمر ليث هزاع مطلق عبيد دخيل سعود متعب صالح ياسر خالد فارس جراح حمد مازن أوس لافي ضيف سند شجاع وسيم رياض قيس ذيب عزام معاذ'.split(' ');
const LAST = 'الراشدي الغيثي الوادي البدراني السيفي الحدادي الجبلي الرملي السالمي الهضيبي العقيلان الشامخ الدغيم الصقعبي الخطاف النوخذة الطواش البحري الغواص المحارب الرويس الحصيني السدحان المزيني الوابل الهدبان المرشد العساف النجم الديري الضبيب الخزام السمحان الفيصلي الربيعان العليان الشبيلي البراك الدريس الطيار الحوطي القصيمان العويد الزامل الناهض الصانع المهنا الحازمي الجربوع اليحيى'.split(' ').filter(n => n !== 'الفيصلي');
const AFR = 'كمارا مامو أداما بوبا أوكور ديالو باكاري سيسيه توري إيسوفو كوامي أوسي تشيدي ماليك زوما فوفانا'.split(' '), EUR = 'لوكا دياكو تيو كوستا إيفان ميرو نيكو أندريه ماتيو يانيك فيكتور دانيلو ستيفان روبن هوغو ماركو'.split(' '), ASI = 'هيرو جين كايتو مينهو ريو سونغ'.split(' ');
const T1 = [.80, .72, .68], T2 = [.62, .52, .46], ARAB = [1, 2, 4, 5, 7, 9, 10, 11, 13, 14, 16, 21, 23, 25, 24, 8], AH = [0, 3, 6, 8], EH = [19, 20, 7, 1, 16, 24], SH = [17, 18, 22];
const BOOTS = [[1, 1, 1], [.14, .14, .15], [1, .35, .12], [1, 1, 1], [.55, 1, .25], [.25, .55, 1], [1, 1, 1], [1, .25, .45], [.2, .2, .22], [1, .85, .1]];
let uid = 1; export const setUid = v => uid = v, getUid = () => uid;
export function makePlayer(r, pos, ov, o = {}) {
  const u = r(), kind = o.kind || (u < .72 ? 'ar' : u < .86 ? 'af' : u < .96 ? 'eu' : 'as'), pick = a => a[Math.floor(r() * a.length)]; let sh, n, h, t = null; const bad = o.taken || new Set(); for (let i = 0; i < 40; i++) { sh = pick(kind === 'ar' ? FIRST : kind === 'af' ? AFR : kind === 'eu' ? EUR : ASI); if (!bad.has(sh)) break; } bad.add(sh); n = kind === 'ar' ? sh + ' ' + pick(LAST) : sh;
  if (kind === 'ar') { h = pick(ARAB); const v = r(); t = v < .34 ? null : v < .74 ? T1 : T2; if (h === 8) t = null; } else if (kind === 'af') { h = pick(AH); t = r() < .5 ? null : T1; } else if (kind === 'eu') h = pick(EH); else h = pick(SH);
  const hk = () => o.one ? h : h + '/' + (t ? t[0] : 1); if (o.heads) { for (let i = 0; i < 14 && o.heads.has(hk()); i++) h = pick(kind === 'ar' ? ARAB : kind === 'af' ? AH : kind === 'eu' ? EH : SH); o.heads.add(hk()); }
  const a = { gk: 15 }; for (const k in W[pos]) a[k] = Math.round(clamp(ov + W[pos][k] + r.n() * 3.6, 18, 97)); const d = ov - rate(pos, a); for (const k in C[pos]) a[k] = clamp(a[k] + d, 18, 98); if (pos !== 'GK') a.gk = 15;
  const age = o.age || Math.round(clamp(25.5 + r.n() * 4.2, 17, 36)), pot = Math.round(clamp(ov + (age < 24 ? (24 - age) * (1 + r() * 1.5) : r() * 2), ov, 95)); const ht = Math.round({ GK: 190, CB: 187, ST: 183, DM: 182 }[pos] ?? 177) + Math.round(r.n() * 3.5);
  return { id: uid++, n, sh, pos, age, ov: rate(pos, a), pot, a, foot: /^L/.test(pos) ? (r() < .75 ? -1 : 1) : r() < .18 ? -1 : 1, h: ht, look: { h, t }, boot: pick(BOOTS), en: 100, mor: 70, inj: 0, sus: 0, yc: 0, xp: 0, s: { ap: 0, g: 0, as: 0, r: 0 } };
}
// price in millions: quality first, then age and room to grow
export const value = p => { const g = Math.max(0, p.pot - p.ov) * (p.age < 24 ? .055 : .02), a = p.age < 24 ? 1.12 : p.age < 29 ? 1 : p.age < 32 ? .72 : .42; return Math.max(.2, Math.round(Math.pow(1.145, p.ov - 62) * 1.9 * a * (1 + g) * (p.pos === 'GK' ? .8 : p.pos === 'ST' ? 1.12 : 1) * 10) / 10); };
export const wage = p => Math.round(Math.pow(1.11, p.ov - 62) * 26); // thousands a round
export const money = v => { const s = v < 0 ? '-' : ''; v = Math.abs(v); return v >= 1 || v === 0 ? s + (Math.round(v * 10) / 10).toLocaleString('en-US') + ' مليون' : s + Math.round(v * 1000) + ' ألف'; };
// what stands out about a player, from the numbers alone
export const strong = p => { const N = { pac: 'سريع', sho: 'تسديدته قوية', pas: 'تمريره دقيق', dri: 'مراوغ', def: 'مدافع صلب', phy: 'قوي في الالتحام' }; if (p.pos === 'GK') return p.a.gk > 78 ? 'ردة فعله ممتازة' : 'حارس مرمى'; const L = Object.keys(N).map(k => [k, p.a[k] - 62 + (k === KEYS(p.pos)[0] ? 2 : 0)]).sort((a, b) => b[1] - a[1]); return N[L[0][0]] + (L[1][1] > 14 ? ' و' + N[L[1][0]] : ''); };

// ---- styles: what an opponent does, and what hurts it --------------------------------------
export const STYLES = {
  press: { n: 'ضغط عالي', tac: { form: '433', ment: .62, press: .90, line: .82, width: .5, tempo: .62, focus: 0 }, see: 'يضغطون من أول تمريرة ودفاعهم متقدم', hurt: 'المساحة ورا دفاعهم فاضية. البينيات والمرتدات السريعة تضربهم.' },
  counter: { n: 'هجمة مرتدة', tac: { form: '532', ment: .30, press: .28, line: .20, width: .5, tempo: .78, focus: 0 }, see: 'يتراجعون ويطلعون بسرعة أول ما ياخذون الكورة', hurt: 'لا تندفع كلك. تمريرات هادية ودفاع غير متقدم يسحب منهم سلاحهم.' },
  poss: { n: 'استحواذ', tac: { form: '4231', ment: .56, press: .60, line: .62, width: .50, tempo: .24, focus: 0 }, see: 'يدورون الكورة بهدوء لين تفتح لهم', hurt: 'اضغط عليهم عالي. ما يحبون اللي ياخذ وقتهم.' },
  wings: { n: 'لعب أطراف', tac: { form: '442', ment: .58, press: .50, line: .50, width: .92, tempo: .70, focus: 0 }, see: 'كل شي عندهم من الجناح والعرضيات', hurt: 'العب بثلاثة في الوسط، عندهم هناك اثنين بس. وانتبه لأظهرتك.' },
  direct: { n: 'كرات طويلة', tac: { form: '442', ment: .55, press: .50, line: .35, width: .55, tempo: .97, focus: 0 }, see: 'يرمونها طويلة للمهاجمين ويلعبون على الكرة الثانية', hurt: 'مدافعين أقوياء في الهوا، وخط دفاع غير متقدم.' },
  wall: { n: 'دفاع مقفل', tac: { form: '4141', ment: .24, press: .22, line: .16, width: .35, tempo: .62, focus: 0 }, see: 'عشرة ورا الكورة وينتظرون غلطتك', hurt: 'وسّع اللعب وسدد من برا المنطقة، والركنيات فرصتك.' },
  all: { n: 'هجوم كاسح', tac: { form: '343', ment: .94, press: .70, line: .74, width: .70, tempo: .75, focus: 0 }, see: 'ثلاثة مدافعين وبس، والباقي كلهم يهاجمون', hurt: 'اخطف الكورة واطلع بسرعة، وراهم مساحات كبيرة.' },
};
const cr = (shape, sym, a, b, c, split) => ({ shape, sym, a, b, c, ...(split ? { split, d: c } : {}) }), k = (p, s, t, pat, o = {}) => ({ p, s, t, pat, ...o });
export const SPONSORS = ['تمور الواحة', 'طيران الأفق', 'قهوة الديرة', 'بنك الساحل', 'اتصالات نجم', 'مخابز السنبلة', 'عطور الغيم', 'مياه نبع'];
export const LEDS = [['تمور الواحة', '#0b3a20', '#f3e6b5'], ['طيران الأفق', '#0a2450', '#ffffff'], ['قهوة الديرة', '#2b120a', '#ffd9a8'], ['بنك الساحل', '#052f3a', '#dff6ff'], ['اتصالات نجم', '#1a1030', '#c9b6ff'], ['التشكيلة', '#101418', '#ffffff'], ['مياه نبع', '#0a3350', '#bfe6ff']];
const X = (id, n, div, ov, style, city, kit, crest) => ({ id, n, div, ov, style, city, kit: { ...kit, crest }, crest });
export const CLUBS = [
  X('volcano', 'البركان', 1, 82, 'press', 'استاد الجمرة', k('#ee6410', '#141414', '#141414', 'chev', { sh: '#141414', so: '#ee6410', sp: 'اتصالات نجم' }), cr('crown', 'volcano', '#141414', '#ee6410', '#ee6410')),
  X('storm', 'العاصفة', 1, 80, 'poss', 'ملعب الريح', k('#1440b4', '#0b1f63', '#ffffff', 'stripes', { sh: '#0b1f63', so: '#1440b4', sp: 'طيران الأفق' }), cr('hex', 'bolt', '#0b1f63', '#ffffff', '#8fb3ff')),
  X('lions', 'الأسود', 1, 79, 'all', 'عرين الأسود', k('#c0121f', '#141414', '#141414', 'stripes', { sh: '#141414', so: '#141414', tx: '#ffffff', sp: 'بنك الساحل' }), cr('round', 'lion', '#141414', '#e7c25a', '#c0121f')),
  X('falcons', 'الصقور', 1, 78, 'counter', 'استاد القمة', k('#0c7a3c', '#ffffff', '#f3f6f2', 'pin', { sh: '#ffffff', so: '#0c7a3c', sp: 'تمور الواحة' }), cr('shield', 'falcon', '#0c7a3c', '#ffffff', '#ffffff')),
  X('castle', 'القلعة', 1, 77, 'wall', 'ملعب السور', k('#6d0f2a', '#d9ae4a', '#d9ae4a', 'chest', { sh: '#6d0f2a', so: '#6d0f2a', sp: 'قهوة الديرة' }), cr('tall', 'castle', '#6d0f2a', '#d9ae4a', '#d9ae4a')),
  X('knights', 'الفرسان', 1, 76, 'direct', 'ميدان الفرسان', k('#f1f2f3', '#15171b', '#15171b', 'sash', { sh: '#15171b', so: '#f1f2f3', sp: 'عطور الغيم' }), cr('shield', 'sword', '#15171b', '#f1f2f3', '#9aa3ad')),
  X('waves', 'الموج', 1, 75, 'wings', 'استاد الشاطئ', k('#62b5e8', '#ffffff', '#0c2340', 'wave', { sh: '#0c2340', so: '#62b5e8', tx: '#0c2340', sp: 'مياه نبع' }), cr('round', 'wave', '#0c2340', '#62b5e8', '#ffffff')),
  X('palms', 'النخيل', 1, 74, 'poss', 'ملعب الواحة', k('#f2c40f', '#14234e', '#14234e', 'sleeve', { sh: '#14234e', so: '#f2c40f', sp: 'مخابز السنبلة' }), cr('shield', 'palm', '#14234e', '#f2c40f', '#f2c40f')),
  X('wolves', 'الذيابة', 1, 73, 'press', 'استاد النفود', k('#4b5563', '#1f2937', '#f59e0b', 'half', { sh: '#1f2937', so: '#4b5563', sp: 'طيران الأفق' }), cr('hex', 'wolf', '#1f2937', '#e5e7eb', '#f59e0b')),
  X('moon', 'القمر', 1, 72, 'counter', 'ملعب المساء', k('#312e81', '#c7d2fe', '#c7d2fe', 'fade', { sh: '#312e81', so: '#312e81', sp: 'عطور الغيم' }), cr('round', 'crescent', '#1e1b4b', '#fde68a', '#c7d2fe')),
  X('bolt', 'البرق', 2, 69, 'direct', 'ملعب الصاعقة', k('#facc15', '#111827', '#111827', 'hoops', { sh: '#111827', so: '#facc15', tx: '#111827', sp: 'اتصالات نجم' }), cr('diamond', 'bolt', '#111827', '#facc15', '#facc15')),
  X('mount', 'الجبل', 2, 68, 'wall', 'استاد السفح', k('#7c2d12', '#fed7aa', '#fed7aa', 'centre', { sh: '#fed7aa', so: '#7c2d12', sp: 'قهوة الديرة' }), cr('shield', 'mountain', '#7c2d12', '#fed7aa', '#fed7aa')),
  X('harbor', 'الميناء', 2, 67, 'wings', 'ملعب المرسى', k('#0e7490', '#f8fafc', '#f8fafc', 'hoops', { sh: '#0e7490', so: '#f8fafc', sp: 'بنك الساحل' }), cr('round', 'anchor', '#0e7490', '#f8fafc', '#f8fafc')),
  X('sun', 'الشروق', 2, 66, 'all', 'استاد الفجر', k('#fb923c', '#b91c1c', '#fff7ed', 'fade', { sh: '#b91c1c', so: '#fb923c', sp: 'مخابز السنبلة' }), cr('round', 'sun', '#b91c1c', '#fde047', '#fde047')),
  X('horses', 'الخيّالة', 2, 65, 'counter', 'مضمار الخيل', k('#ffffff', '#166534', '#166534', 'chest', { sh: '#166534', so: '#ffffff', sp: 'تمور الواحة' }), cr('tall', 'horse', '#166534', '#ffffff', '#d9ae4a')),
  X('pearl', 'اللؤلؤة', 2, 64, 'poss', 'ملعب الدانة', k('#f8fafc', '#a21caf', '#a21caf', 'check', { sh: '#a21caf', so: '#f8fafc', tx: '#4a044e', sp: 'مياه نبع' }), cr('diamond', 'gem', '#a21caf', '#fdf4ff', '#f5d0fe')),
  X('stars', 'النجوم', 2, 63, 'press', 'استاد الثريا', k('#111827', '#f472b6', '#f472b6', 'pin', { sh: '#111827', so: '#f472b6', sp: 'اتصالات نجم' }), cr('hex', 'star', '#111827', '#f472b6', '#f472b6')),
  X('oasis', 'السراب', 2, 62, 'wings', 'ملعب الكثيب', k('#d6b98c', '#5b3a1e', '#5b3a1e', 'sash', { sh: '#5b3a1e', so: '#d6b98c', tx: '#3b2411', sp: 'تمور الواحة' }), cr('shield', 'palm', '#5b3a1e', '#d6b98c', '#d6b98c')),
  X('north', 'الشمال البعيد', 2, 61, 'direct', 'ملعب الضباب', k('#94a3b8', '#e2e8f0', '#0f172a', 'half', { sh: '#0f172a', so: '#94a3b8', tx: '#0f172a', sp: 'طيران الأفق' }), cr('tall', 'wave', '#0f172a', '#94a3b8', '#e2e8f0')),
];
export const club = id => CLUBS.find(c => c.id === id);
export const DIFF = [
  { k: 'easy', n: 'سهل', lv: .34, ov: -4, d: 'الخصم يعطيك وقت ويغلط كثير.' }, { k: 'mid', n: 'متوسط', lv: .66, ov: 0, d: 'مباراة متكافئة، كل فرصة لها قيمة.' }, { k: 'hard', n: 'صعب', lv: .90, ov: 2, d: 'ضغط سريع، وأي كورة ضايعة تصير هجمة عليك.' }, { k: 'legend', n: 'أسطوري', lv: 1.0, ov: 6, d: 'ما يرحمون. لازم التشكيلة والخطة تكون صح من البداية.' },
];
// ---- squads ------------------------------------------------------------------------------
const NUMS = { GK: [1, 12, 22], CB: [4, 5, 15, 16], LB: [3, 13], RB: [2, 23], DM: [6, 14], CM: [8, 18, 20], AM: [10, 21], LW: [11, 17], RW: [7, 19], ST: [9, 24, 27] };
export const number = (list, pos) => { const t = new Set(list.map(p => p.num)); return NUMS[pos].find(n => !t.has(n)) ?? [...Array(98)].map((_, i) => i + 2).find(n => !t.has(n)); };
export function makeSquad(seed, ov, form, extra = 7) { // a balanced squad: the eleven for the formation plus a bench
  const r = rng(seed), o = { taken: new Set(), heads: new Set() }, L = []; const add = (pos, v) => { const p = makePlayer(r, pos, Math.round(v), o); p.num = number(L, pos); L.push(p); }; FORMS[form].slots.forEach(([role]) => add(BASE(role), ov + r.n() * 2.2)); const star = L[1 + Math.floor(r() * 10)]; void star; const B = ['GK', 'CB', 'CM', 'RW', 'ST', 'LB', 'DM', 'AM']; for (let i = 0; i < extra; i++)add(B[i % B.length], ov - 4 + r.n() * 2); return L;
}
export const kitFor = c => ({ ...c.kit, crest: c.crest });
// ---- line-ups --------------------------------------------------------------------------------
export const ready = p => !p.inj && !p.sus;
export const eff = (p, role) => rate(p.pos, p.a) * (.55 + .45 * fit(p.pos, role)) * (.90 + .10 * p.en / 100) + (p.mor - 70) * .03;
export function bestXI(squad, form) { // the strongest eleven for a formation, greedy then improved by swaps
  const S = FORMS[form].slots, free = new Set(squad.filter(ready)), out = Array(11).fill(null); const ord = S.map(([r], i) => i).sort((a, b) => (S[a][0] === 'GK' ? -1 : 0) - (S[b][0] === 'GK' ? -1 : 0)); for (const i of ord) { let b = null, bv = -1; for (const p of free) { const v = eff(p, S[i][0]) + (fit(p.pos, S[i][0]) === 1 ? 4 : 0); if (v > bv) { bv = v; b = p; } } if (b) { out[i] = b; free.delete(b); } }
  for (let n = 0; n < 3; n++)for (let i = 0; i < 11; i++)for (let j = i + 1; j < 11; j++) { if (!out[i] || !out[j]) continue; const a = eff(out[i], S[i][0]) + eff(out[j], S[j][0]), b = eff(out[j], S[i][0]) + eff(out[i], S[j][0]); if (b > a + .01) [out[i], out[j]] = [out[j], out[i]]; } return out.map(p => p?.id ?? null);
}
export function strength(xi, form) { // attack, middle and defence of eleven players in a formation
  const S = FORMS[form].slots, g = { d: [0, 0], m: [0, 0], a: [0, 0] }; xi.forEach((p, i) => { if (!p) return; const role = BASE(S[i][0]), v = eff(p, S[i][0]), w = LINE[role]; const add = (k, q) => { g[k][0] += v * q; g[k][1] += q; }; if (w === 'g') add('d', 1.6); else if (w === 'd') { add('d', 1); add('m', .15); } else if (w === 'm') { add('m', 1); add(role === 'DM' ? 'd' : 'a', .4); } else { add('a', 1); add('m', .2); } }); const f = q => q[1] ? q[0] / q[1] : 40; return { d: f(g.d), m: f(g.m), a: f(g.a), all: f([g.d[0] + g.m[0] + g.a[0], g.d[1] + g.m[1] + g.a[1]]), n: xi.filter(Boolean).length };
}
// ---- results without playing: goals from chances, chances from strength and styles ---------------
const E = { press: { wall: .06, poss: .16, counter: -.14, all: .04, direct: -.05 }, counter: { press: .16, all: .18, poss: -.04, wall: -.08 }, poss: { wall: .02, counter: .05, wings: .08, press: -.14 }, wings: { wall: .12, poss: -.06 }, direct: { press: .08, wall: -.08 }, wall: { all: .05 }, all: { counter: -.16, wall: .10 } };
export const styleOf = t => { let b = 'press', bd = 9; for (const k in STYLES) { const s = STYLES[k].tac, d = Math.abs(s.ment - t.ment) + Math.abs(s.press - t.press) + Math.abs(s.line - t.line) * .8 + Math.abs(s.width - t.width) * .6 + Math.abs(s.tempo - t.tempo); if (d < bd) { bd = d; b = k; } } return bd < 1.1 ? b : null; };
export function quick(r, A, B, o = {}) { // A at home. A, B: {s: strength, st: style key, xi}
  const lam = (x, y, h) => clamp(1.12 * Math.exp(((x.s.a * .6 + x.s.m * .4) - (y.s.d * .65 + y.s.m * .35)) * .055 + h + (E[x.st]?.[y.st] || 0)), .08, 5); const po = l => { let k = 0, p = Math.exp(-l), s = p, u = r(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; }; const la = lam(A, B, o.neutral ? 0 : .10), lb = lam(B, A, o.neutral ? 0 : -.06), g = [po(la), po(lb)];
  const sc = (T, n, t) => { const L = [], S = T.xi?.filter(Boolean) || []; if (!S.length) return L; const w = S.map(p => ({ ST: 5, LW: 3.2, RW: 3.2, AM: 2.4, CM: 1.3, DM: .5, LB: .4, RB: .4, CB: .5, GK: 0 }[p.pos]) * Math.pow(1.05, p.a.sho - 60)), sum = w.reduce((a, b) => a + b, 0); for (let i = 0; i < n; i++) { let u = r() * sum, j = 0; while (j < S.length - 1 && u > w[j]) u -= w[j++]; const v = S.map((p, q) => q === j ? 0 : ({ AM: 4, LW: 3, RW: 3, CM: 2.5, ST: 2, LB: 1.6, RB: 1.6, DM: 1.2, CB: .4, GK: .1 }[p.pos])); let u2 = r() * v.reduce((a, b) => a + b, 0), q = 0; while (q < S.length - 1 && u2 > v[q]) u2 -= v[q++]; L.push({ t, min: 1 + Math.floor(r() * 92), p: S[j].id, by: r() < .72 ? S[q].id : null }); } return L; };
  return { g, xg: [la, lb], ev: [...sc(A, g[0], 0), ...sc(B, g[1], 1)].sort((a, b) => a.min - b.min).map(e => ({ ...e, min: Math.min(90, e.min) })) };
}
// ---- colours that do not clash -------------------------------------------------------------------
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), dist = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot((x[0] - y[0]) * .9, (x[1] - y[1]) * 1.2, (x[2] - y[2]) * .7); }; export const colourDist = dist;
const main = q => /stripes|half|check|hoops|chest/.test(q.pat) ? [q.p, q.s] : [q.p]; const far = (a, b) => Math.min(...main(a).map(x => Math.min(...main(b).map(y => dist(x, y))))) * .35 + dist(a.p, b.p) * .65;
export function matchKits(home, away) { // {h, a, hg, ag, ref}: what everybody wears tonight
  const h = home, alts = [away, { ...away, p: away.s, s: away.p, t: away.p, sh: away.s, so: away.s, pat: away.pat === 'sleeve' ? 'plain' : away.pat, tx: undefined }, { ...away, p: '#f5f6f7', s: away.p, t: away.p, sh: '#f5f6f7', so: '#f5f6f7', pat: 'chest', tx: undefined }, { ...away, p: '#17191d', s: away.p, t: away.p, sh: '#17191d', so: '#17191d', pat: 'chest', tx: undefined }]; let a = alts[0]; if (far(h, a) < 118) a = alts.slice(1).sort((x, y) => far(h, y) - far(h, x))[0];
  const G = [['#8fd414', '#1a1a1a'], ['#f2c40f', '#1a1a1a'], ['#ff5fa2', '#3b0a22'], ['#1fb6d9', '#06283a'], ['#f97316', '#2a1003'], ['#8b5cf6', '#1a0b3b']], used = [h, a]; const pick = () => { const g = G.map(([p, t]) => ({ p, s: t, t, pat: 'geo', gk: 1, gl: '#f7f7f7' })).sort((x, y) => Math.min(...used.map(u => dist(y.p, u.p))) - Math.min(...used.map(u => dist(x.p, u.p))))[0]; used.push(g); return g; }; const hg = { ...pick(), crest: h.crest }, ag = { ...pick(), crest: a.crest };
  const R = [['refy', '#f3d21b'], ['refb', '#1b1d21'], ['refc', '#2bb6c9']].sort((x, y) => Math.min(...used.map(u => dist(y[1], u.p))) - Math.min(...used.map(u => dist(x[1], u.p))))[0][0]; return { h, a, hg, ag, ref: R };
}
// a league draw: everybody plays everybody, home and away
export function fixtures(ids, r) { const a = ids.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const n = a.length, R = []; for (let d = 0; d < n - 1; d++) { const L = []; for (let i = 0; i < n / 2; i++) { const x = a[i], y = a[n - 1 - i]; L.push((d + i) % 2 ? [x, y] : [y, x]); } R.push(L); a.splice(1, 0, a.pop()); } return [...R, ...R.map(L => L.map(([x, y]) => [y, x]))]; }
