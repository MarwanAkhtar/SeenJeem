// The tactics board: eleven players on real grass, swapping by tap or drag, shapes, sliders and ready-made plans. Used in the club and in the middle of a match.
import { FORMS, fit, BASE } from '../sim/forms.js';
import { STYLES, PS } from '../club/data.js';
import { portrait } from '../portrait.js';
import { esc, toast } from './kit.js';

export const SL = [['ment', 'الأسلوب', 'دفاعي', 'هجومي'], ['press', 'الضغط', 'ننتظرهم', 'نضغط عالي'], ['line', 'خط الدفاع', 'متأخر', 'متقدم'], ['width', 'العرض', 'من العمق', 'من الأطراف'], ['tempo', 'الإيقاع', 'هادي', 'سريع ومباشر']];
const ORDER = ['433', '4231', '442', '4141', '352', '532', '343'];
export const pos = (form, i) => { const [r, d, s] = FORMS[form].slots[i]; return r === 'GK' ? [50, 90.5] : [50 + s * 43, 75 - d * 62 + (Math.abs(s) > .6 ? -1.5 : 0)]; };
const roleName = r => ({ LWB: 'ظ.يسار', RWB: 'ظ.يمين', LM: 'يسار', RM: 'يمين' })[r] || PS[r];
export function tacPanel(box, o) {
  let sel = null; const form = () => o.tac.form in FORMS ? o.tac.form : '433'; box.classList.add('tp'); let drag = null;
  const token = (id, i) => { const P = o.who(id); if (!P) return ''; const role = FORMS[form()].slots[i][0], f = fit(P.src.pos, role), en = o.en(id), rt = o.rate?.(id); return `<button class="tk${sel === id ? ' sel' : ''}${o.out?.has(id) ? ' gone' : ''}${f < .8 ? ' bad' : f < 1 ? ' meh' : ''}" data-id="${id}" style="left:${pos(form(), i)[0]}%;top:${pos(form(), i)[1]}%" aria-label="${esc(P.short)}، ${roleName(role)}"><img data-f="${id}" alt=""><em class="num">${rt !== undefined ? rt.toFixed(1) : P.src.ov}</em><b>${esc(P.short)}</b><span class="en"><i style="transform:scaleX(${en / 100});background:${en > 70 ? '#4cc26a' : en > 50 ? '#f0b323' : '#e5484d'}"></i></span></button>`; };
  const chip = id => { const P = o.who(id); if (!P) return ''; return `<button class="bn${sel === id ? ' sel' : ''}" data-id="${id}"><img data-f="${id}" alt=""><span><b>${esc(P.short)}</b>${PS[P.src.pos]}</span><em class="num">${P.src.ov}</em></button>`; };
  const isOn = id => o.order.includes(id);
  function draw() {
    const T = o.tac; box.innerHTML = `<div class="bwrap"><div class="pitch" dir="ltr">${o.order.map(token).join('')}</div><div class="bench"><h3>${o.live ? `الدكة، باقي لك ${o.left()} تبديلات` : 'الدكة'}</h3><div class="bl">${o.bench.map(chip).join('') || '<p>ما فيه بدلاء جاهزين</p>'}</div>${o.extra?.length ? `<h3>خارج القائمة</h3><div class="bl">${o.extra.map(chip).join('')}</div>` : ''}</div></div>
      <div class="tset"><div class="fr"><h3>الرسم</h3><div class="seg forms">${ORDER.map(k => [k, FORMS[k]]).map(([k, f]) => `<button class="num${k === form() ? ' on' : ''}" data-form="${k}" aria-pressed="${k === form()}" dir="ltr">${f.n}</button>`).join('')}</div><p class="note">${FORMS[form()].note}${o.fam ? `. انسجام الفريق معه ${Math.round(o.fam())}%` : ''}</p></div>
      <div class="sls">${SL.map(([k, n, a, b]) => `<label><span>${n}</span><input type="range" min="0" max="100" step="5" value="${Math.round(T[k] * 100)}" data-s="${k}" aria-label="${n}"><small><i>${a}</i><i>${b}</i></small></label>`).join('')}</div>
      <div class="fr"><h3>ركّز اللعب على</h3><div class="seg">${[[-1, 'اليسار'], [0, 'الجهتين'], [1, 'اليمين']].map(([v, n]) => `<button data-focus="${v}" class="${(T.focus || 0) === v ? 'on' : ''}" aria-pressed="${(T.focus || 0) === v}">${n}</button>`).join('')}</div></div>
      <div class="fr"><h3>خطط جاهزة</h3><div class="pre">${Object.entries(STYLES).map(([k, s]) => `<button data-pre="${k}">${s.n}</button>`).join('')}</div></div></div>`; faces();
  }
  function faces() { box.querySelectorAll('img[data-f]').forEach(m => { const P = o.who(+m.dataset.f); if (P) portrait(m, P.look, P.gk ? o.gkKit : o.kit); }); }
  function swap(a, b) {
    if (a === b) return; const A = isOn(a), B = isOn(b); if (A && B) { if (!o.onSwap(a, b)) toast('الحارس يبقى في مكانه'); else { const i = o.order.indexOf(a), j = o.order.indexOf(b);[o.order[i], o.order[j]] = [o.order[j], o.order[i]]; } }
    else if (A !== B) { const out = A ? a : b, inn = A ? b : a; const i = o.order.indexOf(out); if (o.live && o.left() < 1) return toast('خلصت تبديلاتك'); if (o.onSub(out, inn)) { o.order[i] = inn; const k = o.bench.indexOf(inn), x = o.extra?.indexOf(inn) ?? -1; if (o.live) { o.bench.splice(k, 1); } else if (k >= 0) o.bench[k] = out; else if (x >= 0) o.extra[x] = out; } else toast('ما يمديك تسوي هالتبديل'); }
    sel = null; draw();
  }
  const tap = id => { if (sel === null) { sel = id; mark(); o.onPick?.(id); } else if (sel === id) { sel = null; mark(); } else swap(sel, id); }; const mark = () => { box.querySelectorAll('[data-id]').forEach(e => e.classList.toggle('sel', +e.dataset.id === sel)); box.classList.toggle('picking', sel !== null); };
  box.addEventListener('pointerdown', e => { const t = e.target.closest('[data-id]'); if (!t || e.button) return; drag = { id: +t.dataset.id, x: e.clientX, y: e.clientY, el: t, on: false }; });
  box.addEventListener('pointermove', e => { if (!drag) return; if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9 && (e.pointerType === 'mouse' || drag.el.classList.contains('tk'))) { drag.on = true; const g = drag.g = drag.el.querySelector('img').cloneNode(); g.className = 'ghost'; document.body.append(g); try { box.setPointerCapture(e.pointerId); } catch (_) { } } if (drag.on) { drag.g.style.left = e.clientX + 'px'; drag.g.style.top = e.clientY + 'px'; e.preventDefault(); } });
  const end = e => { if (!drag) return; const d = drag; drag = null; if (!d.on) return; d.g.remove(); const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-id]'); this_ = true; setTimeout(() => this_ = false, 0); if (t && box.contains(t)) swap(d.id, +t.dataset.id); }; let this_ = false; box.addEventListener('pointerup', end); box.addEventListener('pointercancel', () => { drag?.g?.remove(); drag = null; });
  box.addEventListener('click', e => {
    if (this_) return; const t = e.target.closest('[data-id]'); if (t) return tap(+t.dataset.id); const f = e.target.closest('[data-form]'); if (f) { o.tac.form = f.dataset.form; const r = o.onForm(f.dataset.form); if (r?.order) { o.order = r.order; o.bench = r.bench; o.extra = r.extra; } return draw(); } const c = e.target.closest('[data-focus]'); if (c) { o.tac.focus = +c.dataset.focus; o.onTac({ focus: o.tac.focus }); return draw(); }
    const p = e.target.closest('[data-pre]'); if (p) { const s = STYLES[p.dataset.pre], { form: F, ...rest } = s.tac; Object.assign(o.tac, rest); o.onTac(rest); draw(); toast(`${s.n}: ${s.see}`); void F; }
  });
  box.addEventListener('input', e => { const s = e.target.dataset?.s; if (s) { o.tac[s] = e.target.value / 100; o.onTac({ [s]: o.tac[s] }); } }); draw(); return { draw, set: x => { Object.assign(o, x); draw(); } };
}
void BASE;
