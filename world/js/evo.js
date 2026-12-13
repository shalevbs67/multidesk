// מעבדת האבולוציה: אסטרטגיות שמשתפרות דור אחרי דור.
// כל גרסה נבדקת על תקופת אימון (65% הראשונים) ואז על תקופה שלא ראתה (35% האחרונים).
// "מוכחת" רק אם גם מחוץ למדגם יש רווח ויש מספיק עסקאות. אחרת: "לא מוכחת" או "התאמת-יתר".
import { ema, rsi, atr } from './ta.js';
import { market } from './data.js';

export const FAMS = {
  emaX: { name: 'חציית ממוצעים', a: [3, 30], b: [8, 90], desc: g => `EMA ${g.a}/${g.b}` },
  pull: { name: 'משיכה לממוצע במגמה', a: [10, 120], b: [5, 30], desc: g => `משיכה ל-EMA${g.a}, שיפוע ${g.b} נרות` },
  rsiR: { name: 'RSI קיצון וחזרה', a: [5, 24], b: [15, 38], desc: g => `RSI${g.a} סף ${g.b}/${100 - g.b}` },
  brk: { name: 'פריצת טווח', a: [8, 80], b: [0, 1], desc: g => `פריצת שיא/שפל ${g.a} נרות` },
};
const PARAMS = { a: 1, b: 1, stop: 0.1, tgt: 0.1, hold: 5 }, LIM = { stop: [0.6, 3], tgt: [0.8, 5], hold: [8, 120] };
const cache = new Map();
const ind = (k, key, f) => { const kk = k.length + '|' + k[k.length - 1].t + '|' + key; if (!cache.has(kk)) { if (cache.size > 400) cache.clear(); cache.set(kk, f()); } return cache.get(kk); };

export function backtestG(k, g, from, to, costR = 0.05) {
  const c = k.map(x => x.c), A = ind(k, 'atr', () => atr(k)), out = [];
  let ea, eb, R;
  if (g.fam === 'emaX') { ea = ind(k, 'e' + g.a, () => ema(c, g.a)); eb = ind(k, 'e' + g.b, () => ema(c, g.b)); }
  if (g.fam === 'pull') { ea = ind(k, 'e' + g.a, () => ema(c, g.a)); }
  if (g.fam === 'rsiR') R = ind(k, 'r' + g.a, () => rsi(c, g.a));
  let i = Math.max(from, 60);
  while (i < to - 1) {
    let d = 0; if (A[i] == null) { i++; continue; }
    if (g.fam === 'emaX' && ea[i] != null && eb[i] != null && ea[i - 1] != null) { if (ea[i] > eb[i] && ea[i - 1] <= eb[i - 1]) d = 1; if (ea[i] < eb[i] && ea[i - 1] >= eb[i - 1]) d = -1; }
    if (g.fam === 'pull' && ea[i] != null && ea[i - g.b] != null) { const up = ea[i] > ea[i - g.b], dn = ea[i] < ea[i - g.b]; if (up && k[i].l <= ea[i] && c[i] > ea[i]) d = 1; if (dn && k[i].h >= ea[i] && c[i] < ea[i]) d = -1; }
    if (g.fam === 'rsiR' && R[i] != null && R[i - 1] != null) { if (R[i - 1] < g.b && R[i] >= g.b) d = 1; if (R[i - 1] > 100 - g.b && R[i] <= 100 - g.b) d = -1; }
    if (g.fam === 'brk') { let hh = -Infinity, ll = Infinity; for (let j = Math.max(0, i - g.a); j < i; j++) { hh = Math.max(hh, k[j].h); ll = Math.min(ll, k[j].l); } if (c[i] > hh) d = 1; if (c[i] < ll) d = -1; }
    if (!d) { i++; continue; }
    const en = c[i], risk = g.stop * A[i], sl = en - d * risk, tp = en + d * g.tgt * risk;
    let res = null, j = i + 1;
    for (; j < Math.min(to, i + g.hold); j++) { if (d > 0 ? k[j].l <= sl : k[j].h >= sl) { res = -1; break; } if (d > 0 ? k[j].h >= tp : k[j].l <= tp) { res = g.tgt; break; } }
    if (res == null) { j = Math.min(to - 1, j); res = (c[j] - en) * d / risk; }
    out.push(res - costR); i = j + 1;
  }
  const n = out.length, sum = out.reduce((s, x) => s + x, 0), w = out.filter(x => x > 0), gl = -out.filter(x => x <= 0).reduce((s, x) => s + x, 0);
  let eq = 0, pk = 0, dd = 0; const curve = [0]; for (const x of out) { eq += x; pk = Math.max(pk, eq); dd = Math.min(dd, eq - pk); curve.push(eq); }
  return { n, win: n ? w.length / n : 0, avgR: n ? sum / n : 0, pf: gl ? w.reduce((s, x) => s + x, 0) / gl : (w.length ? 9.99 : 0), total: sum, dd, curve };
}
const fit = r => r.n < 8 ? -9 : r.avgR * Math.sqrt(r.n);

