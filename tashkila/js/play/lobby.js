// The opening shot and the kit room: a few players of your club standing on the pitch, in whatever kit is chosen.
import * as THREE from 'three';
import { sample, normalize, POSE } from '../rig.js';
import { clips } from '../moves.js';
import { kitTexture } from '../kit.js';
import { lerp } from '../sim/util.js';
import { loadHeads, nameAtlas } from '../people.js';
import { matchKits } from '../club/data.js';
const SPOT = [[0, 0, .08, 'hips', 0], [1.05, -.75, -.22, 'idle', 1.3], [-1.05, -.7, .30, 'idle2', .7], [2.05, -1.7, -.34, 'hips', 2.2], [-2.1, -1.65, .42, 'idle', 3.1]];
export class Lobby {
  constructor(app) { this.app = app; this.t = 0; this.B = []; this.z = 0; this.zoom = 0; }
  async open(kit, heads = [10, 4, 0, 25, 14], names) {
    this.kit = kit; await loadHeads([...heads, 1, 2, 9]); const s = this.app.show, st = this.app.stadium; if (s.m || this.app.mode === 'match') return; this.close(); const K = matchKits(kit, { p: '#f1f2f3', s: '#15171b', t: '#15171b', pat: 'plain' }); const at = nameAtlas(SPOT.map((_, i) => ({ num: [10, 9, 7, 8, 4][i], name: names?.[i] || '' })), kit.tx || '#fff'); this.B = SPOT.slice(0, this.app.view.q.low && innerWidth < 700 ? 3 : 5).map(([x, z, y, c, t], i) => { const T = i === 1 ? [.8, .72, .68] : null; const h = s.body({ kit: kitTexture(this.app.view.r, kit), head: heads[i], tint: T, atlas: at, cell: i, scale: [1.01, 1.03, .985, 1, 1.03][i], boot: [[1, 1, 1], [.15, .15, .15], [1, .35, .12], [1, 1, 1], [.55, 1, .25]][i] }, {}); h.c = c; h.t0 = t; h.r.x = x; h.r.z = z; h.r.yaw = y; return h; }); if (this.app.mood !== 'night') { st.setMood('night', this.app.view.r); this.app.mood = 'night'; } st.buildCrowd(this.app.view.r, kitTexture(this.app.view.r, kit), kitTexture(this.app.view.r, K.a)); st.ledDraw(['التشكيلة', names?.club || 'التشكيلة', 'التشكيلة', names?.club || 'التشكيلة'], [['#101418', '#fff'], [kit.p, '#fff'], [kit.p, '#fff'], ['#101418', '#fff']]); s.ballM.visible = true; s.ring.visible = s.ring2.visible = s.arrow.visible = s.aim.visible = false; s.flags.forEach(f => f.visible = false); this.app.mode = 'lobby';
  }
  wear(kit) { this.kit = kit; const t = kitTexture(this.app.view.r, kit); this.B.forEach(h => h.bm.map = t); }
  close() { this.B.forEach(h => this.app.show.drop(h)); this.B = []; if (this.app.mode === 'lobby') this.app.mode = 'ui'; }
  frame(dt) {
    this.t += dt; const s = this.app.show, t = this.t, v = this.app.view, port = v.cam.aspect < .9; for (const h of this.B) { sample(clips[h.c], t + h.t0, h.pose); normalize(h.pose); s.place(h, h.r); } s.ballM.position.set(.42, .11, .5); s.ballB.position.set(.42, .0068, .5); s.ballB.scale.set(.36, 1, .36);
    this.z += ((this.zoom ? 1 : 0) - this.z) * (1 - Math.exp(-dt * 3)); const z = this.z, a = Math.sin(t * .13) * .10, D = lerp(port ? 7.6 : 6.9, port ? 5.2 : 4.6, z), c = s.cam, ox = port ? 0 : lerp(2.35, 1.2, z), oy = port ? lerp(-.95, -.35, z) : 0; // the text sits on the right in Arabic, so the players stand to the left
    c.p.set(Math.sin(a) * D + ox * .6, lerp(1.25, 1.2, z), Math.cos(a) * D); c.l.set(ox, 1.18 + oy, 0); c.fov = port ? 44 : 30; const cam = v.cam; cam.position.copy(c.p); cam.lookAt(c.l); if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); } const f = s.v.set(0, 0, 0); this.app.stadium.focus(f, 7); this.app.stadium.update(t, cam, f); this.app.stadium.excite(.22, .1); for (const h of this.B) h.setLod(v.q.low && h.r.z < -1 ? 1 : 0); v.fx.dof = .5; v.fx.focus = D - .1;
  }
}
void THREE;
