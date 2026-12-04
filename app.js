'use strict';
// Funktionsverkstan – linear functions, rate of change and growth for the most able pupils in åk 7–9.
// core.js (stations, stars, sound, result) stays as it is. This file holds the content: a live graph per
// station to explore first, a task engine with levels (Nivå 1–3 and Kluring), hints in three steps,
// repetition of missed tasks, and generators that compute every number, so answers and explanations agree.

// ---------- numbers and text ----------
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rnd = (x, d = 6) => { const r = Math.round(x * 10 ** d) / 10 ** d; return Object.is(r, -0) ? 0 : r; };
// Swedish number: decimal comma, a real minus sign, spaces between thousands
const sv = (x, d = 2) => { const r = rnd(x, d); return (r < 0 ? '−' : '') + Math.abs(r).toLocaleString('sv-SE', { maximumFractionDigits: d }); };
const pt = (x, y) => (Number.isInteger(x) && Number.isInteger(y) ? `(${sv(x)}, ${sv(y)})` : `(${sv(x)}; ${sv(y)})`);
const par = (x) => (x < 0 ? `(${sv(x)})` : sv(x));
const sgn = (n, unit = '') => (n < 0 ? ` − ${sv(-n)}${unit}` : ` + ${sv(n)}${unit}`);
const kx = (k, x = 'x') => (k === 1 ? x : k === -1 ? '−' + x : sv(k) + x);
function lin(k, m, y = 'y', x = 'x') {
  if (k === 0) return `${y} = ${sv(m)}`;
  return `${y} = ${kx(k, x)}${m === 0 ? '' : sgn(m)}`;
}
function quad(a, b, c) {
  let s = a === 0 ? '' : a === 1 ? 'x²' : a === -1 ? '−x²' : sv(a) + 'x²';
  if (b) s += s ? (b < 0 ? ' − ' : ' + ') + kx(Math.abs(b)) : kx(b);
  if (c) s += s ? sgn(c) : sv(c);
  return 'y = ' + (s || '0');
}
const fac = (r) => (r === 0 ? 'x' : `(x ${r > 0 ? '−' : '+'} ${Math.abs(r)})`);
const E = (s) => `<span class="eq">${s}</span>`;
function table(head, rows) {
  return `<div class="tblwrap"><table class="tbl">${rows.map((r, i) => `<tr><th>${head[i]}</th>${r.map((v) => `<td>${typeof v === 'number' ? sv(v) : v}</td>`).join('')}</tr>`).join('')}</table></div>`;
}
function niceStep(raw) { const p = 10 ** Math.floor(Math.log10(raw)); const f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
const niceCeil = (x, step) => Math.ceil(x / step - 1e-9) * step;
const COL = { a: '#2b59c3', b: '#d0621a', c: '#1f8a6f', d: '#9b3b84', pts: '#2a3f7a', soft: '#97a3c4' };

// ---------- levels ----------
const LV = [null, ['Nivå 1', 'åk 7'], ['Nivå 2', 'åk 8'], ['Nivå 3', 'åk 9'], ['Kluring', 'gymnasiet']];
const lvName = (l) => `${LV[l][0]} · ${LV[l][1]}`;

// ---------- the graph: a canvas that scales with its box, with draggable handles ----------
class Graph {
  constructor(host, view) {
    this.host = host; this.view = view; this.items = []; this.handles = []; this.drag = null; this.lastW = -1;
    this.cv = document.createElement('canvas'); this.cv.className = 'plot'; this.cv.setAttribute('role', 'img'); host.append(this.cv);
    this.cx = this.cv.getContext('2d');
    this.ro = new ResizeObserver(() => { const w = this.host.clientWidth; if (w !== this.lastW) { this.lastW = w; this.draw(); } });
    this.ro.observe(host);
    this.cv.addEventListener('pointerdown', (e) => this.down(e));
    this.cv.addEventListener('pointermove', (e) => this.move(e));
    const up = () => { if (this.drag) { this.drag = null; this.onDragEnd?.(); } };
    this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
  }
  setHandles(hs) { this.handles = hs; this.cv.classList.toggle('drag', hs.length > 0); }
  X(x) { const v = this.view, b = this.box; return b.L + (x - v.xmin) / (v.xmax - v.xmin) * (b.w - b.L - b.R); }
  Y(y) { const v = this.view, b = this.box; return b.T + (v.ymax - y) / (v.ymax - v.ymin) * (b.h - b.T - b.B); }
  ix(px) { const v = this.view, b = this.box; return v.xmin + (px - b.L) / (b.w - b.L - b.R) * (v.xmax - v.xmin); }
  iy(py) { const v = this.view, b = this.box; return v.ymax - (py - b.T) / (b.h - b.T - b.B) * (v.ymax - v.ymin); }
  local(e) { const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  down(e) {
    if (!this.handles.length || !this.box) return;
    const [px, py] = this.local(e); let best = null, bd = 34;
    for (const h of this.handles) { const d = Math.hypot(this.X(h.x) - px, this.Y(h.y) - py); if (d < bd) { bd = d; best = h; } }
    if (!best) return;
    e.preventDefault(); this.drag = best; try { this.cv.setPointerCapture(e.pointerId); } catch { /* not every pointer can be captured */ }
  }
  move(e) {
    if (!this.drag) return;
    e.preventDefault(); const [px, py] = this.local(e); const v = this.view;
    this.drag.x = clamp(this.ix(px), v.xmin, v.xmax); this.drag.y = clamp(this.iy(py), v.ymin, v.ymax);
    this.drag.onMove?.(this.drag); this.onChange?.();
  }
  draw() {
    const v = this.view; const hw = this.host.clientWidth; if (!v || !hw) return;
    const cap = Math.max(230, Math.min(innerHeight * 0.52, 520));
    let w = hw, h = hw * (v.aspect || 0.8);
    if (h > cap) { h = cap; if (v.square) w = h / (v.aspect || 1); }
    w = Math.floor(w); h = Math.floor(h);
    const dpr = window.devicePixelRatio || 1;
    if (this.cv.width !== Math.round(w * dpr) || this.cv.height !== Math.round(h * dpr)) { this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); }
    this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; this.cv.style.margin = '0 auto';
    const c = this.cx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    const fs = v.fs || (w > 480 ? 14 : 12.5); c.font = `600 ${fs}px system-ui, -apple-system, sans-serif`;
    const ticks = (a, b, s) => { const out = []; for (let i = Math.ceil(a / s - 1e-9); i <= Math.floor(b / s + 1e-9); i++) out.push(rnd(i * s, 9)); return out; };
    const fmtT = v.fmt || ((x) => sv(x));
    // label steps so that labels never crowd
    const T = 10, B = fs + 14; const R = Math.max(12, c.measureText(fmtT(v.xmax)).width / 2 + 4);
    const yPer = (h - T - B) / (v.ymax - v.ymin) * v.ystep;
    const ly = v.ystep * Math.max(1, Math.ceil((fs + 8) / yPer));
    const yl = ticks(v.ymin, v.ymax, ly);
    const L = Math.max(...yl.map((y) => c.measureText(fmtT(y)).width)) + 12;
    this.box = { L, T, R, B, w, h };
    const xPer = (w - L - R) / (v.xmax - v.xmin) * v.xstep;
    const lx = v.xstep * Math.max(1, Math.ceil((c.measureText(fmtT(v.xmax)).width + 10) / xPer));
    // grid
    c.lineWidth = 1; c.strokeStyle = '#e3e7f2'; c.beginPath();
    for (const x of ticks(v.xmin, v.xmax, v.xstep)) { const X = Math.round(this.X(x)) + 0.5; c.moveTo(X, T); c.lineTo(X, h - B); }
    for (const y of ticks(v.ymin, v.ymax, v.ystep)) { const Y = Math.round(this.Y(y)) + 0.5; c.moveTo(L, Y); c.lineTo(w - R, Y); }
    c.stroke();
    // axes: the zero lines where they are visible, else the frame
    c.strokeStyle = '#56607a'; c.lineWidth = 1.6; c.beginPath();
    const ax = v.xmin <= 0 && v.xmax >= 0 ? this.X(0) : L; const ay = v.ymin <= 0 && v.ymax >= 0 ? this.Y(0) : h - B;
    c.moveTo(ax, T); c.lineTo(ax, h - B); c.moveTo(L, ay); c.lineTo(w - R, ay); c.stroke();
    // tick labels in the margins
    c.fillStyle = '#3d4763'; c.textAlign = 'right'; c.textBaseline = 'middle';
    for (const y of yl) c.fillText(fmtT(y), L - 6, this.Y(y));
    c.textAlign = 'center'; c.textBaseline = 'top';
    for (const x of ticks(v.xmin, v.xmax, lx)) c.fillText(fmtT(x), this.X(x), h - B + 5);
    // axis titles inside the plot
    c.fillStyle = '#2a3f7a'; c.font = `700 ${fs}px system-ui, -apple-system, sans-serif`;
    if (v.yt) { c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(v.yt, L + 6, T + 2); }
    if (v.xt) { c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText(v.xt, w - R - 4, Math.min(ay, h - B) - 4); }
    // items, clipped to the plot
    c.save(); c.beginPath(); c.rect(L, T, w - L - R, h - T - B); c.clip();
    for (const it of this.items) this.item(it, fs);
    c.restore();
    for (const hd of this.handles) {
      const X = this.X(hd.x), Y = this.Y(hd.y);
      c.fillStyle = (hd.color || COL.b) + '33'; c.beginPath(); c.arc(X, Y, 19, 0, 7); c.fill();
      c.fillStyle = hd.color || COL.b; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(X, Y, 11, 0, 7); c.fill(); c.stroke();
    }
    if (this.label) this.cv.setAttribute('aria-label', this.label);
  }
  item(it, fs) {
    const c = this.cx, v = this.view;
    c.setLineDash(it.dash ? [7, 6] : []); c.strokeStyle = it.color || COL.a; c.fillStyle = it.color || COL.a; c.lineWidth = (it.w || 3) * (v.lw || 1);
    if (it.fn) {
      const a = it.from ?? v.xmin, b = it.to ?? v.xmax, n = 320; let pen = false; c.beginPath();
      for (let i = 0; i <= n; i++) {
        const x = a + (b - a) * i / n, y = it.fn(x);
        if (!Number.isFinite(y) || Math.abs(y) > 1e9) { pen = false; continue; }
        const Y = clamp(this.Y(y), -5000, 5000);
        if (pen) c.lineTo(this.X(x), Y); else { c.moveTo(this.X(x), Y); pen = true; }
      }
      c.stroke();
    } else if (it.pts) {
      c.beginPath(); it.pts.forEach(([x, y], i) => (i ? c.lineTo(this.X(x), this.Y(y)) : c.moveTo(this.X(x), this.Y(y)))); c.stroke();
    } else if (it.seg) {
      const [x1, y1, x2, y2] = it.seg; c.beginPath(); c.moveTo(this.X(x1), this.Y(y1)); c.lineTo(this.X(x2), this.Y(y2)); c.stroke();
    } else if (it.vx !== undefined) {
      c.beginPath(); c.moveTo(this.X(it.vx), this.Y(v.ymax)); c.lineTo(this.X(it.vx), this.Y(v.ymin)); c.stroke();
    } else if (it.dot) {
      const [x, y] = it.dot; const X = this.X(x), Y = this.Y(y);
      c.setLineDash([]); c.beginPath(); c.arc(X, Y, (it.r || 5.5) * (v.lw || 1), 0, 7);
      if (it.ring) { c.lineWidth = 3; c.stroke(); } else { c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
    }
    if (it.text) {
      const [x, y] = it.at || it.dot || [0, 0]; c.setLineDash([]);
      c.font = `700 ${fs}px system-ui, -apple-system, sans-serif`; c.textAlign = it.align || 'left'; c.textBaseline = 'middle';
      const X = this.X(x) + (it.dx ?? 9), Y = this.Y(y) + (it.dy ?? -12); const tw = c.measureText(it.text).width;
      const bx = it.align === 'center' ? X - tw / 2 : it.align === 'right' ? X - tw : X;
      c.fillStyle = '#ffffffd9'; c.fillRect(bx - 3, Y - fs * 0.65, tw + 6, fs * 1.3);
      c.fillStyle = it.tcolor || it.color || COL.a; c.fillText(it.text, X, Y);
    }
    c.setLineDash([]);
  }
}

// ---------- sliders: a range plus − and + for precise steps with a finger ----------
let uid = 0;
function sliders(host, defs, onChange) {
  const id0 = ++uid;
  host.innerHTML = defs.map((d) => `<div class="ctrl" data-id="${d.id}"><label for="r${id0}${d.id}"></label><button type="button" data-step="-1" aria-label="Minska ${d.name}">−</button><input type="range" id="r${id0}${d.id}" min="${d.min}" max="${d.max}" step="${d.step}" aria-label="${d.name}"><button type="button" data-step="1" aria-label="Öka ${d.name}">+</button></div>`).join('');
  const row = (id) => host.querySelector(`[data-id="${id}"]`);
  const def = (id) => defs.find((d) => d.id === id);
  const label = (id) => { row(id).querySelector('label').textContent = `${def(id).label} = ${(def(id).fmt || sv)(api.get(id))}`; };
  const api = {
    get: (id) => +row(id).querySelector('input').value,
    set(id, v) { const inp = row(id).querySelector('input'); inp.value = String(rnd(clamp(v, +inp.min, +inp.max))); label(id); },
    values() { const o = {}; for (const d of defs) o[d.id] = api.get(d.id); return o; },
    setAll(o) { for (const k of Object.keys(o)) api.set(k, o[k]); },
    reset() { for (const d of defs) api.set(d.id, d.val); },
    range(id, min, max, step) { const inp = row(id).querySelector('input'); inp.min = min; inp.max = max; if (step) inp.step = step; label(id); },
    only(ids) { for (const d of defs) row(d.id).hidden = ids ? !ids.includes(d.id) : false; },
  };
  for (const d of defs) {
    const r = row(d.id); const inp = r.querySelector('input');
    inp.addEventListener('input', () => { label(d.id); onChange(d.id); });
    r.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { api.set(d.id, +inp.value + +inp.step * +b.dataset.step); onChange(d.id); }));
  }
  api.reset();
  return api;
}

// ---------- a model: a graph with sliders, a readout and (optionally) more below ----------
function SliderModel(el, cfg) {
  el.innerHTML = `<div class="gwrap"></div>${cfg.below || ''}<p class="readout" aria-live="polite"></p><div class="ctrls"></div>`;
  const g = new Graph(el.querySelector('.gwrap'), cfg.view);
  const ro = el.querySelector('.readout'), ctr = el.querySelector('.ctrls');
  let spec = { user: true, ctrls: true };
  const c = sliders(ctr, cfg.defs, () => render());
  function render() {
    const s = c.values();
    if (spec.user && cfg.dynView && !spec.view) g.view = cfg.dynView(s, spec);
    const items = [...(spec.under || [])];
    if (spec.user) items.push(...cfg.user(s, spec));
    items.push(...(spec.items || []));
    g.items = items;
    g.label = spec.label || (spec.user ? cfg.label(s, spec) : 'Graf');
    g.draw();
    ro.innerHTML = spec.readout ?? (spec.user ? cfg.readout(s, spec) : '');
    ctr.hidden = !spec.ctrls; c.only(spec.only || null);
    cfg.after?.(s, spec, el);
  }
  const m = { el, g, c, render, get spec() { return spec; },
    explore() { spec = { user: true, ctrls: true, explore: true }; g.view = cfg.view; c.reset(); cfg.onExplore?.(m); render(); },
    show(sp) { spec = { user: false, ctrls: false, ...sp }; g.view = sp.view || cfg.view; if (sp.reset !== false && !sp.keep) c.reset(); if (sp.values) c.setAll(sp.values); render(); },
    idle() { spec = { user: true, ctrls: true, explore: true }; g.view = cfg.view; cfg.onExplore?.(m); render(); },
    free() { m.idle(); },
    values: () => c.values() };
  return m;
}

// ---------- the number pad: digits, minus and decimal comma (a keyboard works too) ----------
let activePad = null;
document.addEventListener('keydown', (e) => {
  if (!activePad || activePad.off || !activePad.host.isConnected) return;
  const k = e.key;
  if (/^[0-9]$/.test(k)) activePad.press(k);
  else if (k === '-' || k === '−') activePad.press('neg');
  else if (k === ',' || k === '.') activePad.press('dot');
  else if (k === 'Backspace') activePad.press('del');
  else if (k === 'Enter') { e.preventDefault(); activePad.press('ok'); }
});
function numpad(host, { onSubmit, unit = '' }) {
  let val = '', neg = false;
  const lab = { del: ['⌫', 'Sudda'], neg: ['−', 'Minustecken'], dot: [',', 'Decimalkomma'], ok: ['Svara', 'Svara'] };
  host.innerHTML = `<div class="pad"><div class="padrow"><output class="padout">?</output>${unit ? `<span class="unit">${unit}</span>` : ''}</div>
    <div class="keys">${['7', '8', '9', 'del', '4', '5', '6', 'neg', '1', '2', '3', 'dot', '0', 'ok'].map((k) => `<button type="button" class="key${k === 'ok' ? ' ok' : ''}" data-k="${k}" aria-label="${lab[k] ? lab[k][1] : k}">${lab[k] ? lab[k][0] : k}</button>`).join('')}</div></div>`;
  const out = host.querySelector('.padout');
  const show = () => { out.textContent = val === '' && !neg ? '?' : (neg ? '−' : '') + val; };
  const pad = { host, off: false,
    press(k) {
      if (pad.off) return;
      if (k === 'del') { if (val === '') neg = false; else val = val.slice(0, -1); }
      else if (k === 'neg') neg = !neg;
      else if (k === 'dot') { if (!val.includes(',')) val = (val || '0') + ','; }
      else if (k === 'ok') { if (val !== '' && !val.endsWith(',')) onSubmit(Number(val.replace(',', '.')) * (neg ? -1 : 1)); return; }
      else if (val.length < 9) val = (val === '0' ? '' : val) + k;
      show();
    },
    clear() { val = ''; neg = false; show(); },
    lock() { pad.off = true; host.querySelectorAll('button').forEach((b) => { b.disabled = true; }); },
  };
  host.querySelector('.pad').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) pad.press(b.dataset.k); });
  activePad = pad; show();
  return pad;
}

// ---------- screens ----------
const myStore = makeStore('funktionsverkstan:');
const reached = myStore.get('reached', {});
const klar = myStore.get('klar', {});
const SIDS = ['linje', 'takt', 'data', 'tillvaxt', 'parabel', 'quiz'];
for (const s of document.querySelectorAll('section.st')) {
  s.innerHTML = `<div class="head"><h2>${s.dataset.title}</h2><span class="lvl" id="${s.id}-lvl"></span></div>
    <div class="prog" id="${s.id}-prog"></div>
    <div class="split"><div class="taskbox card" id="${s.id}-task"></div>${s.classList.contains('nomodel') ? '' : `<div class="model card" id="${s.id}-model"></div>`}</div>`;
}
function showReach() {
  for (const id of SIDS) {
    const el = $('reach-' + id); if (!el) continue;
    el.textContent = reached[id] ? `Högsta nivå: ${LV[reached[id]][0]}${klar[id] ? ' · klar ✓' : ''}` : '';
  }
}

