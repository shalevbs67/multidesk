// פונקציות משותפות (לא סוכנים ולא קולות): ממוצעים, ATR, RSI, VWAP, יחס יעילות, נקודות תפנית, z-score.
// כל פונקציה טהורה ומקבלת רק נרות שכבר נסגרו. מחזירה null כשאין מספיק נתונים (warmup), לא ערך משוער.
export const closes = b => b.map(x => x.c);
export function sma(a, n) { if (a.length < n) return null; let s = 0; for (let i = a.length - n; i < a.length; i++) s += a[i]; return s / n; }
export function ema(a, n) { if (a.length < n) return null; const k = 2 / (n + 1); let e = sma(a.slice(0, n), n); for (let i = n; i < a.length; i++) e = a[i] * k + e * (1 - k); return e; }
export function atr(b, n = 14) { if (b.length < n + 1) return null; let s = 0; for (let i = b.length - n; i < b.length; i++) { const x = b[i], p = b[i - 1].c; s += Math.max(x.h - x.l, Math.abs(x.h - p), Math.abs(x.l - p)); } return s / n; }
export function rsi(a, n = 14) { if (a.length < n + 1) return null; let g = 0, l = 0; for (let i = a.length - n; i < a.length; i++) { const d = a[i] - a[i - 1]; if (d > 0) g += d; else l -= d; } return l === 0 ? 100 : 100 - 100 / (1 + g / l); }
// יחס יעילות (Kaufman): תזוזה נטו חלקי סכום התזוזות. 1 = קו ישר, 0 = רעש
export function efficiency(a, n) { if (a.length < n + 1) return null; let path = 0; for (let i = a.length - n; i < a.length; i++) path += Math.abs(a[i] - a[i - 1]); return path ? Math.abs(a[a.length - 1] - a[a.length - 1 - n]) / path : 0; }
export function zscore(a, n) { if (a.length < n) return null; const w = a.slice(-n), m = w.reduce((s, x) => s + x, 0) / n, sd = Math.sqrt(w.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1)); return sd ? (a[a.length - 1] - m) / sd : null; }
// VWAP על נרות (מחיר טיפוסי × נפח). null כשאין נפח במקור
export function vwap(b) { let pv = 0, v = 0; for (const x of b) { pv += (x.h + x.l + x.c) / 3 * x.v; v += x.v; } return v > 0 ? pv / v : null; }
// נקודות תפנית (fractal): גבוה/נמוך מקומי עם k נרות מכל צד. רק נקודות שכבר "אושרו" (k נרות אחריהן סגורים)
export function swings(b, k = 2) {
  const hi = [], lo = [];
  for (let i = k; i < b.length - k; i++) {
    let H = true, L = true;
    for (let j = 1; j <= k; j++) { if (b[i].h <= b[i - j].h || b[i].h < b[i + j].h) H = false; if (b[i].l >= b[i - j].l || b[i].l > b[i + j].l) L = false; }
    if (H) hi.push({ i, t: b[i].t, p: b[i].h }); if (L) lo.push({ i, t: b[i].t, p: b[i].l });
  }
  return { hi, lo };
}
export const returns = a => a.slice(1).map((x, i) => Math.log(x / a[i]));
export function kurtosis(r) { const n = r.length; if (n < 20) return null; const m = r.reduce((s, x) => s + x, 0) / n, v = r.reduce((s, x) => s + (x - m) ** 2, 0) / n; return v ? r.reduce((s, x) => s + (x - m) ** 4, 0) / n / (v * v) - 3 : null; }
