// Keyboard, gamepad and touch, all turned into one stick and a few commands for the match.
const KEYS = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r' }, ALT = { KeyW: 'u', KeyS: 'd', KeyA: 'l', KeyD: 'r' };
// two layouts at once: arrows + S D W A, or W A S D + J K I L. Whichever stick is used first decides what the letters mean.
const BA = { KeyS: 'pass', KeyD: 'shot', KeyW: 'through', KeyA: 'lob', KeyE: 'sprint', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyQ: 'switch', Space: 'switch', KeyC: 'trick', KeyX: 'slide' };
const BB = { KeyJ: 'pass', KeyK: 'shot', KeyI: 'through', KeyL: 'lob', ShiftLeft: 'sprint', ShiftRight: 'sprint', Space: 'switch', KeyU: 'switch', KeyO: 'trick', KeyP: 'slide' };
const HOLD = { pass: .55, shot: .75, through: .6, lob: .75 }; // seconds to a full bar
export class Input {
  constructor(root) { this.root = root; this.s = { x: 0, z: 0 }; this.k = {}; this.q = []; this.hold = null; this.wasd = false; this.sprint = false; this.on = false; this.touch = matchMedia('(pointer:coarse)').matches; this.pads = {}; this.tk = null;
    addEventListener('keydown', e => this.key(e, true)); addEventListener('keyup', e => this.key(e, false)); addEventListener('blur', () => { this.k = {}; this.hold = null; }); }
  press(c) { if (!this.on) return; if (HOLD[c]) this.hold ??= { c, t: performance.now() }; else if (c === 'sprint') this.sprint = true; else this.q.push({ k: c, pow: 0 }); }
  release(c) { if (c === 'sprint') { this.sprint = false; return; } if (this.hold?.c === c) { this.q.push({ k: c, pow: this.power() }); this.hold = null; } }
  power() { if (!this.hold) return 0; const u = (performance.now() - this.hold.t) / 1000 / HOLD[this.hold.c]; return Math.min(1, Math.max(0, u - .08) / .92); }
  key(e, dn) {
    if (!this.on || e.target?.matches?.('input,select,textarea')) return; const c = e.code; if (e.ctrlKey || e.metaKey) return; if (dn && KEYS[c]) this.wasd = false; if (dn && ALT[c] && !this.k.arrow && this.lastMap !== 'arrows') { this.wasd = this.wasd || !this.usedArrows; } if (KEYS[c]) { this.usedArrows = true; this.k[KEYS[c]] = dn; e.preventDefault(); return; }
    const M = this.usedArrows ? BA : { ...BA, ...BB }; if (!this.usedArrows && ALT[c]) { this.k[ALT[c]] = dn; e.preventDefault(); return; } const a = M[c]; if (!a) return; e.preventDefault(); if (dn) { if (!e.repeat) this.press(a); } else this.release(a);
  }
  pad() { const g = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!g) return null; const B = { 0: 'pass', 1: 'lob', 2: 'shot', 3: 'through', 4: 'switch', 5: 'trick', 7: 'sprint', 6: 'slide' }; for (const i in B) { const d = g.buttons[i]?.pressed; if (d && !this.pads[i]) this.press(B[i]); if (!d && this.pads[i]) this.release(B[i]); this.pads[i] = d; } let x = g.axes[0] || 0, z = g.axes[1] || 0; if (Math.hypot(x, z) < .22) { x = (g.buttons[15]?.pressed ? 1 : 0) - (g.buttons[14]?.pressed ? 1 : 0); z = (g.buttons[13]?.pressed ? 1 : 0) - (g.buttons[12]?.pressed ? 1 : 0); } return x || z ? { x, z } : null; }
  // the stick in screen terms: x right, z towards the viewer
  read() { const p = this.pad(); let x = 0, z = 0; if (this.tk) { x = this.tk.x; z = this.tk.z; } else if (p) { x = p.x; z = p.z; } else { x = (this.k.r ? 1 : 0) - (this.k.l ? 1 : 0); z = (this.k.d ? 1 : 0) - (this.k.u ? 1 : 0); } const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } this.s.x = x; this.s.z = z; return this.s; }
  mountTouch(el) { // el holds .stick and [data-k] buttons
    const st = el.querySelector('.stick'), kn = st.querySelector('i'); let id = null, ox = 0, oy = 0; const area = el.querySelector('.sarea'); const R = 58;
    area.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; area.setPointerCapture(id); const b = area.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; st.style.left = ox - b.left + 'px'; st.style.top = oy - b.top + 'px'; st.classList.add('on'); this.tk = { x: 0, z: 0 }; e.preventDefault(); });
    area.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let x = e.clientX - ox, y = e.clientY - oy; const l = Math.hypot(x, y); if (l > R) { const k = (l - R); ox += x / l * k; oy += y / l * k; const b = area.getBoundingClientRect(); st.style.left = ox - b.left + 'px'; st.style.top = oy - b.top + 'px'; x = x / l * R; y = y / l * R; } kn.style.transform = `translate(${x}px,${y}px)`; const m = Math.hypot(x, y) / R; this.tk = m < .14 ? { x: 0, z: 0 } : { x: x / R, z: y / R }; });
    const up = e => { if (e.pointerId !== id) return; id = null; this.tk = null; kn.style.transform = ''; st.classList.remove('on'); st.style.left = st.style.top = ''; }; area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);
    el.querySelectorAll('[data-k]').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); b.classList.add('dn'); this.press(k); e.preventDefault(); }); const u = () => { if (b.classList.contains('dn')) { b.classList.remove('dn'); this.release(k); } }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('contextmenu', e => e.preventDefault()); });
  }
}
