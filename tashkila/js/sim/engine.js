// The match itself: ball, bodies, rules and brains. Sixty steps a second, no drawing. Positions in metres,
// x along the pitch, z across it, y up. A team with dir = 1 attacks towards +x. "a" coordinates are seen from the attacking team.
import { PX, PZ, BR, HW, BAR, PR, DEPTH, DT, TAU, clamp, lerp, sm, hyp, angd, logit, rng, fly, rollV, rollT, rollDist, loft, aimAt, openXg } from './util.js';
import { FORMS, DEFTAC, fit, BASE } from './forms.js';

const A = v => clamp((v - 35) / 60, 0, 1.08); // rating 35..95 to 0..1
const isDef = r => /B$/.test(r), isAtt = r => /^(ST|LW|RW|AM|LM|RM)$/.test(r);
// time a keeper needs from the first push until the hands are there (same curve the dive animation uses)
export const diveTime = (D, H) => { D = Math.abs(D); return D < 1.05 ? .26 + D * .13 + Math.max(0, H - 1.9) * .18 : .30 + D * .112 + Math.max(0, H - 1.5) * .05; };
const DV = { sh: 0, on: 0, pass: 0, ok: 0, poss: 0, tack: 0, foul: 0, corn: 0, yel: 0, red: 0, save: 0, off: 0, xg: 0 };

