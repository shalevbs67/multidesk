// ציור דו-ממדי ברזולוציה גבוהה: מסכים (גרפים חיים), לוחות כתיבה (סגנון טוש), שלטים ומודעות.
// כל פונקציה מציירת על canvas קיים, כך שאותו ציור משמש גם לטקסטורה בתלת-ממד וגם לחלון הפתוח.
import { fmt, ema, analogs, last } from './ta.js';
import { ASSETS, market, byId, morning } from './data.js';

export const FONT = '"Heebo","Rubik","Assistant","Segoe UI","Arial Hebrew",Arial,sans-serif';
export const HAND = '"Gveret Levin","Segoe Print","Comic Sans MS","Arial Hebrew",' + FONT;
const C = { bg: '#0a1020', grid: 'rgba(130,170,255,.07)', up: '#22d39a', dn: '#ff4d6a', txt: '#e4e9f0', dim: '#8a95a5', e7: '#ffc23d', e13: '#ff8f3d', e50: '#3aa0ff', e200: '#9d7bff', vw: '#ff6fb0' };

export function txt(ctx, s, x, y, { size = 20, color = C.txt, align = 'right', weight = 500, font = FONT, base = 'alphabetic', max } = {}) {
  ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base; ctx.direction = 'rtl';
  if (max) ctx.fillText(String(s), x, y, max); else ctx.fillText(String(s), x, y);
}
function wrap(ctx, s, x, y, maxW, lh, opt = {}) {
  ctx.font = `${opt.weight || 500} ${opt.size || 20}px ${opt.font || FONT}`;
  const words = String(s).split(' '); let line = '', n = 0;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { txt(ctx, line, x, y + n * lh, opt); n++; line = w; if (opt.lines && n >= opt.lines) return n; } else line = t; }
  if (line) { txt(ctx, line, x, y + n * lh, opt); n++; }
  return n;
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