// ---------- the round: explore first, then six tasks that climb ----------
function round({ sid, gens, n = 6, model = null, explore = null, learned = '', discuss = '' }) {
  const box = $(sid + '-task'), prog = $(sid + '-prog'), badge = $(sid + '-lvl');
  const startLevel = Math.max(1, Math.min(3, (reached[sid] || 1) - 1));
  let level = sid === 'quiz' ? Math.max(2, startLevel) : startLevel;
  let top = level, got = 0, hintsAll = 0, streak = 0, bestStreak = 0, idx = 0, extras = 0, lastGen = null, alive = true;
  const plan = Array.from({ length: n }, () => ({ scored: true, res: null }));
  G.cleanups.push(() => { alive = false; activePad = null; });
  const setBadge = (l) => { badge.textContent = lvName(l); badge.classList.toggle('kluring', l === 4); };
  function drawProg() {
    const sym = { first: '✓', late: '↻', shown: '–' };
    prog.innerHTML = plan.map((s, k) => {
      const cls = s.res || (k === idx ? 'cur' : 'todo');
      const label = `${s.scored ? 'Uppgift' : 'Repetition'} ${k + 1}: ${s.res === 'first' ? 'rätt på första försöket' : s.res === 'late' ? 'rätt efter flera försök' : s.res === 'shown' ? 'lösningen visades' : k === idx ? 'nu' : 'kommer'}`;
      return `<span class="dot ${cls}${s.scored ? '' : ' rep'}" role="img" aria-label="${label}">${s.res ? sym[s.res] : k === idx ? '▸' : '·'}</span>`;
    }).join('') + (streak >= 2 ? `<span class="streak">🔥 ${streak} i rad</span>` : '') + `<span class="mastery">${klar[sid] || bestStreak >= 4 ? 'Stationen klar ✓' : `Mot klar: ${Math.min(streak, 4)}/4 i rad`}</span>`;
  }
  function pickGen(lv) { const list = gens[lv]; let g = pick(list); if (list.length > 1 && g === lastGen) g = pick(list.filter((x) => x !== lastGen)); return g; }

  function showTask() {
    if (!alive) return;
    const slot = plan[idx];
    if (!slot.level) slot.level = level;
    if (!slot.gen) slot.gen = pickGen(slot.level);
    lastGen = slot.gen;
    const lv = slot.level; const t = slot.gen(lv);
    window.__fv = { t, sid, model };   // read only by the automated test run
    top = Math.max(top, lv); setBadge(lv); drawProg();
    if (model) { if (t.model) t.model(model); else model.idle(); }
    const no = plan.slice(0, idx + 1).filter((s) => s.scored).length;
    box.innerHTML = `<p class="kicker">${slot.scored ? `Uppgift ${no} av ${n}` : '↻ Repetition: en liknande uppgift igen (räknas inte)'}${lv === 4 ? ' · <span class="klu">Kluring</span>' : ''}${t.utm ? ' · <span class="utm">Utmaning: flera vägar</span>' : ''}</p>
      <div class="prompt">${t.prompt}</div><div class="answer"></div><div class="hints"></div>
      <p class="feedback" aria-live="polite"></p>
      <div class="row actions"><button type="button" class="ghost hintbtn"></button><button type="button" class="primary next" hidden>Nästa</button></div>`;
    const ans = box.querySelector('.answer'), fb = box.querySelector('.feedback'), hb = box.querySelector('.hintbtn'), nx = box.querySelector('.next'), hl = box.querySelector('.hints');
    let attempts = 0, hints = 0, over = false, pad = null;
    const H = (h) => (typeof h === 'function' ? h() : h);
    const hintLabel = () => { hb.textContent = `💡 Ledtråd ${hints + 1} av ${t.hints.length}`; hb.hidden = hints >= t.hints.length; };
    hintLabel();
    hb.onclick = () => { if (over) return; hl.insertAdjacentHTML('beforeend', `<p class="hint"><b>${['Knuff', 'Metod', 'Ett steg'][hints] || 'Ledtråd'}:</b> ${H(t.hints[hints])}</p>`); hints++; hintsAll++; sk('hint'); hintLabel(); };
    function lockAll() { over = true; hb.hidden = true; pad?.lock(); ans.querySelectorAll('button').forEach((b) => { b.disabled = true; }); }
    function right() { if (over) return; lockAll(); G.feedback(fb, true, `<b>✓ Rätt!</b> ${H(t.why)}`); end(attempts === 0 ? 'first' : 'late'); }
    function wrong(msg) {
      if (over) return; attempts++; sk('hint');
      if (attempts >= 2) {
        lockAll(); if (model) t.reveal?.(model, ans);
        G.feedback(fb, false, `<b>✗ ${msg || 'Inte riktigt.'}</b><br><b>Så här är det:</b> ${H(t.solution) || ''} ${H(t.why)}`);
        end('shown');
      } else G.feedback(fb, false, `<b>✗ ${msg || 'Inte riktigt.'}</b> Prova igen – eller ta en ledtråd.`);
      pad?.clear();
    }
    function end(res) {
      slot.res = res;
      if (slot.scored && res === 'first') got++;
      if (res === 'first') { streak++; bestStreak = Math.max(bestStreak, streak); } else streak = 0;
      if (res === 'first' && hints <= 1) level = Math.min(4, lv + 1);
      else if (res === 'shown') level = Math.max(1, lv - 1);
      else level = lv;
      if (slot.scored && res !== 'first' && extras < 2) { plan.push({ scored: false, level: lv, gen: slot.gen, res: null }); extras++; }
      drawProg();
      nx.hidden = false; nx.textContent = idx < plan.length - 1 ? 'Nästa uppgift →' : 'Se resultatet';
      nx.onclick = () => { idx++; if (idx < plan.length) showTask(); else done(); };
    }
    if (t.kind === 'num') {
      pad = numpad(ans, { unit: t.unit || '', onSubmit: (v) => {
        if (over) return;
        if (Math.abs(v - t.answer) <= (t.tol ?? 1e-6)) right(); else wrong(t.miss?.(v));
      } });
    } else if (t.kind === 'choice') {
      ans.innerHTML = `<div class="choices${t.pics ? ' pics' : ''}"></div>`; const c = ans.firstChild;
      const opts = t.options.map((o, k) => ({ ...(typeof o === 'string' ? { t: o } : o), ok: k === 0 }));
      for (const o of shuffle(opts)) {
        const b = document.createElement('button'); b.type = 'button'; b.innerHTML = o.t; b.dataset.ok = o.ok ? '1' : '';
        if (o.aria) b.setAttribute('aria-label', o.aria);
        b.onclick = () => {
          if (over || b.classList.contains('wrong')) return;
          if (o.ok) { b.classList.add('right'); right(); } else { b.classList.add('wrong'); wrong(o.miss); if (over) c.querySelector('[data-ok="1"]').classList.add('right'); }
        };
        c.append(b);
      }
    } else if (t.kind === 'live') {
      ans.innerHTML = `<p class="tip">${t.tip}</p><button type="button" class="primary check">Kontrollera</button>`;
      t.setup(model);
      ans.querySelector('.check').onclick = () => { if (over) return; const r = t.check(model); r === true ? right() : wrong(r); };
    }
  }

  function done() {
    const bonus = hintsAll === 0 && got >= n - 2 ? 1 : 0;
    reached[sid] = Math.max(reached[sid] || 0, top); myStore.set('reached', reached);
    if (bestStreak >= 4) { klar[sid] = true; myStore.set('klar', klar); }
    badge.textContent = `Högsta nivå: ${LV[top][0]}`; badge.classList.toggle('kluring', top === 4); drawProg();
    model?.free(); activePad = null;
    G.finish(sid, got + bonus, n + 1, box, `stjärnor<br><span class="sub">${got} av ${n} rätt på första försöket${bonus ? ' + 1 ⭐ för att du klarade dig utan ledtrådar' : hintsAll ? ` · ${hintsAll} ${hintsAll === 1 ? 'ledtråd' : 'ledtrådar'}` : ''}. Högsta nivå: <b>${lvName(top)}</b>.${bestStreak >= 4 ? ' Stationen är klar ✓ (minst fyra rätt i rad).' : ' Fyra rätt i rad gör stationen klar.'}</span>
      <p class="learned"><b>Det här kan du nu:</b> ${learned}</p>${discuss ? `<p class="discuss"><b>Diskutera i klassen:</b> ${discuss}</p>` : ''}`);
    showReach();
  }

  function startExplore() {
    model.explore(); badge.textContent = 'Utforska'; badge.classList.remove('kluring'); prog.innerHTML = '';
    window.__fv = { explore: true, sid, model };
    box.innerHTML = `<p class="kicker">Utforska först</p><div class="prompt">${explore.text}</div>
      <div class="predict"><p class="pq"><b>Förutsäg:</b> ${explore.q}</p><div class="choices"></div><p class="feedback" aria-live="polite"></p></div>
      <button type="button" class="primary go">Starta utmaningen →</button>`;
    const c = box.querySelector('.choices'), fb = box.querySelector('.feedback'); let said = false;
    explore.options.forEach((o, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = o; b.dataset.ok = k ? '' : '1';
      b.onclick = () => {
        if (said) return; said = true;
        c.querySelectorAll('button').forEach((x) => { x.disabled = true; if (x.dataset.ok) x.classList.add('right'); });
        if (k) b.classList.add('wrong');
        fb.className = 'feedback ' + (k ? 'no' : 'ok');
        fb.innerHTML = `${k ? '<b>✗ Inte riktigt – men bra att du gissade först.</b>' : '<b>✓ Bra förutsägelse!</b>'} ${explore.why}`;
        fb.insertAdjacentHTML('afterend', `<p class="rule"><b>Regeln:</b> ${explore.rule}</p>`);
      };
      c.append(b);
    });
    shuffle([...c.children]).forEach((b) => c.append(b));
    box.querySelector('.go').onclick = () => showTask();
  }
  if (explore && model) startExplore(); else showTask();
}

const mc = (item) => ({ kind: 'choice', prompt: item.q, options: item.o, hints: item.h, why: item.why, solution: '', utm: item.utm });
const LINE_VIEW = { xmin: -6, xmax: 6, ymin: -6, ymax: 6, xstep: 1, ystep: 1, aspect: 1, square: true, xt: 'x', yt: 'y' };

// =====================================================================================================
// Station 1: Räta linjen – y = kx + m
// =====================================================================================================
function LineModel(el) {
  return SliderModel(el, {
    view: LINE_VIEW,
    defs: [{ id: 'k', label: 'k', name: 'lutningen k', min: -4, max: 4, step: 0.5, val: 1 }, { id: 'm', label: 'm', name: 'm', min: -5, max: 5, step: 0.5, val: 0 }],
    user: ({ k, m }) => [
      { seg: [0, m, 1, m], color: COL.b, w: 2.5, dash: true }, { seg: [1, m, 1, m + k], color: COL.b, w: 2.5, dash: true },
      { fn: (x) => k * x + m, color: COL.a, w: 3.5 }, { dot: [0, m], color: COL.a, text: `(0, ${sv(m)})`, dx: -10, align: 'right', dy: 12 },
      { at: [1, m + k / 2], text: `${k >= 0 ? '+' : ''}${sv(k)}`, color: COL.b, dx: 8, dy: 0 },
    ],
    readout: ({ k, m }) => `Din linje: <b>${lin(k, m)}</b> · lutning ${sv(k)}, skär y-axeln i ${pt(0, m)}`,
    label: ({ k, m }) => `Graf med linjen ${lin(k, m)}`,
  });
}
const lineItem = (k, m, color = COL.a) => ({ fn: (x) => k * x + m, color, w: 3.5 });

