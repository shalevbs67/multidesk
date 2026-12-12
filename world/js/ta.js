// מנוע ניתוח טכני של המתחם: אינדיקטורים, מבנה שוק, רמות, תרחישים, בדיקת עבר ואנלוגים היסטוריים.
// כל הפונקציות טהורות: מקבלות נרות {t,o,h,l,c,v} ומחזירות מספרים. אין כאן גישה לרשת או ל-DOM.

export const last = a => a[a.length - 1];
export const round = (x, d = 2) => (x == null || !isFinite(x)) ? null : +x.toFixed(d);

export function ema(src, n) {
  const k = 2 / (n + 1), out = new Array(src.length).fill(null);
  let e = null;
  for (let i = 0; i < src.length; i++) {
    const v = src[i];
    if (e == null) { if (i >= n - 1) { let s = 0; for (let j = i - n + 1; j <= i; j++) s += src[j]; e = s / n; } }
    else e = v * k + e * (1 - k);
    out[i] = e;
  }
  return out;
}

export function rsi(c, n = 14) {
  const out = new Array(c.length).fill(null);
  let g = 0, l = 0;
  for (let i = 1; i < c.length; i++) {
    const d = c[i] - c[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (i <= n) { g += up / n; l += dn / n; if (i === n) out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
    else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
  }
  return out;
}

export function atr(k, n = 14) {
  const out = new Array(k.length).fill(null);
  let a = null;
  for (let i = 1; i < k.length; i++) {
    const tr = Math.max(k[i].h - k[i].l, Math.abs(k[i].h - k[i - 1].c), Math.abs(k[i].l - k[i - 1].c));
    a = a == null ? tr : (a * (n - 1) + tr) / n;
    if (i >= n) out[i] = a;
  }
  return out;
}

export function macd(c) {
  const f = ema(c, 12), s = ema(c, 26), m = c.map((_, i) => f[i] != null && s[i] != null ? f[i] - s[i] : null);
  const firstI = m.findIndex(x => x != null), sig = new Array(c.length).fill(null);
  if (firstI >= 0) { const e = ema(m.slice(firstI), 9); e.forEach((v, j) => sig[firstI + j] = v); }
  return { m, sig, hist: m.map((v, i) => v != null && sig[i] != null ? v - sig[i] : null) };
}

// VWAP מצטבר מתחילת יום UTC
export function vwap(k) {
  const out = []; let pv = 0, vv = 0, day = -1;
  for (const x of k) {
    const d = Math.floor(x.t / 864e5);
    if (d !== day) { day = d; pv = 0; vv = 0; }
    const tp = (x.h + x.l + x.c) / 3, v = x.v || 1;
    pv += tp * v; vv += v; out.push(pv / vv);
  }
  return out;
}

// נקודות קיצון (פרקטל): גבוה/נמוך שאין גבוה ממנו w נרות לכל צד
export function swings(k, w = 3) {
  const highs = [], lows = [];
  for (let i = w; i < k.length - w; i++) {
    let hi = true, lo = true;
    for (let j = i - w; j <= i + w; j++) { if (j === i) continue; if (k[j].h >= k[i].h) hi = false; if (k[j].l <= k[i].l) lo = false; }
    if (hi) highs.push({ i, p: k[i].h, t: k[i].t });
    if (lo) lows.push({ i, p: k[i].l, t: k[i].t });
  }
  return { highs, lows };
}

// מבנה שוק: תוויות HH/HL/LH/LL, שבירת מבנה (BOS) ושינוי אופי (CHoCH)
export function structure(k, w = 3) {
  const { highs, lows } = swings(k, w), pts = [...highs.map(x => ({ ...x, kind: 'H' })), ...lows.map(x => ({ ...x, kind: 'L' }))].sort((a, b) => a.i - b.i);
  let pH = null, pL = null;
  for (const p of pts) {
    if (p.kind === 'H') { p.lab = pH == null ? 'H' : (p.p > pH.p ? 'HH' : 'LH'); pH = p; }
    else { p.lab = pL == null ? 'L' : (p.p > pL.p ? 'HL' : 'LL'); pL = p; }
  }
  const recent = pts.slice(-6), up = recent.filter(p => p.lab === 'HH' || p.lab === 'HL').length, dn = recent.filter(p => p.lab === 'LH' || p.lab === 'LL').length;
  const bias = up - dn >= 2 ? 'up' : dn - up >= 2 ? 'down' : 'range';
  // BOS אחרון: סגירה מעל השיא/מתחת לשפל האחרון שקדם לה
  let bos = null;
  const lastH = highs[highs.length - 1], lastL = lows[lows.length - 1], c = last(k).c;
  if (lastH && c > lastH.p) bos = { dir: 'up', level: lastH.p, choch: bias === 'down' };
  else if (lastL && c < lastL.p) bos = { dir: 'down', level: lastL.p, choch: bias === 'up' };
  else {
    for (let i = k.length - 1; i > k.length - 40 && i > 0; i--) {
      const hBefore = highs.filter(h => h.i < i - 1).pop(), lBefore = lows.filter(l => l.i < i - 1).pop();
      if (hBefore && k[i].c > hBefore.p && k[i - 1].c <= hBefore.p) { bos = { dir: 'up', level: hBefore.p, ago: k.length - 1 - i, choch: false }; break; }
      if (lBefore && k[i].c < lBefore.p && k[i - 1].c >= lBefore.p) { bos = { dir: 'down', level: lBefore.p, ago: k.length - 1 - i, choch: false }; break; }
    }
  }
  return { pts, bias, bos, highs, lows };
}

// פערי ערך הוגן (FVG) שעוד לא נסגרו
export function fvgs(k, look = 120) {
  const out = [], s = Math.max(2, k.length - look);
  for (let i = s; i < k.length; i++) {
    const a = k[i - 2], c = k[i];
    if (c.l > a.h) out.push({ dir: 'up', top: c.l, bot: a.h, i });
    if (c.h < a.l) out.push({ dir: 'down', top: a.l, bot: c.h, i });
  }
  return out.filter(g => { for (let j = g.i + 1; j < k.length; j++) { if (g.dir === 'up' && k[j].l <= g.bot) return false; if (g.dir === 'down' && k[j].h >= g.top) return false; } return true; }).slice(-6);
}

// אזורי נזילות: שיאים/שפלים שווים (בטווח 0.15 ATR)
export function liquidity(k, a) {
  const { highs, lows } = swings(k, 2), tol = (a || 1) * 0.15, out = [];
  const grp = (arr, side) => {
    const used = new Set();
    for (let i = 0; i < arr.length; i++) {
      if (used.has(i)) continue;
      const g = [arr[i]];
      for (let j = i + 1; j < arr.length; j++) if (!used.has(j) && Math.abs(arr[j].p - arr[i].p) <= tol) { g.push(arr[j]); used.add(j); }
      if (g.length >= 2) out.push({ side, p: g.reduce((s, x) => s + x.p, 0) / g.length, n: g.length });
    }
  };
  grp(highs.slice(-30), 'buy'); grp(lows.slice(-30), 'sell');
  return out;
}

// תמיכות והתנגדויות מאשכולות של נקודות קיצון
export function levels(k, a) {
  const { highs, lows } = swings(k, 3), all = [...highs, ...lows].map(x => x.p).sort((x, y) => x - y), tol = (a || 1) * 0.5, cl = [];
  for (const p of all) { const c = cl.find(c => Math.abs(c.p - p) <= tol); if (c) { c.p = (c.p * c.n + p) / (c.n + 1); c.n++; } else cl.push({ p, n: 1 }); }
  const price = last(k).c;
  const res = cl.filter(c => c.p > price).sort((x, y) => x.p - y.p).slice(0, 4);
  const sup = cl.filter(c => c.p <= price).sort((x, y) => y.p - x.p).slice(0, 4);
  return { res, sup };
}

// פיבונאצ'י מהתנועה המשמעותית האחרונה
export function fib(k, look = 150) {
  const s = k.slice(-look);
  let hi = -Infinity, lo = Infinity, hiI = 0, loI = 0;
  s.forEach((x, i) => { if (x.h > hi) { hi = x.h; hiI = i; } if (x.l < lo) { lo = x.l; loI = i; } });
  const down = hiI < loI; // תנועה אחרונה יורדת => מודדים תיקון למעלה
  const lv = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1].map(r => ({ r, p: down ? lo + (hi - lo) * r : hi - (hi - lo) * r }));
  return { hi, lo, down, lv };
}

export function psychStep(p) { const m = Math.pow(10, Math.floor(Math.log10(p))); return p / m >= 5 ? m / 2 : m / 4; }
export function psych(p) { const st = psychStep(p), b = Math.floor(p / st) * st; return [b - st, b, b + st, b + 2 * st].filter(x => x > 0); }

// גבוה/נמוך של היום הקודם ושל השבוע הקודם (UTC)
export function prevHL(k) {
  const byDay = new Map();
  for (const x of k) { const d = Math.floor(x.t / 864e5); const o = byDay.get(d) || { h: -Infinity, l: Infinity, d }; o.h = Math.max(o.h, x.h); o.l = Math.min(o.l, x.l); byDay.set(d, o); }
  const days = [...byDay.values()].sort((a, b) => a.d - b.d), today = last(days), prev = days[days.length - 2];
  const wk = d => Math.floor((d + 3) / 7), tw = wk(today.d), pw = days.filter(x => wk(x.d) === tw - 1);
  return {
    pdh: prev ? prev.h : null, pdl: prev ? prev.l : null,
    pwh: pw.length ? Math.max(...pw.map(x => x.h)) : null, pwl: pw.length ? Math.min(...pw.map(x => x.l)) : null,
  };
}

// צבירת נרות לטווח גבוה יותר (למשל 5 דק' -> שעה)
export function aggregate(k, ms) {
  const out = [];
  for (const x of k) {
    const b = Math.floor(x.t / ms) * ms, o = last(out);
    if (o && o.t === b) { o.h = Math.max(o.h, x.h); o.l = Math.min(o.l, x.l); o.c = x.c; o.v += x.v || 0; }
    else out.push({ t: b, o: x.o, h: x.h, l: x.l, c: x.c, v: x.v || 0 });
  }
  return out;
}

// ניתוח מלא של סדרה אחת
export function analyze(k) {
  if (!k || k.length < 30) return null;
  const c = k.map(x => x.c), A = atr(k), a = last(A) || (last(k).h - last(k).l), price = last(c);
  const e7 = ema(c, 7), e13 = ema(c, 13), e50 = ema(c, 50), e200 = ema(c, 200), R = rsi(c), M = macd(c), V = vwap(k);
  const st = structure(k), lv = levels(k, a), fb = fib(k), liq = liquidity(k, a), gaps = fvgs(k), ph = prevHL(k);
  const ma = { e7: last(e7), e13: last(e13), e50: last(e50), e200: last(e200) };
  const stackUp = ma.e7 > ma.e13 && ma.e13 > ma.e50 && (ma.e200 == null || ma.e50 > ma.e200);
  const stackDn = ma.e7 < ma.e13 && ma.e13 < ma.e50 && (ma.e200 == null || ma.e50 < ma.e200);
  const slope50 = e50[e50.length - 1] != null && e50[e50.length - 11] != null ? (e50[e50.length - 1] - e50[e50.length - 11]) / a : 0;
  const trend = (stackUp || (price > ma.e50 && slope50 > 0.3)) ? 'up' : (stackDn || (price < ma.e50 && slope50 < -0.3)) ? 'down' : 'range';
  const stretch = ma.e50 ? (price - ma.e50) / a : 0;
  const ch = (price - c[Math.max(0, c.length - 25)]) / c[Math.max(0, c.length - 25)] * 100;
  const avgAtr = A.filter(x => x != null).slice(-100).reduce((s, x, _, arr) => s + x / arr.length, 0);
  return {
    price, atr: a, atrRatio: avgAtr ? a / avgAtr : 1, rsi: last(R), macdH: last(M.hist), macdPrev: M.hist[M.hist.length - 2],
    vwap: last(V), ma, stackUp, stackDn, slope50, trend, stretch, ch,
    st, lv, fb, liq, gaps, ph, psych: psych(price), series: { c, e7, e13, e50, e200, V, R },
  };
}

// תוכנית עסקה: כניסה, סטופ, 3 יעדים (1.5R / 2.5R / 4R), עם עיגון לרמות
export function plan(rep, dir) {
  const p = rep.price, a = rep.atr, long = dir === 'long';
  const anchor = long ? (rep.lv.sup[0] && rep.lv.sup[0].p > p - 2.5 * a ? rep.lv.sup[0].p : p - 1.5 * a) : (rep.lv.res[0] && rep.lv.res[0].p < p + 2.5 * a ? rep.lv.res[0].p : p + 1.5 * a);
  let stop = long ? anchor - 0.35 * a : anchor + 0.35 * a;
  if (Math.abs(p - stop) < 0.8 * a) stop = long ? p - 0.8 * a : p + 0.8 * a;
  const r = Math.abs(p - stop), s = long ? 1 : -1;
  const tps = [1.5, 2.5, 4].map(m => p + s * m * r);
  const obstacle = long ? rep.lv.res.find(x => x.p > p && x.p < tps[0]) : rep.lv.sup.find(x => x.p < p && x.p > tps[0]);
  return { dir, entry: p, stop, tps, r, rAtr: r / a, obstacle: obstacle ? obstacle.p : null };
}

// תרחישים: הסתברות יחסית מהיוריסטיקה (הערכה, לא סטטיסטיקה). כל גורם גלוי.
export function scenarios(rep) {
  const t = rep.trend, r = rep.rsi || 50, res = rep.lv.res[0], sup = rep.lv.sup[0], out = [];
  const add = (key, name, dir, factors, desc) => { const w = Math.max(5, factors.reduce((s, f) => s + f.w, 20)); out.push({ key, name, dir, w, factors, desc }); };
  add('cont', 'המשך מגמה', t === 'down' ? 'short' : 'long', [
    { t: 'מגמה ' + (t === 'up' ? 'עולה' : t === 'down' ? 'יורדת' : 'לא ברורה'), w: t === 'range' ? -10 : 18 },
    { t: 'סידור ממוצעים ' + (rep.stackUp || rep.stackDn ? 'מלא' : 'חלקי'), w: rep.stackUp || rep.stackDn ? 10 : 0 },
    { t: 'מתיחה מ-EMA50: ' + rep.stretch.toFixed(1) + ' ATR', w: Math.abs(rep.stretch) > 3 ? -12 : 4 },
  ], 'המחיר ממשיך בכיוון הנוכחי אחרי תיקון קצר');
  add('brk', 'פריצת התנגדות', 'long', [
    { t: res ? 'התנגדות קרובה ' + fmt(res.p) + ' (' + res.n + ' נגיעות)' : 'אין התנגדות קרובה', w: res && (res.p - rep.price) < 1.2 * rep.atr ? 12 : 0 },
    { t: 'RSI ' + r.toFixed(0), w: r > 55 && r < 70 ? 8 : r >= 70 ? -6 : -4 },
    { t: 'MACD ' + (rep.macdH > 0 ? 'חיובי' : 'שלילי'), w: rep.macdH > 0 ? 6 : -4 },
  ], 'סגירה מעל ההתנגדות ופתיחת מקום ליעד הבא');
  add('rej', 'דחייה מרמה', t === 'up' ? 'short' : 'long', [
    { t: 'RSI קיצוני', w: r > 70 || r < 30 ? 14 : 0 },
    { t: 'מתיחה מהממוצע', w: Math.abs(rep.stretch) > 2.5 ? 10 : 0 },
    { t: 'רמה קרובה', w: (res && res.p - rep.price < 0.6 * rep.atr) || (sup && rep.price - sup.p < 0.6 * rep.atr) ? 8 : 0 },
  ], 'המחיר נוגע ברמה ונהדף ממנה');
  add('rev', 'היפוך', t === 'up' ? 'short' : 'long', [
    { t: rep.st.bos && rep.st.bos.choch ? 'CHoCH: שינוי אופי במבנה' : 'אין שינוי אופי במבנה', w: rep.st.bos && rep.st.bos.choch ? 18 : -6 },
    { t: 'סטייה במומנטום', w: rep.macdH != null && rep.macdPrev != null && Math.sign(rep.macdH) !== Math.sign(rep.macdPrev) ? 8 : 0 },
  ], 'שבירת המבנה האחרון והתחלת מגמה הפוכה');
  const tot = out.reduce((s, x) => s + x.w, 0);
  out.forEach(x => x.prob = Math.round(x.w / tot * 100));
  return out.sort((a, b) => b.prob - a.prob);
}

// בדיקת עבר פשוטה לארבע אסטרטגיות. עסקה: סטופ 1.2 ATR, יעד 2R, יציאה בזמן אחרי 40 נרות.
export const STRATS = [
  { id: 'emaX', name: 'חציית EMA 7/13 בכיוון EMA50' },
  { id: 'pull', name: 'משיכה ל-EMA50 במגמה' },
  { id: 'rsiR', name: 'RSI קיצון וחזרה' },
  { id: 'brk', name: 'פריצת שיא 20 נרות' },
];
export function backtest(k, id, costR = 0.05) {
  const c = k.map(x => x.c), e7 = ema(c, 7), e13 = ema(c, 13), e50 = ema(c, 50), R = rsi(c), A = atr(k), trades = [];
  let i = 60;
  while (i < k.length - 2) {
    let dir = null;
    if (e50[i] == null || A[i] == null) { i++; continue; }
    if (id === 'emaX') { if (e7[i] > e13[i] && e7[i - 1] <= e13[i - 1] && c[i] > e50[i]) dir = 1; if (e7[i] < e13[i] && e7[i - 1] >= e13[i - 1] && c[i] < e50[i]) dir = -1; }
    if (id === 'pull') { const up = e13[i] > e50[i] && e50[i] > e50[i - 10], dn = e13[i] < e50[i] && e50[i] < e50[i - 10]; if (up && k[i].l <= e50[i] && c[i] > e50[i]) dir = 1; if (dn && k[i].h >= e50[i] && c[i] < e50[i]) dir = -1; }
    if (id === 'rsiR') { if (R[i - 1] < 30 && R[i] >= 30) dir = 1; if (R[i - 1] > 70 && R[i] <= 70) dir = -1; }
    if (id === 'brk') { let hh = -Infinity, ll = Infinity; for (let j = i - 20; j < i; j++) { hh = Math.max(hh, k[j].h); ll = Math.min(ll, k[j].l); } if (c[i] > hh) dir = 1; if (c[i] < ll) dir = -1; }
    if (!dir) { i++; continue; }
    const en = c[i], risk = 1.2 * A[i], sl = en - dir * risk, tp = en + dir * 2 * risk;
    let res = null, j = i + 1;
    for (; j < Math.min(k.length, i + 40); j++) {
      if (dir > 0 ? k[j].l <= sl : k[j].h >= sl) { res = -1; break; }
      if (dir > 0 ? k[j].h >= tp : k[j].l <= tp) { res = 2; break; }
    }
    if (res == null) { j = Math.min(k.length - 1, j); res = (c[j] - en) * dir / risk; }
    trades.push({ i, t: k[i].t, dir, r: res - costR });
    i = j + 1;
  }
  let eq = 0, peak = 0, dd = 0; const curve = [0];
  for (const t of trades) { eq += t.r; peak = Math.max(peak, eq); dd = Math.min(dd, eq - peak); curve.push(eq); }
  const wins = trades.filter(t => t.r > 0), loss = trades.filter(t => t.r <= 0);
  const gw = wins.reduce((s, t) => s + t.r, 0), gl = -loss.reduce((s, t) => s + t.r, 0);
  return { id, n: trades.length, win: trades.length ? wins.length / trades.length : 0, avgR: trades.length ? eq / trades.length : 0, pf: gl ? gw / gl : (gw ? 9.99 : 0), total: eq, dd, curve, trades };
}

// אנלוגים היסטוריים: מצבים דומים בעבר (מגמה, RSI, מתיחה) ומה קרה אחריהם. מחזיר "קונוס" אחוזונים.
export function analogs(k, horizon = 24) {
  const c = k.map(x => x.c), R = rsi(c), A = atr(k), e50 = ema(c, 50), n = k.length - 1;
  if (R[n] == null || e50[n] == null || !A[n]) return null;
  const feat = i => [R[i] / 100, Math.max(-4, Math.min(4, (c[i] - e50[i]) / A[i])) / 4, Math.max(-3, Math.min(3, (e50[i] - e50[i - 10]) / A[i])) / 3];
  const f0 = feat(n), cand = [];
  for (let i = 60; i < n - horizon; i++) {
    if (R[i] == null || e50[i - 10] == null || !A[i]) continue;
    const f = feat(i), d = Math.hypot(f[0] - f0[0], f[1] - f0[1], f[2] - f0[2]);
    cand.push({ i, d });
  }
  cand.sort((a, b) => a.d - b.d);
  const pick = []; for (const x of cand) { if (pick.every(p => Math.abs(p.i - x.i) > horizon / 2)) pick.push(x); if (pick.length >= 25) break; }
  if (pick.length < 5) return null;
  const paths = pick.map(p => { const out = []; for (let h = 0; h <= horizon; h++) out.push((c[p.i + h] - c[p.i]) / A[p.i]); return out; });
  const pct = (arr, q) => { const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))]; };
  const cone = []; for (let h = 0; h <= horizon; h++) { const col = paths.map(p => p[h]); cone.push({ p10: pct(col, 0.1), p50: pct(col, 0.5), p90: pct(col, 0.9) }); }
  const endR = paths.map(p => p[horizon]), up = endR.filter(x => x > 0).length / endR.length;
  return { n: pick.length, horizon, cone, up, med: pct(endR, 0.5), atr: A[n], price: c[n], sim: 1 - pick[pick.length - 1].d, paths: paths.slice(0, 12), when: pick.slice(0, 5).map(p => k[p.i].t) };
}

export function fmt(p) {
  if (p == null || !isFinite(p)) return '—';
  const d = p >= 1000 ? 0 : p >= 100 ? 1 : p >= 10 ? 2 : 4;
  return p.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}