// מחולל אקראי קבוע לרעד של טוש
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
function marker(ctx, pts, color, width = 4, seed = 7) {
  const r = rng(seed); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.globalAlpha = pass ? 0.35 : 0.92; ctx.beginPath();
    pts.forEach((p, i) => { const jx = (r() - 0.5) * 2.2, jy = (r() - 0.5) * 2.2; i ? ctx.lineTo(p[0] + jx, p[1] + jy) : ctx.moveTo(p[0] + jx, p[1] + jy); });
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function hline(ctx, x1, x2, y, color, w = 3, seed) { const pts = []; for (let x = x1; x <= x2; x += 40) pts.push([x, y]); pts.push([x2, y]); marker(ctx, pts, color, w, seed || Math.round(y)); }

// ---------- גרף נרות ----------
export function chart(ctx, x, y, w, h, k, o = {}) {
  if (!k || !k.length) { txt(ctx, 'אין מקור', x + w / 2, y + h / 2, { align: 'center', color: C.dim, size: 28 }); return; }
  const n = Math.min(o.bars || 90, k.length), K = k.slice(-n), board = o.board;
  const closes = k.map(q => q.c), E = { e7: ema(closes, 7), e13: ema(closes, 13), e50: ema(closes, 50), e200: ema(closes, 200) };
  const off = k.length - n, right = o.future ? w * 0.26 : 70;
  let hi = Math.max(...K.map(q => q.h)), lo = Math.min(...K.map(q => q.l));
  (o.levels || []).forEach(l => { if (l.p > lo - (hi - lo) * 0.5 && l.p < hi + (hi - lo) * 0.5) { hi = Math.max(hi, l.p); lo = Math.min(lo, l.p); } });
  if (o.cone) { const a = o.cone; hi = Math.max(hi, a.price + a.cone[a.horizon].p90 * a.atr); lo = Math.min(lo, a.price + a.cone[a.horizon].p10 * a.atr); }
  const pad = (hi - lo) * 0.08; hi += pad; lo -= pad;
  const cw = (w - right) / n, Y = p => y + (hi - p) / (hi - lo) * h, X = i => x + i * cw + cw / 2;
  if (!board) { ctx.strokeStyle = C.grid; ctx.lineWidth = 1; for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x, y + h * i / 6); ctx.lineTo(x + w, y + h * i / 6); ctx.stroke(); } }
  // FVG
  (o.gaps || []).forEach(g => { ctx.fillStyle = g.dir === 'up' ? 'rgba(34,211,154,.14)' : 'rgba(255,77,106,.14)'; const gx = X(Math.max(0, g.i - off)); ctx.fillRect(gx, Y(g.top), x + w - right - gx, Y(g.bot) - Y(g.top)); });
  // תוכנית
  if (o.plan) { const p = o.plan, x0 = x + (w - right) * 0.72, x1 = x + w - right + 8; ctx.fillStyle = 'rgba(255,77,106,.18)'; ctx.fillRect(x0, Math.min(Y(p.entry), Y(p.stop)), x1 - x0, Math.abs(Y(p.stop) - Y(p.entry))); ctx.fillStyle = 'rgba(34,211,154,.16)'; ctx.fillRect(x0, Math.min(Y(p.entry), Y(p.tps[2])), x1 - x0, Math.abs(Y(p.tps[2]) - Y(p.entry))); }
  // רמות
  (o.levels || []).forEach((l, i) => {
    const yy = Y(l.p); if (yy < y - 2 || yy > y + h + 2) return;
    if (board) hline(ctx, x, x + w - right, yy, l.color, 3, i * 13 + 5);
    else { ctx.strokeStyle = l.color; ctx.lineWidth = l.w || 1.5; ctx.setLineDash(l.dash ? [8, 6] : []); ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w - right, yy); ctx.stroke(); ctx.setLineDash([]); }
    txt(ctx, `${l.label} ${fmt(l.p)}`, x + w - right - 6, yy - 5, { size: board ? 22 : 15, color: l.color, weight: 700, font: board ? HAND : FONT });
  });
  // ממוצעים
  if (o.mas !== false) for (const [key, col] of [['e200', C.e200], ['e50', C.e50], ['e13', C.e13], ['e7', C.e7]]) {
    const pts = []; for (let i = 0; i < n; i++) { const v = E[key][off + i]; if (v != null) pts.push([X(i), Y(v)]); }
    if (board) { if (key === 'e50' || key === 'e200') marker(ctx, pts, col, 3, key.length * 31); }
    else { ctx.strokeStyle = col; ctx.lineWidth = key === 'e50' ? 2.2 : 1.6; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
  }
  if (o.vwap) { ctx.strokeStyle = C.vw; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]); ctx.beginPath(); o.vwap.slice(-n).forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))); ctx.stroke(); ctx.setLineDash([]); }
  // נרות
  if (board) {
    const pts = K.map((q, i) => [X(i), Y(q.c)]); marker(ctx, pts, '#1d3557', 4, 99);
  } else {
    K.forEach((q, i) => {
      const up = q.c >= q.o, col = up ? C.up : C.dn; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(1, cw * 0.12);
      ctx.beginPath(); ctx.moveTo(X(i), Y(q.h)); ctx.lineTo(X(i), Y(q.l)); ctx.stroke();
      const bh = Math.max(1, Math.abs(Y(q.o) - Y(q.c))); ctx.fillRect(X(i) - cw * 0.34, Math.min(Y(q.o), Y(q.c)), cw * 0.68, bh);
    });
  }
  // מבנה
  (o.structure || []).forEach(p => { const i = p.i - off; if (i < 0) return; const yy = p.kind === 'H' ? Y(p.p) - 10 : Y(p.p) + 22; txt(ctx, p.lab, X(i), yy, { align: 'center', size: board ? 20 : 13, weight: 700, color: /HH|HL/.test(p.lab) ? C.up : /LH|LL/.test(p.lab) ? C.dn : C.dim, font: board ? HAND : FONT }); });
  // קונוס עתידי
  if (o.cone) {
    const a = o.cone, x0 = X(n - 1), fw = right - 10, step = fw / a.horizon, P = v => Y(a.price + v * a.atr);
    if (board) {
      marker(ctx, a.cone.map((c, i) => [x0 + i * step, P(c.p90)]), '#2a9d8f', 3, 3); marker(ctx, a.cone.map((c, i) => [x0 + i * step, P(c.p10)]), '#e63946', 3, 4); marker(ctx, a.cone.map((c, i) => [x0 + i * step, P(c.p50)]), '#1d3557', 3, 5);
    } else {
      ctx.fillStyle = 'rgba(58,160,255,.16)'; ctx.beginPath(); a.cone.forEach((c, i) => i ? ctx.lineTo(x0 + i * step, P(c.p90)) : ctx.moveTo(x0, P(c.p90))); for (let i = a.horizon; i >= 0; i--) ctx.lineTo(x0 + i * step, P(a.cone[i].p10)); ctx.closePath(); ctx.fill();
      a.paths.forEach(pp => { ctx.strokeStyle = 'rgba(200,220,255,.12)'; ctx.lineWidth = 1; ctx.beginPath(); pp.forEach((v, i) => i ? ctx.lineTo(x0 + i * step, P(v)) : ctx.moveTo(x0, P(v))); ctx.stroke(); });
      ctx.strokeStyle = '#3aa0ff'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); a.cone.forEach((c, i) => i ? ctx.lineTo(x0 + i * step, P(c.p50)) : ctx.moveTo(x0, P(c.p50))); ctx.stroke(); ctx.setLineDash([]);
    }
    txt(ctx, 'עתיד: 80% מהמקרים', x0 + fw / 2, P(a.cone[a.horizon].p90) - 8, { align: 'center', size: board ? 20 : 14, color: board ? '#2a9d8f' : '#9fdcff', font: board ? HAND : FONT });
  }
  // תווית מחיר
  if (!board) {
    const p = last(K).c, yy = Y(p), up = p >= K[0].o; ctx.fillStyle = up ? C.up : C.dn; rr(ctx, x + w - right + 4, yy - 13, right - 8, 26, 5); ctx.fill();
    txt(ctx, fmt(p), x + w - right / 2, yy + 6, { align: 'center', size: 15, weight: 800, color: '#04120a' });
  }
}