export class Match {
  constructor(o) {
    this.o = o; this.r = rng(o.seed || 1); this.half = o.half || 180; this.t = 0; this.clock = 0; this.period = 1; this.ev = []; this.score = [0, 0]; this.stat = [{ ...DV }, { ...DV }]; this.goals = [];
    this.user = o.user ?? null; this.ctl = null; this.cmd = { x: 0, z: 0, sprint: false, q: [] }; this.wind = o.wind || 0;
    this.T = o.teams.map((t, i) => this.makeTeam(t, i)); this.P = [...this.T[0].p, ...this.T[1].p]; this.P.forEach((p, i) => p.i = i);
    this.b = { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, own: null, held: null, last: null, lastT: 0, air: false };
    this.path = []; this.pathT = 0; this.dirty = true; this.to = null; this.off = []; this.line = [0, 0]; this.poss = 0; this.added = 0; this.homeKick = this.r() < .5 ? 0 : 1; this.kickoff(this.homeKick, true);
  }
  makeTeam(t, i) {
    const T = { i, n: t.name, dir: i ? -1 : 1, tac: { ...DEFTAC, ...t.tac }, lv: t.lv ?? .7, bench: t.bench || [], subs: 0, att: .5, p: [], runT: 1, pressers: [], chase: [], sent: 0 };
    T.form = FORMS[T.tac.form] || FORMS['433']; t.squad.forEach((s, k) => T.p.push(this.makePlayer(T, s, k))); return T;
  }
  makePlayer(T, s, k) {
    const role = T.form.slots[k][0], f = fit(s.pos, role) * (s.mor ?? 1), a = s.a, q = v => A(v * (.55 + .45 * f)); const r = this.r;
    const p = { T, t: T.i, k, s, role, id: s.id, fit: f, pac: A(a.pac), sho: q(a.sho), pas: q(a.pas), dri: q(a.dri), def: q(a.def), phy: A(a.phy), gk: role === 'GK' ? q(a.gk) : A((a.gk || 20) * .5), foot: s.foot || 1, hgt: (s.h || 180) / 100, tr: s.tr || '',
      x: 0, z: 0, vx: 0, vz: 0, yaw: 0, sp: 0, en: (s.en ?? 100) / 100, act: null, cool: 0, stun: 0, tx: 0, tz: 0, ts: 0, tf: null, think: r() * .2, tch: 0, hold: 0, run: null, spot: [0, 0], spT: r(), yel: 0, out: false, rate: 6, plan: null, tackT: 0, goals: 0, asst: 0, d: { pass: 0, ok: 0, tack: 0, sh: 0, save: 0 } };
    p.vmaxB = 6.95 + 2.25 * p.pac; p.accB = 5.4 + 2.4 * p.pac + .6 * p.dri; if (p.role === 'GK') { p.vmaxB *= .93; } return p;
  }
  // ---- small helpers ----
  vmax(p) { return p.vmaxB * (.84 + .16 * p.en) * (this.b.own === p ? .945 + .05 * p.dri : 1); }
  acc(p) { return p.accB * (.8 + .2 * p.en); }
  emit(k, o = {}) { this.ev.push({ k, t: this.t, min: this.minute(), ...o }); }
  // knock-out games that end level: one more spell, the first goal wins
  startExtra() { this.period = 3; this.clock = 0; this.added = 1e6; this.ph = { k: 'play', t: 0 }; for (const T of this.T) T.dir *= -1; for (const p of this.P) p.en = Math.min(1, p.en + .12); this.kickoff(this.r() < .5 ? 0 : 1, true); }
  minute() { if (this.period === 3) return 90 + Math.floor(this.clock / this.half * 45) + 1; return Math.min(this.period === 1 ? 45 : 90, Math.floor((this.period - 1) * 45 + this.clock / this.half * 45) + 1); }
  mates(p) { return p.T.p; } opp(T) { return this.T[1 - T.i]; }
  dgoal(p) { return hyp(PX - p.x * p.T.dir, p.z); }
  near(x, z, L, not) { let b = null, d = 1e9; for (const q of L) if (!q.out && q !== not) { const e = hyp(q.x - x, q.z - z); if (e < d) { d = e; b = q; } } return [b, d]; }
  // time a player needs to reach a point
  ttr(p, x, z) {
    const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d < .35) return 0; const v = this.vmax(p) * .97, a = this.acc(p) * .86, s = clamp((p.vx * dx + p.vz * dz) / d, -4, v), da = (v * v - s * s) / (2 * a), rest = p.stun > 0 ? p.stun : p.act ? Math.max(0, p.act.T - p.act.t) * .8 : 0;
    const D = d - .3; return rest + .06 + (D < da ? (-s + Math.sqrt(s * s + 2 * a * D)) / a : (v - s) / a + (D - da) / v);
  }
  predict() { // where the free ball is going
    this.dirty = false; const b = this.b, c = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, wx: b.wx, wy: b.wy, wz: b.wz }; this.path = [[c.x, c.y, c.z]]; this.pathT = this.t;
    for (let i = 0; i < 130; i++) { for (let k = 0; k < 2; k++) fly(c, 1 / 60); this.path.push([c.x, c.y, c.z]); if (Math.abs(c.x) > PX + 3 || Math.abs(c.z) > PZ + 3) break; if (hyp(c.vx, c.vz) < .15 && c.y < .2) break; }
  }
  // earliest point where p can meet the free ball. hmax: highest ball worth taking
  meet(p, hmax = 1.05) {
    if (!this.path.length) this.predict(); const P = this.path, i0 = clamp(Math.floor((this.t - this.pathT) * 30), 0, P.length - 1); let last = null;
    for (let i = i0; i < P.length; i++) { const q = P[i]; if (Math.abs(q[0]) > PX + .2 || Math.abs(q[2]) > PZ + .4) break; last = q; if (q[1] > hmax) continue; const tt = (i - i0) / 30, r = this.ttr(p, q[0], q[2]); if (r <= tt + .02) return { t: tt, x: q[0], y: q[1], z: q[2], m: tt - r }; }
    if (!last) { const q = P[i0]; return { t: 9, x: clamp(q[0], -PX, PX), y: q[1], z: clamp(q[2], -PZ, PZ), m: -9 }; } const r = this.ttr(p, last[0], last[2]); return { t: r, x: last[0], y: last[1], z: last[2], m: -1 };
  }
  // ---- main step -------------------------------------------------------
  step() {
    const dt = DT, b = this.b; this.t += dt; const ph = this.ph;
    if (ph.k === 'play') { this.clock += dt; const o = b.own || b.held; if (o) this.poss = o.t; this.stat[this.poss].poss += dt; }
    if (this.dirty && !b.own && !b.held) this.predict();
    this.tick = (this.tick || 0) + 1; for (const T of this.T) if ((this.tick + T.i * 3) % 6 === 0) this.brain(T);
    if (ph.k !== 'play') this.setPhase(dt);
    if (this.user !== null) this.userStep(dt);
    for (const p of this.P) if (!p.out) this.mind(p, dt);
    for (const p of this.P) if (!p.out) this.move(p, dt);
    this.separate(); this.ballStep(dt);
    if (ph.k === 'play' && this.ph === ph) { this.rules(); if (this.clock >= this.half + this.added && this.ph.k === 'play' && this.safeEnd()) this.endHalf(); }
  }
  safeEnd() { const b = this.b, o = b.own; if (this.clock > this.half + this.added + 12) return true; return o ? this.dgoal(o) > 34 : b.held ? true : !this.shot; }
  endHalf() { this.emit('whistle', { n: this.period === 1 ? 'half' : 'full' }); this.ph = { k: this.period === 1 ? 'half' : 'end', t: 0 }; this.drop(); for (const p of this.P) { p.act = null; p.run = null; } }
  secondHalf() { this.period = 2; this.clock = 0; this.added = 0; for (const T of this.T) T.dir *= -1; for (const p of this.P) p.en = Math.min(1, p.en + .10); this.kickoff(1 - this.homeKick, true); }
  drop() { this.b.own = null; this.b.held = null; this.to = null; this.shot = null; }
  // ---- movement ----------------------------------------------------------
  go(p, x, z, s, face = null) { p.tx = x; p.tz = z; p.ts = s; p.tf = face; }
  move(p, dt) {
    p.cool = Math.max(0, p.cool - dt); p.stun = Math.max(0, p.stun - dt); p.tackT = Math.max(0, p.tackT - dt); const a = p.act, sp0 = hyp(p.vx, p.vz); let wx, wz, acc = this.acc(p);
    if (a) {
      a.t += dt; if (a.k === 'slide') { const k = a.t < .5 ? 1.3 : 5; p.vx *= Math.exp(-k * dt); p.vz *= Math.exp(-k * dt); } else if (/fall|dive|down/.test(a.k)) { const k = a.k === 'dive' ? 6 : 3.2; p.vx *= Math.exp(-k * dt); p.vz *= Math.exp(-k * dt); }
      if (/slide|fall|dive|down/.test(a.k)) { p.x += p.vx * dt; p.z += p.vz * dt; p.sp = hyp(p.vx, p.vz); if (a.t >= a.T) p.act = null; return; }
      if (a.t >= a.T) p.act = null;
    }
    let dx = p.tx - p.x, dz = p.tz - p.z, d = hyp(dx, dz), want = Math.min(p.ts, this.vmax(p)); if (d < 2.2 && !p.keep) want = Math.min(want, d * 2.6); if (a?.k === 'kick') want = Math.min(want, a.soft ? 9 : 3.4); if (a?.k === 'tackle') want = Math.min(want, 4.5); if (p.stun > 0) want *= .25;
    if (d < .12) { wx = wz = 0; } else { wx = dx / d * want; wz = dz / d * want; }
    const ex = wx - p.vx, ez = wz - p.vz, e = hyp(ex, ez), slow = ex * p.vx + ez * p.vz < 0, m = acc * (slow ? 1.55 : 1) * dt; if (e > m) { p.vx += ex / e * m; p.vz += ez / e * m; } else { p.vx = wx; p.vz = wz; }
    p.x += p.vx * dt; p.z += p.vz * dt; p.sp = hyp(p.vx, p.vz); p.x = clamp(p.x, -PX - 5, PX + 5); p.z = clamp(p.z, -PZ - 4, PZ + 4);
    let f = p.tf; if (f === null) f = p.sp > 1.1 ? Math.atan2(p.vx, p.vz) : Math.atan2(this.b.x - p.x, this.b.z - p.z); const w = (p.sp > 5 ? 6.5 : 9.5) * dt, da = angd(p.yaw, f); p.yaw += clamp(da, -w, w) * (Math.abs(da) < .2 ? .5 : 1);
    if (this.ph.k === 'play') { const k = p.sp / p.vmaxB; p.en = Math.max(.18, p.en - dt * (150 / this.half) * (.72 + .28 * p.T.tac.press + .28 * p.T.tac.tempo) * (.00042 + .0036 * k * k * k) * (1.25 - .55 * p.phy)); } else p.en = Math.min(1, p.en + dt * .0006);
  }
  separate() {
    const P = this.P, b = this.b; for (let i = 0; i < 22; i++) { const p = P[i]; if (p.out) continue; for (let j = i + 1; j < 22; j++) { const q = P[j]; if (q.out) continue; const dx = q.x - p.x, dz = q.z - p.z; if (dx > .9 || dx < -.9 || dz > .9 || dz < -.9) continue; const d = hyp(dx, dz) || .01, m = p.t === q.t ? .85 : .62; if (d >= m) continue; const lp = p.act && /fall|slide|dive|down/.test(p.act.k), lq = q.act && /fall|slide|dive|down/.test(q.act.k); if (lp && lq) continue; let w = lp ? 0 : lq ? 1 : .5 + (q.phy - p.phy) * .3; w = clamp(w, 0, 1); const u = (m - d) * .5; p.x -= dx / d * u * w * 1.4; p.z -= dz / d * u * w * 1.4; q.x += dx / d * u * (1 - w) * 1.4; q.z += dz / d * u * (1 - w) * 1.4;
      // shoulder to shoulder: the weaker man loses a step, sometimes the ball
      if (p.t !== q.t && (b.own === p || b.own === q)) { const o = b.own, v = o === p ? q : p; o.vx *= 1 - 1.0 * DT * (1.5 - o.phy); o.vz *= 1 - 1.0 * DT * (1.5 - o.phy); if (this.r() < DT * .5 * (.42 + v.phy + v.def * .5 - o.phy - o.dri * .35)) this.lose(o, v, .5); } } }
  }
  // ---- the ball --------------------------------------------------------------
  ballStep(dt) {
    const b = this.b;
    if (b.held) { const p = b.held, s = Math.sin(p.yaw), c = Math.cos(p.yaw), y = p.holdY ?? 1.12, r = p.holdR ?? .36; const k = Math.min(1, dt * 16); b.x = lerp(b.x, p.x + s * r, k); b.z = lerp(b.z, p.z + c * r, k); b.y = lerp(b.y, y, k); b.vx = p.vx; b.vz = p.vz; b.vy = 0; b.wx = b.wy = b.wz = 0; return; }
    if (b.still) return;
    if (b.own) this.dribble(b.own, dt);
    const fast = hyp(b.vx, b.vy, b.vz) > 5 || b.y > .3, n = fast ? 4 : 2, h = dt / n;
    for (let i = 0; i < n; i++) { const hit = fly(b, h); if (hit > 1.1) this.emit('bounce', { v: hit, x: b.x, z: b.z }); if (this.frame(b, h)) this.dirty = true; if (!b.own && !b.held && this.ph.k === 'play') { this.contacts(h); if (b.own || b.held) break; } }
    b.air = b.y > .5;
  }
  frame(b, h) { // posts, bar and net at both ends
    const s = Math.sign(b.x), x = b.x * s, gx = PX - PR; if (x < PX - 1) return false; let c = false;
    const pole = (a, q, ia, iq, w) => { const d = hyp(a, q), m = BR + PR; if (d >= m || d < 1e-6) return; const n = [a / d, q / d], v = b[ia] * n[0] + b[iq] * n[1]; b[ia[1]] += n[0] * (m - d); b[iq[1]] += n[1] * (m - d); if (v < 0) { b[ia] -= 1.72 * v * n[0]; b[iq] -= 1.72 * v * n[1]; c = true; if (this.t - (this.wood || 0) > .2) { this.wood = this.t; this.emit('wood', { v: -v, bar: w, p: this.b.last }); } } };
    if (x < PX + .4) { if (b.y < BAR + .2) for (const k of [-1, 1]) pole(b.x - s * gx, b.z - k * (HW + PR), 'vx', 'vz', 0); if (Math.abs(b.z) < HW + .15) pole(b.x - s * gx, b.y - BAR - PR, 'vx', 'vy', 1); }
    if (b.inNet) { const pen = (d, v, sg) => { if (d <= 0) return; const o = b[v] * sg; b[v] = o > 0 ? sg * Math.max(0, o - (d * 300 + o * 11) * (1 + d * 5) * h) : sg * Math.max(o - d * 26 * h, -1.1); for (const q of ['vx', 'vy', 'vz']) if (q !== v) b[q] *= 1 - Math.min(.9, 4.2 * h); if (!b.netHit) { b.netHit = 1; this.emit('net', { v: Math.abs(o) }); } }; pen(x + BR - PX - DEPTH, 'vx', s); pen(b.z + BR - HW - .04, 'vz', 1); pen(-b.z + BR - HW - .04, 'vz', -1); pen(b.y + BR - 2.4, 'vy', 1); if (x < PX + BR && b.vx * s < 0) b.vx *= .9; }
    else if (x > PX + BR && this.ph.k !== 'play' && Math.abs(b.z) < HW + 1.2 && x < PX + DEPTH + .2) { b.vx *= 1 - 3 * h; b.vz *= 1 - 3 * h; }
    return c;
  }
  // running with the ball: a push every stride, further ahead the faster you go
  dribble(p, dt) {
    const b = this.b, dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz); p.hold += dt; if (d > 2.5 || (b.y > 1.2 && d > 1)) { this.release(); return; }
    if (p.act?.k === 'kick') { const a = p.act, left = a.tc - a.t; if (left > 0) { const s = Math.sin(a.dir), c = Math.cos(a.dir), tx = p.x + p.vx * left + s * .40, tz = p.z + p.vz * left + c * .40, T = Math.max(left, .05); b.vx = clamp((tx - b.x) / T, -10, 10); b.vz = clamp((tz - b.z) / T, -10, 10); if (b.y > BR + .02) b.vy = Math.min(b.vy, -1.5); } return; }
    p.tch -= dt; const v = p.sp; let wx = p.tx - p.x, wz = p.tz - p.z; const wl = hyp(wx, wz), ws = wl < .3 ? 0 : Math.min(p.ts, this.vmax(p)); if (wl > .01) { wx /= wl; wz /= wl; } else { wx = Math.sin(p.yaw); wz = Math.cos(p.yaw); }
    const turn = p.lastDir !== undefined ? Math.abs(angd(p.lastDir, Math.atan2(wx, wz))) : 0; if (turn > .55 && d < 1 && p.tch > .10) p.tch = .02;
    if (p.tch <= 0 && d < 1.25 + v * .05 && b.y < .7) {
      const spr = ws > 6, T = ws < .6 ? .34 : clamp(.24 + v * .022 + (spr ? .07 : 0), .24, .5), vx = lerp(p.vx, wx * ws, .62), vz = lerp(p.vz, wz * ws, .62), lead = ws < .6 ? .40 : (.42 + ws * (spr ? .10 : .055)) * (1.28 - .42 * p.dri), er = (.10 + .24 * (1 - p.dri)) * (v / 7) * this.r.n();
      const tx = p.x + vx * T + wx * lead - wz * er, tz = p.z + vz * T + wz * lead + wx * er; let bx = (tx - b.x) / T, bz = (tz - b.z) / T; const m = hyp(bx, bz), k = m > .01 ? (m + .55 * T) / m : 1; b.vx = bx * k; b.vz = bz * k; if (b.y > .15) b.vy = Math.min(0, b.vy) - 1; p.tch = T * .93; p.lastDir = Math.atan2(wx, wz); p.touch = this.t; b.last = p; b.lastT = this.t; if (v > 1.2 || m > 1) this.emit('touch', { p, m });
    }
  }
  release() { this.b.own = null; this.dirty = true; }
  lose(o, v, loose = .3) { // the ball is knocked off the man who has it
    const b = this.b; b.own = null; o.cool = .45; o.stun = Math.max(o.stun, .18); const a = Math.atan2(v.vx * .5 + this.r.n() * 2 - o.vx * .2, v.vz * .5 + this.r.n() * 2 - o.vz * .2), s = 2.2 + this.r() * 3 * loose; b.vx = v.vx * .7 + Math.sin(a) * s; b.vz = v.vz * .7 + Math.cos(a) * s; b.last = v; b.lastT = this.t; this.dirty = true; this.to = null; this.off = [];
  }
  // first touch and blocks for a free ball
  contacts(h) {
    const b = this.b, sp = hyp(b.vx, b.vy, b.vz); let best = null, bd = 1e9;
    for (const p of this.P) { if (p.out || p.cool > 0 || p.stun > .05) continue; if (p.act && !/tackle|ready/.test(p.act.k) && !(p.k === 0 && /dive/.test(p.act.k))) continue; const dx = b.x - p.x, dz = b.z - p.z, lim = p.act?.k === 'dive' ? 4 : 1.5; if (dx > lim || dx < -lim || dz > lim || dz < -lim) continue; const d = hyp(dx, dz); if (p.role === 'GK' && (this.inBox(p, b) || p.act)) { if (this.gather(p, d, sp)) return; continue; } const reach = b.y < 1.0 ? .52 + (p === this.to?.m ? .30 : .0) + .10 * p.dri : b.y < 1.75 ? .42 : 0; if (d < reach && d < bd) { bd = d; best = p; } }
    if (!best) return; const p = best, rel = hyp(b.vx - p.vx, b.vz - p.vz), mine = this.to?.m === p || b.last?.t === p.t;
    if (this.off.includes(p) && b.last?.t === p.t) { this.offside(p); return; }
    if (this.shot && this.shot.p.t !== p.t && sp > 12) { this.block(p, sp); return; }
    if (b.last?.t !== p.t && sp > 10 && this.r() > .46 + .42 * p.def - (sp - 10) * .035) { this.block(p, sp); return; }
    if (b.y > 1.0) { if (sp > 17) { this.block(p, sp); return; } }
    this.control(p, rel);
  }
  block(p, sp) { const b = this.b; const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz) || .1, n = [dx / d, dz / d]; const vn = b.vx * n[0] + b.vz * n[1]; if (vn < 0) { b.vx -= 1.35 * vn * n[0]; b.vz -= 1.35 * vn * n[1]; } b.vx *= .55; b.vz *= .55; b.vx += this.r.n() * 1.6; b.vz += this.r.n() * 1.6; b.vy = Math.abs(b.vy) * .4 + this.r() * 2.6; p.cool = .25; b.last = p; b.lastT = this.t; this.dirty = true; this.to = null; this.off = []; if (this.shot) this.emit('block', { p, s: this.shot.p }); this.shot = null; }
  control(p, rel = 5) {
    const b = this.b, from = b.last; const mate = from && from.t === p.t && from !== p; const press = this.pressure(p);
    if (mate && this.passer === from) { this.stat[p.t].ok++; from.d.ok++; from.rate += .035; } else if (from && from.t !== p.t) { p.rate += .06; if (this.passer === from) this.emit('steal', { p }); from.rate -= .03; }
    this.passer = null; b.own = p; p.hold = 0; p.tch = 0; p.assistBy = mate ? from : null; p.assT = this.t; b.last = p; b.lastT = this.t; this.to = null; this.off = []; this.shot = null; p.run = null; p.plan = null; for (const q of p.T.p) q.recv = 0;
    const hard = clamp((rel - 5) / 16 + (b.y > .5 ? .22 : 0) + press * .22, 0, 1), e = hard * (1.02 - .82 * p.dri) * Math.abs(this.r.n()) * 1.25; const face = p === this.ctl && (this.cmd.x || this.cmd.z) ? Math.atan2(this.cmd.x, this.cmd.z) : p.yaw, a = Math.atan2(b.vx, b.vz) * 0 + face + this.r.n() * .35 * hard, s = .8 + e * 3.4; b.vx = p.vx * .85 + Math.sin(a) * s; b.vz = p.vz * .85 + Math.cos(a) * s; b.vy = b.y > .5 ? -.5 : 0; b.wx = b.wz = b.wy = 0; p.tch = .16 + e * .12; p.think = p === this.ctl ? 0 : lerp(.24, .05, p.T.lv) * (1.2 - .5 * p.pas) + this.r() * .06; if (e > .75) { p.tch = .5; }
    this.emit('trap', { p, y: b.y, hard }); if (this.user === p.t && !this.lock) this.setCtl(p);
  }
  pressure(p) { let s = 0; for (const q of this.opp(p.T).p) if (!q.out) { const d = hyp(q.x - p.x, q.z - p.z); if (d < 4) s += (1 - d / 4) ** 1.5; } return Math.min(1, s); }
  inBox(p, b) { const s = p.T.dir; return -b.x * s > PX - 16.5 && Math.abs(b.z) < 20.16 && -b.x * s < PX + .3; }
  // ---- striking ---------------------------------------------------------------
  // spec: {type, tx, tz, va, m, pitch, power, ty}
  kick(p, spec) {
    if (p.act && p.act.k !== 'ready') return false; const b = this.b, dir = Math.atan2(spec.tx - p.x, spec.tz - p.z), turn = Math.abs(angd(p.yaw, dir)), slow = spec.type === 'shot' ? .15 + .10 * (spec.power ?? .6) : spec.type === 'lob' || spec.type === 'cross' || spec.type === 'clear' ? .16 : .095; const one = p.hold < .3; let tc = slow + Math.max(0, turn - .9) * .07; if (one) tc *= .82; tc = Math.max(.07, tc);
    p.act = { k: 'kick', type: spec.type, t: 0, tc, T: tc + (spec.type === 'shot' ? .42 : .26), dir, spec, soft: p.sp > 5 && turn < .9, foot: this.footFor(p, dir), one, back: turn > 2.1 }; if (spec.m) spec.m.recv = .4; if (spec.type !== 'shot' || turn < 1.8) p.tf = dir; return true;
  }
  footFor(p, dir) { const b = this.b, s = Math.sin(p.yaw), c = Math.cos(p.yaw), lx = (b.x - p.x) * c - (b.z - p.z) * s, f = p.foot; if (Math.abs(lx) < .22) return f; return lx > 0 ? -1 : 1; } // +1 right foot, body left is +x local
  strike(p) { // the moment of contact
    const a = p.act, S = a.spec, b = this.b, r = this.r; a.done = true; if (b.own !== p) return; const weak = a.foot !== p.foot ? 1 : 0, pr = this.pressure(p), turn = Math.abs(angd(p.yaw, a.dir)), bal = clamp(p.sp / 9, 0, 1); b.own = null; p.cool = .32; const T = p.T; let dx = S.tx - b.x, dz = S.tz - b.z, d = Math.max(1, hyp(dx, dz)), an = Math.atan2(dx, dz); const sloppy = (1 + pr * .7 + weak * .5 + (turn > 1 ? .5 : 0) + bal * .25 + (a.one ? .3 : 0) + (1 - p.en) * .5) * lerp(.74, 1.22, T.tac.tempo); b.last = p; b.lastT = this.t; b.y = Math.max(BR, Math.min(b.y, .5)); this.dirty = true; this.off = this.offsideList(T); this.passer = null; this.to = null; this.shot = null; b.wx = b.wy = b.wz = 0; const ax = b.x * T.dir;
    if (S.type === 'shot') { this.shoot(p, S, sloppy); return; }
    p.d.pass++; this.stat[p.t].pass++; this.passer = p;
    if (S.type === 'pass' || S.type === 'through') { const sg = (.055 - .043 * p.pas) * sloppy; an += r.n() * sg; let v = clamp(rollV(d, S.va || 7), 5.5, 25) * (1 + r.n() * (.075 - .055 * p.pas) * sloppy); b.vx = Math.sin(an) * v; b.vz = Math.cos(an) * v; b.vy = 0; b.y = BR; b.wx = b.vz / BR * .6; b.wz = -b.vx / BR * .6; this.to = { m: S.m, x: S.tx, z: S.tz, type: S.type }; }
    else { const sg = (.075 - .055 * p.pas) * sloppy; an += r.n() * sg; d = Math.max(7, d * (1 + r.n() * (.09 - .06 * p.pas) * sloppy)); const L = loft(d, S.pitch || .6, S.y1 ?? BR), c = Math.cos(S.pitch || .6), hx = Math.sin(an), hz = Math.cos(an); b.vx = hx * c * L.sp; b.vz = hz * c * L.sp; b.vy = Math.sin(S.pitch || .6) * L.sp; b.wx = -hz * 22; b.wz = hx * 22; b.wy = S.curl || 0; if (S.curl) { b.vx -= hz * -S.curl * .012 * L.t * 6; b.vz += hx * -S.curl * .012 * L.t * 6; } this.to = { m: S.m, x: S.tx, z: S.tz, type: S.type }; if (S.type === 'clear') this.passer = null; }
    this.emit('kick', { p, type: S.type, v: hyp(b.vx, b.vy, b.vz), m: S.m, d }); if (S.m && p.t === this.user && !this.lock) this.setCtl(S.m);
  }
  shoot(p, S, sloppy, head) {
    const b = this.b, T = p.T, r = this.r, gx = PX * T.dir, d = PX - b.x * T.dir, xg = this.xg(p) * (head ? .55 : 1); const pow = S.power ?? .6; const v = head ? 9.5 + 5 * p.phy : 14 + 11 * pow + 4.5 * p.sho * (.4 + .6 * pow); const dist = hyp(d, b.z - S.tz); const sg = (head ? .075 : .042) + (head ? .055 : .062) * (1 - p.sho); const over = Math.max(0, pow - .82) * .22; const ez = r.n() * sg * sloppy * dist * (.55 + .55 * pow), ey = r.n() * sg * sloppy * dist * .62 + over * dist * (1.1 - p.sho * .6);
    const tz = S.tz + ez, ty = clamp((S.ty ?? 1) + ey, .12, 5.5), k = aimAt(b, gx, ty, tz, v, (S.curl || 0) * (p.foot > 0 ? 1 : -1), 4); b.vx = k.vx; b.vy = k.vy; b.vz = k.vz; b.wx = k.wx; b.wy = k.wy; b.wz = k.wz;
    this.stat[p.t].sh++; p.d.sh++; this.stat[p.t].xg += xg; const on = Math.abs(tz) < HW - .02 && ty < BAR - .02; this.shot = { p, t: this.t, on, xg, tz, ty, v, by: p.assistBy && this.t - p.assT < 9 ? p.assistBy : null, d: dist }; if (on) { this.stat[p.t].on++; p.rate += .12; } else p.rate -= .04; this.dirty = true; this.emit('shot', { p, v, on, xg, d: dist, head, pen: S.pen }); this.alertKeeper(this.opp(T).p[0], S.pen);
  }
  xg(p) { const b = this.b, T = p.T, d = PX - b.x * T.dir, z = b.z; let x = openXg(d, z); for (const q of this.opp(T).p) { if (q.out || q.role === 'GK') continue; const e = PX - q.x * T.dir; if (e > d || e < 0) continue; const w = z * e / Math.max(.5, d); if (Math.abs(q.z - w) < .5 + e / d * .4 + (d - e) * .06) x *= .62; } return x; }
  // ---- offside -------------------------------------------------------------
  offLine(T) { // furthest forward a player of T may be, in T's attacking coordinates
    const o = this.opp(T).p, s = T.dir; let a = -99, b = -99; for (const q of o) { if (q.out) continue; const x = q.x * s; if (x > a) { b = a; a = x; } else if (x > b) b = x; } return Math.max(b, this.b.x * s, 0); }
  offsideList(T) { if (this.ph.k !== 'play' || this.noOff > this.t) return []; const l = this.offLine(T), s = T.dir; return T.p.filter(q => !q.out && q !== this.b.last && q.x * s > l + .12 && q.x * s > 0); }
  offside(p) { this.stat[p.t].off++; const x = p.x, z = p.z; this.emit('offside', { p }); this.restart('free', this.opp(p.T), x, z, { quiet: 1 }); }
  // ---- duels ------------------------------------------------------------------
  tackle(p, slide) {
    if (p.act || p.stun > 0 || p.cool > .1 || p.tackT > 0) return false; const b = this.b, o = b.own; const dir = Math.atan2(b.x + b.vx * .16 - p.x, b.z + b.vz * .16 - p.z);
    if (slide) { p.act = { k: 'slide', t: 0, T: 1.25, dir, hit: false }; const v = Math.max(6.4, Math.min(8.6, p.sp + 1.6)); p.vx = Math.sin(dir) * v; p.vz = Math.cos(dir) * v; p.yaw = dir; this.emit('slide', { p }); }
    else { p.act = { k: 'tackle', t: 0, tc: .15, T: .46, dir }; p.tf = dir; } p.tackT = slide ? 1.6 : .55; return true;
  }
  resolveTackle(p) {
    const b = this.b, o = b.own, r = this.r; p.act.done = true; const d = hyp(b.x - p.x, b.z - p.z); if (!o || o.t === p.t) { if (!o && d < 1.1 && b.y < .7 && !b.held) { this.dirty = true; b.last = p; } return; }
    const dp = hyp(o.x - p.x, o.z - p.z), beh = Math.cos(angd(o.yaw, Math.atan2(p.x - o.x, p.z - o.z))) < -.35, gap = hyp(b.x - o.x, b.z - o.z), feint = o.trick > this.t ? .32 : 0; const us = p === this.ctl ? .10 : 0;
    if (d < .98 + .26 * p.def) { const win = clamp(.30 + .62 * (p.def - o.dri * .9) + (gap - .55) * .42 + (o.sp > 6 ? .08 : 0) - (beh ? .20 : 0) - feint + us + (p.phy - o.phy) * .12, .07, .93); if (r() < win) { this.stat[p.t].tack++; p.d.tack++; p.rate += .16; o.rate -= .06; this.emit('tackle', { p, o }); if (r() < .52 + .25 * p.def) { b.own = null; b.last = p; this.control(p, 2); o.stun = .35; o.cool = .5; this.passer = null; } else this.lose(o, p, .8); return; } }
    if (dp < 1.25) { const pf = (.07 + (beh ? .26 : 0) + .16 * (1 - p.def)) * (d < 1.3 ? 1 : .6) + feint * .3; if (r() < pf) { this.foul(p, o, beh ? .55 : .25); return; } } p.stun = Math.max(p.stun, .32 + .14 * (1 - p.def)); 
  }
  slideStep(p) {
    const a = p.act, b = this.b; if (a.hit || a.t < .08 || a.t > .72) return; const s = Math.sin(p.yaw), c = Math.cos(p.yaw), fx = p.x + s * .85, fz = p.z + c * .85, db = hyp(b.x - fx, b.z - fz), o = b.own; const dob = o ? hyp(o.x - fx, o.z - fz) : 9;
    if (db < .62 && b.y < .6 && !b.held) { a.hit = true; if (o && o.t !== p.t) { this.stat[p.t].tack++; p.d.tack++; p.rate += .2; this.lose(o, p, 1.2); this.emit('tackle', { p, o, slide: 1 }); const beh = Math.cos(angd(o.yaw, Math.atan2(p.x - o.x, p.z - o.z))) < -.3; if (dob < .75) { if (this.r() < (beh ? .55 : .10)) { this.foul(p, o, beh ? .8 : .4); return; } o.act = { k: 'fall', t: 0, T: 1.35, side: 1 }; } } else { b.vx = s * 9; b.vz = c * 9; b.last = p; this.dirty = true; this.to = null; this.off = []; if (o) this.release(); } return; }
    for (const q of this.opp(p.T).p) if (!q.out && !(q.act && /fall|slide/.test(q.act.k)) && hyp(q.x - fx, q.z - fz) < .52) { a.hit = true; if (q === b.own || this.t - b.lastT < .5 && b.last === q) { this.foul(p, q, .62); } else { q.act = { k: 'fall', t: 0, T: 1.4 }; if (this.r() < .5) this.foul(p, q, .4); } return; }
  }
  foul(p, o, sev) {
    if (this.ph.k !== 'play') return; const s = p.T.dir, ax = o.x * o.T.dir, last = this.dgoal(o) < 30 && !p.T.p.some(q => q !== p && q.role !== 'GK' && !q.out && q.x * s < o.x * s - .5 && Math.abs(q.z - o.z) < 14); let card = null; const box = ax > PX - 16.5 && Math.abs(o.z) < 20.16;
    const u = this.r(); if (last && !box && u < .75) card = 'red'; else if (u < sev * .62) card = 'yel'; else if (sev > .7 && u > .95) card = 'red'; if (card === 'yel' && p.yel) card = 'red2'; if (card === 'yel') { p.yel = 1; this.stat[p.t].yel++; p.rate -= .4; } if (card && card.startsWith('red')) { p.redc = card === 'red' ? 1 : 2; this.stat[p.t].red++; if (card === 'red2') this.stat[p.t].yel++; p.rate -= 1.4; }
    this.stat[p.t].foul++; o.act = { k: 'fall', t: 0, T: 1.9, hurt: sev > .5 }; o.vx += p.vx * .3; o.vz += p.vz * .3; this.emit('foul', { p, o, card, box, x: o.x, z: o.z }); if (card && card.startsWith('red')) { this.sendOff(p); } this.restart(box ? 'pen' : 'free', o.T, box ? (PX - 11) * o.T.dir : o.x, box ? 0 : o.z, { by: o });
  }
  sendOff(p) { p.leave = true; p.T.sent++; if (this.ctl === p) this.ctl = null; }
  // ---- goalkeeper -------------------------------------------------------------
  alertKeeper(g, pen) { if (!g || g.out) return; const d = this.shot.d, lv = this.o.user === undefined || g.t === this.user ? .75 : g.T.lv; const rf = !pen && d < 13 && this.r() < (.16 + .30 * g.gk) * clamp((15 - d) / 6, 0, 1); g.save = { t0: this.t + (pen ? .05 : rf ? .02 : .10 + .17 * (1 - g.gk) + .05 * (1 - lv) + this.r() * .15), er: (1 - g.gk) * .75 + .14, lk: rf ? .34 + .2 * this.r() : .90 + .78 * this.r() + (this.r() < .18 ? .9 : 0), done: false, pen, seen: d }; }
  crossing(g) { // where the ball will pass the keeper's own plane (a wall through him, facing his yaw)
    const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw), P = this.path, i0 = clamp(Math.floor((this.t - this.pathT) * 30), 0, P.length - 1); let pd = null; for (let i = i0; i < P.length; i++) { const q = P[i], d = (q[0] - g.x) * fx + (q[2] - g.z) * fz; if (d < .22) { const pq = P[Math.max(i0, i - 1)], e = (pq[0] - g.x) * fx + (pq[2] - g.z) * fz, u = i > i0 && e !== d ? clamp((e - .22) / (e - d), 0, 1) : 1, x = lerp(pq[0], q[0], u), y = lerp(pq[1], q[1], u), z = lerp(pq[2], q[2], u); return { t: (i - 1 + u - i0) / 30, D: (x - g.x) * fz - (z - g.z) * fx, H: y, x, z }; } } return null; }
  keeperSave(g) {
    const S = g.save, b = this.b; if (!S || b.own || b.held) { g.save = null; return; } if (this.t < S.t0) return; const c = this.crossing(g); if (!c || c.t > 1.6) { if (this.t - S.t0 > 2) g.save = null; return; }
    if (!g.act || g.act.k !== 'dive') { const D = clamp(c.D, -3.3, 3.3), T = diveTime(D, c.H) * S.lk / (.76 + .46 * g.gk), wait = c.t - T; if (wait > .10 && !S.pen) { // time to shuffle across first
        const lat = Math.sign(c.D), fx = Math.sin(g.yaw), fz = Math.cos(g.yaw); if (Math.abs(c.D) > .35) this.go(g, g.x + fz * lat * 2, g.z - fx * lat * 2, 4.2, g.yaw); return; }
      const er = this.r.n() * S.er * .5; g.act = { k: 'dive', t: 0, T: T + (Math.abs(D) > 1.05 ? 1.7 : .7), Tr: T, D: D + er, H: clamp(c.H + this.r.n() * S.er * .3, .12, 2.5), hold: false, y0: g.yaw }; g.vx *= .4; g.vz *= .4; S.done = false; this.emit('dive', { p: g }); }
    else if (!g.act.adj && g.act.t > .09) { g.act.adj = true; const k = .45 + .5 * g.gk; if (c.D * g.act.D > 0) { g.act.D = lerp(g.act.D, clamp(c.D, -3.3, 3.3), k); g.act.H = lerp(g.act.H, clamp(c.H, .12, 2.5), k); } }
  }
  gather(g, d, sp) { // ball near the keeper inside his box: hands, body or nothing
    const b = this.b, a = g.act; const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw), lx = (b.x - g.x) * fz - (b.z - g.z) * fx, fw = (b.x - g.x) * fx + (b.z - g.z) * fz;
    if (a?.k === 'dive') { if (a.miss || Math.abs(fw) > .42) return false; const u = sm(clamp(a.t / a.Tr, 0, 1.15)), hx = a.D * u, hy = lerp(.95, a.H, u), gap = hyp(lx - hx, (b.y - hy) * .9), body = hyp(Math.max(0, Math.abs(lx - a.D * u * .45) - .28), Math.max(0, b.y - 1.55)); const R = .25 + .13 * g.gk; if (gap < R || body < .10) { this.touchKeeper(g, sp, gap < R * .62 && gap < .3, lx); return true; } if (fw < -.2) a.miss = true; return false; }
    if (b.last?.t === g.t && !b.air && this.passer === b.last) { if (d < .8) { this.control(g, sp); return true; } return false; } // back pass: feet only
    if (d < .78 && b.y < 2.35 && sp < 15) { this.touchKeeper(g, sp, true, lx); return true; } if (d < .5 && b.y < 1.9) { this.touchKeeper(g, sp, this.r() < .4, lx); return true; } if (b.y > 1.6 && b.y < 2.75 && d < .7) { this.touchKeeper(g, sp, true, lx); return true; } return false;
  }
  touchKeeper(g, sp, clean, lx) {
    const b = this.b, s = this.shot, r = this.r; const hold = clean && r() < 1.15 - (sp - 8) * .045 + .35 * (g.gk - .5); if (s && s.on !== undefined) { this.stat[g.t].save++; g.d.save++; g.rate += .22 + s.xg * .8; this.emit('save', { p: g, s: s.p, hold, v: sp, xg: s.xg }); } b.last = g; b.lastT = this.t; this.to = null; this.off = []; this.shot = null; this.passer = null; g.save = null;
    if (hold) { b.held = g; b.own = null; g.holdT = 0; g.holdMax = 1.2 + r() * 1.6; g.holdY = g.act?.k === 'dive' ? .5 : 1.12; g.holdR = .34; if (g.act?.k === 'dive') g.act.hold = true; else g.act = { k: 'catch', t: 0, T: .5, H: b.y }; this.emit('catch', { p: g }); if (this.user === g.t) this.setCtl(g); return; }
    const G = g.T.dir; if ((Math.abs(b.z) > 2.2 || b.y > 1.95) && -b.x * G > PX - 7 && r() < .62) { const T = Math.max(.08, (PX - Math.abs(b.x) + .4) / 9); b.vx = -G * 9; if (b.y > 1.95 && Math.abs(b.z) < 2.7) { b.vy = Math.max(4.6, (BAR + .5 - b.y) / T + 5 * T); b.vz *= .4; } else { const sz = Math.sign(b.z); b.vz = sz * Math.max(5.5, (HW + .55 - Math.abs(b.z)) / T); b.vy = 1 + r() * 2; } g.cool = .5; this.dirty = true; return; } const out = -g.T.dir, side = Math.sign(lx || r() - .5), fz = Math.cos(g.yaw), fx = Math.sin(g.yaw); const rel = .30 * sp; b.vx = -b.vx * .22 + fz * side * (2.2 + r() * 3.6); b.vz = -b.vz * .16 - fx * side * (2.2 + r() * 3.6); b.vx += g.T.dir * r() * 1.6; b.vy = 1 + r() * 3.4; g.cool = .35; this.dirty = true;
  }
}
