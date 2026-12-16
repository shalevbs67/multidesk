// נרות: טעינה, ניקוי, אגרגציה ובדיקת איכות. טהור, בלי DOM. רץ גם ב-Node.
// עקרונות: חותמת זמן = פתיחת הנר ב-UTC (מילישניות). נר נחשב סגור רק כשזמן הסגירה (t + tf) עבר.
// אין השלמת נרות חסרים ואין ממוצעים: מה שלא נמדד מסומן חסר.

export const MIN = 60000;
export const TF = { M5: 5 * MIN, M15: 15 * MIN, H1: 60 * MIN, H4: 240 * MIN, D1: 1440 * MIN };
export const TF_NAMES = Object.keys(TF);

// הנכסים. file = קובץ ב-data/history (ארכיון מאוחד) וב-data/market (המשיכה האחרונה)
export const ASSETS = [
  { id: 'XAU', name: 'זהב', file: 'GC_F.json', kind: 'future' },
  { id: 'XAG', name: 'כסף', file: 'SI_F.json', kind: 'future' },
  { id: 'BTC', name: 'ביטקוין', file: 'BTC_USD.json', kind: 'crypto' },
  { id: 'ETH', name: 'את׳ריום', file: 'ETH_USD.json', kind: 'crypto' },
  { id: 'NQ', name: 'נאסד״ק 100', file: '_NDX.json', kind: 'index' },
  { id: 'SPX', name: 'S&P 500', file: '_GSPC.json', kind: 'index' },
  { id: 'OIL', name: 'נפט WTI', file: 'CL_F.json', kind: 'future' },
  { id: 'EUR', name: 'יורו/דולר', file: 'EURUSD_X.json', kind: 'fx' },
  { id: 'ILS', name: 'דולר/שקל', file: 'ILS_X.json', kind: 'fx' },
];
export const assetById = id => ASSETS.find(a => a.id === id);

// מבנה עמודות (t,o,h,l,c,v) → רשימת נרות + דוח ניקוי
export function fromColumns(d, tf = TF.M5) {
  const out = [], rep = { input: 0, misaligned: 0, invalid: 0, duplicates: 0, conflicts: 0, unsorted: 0 };
  const n = Array.isArray(d?.t) ? d.t.length : 0; rep.input = n;
  const seen = new Map(); let prevT = -Infinity;
  for (let i = 0; i < n; i++) {
    const t = +d.t[i], o = +d.o[i], h = +d.h[i], l = +d.l[i], c = +d.c[i], v = +(d.v?.[i] ?? 0) || 0;
    if (!Number.isFinite(t) || t % tf !== 0) { rep.misaligned++; continue; }
    if (![o, h, l, c].every(x => Number.isFinite(x) && x > 0) || h < Math.max(o, c) || l > Math.min(o, c)) { rep.invalid++; continue; }
    if (t < prevT) rep.unsorted++;
    prevT = Math.max(prevT, t);
    const bar = { t, o, h, l, c, v };
    if (seen.has(t)) { const a = seen.get(t); if (a.o !== o || a.h !== h || a.l !== l || a.c !== c) rep.conflicts++; else rep.duplicates++; seen.set(t, bar); continue; }
    seen.set(t, bar);
  }
  for (const b of [...seen.values()].sort((a, b) => a.t - b.t)) out.push(b);
  return { bars: out, report: rep };
}

// פערים בסדרה: כמה מרווחים גדולים מטווח הנר, ומה הארוך ביותר
export function gaps(bars, tf) {
  let n = 0, longest = 0, session = 0;
  for (let i = 1; i < bars.length; i++) { const g = bars[i].t - bars[i - 1].t; if (g > tf) { n++; longest = Math.max(longest, g); if (g >= 6 * 60 * MIN) session++; } }
  return { n, longest, session };
}

// אגרגציה מנרות קצרים לארוכים. קבוצה נכללת רק אם כל הנרות הקצרים שלה קיימים (M15 = שלושה נרות 5 דקות בדיוק).
// לעולם לא מנר ארוך לקצר.
export function aggregate(bars, fromTf, toTf) {
  if (toTf < fromTf || toTf % fromTf) throw new Error('אגרגציה רק לטווח ארוך יותר שמתחלק בטווח המקור');
  if (toTf === fromTf) return { bars: bars.slice(), incomplete: 0 };
  const need = toTf / fromTf, groups = new Map();
  for (const b of bars) { const k = Math.floor(b.t / toTf) * toTf; (groups.get(k) || groups.set(k, []).get(k)).push(b); }
  const out = []; let incomplete = 0;
  for (const [k, g] of [...groups.entries()].sort((a, b) => a[0] - b[0])) {
    if (g.length !== need) { incomplete++; continue; }
    out.push({ t: k, o: g[0].o, h: Math.max(...g.map(x => x.h)), l: Math.min(...g.map(x => x.l)), c: g[g.length - 1].c, v: g.reduce((a, x) => a + x.v, 0) });
  }
  return { bars: out, incomplete };
}

// רק נרות שנסגרו עד הזמן הנתון (סגירה = t + tf <= cutoff)
export const closedBy = (bars, tf, cutoff) => { let lo = 0, hi = bars.length; while (lo < hi) { const m = (lo + hi) >> 1; if (bars[m].t + tf <= cutoff) lo = m + 1; else hi = m; } return bars.slice(0, lo); };

// סדרה מלאה לנכס: נרות 5 דקות נקיים + אגרגציות. מחזיר גם דוח איכות
export function buildSeries(raw, meta = {}) {
  const { bars, report } = fromColumns(raw, TF.M5);
  const series = { M5: bars }, quality = { clean: report, gaps: { M5: gaps(bars, TF.M5) }, incomplete: {}, source: meta.source || raw?.source || null, fetchedAt: raw?.at ?? raw?.built ?? null };
  for (const k of ['M15', 'H1', 'H4', 'D1']) { const a = aggregate(bars, TF.M5, TF[k]); series[k] = a.bars; quality.incomplete[k] = a.incomplete; quality.gaps[k] = gaps(a.bars, TF[k]); }
  return { series, quality, first: bars[0]?.t ?? null, last: bars.length ? bars[bars.length - 1].t + TF.M5 : null };
}

// ציון איכות 0..100 לסדרה בזמן נתון: עדכניות, פערים, תיקונים. הסבר לכל הורדה
export function qualityScore(q, lastClose, now) {
  const why = []; let s = 100;
  if (lastClose == null) return { score: 0, why: ['אין נרות'] };
  const ageH = (now - lastClose) / 3600000;
  if (ageH > 72) { s -= 50; why.push(`הנר האחרון לפני ${ageH.toFixed(0)} שעות`); } else if (ageH > 6) { s -= 20; why.push(`הנר האחרון לפני ${ageH.toFixed(1)} שעות`); }
  const c = q.clean || {};
  if (c.conflicts) { s -= Math.min(15, c.conflicts); why.push(`${c.conflicts} נרות עם ערכים סותרים`); }
  if (c.invalid) { s -= Math.min(15, c.invalid); why.push(`${c.invalid} נרות לא תקינים הוסרו`); }
  if (c.misaligned) { s -= Math.min(10, c.misaligned); why.push(`${c.misaligned} נרות מחוץ לרשת הזמן הוסרו`); }
  const g = q.gaps?.M5; if (g && g.n - g.session > 20) { s -= 10; why.push(`${g.n - g.session} פערים קצרים בנרות 5 דקות`); }
  return { score: Math.max(0, s), why };
}