// סולם הצבעים (גם ב-css/world.css): רקע עמוק → משטח → משטח מוגבה, גבולות עדינים, הדגשה אחת מדודה
export const T = { bg0: '#070b16', bg1: '#0c1222', bg2: '#121a2e', bg3: '#1a2440', line: 'rgba(130,170,255,.09)', line2: 'rgba(130,170,255,.16)', txt: '#e4e9f0', muted: '#8a95a5', acc: '#3aa0ff', up: '#22d39a', dn: '#ff4d6a', warn: '#ffc23d' };
// צבע עם שקיפות: '#rrggbb' + אלפא
export const al = (c, a) => /^#[0-9a-f]{6}$/i.test(c) ? c + Math.round(a * 255).toString(16).padStart(2, '0') : c;
function header(ctx, w, title, sub, color = T.acc) {
  const g = ctx.createLinearGradient(w, 0, 0, 0); g.addColorStop(0, al(color, 0.42)); g.addColorStop(0.55, al(color, 0.12)); g.addColorStop(1, T.bg2);
  ctx.fillStyle = T.bg2; ctx.fillRect(0, 0, w, 64); ctx.fillStyle = g; ctx.fillRect(0, 0, w, 64);
  const u = ctx.createLinearGradient(w, 0, 0, 0); u.addColorStop(0, color); u.addColorStop(1, al(color, 0)); ctx.fillStyle = u; ctx.fillRect(0, 61, w, 3);
  txt(ctx, title, w - 24, 41, { size: 27, weight: 800, color: '#fff' }); if (sub) txt(ctx, sub, 20, 40, { size: 17, color: '#c3cee3', align: 'left' });
}
function bg(ctx, w, h, color = T.acc) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, T.bg1); g.addColorStop(1, T.bg0); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const r = ctx.createRadialGradient(w, h, 0, w, h, Math.max(w, h) * 0.7); r.addColorStop(0, al(color, 0.10)); r.addColorStop(1, al(color, 0)); ctx.fillStyle = r; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = T.line2; ctx.lineWidth = 2; ctx.strokeRect(1, 1, w - 2, h - 2);
}
const age = s => s && s.updated ? (s.live ? 'לייב · ' : 'באיחור · ') + s.src : (s ? s.src || 'טוען…' : 'טוען…');

