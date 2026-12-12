// מנוע החשיבה של הסוכנים: מוניטין, זיכרון אפיזודי, כללי זהירות מטעויות, התאמה למשטר, איכות נתונים,
// עומק חשיבה לפי מורכבות, העברת לפיד ומניעת חזרות.
// עיקרון: כל התאמה נשענת על מדידה. אין מדגם = אין התאמה ("אין מדגם"), ושום כלל לא הופך כיוון, רק מוריד ביטחון.
import { market, ASSETS, byId } from './data.js';
import { ema, rsi, atr as atrOf, fmt } from './ta.js';
import { H, accOf, weight, regimeOf, condsOf, REG_HE, COND_HE } from './learn.js';
import { AGENTS, agentById, agentsIn, viewOf, PRICE_LENSES, nextEvent, hoursTo } from './agents.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pct = x => Math.round(x * 100) + '%';
const CRYPTO = new Set(['BTC', 'ETH']);
export const isDirView = v => v && v.stance !== 'neutral' && !(v.tags || []).includes('meta');

// ================= איכות נתונים (0-100) =================
const dqc = new Map();
export function dataQuality(id) {
  const c = dqc.get(id); if (c && Date.now() - c.t < 30000) return c.q;
  const s = market[id], why = []; let sc;
  if (!s || !s.k1h || !s.rep1h) { const q = { score: 0, label: 'אין מקור', why: ['אין נרות לנכס'] }; dqc.set(id, { t: Date.now(), q }); return q; }
  if (s.replay) { sc = 70; why.push('שחזור: נתוני עבר אמיתיים, בלי מחיר חי'); }
  else if (s.live && !/Yahoo/.test(s.src || '')) { sc = 96; why.push('לייב: ' + s.src); }
  else if (s.live) { sc = 86; why.push('לייב דרך פרוקסי ציבורי (פחות יציב)'); }
  else { sc = 62; why.push('קובץ גיבוי באיחור'); }
  if (/קירוב/.test(s.src || '')) { sc -= 6; why.push('מקור בקירוב'); }
  const k = s.k1h, n = k.length;
  if (n < 150) { sc -= 25; why.push(`רק ${n} נרות שעה`); } else if (n < 300) { sc -= 10; why.push(`${n} נרות שעה (פחות מ-300)`); }
  if (!s.replay) {
    const ageH = (Date.now() - k[n - 1].t) / 36e5, d = new Date().getUTCDay(), weekend = (d === 6 || d === 0) && !CRYPTO.has(id);
    if (ageH > 3 && !weekend) { const p = Math.min(30, Math.round((ageH - 2) * 3)); sc -= p; why.push(`הנר האחרון לפני ${ageH.toFixed(0)} שעות`); }
  }
  let gaps = 0; for (let i = Math.max(1, n - 120); i < n; i++) { const dt = (k[i].t - k[i - 1].t) / 36e5; if (dt > 1.5 && dt < 40) gaps++; }
  if (gaps) { sc -= Math.min(10, gaps * 2); why.push(`${gaps} חורים ב-120 הנרות האחרונים`); }
  const vol = k.slice(-20).reduce((a, x) => a + (x.v || 0), 0); if (!vol) { sc -= 4; why.push('אין נתוני נפח'); }
  sc = clamp(Math.round(sc), 0, 100);
  const q = { score: sc, label: sc >= 85 ? 'גבוהה' : sc >= 65 ? 'בינונית' : 'נמוכה', why };
  dqc.set(id, { t: Date.now(), q }); return q;
}
export const dqTag = id => { const q = dataQuality(id); return `איכות נתונים ${q.score}/100 (${q.label})`; };

// ================= מוניטין =================
// p מכווץ לכיוון 50% במדגם קטן. כיול: האם ביטחון גבוה באמת צודק יותר? כיול הפוך מוריד מוניטין
export function reputation(agId, assetId) {
  const a = accOf(agId, assetId); if (!a.n) return { score: null, n: 0, text: 'אין מדגם' };
  const p = (a.h + 5) / (a.n + 10); let cal = 0;
  const b = (H.cal[agId] || []).filter(x => x.n >= 6); if (b.length >= 2) { const lo = b[0], hi = b[b.length - 1]; cal = hi.h / hi.n >= lo.h / lo.n ? 3 : -3; }
  const score = clamp(Math.round(p * 100 + cal), 5, 95);
  return { score, n: a.n, p, cal, text: `מוניטין ${score} (${a.n} בדיקות${cal > 0 ? ', ביטחון מכויל' : cal < 0 ? ', ביטחון לא מכויל' : ''})` };
}