function gReadM() {
  const k = pick([-2, -1, 1, 2, 3, -3, 0.5]); const m = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
  return { kind: 'num', answer: m,
    prompt: `<p>Linjen i grafen har en ekvation av formen ${E('y = kx + m')}. Vilket värde har <b>m</b>?</p>`,
    model: (md) => md.show({ items: [lineItem(k, m)], label: 'Graf med en rät linje' }),
    hints: ['m syns där linjen korsar den lodräta axeln, y-axeln.', 'Följ linjen till x = 0 och läs av y-värdet där.', `När x = 0 blir y = k · 0 + m = m. Leta upp punkten på linjen rakt ovanför eller under origo.`],
    miss: (v) => (v === k ? 'Det där är lutningen k – hur mycket linjen stiger per steg. m är där linjen skär y-axeln.' : v === -m ? 'Rätt avstånd från origo, men åt fel håll. Ligger skärningen över eller under x-axeln?' : null),
    why: `m = ${sv(m)}: linjen skär y-axeln i ${pt(0, m)}. Hela ekvationen är ${E(lin(k, m))}.` };
}
function gEvalLin() {
  const k = pick([-4, -3, -2, 2, 3, 4, 5]); const m = ri(-6, 6); const x = pick([-4, -3, -2, -1, 2, 3, 4, 5]);
  const y = k * x + m;
  return { kind: 'num', answer: y,
    prompt: `<p>För funktionen ${E(lin(k, m))} – vad är y när x = ${sv(x)}?</p>`,
    hints: ['Byt ut x mot talet. Var noga med tecknen.', `Räkna först k · x = ${sv(k)} · ${par(x)}, lägg sedan till m.`, `${sv(k)} · ${par(x)} = ${sv(k * x)}. Kvar att räkna: ${sv(k * x)}${sgn(m)}.`],
    miss: (v) => (v === -k * x + m ? `Kolla tecknet: ${sv(k)} · ${par(x)} = ${sv(k * x)}.` : v === k + x + m ? 'kx betyder k gånger x, inte k plus x.' : null),
    why: `y = ${sv(k)} · ${par(x)}${sgn(m)} = ${sv(k * x)}${sgn(m)} = ${sv(y)}.` };
}
function gLiveSlope() {
  const k = pick([1, 2, 3, -1, -2]); const m = pick([-3, -2, -1, 1, 2, 3]);
  return { kind: 'live', utm: false,
    prompt: `<p>Ställ in en linje som skär y-axeln i ${pt(0, m)} och som <b>${k > 0 ? 'stiger' : 'sjunker'} ${Math.abs(k)} ${Math.abs(k) === 1 ? 'steg' : 'steg'}</b> för varje steg åt höger.</p>`,
    tip: 'Använd reglagen under grafen och tryck sedan på Kontrollera.',
    setup: (md) => md.show({ user: true, ctrls: true, values: { k: 0.5, m: 0 }, items: [{ dot: [0, m], ring: true, color: COL.c, r: 10 }] }),
    check: (md) => { const s = md.values(); if (s.k === k && s.m === m) return true;
      if (s.m === m) return 'Skärningen stämmer. Kolla lutningen: gå ett steg åt höger – hur mycket ska linjen ändras, och åt vilket håll?';
      if (s.k === k) return `Lutningen stämmer! Men linjen ska gå genom ${pt(0, m)} – det är m som flyttar den.`;
      return 'Inte än. Ta en sak i taget: ställ först in m, sedan k.'; },
    reveal: (md) => { md.c.setAll({ k, m }); md.render(); },
    hints: ['m bestämmer var linjen skär y-axeln, k hur den lutar.', `Sätt m = ${sv(m)} först. Den streckade trappan visar ett steg åt höger och k steg upp eller ner.`, `Linjen ska ${k > 0 ? 'stiga' : 'sjunka'}: k är ${k > 0 ? 'positivt' : 'negativt'}.`],
    solution: `k = ${sv(k)} och m = ${sv(m)}.`, why: `Linjen är ${E(lin(k, m))}: m = ${sv(m)} ger skärningen ${pt(0, m)}, k = ${sv(k)} ger ${Math.abs(k)} steg ${k > 0 ? 'upp' : 'ner'} per steg åt höger.` };
}
function gReadK() {
  const k = pick([-3, -2, -1, 1, 2, 3, 0.5, -0.5]); const m = pick([-3, -2, -1, 0, 1, 2, 3]);
  const dx = Number.isInteger(k) ? 1 : 2;
  return { kind: 'num', answer: k,
    prompt: '<p>Vilket värde har lutningen <b>k</b> för linjen i grafen?</p>',
    model: (md) => md.show({ items: [lineItem(k, m)], label: 'Graf med en rät linje' }),
    hints: ['Lutningen säger hur mycket y ändras när x ökar med 1.', 'Välj två punkter där linjen går genom rutnätets hörn. k = (ändring i y) / (ändring i x).', `Från ${pt(0, m)} till ${pt(dx, m + k * dx)}: y ändras ${sv(k * dx)} när x ökar ${dx}.`],
    miss: (v) => (v === -k ? `Rätt storlek men fel tecken. Linjen ${k < 0 ? 'sjunker' : 'stiger'} när du går åt höger, så k är ${k < 0 ? 'negativt' : 'positivt'}.` : v === m && v !== k ? 'Det är m, skärningen med y-axeln. k är lutningen.' : Math.abs(v * k - 1) < 1e-9 ? 'Du räknade x-steg per y-steg. k = ändringen i y delat med ändringen i x.' : null),
    why: `k = ${sv(k)}: för varje steg åt höger ${k > 0 ? 'stiger' : 'sjunker'} linjen ${sv(Math.abs(k))}. Ekvationen är ${E(lin(k, m))}.` };
}
function twoPoints(kSet) {
  for (;;) {
    const k = pick(kSet); const m = ri(-4, 4); const x1 = ri(-5, 3); const x2 = x1 + pick(Number.isInteger(k) ? [1, 2, 3] : [2, 4]);
    const y1 = k * x1 + m, y2 = k * x2 + m;
    if (x2 <= 5 && Math.abs(y1) <= 5 && Math.abs(y2) <= 5 && Number.isInteger(y1) && Number.isInteger(y2) && x1 !== 0) return { k, m, x1, y1, x2, y2 };
  }
}
function gLiveTwoPts() {
  const { k, m, x1, y1, x2, y2 } = twoPoints([1, 2, 3, -1, -2, -3, 0.5, -0.5]);
  return { kind: 'live',
    prompt: `<p>Ställ in linjen så att den går genom <b>A ${pt(x1, y1)}</b> och <b>B ${pt(x2, y2)}</b>.</p>`,
    tip: 'Dra i reglagen tills linjen går genom båda punkterna, och tryck sedan på Kontrollera.',
    setup: (md) => md.show({ user: true, ctrls: true, values: { k: 0, m: 0 }, items: [{ dot: [x1, y1], color: COL.c, r: 7, text: 'A' }, { dot: [x2, y2], color: COL.c, r: 7, text: 'B' }] }),
    check: (md) => { const s = md.values(); if (s.k === k && s.m === m) return true;
      const onA = s.k * x1 + s.m === y1, onB = s.k * x2 + s.m === y2;
      if (onA || onB) return `Linjen går genom ${onA ? 'A' : 'B'} men inte genom ${onA ? 'B' : 'A'}. Ändra lutningen – och flytta sedan linjen med m.`;
      return 'Inte än. Börja med lutningen mellan A och B.'; },
    reveal: (md) => { md.c.setAll({ k, m }); md.render(); },
    hints: ['Börja med lutningen: hur mycket ändras y mellan A och B, och hur mycket ändras x?', 'k = (y₂ − y₁) / (x₂ − x₁). Sätt sedan m så att linjen går genom en av punkterna.', `k = (${sv(y2)} − ${par(y1)}) / (${sv(x2)} − ${par(x1)}) = ${sv(y2 - y1)} / ${sv(x2 - x1)}.`],
    solution: `k = ${sv(k)} och m = ${sv(m)}.`, why: `Linjen genom A och B är ${E(lin(k, m))}. Kontroll: ${sv(k)} · ${par(x1)}${sgn(m)} = ${sv(y1)} ✓` };
}
function gEqMatch() {
  let K, M; do { K = pick([-3, -2, -1, 1, 2, 3]); M = pick([-4, -3, -2, -1, 1, 2, 3, 4]); } while (Math.abs(K) === Math.abs(M));
  return { kind: 'choice',
    prompt: '<p>Vilken ekvation har linjen i grafen?</p>',
    model: (md) => md.show({ items: [lineItem(K, M)], label: 'Graf med en rät linje' }),
    options: [E(lin(K, M)), { t: E(lin(-K, M)), miss: 'Fel tecken på k: åt vilket håll lutar linjen när du går åt höger?' },
      { t: E(lin(M, K)), miss: 'k och m har bytt plats: m är skärningen med y-axeln, k lutningen.' }, { t: E(lin(K, -M)), miss: 'Kolla var linjen skär y-axeln – över eller under origo?' }],
    hints: ['Två saker avgör: var linjen skär y-axeln (m) och hur den lutar (k).', 'Läs av m vid x = 0. Gå sedan ett steg åt höger och se hur mycket y ändras.', `Linjen skär y-axeln i ${pt(0, M)}.`],
    why: `Linjen skär y-axeln i ${pt(0, M)}, så m = ${sv(M)}, och den ${K > 0 ? 'stiger' : 'sjunker'} ${Math.abs(K)} per steg åt höger, så k = ${sv(K)}.` };
}
function gKTwo() {
  for (;;) {
    const k = pick([0.5, 1.5, 2.5, -0.5, -1.5, -2.5, 3, -3, 0.25, -0.75]); const dx = pick(k * 4 % 2 ? [4, 8] : Number.isInteger(k) ? [2, 3, 5] : [2, 4, 6]);
    const x1 = ri(-6, 4), y1 = ri(-6, 6); const x2 = x1 + dx, y2 = y1 + k * dx;
    if (!Number.isInteger(y2)) continue;
    const dy = y2 - y1;
    return { kind: 'num', answer: k,
      prompt: `<p>En linje går genom punkterna ${pt(x1, y1)} och ${pt(x2, y2)}. Vad är lutningen <b>k</b>? Svara i decimalform.</p>`,
      model: (md) => md.show({ view: { ...LINE_VIEW, xmin: Math.min(-6, x1 - 1), xmax: Math.max(6, x2 + 1), ymin: Math.min(-6, y1 - 1, y2 - 1), ymax: Math.max(6, y1 + 1, y2 + 1), square: false }, items: [{ dot: [x1, y1], color: COL.c, r: 7 }, { dot: [x2, y2], color: COL.c, r: 7 }], label: 'Graf med två punkter' }),
      hints: ['Lutning = hur mycket y ändras delat med hur mycket x ändras.', `Ändringen i y: ${sv(y2)} − ${par(y1)}. Ändringen i x: ${sv(x2)} − ${par(x1)}.`, `k = ${sv(dy)} / ${sv(dx)}. Gör om bråket till decimalform.`],
      miss: (v) => (Math.abs(v - dx / dy) < 1e-9 ? 'Du delade x-ändringen med y-ändringen. Det ska vara tvärtom: k = Δy / Δx.' : v === -k ? `Kolla tecknen: när x ökar ${k > 0 ? 'ökar' : 'minskar'} y – då är k ${k > 0 ? 'positivt' : 'negativt'}.` : null),
      why: `k = (${sv(y2)} − ${par(y1)}) / (${sv(x2)} − ${par(x1)}) = ${sv(dy)} / ${sv(dx)} = ${sv(k)}.` };
  }
}
function gMTwo() {
  const { k, m, x1, y1, x2, y2 } = twoPoints([1, 2, 3, -1, -2, -3]);
  return { kind: 'num', answer: m,
    prompt: `<p>En rät linje går genom ${pt(x1, y1)} och ${pt(x2, y2)}. Var skär den y-axeln? Ange <b>m</b>.</p>`,
    model: (md) => md.show({ items: [{ dot: [x1, y1], color: COL.c, r: 7 }, { dot: [x2, y2], color: COL.c, r: 7 }], label: 'Graf med två punkter' }),
    hints: ['Ta reda på lutningen k först.', `k = ${sv(y2 - y1)} / ${sv(x2 - x1)} = ${sv(k)}. Sätt in en av punkterna i y = kx + m.`, `${sv(y1)} = ${sv(k)} · ${par(x1)} + m, alltså ${sv(y1)} = ${sv(k * x1)} + m.`],
    miss: (v) => (v === y1 - k * x2 || v === y2 - k * x1 ? 'Du blandade ihop punkterna: x och y måste komma från samma punkt.' : v === -m ? 'Kolla tecknet när du flyttar över kx.' : null),
    why: `k = ${sv(k)}. Ur ${pt(x1, y1)}: m = ${sv(y1)} − ${par(k * x1)} = ${sv(m)}. Linjen är ${E(lin(k, m))}.` };
}
function gRoot() {
  for (;;) {
    const k = pick([2, -2, 3, -3, 4, -4, 0.5, -0.5]); const r = pick([-4, -3, -2, -1, 1, 2, 3, 4, -2.5, -1.5, 1.5, 2.5, 0.5]);
    const m = -k * r; if (!Number.isInteger(m) || m === 0 || Math.abs(m) > 9) continue;
    return { kind: 'num', answer: r,
      prompt: `<p>Var skär linjen ${E(lin(k, m))} <b>x-axeln</b>? Ange x.</p>`,
      model: (md) => md.show({ view: { ...LINE_VIEW, ymin: -10, ymax: 10, square: false }, items: [lineItem(k, m)], label: `Graf med linjen ${lin(k, m)}` }),
      hints: ['På x-axeln är y = 0.', `Lös ekvationen 0 = ${kx(k)}${sgn(m)}.`, `${kx(k)} = ${sv(-m)}, alltså x = ${sv(-m)} / ${par(k)}.`],
      miss: (v) => (v === m ? 'Det är skärningen med y-axeln. På x-axeln är det y som är 0, inte x.' : Math.abs(v - m / k) < 1e-9 ? 'Nästan – kolla tecknet: kx = −m.' : null),
      why: `0 = ${kx(k)}${sgn(m)} ger ${kx(k)} = ${sv(-m)} och x = ${sv(r)}. Linjen skär x-axeln i ${pt(r, 0)}.` };
  }
}
function gIntersect() {
  for (;;) {
    const X = ri(-3, 3), Y = ri(-4, 4); const k1 = pick([-3, -2, -1, 1, 2, 3]); const k2 = pick([-3, -2, -1, 1, 2, 3, 0.5, -0.5]);
    if (k1 === k2) continue;
    const m1 = Y - k1 * X, m2 = Y - k2 * X; if (!Number.isInteger(m2) || Math.abs(m1) > 9 || Math.abs(m2) > 9 || m1 === m2) continue;
    const askX = Math.random() < 0.5;
    return { kind: 'num', answer: askX ? X : Y, utm: true,
      prompt: `<p>Linjerna ${E(lin(k1, m1))} och ${E(lin(k2, m2))} skär varandra i en punkt. Vad är punktens <b>${askX ? 'x' : 'y'}-koordinat</b>?</p>`,
      model: (md) => md.show({ view: { ...LINE_VIEW, ymin: -8, ymax: 8, square: false }, items: [lineItem(k1, m1), lineItem(k2, m2, COL.b)], label: 'Graf med två linjer' }),
      hints: ['I skärningspunkten har båda linjerna samma x och samma y.', `Sätt uttrycken lika: ${kx(k1)}${sgn(m1)} = ${kx(k2)}${sgn(m2)}, och lös ut x.${askX ? '' : ' Sätt sedan in x i en av ekvationerna.'}`, `Samla x på ena sidan: ${sv(rnd(k1 - k2))}x = ${sv(m2 - m1)}.`],
      miss: (v) => (askX && v === Y ? 'Det är y-koordinaten. Frågan gäller x.' : !askX && v === X ? 'Det är x-koordinaten. Sätt in den i en av ekvationerna för att få y.' : null),
      solution: `Skärningspunkten är ${pt(X, Y)}.`,
      why: `Tre vägar: <b>algebra</b> – ${sv(rnd(k1 - k2))}x = ${sv(m2 - m1)} ger x = ${sv(X)} och y = ${sv(k1)} · ${par(X)}${sgn(m1)} = ${sv(Y)}; <b>graf</b> – läs av där linjerna möts; <b>tabell</b> – räkna y för några x tills båda ger samma. Punkten är ${pt(X, Y)}.` };
  }
}
function gPerp() {
  const k = pick([2, -2, 4, -4, 0.5, -0.5, 0.25, -0.25]); const m = ri(-3, 3); const a = rnd(-1 / k);
  return { kind: 'num', answer: a,
    prompt: `<p>Linjen L är ${E(lin(k, m))}. En annan linje är <b>vinkelrät</b> mot L (de möts i rät vinkel). Vilken lutning har den? Svara i decimalform.</p>`,
    model: (md) => md.show({ user: true, ctrls: true, values: { k: 1, m: 0 }, items: [lineItem(k, m, COL.b), { at: [3.2, clamp(k * 3.2 + m, -5, 5)], text: 'L', color: COL.b, dx: 6, dy: 0 }] }),
    hints: ['Rita L på rutat papper – eller prova med reglagen i Räta linjen. När ser linjerna vinkelräta ut?', `L:s trappa går 1 steg åt höger och ${sv(k)} upp. Vrid trappan ett kvarts varv: då går den ${sv(Math.abs(k))} åt ${k > 0 ? 'vänster' : 'höger'} och 1 upp.`, 'För två vinkelräta linjer gäller k₁ · k₂ = −1.'],
    miss: (v) => (Math.abs(v - 1 / k) < 1e-9 ? 'Rätt storlek men fel tecken: en vinkelrät linje lutar åt andra hållet.' : v === -k ? 'Att byta tecken räcker inte – en kvarts vridning byter också plats på stegen åt höger och uppåt.' : null),
    why: `Lutningen är ${sv(a)}: ${sv(k)} · ${par(a)} = −1. Att produkten av lutningarna blir −1 för vinkelräta linjer är gymnasiematte – snyggt!` };
}
const LINE_BANK = [
  { q: '<p>Påstående: <i>Två linjer med samma k skär aldrig varandra.</i> Stämmer det alltid?</p>',
    o: ['Nästan – de skär aldrig, utom när m också är lika: då är det samma linje', { t: 'Ja, alltid', miss: 'Tänk på fallet då båda har samma m också.' }, { t: 'Nej, de skär alltid varandra i origo', miss: 'Prova y = x + 1 och y = x + 2 med reglagen.' }, { t: 'Bara om k är positivt', miss: 'Tecknet på k spelar ingen roll – båda lutar lika.' }],
    h: ['Rita två linjer med samma lutning. Vad har de gemensamt?', 'Sätt kx + m₁ = kx + m₂ och se vad som händer med x.', 'kx tar ut varandra: kvar blir m₁ = m₂.'],
    why: 'Samma k betyder parallella linjer. kx + m₁ = kx + m₂ ger m₁ = m₂ – om m är olika finns ingen lösning, de möts aldrig. Om m är lika är det samma linje.' },
  { q: `<p>Alla linjer av formen ${E('y = kx + 3')} – vad har de gemensamt?</p>`,
    o: ['De går alla genom punkten (0, 3)', { t: 'De är parallella', miss: 'Parallella linjer har samma k – här kan k vara vad som helst.' }, { t: 'De går alla genom (3, 0)', miss: 'Sätt in x = 3: y = 3k + 3, vilket beror på k.' }, { t: 'De har lutningen 3', miss: '3 är m, inte k.' }],
    h: ['Vilken del av ekvationen är fast och vilken kan ändras?', 'Vilket x gör att k inte spelar någon roll?', 'Sätt in x = 0.'],
    why: 'När x = 0 blir y = k · 0 + 3 = 3, vilket k som helst. Alla linjerna går genom (0, 3) – de bildar en solfjäder kring den punkten.' },
  { q: `<p>Linjen ${E('y = 2x + 1')} flyttas 3 steg <b>åt höger</b>. Vilken blir den nya ekvationen?</p>`,
    o: [E('y = 2x − 5'), { t: E('y = 2x + 4'), miss: 'Det är att flytta linjen 3 steg uppåt.' }, { t: E('y = 2x − 2'), miss: 'Prova med en punkt: (0, 1) flyttas till (3, 1). Ligger (3, 1) på din linje?' }, { t: E('y = 5x + 1'), miss: 'En förflyttning ändrar inte lutningen.' }],
    h: ['En förflyttning ändrar inte lutningen. Vad händer med skärningen?', 'Punkten (0, 1) flyttas till (3, 1). Den nya linjen har k = 2 och går genom (3, 1).', '1 = 2 · 3 + m. Lös ut m.'],
    why: 'k = 2 är kvar. Den nya linjen går genom (3, 1): 1 = 6 + m ger m = −5. Åt höger 3 steg med lutning 2 är samma sak som 6 steg nedåt.', utm: true },
  { q: '<p>En linje går genom (1, 4) och (3, 8). Går den också genom (10, 22)?</p>',
    o: ['Ja – linjen är y = 2x + 2, och 2 · 10 + 2 = 22', { t: 'Nej, y blir 21 när x = 10', miss: 'Räkna m: 4 = 2 · 1 + m.' }, { t: 'Nej, y blir 24 när x = 10', miss: 'Kolla m – linjen går inte genom origo.' }, { t: 'Det går inte att veta utan graf', miss: 'Två punkter räcker för att bestämma en rät linje.' }],
    h: ['Två punkter bestämmer en rät linje. Ta fram dess ekvation.', 'k = (8 − 4) / (3 − 1). Sedan m ur en punkt.', 'k = 2 och 4 = 2 · 1 + m.'],
    why: 'k = 4 / 2 = 2 och m = 4 − 2 = 2. När x = 10 blir y = 22, så punkten ligger på linjen. Ett annat sätt: från (3, 8) till (10, 22) är 7 steg åt höger och 14 upp – samma lutning 2.', utm: true },
  { q: '<p>Påstående: <i>Om k fördubblas, fördubblas också y för varje x.</i> Stämmer det?</p>',
    o: ['Bara om m = 0', { t: 'Ja, alltid', miss: 'Prova y = x + 4 och y = 2x + 4 när x = 1.' }, { t: 'Nej, aldrig', miss: 'Prova y = 3x och y = 6x.' }, { t: 'Bara för negativa x', miss: 'Prova y = x + 4 och y = 2x + 4 när x = −1.' }],
    h: ['Prova med ett exempel med m ≠ 0.', 'Jämför 2kx + m med 2 · (kx + m).', '2(kx + m) = 2kx + 2m. När är det lika med 2kx + m?'],
    why: 'Med dubbla k blir y = 2kx + m, men dubbla y vore 2kx + 2m. De är lika för alla x bara om m = 0 – alltså när sambandet är proportionellt.' },
  { q: `<p>Linjen ${E('y = −2x + 6')} bildar en triangel med x-axeln och y-axeln. Hur stor är triangelns area?</p>`,
    o: ['9 areaenheter', { t: '18 areaenheter', miss: 'En triangels area är bas · höjd / 2.' }, { t: '12 areaenheter', miss: 'Var skär linjen x-axeln? Sätt y = 0.' }, { t: '6 areaenheter', miss: '6 är höjden längs y-axeln. Basen är skärningen med x-axeln.' }],
    h: ['Triangelns hörn är origo och linjens två skärningar med axlarna.', 'Skärning med y-axeln: x = 0. Med x-axeln: y = 0.', 'Skärningarna är (0, 6) och (3, 0).'],
    why: 'Linjen skär axlarna i (0, 6) och (3, 0). Arean = 3 · 6 / 2 = 9.' },
];
const gLineBank = () => mc(pick(LINE_BANK));