export function levelsOf(rep, which = ['sr', 'fib', 'prev', 'psy']) {
  const L = [];
  if (!rep) return L;
  if (which.includes('sr')) { rep.lv.res.slice(0, 2).forEach(r => L.push({ p: r.p, label: 'התנגדות', color: '#d17e88' })); rep.lv.sup.slice(0, 2).forEach(r => L.push({ p: r.p, label: 'תמיכה', color: '#5ee6a0' })); }
  if (which.includes('fib')) rep.fb.lv.filter(l => [0.382, 0.5, 0.618].includes(l.r)).forEach(l => L.push({ p: l.p, label: 'פיבו ' + (l.r * 100).toFixed(1) + '%', color: '#ddb867', dash: true }));
  if (which.includes('prev') && rep.ph.pdh) { L.push({ p: rep.ph.pdh, label: 'גבוה אתמול', color: '#99a1c6', dash: true }); L.push({ p: rep.ph.pdl, label: 'נמוך אתמול', color: '#99a1c6', dash: true }); }
  if (which.includes('liq')) rep.liq.forEach(l => L.push({ p: l.p, label: l.side === 'buy' ? 'נזילות $$$' : 'נזילות $$$', color: '#d69a52', dash: true }));
  return L;
}

// ---------- מסך הקיר הראשי ----------
export function wallChart(ctx, w, h, assetId, tf = '1h') {
  bg(ctx, w, h); const a = byId(assetId), s = market[assetId];
  header(ctx, w, `${a.name} · ${a.en} · ${tf === '1h' ? 'שעה' : '5 דקות'}`, age(s), a.color);
  if (!s || !s.k1h) { txt(ctx, s ? s.src || 'טוען…' : 'טוען…', w / 2, h / 2, { align: 'center', size: 34, color: C.dim }); return; }
  const k = tf === '1h' ? s.k1h : s.k5, rep = tf === '1h' ? s.rep1h : s.rep5;
  chart(ctx, 20, 84, w - 40, h - 150, k, { bars: 110, levels: levelsOf(rep, ['sr', 'fib']), gaps: rep.gaps, structure: rep.st.pts.slice(-8), vwap: tf === '5m' ? rep.series.V : null });
  const chips = [['מחיר', fmt(s.price)], ['24ש׳', (s.chg >= 0 ? '+' : '') + s.chg.toFixed(2) + '%'], ['RSI', rep.rsi.toFixed(0)], ['ATR', fmt(rep.atr)], ['מגמה', rep.trend === 'up' ? 'עולה' : rep.trend === 'down' ? 'יורדת' : 'דשדוש']];
  chips.forEach(([l, v], i) => { const cx = w - 30 - i * ((w - 40) / 5); txt(ctx, l, cx, h - 34, { size: 16, color: C.dim }); txt(ctx, v, cx, h - 10, { size: 22, weight: 800, color: l === '24ש׳' ? (s.chg >= 0 ? C.up : C.dn) : C.txt }); });
}