// ================= משטר שוק =================
export function regimeNow(id) { const s = market[id]; return s && s.rep1h ? regimeOf(s.rep1h, s.rep4h) : null; }
export function regimeFit(agId, id) {
  const reg = regimeNow(id), r = reg && (H.reg[agId] || {})[reg], o = H.acc[agId];
  if (!reg || !r || r.n < 12 || !o) return { f: 1, reg, text: reg ? `משטר: ${REG_HE[reg]} (אין מדגם לסוכן במשטר הזה)` : '' };
  const pr = (r.h + 3) / (r.n + 6), po = (o.h + 5) / (o.n + 10), f = clamp(1 + (pr - po) * 1.5, 0.8, 1.2);
  return { f, reg, pr, n: r.n, text: `במשטר ${REG_HE[reg]} הדיוק שלי ${pct(pr)} ב-${r.n} בדיקות (בדרך כלל ${pct(po)}), ולכן משקל ×${f.toFixed(2)}` };
}

// ================= כללי זהירות מטעויות =================
// נוצר רק כשבעבר, בתנאי מסוים, הסוכן צדק פחות ב-10 נקודות לפחות (15+ בדיקות). מוריד ביטחון, לא מבטל כיוון
export function cautionRules(agId) {
  const o = H.acc[agId]; if (!o || o.n < 30) return [];
  const po = (o.h + 5) / (o.n + 10), out = [];
  for (const [c, x] of Object.entries(H.cond[agId] || {})) {
    if (x.n < 15) continue; const pc = (x.h + 3) / (x.n + 6);
    if (po - pc >= 0.1) out.push({ c, pc, po, n: x.n, cut: Math.min(20, Math.round((po - pc) * 60)), text: `כש${COND_HE[c]}, הדיוק שלי ${pct(pc)} (${x.n} בדיקות) לעומת ${pct(po)} בדרך כלל` });
  }
  return out.sort((a, b) => b.cut - a.cut);
}

// ================= חשיבה: עמדה + כל ההתאמות, עם הסבר =================
const tc = new Map();
export function think(agId, id) {
  const key = agId + '|' + id, c = tc.get(key); if (c && Date.now() - c.t < 15000 && !(market[id] || {}).hist) return c.r;
  const v = viewOf(agId, id); if (!v) return null;
  const s = market[id], dq = dataQuality(id), rep = reputation(agId, id), notes = [];
  let conf = v.conf || 0, rules = [], rf = { f: 1, text: '' };
  if (isDirView(v)) {
    rf = regimeFit(agId, id); conf *= rf.f; if (rf.f !== 1) notes.push(rf.text);
    const now = s && s.rep1h ? condsOf(v.stance, s.rep1h, s.rep4h) : [];
    rules = cautionRules(agId).filter(r => now.includes(r.c));
    for (const r of rules) { conf -= r.cut; notes.push(`כלל זהירות: ${r.text}, אז ${r.cut} נקודות פחות. הכיוון נשאר`); }
    if (dq.score < 65) { conf *= 0.8; notes.push(`איכות נתונים ${dq.label} (${dq.score}): ביטחון ×0.8`); }
    conf = clamp(Math.round(conf), 10, 95);
  }
  const r = { v, conf, conf0: v.conf, dq, rep, reg: rf, rules, notes };
  if (!(s || {}).hist) tc.set(key, { t: Date.now(), r }); return r;
}
// משקל בדיון: דיוק (learn.weight) × התאמה למשטר
export const weightNow = (agId, id) => clamp(weight(agId, id) * regimeFit(agId, id).f, 0.5, 1.6);

