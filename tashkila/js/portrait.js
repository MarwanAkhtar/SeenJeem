// Head and shoulders pictures of the players, photographed from the same 3D people that play the match.
import * as THREE from 'three';
import { Human, loadHead, headReady } from './people.js';
import { POSE, sample, normalize, B } from './rig.js';
import { clips } from './moves.js';
import { kitTexture } from './kit.js';

const W = 176, H = 200, pose = new Float32Array(POSE), cache = new Map(); let sc, cam, rt, key, R = null, busy = false; const Q = [];
export const attach = r => { R = r; pump(); };
function init() {
  sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xe9f0ff, 0x7d8278, 2.1)); key = new THREE.DirectionalLight(0xfff4e6, 3.1); key.position.set(-1.6, 1.6, 2.2); sc.add(key); const rim = new THREE.DirectionalLight(0xdfe9ff, 2.2); rim.position.set(2.2, 1.4, -1.6); sc.add(rim); cam = new THREE.PerspectiveCamera(15, W / H, .1, 20); rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
}
const k2 = (l, k) => l.h + '/' + (l.t ? l.t.join() : '') + '/' + k.p + k.s + k.t + (k.pat || '') + (k.sp || '') + JSON.stringify(k.crest || 0) + (k.gk || '');
export const cached = (look, kit) => cache.get(k2(look, kit));
function shoot(look, kit) {
  if (!sc) init(); const h = new Human({ kit: kitTexture(R, kit), head: look.h, tint: look.t, layout: 1 }); h.setLod(0); sc.add(h.root); sample(clips.idle, .8, pose); normalize(pose); h.root.rotation.y = .12 - (look.h % 3) * .11; h.root.updateMatrixWorld(); h.apply(pose); const v = h.joint(B.Head, new THREE.Vector3()); cam.position.set(v.x * .6, v.y + .06, 2.36); cam.lookAt(v.x, v.y - .015, v.z);
  const o = [R.getRenderTarget(), R.getClearAlpha(), R.autoClear, R.shadowMap.autoUpdate], cc = R.getClearColor(new THREE.Color()); R.shadowMap.autoUpdate = false; R.setClearColor(0, 0); R.setRenderTarget(rt); R.autoClear = true; R.clear(); R.render(sc, cam); const b = new Uint8Array(W * H * 4); R.readRenderTargetPixels(rt, 0, 0, W, H, b); R.setRenderTarget(o[0]); R.setClearColor(cc, o[1]); R.autoClear = o[2]; R.shadowMap.autoUpdate = o[3]; sc.remove(h.root); h.dispose();
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H); for (let y = 0; y < H; y++)for (let i = 0; i < W; i++) { const s = ((H - 1 - y) * W + i) * 4, d = (y * W + i) * 4, a = b[s + 3]; const f = a ? 255 / a : 0; im.data[d] = Math.min(255, b[s] * f); im.data[d + 1] = Math.min(255, b[s + 1] * f); im.data[d + 2] = Math.min(255, b[s + 2] * f); im.data[d + 3] = a; } x.putImageData(im, 0, 0); return c.toDataURL('image/webp', .9);
}
async function pump() {
  if (busy || !R) return; busy = true; while (Q.length) { const j = Q.shift(); let u = cache.get(j.k); if (!u && (j.els.some(e => e.isConnected) || j.keep)) { if (!headReady(j.look.h)) await loadHead(j.look.h); await new Promise(r => setTimeout(r, 0)); try { u = shoot(j.look, j.kit); cache.set(j.k, u); if (cache.size > 420) cache.delete(cache.keys().next().value); } catch (e) { console.warn(e); } } if (u) for (const e of j.els) e.src = u; j.done?.(u); } busy = false;
}
// fill an <img> with the player's face in this kit
export function portrait(img, look, kit) { const k = k2(look, kit), u = cache.get(k); if (u) { img.src = u; return; } const j = Q.find(q => q.k === k); if (j) j.els.push(img); else Q.push({ k, look, kit, els: [img] }); pump(); }
export const portraitURL = (look, kit) => new Promise(done => { const k = k2(look, kit), u = cache.get(k); if (u) return done(u); Q.push({ k, look, kit, els: [], keep: 1, done }); pump(); });