export function tiles(ctx, w, h, sel) {
  bg(ctx, w, h); header(ctx, w, `מחירים · ${ASSETS.length} נכסים`, new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }));
  const cols = 3, rows = Math.ceil(ASSETS.length / 3), tw = (w - 30) / cols, th = (h - 84) / rows;
  ASSETS.forEach((a, i) => {
    const s = market[a.id], cx = w - 10 - (i % cols) * tw - tw, cy = 74 + Math.floor(i / cols) * th;
    ctx.fillStyle = a.id === sel ? 'rgba(58,160,255,.16)' : 'rgba(255,255,255,.04)'; rr(ctx, cx + 6, cy + 6, tw - 12, th - 12, 14); ctx.fill();
    ctx.fillStyle = a.color; ctx.fillRect(cx + tw - 12, cy + 14, 5, th - 28);
    txt(ctx, a.name, cx + tw - 26, cy + 42, { size: 24, weight: 700 }); txt(ctx, s && s.price ? fmt(s.price) : (s ? s.src || '…' : '…'), cx + tw - 26, cy + 84, { size: 34, weight: 800 });
    if (s && s.chg != null) txt(ctx, (s.chg >= 0 ? '▲ +' : '▼ ') + s.chg.toFixed(2) + '%', cx + tw - 26, cy + 114, { size: 18, weight: 700, color: s.chg >= 0 ? C.up : C.dn });
    if (s && s.k5) { const K = s.k5.slice(-60), hi = Math.max(...K.map(q => q.c)), lo = Math.min(...K.map(q => q.c)); ctx.strokeStyle = s.chg >= 0 ? C.up : C.dn; ctx.lineWidth = 2.4; ctx.beginPath(); K.forEach((q, j) => { const px = cx + 20 + j / 59 * (tw * 0.42), py = cy + th - 24 - (q.c - lo) / (hi - lo || 1) * (th * 0.5); j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke(); }
    txt(ctx, s && s.live ? '● לייב' : '○ באיחור', cx + 22, cy + 36, { size: 14, align: 'left', color: s && s.live ? C.up : '#ff9a3c' });
  });
}

// ---------- המסך של כל סוכן ----------
export function agentScreen(ctx, w, h, ag, v, log = []) {
  bg(ctx, w, h); const a = byId(v.asset), s = market[v.asset];
  header(ctx, w, `${ag.name} · ${ag.role}`, a ? a.name + ' · ' + age(s) : '', ag.color);
  const st = v.stance === 'long' ? ['לונג', C.up] : v.stance === 'short' ? ['שורט', C.dn] : ['ניטרלי', '#ffc23d'];
  ctx.fillStyle = st[1]; rr(ctx, 20, 76, 150, 42, 21); ctx.fill(); txt(ctx, `${st[0]} ${v.conf}%`, 95, 104, { align: 'center', size: 20, weight: 800, color: '#070b16' });
  wrap(ctx, v.headline, w - 24, 104, w - 210, 28, { size: 21, weight: 700, lines: 2 });
  const top = 150, chH = h * 0.5, sideW = w * 0.3;
  if (s && s.rep1h) {
    const L = ag.lens || ag.id, rep = L === 'entry' ? s.rep5 : s.rep1h, k = L === 'entry' ? s.k5 : s.k1h;
    const o = { bars: 80 };
    if ((L === 'exit' || L === 'siggen') && v.plan) { o.plan = v.plan; o.levels = [{ p: v.plan.stop, label: 'סטופ', color: C.dn }, ...v.plan.tps.map((p, i) => ({ p, label: 'TP' + (i + 1), color: C.up }))]; }
    else if (L === 'smc') { o.structure = rep.st.pts.slice(-10); o.levels = levelsOf(rep, ['liq']); o.gaps = rep.gaps; o.mas = false; }
    else if (L === 'entry' || L === 'volume') { o.vwap = rep.series.V; o.gaps = rep.gaps; }
    else if (L === 'tm' || L === 'analog') { o.cone = v.an || s._an || analogs(s.k1h, 24); o.future = true; o.bars = 60; }
    else if (L === 'risk' || L === 'history' || L === 'trail') { o.levels = levelsOf(rep, ['prev']); }
    else o.levels = levelsOf(rep, ['sr']);
    chart(ctx, sideW + 30, top, w - sideW - 50, chH, k, o);
  }
  // רשימת "מה אני בודק"
  let yy = top + 10; txt(ctx, 'מה אני בודק', sideW, yy + 8, { size: 18, color: ag.color, weight: 800 }); yy += 36;
  (v.watching || []).slice(0, 7).forEach(x => { txt(ctx, x.label, sideW, yy, { size: 16, color: C.dim, max: sideW - 20 }); txt(ctx, x.value, sideW, yy + 22, { size: 17, weight: 700, max: sideW - 20 }); yy += 52; });
  // טיעונים
  let ay = top + chH + 40;
  txt(ctx, 'הטיעונים שלי', w - 24, ay, { size: 18, color: ag.color, weight: 800 }); ay += 30;
  for (const t of v.args.slice(0, 3)) { ay += 26 * wrap(ctx, '• ' + t, w - 24, ay, w * 0.62, 26, { size: 18, lines: 2 }); ay += 4; }
  // יומן סריקה
  ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(ctx, 20, top + chH + 20, w * 0.33, h - top - chH - 36, 10); ctx.fill();
  txt(ctx, '▸ יומן סריקה', w * 0.33 + 6, top + chH + 46, { size: 16, color: C.dim, weight: 700 });
  log.slice(-6).reverse().forEach((l, i) => txt(ctx, new Date(l.t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + '  ' + l.text, w * 0.33 + 6, top + chH + 76 + i * 25, { size: 14, color: i ? '#8d99a8' : '#d3dde8', max: w * 0.33 - 20, font: '"Consolas","Menlo",' + FONT }));
}

// ---------- לוחות כתיבה ----------
function boardBg(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#eef0f3'); g.addColorStop(1, '#e2e6eb'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // סימני מחיקה עדינים
  const r = rng(11); ctx.strokeStyle = 'rgba(120,130,150,.022)'; ctx.lineWidth = 40; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(r() * w, r() * h); ctx.bezierCurveTo(r() * w, r() * h, r() * w, r() * h, r() * w, r() * h); ctx.stroke(); }
}
const H = (ctx, s, x, y, size = 34, color = '#1d3557', align = 'right') => txt(ctx, s, x, y, { size, color, weight: 700, font: HAND, align });

export function boardLevels(ctx, w, h, assetId) {
  boardBg(ctx, w, h); const a = byId(assetId), s = market[assetId];
  H(ctx, `${a.name}: תרשים ונקודות ציון`, w - 40, 60, 42, '#e63946');
  if (!s || !s.rep1h) { H(ctx, 'אין מקור', w / 2, h / 2, 40, '#888', 'center'); return; }
  const r = s.rep1h;
  chart(ctx, 40, 90, w * 0.62, h - 140, s.k1h, { board: true, bars: 90, levels: levelsOf(r, ['sr', 'fib', 'prev']), structure: r.st.pts.slice(-6) });
  let y = 130; const x = w - 40;
  H(ctx, 'נקודות ציון', x, y, 30, '#2a9d8f'); y += 46;
  const rows = [['מחיר', fmt(r.price)], ['התנגדות', r.lv.res[0] ? fmt(r.lv.res[0].p) : '—'], ['תמיכה', r.lv.sup[0] ? fmt(r.lv.sup[0].p) : '—'], ['פיבו 61.8%', fmt(r.fb.lv[4].p)], ['גבוה אתמול', fmt(r.ph.pdh)], ['נמוך אתמול', fmt(r.ph.pdl)], ['גבוה שבוע שעבר', fmt(r.ph.pwh)], ['רמה עגולה', fmt(r.psych[1]) + ' / ' + fmt(r.psych[2])], ['EMA50', fmt(r.ma.e50)]];
  for (const [l, v] of rows) { H(ctx, l + ':', x, y, 24, '#457b9d'); H(ctx, v, x - 210, y, 26, '#1d3557'); y += 40; }
  if (r.st.bos) { H(ctx, `${r.st.bos.choch ? 'CHoCH!' : 'BOS'} ${r.st.bos.dir === 'up' ? '↑' : '↓'} ${fmt(r.st.bos.level)}`, x, y + 10, 30, '#e63946'); }
}

export function boardBacktest(ctx, w, h, assetId) {
  boardBg(ctx, w, h); const a = byId(assetId), s = market[assetId];
  H(ctx, `בדיקה היסטורית ועתידית · ${a.name}`, w - 40, 60, 40, '#e63946');
  if (!s || !s.k1h) { H(ctx, 'אין מקור', w / 2, h / 2, 40, '#888', 'center'); return; }
  const bts = s._bt; if (!bts) { H(ctx, 'מכונת הזמן מחשבת…', w / 2, h / 2, 36, '#888', 'center'); return; }
  let y = 120; const x = w - 40, cols = [x, x - 330, x - 430, x - 530, x - 630];
  ['אסטרטגיה', 'עסקאות', 'הצלחה', 'R ממוצע', 'PF'].forEach((t, i) => H(ctx, t, cols[i], y, 24, '#457b9d')); y += 12; hline(ctx, cols[4] - 70, x, y, '#457b9d', 2, 3); y += 38;
  for (const b of bts) { H(ctx, b.name, cols[0], y, 22); H(ctx, b.n, cols[1], y, 24); H(ctx, Math.round(b.win * 100) + '%', cols[2], y, 24); H(ctx, (b.avgR >= 0 ? '+' : '') + b.avgR.toFixed(2), cols[3], y, 24, b.avgR >= 0 ? '#2a9d8f' : '#e63946'); H(ctx, b.pf.toFixed(2), cols[4], y, 24); y += 44; }
  // עקומות הון
  const gx = 40, gy = y + 20, gw = w * 0.5 - 60, gh = h - gy - 40; H(ctx, 'עקומות הון (R)', gx + gw, gy - 4, 24, '#457b9d');
  const all = bts.flatMap(b => b.curve), mx = Math.max(1, ...all), mn = Math.min(-1, ...all), cl = ['#e63946', '#2a9d8f', '#1d3557', '#f4a261'];
  hline(ctx, gx, gx + gw, gy + 10 + (mx / (mx - mn)) * (gh - 10), '#aaa', 1.5, 8);
  bts.forEach((b, j) => marker(ctx, b.curve.map((v, i) => [gx + i / Math.max(1, b.curve.length - 1) * gw, gy + 10 + (mx - v) / (mx - mn) * (gh - 10)]), cl[j], 3, j + 20));
  // קונוס עתידי
  const an = s._an; const fx = w * 0.5 + 20, fw = w * 0.5 - 60;
  H(ctx, 'מה קרה אחרי מצבים דומים (24 שעות)', fx + fw, gy - 4, 24, '#457b9d');
  if (an) {
    chart(ctx, fx, gy + 10, fw, gh - 10, s.k1h, { board: true, bars: 30, cone: an, future: true, mas: false });
    H(ctx, `${an.n} אנלוגים · ${Math.round(an.up * 100)}% עלו · הערכה, לא הבטחה`, fx + fw, h - 14, 22, '#e63946');
  } else H(ctx, 'אין מספיק אנלוגים', fx + fw / 2, gy + gh / 2, 28, '#888', 'center');
}

export function boardScenarios(ctx, w, h, assetId, scen) {
  boardBg(ctx, w, h); const a = byId(assetId);
  H(ctx, `תרחישים · ${a.name} (הערכה היוריסטית)`, w - 40, 60, 40, '#e63946');
  if (!scen) { H(ctx, 'אין מקור', w / 2, h / 2, 40, '#888', 'center'); return; }
  scen.forEach((s, i) => {
    const y = 120 + i * ((h - 140) / 4), bw = (w - 420) * s.prob / 100;
    H(ctx, `${s.name} (${s.dir === 'long' ? 'לונג' : 'שורט'})`, w - 40, y + 30, 30, '#1d3557');
    ctx.fillStyle = s.dir === 'long' ? 'rgba(42,157,143,.35)' : 'rgba(230,57,70,.3)'; ctx.fillRect(w - 380 - bw, y + 6, bw, 34);
    marker(ctx, [[w - 380, y + 6], [w - 380 - bw, y + 6], [w - 380 - bw, y + 40], [w - 380, y + 40], [w - 380, y + 6]], s.dir === 'long' ? '#2a9d8f' : '#e63946', 3, i + 40);
    H(ctx, s.prob + '%', w - 390 - bw, y + 32, 28, '#1d3557', 'right');
    H(ctx, s.factors.map(f => `${f.t} (${f.w > 0 ? '+' : ''}${f.w})`).join(' · '), w - 40, y + 72, 19, '#457b9d');
  });
}

export function boardEvents(ctx, w, h) {
  boardBg(ctx, w, h); H(ctx, 'לוח אירועים ומאקרו', w - 40, 60, 42, '#e63946');
  if (!morning) { H(ctx, 'אין מקור (analyses.json לא נטען)', w / 2, h / 2, 32, '#888', 'center'); return; }
  let y = 120;
  for (const e of (morning.events || []).slice(0, 7)) {
    const d = new Date(e.t); H(ctx, d.toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric' }) + ' ' + d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }), w - 40, y, 24, e.imp === 'גבוה' ? '#e63946' : '#457b9d');
    ctx.save(); wrap(ctx, e.e, w - 260, y, w - 320, 28, { size: 22, color: '#1d3557', font: HAND, weight: 700, lines: 2 }); ctx.restore(); y += 70;
  }
  H(ctx, 'עודכן: ' + new Date(morning.updated).toLocaleString('he-IL'), 40, h - 20, 20, '#888', 'left');
}

export function boardLessons(ctx, w, h, facts) {
  boardBg(ctx, w, h); H(ctx, 'לקחים מהביצועים שלך', w - 40, 60, 42, '#e63946');
  let y = 120; for (const f of facts.slice(0, 8)) { y += 34 * wrap(ctx, '✎ ' + f.text, w - 40, y, w - 80, 34, { size: 25, color: '#1d3557', font: HAND, weight: 700, lines: 2 }) + 16; }
}

// לוח שעם עם פתקים (המודעות של המשתמש)
export function cork(ctx, w, h, list) {
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#b98b5a'); g.addColorStop(1, '#a67646'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const r = rng(5); for (let i = 0; i < 1800; i++) { ctx.fillStyle = `rgba(${r() > 0.5 ? '60,35,15' : '230,200,160'},${0.08 + r() * 0.1})`; ctx.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
  txt(ctx, 'לוח מודעות · הערות שלך לסוכנים', w - 30, 50, { size: 30, weight: 800, color: '#fff8e7' });
  const notes = list.length ? list : [{ text: 'לחץ על הלוח כדי להוסיף הערה. הסוכנים יקראו אותה ויתייחסו אליה בדיונים.' }];
  const cols = ['#e6d9a0', '#e6c8bb', '#c8e6c9', '#b3e5fc', '#f8bbd0'];
  notes.slice(0, 8).forEach((n, i) => {
    const cw = (w - 80) / 4, x = w - 30 - (i % 4 + 1) * cw, y = 80 + Math.floor(i / 4) * ((h - 100) / 2), rot = (r() - 0.5) * 0.08;
    ctx.save(); ctx.translate(x + cw / 2, y + 110); ctx.rotate(rot); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(-cw / 2 + 10, -100, cw - 20, 210); ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#d32f2f'; ctx.beginPath(); ctx.arc(0, -88, 9, 0, 7); ctx.fill();
    wrap(ctx, n.text, cw / 2 - 26, -54, cw - 56, 30, { size: 22, color: '#2b2b2b', font: HAND, weight: 700, lines: 5 });
    if (n.asset) txt(ctx, byId(n.asset) ? byId(n.asset).name : '', -cw / 2 + 26, 96, { size: 18, color: '#666', align: 'left', font: HAND });
    ctx.restore();
  });
}

// שלט מואר מעל דלת
export function sign(ctx, w, h, title, sub, color = T.acc) {
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, al(color, 0.55)); g.addColorStop(0.5, T.bg2); g.addColorStop(1, al(color, 0.35));
  ctx.fillStyle = T.bg0; ctx.fillRect(0, 0, w, h); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.shadowColor = color; ctx.shadowBlur = 18; txt(ctx, title, w / 2, h * 0.54, { size: h * 0.32, weight: 800, align: 'center', color: '#fff' }); ctx.shadowBlur = 0;
  ctx.fillStyle = color; ctx.fillRect(w * 0.5 - 60, h * 0.66, 120, 4);
  if (sub) txt(ctx, sub, w / 2, h * 0.88, { size: h * 0.14, align: 'center', color: '#d6def0' });
}

// מודעה/פוסטר
export function poster(ctx, w, h, title, lines, color = T.acc) {
  bg(ctx, w, h, color); const g = ctx.createLinearGradient(w, 0, 0, 120); g.addColorStop(0, al(color, 0.75)); g.addColorStop(1, al(color, 0.15));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, 112); ctx.fillStyle = color; ctx.fillRect(0, 108, w, 4);
  txt(ctx, title, w - 30, 74, { size: 42, weight: 800, color: '#fff' });
  let y = 160; for (const l of lines) { y += 34 * wrap(ctx, l, w - 30, y, w - 60, 34, { size: 23, color: '#d6def0', lines: 3 }) + 14; }
}