// ================= זיכרון אפיזודי: מצבים דומים בעבר, בכל 9 הנכסים =================
// מאפיינים זולים לכל נר: מתיחה מ-EMA50, שיפוע EMA13, RSI, תנודתיות יחסית, תנועת 24 שעות. התוצאה: תנועה ב-24 השעות הבאות ב-ATR
const EP = { at: 0, sig: '', pts: [], mu: null, sd: null };
function featsOf(k) {
  const c = k.map(x => x.c), e13 = ema(c, 13), e50 = ema(c, 50), r = rsi(c, 14), a = atrOf(k, 14), out = [];
  for (let i = 0; i < k.length; i++) {
    if (i < 120 || !a[i] || e50[i] == null || r[i] == null) { out.push(null); continue; }
    let a100 = 0; for (let j = i - 99; j <= i; j++) a100 += a[j] || a[i]; a100 /= 100;
    out.push([(c[i] - e50[i]) / a[i], (e13[i] - e13[i - 6]) / a[i], (r[i] - 50) / 50, Math.log(a[i] / a100), (c[i] - c[i - 24]) / a[i], a[i]]);
  }
  return out;
}
function buildEpisodes() {
  const sig = ASSETS.map(a => { const s = market[a.id]; return s && s.k1h && !s.hist ? a.id + s.k1h.length : ''; }).join('|');
  if (EP.sig === sig && Date.now() - EP.at < 36e5) return EP;
  const pts = [], cur = {};
  for (const a of ASSETS) {
    const s = market[a.id]; if (!s || !s.k1h || s.k1h.length < 200 || s.hist) continue;
    const k = s.k1h, f = featsOf(k);
    for (let i = 120; i < k.length - 24; i++) if (f[i]) pts.push({ id: a.id, t: k[i].t, f: f[i].slice(0, 5), o: (k[i + 24].c - k[i].c) / f[i][5] });
    if (f[k.length - 1]) cur[a.id] = { f: f[k.length - 1].slice(0, 5), t: k[k.length - 1].t };
  }
  const D = 5, mu = Array(D).fill(0), sd = Array(D).fill(0);
  pts.forEach(p => p.f.forEach((x, d) => mu[d] += x / pts.length)); pts.forEach(p => p.f.forEach((x, d) => sd[d] += (x - mu[d]) ** 2 / pts.length));
  Object.assign(EP, { at: Date.now(), sig, pts, cur, mu, sd: sd.map(x => Math.sqrt(x) || 1) });
  return EP;
}
export function recall(id, k = 15) {
  const s = market[id]; if (!s || !s.k1h) return null;
  let q;
  if (s.hist) { const f = featsOf(s.k1h), x = f[f.length - 1]; q = x && x.slice(0, 5); }
  else { const E0 = buildEpisodes(); q = E0.cur[id] && E0.cur[id].f; }
  const E = buildEpisodes(); if (!q || E.pts.length < 50) return null;
  const now = s.k1h[s.k1h.length - 1].t, z = f => f.map((x, d) => (x - E.mu[d]) / E.sd[d]), qz = z(q);
  const near = [];
  for (const p of E.pts) {
    if (p.id === id && p.t > now - 48 * 36e5) continue; if (s.hist && p.t >= now) continue; // בשחזור: רק מה שהיה ידוע אז
    const pz = z(p.f); let d = 0; for (let i = 0; i < 5; i++) d += (pz[i] - qz[i]) ** 2; near.push([Math.sqrt(d), p]);
  }
  near.sort((a, b) => a[0] - b[0]);
  // מגוון: לא יותר מ-3 מצבים מאותו נכס באותו יום
  const pick = [], per = {};
  for (const [d, p] of near) { const key = p.id + Math.floor(p.t / 864e5); if ((per[key] = (per[key] || 0) + 1) > 3) continue; pick.push({ ...p, d }); if (pick.length >= k) break; }
  if (pick.length < 5) return null;
  const os = pick.map(p => p.o).sort((a, b) => a - b), up = pick.filter(p => p.o > 0.25).length / pick.length, dn = pick.filter(p => p.o < -0.25).length / pick.length;
  const avgD = pick.reduce((a, p) => a + p.d, 0) / pick.length, assets = [...new Set(pick.map(p => p.id))];
  return { n: pick.length, up, dn, med: os[os.length >> 1], avgD, sim: avgD < 0.6 ? 'גבוה' : avgD < 1.1 ? 'בינוני' : 'נמוך', top: pick.slice(0, 3), assets, stance: up - dn > 0.2 ? 'long' : dn - up > 0.2 ? 'short' : 'neutral' };
}
export function recallText(id) {
  const r = recall(id); if (!r) return null;
  const t = r.top[0], when = new Date(t.t).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  return `זיכרון אפיזודי: ${r.n} המצבים הכי דומים ב-${r.assets.length} נכסים (דמיון ${r.sim}, למשל ${byId(t.id).name} ${when}). ב-24 השעות שאחריהם: ${pct(r.up)} עלו, ${pct(r.dn)} ירדו, חציון ${r.med >= 0 ? '+' : ''}${r.med.toFixed(2)} ATR. זה דמיון סטטיסטי, לא הבטחה`;
}

// ================= מורכבות ועומק חשיבה =================
export function complexity(room, id) {
  const s = market[id], why = []; if (!s || !s.rep1h) return { score: 0, depth: 1, why: ['אין נתונים'] };
  let sc = 0; const vs = agentsIn(room).map(a => viewOf(a.id, id)).filter(isDirView), L = vs.filter(v => v.stance === 'long').length, S = vs.length - L;
  if (vs.length >= 2) { const dis = Math.min(L, S) / Math.max(L, S); if (dis >= 0.5) { sc += 0.35; why.push(`חלוקה ${L}/${S} בחדר`); } else if (dis > 0) { sc += 0.15; why.push(`מיעוט חולק (${Math.min(L, S)})`); } }
  const dq = dataQuality(id); if (dq.score < 65) { sc += 0.2; why.push(`איכות נתונים ${dq.label}`); }
  const e = nextEvent(), h = hoursTo(e); if (h > 0 && h < 24) { sc += 0.2; why.push(`אירוע בעוד ${h.toFixed(0)} שעות`); }
  if (regimeNow(id) === 'hivol') { sc += 0.2; why.push('תנודתיות חריגה'); }
  if (s.rep4h && s.rep1h.trend !== s.rep4h.trend) { sc += 0.15; why.push('שעה ו-4 שעות לא מסכימים'); }
  sc = Math.min(1, sc);
  return { score: sc, depth: sc < 0.3 ? 1 : sc < 0.6 ? 2 : 3, why };
}

