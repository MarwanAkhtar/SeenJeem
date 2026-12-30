// Shared numbers and small maths for the match engine. No drawing code in this folder: it also runs in Node for balancing.
export const PX = 52.5, PZ = 34, BR = .11, HW = 3.66, BAR = 2.44, PR = .06, DEPTH = 2.05;
export const DT = 1 / 60, TAU = Math.PI * 2;
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const hyp = Math.hypot;
export const angd = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const logit = x => 1 / (1 + Math.exp(-x));
export function rng(seed) {
  let s = seed >>> 0 || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f(); f.i = (a, b) => Math.floor(f.r(a, b + 1)); f.pick = a => a[Math.floor(f() * a.length)]; f.chance = p => f() < p;
  f.n = () => { let u = 0; for (let i = 0; i < 4; i++) u += f(); return (u - 2) * 1.73; }; // roughly normal, sigma 1
  return f;
}

// ---- ball in flight -------------------------------------------------------
const G = 9.81, DRAG = .0106, LIFT = .0064, ROLL = 1.15;
// b: {x,y,z,vx,vy,vz,wx,wy,wz}. Returns the impact speed when it bounces, else 0.
export function fly(b, h) {
  const s = hyp(b.vx, b.vy, b.vz), k = DRAG * s; let hit = 0;
  const air = b.y > BR + .004 || b.vy > .05;
  const ax = -k * b.vx + (air ? LIFT * (b.wy * b.vz - b.wz * b.vy) : 0), ay = -G - k * b.vy + LIFT * (b.wz * b.vx - b.wx * b.vz), az = -k * b.vz + (air ? LIFT * (b.wx * b.vy - b.wy * b.vx) : 0);
  b.vx += ax * h; b.vz += az * h; if (air) b.vy += ay * h;
  b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
  if (b.y < BR) {
    b.y = BR;
    if (b.vy < 0) { hit = -b.vy; if (hit > .7) { b.vy = hit * .56; b.vx *= .86; b.vz *= .86; } else b.vy = 0; b.wx = lerp(b.wx, b.vz / BR, .5); b.wz = lerp(b.wz, -b.vx / BR, .5); b.wy *= .7; }
  }
  if (b.y <= BR + .004 && b.vy === 0) {
    const v = hyp(b.vx, b.vz), d = Math.min(v, ROLL * h); if (v > 1e-4) { b.vx -= b.vx / v * d; b.vz -= b.vz / v * d; }
    b.wx = b.vz / BR; b.wz = -b.vx / BR; b.wy *= 1 - 1.5 * h;
  }
  return hit;
}
// speed a rolling ball needs so that it still has speed va after d metres, and how long it takes
export const rollV = (d, va) => Math.sqrt((va * va + ROLL / DRAG) * Math.exp(2 * DRAG * d) - ROLL / DRAG);
const RK = Math.sqrt(DRAG / ROLL), RT = 1 / Math.sqrt(ROLL * DRAG);
export const rollT = (d, v0) => { const e = Math.exp(-2 * DRAG * d), v2 = (v0 * v0 + ROLL / DRAG) * e - ROLL / DRAG; return v2 <= .01 ? 99 : RT * (Math.atan(v0 * RK) - Math.atan(Math.sqrt(v2) * RK)); };
export const rollDist = (t, v0) => { const a = Math.atan(v0 * RK) - t / RT; if (a <= 0) return Math.log(1 + v0 * v0 * RK * RK) / (2 * DRAG); const v = Math.tan(a) / RK; return Math.log((v0 * v0 + ROLL / DRAG) / (v * v + ROLL / DRAG)) / (2 * DRAG); };
const tb = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0 };
// lofted ball that first lands d metres away when hit at this angle: returns speed and flight time
const LT = {};
export function loft(d, pitch, y1 = BR) {
  const key = Math.round(d * 2) + '|' + Math.round(pitch * 40) + '|' + Math.round(y1 * 5); if (LT[key]) return LT[key];
  let sp = Math.sqrt(d * G / Math.sin(2 * pitch)) * 1.05, t = 0;
  for (let it = 0; it < 9; it++) {
    Object.assign(tb, { x: 0, y: BR, z: 0, vx: Math.cos(pitch) * sp, vy: Math.sin(pitch) * sp, vz: 0, wx: 0, wy: 0, wz: 22 }); t = 0;
    while (t < 6) { fly(tb, 1 / 90); t += 1 / 90; if (tb.vy < 0 && tb.y <= y1 + .02) break; }
    const e = d - tb.x; if (Math.abs(e) < .15) break; sp += clamp(e / d * sp * .55, -6, 6);
  }
  return LT[key] = { sp, t };
}
// launch velocity for a ball that must pass the plane x = gx at height ty and width tz
export function aimAt(from, gx, ty, tz, speed, curl = 0, back = 6) {
  const s = Math.sign(gx - from.x) || 1, D = Math.abs(gx - from.x); let yw = Math.atan2(tz - from.z, D), pt = Math.atan2(ty - from.y, hyp(D, tz - from.z)) + .05, r;
  for (let i = 0; i < 12; i++) {
    const c = Math.cos(pt), vx = s * c * Math.cos(yw) * speed, vz = c * Math.sin(yw) * speed, vy = Math.sin(pt) * speed;
    const l = hyp(vx, vz) || 1, wx = -vz / l * back * -1, wz = vx / l * back, wy = curl;
    Object.assign(tb, { x: from.x, y: from.y, z: from.z, vx, vy, vz, wx: -wx, wy, wz }); let t = 0;
    while ((gx - tb.x) * s > 0 && t < 3) { fly(tb, 1 / 120); t += 1 / 120; if (tb.vx * s < 1) break; }
    r = { vx, vy, vz, wx: -wx, wy, wz, t }; const ez = tz - tb.z, ey = ty - tb.y; if (Math.abs(ez) + Math.abs(ey) < .03) break;
    yw += clamp(ez / Math.max(4, D), -.2, .2) * .95; pt = clamp(pt + clamp(ey / Math.max(4, D), -.2, .2) * .95, -.1, .95);
  }
  return r;
}
// chance of scoring from here with nobody in the way. d: distance to the goal line, z: offset from the middle
export function openXg(d, z) { d = Math.max(.6, d); const th = Math.atan2(z + HW, d) - Math.atan2(z - HW, d); const D = hyp(d, z); return Math.min(.8, 1.3 * Math.pow(Math.max(0, th), 1.9) * (D > 17 ? Math.exp((17 - D) / 11) : 1)); }