// תג שם מעל דמות
export function nameTag(ctx, w, h, ag) {
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = 'rgba(8,14,28,.82)'; rr(ctx, 4, 4, w - 8, h - 8, h / 2 - 4); ctx.fill();
  ctx.fillStyle = ag.color; ctx.beginPath(); ctx.arc(w - h / 2, h / 2, h * 0.26, 0, 7); ctx.fill();
  txt(ctx, ag.name, w - h - 6, h * 0.5, { size: h * 0.36, weight: 800, base: 'middle', color: '#fff' });
  txt(ctx, ag.role, 22, h * 0.5, { size: h * 0.26, base: 'middle', color: '#9aa6b6', align: 'left' });
}

// בועת דיבור
export function bubble(ctx, w, h, text, color) {
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,255,255,.96)'; rr(ctx, 6, 6, w - 12, h - 40, 26); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w / 2 - 22, h - 36); ctx.lineTo(w / 2, h - 6); ctx.lineTo(w / 2 + 22, h - 36); ctx.fill();
  ctx.fillStyle = color; ctx.fillRect(w - 18, 22, 6, h - 76);
  wrap(ctx, text, w - 32, 50, w - 64, 34, { size: 27, weight: 600, color: '#111a2e', lines: 3 });
}

export { wrap, bg, header, boardBg, H, rr, C as COLORS, age };
