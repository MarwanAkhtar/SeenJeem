// Remembers the last seconds of the match, sixty frames a second. The picture is drawn from this tape a blink
// after it happened, so bodies can start a kick before the ball leaves, and any moment can be shown again.
import { angd } from '../sim/util.js';
import { stride } from '../gait.js';

export const NA = 25, AF = 6, FR = 7 + NA * AF; // 22 players, referee, two assistants. actor: x z yaw v rel phase. ball: x y z q
export class Tape {
  constructor(cap = 60 * 16) { this.cap = cap; this.buf = new Float32Array(FR * cap); this.n = 0; this.t0 = 0; this.acts = Array.from({ length: NA }, () => []); this.cur = new Array(NA).fill(null); this.ev = []; this.last = Array.from({ length: NA }, () => ({ v: 0, ph: Math.random(), rel: 0 })); this.q = [0, 0, 0, 1]; this.hold = []; }
  get t1() { return (this.n - 1) / 60; }
  get from() { return Math.max(0, this.n - this.cap) / 60; }
  // m: the match. off: referee and assistants, moving bodies with x z yaw vx vz act
  write(m, off) {
    const o = (this.n % this.cap) * FR, B = this.buf, b = m.b, dt = 1 / 60, t = this.n / 60; B[o] = b.x; B[o + 1] = b.y; B[o + 2] = b.z;
    const w = Math.hypot(b.wx, b.wy, b.wz), q = this.q; if (w > .01 && !b.held) { const a = Math.min(w, 60) * dt / 2, s = Math.sin(a) / w, x = b.wx * s, y = b.wy * s, z = b.wz * s, c = Math.cos(a); const [qx, qy, qz, qw] = q; q[0] = c * qx + x * qw + y * qz - z * qy; q[1] = c * qy - x * qz + y * qw + z * qx; q[2] = c * qz + x * qy - y * qx + z * qw; q[3] = c * qw - x * qx - y * qy - z * qz; const l = Math.hypot(...q) || 1; for (let i = 0; i < 4; i++) q[i] /= l; } for (let i = 0; i < 4; i++) B[o + 3 + i] = q[i];
    for (let i = 0; i < NA; i++) {
      const p = i < 22 ? m.P[i] : off[i - 22], L = this.last[i], k = o + 7 + i * AF; if (!p) { B[k + 1] = -200; continue; } const v = Math.hypot(p.vx, p.vz); L.v += (v - L.v) * .28; const dir = v > .25 ? Math.atan2(p.vx, p.vz) : p.yaw + L.rel; L.rel += angd(L.rel, angd(p.yaw, dir)) * .3; L.ph = (L.ph + L.v / stride(L.v) * dt) % 1;
      B[k] = p.x; B[k + 1] = p.out ? -200 : p.z; B[k + 2] = p.yaw; B[k + 3] = L.v; B[k + 4] = L.rel; B[k + 5] = L.ph;
      if (p.act !== this.cur[i]) { const c = this.cur[i]; if (c) { const e = this.acts[i].at(-1); if (e && e.a === c) e.te = t; } this.cur[i] = p.act; if (p.act) { this.acts[i].push({ a: p.act, t0: t - (p.act.t || 0), te: 1e9 }); if (this.acts[i].length > 40) this.acts[i].splice(0, 12); } }
    }
    this.hold[this.n % this.cap] = b.held ? b.held.i ?? -1 : -1; this.n++;
  }
  note(e) { this.ev.push({ ...e, t: this.n / 60 }); if (this.ev.length > 400) this.ev.splice(0, 150); }
  // state of an actor at time t (seconds on the tape)
  at(i, t, out) {
    const f = Math.min(this.n - 1.001, Math.max(this.n > this.cap ? this.n - this.cap : 0, t * 60)), a = Math.floor(f), u = f - a, A = (a % this.cap) * FR + 7 + i * AF, C = ((a + 1) % this.cap) * FR + 7 + i * AF, B = this.buf; const dx = B[C] - B[A], dz = B[C + 1] - B[A + 1], j = Math.abs(dx) + Math.abs(dz) > 2 ? 0 : u;
    out.x = B[A] + dx * j; out.z = B[A + 1] + dz * j; out.yaw = B[A + 2] + angd(B[A + 2], B[C + 2]) * u; out.v = B[A + 3] + (B[C + 3] - B[A + 3]) * u; out.rel = B[A + 4] + angd(B[A + 4], B[C + 4]) * u; let e = B[C + 5] - B[A + 5]; if (e < -.5) e += 1; out.ph = (B[A + 5] + e * u) % 1; return out;
  }
  ball(t, out) {
    const f = Math.min(this.n - 1.001, Math.max(this.n > this.cap ? this.n - this.cap : 0, t * 60)), a = Math.floor(f), u = f - a, A = (a % this.cap) * FR, C = ((a + 1) % this.cap) * FR, B = this.buf; const j = Math.abs(B[C] - B[A]) + Math.abs(B[C + 2] - B[A + 2]) > 3 ? 0 : u; for (let i = 0; i < 3; i++) out.p[i] = B[A + i] + (B[C + i] - B[A + i]) * j;
    let d = 0; for (let i = 3; i < 7; i++) d += B[A + i] * B[C + i]; let l = 0; for (let i = 3; i < 7; i++) { const v = B[A + i] * (1 - u) + B[C + i] * (d < 0 ? -u : u); out.q[i - 3] = v; l += v * v; } l = Math.sqrt(l) || 1; for (let i = 0; i < 4; i++) out.q[i] /= l; out.held = this.hold[a % this.cap] ?? -1; return out;
  }
  // a piece of tape to keep: goals and big chances
  cut(a, b) { a = Math.max(a, this.from + .05); const i0 = Math.floor(a * 60), n = Math.min(this.n, Math.ceil(b * 60)) - i0, T = new Tape(n + 2); T.n = n; for (let i = 0; i < n; i++) { T.buf.set(this.buf.subarray(((i0 + i) % this.cap) * FR, ((i0 + i) % this.cap + 1) * FR), i * FR); T.hold[i] = this.hold[(i0 + i) % this.cap]; } const s = i0 / 60; T.acts = this.acts.map(L => L.filter(e => e.te > a - 2 && e.t0 < b + 1).map(e => ({ a: { ...e.a }, t0: e.t0 - s, te: e.te - s }))); T.ev = this.ev.filter(e => e.t >= a && e.t <= b).map(e => ({ ...e, t: e.t - s })); return T; }
}
