// The career: your club, two divisions, money, market, training and the save on this device.
import { CLUBS, DIFF, STYLES, SPONSORS, club, makePlayer, makeSquad, number, value, wage, rate, KEYS, bestXI, strength, quick, fixtures, ready, setUid, getUid, styleOf, ATT, eff } from './data.js';
import { FORMS, BASE, DEFTAC } from '../sim/forms.js';
import { rng, clamp } from '../sim/util.js';

const KEY = 'tashkila.v1'; let store = null; try { localStorage.setItem(KEY + '.t', '1'); store = localStorage; } catch (e) { }
export const TRAIN = {
  attack: { n: 'هجوم', d: 'تسديد ومراوغة', k: ['sho', 'dri'], e: -3 }, build: { n: 'بناء اللعب', d: 'تمرير ومراوغة', k: ['pas', 'dri'], e: -2 }, defend: { n: 'دفاع', d: 'قطع الكورة والالتحام', k: ['def', 'phy', 'gk'], e: -3 }, speed: { n: 'لياقة', d: 'سرعة وقوة، وتتعبهم شوي', k: ['pac', 'phy'], e: -7 }, plan: { n: 'تدريب على الخطة', d: 'الانسجام يزيد أسرع', k: ['pas', 'gk'], e: -2, fam: 7 }, rest: { n: 'راحة', d: 'يرجعون بلياقة أعلى للمباراة', k: [], e: 14 },
};
export const PRIZE = { win: .35, draw: .12, 1: 2.2, 2: 1 };
export class Career {
  static load() { try { const s = JSON.parse(store?.getItem(KEY)); if (!s || s.v !== 1) return null; const c = new Career(); Object.assign(c, s); setUid(c.uid); c.r = rng((c.seed + c.season * 1000 + c.round * 7 + 3) >>> 0); return c; } catch (e) { return null; } }
  static wipe() { store?.removeItem(KEY); }
  save() { this.uid = getUid(); const { r, ...s } = this; try { store?.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
  static create({ name, kit, crest, diff, seed }) {
    const c = new Career(); Object.assign(c, { v: 1, seed: seed || Math.floor(Math.random() * 1e9), season: 1, round: 0, div: 2, money: 14, diff: diff || 'mid', club: { id: 'me', n: name, kit: { ...kit, sp: kit.sp || SPONSORS[0] }, crest, city: 'ملعب ' + name }, train: 'plan', fam: { '433': 55 }, news: [], hist: [], sell: [], offers: [], ask: {}, trophies: 0, best: 9 }); c.r = rng(c.seed); setUid(1); c.squad = makeSquad(c.seed % 100000, 63, '433', 8); c.tac = { ...DEFTAC, form: '433' }; c.world = {}; CLUBS.forEach((k, i) => c.world[k.id] = { div: k.div, ov: k.ov, squad: makeSquad((c.seed + i * 977) % 1000000, k.ov, STYLES[k.style].tac.form, 5) }); c.autoXI(); c.newSeason(true); c.save(); return c;
  }
  // ---- looking things up ----
  p(id) { return this.squad.find(p => p.id === id); }
  meta(id) { return id === 'me' ? this.club : club(id); }
  squadOf(id) { return id === 'me' ? this.squad : this.world[id].squad; }
  get lineup() { return this.xi.map(i => this.p(i) || null); }
  styleOf(id) { return id === 'me' ? styleOf(this.tac) : club(id).style; }
  tacOf(id) { return id === 'me' ? this.tac : STYLES[club(id).style].tac; }
  xiOf(id) { if (id === 'me') return this.lineup; const s = this.world[id].squad; const L = bestXI(s, this.tacOf(id).form); return L.map(i => s.find(p => p.id === i)); }
  str(id) { return strength(this.xiOf(id), this.tacOf(id).form); }
  get match() { const L = this.fx[this.round]; return L?.find(m => m.includes('me')) || null; }
  get opp() { const m = this.match; return m ? m[0] === 'me' ? m[1] : m[0] : null; }
  get home() { return this.match?.[0] === 'me'; }
  get famNow() { return this.fam[this.tac.form] ?? 40; }
  table(div = this.div) {
    const T = {}; const ids = this.ids(div); for (const i of ids) T[i] = { id: i, p: 0, w: 0, d: 0, l: 0, f: 0, a: 0, pts: 0, form: [] }; for (const L of (div === this.div ? this.res : this.res2)) for (const m of L) { const A = T[m.h], B = T[m.a]; if (!A || !B) continue; const [x, y] = m.g; A.p++; B.p++; A.f += x; A.a += y; B.f += y; B.a += x; if (x > y) { A.w++; B.l++; A.pts += 3; A.form.push('w'); B.form.push('l'); } else if (x < y) { B.w++; A.l++; B.pts += 3; A.form.push('l'); B.form.push('w'); } else { A.d++; B.d++; A.pts++; B.pts++; A.form.push('d'); B.form.push('d'); } }
    return Object.values(T).sort((a, b) => b.pts - a.pts || (b.f - b.a) - (a.f - a.a) || b.f - a.f || (a.id < b.id ? -1 : 1));
  }
  ids(div) { const L = CLUBS.filter(c => this.world[c.id].div === div).map(c => c.id); if (this.div === div) L.push('me'); return L; }
  get rank() { return this.table().findIndex(t => t.id === 'me') + 1; }
  scorers(n = 10) { const L = []; for (const i of this.ids(this.div)) for (const p of this.squadOf(i)) if (p.s.g) L.push({ p, id: i }); return L.sort((a, b) => b.p.s.g - a.p.s.g || b.p.s.as - a.p.s.as || a.p.s.ap - b.p.s.ap).slice(0, n); }
  get wages() { return this.squad.reduce((s, p) => s + wage(p), 0) / 1000; }
  get target() { return this.div === 2 ? { n: 'اطلع لدوري الأضواء', d: 'أول مركزين يصعدون', r: 2, prize: 12 } : this.trophies ? { n: 'دافع عن اللقب', d: 'المركز الأول', r: 1, prize: 25 } : this.hist.filter(h => h.div === 1).length ? { n: 'المنافسة على اللقب', d: 'ضمن أول ثلاثة', r: 3, prize: 15 } : { n: 'ثبّت مكانك في الأضواء', d: 'المركز السادس وفوق', r: 6, prize: 9 }; }
  say(t, k = '') { this.news.unshift({ t, k, r: this.round, s: this.season }); this.news.length = Math.min(this.news.length, 24); }
  // ---- line-up ----
  autoXI() { this.xi = bestXI(this.squad, this.tac.form); this.fixBench(); }
  fixBench() { const s = new Set(this.xi); const L = this.squad.filter(p => !s.has(p.id) && ready(p)).sort((a, b) => b.ov - a.ov), g = L.find(p => p.pos === 'GK'); this.bench = [g, ...L.filter(p => p !== g)].filter(Boolean).slice(0, 7).map(p => p.id); }
  checkXI() { // anybody hurt, banned or sold leaves the eleven; the best man left takes the shirt
    const S = FORMS[this.tac.form].slots, used = new Set(); let ch = 0; this.xi = this.xi.map(i => { const p = this.p(i); if (!p || !ready(p) || used.has(i)) { ch++; return null; } used.add(i); return i; }); this.xi.forEach((v, i) => { if (v) return; const L = this.squad.filter(p => ready(p) && !used.has(p.id)).sort((a, b) => eff(b, S[i][0]) - eff(a, S[i][0])); if (L[0]) { this.xi[i] = L[0].id; used.add(L[0].id); } }); this.fixBench(); return ch;
  }
  setForm(f) { if (f === this.tac.form) return; this.tac.form = f; const L = this.xi.filter(Boolean), keep = this.squad.filter(p => L.includes(p.id)); const n = bestXI(keep.length === 11 ? keep : this.squad, f); this.xi = n; this.checkXI(); this.save(); }
  // ---- market ----
  listing(ovMin, ovMax) { const ps = Object.keys(KEYSPOS), pos = ps[Math.floor(this.r() * ps.length)], ov = Math.round(ovMin + this.r() * (ovMax - ovMin)); const p = makePlayer(this.r, pos, ov, { taken: new Set([...this.squad, ...(this.market || [])].map(q => q.sh)), heads: new Set((this.market || []).slice(-9).map(q => q.look.h)), one: true }); p.ap = Math.round(value(p) * (1 + this.r() * .32) * 10) / 10; p.left = 2 + Math.floor(this.r() * 5); p.from = this.r() < .55 ? CLUBS[Math.floor(this.r() * CLUBS.length)].id : null; p.no = 0; return p; }
  refreshMarket(all) { const me = this.str('me').all, lo = Math.max(56, me - 5), hi = Math.min(91, me + 9); this.market = (all ? [] : this.market || []).map(p => ({ ...p, left: p.left - 1, no: 0 })).filter(p => p.left > 0); let n = 0; while (this.market.length < 24 && n++ < 60) { const p = this.listing(lo, this.r() < .2 ? hi + 3 : hi); if (!this.market.some(q => q.sh === p.sh)) this.market.push(p); } for (const pos of Object.keys(KEYSPOS)) if (!this.market.some(p => p.pos === pos)) { const p = this.listing(lo, hi); const q = makePlayer(this.r, pos, p.ov, {}); this.market.push({ ...q, ap: Math.round(value(q) * 1.15 * 10) / 10, left: 4, from: null, no: 0 }); } }
  bid(id, price) { // 'ok' bought, 'no' refused, 'out' they walked away, 'poor', 'full'
    const p = this.market.find(q => q.id === id); if (!p) return 'out'; if (price > this.money + 1e-6) return 'poor'; if (this.squad.length >= 26) return 'full'; const k = price / p.ap; if (k < .995) { const v = value(p) / p.ap, ch = clamp((k - v * .86) / .16, 0, .92); if (this.r() > ch) { p.no++; if (p.no >= 3) { this.market = this.market.filter(q => q !== p); this.save(); return 'out'; } p.ap = Math.round(Math.max(p.ap, value(p)) * 10) / 10; this.save(); return 'no'; } }
    this.market = this.market.filter(q => q !== p); this.money = Math.round((this.money - price) * 100) / 100; const { ap, left, from, no, ...q } = p; q.num = number(this.squad, q.pos); q.mor = 76; this.squad.push(q); this.say(`وقّع ${q.n} مع ${this.club.n}`, 'in'); this.checkXI(); this.save(); return 'ok';
  }
  canSell(p) { if (this.squad.length <= 15) return 'لازم يبقى عندك 15 لاعب على الأقل'; if (p.pos === 'GK' && this.squad.filter(q => q.pos === 'GK').length < 2) return 'ما عندك حارس ثاني'; return ''; }
  askOffer(id) { const p = this.p(id), k = this.round + ':' + this.season; if (!p) return null; const o = this.ask[id]; if (o && o.k === k) return o; const L = CLUBS.filter(c => Math.abs(c.ov - p.ov) < 12), c = (L.length ? L : CLUBS)[Math.floor(this.r() * (L.length || CLUBS.length))]; const q = { k, from: c.id, price: Math.max(.1, Math.round(value(p) * (.70 + this.r() * .32) * 10) / 10) }; this.ask[id] = q; this.save(); return q; }
  sellTo(id, from, price) { const p = this.p(id); if (!p || this.canSell(p)) return false; this.squad = this.squad.filter(q => q !== p); this.money = Math.round((this.money + price) * 100) / 100; this.offers = this.offers.filter(o => o.id !== id); if (this.world[from]) { const s = this.world[from].squad; p.num = number(s, p.pos); s.push(p); } this.say(`انتقل ${p.n} إلى ${club(from)?.n || 'نادي ثاني'}`, 'out'); this.checkXI(); this.save(); return true; }
  // ---- the season ----
  newSeason(first) {
    this.round = 0; this.res = []; this.res2 = []; const r = this.r; for (const i of ['me', ...CLUBS.map(c => c.id)]) for (const p of this.squadOf(i)) p.s = { ap: 0, g: 0, as: 0, r: 0 }; this.fx = fixtures(this.ids(this.div), r); this.fx2 = fixtures(this.ids(3 - this.div), r); this.refreshMarket(true); this.offers = []; this.checkXI(); this.done = null; if (first) this.say(`انطلق موسم ${this.club.n} الأول في الدرجة الأولى`, 'cup');
  }
  // everything that happens around one round. m: what came out of our match {g:[home,away], ev, by:{id:{...}}}
  finishRound(m) {
    const r = this.r, L = this.fx[this.round], out = [], rep = { up: [], inj: [], sus: [], money: [], res: [] }; const me = this.match, hm = me[0] === 'me';
    for (const [h, a] of L) { if (h === 'me' || a === 'me') { out.push({ h, a, g: m.g, ev: m.ev }); continue; } const A = { s: this.str(h), st: this.styleOf(h), xi: this.xiOf(h) }, B = { s: this.str(a), st: this.styleOf(a), xi: this.xiOf(a) }, q = quick(r, A, B); out.push({ h, a, g: q.g, ev: q.ev }); for (const [X] of [[A], [B]]) for (const p of X.xi) if (p) p.s.ap++; }
    for (const q of out) for (const e of q.ev) { const S = this.squadOf(e.t ? q.a : q.h), O = this.squadOf(e.t ? q.h : q.a); const p = (e.og ? O : S).find(x => x.id === e.p), b = S.find(x => x.id === e.by); if (p && !e.og) p.s.g++; if (b) b.s.as++; }
    this.res.push(out.map(q => ({ h: q.h, a: q.a, g: q.g }))); const L2 = this.fx2[this.round] || []; this.res2.push(L2.map(([h, a]) => ({ h, a, g: quick(r, { s: this.str(h), st: this.styleOf(h) }, { s: this.str(a), st: this.styleOf(a) }).g }))); rep.res = out;
    const [x, y] = hm ? m.g : [m.g[1], m.g[0]], w = x > y ? 1 : x < y ? -1 : 0; rep.w = w; const T = TRAIN[this.train], by = m.by || {}, on = new Set(Object.keys(by).map(Number));
    // money
    const pop = .75 + (11 - this.rank) * .05 + (w > 0 ? .08 : 0); const gate = hm ? (this.div === 1 ? 1.5 : .72) * pop : 0, sp = this.div === 1 ? .95 : .5, prize = w > 0 ? PRIZE.win * PRIZE[this.div] : w === 0 ? PRIZE.draw * PRIZE[this.div] : 0; if (gate) rep.money.push(['تذاكر الجمهور', gate]); rep.money.push(['راعي القميص', sp]); if (prize) rep.money.push([w > 0 ? 'مكافأة الفوز' : 'مكافأة التعادل', prize]); rep.money.push(['رواتب', -this.wages]); this.money = Math.round((this.money + gate + sp + prize - this.wages) * 100) / 100;
    // people
    for (const p of this.squad) {
      const b = by[p.id]; if (p.inj) p.inj--; if (p.sus) p.sus--; let en = p.en; if (b) { p.s.ap++; p.s.r += b.rate; en = Math.min(en, b.en ?? en - 24); p.mor = clamp(p.mor + w * 3 + (b.rate > 7.4 ? 3 : b.rate < 5.6 ? -3 : 0) + 1, 20, 100); if (b.red) { p.sus = 1 + (b.red === 2 ? 0 : 1); p.yc = 0; rep.sus.push(p); } else if (b.yel) { p.yc++; if (p.yc >= 3) { p.yc = 0; p.sus = 1; rep.sus.push(p); } } if (!b.red && r() < .016 + (en < 55 ? .03 : 0) + (b.hurt ? .25 : 0)) { p.inj = 1 + Math.floor(r() * 4); rep.inj.push(p); } } else { p.mor = clamp(p.mor + w * 1.5 - (p.ov > 60 && this.xi.length && r() < .4 ? 1 : 0), 20, 100); }
      p.en = clamp(en + 17 + (p.age < 25 ? 3 : p.age > 31 ? -3 : 0) + T.e + (b ? 0 : 8), 35, 100); p.mor += (70 - p.mor) * .06;
      const need = p.pot - p.ov, keys = T.k.filter(k => k !== 'gk' || p.pos === 'GK').filter(k => p.pos === 'GK' ? k === 'gk' || k === 'pas' : true); p.xp += (b ? .16 + Math.max(0, b.rate - 6) * .05 : .06) * (p.age < 22 ? 1.7 : p.age < 25 ? 1.3 : p.age < 29 ? .8 : .35) * (need > 0 ? 1 : .25); if (keys.length && r() < p.xp * .55) { p.xp = 0; const k = keys[Math.floor(r() * keys.length)], n = p.age < 23 && r() < .4 ? 2 : 1; if (p.a[k] < 97) { const o = p.ov; p.a[k] = Math.min(98, p.a[k] + n * (KEYS(p.pos).indexOf(k) < 2 ? 1 : 2)); p.ov = rate(p.pos, p.a); if (p.ov > p.pot) p.pot = p.ov; rep.up.push({ p, k, n: p.a[k], o, v: p.ov }); } }
    }
    for (const f in FORMS) if (this.fam[f] !== undefined && f !== this.tac.form) this.fam[f] = Math.max(30, this.fam[f] - 1.5); this.fam[this.tac.form] = clamp((this.fam[this.tac.form] ?? 40) + 4 + (T.fam || 0), 0, 100);
    // the rest of the world keeps moving
    for (const c of CLUBS) for (const p of this.world[c.id].squad) { if (p.inj) p.inj--; p.en = 100; }
    this.round++; this.refreshMarket(); this.offers = this.offers.filter(o => o.r > this.round && this.p(o.id)); if (r() < .38 && this.squad.length > 17) { const L = this.squad.filter(p => !this.offers.some(o => o.id === p.id)).sort((a, b) => b.ov * (.8 + r() * .4) - a.ov * (.8 + r() * .4)), p = L[Math.floor(r() * 5)]; if (p && !this.canSell(p)) { const c = CLUBS.filter(c => c.ov >= p.ov - 4); if (c.length) { const from = c[Math.floor(r() * c.length)].id; this.offers.push({ id: p.id, from, price: Math.round(value(p) * (1 + r() * .35) * 10) / 10, r: this.round + 2 }); this.say(`${club(from).n} يطلب ${p.sh}`, 'offer'); } } }
    for (const p of rep.inj) this.say(`إصابة ${p.sh}، يغيب ${p.inj === 1 ? 'مباراة' : p.inj === 2 ? 'مباراتين' : p.inj + ' مباريات'}`, 'inj'); for (const p of rep.sus) this.say(`${p.sh} موقوف ${p.sus === 1 ? 'مباراة' : 'مباراتين'}`, 'sus'); this.checkXI(); if (this.round >= this.fx.length) this.endSeason(rep); this.save(); return rep;
  }
  endSeason(rep) { const T = this.table(), rank = T.findIndex(t => t.id === 'me') + 1, tg = this.target, ok = rank <= tg.r; const top = this.scorers(1)[0]; let prize = (this.div === 1 ? 16 : 6) * (11 - rank) / 10 + (ok ? tg.prize : 0); const champ = this.div === 1 && rank === 1, up = this.div === 2 && rank <= 2, down = this.div === 1 && rank >= 9; if (champ) this.trophies++; this.money = Math.round((this.money + prize) * 100) / 100; this.done = rep.end = { rank, div: this.div, ok, tg, prize, champ, up, down, first: T[0].id, top: top ? { n: top.p.n, g: top.p.s.g, id: top.id } : null, pts: T[rank - 1].pts, best: this.squad.slice().filter(p => p.s.ap > 3).sort((a, b) => b.s.r / b.s.ap - a.s.r / a.s.ap)[0]?.id }; this.hist.push({ s: this.season, div: this.div, rank, pts: T[rank - 1].pts }); }
  nextSeason() { // promotion, birthdays, growth and decline
    const e = this.done, r = this.r, T1 = this.table(1).map(t => t.id), T2 = this.table(2).map(t => t.id); const dn = T1.slice(-2), up = T2.slice(0, 2); for (const i of dn) i === 'me' ? 0 : this.world[i].div = 2; for (const i of up) i === 'me' ? 0 : this.world[i].div = 1; if (dn.includes('me')) this.div = 2; else if (up.includes('me')) this.div = 1; this.season++;
    for (const i of ['me', ...CLUBS.map(c => c.id)]) { const S = this.squadOf(i); for (const p of S) { p.age++; const g = p.age <= 24 ? Math.round((p.pot - p.ov) * (.15 + r() * .3)) : p.age >= 32 ? -Math.round(r() * 2.6) : 0; if (g) { for (const k of KEYS(p.pos).slice(0, 4)) p.a[k] = clamp(p.a[k] + g, 20, 98); p.ov = rate(p.pos, p.a); p.pot = Math.max(p.pot, p.ov); if (p.age >= 32) p.pot = p.ov; } p.en = 100; p.inj = p.sus = p.yc = 0; } if (i !== 'me') { const c = club(i), W = this.world[i]; for (let q = 0; q < S.length; q++) if (S[q].age > 34) { const n = makePlayer(r, S[q].pos, Math.round(W.ov - 1 + r.n() * 2), { age: 19 + Math.floor(r() * 5) }); n.num = S[q].num; S[q] = n; } while (S.length < 16) { const n = makePlayer(r, ['GK', 'CB', 'CM', 'ST'][S.length % 4], W.ov - 3, {}); n.num = number(S, n.pos); S.push(n); } } } this.squad.filter(p => p.age > 36).forEach(p => { if (this.squad.length > 15) { this.squad = this.squad.filter(q => q !== p); this.say(`اعتزل ${p.n}`, 'out'); } }); this.newSeason(); this.say(`بدأ الموسم ${this.season} في ${this.div === 1 ? 'دوري الأضواء' : 'الدرجة الأولى'}`, 'cup'); this.save();
  }
  // ---- teams for the engine ----
  side(id) { // what the match needs to know about a club
    const D = DIFF.find(d => d.k === this.diff); return sideOf({ meta: this.meta(id), xi: this.xiOf(id), bench: id === 'me' ? this.bench.map(i => this.p(i)) : this.world[id].squad.filter(p => ready(p)).sort((a, b) => b.ov - a.ov), tac: this.tacOf(id), lv: id === 'me' ? .80 : D.lv, plus: id === 'me' ? 0 : D.ov, fam: id === 'me' ? this.famNow : 65 });
  }
  instant() { const hm = this.home, o = this.opp, D = DIFF.find(d => d.k === this.diff), A = this.str('me'), B = this.str(o); for (const k of ['a', 'm', 'd']) { A[k] += (this.famNow - 60) * .04; B[k] += D.ov + (D.lv - .66) * 7; } const me = { s: A, st: this.styleOf('me'), xi: this.lineup }, op = { s: B, st: this.styleOf(o), xi: this.xiOf(o) }, q = hm ? quick(this.r, me, op) : quick(this.r, op, me); const by = {}, my = hm ? 0 : 1, gd = q.g[my] - q.g[1 - my]; for (const p of this.lineup) if (p) by[p.id] = { rate: clamp(6.3 + gd * .3 + this.r.n() * .5 + q.ev.filter(e => e.t === my && e.p === p.id).length * .9 + q.ev.filter(e => e.t === my && e.by === p.id).length * .5, 4, 10), en: p.en - 26 + p.a.phy * .08, yel: this.r() < .12 ? 1 : 0 }; return { ...q, by, sim: true }; }
}
const KEYSPOS = { GK: 1, CB: 1, LB: 1, RB: 1, DM: 1, CM: 1, AM: 1, LW: 1, RW: 1, ST: 1 };
export function sideOf({ meta, xi, bench, tac, lv, plus = 0, fam = 60 }) { const conv = p => ({ id: p.id, name: p.sh, pos: p.pos, a: plus ? Object.fromEntries(Object.entries(p.a).map(([k, v]) => [k, Math.min(98, v + plus)])) : p.a, h: p.h, foot: p.foot, en: p.en, mor: 1 + (p.mor - 70) * .0009 + (fam - 60) * .0007 }); const used = new Set(xi.filter(Boolean).map(p => p.id)), B = bench.filter(p => p && !used.has(p.id)).slice(0, 5); return { meta, name: meta.n, tac: { ...tac }, lv, squad: xi.map(conv), bench: B.map(conv), people: [...xi, ...B].map((p, i) => ({ id: p.id, num: p.num || i + 1, short: p.sh, look: p.look, boot: p.boot, foot: p.foot, ht: p.h, gk: p.pos === 'GK', src: p })) }; }
void ATT;