// =====================================================================================================
// Station 2: Grafer i vardagen – distance, time, speed and cost
// =====================================================================================================
const SAM = { pts: [[0, 0], [6, 480], [10, 480], [18, 4480], [22, 4800]], T: 22, who: 'Sam' };
const sAt = (J, t) => { const p = J.pts; for (let i = 1; i < p.length; i++) if (t <= p[i][0]) { const [t0, s0] = p[i - 1], [t1, s1] = p[i]; return s0 + (s1 - s0) * (t - t0) / (t1 - t0); } return p[p.length - 1][1]; };
const vAt = (J, t) => { const p = J.pts; for (let i = 1; i < p.length; i++) if (t < p[i][0] || i === p.length - 1) { const [t0, s0] = p[i - 1], [t1, s1] = p[i]; return (s1 - s0) / (t1 - t0); } return 0; };
const jView = (J) => { const smax = Math.max(...J.pts.map((q) => q[1])); const ys = niceStep(smax / 6); return { xmin: 0, xmax: niceCeil(J.T, 2), ymin: 0, ymax: niceCeil(smax * 1.04, ys), xstep: J.T > 24 ? 2 : 1, ystep: ys, aspect: 0.8, xt: 'tid (min)', yt: 'avstånd hemifrån (m)' }; };
function costView(C) {
  const top = Math.max(...C.lines.map((l) => l.m + l.k * C.X)); const ys = niceStep(top / 6);
  return { xmin: 0, xmax: C.X, ymin: 0, ymax: niceCeil(top * 1.04, ys), xstep: C.X > 16 ? 2 : 1, ystep: ys, aspect: 0.8, xt: C.xt, yt: C.yt };
}
function TaktModel(el) {
  return SliderModel(el, {
    view: jView(SAM),
    below: '<div class="road" aria-hidden="true"><span class="home">🏠</span><span class="goal">🏫</span><span class="who">S</span></div>',
    defs: [{ id: 't', label: 't', name: 'tiden', min: 0, max: 22, step: 0.5, val: 3, fmt: (v) => sv(v) + ' min' }],
    onExplore: (m) => { m.c.range('t', 0, SAM.T, 0.5); },
    user: ({ t }, sp) => {
      if (sp.cost) {
        const C = sp.cost; const x = clamp(t, 0, C.X);
        return [{ vx: x, color: COL.soft, w: 1.5, dash: true }, ...C.lines.flatMap((l) => [{ fn: (u) => l.m + l.k * u, color: l.color, w: 3.5, from: 0 }, { dot: [x, l.m + l.k * x], color: l.color }])];
      }
      const J = sp.journey || SAM; const s = sAt(J, t);
      return [{ pts: J.pts, color: COL.a, w: 3.5 }, { vx: t, color: COL.soft, w: 1.5, dash: true }, { dot: [t, s], color: COL.b, r: 7 }];
    },
    readout: ({ t }, sp) => {
      if (sp.cost) { const C = sp.cost; return `Efter ${sv(t)} ${C.unit}: ${C.lines.map((l) => `<b style="color:${l.color}">${l.name} ${sv(l.m + l.k * t)} kr</b>`).join(' · ')}`; }
      const J = sp.journey || SAM; const s = sAt(J, t); const v = vAt(J, t);
      return `Efter <b>${sv(t)} min</b>: ${sv(s, 0)} m hemifrån · fart just nu <b>${sv(v, 0)} m/min</b>${v ? ` (${sv(v * 60 / 1000, 1)} km/h)` : ' – står still'}`;
    },
    label: ({ t }, sp) => (sp.cost ? 'Graf med två kostnadslinjer' : `Sträcka–tid-graf. Efter ${sv(t)} minuter är personen ${sv(sAt(sp.journey || SAM, t), 0)} meter hemifrån.`),
    after: ({ t }, sp, el) => {
      const road = el.querySelector('.road'); road.hidden = !!sp.cost || !sp.user;
      if (!road.hidden) { const J = sp.journey || SAM; const smax = Math.max(...J.pts.map((q) => q[1])); road.querySelector('.who').style.left = `${8 + 84 * sAt(J, t) / smax}%`; road.querySelector('.who').textContent = (J.who || 'S')[0]; }
    },
  });
}
function makeJourney() {
  const names = ['Alva', 'Leo', 'Mira', 'Noah', 'Elin', 'Omar', 'Saga', 'Ture'];
  const sp = shuffle([40, 60, 80, 100, 120, 150, 200, 250]).slice(0, 3);
  const segs = sp.map((v) => ({ v, d: pick([3, 4, 5, 6]) }));
  segs.splice(ri(1, 2), 0, { v: 0, d: pick([2, 3, 4]) });
  const pts = [[0, 0]]; let t = 0, s = 0;
  for (const g of segs) { g.t0 = t; t += g.d; s += g.v * g.d; g.t1 = t; pts.push([t, s]); }
  return { pts, T: t, segs, who: pick(names) };
}
const showJourney = (J) => (md) => { md.show({ user: true, ctrls: true, journey: J, reset: false }); md.c.range('t', 0, J.T, 0.5); md.c.set('t', 0); md.render(); };
const segName = (g) => `mellan ${g.t0} och ${g.t1} min`;
function gStill() {
  const J = makeJourney(); const stop = J.segs.find((g) => g.v === 0);
  return { kind: 'choice',
    prompt: `<p>Grafen visar hur långt ${J.who} är hemifrån. <b>När står ${J.who} still?</b> Dra i tiden om du vill.</p>`,
    model: showJourney(J),
    options: [segName(stop), ...J.segs.filter((g) => g.v).map((g) => ({ t: segName(g), miss: 'Där ändras avståndet – grafen lutar. Stå still betyder att avståndet är detsamma hela tiden.' }))],
    hints: ['Om man står still ändras inte avståndet hemifrån.', 'Leta efter en del av grafen som är vågrät.', 'Dra tiden längs grafen och titta på farten i texten under.'],
    why: `${segName(stop)} är grafen vågrät: avståndet hemifrån är ${sv(sAt(J, stop.t0), 0)} m hela tiden.` };
}
function gFastest() {
  const J = makeJourney(); const mv = J.segs.filter((g) => g.v); const fast = mv.reduce((a, b) => (b.v > a.v ? b : a));
  return { kind: 'choice',
    prompt: `<p>Grafen visar hur långt ${J.who} är hemifrån. <b>Under vilken del rör sig ${J.who} snabbast?</b></p>`,
    model: showJourney(J),
    options: [segName(fast), ...J.segs.filter((g) => g !== fast).map((g) => ({ t: segName(g), miss: g.v ? 'Jämför lutningen: en brantare graf betyder fler meter per minut.' : 'Där är grafen vågrät – då står personen still.' }))],
    hints: ['Fart = hur många meter man tar sig per minut.', 'I ett sträcka–tid-diagram syns farten som lutningen.', 'Leta efter den brantaste delen av grafen.'],
    why: `${segName(fast)} är grafen brantast: ${sv(fast.v)} m per minut, alltså ${sv(fast.v * 60 / 1000, 1)} km/h.` };
}
function gTaxi() {
  const S = pick([39, 45, 49, 55]), p = pick([11, 12, 13, 15]), d = ri(3, 12);
  return { kind: 'num', answer: S + p * d, unit: 'kr',
    prompt: `<p>En taxi kostar ${S} kr i startavgift och ${p} kr per km. Vad kostar en resa på ${d} km?</p>`,
    model: (md) => { const C = { lines: [{ name: 'Taxi', k: p, m: S, color: COL.a }], X: 15, unit: 'km', xt: 'sträcka (km)', yt: 'kostnad (kr)' }; md.show({ user: true, ctrls: true, cost: C, view: costView(C), reset: false }); md.c.range('t', 0, 15, 1); md.c.set('t', 0); md.render(); },
    hints: ['Startavgiften betalar du en gång, sedan ett pris för varje km.', `Kostnad = ${S} + ${p} · x, där x är antal km.`, `${p} · ${d} = ${p * d}. Lägg till startavgiften.`],
    miss: (v) => (v === p * d ? 'Glöm inte startavgiften.' : v === (S + p) * d ? 'Startavgiften betalas bara en gång, inte för varje km.' : null),
    why: `${S} + ${p} · ${d} = ${S + p * d} kr. I formeln ${E(`y = ${p}x + ${S}`)} är k = ${p} kr/km och m = ${S} kr.` };
}
function gSpeed() {
  const J = makeJourney(); const g = pick(J.segs.filter((x) => x.v));
  const s0 = sAt(J, g.t0), s1 = sAt(J, g.t1);
  return { kind: 'num', answer: g.v, unit: 'm/min',
    prompt: `<p>Hur fort rör sig ${J.who} ${segName(g)}? Svara i meter per minut. (Dra i tiden för att läsa av avståndet.)</p>`,
    model: showJourney(J),
    hints: ['Fart = sträcka / tid.', `Läs av avståndet vid ${g.t0} min och vid ${g.t1} min.`, `${sv(s1, 0)} − ${sv(s0, 0)} = ${sv(s1 - s0, 0)} m på ${g.d} min.`],
    miss: (v) => (Math.abs(v - s1 / g.t1) < 0.01 ? `Du delade hela sträckan med hela tiden. Räkna bara den delen: från ${g.t0} till ${g.t1} min.` : v === s1 - s0 ? 'Det är sträckan. Dela med tiden för att få farten.' : null),
    why: `(${sv(s1, 0)} − ${sv(s0, 0)}) m / ${g.d} min = ${g.v} m/min – grafens lutning på den delen. Det är ${sv(g.v * 60 / 1000, 1)} km/h.` };
}
const MEAN = [
  () => { const k = pick([199, 249, 299]), m = pick([300, 500]); return { ctx: `Ett gym kostar ${E(`y = ${k}x + ${m}`)} kr, där x är antal månader.`, what: k,
    o: [`Avgiften per månad: ${k} kr`, { t: `Startavgiften: ${k} kr`, miss: 'Startavgiften är det man betalar när x = 0, alltså m.' }, { t: `Kostnaden för ett helt år: ${k} kr`, miss: 'Ett år är x = 12.' }, { t: `Antal månader: ${k}`, miss: 'Antal månader är x.' }] }; },
  () => { const k = pick([8, 10, 12]); return { ctx: `Ett mobilbatteri har ${E(`y = 100 − ${k}x`)} procent kvar, där x är antal timmar.`, what: `−${k}`,
    o: [`Laddningen sjunker ${k} procentenheter per timme`, { t: `Batteriet räcker ${k} timmar`, miss: `Det tar 100 / ${k} timmar att bli tomt.` }, { t: `Laddningen sjunker med ${k} % av det som är kvar varje timme`, miss: 'Det vore exponentiellt. En rät linje betyder att lika många procentenheter försvinner varje timme.' }, { t: `Batteriet startar på ${k} %`, miss: 'Starten är m = 100.' }] }; },
  () => { const m = pick([400, 500, 600]), k = pick([30, 40, 50]); return { ctx: `En pool fylls så att det finns ${E(`V = ${k}t + ${m}`)} liter vatten efter t minuter.`, what: m,
    o: [`Det fanns ${m} liter i poolen från början`, { t: `Det rinner in ${m} liter per minut`, miss: `Det som rinner in per minut är k = ${k}.` }, { t: `Poolen rymmer ${m} liter`, miss: 'Formeln säger inget om hur mycket som får plats.' }, { t: `Det tar ${m} minuter att fylla poolen`, miss: 'm är en mängd vatten, inte en tid.' }] }; },
  () => { const k = pick([100, 150, 200]), m = pick([800, 1200, 1500]); return { ctx: `Ida sparar så att hon har ${E(`s = ${k}v + ${m}`)} kr efter v veckor.`, what: k,
    o: [`Hon sparar ${k} kr i veckan`, { t: `Hon hade ${k} kr från början`, miss: `Från början, när v = 0, hade hon ${m} kr.` }, { t: `Hon sparar i ${k} veckor`, miss: 'v är antal veckor; k är ändringen per vecka.' }, { t: `Hon har ${k} kr efter en vecka`, miss: `Efter en vecka har hon ${k} + ${m} kr.` }] }; },
];
function gMeaning() {
  const c = pick(MEAN)();
  return { kind: 'choice', prompt: `<p>${c.ctx} Vad betyder <b>${typeof c.what === 'number' ? sv(c.what) : c.what}</b>?</p>`, options: c.o,
    hints: ['Fråga dig: ändras det här talet när x ändras, eller är det en fast mängd?', 'Talet framför variabeln är förändringen per steg (k). Talet som står ensamt är startvärdet (m).', 'Sätt in variabeln = 0 och = 1 och se vad som skiljer.'],
    why: 'Talet framför variabeln (k) är förändringstakten – per månad, timme, minut eller vecka. Talet som står ensamt (m) är värdet vid start, när variabeln är 0.' };
}
const STORIES = [
  { t: 'cyklar snabbt till en kompis, stannar där en stund och går sedan långsamt hem igen.', s: [[3, 2], [0, 2], [-1.5, 4]] },
  { t: 'går långsamt, börjar sedan springa och stannar till slut vid skolan.', s: [[1, 3], [3, 2], [0, 2]] },
  { t: 'springer till busshållplatsen, väntar en stund och åker sedan snabbt vidare med bussen.', s: [[2, 2], [0, 2], [4, 2]] },
  { t: 'går till affären, står i kö och går sedan hem i samma takt som dit.', s: [[1.5, 2], [0, 3], [-1.5, 2]] },
  { t: 'springer mot skolan men vänder halvvägs för att hämta något hemma, och springer sedan hela vägen till skolan.', s: [[2, 2], [-2, 2], [2, 4]] },
];
function storySvg(segs, tag) {
  const pts = [[0, 0]]; let t = 0, s = 0; for (const [v, d] of segs) { t += d; s += v * d; pts.push([t, s]); }
  const smax = Math.max(...pts.map((p) => p[1]), 1), T = t;
  const X = (x) => 22 + x / T * 128, Y = (y) => 84 - y / smax * 70;
  return `<svg viewBox="0 0 160 100" aria-hidden="true"><rect width="160" height="100" rx="8" fill="#f7f8fc"/><path d="M22 10V84H154" fill="none" stroke="#56607a" stroke-width="1.6"/><text x="26" y="20" font-size="10" fill="#3d4763">sträcka</text><text x="150" y="96" font-size="10" text-anchor="end" fill="#3d4763">tid</text><text x="8" y="16" font-size="12" font-weight="700" fill="#2a3f7a">${tag}</text><polyline points="${pts.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(' ')}" fill="none" stroke="#2b59c3" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
}
const shapeWords = (segs) => segs.map(([v]) => (v === 0 ? 'vågrät' : v > 0 ? (v >= 2 ? 'stiger brant' : 'stiger svagt') : (v <= -2 ? 'sjunker brant' : 'sjunker svagt'))).join(', sedan ');
function gGraphPick() {
  const st = pick(STORIES); const who = pick(['Alva', 'Leo', 'Mira', 'Noah', 'Elin', 'Omar']);
  const key = (s) => JSON.stringify(s);
  const valid = (s) => { let x = 0; for (const [v, d] of s) { x += v * d; if (x < -1e-9) return false; } return x > 0 || s.some(([v]) => v < 0); };
  const variants = [];
  const add = (s, miss) => { if (valid(s) && key(s) !== key(st.s) && !variants.some((v) => key(v.s) === key(s))) variants.push({ s, miss }); };
  const S = st.s;
  add([...S].reverse(), 'Ordningen är omvänd – läs grafen från vänster till höger, i tidsordning.');
  add(S.map(([v, d]) => [Math.abs(v), d]), 'Här rör sig personen aldrig tillbaka mot hemmet – grafen sjunker aldrig.');
  add(S.map(([v, d]) => [v === 0 ? 1 : v, d]), 'Här står personen aldrig still – ingen del är vågrät.');
  for (let i = 0; i + 1 < S.length; i++) { const t2 = S.map((x) => [...x]); [t2[i], t2[i + 1]] = [t2[i + 1], t2[i]]; add(t2, 'Delarna kommer i fel ordning – följ berättelsen steg för steg.'); }
  S.forEach(([v], i) => { if (v) { add(S.map(([w, d], j) => [j === i ? w * 2 : w, d]), 'Kolla farten i varje del: brant betyder snabbt, svag lutning långsamt.'); add(S.map(([w, d], j) => [j === i ? w / 2 : w, d]), 'Kolla farten i varje del: brant betyder snabbt, svag lutning långsamt.'); } });
  const opts = variants.slice(0, 3);
  const tags = shuffle(['A', 'B', 'C', 'D']);
  const all = [{ s: st.s }, ...opts];
  return { kind: 'choice', pics: true,
    prompt: `<p>${who} ${st.t} <b>Vilken graf visar ${who}s avstånd hemifrån?</b></p>`,
    options: all.map((o, i) => ({ t: storySvg(o.s, tags[i]), aria: `Graf ${tags[i]}: ${shapeWords(o.s)}`, miss: o.miss })),
    hints: ['Grafen visar avståndet hemifrån. Vad händer med avståndet i varje del av berättelsen?', 'Snabbt = brant uppåt, still = vågrätt, på väg hem = nedåt.', 'Dela upp berättelsen i delar och översätt en del i taget till en lutning.'],
    why: `Grafen ska ${shapeWords(st.s)}: ${st.s.map(([v]) => (v === 0 ? 'stå still' : v > 0 ? (v >= 2 ? 'snabbt bort' : 'långsamt bort') : 'tillbaka hemåt')).join(', ')}.` };
}
function gBreak() {
  const kB = pick([150, 200, 250]), d = pick([25, 50, 75, 100]), kA = kB + d, x0 = ri(4, 12), mA = pick([0, 100, 200]), mB = mA + d * x0;
  const C = { lines: [{ name: 'A', k: kA, m: mA, color: COL.a }, { name: 'B', k: kB, m: mB, color: COL.b }], X: 16, unit: 'månader', xt: 'månader', yt: 'kostnad (kr)' };
  return { kind: 'num', answer: x0, unit: 'månader', utm: true,
    prompt: `<p><b>Gym A:</b> ${mA ? `${mA} kr i startavgift och ` : 'ingen startavgift och '}${kA} kr per månad.<br><b>Gym B:</b> ${mB} kr i startavgift och ${kB} kr per månad.<br>Efter hur många månader har de två gymmen kostat <b>lika mycket</b>?</p>`,
    model: (md) => { md.show({ user: true, ctrls: true, cost: C, view: costView(C), reset: false }); md.c.range('t', 0, 16, 1); md.c.set('t', 0); md.render(); },
    hints: ['Teckna kostnaden för varje gym som en funktion av antal månader x.', `A: ${E(`y = ${kA}x${mA ? ' + ' + mA : ''}`)}, B: ${E(`y = ${kB}x + ${mB}`)}. När är de lika?`, `A kostar ${d} kr mer per månad, men B har ${mB - mA} kr högre startavgift. Hur många månader tar det att äta upp skillnaden?`],
    miss: (v) => (v === mB - mA ? 'Det är skillnaden i kronor. Hur många månader tar den att ta igen?' : null),
    why: `Efter ${x0} månader kostar båda ${sv(mA + kA * x0)} kr. <b>Ekvation:</b> ${kA}x${mA ? ' + ' + mA : ''} = ${kB}x + ${mB} ger ${d}x = ${mB - mA}. <b>Tabell:</b> skillnaden krymper med ${d} kr per månad. <b>Graf:</b> där linjerna korsar varandra.` };
}
function gEmpty() {
  for (;;) {
    const r = pick([2, 3, 4, 5, 6, 8, 10]), T = pick([20, 25, 30, 40, 45, 50, 60]), t1 = ri(2, 6), dt = pick([4, 5, 6, 10]), t2 = t1 + dt;
    if (T < t2 + 5) continue;
    const V1 = r * (T - t1), V2 = r * (T - t2);
    const view = { xmin: 0, xmax: niceCeil(T + 4, 5), ymin: 0, ymax: niceCeil(r * T * 1.1, niceStep(r * T / 6)), xstep: 5, ystep: niceStep(r * T / 6), aspect: 0.8, xt: 'tid (min)', yt: 'vatten (liter)' };
    return { kind: 'num', answer: T, unit: 'min',
      prompt: `<p>Vatten rinner ut ur en tank i jämn takt. Efter ${t1} min finns ${V1} liter kvar och efter ${t2} min ${V2} liter. <b>Efter hur många minuter från start är tanken tom?</b></p>`,
      model: (md) => md.show({ view, items: [{ dot: [t1, V1], color: COL.c, r: 7, text: pt(t1, V1) }, { dot: [t2, V2], color: COL.c, r: 7, text: pt(t2, V2) }], label: 'Graf med två mätpunkter' }),
      hints: ['Hur mycket rinner ut per minut? Använd de två mätningarna.', `${V1 - V2} liter på ${dt} minuter.`, `Det rinner ut ${r} liter per minut. Efter ${t2} min finns ${V2} liter kvar – hur många minuter till tar de?`],
      miss: (v) => (v === V2 / r ? `Det är tiden som är kvar efter ${t2} min. Frågan gäller tiden från start.` : null),
      why: `Det rinner ut ${V1 - V2} / ${dt} = ${r} liter per minut. ${V2} liter till tar ${V2 / r} min, så tanken är tom efter ${t2} + ${V2 / r} = ${T} min. Som linje: ${E(`V = ${r * T} − ${r}t`)}, och V = 0 när t = ${T}.` };
  }
}
const AVG = [[12, 24, 12], [10, 15, 30], [20, 30, 60], [15, 30, 30], [18, 9, 18], [40, 60, 120], [30, 10, 15]];
function gAvg() {
  const [v1, v2, d] = pick(AVG); const t = d / v1 + d / v2; const a = 2 * d / t;
  return { kind: 'num', answer: rnd(a), unit: 'km/h', utm: true,
    prompt: `<p>Du cyklar ${d} km till badet i ${v1} km/h och samma väg hem i ${v2} km/h. Vad blir <b>medelfarten</b> för hela turen?</p>`,
    hints: ['Medelfart = hela sträckan delad med hela tiden.', `Tiden dit: ${d} / ${v1} h. Tiden hem: ${d} / ${v2} h.`, `Hela sträckan är ${2 * d} km och hela tiden ${sv(t)} h.`],
    miss: (v) => (Math.abs(v - (v1 + v2) / 2) < 1e-9 ? 'Det är medelvärdet av farterna. Men du cyklar längre tid i den låga farten, så den väger tyngre.' : null),
    solution: `Medelfarten är ${sv(a)} km/h.`,
    why: `Dit tar ${sv(d / v1)} h och hem ${sv(d / v2)} h, totalt ${sv(t)} h för ${2 * d} km: ${2 * d} / ${sv(t)} = ${sv(a)} km/h – inte ${sv((v1 + v2) / 2)}, eftersom du är längre tid i den låga farten. Ett annat sätt: tänk dig en sträcka som är lätt att räkna med och jämför tiderna.` };
}
function gFromWhich() {
  for (;;) {
    const kA = pick([199, 249, 299]), d = pick([30, 40, 50]), kB = kA - d, mA = 0, mB = pick([350, 420, 480, 560, 610]);
    const x = (mB - mA) / d; if (Number.isInteger(x) || x > 18 || x < 5) continue;
    const ans = Math.floor(x) + 1;
    return { kind: 'num', answer: ans, unit: 'månader', utm: true,
      prompt: `<p><b>Abonnemang A:</b> ${kA} kr per månad, ingen startavgift.<br><b>Abonnemang B:</b> ${mB} kr i startavgift och ${kB} kr per månad.<br>Efter hur många hela månader har B blivit <b>billigare</b> totalt sett?</p>`,
      model: (md) => { const C = { lines: [{ name: 'A', k: kA, m: mA, color: COL.a }, { name: 'B', k: kB, m: mB, color: COL.b }], X: 20, unit: 'månader', xt: 'månader', yt: 'kostnad (kr)' }; md.show({ user: true, ctrls: true, cost: C, view: costView(C), reset: false }); md.c.range('t', 0, 20, 1); md.c.set('t', 0); md.render(); },
      hints: ['Ta reda på när de kostar lika mycket.', `${kA}x = ${kB}x + ${mB} ger ${d}x = ${mB}.`, `x = ${mB} / ${d} = ${sv(x)}. Men det finns bara hela månader – vilken är den första där B är billigare?`],
      miss: (v) => (v === Math.floor(x) ? `Efter ${Math.floor(x)} månader är A fortfarande billigare: A ${kA * v} kr, B ${mB + kB * v} kr.` : null),
      why: `De kostar lika vid x = ${mB} / ${d} = ${sv(x)}. Efter ${ans - 1} månader: A ${kA * (ans - 1)} kr, B ${mB + kB * (ans - 1)} kr. Efter ${ans} månader: A ${kA * ans} kr, B ${mB + kB * ans} kr – nu är B billigare.` };
  }
}
const TAKT_BANK = [
  { q: '<p>Kan en sträcka–tid-graf ha en del som går <b>lodrätt</b> uppåt?</p>',
    o: ['Nej – då skulle man vara på flera ställen vid samma tidpunkt', { t: 'Ja, när man springer jättefort', miss: 'Hur fort man än springer tar det lite tid att komma fram.' }, { t: 'Ja, när man står still', miss: 'Stå still syns som en vågrät del.' }, { t: 'Ja, i en bil', miss: 'En bil behöver också tid.' }],
    h: ['Vad betyder en lodrät linje: hur mycket tid går, och hur långt kommer man?', 'Lodrätt = ingen tid går, men avståndet ändras.', 'Vid en och samma tidpunkt kan man bara vara på ett ställe.'],
    why: 'En lodrät del skulle betyda att man har flera avstånd vid exakt samma tidpunkt – oändlig fart. En funktion ger bara ett y-värde för varje x.' },
  { q: '<p>Hanna cyklar 3 km på 10 minuter. Vad är det i km/h?</p>',
    o: ['18 km/h', { t: '30 km/h', miss: '10 minuter är en sjättedel av en timme, inte en tiondel.' }, { t: '0,3 km/h', miss: 'Det är km per minut.' }, { t: '3 km/h', miss: 'På en timme hinner hon längre än 3 km.' }],
    h: ['Hur många 10-minutersperioder finns det på en timme?', 'På en timme hinner hon 6 gånger så långt.', '3 km · 6 = ?'],
    why: 'En timme är 6 · 10 minuter, så hon hinner 6 · 3 = 18 km. 18 km/h.' },
  { q: '<p>Ett mobilabonnemang har <b>lägre fast avgift</b> men <b>högre pris per GB</b> än ett annat. Är det alltid billigast?</p>',
    o: ['Nej – bara upp till en viss mängd GB, sedan blir det dyrare', { t: 'Ja, alltid', miss: 'Tänk på någon som använder väldigt mycket data.' }, { t: 'Nej, aldrig', miss: 'Den som använder nästan ingen data betalar bara den fasta avgiften.' }, { t: 'Det beror på vilken månad det är', miss: 'Kostnaden beror på mängden data, inte på månaden.' }],
    h: ['Rita två linjer: en som börjar lägre men lutar brantare.', 'Linjerna korsar varandra någonstans.', 'Före korsningen är den ena billigast, efter den andra.'],
    why: 'Den lägre fasta avgiften ger ett försprång, men det högre priset per GB äter upp det. Där linjerna korsar varandra kostar de lika – efter det är det andra abonnemanget billigare.', utm: true },
  { q: '<p>Grafen för en taxiresa (kostnad mot km) är en rät linje som <b>inte</b> går genom origo. Är kostnaden proportionell mot sträckan?</p>',
    o: ['Nej – dubbla sträckan ger inte dubbla priset, på grund av startavgiften', { t: 'Ja, eftersom grafen är en rät linje', miss: 'Proportionell betyder rät linje genom origo.' }, { t: 'Ja, om priset per km är konstant', miss: 'Startavgiften gör att dubbel sträcka inte ger dubbelt pris.' }, { t: 'Nej, eftersom linjen lutar', miss: 'En proportionell graf lutar också.' }],
    h: ['Vad betyder proportionell: vad händer om sträckan fördubblas?', 'Prova: 45 kr start + 12 kr/km. Vad kostar 5 km och 10 km?', '105 kr och 165 kr – är 165 dubbelt så mycket som 105?'],
    why: 'Proportionellt betyder y = kx – en rät linje genom origo. Med startavgift blir det y = kx + m, och dubbla x ger inte dubbla y.' },
  { q: '<p>Ett tåg kör 240 km på 2 h 40 min. Vad är medelfarten?</p>',
    o: ['90 km/h', { t: '100 km/h', miss: '2 h 40 min är inte 2,4 h – 40 min är två tredjedelar av en timme.' }, { t: '120 km/h', miss: 'Glöm inte de 40 minuterna.' }, { t: '60 km/h', miss: 'Kolla tiden: hur många 40-minutersperioder är 2 h 40 min?' }],
    h: ['Gör om tiden till timmar – eller till minuter.', '2 h 40 min = 160 min. Hur långt per minut?', '240 km på 160 min = 1,5 km per minut. Hur långt på 60 min?'],
    why: '2 h 40 min = 160 min. 240 / 160 = 1,5 km per minut, alltså 90 km per timme. Eller: 2 h 40 min = 8/3 h och 240 / (8/3) = 90.', utm: true },
];
const gTaktBank = () => mc(pick(TAKT_BANK));

// =====================================================================================================
// Station 3: Linjen i datan – fit a line to measurements
// =====================================================================================================
const noise = (a) => (Math.random() + Math.random() + Math.random() - 1.5) * a * 1.15;
const DCTX = [
  { id: 'ljus', title: 'hur högt ett stearinljus är medan det brinner', xt: 'tid (h)', yt: 'höjd (cm)', xs: [0, 1, 2, 3, 4, 5, 6, 7, 8], k: () => pick([-2, -2.5]), m: () => pick([22, 24, 26]), n: 0.7, unit: 'cm', xw: 'timmar', yw: 'höjden i cm' },
  { id: 'batteri', title: 'hur mycket laddning som är kvar i ett mobilbatteri', xt: 'tid (h)', yt: 'laddning (%)', xs: [0, 1, 2, 3, 4, 5, 6, 7], k: () => pick([-8, -10, -12.5]), m: () => 100, n: 2.5, unit: 'procentenheter', xw: 'timmar', yw: 'laddningen i %' },
  { id: 'glass', title: 'hur många glassar en kiosk säljer vid olika temperaturer', xt: 'temperatur (°C)', yt: 'sålda glassar', xs: [12, 14, 16, 18, 20, 22, 24, 26, 28, 30], k: () => pick([6, 7, 8]), m: () => -pick([40, 50, 60]), n: 8, unit: 'glassar', xw: 'grader', yw: 'antal glassar' },
  { id: 'fjader', title: 'hur lång en fjäder blir med olika vikter', xt: 'vikt (g)', yt: 'längd (cm)', xs: [0, 50, 100, 150, 200, 250, 300, 350, 400], k: () => pick([0.02, 0.03, 0.04]), m: () => pick([10, 12, 15]), n: 0.4, unit: 'cm', xw: 'gram', yw: 'längden i cm' },
  { id: 'lopning', title: 'hur lång tid olika löprundor tar', xt: 'sträcka (km)', yt: 'tid (min)', xs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], k: () => pick([5, 5.5, 6]), m: () => pick([0, 1, 2]), n: 2, unit: 'min', xw: 'km', yw: 'tiden i minuter' },
];
function makeDataset(ctx = pick(DCTX)) {
  const k = ctx.k(), m = ctx.m();
  const ys = ctx.xs.map((x) => rnd(Math.max(0, k * x + m + noise(ctx.n)), 2));
  return dsView({ ctx, k, m, xs: ctx.xs, ys });
}
function dsView(ds) {
  const { xs, ys } = ds; const x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys, ds.extraY || 0);
  const xs_ = niceStep((x1 - Math.min(0, x0)) / 8), ysp = niceStep(y1 / 6);
  ds.view = { xmin: x0 > 5 * xs_ ? x0 - xs_ : 0, xmax: niceCeil(x1 + xs_ * 0.5, xs_), ymin: 0, ymax: niceCeil(y1 * 1.08, ysp), xstep: xs_, ystep: ysp, aspect: 0.8, xt: ds.ctx.xt, yt: ds.ctx.yt };
  return ds;
}
function lsq(xs, ys) {
  const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
  const k = sxy / sxx; return { k, m: my - k * mx, mx, my };
}
const madOf = (ds, k, m) => ds.xs.reduce((s, x, i) => s + Math.abs(ds.ys[i] - (k * x + m)), 0) / ds.xs.length;
const kRound = (k) => (Math.abs(k) < 0.1 ? rnd(k, 3) : Math.abs(k) < 1 ? rnd(k, 2) : rnd(k, 1));
function DataModel(el) {
  el.innerHTML = '<div class="gwrap"></div><p class="readout" aria-live="polite"></p><div class="mtools"><button type="button" class="best" aria-pressed="false">Visa bästa linjen</button><button type="button" class="newd">Nya mätningar</button></div>';
  const ro = el.querySelector('.readout'), tools = el.querySelector('.mtools'), bestB = el.querySelector('.best');
  let ds = makeDataset(DCTX[0]); let spec = { handles: true, tools: true }; let showBest = false;
  const g = new Graph(el.querySelector('.gwrap'), ds.view);
  const h1 = { x: 0, y: 0, color: COL.b }, h2 = { x: 0, y: 0, color: COL.b };
  const keepApart = (h) => { const o = h === h1 ? h2 : h1; const min = (ds.view.xmax - ds.view.xmin) * 0.08; if (Math.abs(h.x - o.x) < min) h.x = o.x + (h.x >= o.x ? min : -min); };
  h1.onMove = keepApart; h2.onMove = keepApart;
  const userKM = () => { const k = (h2.y - h1.y) / (h2.x - h1.x); return { k, m: h1.y - k * h1.x }; };
  function place(k, m) { const v = ds.view, a = v.xmin + (v.xmax - v.xmin) * 0.2, b = v.xmin + (v.xmax - v.xmin) * 0.8; h1.x = a; h1.y = clamp(k * a + m, v.ymin, v.ymax); h2.x = b; h2.y = clamp(k * b + m, v.ymin, v.ymax); }
  function placeBad() { const v = ds.view; const my = ds.ys.reduce((a, b) => a + b) / ds.ys.length; place(0, rnd(my * 0.6 + v.ymax * 0.2, 1)); }
  function render() {
    const items = [];
    if (spec.handles) { const { k, m } = userKM(); ds.xs.forEach((x, i) => items.push({ seg: [x, ds.ys[i], x, k * x + m], color: COL.b, w: 1.5 })); items.push({ fn: (x) => k * x + m, color: COL.b, w: 3.5 }); }
    if (showBest && spec.tools) { const b = lsq(ds.xs, ds.ys); items.push({ fn: (x) => b.k * x + b.m, color: COL.c, w: 3, dash: true }); }
    if (spec.line) items.push({ fn: (x) => spec.line.k * x + spec.line.m, color: COL.a, w: 3 });
    ds.xs.forEach((x, i) => items.push({ dot: [x, ds.ys[i]], color: COL.pts, r: 5.5 }));
    items.push(...(spec.items || []));
    g.items = items; g.view = ds.view; g.setHandles(spec.handles ? [h1, h2] : []);
    g.label = `Punktdiagram: ${ds.ctx.title}`; g.draw();
    tools.hidden = !spec.tools;
    if (spec.handles) {
      const { k, m } = userKM(); const b = lsq(ds.xs, ds.ys);
      ro.innerHTML = `Din linje: <b>${lin(kRound(k), rnd(m, 1))}</b> · medelavvikelse <b>${sv(madOf(ds, k, m), 1)} ${ds.ctx.unit}</b>${showBest && spec.tools ? ` · bästa linjen <span style="color:${COL.c};font-weight:700">${lin(kRound(b.k), rnd(b.m, 1))}</span>, ${sv(madOf(ds, b.k, b.m), 1)} ${ds.ctx.unit}` : ''}`;
    } else ro.innerHTML = spec.readout || '';
  }
  g.onChange = render;
  bestB.onclick = () => { showBest = !showBest; bestB.setAttribute('aria-pressed', String(showBest)); render(); };
  el.querySelector('.newd').onclick = () => { ds = makeDataset(pick(DCTX.filter((c) => c !== ds.ctx))); placeBad(); render(); };
  const m = { el, g,
    get ds() { return ds; }, userKM, place: (k, mm) => { place(k, mm); render(); }, h: [h1, h2],
    explore() { ds = makeDataset(DCTX[0]); spec = { handles: true, tools: true }; showBest = false; bestB.setAttribute('aria-pressed', 'false'); placeBad(); render(); },
    show(sp) { if (sp.ds) ds = sp.ds; spec = sp; showBest = false; bestB.setAttribute('aria-pressed', 'false'); if (sp.handles) placeBad(); render(); },
    idle() { spec = { handles: true, tools: true }; render(); },
    free() { m.idle(); } };
  return m;
}
const ctxLine = (ds) => ({ k: ds.k, m: ds.m });
function gTrend() {
  const kind = pick(['pos', 'neg', 'none']);
  let ds;
  if (kind === 'none') {
    const xs = [35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45];
    ds = dsView({ ctx: { title: 'skostorlek och hur många minuter elever i en klass läser per dag', xt: 'skostorlek', yt: 'läsning (min)', unit: 'min' }, xs, ys: xs.map(() => ri(5, 55)) });
    ds.view.xmin = 34; ds.view.xmax = 46; ds.view.xstep = 1;
  } else ds = makeDataset(pick(DCTX.filter((c) => (kind === 'pos' ? c.k() > 0 : c.k() < 0))));
  if (kind === 'none') { const b = lsq(ds.xs, ds.ys); if (Math.abs(b.k) > 2.5) return gTrend(); }
  const O = { pos: 'När x ökar blir y oftast större', neg: 'När x ökar blir y oftast mindre', none: 'Det finns inget tydligt samband' };
  const miss = { pos: 'Punkterna går nedåt åt höger – titta på hela molnet, inte en enskild punkt.', neg: 'Punkterna går uppåt åt höger.', none: 'Punkterna ligger i ett tydligt band – det finns ett samband.' };
  return { kind: 'choice',
    prompt: `<p>Punktdiagrammet visar ${ds.ctx.title} (påhittade mätningar). <b>Vad visar punkterna?</b></p>`,
    model: (md) => md.show({ ds }),
    options: [O[kind], ...Object.keys(O).filter((k) => k !== kind).map((k) => ({ t: O[k], miss: kind === 'none' ? 'Punkterna är utspridda utan riktning – vilken riktning ser du egentligen?' : miss[kind] })), { t: 'Alla punkter ligger exakt på en rät linje', miss: 'Mätningar har alltid lite spridning – och här är den tydlig.' }],
    hints: ['Titta på hela punktmolnet, inte på enskilda punkter.', 'Följ molnet från vänster till höger: går det uppåt, nedåt eller ingenstans?', 'Föreställ dig en linje genom molnet. Hur skulle den luta?'],
    why: kind === 'none' ? 'Punkterna ligger utspridda utan riktning – skostorlek säger ingenting om hur mycket någon läser.' : `Punkterna bildar ett band som går ${kind === 'pos' ? 'uppåt' : 'nedåt'} åt höger: ett ${kind === 'pos' ? 'positivt' : 'negativt'} samband som en rät linje kan beskriva ganska bra.` };
}
function gReadLine() {
  const ds = makeDataset(); const { k, m } = ds; const xs = ds.xs; const step = xs[1] - xs[0];
  const X = xs[ri(1, xs.length - 3)] + step / 2; const y = k * X + m;
  return { kind: 'num', answer: y, tol: 0.51,
    prompt: `<p>Punkterna visar ${ds.ctx.title}. Linjen ${E(lin(k, m))} passar mätningarna (x = ${ds.ctx.xw}, y = ${ds.ctx.yw}). <b>Vad blir y enligt linjen när x = ${sv(X)}?</b> Avrunda till heltal.</p>`,
    model: (md) => md.show({ ds, line: ctxLine(ds) }),
    hints: ['Använd linjens ekvation – eller läs av i grafen.', `Sätt in x = ${sv(X)} i ${E(lin(k, m))}.`, `${sv(k)} · ${sv(X)} = ${sv(k * X)}. Lägg till ${sv(m)}.`],
    why: `y = ${sv(k)} · ${sv(X)}${sgn(m)} = ${sv(y)} ≈ ${Math.round(y)}. Linjen ger ett värde mellan mätningarna – en <i>interpolation</i>.` };
}
function gFit() {
  const ds = makeDataset(); const b = lsq(ds.xs, ds.ys); const best = madOf(ds, b.k, b.m);
  const goal = Math.ceil((best * 1.3 + (ds.view.ymax - ds.view.ymin) * 0.012) * 10) / 10;
  return { kind: 'live',
    prompt: `<p>Punkterna visar ${ds.ctx.title}. Dra de två runda handtagen så att linjen passar så bra som möjligt. <b>Mål: medelavvikelse högst ${sv(goal, 1)} ${ds.ctx.unit}.</b></p>`,
    tip: 'Medelavvikelsen (under grafen) är hur långt punkterna i snitt ligger från din linje. Tryck på Kontrollera när du är nöjd.',
    setup: (md) => md.show({ ds, handles: true }),
    check: (md) => { const { k, m } = md.userKM(); const d = madOf(md.ds, k, m); if (d <= goal + 1e-9) return true;
      const above = md.ds.xs.filter((x, i) => md.ds.ys[i] > k * x + m).length; const below = md.ds.xs.length - above;
      return `Medelavvikelsen är ${sv(d, 1)} – målet är högst ${sv(goal, 1)}. ${above > below + 1 ? 'Fler punkter ligger över linjen än under.' : below > above + 1 ? 'Fler punkter ligger under linjen än över.' : 'Prova att ändra lutningen lite.'}`; },
    reveal: (md) => md.place(b.k, b.m),
    hints: ['En bra linje har ungefär lika många punkter över som under sig.', 'Placera ett handtag i den vänstra delen av punktmolnet och ett i den högra, mitt i molnet.', `Den bästa linjen går alltid genom (medelvärdet av x, medelvärdet av y) = ${pt(rnd(b.mx, 1), rnd(b.my, 1))}.`],
    solution: `En linje nära ${E(lin(kRound(b.k), rnd(b.m, 1)))} har medelavvikelsen ${sv(best, 1)}.`,
    why: `Linjen ska följa molnet: lika många punkter över som under, och små avstånd. Den bästa linjen är ungefär ${E(lin(kRound(b.k), rnd(b.m, 1)))}.` };
}
const KOPT = {
  ljus: (k) => [`Ljuset blir ${sv(-k)} cm kortare för varje timme`, { t: `Ljuset var ${sv(-k)} cm högt från början`, miss: 'Det är m som säger hur högt ljuset var när det tändes (x = 0).' }, { t: `Ljuset räcker i ${sv(-k)} timmar`, miss: 'k är en förändring per timme, inte en tid.' }, { t: `Ljuset blir ${sv(-k)} % kortare per timme`, miss: 'k är i cm per timme, inte procent – samma längd försvinner varje timme.' }],
  batteri: (k) => [`Laddningen sjunker ${sv(-k)} procentenheter per timme`, { t: `Batteriet räcker ${sv(-k)} timmar`, miss: `Batteriet räcker 100 / ${sv(-k)} timmar.` }, { t: `Laddningen sjunker med ${sv(-k)} % av det som är kvar varje timme`, miss: 'Det vore exponentiellt. En rät linje betyder att lika många procentenheter försvinner varje timme.' }, { t: `Batteriet startade på ${sv(-k)} %`, miss: 'Starten är m = 100.' }],
  glass: (k) => [`För varje grad varmare säljs ungefär ${sv(k)} glassar fler`, { t: `Vid 0 °C säljs ${sv(k)} glassar`, miss: 'Värdet vid x = 0 är m, inte k.' }, { t: `En glass kostar ${sv(k)} kr`, miss: 'Det finns inga kronor i diagrammet.' }, { t: `Kiosken säljer ${sv(k)} glassar om dagen`, miss: 'k är en ändring per grad, inte ett antal per dag.' }],
  fjader: (k) => [`Fjädern blir ${sv(k * 100)} cm längre för varje 100 g`, { t: `Fjädern är ${sv(k)} cm lång utan vikt`, miss: 'Längden utan vikt är m.' }, { t: `Fjädern blir ${sv(k)} cm längre för varje 100 g`, miss: 'x är i gram: k gäller per gram. För 100 g blir det 100 gånger så mycket.' }, { t: `Fjädern går sönder vid ${sv(k)} g`, miss: 'Grafen säger inget om när fjädern går sönder.' }],
  lopning: (k) => [`Det tar ungefär ${sv(k)} minuter per km`, { t: `Rundan är ${sv(k)} km lång`, miss: 'k är en tid per km.' }, { t: `Farten är ${sv(k)} km/h`, miss: 'k är minuter per km (tid per sträcka), inte km per timme.' }, { t: `Det tar ${sv(k)} minuter att värma upp`, miss: 'En fast tid i början vore m.' }],
};
function gMeaningK() {
  const ds = makeDataset(); const { k, m } = ds;
  return { kind: 'choice',
    prompt: `<p>Punkterna visar ${ds.ctx.title}. Linjen ${E(lin(k, m))} passar bra (x = ${ds.ctx.xw}, y = ${ds.ctx.yw}). <b>Vad betyder k = ${sv(k)} här?</b></p>`,
    model: (md) => md.show({ ds, line: ctxLine(ds) }), options: KOPT[ds.ctx.id](k),
    hints: ['k är hur mycket y ändras när x ökar med 1.', `Vilka enheter har x och y? k har enheten (enhet för y) per (enhet för x).`, `Gå ett steg åt höger i x: y ändras med ${sv(k)}.`],
    why: `k = ${sv(k)} är förändringen i y (${ds.ctx.yw}) för varje steg i x (${ds.ctx.xw}). m = ${sv(m)} är värdet när x = 0.` };
}
function gOutlier() {
  const k = pick([3, 4, 5, 6, 7, -3, -4]); const m = ri(20, 40); const xs = [0, 1, 2, 3, 4, 5]; const ys = xs.map((x) => k * x + m);
  const bad = ri(1, 5); const off = pick([-3, -2, 2, 3]); ys[bad] += off;
  const others = shuffle(xs.filter((x) => x !== bad)).slice(0, 3);
  return { kind: 'choice',
    prompt: `<p>En mätning är felskriven – resten ligger exakt på en rät linje. <b>Vilken?</b></p>${table(['x', 'y'], [xs, ys])}`,
    options: [`x = ${bad}`, ...others.map((x) => ({ t: `x = ${x}`, miss: 'Den passar in i mönstret. Räkna skillnaderna mellan grannarna.' }))],
    hints: ['På en rät linje ändras y lika mycket för varje steg i x.', 'Skriv upp skillnaderna mellan y-värdena som står bredvid varandra. Vilka avviker?', `De flesta skillnader är ${sv(k)}. Ett fel värde gör att två skillnader bredvid varandra avviker – åt varsitt håll.`],
    why: `Linjen är ${E(lin(k, m))}. När x = ${bad} borde y vara ${k * bad + m}, men tabellen säger ${ys[bad]}. Skillnaderna runt felet blir ${sv(k + off)} och ${sv(k - off)} i stället för ${sv(k)}.` };
}
function gPredictOut() {
  const c = pick([
    () => { const k = pick([-2, -2.5]), m = pick([22, 24, 26]); return { k, m, ctx: 'ett stearinljus som brinner (x = timmar, y = höjd i cm)', q: 'När är ljuset helt nedbrunnet', unit: 'h', last: 8, warn: 'Den bygger på att ljuset brinner i samma takt ända till slutet – rimligt, men inte säkert.' }; },
    () => { const k = pick([-8, -10, -12.5]); return { k, m: 100, ctx: 'ett mobilbatteri (x = timmar, y = laddning i %)', q: 'När är batteriet tomt', unit: 'h', last: 7, warn: 'I verkligheten kan det avvika – till exempel om mobilen används mer mot slutet.' }; },
  ])();
  const r = c.m / -c.k;
  return { kind: 'num', answer: rnd(r), unit: c.unit,
    prompt: `<p>Mätningar på ${c.ctx} gav linjen ${E(lin(c.k, c.m))}. Mätningarna slutade efter ${c.last} h. <b>${c.q} enligt linjen?</b> Svara i decimalform.</p>`,
    hints: ['Nedbrunnet eller tomt betyder y = 0.', `Lös ekvationen 0 = ${kx(c.k)}${sgn(c.m)}.`, `${sv(-c.k)}x = ${sv(c.m)}.`],
    miss: (v) => (v === c.m ? 'Det är startvärdet m. Sätt y = 0 och lös ut x.' : null),
    why: `0 = ${kx(c.k)}${sgn(c.m)} ger x = ${sv(c.m)} / ${sv(-c.k)} = ${sv(r)} h. Det är en prognos <b>utanför mätningarna</b> (en extrapolation). ${c.warn}` };
}
function gLinTable() {
  const k = pick([2, 3, -2]), m = ri(1, 6);
  const right = { xs: [0, 2, 3, 7], f: (x) => k * x + m };
  const t = (xs, ys) => `<table class="tbl"><tr><th>x</th>${xs.map((x) => `<td>${sv(x)}</td>`).join('')}</tr><tr><th>y</th>${ys.map((y) => `<td>${sv(y)}</td>`).join('')}</tr></table>`;
  return { kind: 'choice',
    prompt: '<p>Vilken tabell kan beskrivas <b>exakt</b> med en rät linje?</p>',
    options: [t(right.xs, right.xs.map(right.f)),
      { t: t([0, 1, 3, 4], [m, m + k, m + 2 * k, m + 3 * k]), miss: 'y ändras lika mycket i varje kolumn – men x gör det inte. Räkna lutningen mellan grannarna.' },
      { t: t([0, 1, 2, 3], [m, m * 2, m * 4, m * 8]), miss: 'Här fördubblas y – det är exponentiellt, inte linjärt.' },
      { t: t([0, 1, 2, 3], [m, m + k, m + 2 * k + 1, m + 3 * k]), miss: 'Kolla skillnaderna: en av dem avviker.' }],
    hints: ['Lika stora steg i y räcker inte – jämför med stegen i x.', 'Räkna lutningen (ändring i y) / (ändring i x) mellan varje par av grannar.', 'Är lutningen densamma mellan alla grannar är det en rät linje.'],
    why: `I den rätta tabellen ökar x med 2, 1 och 4, och y ändras med ${sv(2 * k)}, ${sv(k)} och ${sv(4 * k)} – lutningen är ${sv(k)} hela tiden. Linjen är ${E(lin(k, m))}.` };
}
const DATA_BANK = [
  { q: '<p>Saga var 140 cm som 10-åring och växte ungefär 6 cm per år. En linjär modell säger att hon blir 230 cm vid 25 års ålder. <b>Vad är problemet?</b></p>',
    o: ['Modellen gäller bara ett tag – längdtillväxten avtar och slutar', { t: 'Det är fel uträkning', miss: '140 + 15 · 6 = 230 stämmer. Felet sitter i modellen.' }, { t: 'Man borde ha räknat med procent', miss: 'Procentuell tillväxt skulle ge ett ännu större värde.' }, { t: 'Inget – modellen stämmer', miss: 'Hur många 25-åringar är 230 cm?' }],
    h: ['Räkna om: stämmer uträkningen?', 'Fortsätter man växa lika mycket varje år hela livet?', 'En modell gäller bara i det intervall den bygger på.'],
    why: 'Uträkningen stämmer, men modellen gör det inte: längdtillväxten avtar och slutar. En linjär modell håller bara där den har stöd i mätningar.' },
  { q: `<p>Batteriet följer ${E('y = 100 − 12x')} (x = timmar, y = laddning i %). Vad säger modellen om x = 10?</p>`,
    o: ['y = −20 – omöjligt, modellen gäller bara tills batteriet är tomt', { t: 'y = 20 %', miss: '100 − 120 = −20, inte 20.' }, { t: 'y = 88 %', miss: 'Det är värdet efter 1 timme.' }, { t: 'y = −120 %', miss: 'Glöm inte de 100 från början.' }],
    h: ['Sätt in x = 10.', '100 − 12 · 10 = ?', 'Kan ett batteri ha −20 % kvar?'],
    why: '100 − 120 = −20. Ett batteri kan inte ha negativ laddning – modellen gäller bara för 0 ≤ x ≤ 100/12 ≈ 8,3 h.' },
  { q: '<p>Två elever anpassar varsin linje för hand till samma mätningar och får olika ekvationer. Kan båda vara rimliga?</p>',
    o: ['Ja – en linje för hand är en uppskattning, och båda kan passa ungefär lika bra', { t: 'Nej, det finns bara en rätt linje', miss: 'Det finns en "bästa" linje enligt ett visst mått, men många linjer kan passa nästan lika bra.' }, { t: 'Bara om de har samma m', miss: 'Små skillnader i både k och m kan ge ungefär lika bra linjer.' }, { t: 'Nej, då har någon räknat fel', miss: 'Det finns inget exakt svar att räkna fram för hand.' }],
    h: ['Hur exakt kan man dra en linje för hand?', 'Prova själv: hur mycket kan linjen ändras innan medelavvikelsen växer?', 'Det finns ett mått på hur bra en linje är – men flera linjer kan ha nästan samma värde.'],
    why: 'Med brusiga mätningar finns ingen linje som träffar alla punkter. Olika linjer kan ge nästan samma avvikelse – jämför dem med ett mått, som medelavvikelsen.' },
  { q: '<p>Den "bästa" linjen (som räknas fram med minsta kvadratmetoden) går alltid genom en speciell punkt. Vilken?</p>',
    o: ['(medelvärdet av x, medelvärdet av y)', { t: 'Origo', miss: 'Prova med batteriet: den bästa linjen går nära (0, 100).' }, { t: 'Den första mätpunkten', miss: 'Den första punkten kan vara en av de mest felmätta.' }, { t: 'Den högsta punkten', miss: 'En enskild punkt bestämmer inte linjen.' }],
    h: ['Tänk på en balanspunkt för hela punktmolnet.', 'Vilken punkt ligger i mitten av molnet – både i x-led och i y-led?', 'Medelvärdena av x och y.'],
    why: 'Den bästa linjen går alltid genom molnets tyngdpunkt (x̄, ȳ). Tryck på Visa bästa linjen i stationens modell och kontrollera. Hur linjen räknas fram lär du dig på gymnasiet.' },
  { q: '<p>En kiosk säljer ungefär 8 glassar fler per grad mellan 12 och 30 °C. Hur säker är en prognos för 45 °C?</p>',
    o: ['Osäker – det finns inga mätningar där, och sambandet kan ändras', { t: 'Lika säker som vid 20 °C', miss: 'Vid 20 °C finns mätningar runt omkring – vid 45 °C inga alls.' }, { t: 'Säker, linjen fortsätter alltid', miss: 'Linjen fortsätter på papperet, men verkligheten behöver inte göra det.' }, { t: 'Helt säker om linjen är rak', miss: 'Rak linje säger inget om vad som händer utanför mätningarna.' }],
    h: ['Var finns mätningarna, och var ligger 45 °C?', 'Vad kallas det när man räknar utanför mätningarna?', 'Kan något annat hända vid 45 °C än vid 25 °C?'],
    why: 'En prognos utanför mätningarna (extrapolation) är osäker: vi vet inte om sambandet håller där. Vid extrem värme kanske folk stannar inne.' },
];
const gDataBank = () => mc(pick(DATA_BANK));

// =====================================================================================================
// Station 4: Linjärt eller exponentiellt
// =====================================================================================================
const growA = (s, n) => s.a0 + s.d * n, growB = (s, n) => s.b0 * (1 + s.p / 100) ** n;
function crossYear(s, N = 200) { if (growB(s, 0) >= growA(s, 0)) return 0; for (let n = 1; n <= N; n++) if (growB(s, n) >= growA(s, n) - 1e-9) return n; return null; }
function growView(s, N) {
  const top = Math.max(growA(s, N), growB(s, N), s.a0, s.b0, 10); const ys = niceStep(top / 6);
  return { xmin: 0, xmax: N, ymin: 0, ymax: niceCeil(top * 1.04, ys), xstep: N > 20 ? 5 : 2, ystep: ys, aspect: 0.75, xt: 'år', yt: 'kronor' };
}
function GrowModel(el) {
  const N = 20;
  return SliderModel(el, {
    view: growView({ a0: 1000, d: 200, b0: 100, p: 25 }, N),
    dynView: (s) => growView(s, N),
    defs: [
      { id: 'a0', label: 'A start', name: 'A:s startvärde', min: 0, max: 2000, step: 100, val: 1000, fmt: (v) => sv(v) },
      { id: 'd', label: 'A ökar', name: 'A:s ökning per år', min: 0, max: 500, step: 50, val: 200, fmt: (v) => '+' + sv(v) },
      { id: 'b0', label: 'B start', name: 'B:s startvärde', min: 100, max: 2000, step: 100, val: 100, fmt: (v) => sv(v) },
      { id: 'p', label: 'B ökar', name: 'B:s ökning i procent', min: 1, max: 50, step: 1, val: 25, fmt: (v) => '+' + sv(v) + ' %' },
      { id: 'n', label: 'år', name: 'året', min: 0, max: N, step: 1, val: 10 },
    ],
    user: (s) => [
      { fn: (x) => growA(s, x), color: COL.a, w: 3.5, from: 0, to: N }, { fn: (x) => growB(s, x), color: COL.b, w: 3.5, from: 0, to: N },
      { vx: s.n, color: COL.soft, w: 1.5, dash: true }, { dot: [s.n, growA(s, s.n)], color: COL.a }, { dot: [s.n, growB(s, s.n)], color: COL.b },
    ],
    readout: (s, sp) => {
      const c = crossYear(s);
      return `<span class="legend"><span style="color:${COL.a}">A = ${sv(s.a0)} + ${sv(s.d)} · n</span><span style="color:${COL.b}">B = ${sv(s.b0)} · ${sv(1 + s.p / 100)}<sup>n</sup></span></span>
        År <b>${s.n}</b>: <b style="color:${COL.a}">A ${sv(growA(s, s.n), 0)} kr</b> · <b style="color:${COL.b}">B ${sv(growB(s, s.n), 0)} kr</b>${sp.explore ? `<br>${c === 0 ? 'B ligger före redan från start.' : c ? `B går om A år ${c}.` : 'B går inte om A inom 200 år.'}` : ''}`;
    },
    label: (s) => `Graf: A ökar linjärt med ${s.d} kr per år, B ökar med ${s.p} procent per år.`,
  });
}
function gLinVal() {
  const a = pick([0, 200, 300, 500]), d = pick([25, 40, 50, 75, 100]), w = ri(4, 12);
  return { kind: 'num', answer: a + d * w, unit: 'kr',
    prompt: `<p>Saga har ${a} kr och sparar ${d} kr i veckan. Hur mycket har hon efter ${w} veckor?</p>`,
    hints: ['Samma belopp läggs till varje vecka – det är linjär tillväxt.', `Efter w veckor: ${a} + ${d} · w.`, `${d} · ${w} = ${d * w}.`],
    miss: (v) => (v === d * w && a ? 'Glöm inte det hon hade från början.' : null),
    why: `${a} + ${d} · ${w} = ${a + d * w} kr. Som funktion: ${E(`y = ${d}x${a ? ' + ' + a : ''}`)} – en rät linje.` };
}
function gDouble() {
  const s = pick([3, 5, 10, 25, 50]), h = ri(3, 6);
  return { kind: 'num', answer: s * 2 ** h,
    prompt: `<p>En bakteriekultur fördubblas varje timme. Klockan 12 finns ${s} bakterier. Hur många finns klockan ${12 + h}?</p>`,
    hints: ['Fördubblas betyder gånger 2.', `Det går ${h} timmar. Multiplicera med 2 en gång per timme.`, `${s} → ${s * 2} → ${s * 4} → …`],
    miss: (v) => (v === s * 2 * h ? 'Du räknade som om den ökade lika mycket varje timme. Fördubbling betyder ×2 varje timme: ×2 ×2 ×2 …' : v === s + s * h ? 'Det vore att öka med lika många varje timme.' : null),
    why: `${s} · 2<sup>${h}</sup> = ${s} · ${2 ** h} = ${s * 2 ** h}. Exponentiell tillväxt: samma faktor varje steg.` };
}
function gType() {
  const kind = pick(['lin', 'exp', 'neither']); let ys;
  if (kind === 'lin') { const a = ri(2, 9), d = ri(3, 9); ys = [0, 1, 2, 3, 4].map((n) => a + d * n); }
  else if (kind === 'exp') { const a = pick([2, 3, 5]), r = pick([2, 3]); ys = [0, 1, 2, 3, 4].map((n) => a * r ** n); }
  else { const c = ri(1, 5); ys = [0, 1, 2, 3, 4].map((n) => n * n + c); }
  const O = { lin: 'Linjär – ökar med lika mycket varje steg', exp: 'Exponentiell – ökar med samma faktor varje steg', neither: 'Ingen av dem' };
  const M = { lin: 'Kolla skillnaderna: är de lika?', exp: 'Kolla kvoterna: blir det gånger samma tal varje steg?', neither: 'Kolla både skillnader och kvoter – stämmer någon av dem?' };
  return { kind: 'choice',
    prompt: `<p>Vilken sorts tillväxt visar tabellen?</p>${table(['n', 'y'], [[0, 1, 2, 3, 4], ys])}`,
    options: [O[kind], ...Object.keys(O).filter((k) => k !== kind).map((k) => ({ t: O[k], miss: M[kind] }))],
    hints: ['Räkna skillnaden mellan grannarna.', 'Räkna också kvoten: nästa delat med föregående.', 'Lika skillnader = linjärt. Lika kvoter = exponentiellt.'],
    why: kind === 'lin' ? `Skillnaderna är ${ys[1] - ys[0]} hela tiden – linjärt.` : kind === 'exp' ? `Kvoten är ${ys[1] / ys[0]} hela tiden – exponentiellt.` : `Skillnaderna blir ${ys[1] - ys[0]}, ${ys[2] - ys[1]}, ${ys[3] - ys[2]} … och kvoterna är inte heller lika – varken linjärt eller exponentiellt. (Det är en andragradsfunktion!)` };
}
function gFactor() {
  const up = Math.random() < 0.5; const p = pick(up ? [3, 4, 5, 6, 8, 12, 15, 20, 25] : [5, 8, 10, 15, 20, 25, 30, 35]);
  const f = rnd(1 + (up ? p : -p) / 100);
  return { kind: 'num', answer: f,
    prompt: `<p>Ett värde <b>${up ? 'ökar' : 'minskar'} med ${p} %</b>. Vilken är förändringsfaktorn? Svara i decimalform.</p>`,
    hints: ['Förändringsfaktorn är det man multiplicerar det gamla värdet med.', `Från början är det 100 %. Efter förändringen är det 100 % ${up ? '+' : '−'} ${p} %.`, `${100 + (up ? p : -p)} % = ${sv(f)}.`],
    miss: (v) => (Math.abs(v - p / 100) < 1e-9 ? 'Det är bara själva förändringen. Förändringsfaktorn är det nya delat med det gamla: 100 % ± förändringen.' : Math.abs(v - (1 + (up ? -p : p) / 100)) < 1e-9 ? `Kolla riktningen: ${up ? 'en ökning ger en faktor större än 1' : 'en minskning ger en faktor mindre än 1'}.` : null),
    why: `100 % ${up ? '+' : '−'} ${p} % = ${100 + (up ? p : -p)} % = ${sv(f)}. Nytt värde = gammalt · ${sv(f)}.` };
}
function gCompound() {
  const A = pick([500, 1000, 2000, 5000]), p = pick([2, 3, 4, 5, 10]), n = pick([2, 3]); const v = A * (1 + p / 100) ** n;
  return { kind: 'num', answer: Math.round(v), tol: 0.6, unit: 'kr',
    prompt: `<p>Du sätter in ${sv(A)} kr på ett konto med ${p} % ränta per år. Hur mycket finns efter ${n} år? Avrunda till hela kronor.</p>`,
    hints: ['Räntan läggs till varje år – och nästa år räknas den på det nya beloppet.', `Förändringsfaktorn är ${sv(1 + p / 100)}. Multiplicera ${n} gånger.`, `${sv(A)} · ${sv(1 + p / 100)}<sup>${n}</sup>.`],
    miss: (x) => (Math.abs(x - A * (1 + p * n / 100)) < 0.6 ? 'Det är enkel ränta: samma ökning varje år. Men räntan räknas på det nya beloppet – ränta på ränta.' : null),
    why: `${sv(A)} · ${sv(1 + p / 100)}<sup>${n}</sup> = ${sv(v, 2)} ≈ ${sv(Math.round(v))} kr. Med enkel ränta hade det blivit ${sv(A * (1 + p * n / 100))} kr – skillnaden är räntan på räntan.` };
}
function gCrossYear() {
  for (;;) {
    const s = { a0: pick([500, 1000, 1500, 2000]), d: pick([100, 150, 200, 250, 300]), b0: pick([100, 200, 300]), p: pick([15, 20, 25, 30, 40, 50]), n: 0 };
    const c = crossYear(s); if (!c || c < 4 || c > 18) continue;
    return { kind: 'num', answer: c, unit: '', utm: true,
      prompt: `<p><b>A</b> börjar på ${sv(s.a0)} kr och ökar med ${s.d} kr per år. <b>B</b> börjar på ${s.b0} kr och ökar med ${s.p} % per år. <b>Vilket år har B för första gången minst lika mycket som A?</b></p>`,
      model: (md) => { md.show({ user: true, ctrls: true, only: ['n'], values: s }); md.c.set('n', 0); md.render(); },
      hints: ['Gör en tabell år för år – eller dra i året i grafen.', `A år n: ${sv(s.a0)} + ${s.d} · n. B år n: ${s.b0} · ${sv(1 + s.p / 100)}<sup>n</sup>.`, `Prova år ${c - 1} och år ${c + 1} och jämför.`],
      miss: (v) => (v === c - 1 ? `År ${c - 1}: A ${sv(growA(s, c - 1), 0)} kr, B ${sv(growB(s, c - 1), 0)} kr – B har inte hunnit ikapp än.` : null),
      solution: `År ${c}.`,
      why: `År ${c - 1}: A ${sv(growA(s, c - 1), 0)} kr, B ${sv(growB(s, c - 1), 0)} kr. År ${c}: A ${sv(growA(s, c), 0)} kr, B ${sv(growB(s, c), 0)} kr. Vägar: <b>tabell</b> år för år, <b>graf</b> där kurvorna korsar. En exakt ekvation kräver logaritmer – gymnasiet – så här är tabellen smartast.` };
  }
}
function gHalf() {
  const p = pick([10, 15, 20, 25, 30, 40]); let n = 0, x = 1; while (x >= 0.5) { x *= 1 - p / 100; n++; }
  return { kind: 'num', answer: n, unit: 'timmar',
    prompt: `<p>Mängden av ett ämne minskar med ${p} % per timme. Efter hur många <b>hela timmar</b> är det för första gången mindre än hälften kvar?</p>`,
    hints: ['Varje timme är det kvar en viss andel av det som fanns.', `Förändringsfaktorn är ${sv(1 - p / 100)}. Räkna ${sv(1 - p / 100)}, ${sv(1 - p / 100)}², ${sv(1 - p / 100)}³ …`, `${sv(1 - p / 100)}<sup>${n - 1}</sup> ≈ ${sv((1 - p / 100) ** (n - 1), 3)}. Är det under 0,5?`],
    miss: (v) => (v === Math.ceil(50 / p) && v !== n ? `Det hade stämt om lika mycket försvann varje timme. Men ${p} % av ett mindre tal är mindre – minskningen blir långsammare.` : null),
    why: `${sv(1 - p / 100)}<sup>${n - 1}</sup> ≈ ${sv((1 - p / 100) ** (n - 1), 3)} (över hälften) men ${sv(1 - p / 100)}<sup>${n}</sup> ≈ ${sv((1 - p / 100) ** n, 3)} (under hälften). Svar: ${n} timmar.` };
}
const PM_BANK = [
  { q: '<p>Ett pris höjs med 10 % och sänks sedan med 10 %. Hur blir det?</p>', o: ['1 % lägre än från början', { t: 'Samma som från början', miss: 'Sänkningen räknas på det högre priset: 1,1 · 0,9 = ?' }, { t: '1 % högre än från början', miss: '1,1 · 0,9 = 0,99.' }, { t: '10 % lägre', miss: 'Multiplicera faktorerna: 1,1 · 0,9.' }],
    h: ['Skriv båda förändringarna som förändringsfaktorer.', '+10 % = 1,1 och −10 % = 0,9.', '1,1 · 0,9 = ?'], why: '1,1 · 0,9 = 0,99, alltså 99 % av ursprungspriset – 1 % lägre. Sänkningen räknas på ett större belopp än höjningen.' },
  { q: '<p>Ett värde ökar med 50 % och minskar sedan med 50 %. Hur blir det?</p>', o: ['25 % lägre än från början', { t: 'Samma som från början', miss: '1,5 · 0,5 = ?' }, { t: '50 % lägre', miss: 'Multiplicera faktorerna.' }, { t: '25 % högre', miss: 'Det blir lägre: 1,5 · 0,5 < 1.' }],
    h: ['Prova med 100 kr.', '100 kr + 50 % = 150 kr. Ta sedan bort hälften.', '1,5 · 0,5 = ?'], why: '1,5 · 0,5 = 0,75: 75 % kvar, alltså 25 % lägre. 100 kr → 150 kr → 75 kr.' },
  { q: '<p>Två höjningar med 10 % i rad. Hur mycket är det totalt?</p>', o: ['21 %', { t: '20 %', miss: 'Andra höjningen räknas på det redan höjda priset.' }, { t: '11 %', miss: 'Multiplicera faktorerna: 1,1 · 1,1.' }, { t: '100 %', miss: '1,1 · 1,1 är ungefär 1,2, inte 2.' }],
    h: ['Förändringsfaktor för en höjning med 10 %?', '1,1 · 1,1 = ?', '1,21 – vad betyder det i procent?'], why: '1,1² = 1,21, alltså 21 % totalt. Den extra procenten är 10 % av den första höjningen.' },
  { q: '<p>Ett pris höjs med 25 %. Med hur många procent måste det sänkas för att bli som förut?</p>', o: ['20 %', { t: '25 %', miss: '1,25 · 0,75 = 0,9375 – för lågt.' }, { t: '75 %', miss: 'Det vore att ta bort tre fjärdedelar.' }, { t: '15 %', miss: '1,25 · 0,85 ≈ 1,06 – fortfarande för högt.' }],
    h: ['Prova med 100 kr: vad blir det nya priset?', 'Från 125 kr tillbaka till 100 kr – hur stor del av 125 är 25?', '25 / 125 = ?'], why: '100 → 125. För att komma tillbaka sänker man 25 kr av 125 kr: 25/125 = 0,2 = 20 %. Eller: 1 / 1,25 = 0,8.', utm: true },
];
function gDoubleTime() {
  const p = pick([5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30]); let n = 0, x = 1; while (x < 2) { x *= 1 + p / 100; n++; }
  return { kind: 'num', answer: n, unit: 'år',
    prompt: `<p>Ett belopp växer med ${p} % per år (ränta på ränta). Efter hur många <b>hela år</b> har det för första gången minst fördubblats?</p>`,
    hints: ['Fördubblat betyder att förändringsfaktorn totalt är minst 2.', `Räkna ${sv(1 + p / 100)}<sup>n</sup> för n = 1, 2, 3 … tills det blir minst 2.`, `En tumregel: 72 / ${p} ≈ ${sv(72 / p, 1)} år ger en uppskattning att börja kring.`],
    miss: (v) => (v === Math.ceil(100 / p) && v !== n ? 'Det hade gällt utan ränta på ränta (samma ökning varje år). Med ränta på ränta går det fortare.' : null),
    why: `${sv(1 + p / 100)}<sup>${n - 1}</sup> ≈ ${sv((1 + p / 100) ** (n - 1), 3)} men ${sv(1 + p / 100)}<sup>${n}</sup> ≈ ${sv((1 + p / 100) ** n, 3)}. Tumregeln 72 / p ger ${sv(72 / p, 1)} – en bra uppskattning. Varför 72 fungerar förklaras med logaritmer på gymnasiet.` };
}
function gRice() {
  const n = ri(6, 12);
  return { kind: 'num', answer: 2 ** n - 1,
    prompt: `<p>Ett riskorn på ruta 1, två på ruta 2, fyra på ruta 3 – dubbelt så många på varje ny ruta. Hur många riskorn ligger det <b>sammanlagt</b> på rutorna 1–${n}?</p>`,
    hints: ['Räkna summan för de första rutorna: 1, 1 + 2, 1 + 2 + 4 … Ser du ett mönster?', 'Summorna blir 1, 3, 7, 15 … Jämför med antalet på nästa ruta.', `Summan är alltid ett mindre än antalet på nästa ruta. Ruta ${n + 1} har 2<sup>${n}</sup> = ${2 ** n} korn.`],
    miss: (v) => (v === 2 ** (n - 1) ? `Det är antalet på ruta ${n}. Frågan gäller alla rutor tillsammans.` : v === 2 ** n ? 'Nästan! Det är antalet på nästa ruta. Summan är ett mindre.' : null),
    why: `1 + 2 + 4 + … + 2<sup>${n - 1}</sup> = 2<sup>${n}</sup> − 1 = ${2 ** n - 1}. Varje ny ruta har ett korn mer än alla tidigare tillsammans. På ruta 64 blir det ofattbart mycket – exponentiell tillväxt.` };
}
const GROW_BANK = [
  { q: '<p>Påstående: <i>En exponentiell ökning (faktor större än 1) går till slut alltid om en linjär ökning.</i> Stämmer det?</p>',
    o: ['Ja – hur stor den linjära ökningen än är', { t: 'Nej, inte om den linjära ökar tillräckligt mycket', miss: 'Prova i modellen: sätt A:s ökning till 500 och B till 5 %. Vänta tillräckligt länge.' }, { t: 'Bara om de börjar på samma värde', miss: 'Startvärdet avgör bara när, inte om.' }, { t: 'Bara om procenten är minst 10 %', miss: 'Även 1 % räcker – det tar bara längre tid.' }],
    h: ['Hur mycket ökar B per år när B är stort?', 'B:s ökning är p % av B – den växer hela tiden. A:s ökning är alltid lika stor.', 'Till slut är p % av B större än A:s ökning, och då knappar B in varje år.'],
    why: 'B:s årliga ökning är p % av B, och den växer utan gräns. Till slut är den större än A:s fasta ökning, och efter det knappar B in mer för varje år. Exponentiellt vinner alltid i längden.' },
  { q: '<p>Ett belopp ökar med 5 % per år. Ökar det med lika många kronor varje år?</p>',
    o: ['Nej – ökningen i kronor blir större för varje år', { t: 'Ja, 5 % varje år', miss: 'Procenten är densamma, men den räknas på ett större belopp.' }, { t: 'Nej, den blir mindre', miss: '5 % av ett större tal är mer.' }, { t: 'Bara de första åren', miss: 'Prova i modellen och titta på avståndet mellan åren.' }],
    h: ['Prova med 1 000 kr. Hur många kronor ökar det första året? Andra året?', 'År 1: 50 kr. År 2: 5 % av 1 050 kr.', '52,50 kr > 50 kr.'],
    why: 'År 1 ökar 1 000 kr med 50 kr, år 2 ökar 1 050 kr med 52,50 kr. Samma procent av ett växande belopp ger allt fler kronor.' },
  { q: '<p>Vilken förändringsfaktor ger en exponentiell <b>minskning</b>?</p>',
    o: ['0,92', { t: '1,08', miss: 'En faktor större än 1 ger en ökning.' }, { t: '−0,08', miss: 'En förändringsfaktor är det man multiplicerar med – −0,08 skulle göra värdet negativt.' }, { t: '1', miss: 'Faktorn 1 ger ingen förändring alls.' }],
    h: ['Vad händer med ett tal om man multiplicerar det med något mellan 0 och 1?', 'En minskning med 8 % lämnar 92 % kvar.', '92 % = ?'],
    why: 'En faktor mellan 0 och 1 gör värdet mindre varje gång. 0,92 betyder att 8 % försvinner per steg.' },
  { q: '<p>Ett konto växer från 1 000 kr till 1 200 kr på ett år. Hur mycket finns efter 3 år om ökningen är <b>linjär</b>, och om den är <b>exponentiell</b>?</p>',
    o: ['1 600 kr linjärt, 1 728 kr exponentiellt', { t: '1 600 kr i båda fallen', miss: 'Exponentiellt växer med 20 % av det nya beloppet varje år.' }, { t: '1 728 kr linjärt, 1 600 kr exponentiellt', miss: 'Linjärt = samma antal kronor varje år.' }, { t: '1 800 kr linjärt, 2 000 kr exponentiellt', miss: 'Räkna år för år.' }],
    h: ['Linjärt: hur många kronor per år? Exponentiellt: vilken förändringsfaktor?', 'Linjärt +200 kr per år. Exponentiellt · 1,2 per år.', '1 000 · 1,2³ = ?'],
    why: 'Linjärt: 1 000 + 3 · 200 = 1 600 kr. Exponentiellt: 1 000 · 1,2³ = 1 728 kr. Samma första år – sedan skiljer de sig mer och mer.', utm: true },
];
const gPlusMinus = () => mc(pick(PM_BANK));
const gGrowBank = () => mc(pick(GROW_BANK));

// =====================================================================================================
// Station 5: Parabeln – a taste of quadratic functions
// =====================================================================================================
const PAR_VIEW = { xmin: -6, xmax: 6, ymin: -8, ymax: 8, xstep: 1, ystep: 1, aspect: 1, xt: 'x', yt: 'y' };
function zerosOf(a, b, c) { if (a === 0) return b ? [-c / b] : []; const D = b * b - 4 * a * c; if (D < -1e-12) return []; if (Math.abs(D) < 1e-12) return [-b / (2 * a)]; const r = Math.sqrt(D); return [(-b - r) / (2 * a), (-b + r) / (2 * a)].sort((x, y) => x - y); }
function ParModel(el) {
  return SliderModel(el, {
    view: PAR_VIEW,
    defs: [{ id: 'a', label: 'a', name: 'a', min: -2, max: 2, step: 0.5, val: 1 }, { id: 'b', label: 'b', name: 'b', min: -6, max: 6, step: 1, val: 0 }, { id: 'c', label: 'c', name: 'c', min: -6, max: 6, step: 1, val: -4 }],
    user: ({ a, b, c }) => {
      const items = [{ fn: (x) => a * x * x + b * x + c, color: COL.a, w: 3.5 }];
      if (a !== 0) { const xv = -b / (2 * a), yv = c - b * b / (4 * a); items.unshift({ vx: xv, color: COL.d, w: 2, dash: true }); items.push({ dot: [xv, yv], color: COL.d, r: 7 }); }
      for (const z of zerosOf(a, b, c)) items.push({ dot: [z, 0], color: COL.c, r: 6.5 });
      items.push({ dot: [0, c], color: COL.b, r: 5 });
      return items;
    },
    readout: ({ a, b, c }) => {
      const f = `<b>${quad(a, b, c)}</b>`;
      if (a === 0) return `${f} · a = 0: ingen x²-term kvar – det är en rät linje!`;
      const xv = -b / (2 * a), yv = c - b * b / (4 * a), z = zerosOf(a, b, c);
      return `${f} · <span style="color:${COL.d}">symmetrilinje x = ${sv(xv)}</span> · ${a > 0 ? 'minsta' : 'största'} värde ${sv(yv)} · <span style="color:${COL.c}">nollställen: ${z.length ? z.map((x) => 'x = ' + sv(x)).join(' och ') : 'inga'}</span>`;
    },
    label: ({ a, b, c }) => `Graf med ${quad(a, b, c)}`,
  });
}
function gQVal() {
  const b = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]), c = ri(-6, 6), x = pick([-4, -3, -2, -1]); const y = x * x + b * x + c;
  return { kind: 'num', answer: y,
    prompt: `<p>Vad är y för ${E(quad(1, b, c))} när x = ${sv(x)}?</p>`,
    hints: ['Byt ut varje x mot talet – sätt parentes runt det negativa talet.', `x² = ${par(x)}² och bx = ${sv(b)} · ${par(x)}.`, `${par(x)}² = ${x * x} och ${sv(b)} · ${par(x)} = ${sv(b * x)}.`],
    miss: (v) => (v === -x * x + b * x + c ? `${par(x)}² = ${par(x)} · ${par(x)} = ${x * x}, inte ${-x * x}. Kvadraten av ett negativt tal är positiv.` : null),
    why: `${par(x)}²${sgn(b * x)}${sgn(c)} = ${x * x}${sgn(b * x)}${sgn(c)} = ${sv(y)}.` };
}
function gSymPts() {
  const a = ri(2, 7);
  return { kind: 'num', answer: -a,
    prompt: `<p>Parabeln ${E('y = x²')} går genom punkten ${pt(a, a * a)}. Vilket <b>annat</b> x-värde ger också y = ${a * a}?</p>`,
    model: (md) => md.show({ view: { ...PAR_VIEW, ymin: -2, ymax: 50, ystep: 5, aspect: 0.9 }, items: [{ fn: (x) => x * x, color: COL.a, w: 3.5 }, { vx: 0, color: COL.d, w: 2, dash: true }, { dot: [a, a * a], color: COL.c, r: 7, text: pt(a, a * a), dx: -10, align: 'right' }], label: 'Graf med parabeln y = x²' }),
    hints: ['Parabeln är symmetrisk kring y-axeln.', 'Vilket tal i kvadrat blir också ' + a * a + '?', `${par(-a)}² = ?`],
    miss: (v) => (v === a ? 'Det är punkten du redan har. Vilket annat tal?' : null),
    why: `${par(-a)}² = ${a * a} också. y = x² är symmetrisk kring y-axeln: x och −x ger samma y.` };
}
function gOpens() {
  const a = pick([-3, -2, -1, -0.5, 0.5, 1, 2, 3]), b = ri(-4, 4), c = ri(-5, 5);
  const up = a > 0;
  const O = ['Ett minsta värde – parabeln är vänd uppåt', 'Ett största värde – parabeln är vänd nedåt'];
  return { kind: 'choice',
    prompt: `<p>Har ${E(quad(a, b, c))} ett största eller ett minsta värde?</p>`,
    options: [up ? O[0] : O[1], { t: up ? O[1] : O[0], miss: 'Titta på tecknet framför x². Prova med reglaget a i modellen.' }, { t: 'Både ett största och ett minsta', miss: 'En parabel fortsätter åt ena hållet utan slut.' }, { t: 'Varken eller', miss: 'Vändpunkten är antingen högst eller lägst.' }],
    hints: ['Det är tecknet på talet framför x² som avgör.', 'När x är stort (positivt eller negativt) blir x²-termen störst. Är den positiv eller negativ?', `a = ${sv(a)} är ${up ? 'positivt' : 'negativt'}.`],
    why: `a = ${sv(a)} ${up ? '> 0: parabeln öppnar sig uppåt och vändpunkten är det minsta värdet' : '< 0: parabeln öppnar sig nedåt och vändpunkten är det största värdet'}. b och c flyttar bara parabeln.` };
}
function gSym() {
  for (;;) {
    const r1 = ri(-5, 3), d = ri(2, 8), r2 = r1 + d; if (r2 > 6) continue;
    const a = d > 5 ? 0.5 : 1; const xs = (r1 + r2) / 2;
    return { kind: 'num', answer: xs,
      prompt: '<p>Parabeln i grafen skär x-axeln i de gröna punkterna. Var ligger <b>symmetrilinjen</b>? Ange x.</p>',
      model: (md) => md.show({ items: [{ fn: (x) => a * (x - r1) * (x - r2), color: COL.a, w: 3.5 }, { dot: [r1, 0], color: COL.c, r: 7, text: pt(r1, 0), dy: 16, dx: -8, align: 'right' }, { dot: [r2, 0], color: COL.c, r: 7, text: pt(r2, 0), dy: 16 }], label: 'Graf med en parabel och dess nollställen' }),
      hints: ['Symmetrilinjen delar parabeln i två spegelbilder.', 'Den ligger precis mitt emellan nollställena.', `Mitt emellan ${sv(r1)} och ${sv(r2)} är medelvärdet (${sv(r1)} + ${sv(r2)}) / 2.`],
      miss: (v) => (v === d ? 'Det är avståndet mellan nollställena. Symmetrilinjen ligger mitt emellan dem.' : v === d / 2 ? 'Det är halva avståndet – räkna från det vänstra nollstället.' : null),
      why: `x = (${sv(r1)} + ${sv(r2)}) / 2 = ${sv(xs)}. Vändpunkten ligger också på symmetrilinjen.` };
  }
}
const vform = (p, q) => `y = ${fac(p)}²${q ? sgn(q) : ''}`;
function gVertex() {
  const p = pick([-4, -3, -2, -1, 1, 2, 3, 4]), q = ri(-5, 5); const askX = Math.random() < 0.5;
  return { kind: 'num', answer: askX ? p : q,
    prompt: `<p>${E(vform(p, q))}. ${askX ? '<b>För vilket x</b> har funktionen sitt minsta värde?' : 'Vilket är funktionens <b>minsta värde</b>?'}</p>`,
    hints: ['En kvadrat kan aldrig bli negativ. Vad är det minsta den kan bli?', `${fac(p)}² är minst 0. När är den 0?`, `${fac(p)}² = 0 när x = ${sv(p)}.${askX ? '' : ' Vad blir y då?'}`],
    miss: (v) => (v === -p && askX ? `Kolla tecknet: ${fac(p)}² blir 0 när x = ${sv(p)}.` : !askX && v === p ? 'Det är x-värdet. Frågan gäller y.' : askX && v === q ? 'Det är minsta värdet (y). Frågan gäller x.' : null),
    why: `${fac(p)}² ≥ 0 och blir 0 när x = ${sv(p)}. Då är y = 0${sgn(q)} = ${sv(q)}. Vändpunkten är ${pt(p, q)}.` };
}
function gSolveSq() {
  const r = ri(2, 12); const N = r * r;
  return { kind: 'num', answer: -r,
    prompt: `<p>Ekvationen ${E(`x² = ${N}`)} har två lösningar. Ange den <b>negativa</b>.</p>`,
    hints: ['Vilket tal gånger sig självt blir ' + N + '?', `Både ett positivt och ett negativt tal fungerar: (−a)² = a².`, `√${N} = ${r}.`],
    miss: (v) => (v === r ? `Det är den positiva lösningen. ${par(-r)}² = ${N} också!` : v === N / 2 || v === -N / 2 ? 'x² betyder x · x, inte 2 · x.' : null),
    why: `x = ${r} och x = −${r}, eftersom ${r}² = ${par(-r)}² = ${N}. I grafen: y = x² skär linjen y = ${N} på två ställen.` };
}
function gSolveSq2() {
  const a = pick([2, 3, 5]), r = ri(2, 6); const c = -a * r * r;
  return { kind: 'num', answer: r,
    prompt: `<p>Lös ${E(`${a}x² ${c < 0 ? '−' : '+'} ${Math.abs(c)} = 0`)}. Ange den <b>positiva</b> lösningen.</p>`,
    hints: ['Få x² ensamt på ena sidan.', `${a}x² = ${-c}. Dela med ${a}.`, `x² = ${r * r}.`],
    miss: (v) => (v === -r ? 'Det är den negativa lösningen. Frågan gäller den positiva.' : v === r * r ? `Det är x². Vad är x?` : null),
    why: `${a}x² = ${-c} ger x² = ${r * r} och x = ±${r}. Den positiva lösningen är ${r}.` };
}
function gBall() {
  const v = pick([10, 20, 30]); const askTop = Math.random() < 0.6; const tl = v / 5, tt = v / 10, H = v * v / 20;
  const view = { xmin: 0, xmax: tl + 1, ymin: 0, ymax: niceCeil(H * 1.25, niceStep(H / 5)), xstep: tl > 5 ? 1 : 0.5, ystep: niceStep(H / 5), aspect: 0.8, xt: 't (s)', yt: 'h (m)' };
  return { kind: 'num', answer: askTop ? H : tl, unit: askTop ? 'm' : 's', utm: true,
    prompt: `<p>En boll kastas rakt upp. Höjden är ${E(`h = ${v}t − 5t²`)} meter efter t sekunder (en förenklad modell utan luftmotstånd). ${askTop ? '<b>Hur högt når bollen?</b>' : '<b>Efter hur många sekunder landar den?</b>'}</p>`,
    model: (md) => md.show({ view, items: [{ fn: (t) => v * t - 5 * t * t, color: COL.a, w: 3.5, from: 0, to: tl }], label: 'Graf över bollens höjd mot tiden' }),
    hints: ['Bollen är på marken när h = 0.', `h = t(${v} − 5t) = 0 när t = 0 och t = ${tl}.`, askTop ? `Toppen ligger mitt emellan: t = ${tt}. Sätt in: ${v} · ${tt} − 5 · ${tt}².` : 'Den ena lösningen är kastet, den andra landningen.'],
    miss: (x) => (askTop && x === tt ? 'Det är tiden då bollen är högst. Frågan gäller höjden.' : !askTop && x === tt ? 'Det är tiden till toppen. Landningen är dubbelt så sent.' : null),
    why: `h = t(${v} − 5t) är 0 när t = 0 och t = ${tl}. ${askTop ? `Symmetrin ger toppen mitt emellan, t = ${tt}: h = ${v * tt} − ${5 * tt * tt} = ${sv(H)} m.` : `Bollen landar efter ${tl} s.`} Vägar: symmetri, en tabell för t = 0, 1, 2 … eller grafen.` };
}
function gSecondDiff() {
  const c = ri(1, 4);
  const t = (ys) => `<table class="tbl"><tr><th>x</th>${[0, 1, 2, 3, 4].map((x) => `<td>${x}</td>`).join('')}</tr><tr><th>y</th>${ys.map((y) => `<td>${y}</td>`).join('')}</tr></table>`;
  const q = [0, 1, 2, 3, 4].map((x) => x * x + x + c);
  return { kind: 'choice',
    prompt: '<p>Vilken tabell kommer från en <b>andragradsfunktion</b>?</p>',
    options: [t(q), { t: t([0, 1, 2, 3, 4].map((x) => 3 * x + c)), miss: 'Skillnaderna är lika – det är linjärt.' }, { t: t([0, 1, 2, 3, 4].map((x) => c * 2 ** x)), miss: 'y fördubblas – det är exponentiellt.' }, { t: t([c, c + 2, c + 6, c + 12, c + 22]), miss: 'Räkna skillnaderna mellan skillnaderna: 2, 2, 4 – inte lika.' }],
    hints: ['Räkna skillnaderna mellan grannarna.', 'För en andragradsfunktion är skillnaderna inte lika – men skillnaderna mellan skillnaderna är det.', 'Linjär: första skillnaderna lika. Andragrad: andra skillnaderna lika.'],
    why: `${q.join(', ')}: skillnaderna är 2, 4, 6, 8 och skillnaderna mellan dem är 2, 2, 2. Konstanta andra skillnader är kännetecknet för en andragradsfunktion (här y = x² + x + ${c}).` };
}
function gLiveZeros() {
  const pairs = []; for (let r1 = -6; r1 <= 6; r1++) for (let r2 = r1 + 1; r2 <= 6; r2++) { const b = -(r1 + r2), c = r1 * r2; if (Math.abs(b) <= 6 && Math.abs(c) <= 6 && c !== 0) pairs.push([r1, r2]); }
  const [r1, r2] = pick(pairs); const B = -(r1 + r2), C = r1 * r2;
  return { kind: 'live', utm: true,
    prompt: `<p>Ställ in parabeln så att den skär x-axeln i <b>x = ${sv(r1)}</b> och <b>x = ${sv(r2)}</b>. Låt a vara 1.</p>`,
    tip: 'Dra i b och c. De gröna punkterna är parabelns nollställen. Tryck på Kontrollera när de hamnat rätt.',
    setup: (md) => md.show({ user: true, ctrls: true, values: { a: 1, b: 0, c: 0 }, items: [{ dot: [r1, 0], ring: true, color: COL.b, r: 11 }, { dot: [r2, 0], ring: true, color: COL.b, r: 11 }] }),
    check: (md) => { const s = md.values(); if (s.a === 1 && s.b === B && s.c === C) return true;
      if (s.a !== 1) return 'Sätt a = 1 först.';
      const z = zerosOf(s.a, s.b, s.c); return `Nu är nollställena ${z.length ? z.map((x) => sv(x)).join(' och ') : 'inga'}. ${s.b === B ? 'Symmetrilinjen sitter rätt – ändra c.' : 'Börja med symmetrilinjen: den ska ligga mitt emellan.'}`; },
    reveal: (md) => { md.c.setAll({ a: 1, b: B, c: C }); md.render(); },
    hints: ['Symmetrilinjen ska ligga mitt emellan nollställena – b flyttar den i sidled.', `En parabel med nollställena ${sv(r1)} och ${sv(r2)} kan skrivas y = ${fac(r1)}${fac(r2)}.`, `Multiplicera ihop: ${fac(r1)}${fac(r2)} = x²${B ? (B < 0 ? ' − ' : ' + ') + kx(Math.abs(B)) : ''}${sgn(C)}.`],
    solution: `b = ${sv(B)} och c = ${sv(C)}.`,
    why: `${E(`y = ${fac(r1)}${fac(r2)}`)} = ${E(quad(1, B, C))}. Produkten blir 0 precis när en av parenteserna är 0. Två vägar: prova dig fram med reglagen, eller räkna med parenteserna.` };
}
function gMinFact() {
  for (;;) {
    const r1 = ri(-6, 4), r2 = r1 + pick([2, 4, 6, 8]); if (r2 > 7) continue;
    const xv = (r1 + r2) / 2, yv = (xv - r1) * (xv - r2);
    return { kind: 'num', answer: yv,
      prompt: `<p>Vilket är det <b>minsta värdet</b> för ${E(`y = ${fac(r1)}${fac(r2)}`)}?</p>`,
      hints: ['Börja med nollställena – när blir y = 0?', `y = 0 när x = ${sv(r1)} eller x = ${sv(r2)}. Symmetrilinjen ligger mitt emellan.`, `Sätt in x = ${sv(xv)} i funktionen.`],
      miss: (v) => (v === xv ? 'Det är x-värdet för vändpunkten. Vad blir y där?' : v === -yv ? 'Kolla tecknet: ena parentesen blir negativ, den andra positiv.' : null),
      why: `Nollställena är ${sv(r1)} och ${sv(r2)}, så symmetrilinjen är x = ${sv(xv)}. y = ${par(xv - r1)} · ${par(xv - r2)} = ${sv(yv)}. Vändpunkten är ${pt(xv, yv)}.` };
  }
}
function gRect() {
  const P = pick([12, 16, 20, 24, 28, 36, 40]); const s = P / 4, A = s * s, half = P / 2;
  const view = { xmin: 0, xmax: half, ymin: 0, ymax: niceCeil(A * 1.2, niceStep(A / 5)), xstep: half > 12 ? 2 : 1, ystep: niceStep(A / 5), aspect: 0.75, xt: 'bredd (m)', yt: 'area (m²)' };
  return { kind: 'num', answer: A, unit: 'm²', utm: true,
    prompt: `<p>Ett staket på ${P} m ska bilda en rektangel. Hur stor är den <b>största möjliga arean</b>?</p>`,
    model: (md) => md.show({ view, items: [{ fn: (x) => x * (half - x), color: COL.a, w: 3.5, from: 0, to: half }], label: 'Graf över arean mot bredden' }),
    hints: [`Om bredden är x m, hur lång blir längden? Bredd + längd = ${half} m.`, `Arean blir A = x(${half} − x). Det är en parabel med nollställena x = 0 och x = ${half}.`, `Största arean ligger mitt emellan nollställena: x = ${s}.`],
    miss: (v) => (v === half * half ? `Bredd + längd = ${half}, inte vardera ${half}.` : null),
    why: `A = x(${half} − x) är störst mitt emellan nollställena 0 och ${half}, när x = ${s}: en kvadrat med sidan ${s} m och arean ${A} m². Vägar: en tabell med olika bredder, grafen, eller symmetrin.` };
}
const PAR_BANK = [
  { q: '<p>Har varje andragradsfunktion två nollställen?</p>', o: ['Nej – den kan ha två, ett eller inga. y = x² + 1 har inga', { t: 'Ja, alltid två', miss: 'Prova a = 1, b = 0, c = 1 i modellen.' }, { t: 'Nej, alltid ett', miss: 'y = x² − 4 har två: x = 2 och x = −2.' }, { t: 'Bara om a är positivt', miss: 'y = −x² + 4 har a < 0 men två nollställen.' }],
    h: ['Nollställen är där grafen skär x-axeln.', 'Kan en parabel ligga helt ovanför x-axeln?', 'Prova y = x² + 1: kan x² + 1 bli 0?'], why: 'x² + 1 ≥ 1 för alla x – inga nollställen. y = x² nuddar x-axeln en gång. y = x² − 4 skär den två gånger.' },
  { q: `<p>Vad skiljer ${E('y = 2x²')} från ${E('y = x²')}?</p>`, o: ['y = 2x² är smalare: y blir dubbelt så stort för varje x', { t: 'y = 2x² är flyttad 2 steg uppåt', miss: 'Det vore y = x² + 2.' }, { t: 'y = 2x² är vänd nedåt', miss: '2 är positivt – den öppnar sig uppåt.' }, { t: 'Inget', miss: 'Jämför y när x = 3.' }],
    h: ['Räkna y för x = 1, 2, 3 i båda.', '1, 4, 9 mot 2, 8, 18.', 'Varje y-värde fördubblas.'], why: 'För varje x är 2x² dubbelt så stort som x². Grafen sträcks uppåt och ser smalare ut, men vändpunkten är kvar i origo.' },
  { q: `<p>Om x fördubblas – vad händer med y i ${E('y = x²')}?</p>`, o: ['y blir fyra gånger så stort', { t: 'y fördubblas', miss: 'Prova: x = 3 ger 9, x = 6 ger 36.' }, { t: 'y ökar med 2', miss: 'Prova med x = 3 och x = 6.' }, { t: 'y halveras', miss: 'y växer när x växer (för positiva x).' }],
    h: ['Prova med ett tal: x = 3 och x = 6.', '9 och 36.', '(2x)² = 2x · 2x = ?'], why: '(2x)² = 4x². Dubbelt så lång sida ger fyra gånger så stor kvadrat.' },
  { q: '<p>En parabel har nollställena x = −2 och x = 6. Var ligger symmetrilinjen?</p>', o: ['x = 2', { t: 'x = 4', miss: 'Det är halva avståndet mellan nollställena – räkna från −2.' }, { t: 'x = 8', miss: 'Det är avståndet mellan nollställena.' }, { t: 'x = −2', miss: 'Det är ett av nollställena.' }],
    h: ['Symmetrilinjen ligger mitt emellan nollställena.', 'Medelvärdet av −2 och 6.', '(−2 + 6) / 2 = ?'], why: '(−2 + 6) / 2 = 2. Från −2 till 2 är 4 steg, från 2 till 6 också 4.' },
  { q: `<p>Hur många nollställen har ${E('y = x² − 6x + 9')}?</p>`, o: ['Ett – y = (x − 3)², som bara är 0 när x = 3', { t: 'Två', miss: 'Prova att skriva det som en kvadrat.' }, { t: 'Inga', miss: 'Prova x = 3.' }, { t: 'Tre', miss: 'En andragradsfunktion har högst två nollställen.' }],
    h: ['Prova att sätta in några x.', 'Vad blir y när x = 3?', '(x − 3)² = x² − 6x + 9.'], why: 'x² − 6x + 9 = (x − 3)², som är 0 bara när x = 3. Parabeln nuddar x-axeln i en enda punkt – vändpunkten.' },
];
const gParBank = () => mc(pick(PAR_BANK));

// =====================================================================================================
// The stations
// =====================================================================================================
const models = {};
const EXPLORE = {
  linje: { rule: 'm är där linjen skär y-axeln, k är hur mycket y ändras när x ökar med 1.', text: '<p>Dra i reglagen för <b>k</b> och <b>m</b> och se vad som händer med linjen. Den streckade trappan visar lutningen: ett steg åt höger, k steg upp (eller ner).</p>',
    q: 'Vad händer med linjen om du bara ändrar <b>m</b>?',
    options: ['Den flyttas upp eller ner men lutar lika mycket', 'Den blir brantare', 'Den vrids runt origo', 'Den byter håll'],
    why: 'm är där linjen skär y-axeln: när x = 0 blir y = m. Lutningen k ändras inte, så linjen flyttas parallellt. Prova!' },
  takt: { rule: 'i ett sträcka–tid-diagram är lutningen farten: brant = snabbt, vågrätt = stilla, nedåt = på väg tillbaka.', text: '<p>Grafen visar hur långt Sam är hemifrån på väg till skolan: först till fots, sedan buss och till sist en kort promenad. Dra i tiden och följ Sam på vägen under grafen.</p>',
    q: 'Vad betyder en <b>vågrät</b> del av grafen?',
    options: ['Sam står still', 'Sam går rakt fram i jämn fart', 'Sam går uppför en backe', 'Sam rör sig som snabbast'],
    why: 'Vågrät betyder att avståndet hemifrån inte ändras när tiden går – Sam väntar på bussen. Brantare graf = fler meter per minut = högre fart.' },
  data: { rule: 'en bra linje följer punktmolnet med små avstånd och ungefär lika många punkter över som under.', text: '<p>Punkterna är mätningar. Dra de två <b>runda handtagen</b> så att linjen passar punkterna så bra som möjligt. De tunna strecken visar hur långt varje punkt ligger från linjen.</p>',
    q: 'Vad kännetecknar en bra linje?',
    options: ['Punkterna ligger nära, ungefär lika många över som under', 'Den går genom första och sista punkten', 'Den går genom origo', 'Den träffar så många punkter som möjligt exakt'],
    why: 'Mätningar har alltid lite brus. Den bästa linjen gör avstånden till punkterna så små som möjligt totalt sett – den behöver inte träffa någon punkt exakt. Tryck på Visa bästa linjen och jämför.' },
  tillvaxt: { rule: 'linjärt = plus samma tal varje steg, exponentiellt = gånger samma faktor varje steg – och exponentiellt vinner till slut.', text: '<p><b style="color:#2b59c3">A</b> ökar med lika många kronor varje år (linjärt). <b style="color:#d0621a">B</b> ökar med lika många procent varje år (exponentiellt). Ändra start, ökning och procent – vem vinner, och när?</p>',
    q: 'A: 100 kr + 100 kr per år. B: 100 kr + 10 % per år. Vem har mest efter 50 år?',
    options: ['B – ungefär 11 700 kr mot 5 100 kr', 'A – ungefär 5 100 kr mot 1 200 kr', 'De har lika mycket', 'A, eftersom 100 kr är mer än 10 % av 100 kr'],
    why: 'B växer långsamt i början (10 kr första året), men ökningen växer med beloppet. 100 · 1,1<sup>50</sup> ≈ 11 739 kr, medan A har 100 + 50 · 100 = 5 100 kr. Prova med reglagen!' },
  parabel: { rule: 'a &gt; 0 ger ett minsta värde, a &lt; 0 ett största; vändpunkten ligger på symmetrilinjen mitt emellan nollställena.', text: `<p>${E('y = ax² + bx + c')}. Dra i a, b och c. Den streckade linjen är <span style="color:${COL.d};font-weight:700">symmetrilinjen</span>, den lila punkten vändpunkten och de <span style="color:${COL.c};font-weight:700">gröna</span> nollställena.</p>`,
    q: 'Vad händer om <b>a</b> blir negativt?',
    options: ['Parabeln vänds upp och ner – den får ett största värde', 'Parabeln flyttas nedåt', 'Parabeln blir en rät linje', 'Ingenting'],
    why: 'När a < 0 blir ax² negativt för alla x ≠ 0, så grafen öppnar sig nedåt och vändpunkten blir det största värdet. Och a = 0? Prova – då blir det en rät linje.' },
};
const GENS = {
  linje: { 1: [gReadM, gEvalLin, gLiveSlope], 2: [gReadK, gLiveTwoPts, gEqMatch], 3: [gKTwo, gMTwo, gRoot], 4: [gIntersect, gPerp, gLineBank] },
  takt: { 1: [gStill, gFastest, gTaxi], 2: [gSpeed, gMeaning, gGraphPick], 3: [gBreak, gEmpty, gGraphPick], 4: [gAvg, gFromWhich, gTaktBank] },
  data: { 1: [gTrend, gReadLine], 2: [gFit, gMeaningK], 3: [gOutlier, gPredictOut, gFit], 4: [gLinTable, gDataBank] },
  tillvaxt: { 1: [gLinVal, gDouble, gType], 2: [gFactor, gCompound, gType], 3: [gCrossYear, gHalf, gPlusMinus], 4: [gDoubleTime, gRice, gGrowBank] },
  parabel: { 1: [gQVal, gSymPts, gOpens], 2: [gSym, gVertex, gSolveSq], 3: [gBall, gSecondDiff, gLiveZeros, gSolveSq2], 4: [gMinFact, gRect, gParBank] },
  quiz: { 1: [gEvalLin, gTaxi, gLinVal, gDouble, gQVal, gType], 2: [gFactor, gCompound, gVertex, gMeaning, gSolveSq, gEvalLin], 3: [gKTwo, gRoot, gEmpty, gHalf, gPlusMinus, gSecondDiff, gOutlier, gPredictOut], 4: [gIntersect, gPerp, gAvg, gFromWhich, gDoubleTime, gRice, gRect, gLineBank, gTaktBank, gDataBank, gGrowBank, gParBank, gLinTable] },
};
const LEARNED = {
  linje: 'läsa av k och m i en graf, ta fram räta linjens ekvation ur två punkter och hitta där linjer skär axlarna och varandra (Lgr22 MA.7-9.5.4).',
  takt: 'tolka grafer i vardagen – fart som lutning i ett sträcka–tid-diagram, vad k och m betyder i en kostnad och när två samband ger samma värde (MA.7-9.5.5).',
  data: 'anpassa en linje till mätningar, använda den för prognoser och se när en linjär modell slutar gälla (MA.7-9.4.3 och MA.7-9.6.3).',
  tillvaxt: 'skilja linjär från exponentiell tillväxt, räkna med förändringsfaktor och förklara varför ränta på ränta till slut alltid vinner (MA.7-9.5.3).',
  parabel: 'hitta symmetrilinje, största eller minsta värde och nollställen för en andragradsfunktion – och lösa enkla andragradsekvationer (MA.7-9.5.5).',
  quiz: 'kombinera räta linjer, förändringstakt, procentuell förändring och andragradsfunktioner i nya situationer (MA.7-9.5.3–5.5).',
};
const DISCUSS = {
  linje: 'Kan två olika linjer ha samma k och gå genom samma punkt på x-axeln? Varför – eller varför inte?',
  takt: 'Skissa en sträcka–tid-graf för din egen väg till skolan i dag. Var är den brantast, var är den vågrät – och varför?',
  data: 'Ett batteri sjönk 10 procentenheter per timme i fem timmar. Hur säker är du på när det är tomt? Vad skulle kunna ändra det?',
  tillvaxt: 'Vad väljer du: 1 000 kr i månaden i ett år, eller 1 krona som fördubblas varje dag i 30 dagar? Gissa först, räkna sedan.',
  parabel: 'Varför blir den största rektangeln med ett givet staket alltid en kvadrat? Kan du förklara det utan att räkna?',
  quiz: 'Vilken uppgift gick att lösa på flest sätt? Jämför era vägar – vilken var smartast, och varför?',
};
const FACT = { linje: LineModel, takt: TaktModel, data: DataModel, tillvaxt: GrowModel, parabel: ParModel };
const station = (sid) => () => {
  const md = FACT[sid] ? (models[sid] ||= FACT[sid]($(sid + '-model'))) : null;
  round({ sid, gens: GENS[sid], model: md, explore: EXPLORE[sid], learned: LEARNED[sid], discuss: DISCUSS[sid] });
};

const G = game({ id: 'funktionsverkstan', stations: SIDS.map((sid) => ({ id: sid, max: 7, start: station(sid) })) });
showReach();