// ================= מי מחזק את מי: עדשה משלימה =================
const COMPLEMENT = { momentum: ['volume', 'mtf'], volume: ['momentum', 'smc'], entry: ['mtf', 'trigger'], exit: ['volatility', 'risk'], scanner: ['regime', 'stats'], smc: ['volume', 'fib'], fib: ['smc', 'pattern'], regime: ['stats', 'mtf'], stats: ['analog', 'regime'], mtf: ['momentum', 'regime'], pattern: ['volume', 'trigger'], siggen: ['quality', 'mtf'], scen: ['analog', 'stats'], trigger: ['entry', 'volume'], quality: ['siggen', 'mtf'], corr: ['regime', 'macro'], risk: ['volatility', 'exit'], seasonal: ['stats', 'sessions'] };
export function reinforcer(agId, id, room, exclude = []) {
  const me = agentById(agId), want = COMPLEMENT[me.lens] || [], pool = AGENTS.filter(a => a.id !== agId && !exclude.includes(a.id) && PRICE_LENSES.has(a.lens) && a.lens !== me.lens);
  const score = a => (want.includes(a.lens) ? 2 : 0) + (a.room === room ? 1 : 0) + ((reputation(a.id, id).score || 50) - 50) / 25;
  return pool.sort((a, b) => score(b) - score(a))[0] || null;
}

// ================= לפיד: נקודה פתוחה שעוברת לסוכן אחר =================
const torches = {};
const num = s => { const m = String(s || '').match(/(\d[\d,]*\.?\d*)/); return m ? +m[1].replace(/,/g, '') : null; };
export function leaveTorch(room, from, id, q) {
  if (!q) return null; const t = { from, id, q: String(q).replace(/[.:]+$/, ''), level: num(q), t: Date.now() };
  (torches[room] = torches[room] || []).push(t); if (torches[room].length > 6) torches[room].shift(); return t;
}
export function takeTorch(room, notBy) {
  const L = torches[room] || [], i = L.findIndex(t => t.from !== notBy && Date.now() - t.t < 30 * 6e4); if (i < 0) return null;
  return L.splice(i, 1)[0];
}
export const torchList = room => (torches[room] || []).slice();
// מצב הנקודה הפתוחה מול המחיר עכשיו (כשיש בה רמה)
export function torchStatus(t) {
  const s = market[t.id]; if (!s || !s.rep1h) return 'אין מקור למחיר';
  if (t.level == null || !isFinite(t.level)) return null;
  const p = s.price, a = s.rep1h.atr, d = (p - t.level) / a;
  if (Math.abs(d) > 40) return null; // המספר כנראה לא רמת מחיר
  return Math.abs(d) < 0.15 ? `המחיר ממש על הרמה (${fmt(t.level)}): ההכרעה קרובה` : `המחיר ${fmt(p)}, ${Math.abs(d).toFixed(2)} ATR ${d > 0 ? 'מעל' : 'מתחת ל-'}${d > 0 ? ' ' : ''}${fmt(t.level)}`;
}

// ================= מניעת חזרות =================
const said = {};
const sigOf = t => String(t || '').replace(/[\d.,:%+\-−()"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 70);
export function fresh(room, text, mins = 25) {
  const k = sigOf(text), L = said[room] = said[room] || [], now = Date.now();
  while (L.length && now - L[0].t > mins * 6e4) L.shift();
  return !L.some(x => x.k === k);
}
export function mark(room, text) { (said[room] = said[room] || []).push({ k: sigOf(text), t: Date.now() }); if (said[room].length > 200) said[room].shift(); }
// בחירת נושא: הצירוף (סוכן, נכס) שהכי מזמן לא דיבר
const lru = {};
export function pickTopic(room, agents, assets) {
  const L = lru[room] = lru[room] || {}; let best = null, bt = Infinity;
  for (const a of agents) for (const id of assets) { const k = a.id + '|' + id, t = L[k] || 0; if (t < bt) { bt = t; best = [a, id]; } }
  if (best) L[best[0].id + '|' + best[1]] = Date.now() + Math.random();
  return best;
}
void REG_HE;