const ST = {};
export const evoState = id => ST[id] || (ST[id] = { pop: [], hall: [], gen: 0, log: [], seq: 0 });
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, [a, b]) => Math.max(a, Math.min(b, x));
function evalCand(k, cd) {
  const cut = Math.floor(k.length * 0.65);
  cd.train = backtestG(k, cd.g, 60, cut); cd.test = backtestG(k, cd.g, cut, k.length);
  cd.fit = fit(cd.train);
  cd.proven = cd.test.n >= 10 && cd.test.avgR > 0.05 && cd.train.avgR > 0;
  cd.overfit = cd.train.avgR > 0.15 && cd.test.n >= 5 && cd.test.avgR < 0;
  return cd;
}
export function describe(g) { return `${FAMS[g.fam].name}: ${FAMS[g.fam].desc(g)}, סטופ ${g.stop.toFixed(1)} ATR, יעד ${g.tgt.toFixed(1)}R, עד ${g.hold} נרות`; }

// צעד אבולוציה אחד: זרע, מוטציה או הכלאה
export function evoStep(id) {
  const s = market[id]; if (!s || !s.k1h || s.k1h.length < 200 || s.hist) return null;
  const S = evoState(id), k = s.k1h;
  let child, how;
  if (S.pop.length < 4) {
    const fam = Object.keys(FAMS)[S.pop.length], F = FAMS[fam];
    child = { g: { fam, a: Math.round((F.a[0] + F.a[1]) / 3), b: fam === 'emaX' ? 26 : fam === 'pull' ? 10 : fam === 'rsiR' ? 30 : 0, stop: 1.2, tgt: 2, hold: 40 }, parent: null };
    how = 'זרע: ' + F.name;
  } else {
    const top = [...S.pop].sort((x, y) => y.fit - x.fit).slice(0, 8), par = top[Math.floor(Math.random() * Math.min(top.length, 4))];
    const g = { ...par.g };
    if (Math.random() < 0.15) {
      const mate = top.find(x => x !== par && x.g.fam === par.g.fam);
      if (mate) { for (const p of ['stop', 'tgt', 'hold']) if (Math.random() < 0.5) g[p] = mate.g[p]; how = `הכלאה של #${par.id} עם #${mate.id}`; }
    }
    if (!how) {
      const keys = ['a', 'b', 'stop', 'tgt', 'hold'].filter(p => !(g.fam === 'brk' && p === 'b')), p = keys[Math.floor(Math.random() * keys.length)], F = FAMS[g.fam];
      const old = g[p];
      if (p === 'a' || p === 'b') g[p] = Math.round(clamp(old + (Math.random() < 0.5 ? -1 : 1) * Math.max(1, Math.round(rnd(1, (F[p][1] - F[p][0]) / 6))), F[p]));
      else g[p] = +clamp(old + (Math.random() < 0.5 ? -1 : 1) * rnd(0.1, p === 'hold' ? 15 : 0.5), LIM[p]).toFixed(p === 'hold' ? 0 : 1);
      if (p === 'hold') g.hold = Math.round(g.hold);
      if (g.fam === 'emaX' && g.b <= g.a + 3) g.b = g.a + 4;
      how = `מוטציה ב-${({ a: 'פרמטר ראשי', b: 'פרמטר משני', stop: 'סטופ', tgt: 'יעד', hold: 'זמן החזקה' })[p]}: ${old} → ${g[p]}`;
    }
    child = { g, parent: par.id };
  }
  child.id = ++S.seq; child.gen = ++S.gen; child.how = how; child.desc = describe(child.g);
  evalCand(k, child);
  const par = S.pop.find(x => x.id === child.parent);
  child.delta = par ? child.test.avgR - par.test.avgR : null;
  S.pop.push(child); S.pop.sort((x, y) => y.fit - x.fit); if (S.pop.length > 16) S.pop.length = 16;
  if (child.proven && !S.hall.some(h => h.desc === child.desc)) { S.hall.push(child); S.hall.sort((x, y) => y.test.avgR - x.test.avgR); S.hall.length = Math.min(S.hall.length, 10); }
  S.log.push({ t: Date.now(), id: child.id, how, verdict: child.proven ? 'מוכחת' : child.overfit ? 'התאמת-יתר' : 'לא מוכחת', train: child.train.avgR, test: child.test.avgR, n: child.test.n });
  if (S.log.length > 60) S.log.shift();
  return child;
}
export const evoBest = id => { const S = evoState(id); return S.hall[0] || [...S.pop].sort((x, y) => y.test.avgR - x.test.avgR)[0] || null; };
void PARAMS;
