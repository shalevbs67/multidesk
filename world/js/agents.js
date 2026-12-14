// הסוכנים: איך כל אחד קורא את השוק. רשימת הסוכנים עצמה ב-roster.js.
// לכל סוכן "עדשה" (lens). כל עדשה מחזירה "עמדה" (view) מחושבת מהנתונים: כיוון, ביטחון, טיעונים עם מספרים,
// חיזוק, מה הוא רואה אחרת, ומה יבטל אותו. אין נתון = "אין מקור", לא ממציאים.
import { market, morning, ASSETS, byId } from './data.js';
import { spec, lotsFor, notional, account as specAccount, money as specMoney } from './specs.js';
import { plan, scenarios, backtest, analogs, STRATS, fmt, round, ema } from './ta.js';
import { FACTS, noteFor, notes } from './knowledge.js';
import { AGENTS, agentById, agentsIn } from './roster.js';
import { H, accOf, weight, league, preds, verdictStats, lessons, trades, tradeStatus, live } from './learn.js';
import { evoState, evoBest, FAMS, backtestG } from './evo.js';

export { AGENTS, agentById, agentsIn };
export const G = (a, m, f) => a && a.g === 'f' ? f : m;

export const cut = (s, n) => { s = String(s || ''); if (s.length <= n) return s; const c = s.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(' '), n * 0.6)) + '…'; };
const dirHe = d => d === 'long' ? 'לונג' : d === 'short' ? 'שורט' : 'ניטרלי';
export const stanceHe = dirHe;
const trendHe = t => t === 'up' ? 'עולה' : t === 'down' ? 'יורדת' : 'דשדוש';
export const MKEY = { XAU: 'XAUUSD', BTC: 'BTCUSD' };
export const PAIR = { XAU: 'XAG', XAG: 'XAU', BTC: 'ETH', ETH: 'BTC', NQ: 'SPX', SPX: 'NQ', OIL: 'SPX', EUR: 'XAU', ILS: 'NQ' };
const pct = x => (x >= 0 ? '+' : '') + (x * 100).toFixed(0) + '%';
const sg = (x, d = 2) => (x >= 0 ? '+' : '') + x.toFixed(d);
const fact = id => (FACTS.find(f => f.id === id) || {}).text || '';
const unparen = s => String(s || '').replace(/\s*\(([^)]*)\)/g, ' $1').trim();

export function nextEvent() {
  if (!morning || !morning.events) return null;
  // שם האירוע בלי סוגריים: "מדד המחירים ליצרן (PPI)" הופך ל"מדד המחירים ליצרן PPI"
  const now = Date.now(), ev = morning.events.map(e => ({ ...e, e: unparen(e.e), ts: new Date(e.t).getTime() })).filter(e => e.ts > now - 36e5).sort((a, b) => a.ts - b.ts);
  return ev[0] || null;
}
export function hoursTo(e) { return e ? (e.ts - Date.now()) / 36e5 : Infinity; }
export function eventsWithin(h) { if (!morning || !morning.events) return []; const now = Date.now(); return morning.events.map(e => ({ ...e, ts: new Date(e.t).getTime() })).filter(e => e.ts > now && e.ts < now + h * 36e5).sort((a, b) => a.ts - b.ts); }

// דירוג הסורקת: ציון הזדמנות לכל נכס
export function scanScore(id) {
  const s = market[id]; if (!s || !s.rep1h) return null;
  const h = s.rep1h, h4 = s.rep4h || h, m5 = s.rep5 || h;
  let sc = 50, dir = h.trend === 'down' ? 'short' : h.trend === 'up' ? 'long' : null;
  if (dir && h4.trend === h.trend) sc += 15; else if (dir && h4.trend !== 'range') sc -= 10;
  if (h.stackUp || h.stackDn) sc += 10;
  if (Math.abs(h.stretch) > 3) sc -= 12;
  if (m5.trend === h.trend) sc += 6;
  if (h.rsi > 75 || h.rsi < 25) sc -= 6;
  if (!dir) sc -= 15;
  return { id, sc: Math.max(0, Math.min(100, Math.round(sc))), dir };
}
export const ranking = () => ASSETS.map(a => scanScore(a.id)).filter(Boolean).sort((a, b) => b.sc - a.sc);

const lean = (dir, conf) => ({ stance: dir || 'neutral', conf: Math.max(5, Math.min(95, Math.round(conf))) });
const meta = (headline, args, extra = {}) => Object.assign(lean(null, 0), { headline, args, reinforce: '', different: '', invalid: '', watching: [], tags: ['meta'] }, extra);

// --- כלים קטנים שכמה עדשות חולקות ---
function session(t = Date.now()) {
  const d = new Date(t), h = d.getUTCHours() + d.getUTCMinutes() / 60, wd = d.getUTCDay();
  if (wd === 6 || (wd === 0 && h < 22)) return { id: 'weekend', name: 'סוף שבוע', note: 'רק קריפטו נסחר. נזילות נמוכה, תנועות שווא.' };
  if (h >= 13.5 && h < 20) return { id: 'ny', name: h < 16 ? 'ניו יורק, חפיפה עם לונדון' : 'ניו יורק', note: h < 16 ? 'השעות הכי תנודתיות ביום: נתונים ופתיחת וול סטריט.' : 'אחר הצהריים בניו יורק: התנועה נרגעת לרוב.' };
  if (h >= 7 && h < 13.5) return { id: 'ldn', name: 'לונדון', note: 'לונדון קובעת לרוב את הכיוון של היום ושוברת את טווח אסיה.' };
  if (h >= 20 && h < 22) return { id: 'close', name: 'סגירת ארה״ב', note: 'מעבר בין סשנים. מרווחים מתרחבים.' };
  return { id: 'asia', name: 'אסיה', note: 'טווח צר בדרך כלל. הטווח של אסיה הוא המטרה של לונדון.' };
}
export { session };
function retCorr(id1, id2, n = 120) {
  const a = market[id1], b = market[id2]; if (!a || !b || !a.k1h || !b.k1h) return null;
  const tEnd = a.k1h[a.k1h.length - 1].t, mb = new Map(b.k1h.filter(x => x.t <= tEnd).map(x => [x.t, x.c])), xs = [], ys = [];
  const ka = a.k1h.slice(-n - 1);
  for (let i = 1; i < ka.length; i++) { const p0 = mb.get(ka[i - 1].t), p1 = mb.get(ka[i].t); if (p0 && p1) { xs.push(Math.log(ka[i].c / ka[i - 1].c)); ys.push(Math.log(p1 / p0)); } }
  if (xs.length < 30) return null;
  const mx = xs.reduce((s, x) => s + x, 0) / xs.length, my = ys.reduce((s, x) => s + x, 0) / ys.length;
  let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < xs.length; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
  return { r: sxy / Math.sqrt(sxx * syy || 1), n: xs.length };
}
function effRatio(c, n = 20) { const L = c.length - 1; if (L < n) return 0; let p = 0; for (let i = L - n + 1; i <= L; i++) p += Math.abs(c[i] - c[i - 1]); return p ? Math.abs(c[L] - c[L - n]) / p : 0; }
function candle(k, i) {
  const x = k[i], p = k[i - 1], body = Math.abs(x.c - x.o), rng = x.h - x.l || 1e-9, up = x.h - Math.max(x.c, x.o), dn = Math.min(x.c, x.o) - x.l;
  if (p && x.c > x.o && p.c < p.o && x.c >= p.o && x.o <= p.c) return { name: 'בולעני עולה', dir: 'long', what: 'נר ירוק שבולע את כל הגוף של הנר האדום הקודם: הקונים לקחו שליטה.' };
  if (p && x.c < x.o && p.c > p.o && x.o >= p.c && x.c <= p.o) return { name: 'בולעני יורד', dir: 'short', what: 'נר אדום שבולע את הנר הירוק הקודם: המוכרים לקחו שליטה.' };
  if (dn > body * 2 && up < body) return { name: 'פטיש', dir: 'long', what: 'זנב ארוך למטה וגוף קטן למעלה: ניסו להוריד והקונים החזירו.' };
  if (up > body * 2 && dn < body) return { name: 'כוכב נופל', dir: 'short', what: 'זנב ארוך למעלה: ניסו להעלות והמוכרים דחפו חזרה.' };
  if (body < rng * 0.1) return { name: 'דוג׳י', dir: null, what: 'פתיחה וסגירה כמעט זהות: חוסר החלטה.' };
  if (p && x.h < p.h && x.l > p.l) return { name: 'נר פנימי', dir: null, what: 'כל הנר בתוך הנר הקודם: התכווצות לפני תנועה.' };
  return { name: x.c > x.o ? 'נר עולה רגיל' : 'נר יורד רגיל', dir: null, what: 'אין תבנית מיוחדת בנר הזה.' };
}
function trendVsMR(c, look = 12, n = 600) {
  const s = Math.max(look, c.length - n); let tf = 0, cnt = 0;
  for (let i = s; i < c.length - look; i += 3) { const past = c[i] - c[i - look], fut = c[i + look] - c[i]; if (!past || !fut) continue; cnt++; if (Math.sign(past) === Math.sign(fut)) tf++; }
  return { p: cnt ? tf / cnt : 0.5, n: cnt };
}
function streaks(rs) { let cur = 0, worst = 0; for (const r of rs) { if (r <= 0) { cur++; worst = Math.max(worst, cur); } else cur = 0; } return worst; }
const btCache = new Map();
function btsOf(s) {
  const k = s.k1h, key = (s.hist ? 'h' : 'l') + k.length + '|' + k[k.length - 1].t;
  if (btCache.has(key)) return btCache.get(key);
  if (btCache.size > 30) btCache.clear();
  const r = STRATS.map(st => ({ ...backtest(k, st.id), name: st.name })).sort((x, y) => y.avgR - x.avgR);
  btCache.set(key, r); return r;
}
export { btsOf };
export const VIEWS = {
  scanner(a, s) {
    const h = s.rep1h, h4 = s.rep4h || h, rk = ranking(), pos = rk.findIndex(x => x.id === a.id) + 1, me = rk.find(x => x.id === a.id) || { sc: 0 };
    const al = h.trend === h4.trend && h.trend !== 'range';
    const v = lean(al ? (h.trend === 'up' ? 'long' : 'short') : null, me.sc);
    v.headline = `${a.name} מדורג ${pos} מתוך ${rk.length} בסריקה, ציון ${me.sc}`;
    v.args = [
      `מגמת שעה ${trendHe(h.trend)}, מגמת 4 שעות ${trendHe(h4.trend)}${al ? ': הטווחים מיושרים' : ': הטווחים לא מסכימים'}`,
      `ממוצעים 7/13/50${h.ma.e200 ? '/200' : ''} ${h.stackUp ? 'מסודרים לעלייה' : h.stackDn ? 'מסודרים לירידה' : 'לא מסודרים'}`,
      `שינוי ב-24 נרות: ${h.ch >= 0 ? '+' : ''}${h.ch.toFixed(2)}%`,
    ];
    const best = rk[0]; v.different = best && best.id !== a.id ? `ההזדמנות הנקייה יותר עכשיו היא ${byId(best.id).name}, ציון ${best.sc}.` : 'זה הנכס עם הסידור הכי נקי בסריקה כרגע.';
    v.reinforce = al ? 'כששני הטווחים מסכימים, עסקאות בכיוון המגמה הגבוהה עבדו טוב יותר אצלך מאשר נגדה.' : 'כשהטווחים לא מסכימים אני מעדיפה לחכות ליישור.';
    v.invalid = al ? `סגירת שעה ${h.trend === 'up' ? 'מתחת' : 'מעל'} EMA50, ${fmt(h.ma.e50)}` : 'יישור של שני הטווחים';
    v.watching = rk.map(x => ({ label: byId(x.id).name, value: x.sc + (x.dir ? ' · ' + dirHe(x.dir) : '') }));
    v.tags = ['trend', 'ma'];
    return v;
  },
  news(a, s) {
    const e = nextEvent(), hrs = hoursTo(e), m = morning && MKEY[a.id] ? morning.assets[MKEY[a.id]] : null, hist = morning && morning.history ? morning.history.filter(x => x.a === MKEY[a.id]).pop() : null;
    let dir = null, conf = 40;
    if (m && hist) { dir = /דובי/.test(hist.bias) ? 'short' : /שורי/.test(hist.bias) ? 'long' : null; conf = hist.v === 'לחכות' ? 35 : 60; }
    if (hrs < 2) { dir = null; conf = 20; }
    const v = lean(dir, conf);
    v.headline = e ? `האירוע הבא: ${cut(e.e, 60)} · בעוד ${hrs < 48 ? hrs.toFixed(1) + ' שעות' : Math.round(hrs / 24) + ' ימים'}` : 'אין אירוע מאקרו ידוע בלוח';
    v.args = [];
    if (m) v.args.push(unparen(m.macro && m.macro.key ? m.macro.key : m.technical.trend));
    if (hist) v.args.push(`פסק הבוקר, ${hist.d}: ${hist.v}, הטיה ${hist.bias}`);
    if (e) v.args.push(`${e.imp === 'גבוה' ? 'אירוע בחשיבות גבוהה' : 'אירוע בחשיבות ' + (e.imp || 'לא ידועה')} ב-${new Date(e.ts).toLocaleString('he-IL', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}`);
    if (!m) v.args.push(`לניתוח הבוקר אין סעיף על ${a.name}. אין מקור, אז אני לא ממציא רקע מאקרו.`);
    v.reinforce = m && m.macro && m.macro.drivers ? unparen(m.macro.drivers.slice(0, 2).map(d => `${d.n}: ${d.impact}`).join(' · ')) : 'החדשות לא אמורות להחליף את הגרף, רק לתזמן אותו.';
    v.different = hrs < 24 ? `יש אירוע תוך ${hrs.toFixed(0)} שעות. כל ניתוח טכני עכשיו יכול להימחק ברגע אחד.` : 'השבוע שקט יחסית עד האירוע הבא, אז הגרף מוביל.';
    v.invalid = 'הפתעה בנתון המאקרו הבא';
    v.watching = (morning && morning.events || []).slice(0, 5).map(x => ({ label: new Date(x.t).toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric' }) + ' ' + new Date(x.t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }), value: x.e.slice(0, 42) }));
    v.tags = ['event', 'news'];
    return v;
  },
  entry(a, s) {
    const h = s.rep1h, m = s.rep5 || h, g = m.gaps[m.gaps.length - 1], aboveV = m.price > m.vwap;
    let dir = null, conf = 35;
    const pulledUp = h.trend === 'up' && m.price <= m.ma.e13 * (1 + 0.002) && m.rsi < 55;
    const pulledDn = h.trend === 'down' && m.price >= m.ma.e13 * (1 - 0.002) && m.rsi > 45;
    if (pulledUp) { dir = 'long'; conf = 60; } else if (pulledDn) { dir = 'short'; conf = 60; }
    else if (h.trend !== 'range') { conf = 30; }
    if (Math.abs(h.stretch) > 3) { dir = null; conf = 25; }
    const v = lean(dir, conf + (g && ((g.dir === 'up') === (dir === 'long')) ? 8 : 0));
    v.headline = dir ? `יש נקודת כניסה ל${dirHe(dir)} על משיכה בגרף 5 דקות` : 'אין כניסה טובה כרגע: לא רודפים אחרי מחיר';
    v.args = [
      `5 דקות: המחיר ${aboveV ? 'מעל' : 'מתחת'} VWAP, ${fmt(m.vwap)}, RSI ${m.rsi.toFixed(0)}`,
      g ? `FVG ${g.dir === 'up' ? 'עולה' : 'יורד'} פתוח בין ${fmt(g.bot)} ל-${fmt(g.top)}` : 'אין FVG פתוח קרוב',
      `מרחק מ-EMA13 ב-5 דק': ${((m.price - m.ma.e13) / m.atr).toFixed(1)} ATR`,
    ];
    v.reinforce = dir ? 'המשיכה מגיעה לממוצע המהיר בכיוון המגמה של שעה. זה בדיוק הסוג שאני אוהבת.' : `אני מחכה ל${h.trend === 'up' ? 'משיכה ל-EMA13 או למילוי ה-FVG' : h.trend === 'down' ? 'עלייה חזרה ל-EMA13' : 'פריצה ברורה מהטווח'}.`;
    v.different = Math.abs(h.stretch) > 2.5 ? `המחיר מתוח ${h.stretch.toFixed(1)} ATR מ-EMA50 בשעה. גם אם הכיוון נכון, הכניסה כאן יקרה.` : `ה-VWAP הוא קו המגע שלי: ${aboveV ? 'הקונים שולטים ביום' : 'המוכרים שולטים ביום'}.`;
    v.invalid = `סגירת 5 דק' ${dir === 'short' ? 'מעל' : 'מתחת ל'}-VWAP`;
    v.watching = [{ label: 'VWAP', value: fmt(m.vwap) }, { label: 'EMA13 (5m)', value: fmt(m.ma.e13) }, { label: 'RSI 5m', value: m.rsi.toFixed(0) }, { label: 'FVG', value: g ? fmt(g.bot) + '–' + fmt(g.top) : 'אין' }];
    v.tags = ['entry', 'ma'];
    return v;
  },
  exit(a, s) {
    const h = s.rep1h, d = h.trend === 'down' ? 'short' : 'long', p = plan(h, d), clear = !p.obstacle;
    const liq = h.liq.filter(x => d === 'long' ? x.side === 'buy' && x.p > h.price : x.side === 'sell' && x.p < h.price).sort((x, y) => Math.abs(x.p - h.price) - Math.abs(y.p - h.price))[0];
    const v = lean(h.trend === 'range' ? null : (clear ? d : null), clear ? 55 : 30);
    v.headline = `תוכנית ${dirHe(d)}: סטופ ${fmt(p.stop)}, TP1 ${fmt(p.tps[0])}, TP2 ${fmt(p.tps[1])}, TP3 ${fmt(p.tps[2])}`;
    v.args = [
      `הסיכון לעסקה: ${fmt(p.r)}, ${p.rAtr.toFixed(1)} ATR`,
      clear ? 'הדרך ל-TP1 פנויה מרמות' : `יש ${d === 'long' ? 'התנגדות' : 'תמיכה'} ב-${fmt(p.obstacle)} לפני TP1. זה ייקח מהעסקה את ה-1.5R`,
      liq ? `בריכת נזילות ב-${fmt(liq.p)}, ${liq.n} נגיעות: יעד טבעי` : 'אין בריכת נזילות ברורה בכיוון',
    ];
    v.reinforce = `פיבו ${h.fb.down ? '61.8% של התיקון' : '61.8%'} ב-${fmt(h.fb.lv[4].p)}. ${h.atrRatio > 1.6 ? 'ה-ATR גבוה פי ' + h.atrRatio.toFixed(1) + ', אז מרחיב יעדים פי 1.15.' : 'תנודתיות רגילה, יעדים רגילים.'}`;
    v.different = 'אני לא שואל אם המחיר יעלה. אני שואל אם יש מספיק מקום עד היעד. בלי מקום, אין עסקה.';
    v.invalid = `אם ${d === 'long' ? 'ההתנגדות' : 'התמיכה'} הקרובה מחזיקה פעמיים`;
    v.plan = p;
    v.watching = [{ label: 'כניסה', value: fmt(p.entry) }, { label: 'סטופ', value: fmt(p.stop) }, { label: 'TP1 (1.5R)', value: fmt(p.tps[0]) }, { label: 'TP2 (2.5R)', value: fmt(p.tps[1]) }, { label: 'TP3 (4R)', value: fmt(p.tps[2]) }];
    v.tags = ['exit', 'levels'];
    return v;
  },
  tm(a, s) {
    const k = s.k1h, an = analogs(k, 24), bts = btsOf(s), best = bts[0];
    s._bt = bts; s._an = an;
    if (!an) { const v = lean(null, 15); v.headline = 'אין מספיק היסטוריה לאנלוגים'; v.args = ['פחות מחמישה מצבים דומים בעבר']; v.reinforce = ''; v.different = 'בלי מדגם אין לי מה להגיד.'; v.invalid = ''; v.watching = []; v.tags = ['stats']; return v; }
    const dir = an.up > 0.6 ? 'long' : an.up < 0.4 ? 'short' : null;
    const v = lean(dir, 30 + Math.abs(an.up - 0.5) * 120 * Math.min(1, an.n / 20));
    v.headline = `ב-${an.n} מצבים דומים בעבר: ${Math.round(an.up * 100)}% עלו אחרי 24 שעות, חציון ${an.med >= 0 ? '+' : ''}${an.med.toFixed(2)} ATR`;
    v.args = [
      `טווח 80% מהמקרים: ${an.cone[24].p10.toFixed(1)} עד ${an.cone[24].p90 >= 0 ? '+' : ''}${an.cone[24].p90.toFixed(1)} ATR, ≈ ${fmt(an.price + an.cone[24].p10 * an.atr)} עד ${fmt(an.price + an.cone[24].p90 * an.atr)}`,
      `האסטרטגיה הכי טובה בשעה על ${a.name}: ${best.name}: ${best.n} עסקאות, ${Math.round(best.win * 100)}% הצלחה, ${best.avgR >= 0 ? '+' : ''}${best.avgR.toFixed(2)}R בממוצע`,
      `הכי חלשה: ${bts[bts.length - 1].name}, ${bts[bts.length - 1].avgR.toFixed(2)}R`,
    ];
    v.reinforce = `המצב הנוכחי (RSI, מתיחה מ-EMA50, שיפוע) הכי דומה למה שהיה ב-${an.when.slice(0, 2).map(t => new Date(t).toLocaleDateString('he-IL')).join(' וב-')}.`;
    v.different = an.n < 15 ? 'המדגם קטן. אני מציגה את זה כהערכה, לא כחוק.' : 'ההיסטוריה לא יודעת על האירועים של השבוע. היא רק אומרת מה קורה בדרך כלל.';
    v.invalid = 'כשהמחיר יוצא מהקונוס של 80%';
    v.watching = bts.map(b => ({ label: b.name, value: `${b.n} · ${Math.round(b.win * 100)}% · ${b.avgR.toFixed(2)}R` }));
    v.tags = ['stats', 'history'];
    return v;
  },
  risk(a, s) {
    const h = s.rep1h, h4 = s.rep4h || h, e = nextEvent(), hrs = hoursTo(e), pair = PAIR[a.id];
    const ps = market[pair], corrSame = ps && ps.rep1h && ps.rep1h.trend === h.trend;
    const htfDir = h4.trend === 'up' ? 'long' : h4.trend === 'down' ? 'short' : null;
    let dir = htfDir, conf = 40;
    if (hrs < 2) { dir = null; conf = 15; }
    if (h.atrRatio > 1.8) conf -= 10;
    const v = lean(dir, conf);
    v.headline = htfDir ? `מותר לשקול רק ${dirHe(htfDir)}: זו המגמה של 4 שעות` : 'אין מגמה גבוהה ברורה: גודל פוזיציה מינימלי';
    v.args = [
      `ATR שעה ${fmt(h.atr)}, פי ${h.atrRatio.toFixed(2)} מהממוצע${h.atrRatio > 1.6 ? ': תנודתיות גבוהה' : ''}`,
      e ? `האירוע הבא בעוד ${hrs.toFixed(1)} שעות${hrs < 1 ? ': בתוך חלון 60 הדקות, לא נכנסים' : ''}` : 'אין אירוע ידוע קרוב',
      ps && ps.rep1h ? `${byId(pair).name} באותו כיוון, ${trendHe(ps.rep1h.trend)}. ${corrSame ? 'שתי עסקאות = אותו הימור פעמיים' : 'אין כפילות'}` : 'אין נתון על הנכס המתואם',
    ];
    v.reinforce = FACTS.find(f => f.id === 'htf').text;
    v.different = FACTS.find(f => f.id === 'shorts').text + (htfDir === 'long' ? ' כרגע המגמה הגבוהה עולה, אז שורט כאן חוזר על אותה טעות.' : '');
    v.invalid = 'אם הסטופ גדול מ-2 ATR, מקטינים פוזיציה';
    v.watching = [{ label: 'ATR שעה', value: fmt(h.atr) }, { label: 'יחס ATR', value: h.atrRatio.toFixed(2) }, { label: 'מגמת 4H', value: trendHe(h4.trend) }, { label: 'מתאם', value: byId(pair).name + (corrSame ? ' · אותו כיוון' : ' · שונה') }];
    v.tags = ['risk', 'short', 'correlation'];
    return v;
  },
  smc(a, s) {
    const h = s.rep1h, st = h.st, b = st.bos, h4 = s.rep4h || h;
    const liqUp = h.liq.filter(x => x.side === 'buy' && x.p > h.price).sort((x, y) => x.p - y.p)[0], liqDn = h.liq.filter(x => x.side === 'sell' && x.p < h.price).sort((x, y) => y.p - x.p)[0];
    let dir = st.bias === 'up' ? 'long' : st.bias === 'down' ? 'short' : null, conf = 45;
    if (b && b.choch) { dir = b.dir === 'up' ? 'long' : 'short'; conf = 62; }
    if (dir && h4.st.bias !== 'range' && ((h4.st.bias === 'up') !== (dir === 'long'))) conf -= 15;
    const v = lean(dir, conf);
    const labs = st.pts.slice(-4).map(p => p.lab).join(' → ');
    v.headline = b ? `${b.choch ? 'CHoCH' : 'BOS'} ${b.dir === 'up' ? 'עולה: סגירה מעל' : 'יורד: סגירה מתחת ל-'}${b.dir === 'up' ? ' ' : ''}${fmt(b.level)}` : `מבנה ${st.bias === 'up' ? 'עולה' : st.bias === 'down' ? 'יורד' : 'צדדי'}: ${labs}`;
    v.args = [
      `רצף נקודות הקיצון האחרונות, שעה: ${labs || 'אין'}`,
      liqUp ? `נזילות מעל: שיאים שווים ב-${fmt(liqUp.p)}` : 'אין שיאים שווים מעל',
      liqDn ? `נזילות מתחת: שפלים שווים ב-${fmt(liqDn.p)}` : 'אין שפלים שווים מתחת',
    ];
    const g = h.gaps[h.gaps.length - 1];
    v.reinforce = g ? `FVG ${g.dir === 'up' ? 'עולה' : 'יורד'} לא מולא ב-${fmt(g.bot)}–${fmt(g.top)}: המחיר נוטה לחזור אליו.` : 'אין FVG פתוח בשעה, המבנה נקי.';
    v.different = liqUp && liqDn ? `השוק כנראה ילך קודם לאסוף נזילות ב-${fmt(Math.abs(liqUp.p - h.price) < Math.abs(h.price - liqDn.p) ? liqUp.p : liqDn.p)}, ורק אז יחליט כיוון.` : 'אני לא סומכת על ממוצעים. רק על שיאים ושפלים.';
    v.invalid = `שבירה של ${dir === 'long' ? 'השפל האחרון' : 'השיא האחרון'} (${fmt(dir === 'long' ? (st.lows[st.lows.length - 1] || {}).p : (st.highs[st.highs.length - 1] || {}).p)})`;
    v.watching = [{ label: 'מבנה 1H', value: st.bias }, { label: 'מבנה 4H', value: h4.st.bias }, { label: 'BOS', value: b ? (b.choch ? 'CHoCH ' : 'BOS ') + fmt(b.level) : 'אין' }, { label: 'נזילות מעל', value: liqUp ? fmt(liqUp.p) : '—' }, { label: 'נזילות מתחת', value: liqDn ? fmt(liqDn.p) : '—' }];
    v.tags = ['structure', 'levels'];
    return v;
  },
  devil(a, s, others) {
    const h = s.rep1h, votes = (others || []).filter(x => x.agent !== 'devil'), L = votes.filter(x => x.stance === 'long').length, S = votes.filter(x => x.stance === 'short').length;
    const maj = L > S ? 'long' : S > L ? 'short' : null;
    const v = lean(maj ? (maj === 'long' ? 'short' : 'long') : null, 35);
    const pts = [];
    if (maj === 'long' && h.rsi > 62) pts.push(`RSI כבר ${h.rsi.toFixed(0)}. קונים בסוף התנועה?`);
    if (maj === 'short' && h.rsi < 38) pts.push(`RSI כבר ${h.rsi.toFixed(0)}. מוכרים בתחתית?`);
    if (Math.abs(h.stretch) > 2) pts.push(`המחיר במרחק ${Math.abs(h.stretch).toFixed(1)} ATR מ-EMA50. התנועה כבר קרתה.`);
    const e = nextEvent(); if (hoursTo(e) < 72) pts.push(`יש ${cut(e.e, 40)} בעוד ${hoursTo(e).toFixed(0)} שעות. כל הניתוח הזה תלוי בו.`);
    pts.push(FACTS.find(f => f.id === 'score').text);
    if (maj === 'short') pts.push(FACTS.find(f => f.id === 'shorts').text);
    v.headline = maj ? `כולם אומרים ${dirHe(maj)}? אז הנה למה זה יכול להיכשל` : 'אין רוב. אז אף אחד פה לא באמת יודע';
    v.args = pts.slice(0, 3);
    v.reinforce = 'העסקאות הכי גרועות שלך נפתחו כשכולם הסכימו.';
    v.different = 'אני לא חושב שהשוק יתהפך. אני חושב שהביטחון כאן גבוה מדי ביחס למדגם.';
    v.invalid = 'אם TP1 יושג לפני שהסטופ ייגע, אודה בטעות';
    v.watching = pts.map((p, i) => ({ label: 'נקודה ' + (i + 1), value: p.slice(0, 48) }));
    v.tags = ['stats', 'short'];
    return v;
  },
};

// ===== עדשות נוספות (חדר המסחר המורחב ושאר החדרים) =====
Object.assign(VIEWS, {
  momentum(a, s, o, ag) {
    const h = s.rep1h, c = h.series.c, roc = (c[c.length - 1] - c[c.length - 13]) / h.atr, accel = h.macdH != null && h.macdPrev != null ? h.macdH - h.macdPrev : 0;
    let dir = null, conf = 35;
    if (h.rsi > 55 && h.macdH > 0) { dir = 'long'; conf = 45 + Math.min(20, (h.rsi - 55)); }
    if (h.rsi < 45 && h.macdH < 0) { dir = 'short'; conf = 45 + Math.min(20, (45 - h.rsi)); }
    if (dir && ((dir === 'long' && accel < 0) || (dir === 'short' && accel > 0))) conf -= 12;
    if (h.rsi > 78 || h.rsi < 22) conf -= 10;
    const v = lean(dir, conf);
    v.headline = dir ? `המומנטום ${dir === 'long' ? 'עולה' : 'יורד'}: RSI ${h.rsi.toFixed(0)}, MACD ${h.macdH > 0 ? 'חיובי' : 'שלילי'}${(dir === 'long') === (accel > 0) ? ' ומתחזק' : ' אבל נחלש'}` : `אין מומנטום ברור: RSI ${h.rsi.toFixed(0)} באמצע`;
    v.args = [`קצב שינוי 12 נרות: ${sg(roc, 1)} ATR`, `היסטוגרמת MACD ${sg(h.macdH, 3)}, לפני נר: ${sg(h.macdPrev || 0, 3)}`, h.rsi > 70 ? 'RSI מעל 70: קנייה מוגזמת. מומנטום חזק, אבל כניסה חדשה כאן יקרה' : h.rsi < 30 ? 'RSI מתחת ל-30: מכירה מוגזמת' : 'RSI בטווח הרגיל, אין קיצון'];
    v.reinforce = 'מומנטום שמתחזק בכיוון המגמה הוא הסימן שהתנועה עוד לא נגמרה.';
    v.different = accel && dir && ((dir === 'long') !== (accel > 0)) ? 'הכוח יורד גם אם הכיוון נכון. זה לא זמן להיכנס, זה זמן לחכות למשיכה.' : 'אני מסתכל על הקצב, לא על הרמה. מחיר יכול להיות גבוה ועדיין להמשיך.';
    v.invalid = `היסטוגרמת MACD שמחליפה סימן`;
    v.watching = [{ label: 'RSI 1H', value: h.rsi.toFixed(0) }, { label: 'MACD hist', value: sg(h.macdH, 3) }, { label: 'ROC 12', value: sg(roc, 1) + ' ATR' }];
    v.tags = ['momentum']; return v;
  },
  volume(a, s, o, ag) {
    const k = s.k1h, m = s.rep5 || s.rep1h, h = s.rep1h, n = k.length, vols = k.slice(-21, -1).map(x => x.v || 0), avg = vols.reduce((x, y) => x + y, 0) / (vols.length || 1), lastV = k[n - 1].v || 0;
    let obv = 0; const ob = [0]; for (let i = Math.max(1, n - 40); i < n; i++) { obv += (k[i].c > k[i - 1].c ? 1 : k[i].c < k[i - 1].c ? -1 : 0) * (k[i].v || 0); ob.push(obv); }
    const hasV = avg > 0, above = m.price > m.vwap, obvUp = ob[ob.length - 1] > ob[Math.floor(ob.length / 2)];
    const dir = !hasV ? (above ? 'long' : 'short') : (above && obvUp ? 'long' : !above && !obvUp ? 'short' : null);
    const v = lean(dir, hasV ? (dir ? 52 : 30) : 30);
    v.headline = `${above ? 'הקונים' : 'המוכרים'} שולטים ביום: המחיר ${above ? 'מעל' : 'מתחת ל'}-VWAP ${fmt(m.vwap)}`;
    v.args = [hasV ? `נפח הנר האחרון פי ${(lastV / avg).toFixed(1)} מהממוצע של 20 נרות` : 'אין נתוני נפח במקור הזה, אין מקור, אז אני נשען רק על VWAP', hasV ? `OBV ב-40 נרות: ${obvUp ? 'עולה, כסף נכנס' : 'יורד, כסף יוצא'}` : 'OBV לא זמין', `מרחק מ-VWAP: ${((m.price - m.vwap) / m.atr).toFixed(1)} ATR`];
    v.reinforce = hasV && lastV > avg * 1.8 ? 'זינוק נפח מאשר שהתנועה אמיתית ולא רק מרווח דק.' : 'בלי נפח חריג, תנועה חדה יכולה להיות שווא.';
    v.different = 'הגרף מראה לאן המחיר הלך. הנפח מראה כמה אנשים באמת הסכימו.';
    v.invalid = `חזרה ${above ? 'מתחת' : 'מעל'} ל-VWAP עם נפח`;
    v.watching = [{ label: 'VWAP', value: fmt(m.vwap) }, { label: 'נפח/ממוצע', value: hasV ? (lastV / avg).toFixed(1) : 'אין מקור' }, { label: 'OBV', value: hasV ? (obvUp ? 'עולה' : 'יורד') : '—' }];
    v.tags = ['volume', 'entry']; return v;
  },
  fib(a, s, o, ag) {
    const h = s.rep1h, f = h.fb, rng = f.hi - f.lo || 1, pos = f.down ? (h.price - f.lo) / rng : (f.hi - h.price) / rng;
    const near = f.lv.slice(1, 6).sort((x, y) => Math.abs(x.p - h.price) - Math.abs(y.p - h.price))[0], dAtr = Math.abs(near.p - h.price) / h.atr;
    const ps = h.psych.slice().sort((x, y) => Math.abs(x - h.price) - Math.abs(y - h.price))[0];
    let dir = null, conf = 32;
    if (pos > 0.5 && pos < 0.79 && dAtr < 0.6) { dir = f.down ? 'short' : 'long'; conf = 55; }
    const v = lean(dir, conf);
    v.headline = `${f.down ? 'תיקון עולה בתוך ירידה' : 'תיקון יורד בתוך עלייה'}: המחיר ב-${(pos * 100).toFixed(0)}% מהתנועה`;
    v.args = [`הרמה הקרובה: ${(near.r * 100).toFixed(1)}% ב-${fmt(near.p)}, ${dAtr.toFixed(1)} ATR`, `התנועה: מ-${fmt(f.down ? f.hi : f.lo)} ל-${fmt(f.down ? f.lo : f.hi)}`, `רמה עגולה קרובה: ${fmt(ps)}`];
    v.reinforce = pos > 0.5 && pos < 0.79 ? 'אזור 50%–61.8% הוא המקום שבו תיקון בתוך מגמה נוטה להיעצר. כאן הסיכוי הכי טוב.' : 'מחוץ לאזור הזהב של 50%–61.8% היחס בין סיכון לסיכוי פחות טוב.';
    v.different = 'פיבו עובד כשהוא חופף לרמה אחרת. רמת פיבו לבד היא רק קו.';
    v.invalid = `סגירה מעבר ל-78.6%, ${fmt(f.lv[5].p)}: התיקון הפך להיפוך`;
    v.watching = f.lv.map(x => ({ label: (x.r * 100).toFixed(1) + '%', value: fmt(x.p) }));
    v.tags = ['levels', 'fib']; return v;
  },
  corr(a, s, o, ag) {
    const pid = PAIR[a.id], p = market[pid], h = s.rep1h, c = retCorr(a.id, pid);
    if (!p || !p.rep1h) return meta(`אין נתונים על ${byId(pid).name}`, ['אין מקור'], { tags: ['correlation'] });
    const same = p.rep1h.trend === h.trend && h.trend !== 'range', dir = same ? (h.trend === 'up' ? 'long' : 'short') : null;
    const v = lean(dir, same ? 50 : 30);
    v.headline = `${a.name} ו${byId(pid).name}: ${same ? 'מאשרים זה את זה' : 'לא מסכימים'}${c ? `, מתאם ${c.r.toFixed(2)}` : ''}`;
    v.args = [`מגמת שעה: ${a.name} ${trendHe(h.trend)}, ${byId(pid).name} ${trendHe(p.rep1h.trend)}`, c ? `מתאם תשואות שעתיות ב-${c.n} נרות: ${c.r.toFixed(2)}${c.r > 0.7 ? ': כמעט אותו נכס' : c.r < 0.3 ? ': נפרדים' : ''}` : 'אין מספיק נרות חופפים למתאם', `שינוי 24 נרות: ${a.name} ${sg(h.ch)}%, ${byId(pid).name} ${sg(p.rep1h.ch)}%`];
    v.reinforce = same ? 'כששני הנכסים הקשורים זזים יחד, התנועה רחבה ולא מקרית.' : `כשהזוג לא מסכים, אחד מהם טועה. לרוב זה ${Math.abs(h.ch) < Math.abs(p.rep1h.ch) ? a.name : byId(pid).name} שמפגר.`;
    v.different = ag && ag.room === 'risk' ? fact('dup') : 'אני לא מסתכל על הגרף. אני מסתכל אם השכן מסכים איתו.';
    v.invalid = `${byId(pid).name} שובר נגד הכיוון`;
    v.watching = [{ label: 'מתאם', value: c ? c.r.toFixed(2) : 'אין מקור' }, { label: byId(pid).name, value: fmt(p.price) }];
    v.tags = ['correlation']; return v;
  },
  regime(a, s, o, ag) {
    const h = s.rep1h, er = effRatio(h.series.c, 20), vol = h.atrRatio > 1.6, kind = vol ? 'תנודתי' : er > 0.35 ? 'מגמתי' : 'צדדי';
    const dir = kind === 'מגמתי' && h.trend !== 'range' ? (h.trend === 'up' ? 'long' : 'short') : null;
    const v = lean(dir, kind === 'מגמתי' ? 50 : 25);
    v.headline = `המשטר עכשיו: ${kind}, יעילות ${er.toFixed(2)}, ATR פי ${h.atrRatio.toFixed(1)}`;
    v.args = [`יחס יעילות 20 נרות: ${er.toFixed(2)}. מעל 0.35 = תנועה ישרה, מתחת = זיגזג`, `תנודתיות: ATR פי ${h.atrRatio.toFixed(2)} מהממוצע של 100 נרות`, kind === 'מגמתי' ? 'במשטר מגמתי: משיכות לממוצע ופריצות עובדות' : kind === 'צדדי' ? 'במשטר צדדי: קונים בתחתית הטווח, מוכרים בראש. פריצות נכשלות' : 'במשטר תנודתי: סטופ רחב יותר וגודל קטן יותר'];
    v.reinforce = 'אותה אסטרטגיה יכולה להרוויח במשטר אחד ולהפסיד באחר. קודם מזהים את המשטר.';
    v.different = kind === 'צדדי' ? 'מי שמחפש פריצה עכשיו ייתפס בשווא.' : kind === 'תנודתי' ? 'הכל נכון, רק שהרעש גדול. הסטופ הרגיל ייפגע מרעש.' : 'אל תילחמו במגמה.';
    v.invalid = 'יחס יעילות שיורד מתחת ל-0.2';
    v.watching = [{ label: 'משטר', value: kind }, { label: 'יעילות', value: er.toFixed(2) }, { label: 'ATR יחסי', value: h.atrRatio.toFixed(2) }];
    v.tags = ['regime', 'vol']; return v;
  },
  stats(a, s, o, ag) {
    const c = s.k1h.map(x => x.c), r = trendVsMR(c), h = s.rep1h;
    const tf = r.p > 0.54, mr = r.p < 0.46, dir = tf && h.trend !== 'range' ? (h.trend === 'up' ? 'long' : 'short') : mr && Math.abs(h.stretch) > 2 ? (h.stretch > 0 ? 'short' : 'long') : null;
    const v = lean(dir, 30 + Math.abs(r.p - 0.5) * 150 * Math.min(1, r.n / 120));
    v.headline = `ב-${r.n} בדיקות על ${a.name}: ${Math.round(r.p * 100)}% מהפעמים 12 השעות הבאות המשיכו את 12 הקודמות`;
    v.args = [tf ? 'הנכס נוטה להמשיך מגמה' : mr ? 'הנכס נוטה לחזור לממוצע' : 'אין נטייה ברורה: קרוב ל-50%', `גודל המדגם: ${r.n}. ${r.n < 100 ? 'קטן, זו הערכה' : 'סביר'}`, `מתיחה עכשיו: ${h.stretch.toFixed(1)} ATR מ-EMA50`];
    v.reinforce = 'לפני שמאמינים לאסטרטגיה, שואלים: כמה עסקאות יש מאחוריה?';
    v.different = fact('sample');
    v.invalid = 'אם הנטייה מתהפכת בחודש הבא, זה סימן שהיא לא יציבה';
    v.watching = [{ label: 'המשכיות', value: Math.round(r.p * 100) + '%' }, { label: 'מדגם', value: r.n }];
    v.tags = ['stats']; return v;
  },
  mtf(a, s, o, ag) {
    const m = s.rep5 || s.rep1h, h = s.rep1h, h4 = s.rep4h || h, tr = [m.trend, h.trend, h4.trend], up = tr.filter(t => t === 'up').length, dn = tr.filter(t => t === 'down').length;
    const dir = up >= 2 && dn === 0 ? 'long' : dn >= 2 && up === 0 ? 'short' : null;
    const v = lean(dir, dir ? 40 + 12 * Math.max(up, dn) : 25);
    v.headline = `5 דק' ${trendHe(m.trend)} · שעה ${trendHe(h.trend)} · 4 שעות ${trendHe(h4.trend)}`;
    v.args = [up === 3 || dn === 3 ? 'שלושת הטווחים מיושרים. זה המצב הכי נקי' : dir ? 'שני טווחים מסכימים והשלישי לא נגד' : 'הטווחים לא מסכימים', `4 שעות: המחיר ${h4.price > h4.ma.e50 ? 'מעל' : 'מתחת ל'}-EMA50, ${fmt(h4.ma.e50)}`, `RSI: 5 דק' ${m.rsi.toFixed(0)}, שעה ${h.rsi.toFixed(0)}, 4 שעות ${h4.rsi.toFixed(0)}`];
    v.reinforce = fact('htf');
    v.different = 'הטווח הנמוך אומר מתי. הטווח הגבוה אומר אם בכלל.';
    v.invalid = 'מגמת 4 שעות שמתהפכת';
    v.watching = [{ label: '5m', value: trendHe(m.trend) }, { label: '1H', value: trendHe(h.trend) }, { label: '4H', value: trendHe(h4.trend) }];
    v.tags = ['trend', 'htf']; return v;
  },
  pattern(a, s, o, ag) {
    const k = s.k1h, cd = candle(k, k.length - 1), h = s.rep1h, atLvl = (h.lv.sup[0] && h.price - h.lv.sup[0].p < 0.6 * h.atr) || (h.lv.res[0] && h.lv.res[0].p - h.price < 0.6 * h.atr);
    const v = lean(cd.dir, cd.dir ? (atLvl ? 52 : 38) : 20);
    v.headline = `הנר האחרון, שעה: ${cd.name}${atLvl && cd.dir ? ' ליד רמה' : ''}`;
    v.args = [cd.what, atLvl ? 'הנר נוצר ליד תמיכה או התנגדות, וזה נותן לו משקל' : 'הנר לא ליד רמה, אז המשקל שלו קטן', `נר קודם: ${candle(k, k.length - 2).name}`];
    v.reinforce = 'תבנית נר היא טריגר, לא סיבה. היא עובדת כשהיא במקום הנכון.';
    v.different = 'נר אחד לא מבטל מגמה. הוא רק אומר מה קרה בשעה האחרונה.';
    v.invalid = 'הנר הבא שסוגר נגד התבנית';
    v.watching = [{ label: 'נר אחרון', value: cd.name }, { label: 'ליד רמה', value: atLvl ? 'כן' : 'לא' }];
    v.tags = ['pattern', 'entry']; return v;
  },
  siggen(a, s, o, ag) {
    const h = s.rep1h, h4 = s.rep4h || h, m = s.rep5 || h, d = h4.trend === 'up' && h.trend !== 'down' ? 'long' : h4.trend === 'down' && h.trend !== 'up' ? 'short' : null;
    if (!d) { const v = lean(null, 20); v.headline = 'אין איתות: אין מגמה ב-4 שעות'; v.args = [`4 שעות ${trendHe(h4.trend)}, שעה ${trendHe(h.trend)}`, 'כלל: איתות רק בכיוון המגמה הגבוהה']; v.reinforce = fact('htf'); v.different = 'עדיף בלי איתות מאשר איתות נגד המגמה.'; v.invalid = ''; v.watching = []; v.tags = ['signal']; return v; }
    const p = plan(h, d), pull = Math.abs(m.price - m.ma.e13) < 0.5 * m.atr, stretch = Math.abs(h.stretch) > 3;
    const v = lean(stretch ? null : d, stretch ? 25 : pull ? 62 : 45);
    v.headline = stretch ? `איתות ${dirHe(d)} בהמתנה: מתוח ${h.stretch.toFixed(1)} ATR` : `איתות ${dirHe(d)}: כניסה ${fmt(p.entry)}, סטופ ${fmt(p.stop)}, TP1 ${fmt(p.tps[0])}`;
    v.args = [`מגמת 4 שעות ${trendHe(h4.trend)}, שעה ${trendHe(h.trend)}`, pull ? 'המחיר ליד EMA13 ב-5 דקות: נקודת כניסה טובה' : 'המחיר רחוק מ-EMA13: עדיף לחכות למשיכה', p.obstacle ? `מכשול ב-${fmt(p.obstacle)} לפני TP1` : 'הדרך ל-TP1 פנויה'];
    v.reinforce = 'מגמה, משיכה, טריגר. שלושה שלבים, בסדר הזה.';
    v.different = 'אני לא מחפש את הרגע המושלם. אני מחפש איתות שעומד בכללים.';
    v.invalid = `סגירת שעה מעבר לסטופ ${fmt(p.stop)}`; v.plan = p;
    v.watching = [{ label: 'כניסה', value: fmt(p.entry) }, { label: 'סטופ', value: fmt(p.stop) }, { label: 'TP1', value: fmt(p.tps[0]) }, { label: 'TP2', value: fmt(p.tps[1]) }];
    v.tags = ['signal', 'entry']; return v;
  },
  scen(a, s, o, ag) {
    const sc = scenarios(s.rep1h), t = sc[0];
    const v = lean(t.prob > 35 ? t.dir : null, t.prob);
    v.headline = `התרחיש המוביל: ${t.name}, ${t.prob}%, הערכה`;
    v.args = sc.map(x => `${x.name}: ${x.prob}% · ${x.factors.filter(f => f.w > 0).map(f => f.t).slice(0, 2).join(', ') || 'אין גורם תומך'}`).slice(0, 3);
    v.reinforce = t.desc + '.';
    v.different = fact('heur');
    v.invalid = sc[1] ? `אם ${sc[1].name} מקבל אישור` : '';
    v.watching = sc.map(x => ({ label: x.name, value: x.prob + '%' }));
    v.tags = ['scenario']; return v;
  },
  trigger(a, s, o, ag) {
    const h = s.rep1h, r = h.lv.res[0], sp = h.lv.sup[0], b = h.st.bos, dr = r ? (r.p - h.price) / h.atr : 9, ds = sp ? (h.price - sp.p) / h.atr : 9;
    const near = Math.min(dr, ds), dir = near > 1 ? null : dr < ds ? (h.trend === 'up' ? 'long' : 'short') : (h.trend === 'down' ? 'short' : 'long');
    const v = lean(dir, near < 0.4 ? 48 : 30);
    v.headline = `הטריגר הקרוב: ${dr < ds ? 'התנגדות ' + fmt(r && r.p) : 'תמיכה ' + fmt(sp && sp.p)} במרחק ${near.toFixed(2)} ATR`;
    v.args = [r ? `התנגדות ${fmt(r.p)}, ${r.n} נגיעות, ${dr.toFixed(2)} ATR` : 'אין התנגדות קרובה', sp ? `תמיכה ${fmt(sp.p)}, ${sp.n} נגיעות, ${ds.toFixed(2)} ATR` : 'אין תמיכה קרובה', b ? `${b.choch ? 'CHoCH' : 'BOS'} אחרון ב-${fmt(b.level)}` : 'אין שבירת מבנה אחרונה'];
    v.reinforce = 'כשהמחיר במרחק פחות מחצי ATR מרמה, ההחלטה מתקרבת. כאן כדאי להיות ער.';
    v.different = 'אני לא אומר לאן. אני אומר איפה. הכיוון יתברר שם.';
    v.invalid = '';
    v.watching = [{ label: 'התנגדות', value: r ? fmt(r.p) : '—' }, { label: 'תמיכה', value: sp ? fmt(sp.p) : '—' }, { label: 'ATR', value: fmt(h.atr) }];
    v.tags = ['levels', 'trigger']; return v;
  },
  quality(a, s, o, ag) {
    const h = s.rep1h, h4 = s.rep4h || h, d = h.trend === 'up' ? 'long' : h.trend === 'down' ? 'short' : null, p = d ? plan(h, d) : null, e = nextEvent();
    const chk = [
      ['מגמת 4 שעות באותו כיוון', !!d && h4.trend === h.trend],
      ['מתיחה מ-EMA50 מתחת ל-3 ATR', Math.abs(h.stretch) <= 3],
      ['אין אירוע בשעה הקרובה', hoursTo(e) > 1],
      ['הדרך ל-TP1 פנויה', !!p && !p.obstacle],
      ['RSI לא בקיצון נגד הכיוון', !(d === 'long' && h.rsi > 75) && !(d === 'short' && h.rsi < 25)],
      ['לא שורט נגד המגמה הגבוהה', !(d === 'short' && h4.trend === 'up')],
    ], ok = chk.filter(x => x[1]).length;
    const v = lean(ok >= 5 ? d : null, 20 + ok * 10);
    v.headline = `רשימת הבדיקה: ${ok} מתוך ${chk.length} עוברים${d ? ' ל' + dirHe(d) : ''}`;
    v.args = chk.filter(x => !x[1]).map(x => '✗ ' + x[0]).concat(chk.filter(x => x[1]).map(x => '✓ ' + x[0])).slice(0, 4);
    v.reinforce = 'רשימת בדיקה לא נותנת רעיון. היא מונעת טעות מוכרת.';
    v.different = ok < 5 ? 'יש סעיף שנכשל. הוועדה לא חוסמת, אבל כדאי שתדע.' : 'כל הסעיפים החשובים עוברים.';
    v.invalid = ''; v.watching = chk.map(x => ({ label: x[0], value: x[1] ? '✓' : '✗' }));
    v.tags = ['quality']; return v;
  },
  seasonal(a, s, o, ag) {
    const k = s.k1h, A = s.rep1h.atr, hr = (new Date(k[k.length - 1].t).getUTCHours() + 1) % 24, ms = [];
    for (let i = 0; i < k.length - 3; i++) if (new Date(k[i].t).getUTCHours() === hr) ms.push((k[i + 2].c - k[i].o) / A);
    const n = ms.length, avg = n ? ms.reduce((x, y) => x + y, 0) / n : 0, up = n ? ms.filter(x => x > 0).length / n : 0.5;
    const dir = n >= 20 && Math.abs(up - 0.5) > 0.1 ? (up > 0.5 ? 'long' : 'short') : null;
    const v = lean(dir, 25 + Math.abs(up - 0.5) * 100);
    v.headline = `בשעה ${String((hr + 2) % 24).padStart(2, '0')}:00, שעון ישראל: ${Math.round(up * 100)}% מהפעמים ${a.name} עלה בשלוש השעות הבאות`;
    v.args = [`ממוצע התנועה: ${sg(avg)} ATR`, `מדגם: ${n} ימים${n < 30 ? '. קטן מדי, לא חוק' : ''}`, `סשן: ${session().name}`];
    v.reinforce = 'יש שעות שהנכס נוטה לזוז בהן. זה עוזר לתזמן, לא לבחור כיוון.';
    v.different = 'עונתיות היא החלשה מכל הראיות. אם היא סותרת את המגמה, המגמה מנצחת.';
    v.invalid = ''; v.watching = [{ label: 'שעה', value: String((hr + 2) % 24).padStart(2, '0') + ':00' }, { label: 'עלה', value: Math.round(up * 100) + '%' }, { label: 'מדגם', value: n }];
    v.tags = ['stats', 'session']; return v;
  },
  volatility(a, s, o, ag) {
    const k = s.k1h, h = s.rep1h, rngs = k.slice(-300).map(x => x.h - x.l).sort((x, y) => x - y), cur = k[k.length - 1].h - k[k.length - 1].l, pc = rngs.findIndex(x => x >= cur) / (rngs.length || 1);
    const v = lean(null, 0);
    v.headline = `התנודתיות ${h.atrRatio > 1.6 ? 'גבוהה' : h.atrRatio < 0.75 ? 'נמוכה' : 'רגילה'}: ATR ${fmt(h.atr)}, פי ${h.atrRatio.toFixed(2)}`;
    v.args = [`הנר האחרון באחוזון ${Math.round(pc * 100)} של 300 הנרות האחרונים`, h.atrRatio > 1.6 ? fact('atrx') : h.atrRatio < 0.75 ? 'תנודתיות נמוכה לרוב באה לפני פריצה. לא יודעים לאיזה כיוון.' : 'אין צורך לשנות יעדים או גודל', `ATR באחוזים: ${(h.atr / h.price * 100).toFixed(2)}% מהמחיר`];
    v.reinforce = 'תנודתיות קובעת את גודל הסטופ, וגודל הסטופ קובע את גודל הפוזיציה.';
    v.different = 'אני לא בוחר כיוון. אני אומר כמה רעש יש בדרך.';
    v.invalid = ''; v.watching = [{ label: 'ATR', value: fmt(h.atr) }, { label: 'יחס', value: h.atrRatio.toFixed(2) }, { label: 'אחוזון נר', value: Math.round(pc * 100) }];
    v.tags = ['vol', 'risk']; return v;
  },
  sessions(a, s, o, ag) {
    const ss = session(), k = s.k1h, h = s.rep1h, day = Math.floor(k[k.length - 1].t / 864e5) * 864e5, asia = k.filter(x => x.t >= day && new Date(x.t).getUTCHours() < 7);
    const ah = asia.length ? Math.max(...asia.map(x => x.h)) : null, al = asia.length ? Math.min(...asia.map(x => x.l)) : null;
    const v = lean(null, 0);
    v.headline = `הסשן עכשיו: ${ss.name}`;
    v.args = [ss.note, ah ? `טווח אסיה היום: ${fmt(al)}–${fmt(ah)}, ${((ah - al) / h.atr).toFixed(1)} ATR. המחיר ${h.price > ah ? 'מעליו' : h.price < al ? 'מתחתיו' : 'בתוכו'}` : 'אין עדיין טווח אסיה להיום', a.id === 'NQ' || a.id === 'SPX' ? 'המדדים נסחרים בשעות המסחר של וול סטריט בלבד, בנתוני Yahoo' : a.id === 'BTC' || a.id === 'ETH' ? 'קריפטו נסחר 24/7, אבל הנזילות הכי גבוהה בחפיפת לונדון וניו יורק' : 'זהב וכסף פעילים בעיקר בלונדון ובניו יורק'];
    v.reinforce = 'אותו איתות בשעה אחרת הוא איתות אחר.';
    v.different = ss.id === 'asia' || ss.id === 'weekend' ? 'בשעות שקטות פריצות נכשלות יותר.' : 'זה הזמן שבו התנועות האמיתיות קורות.';
    v.invalid = ''; v.watching = [{ label: 'סשן', value: ss.name }, { label: 'אסיה גבוה', value: fmt(ah) }, { label: 'אסיה נמוך', value: fmt(al) }];
    v.tags = ['session']; return v;
  },
  macro(a, s, o, ag) {
    const m = morning && MKEY[a.id] ? morning.assets[MKEY[a.id]] : null, nw = (morning && morning.news) || [];
    const fed = nw.find(x => /ריבית|פד/.test(x.h));
    if (!m) return meta(`אין לי ניתוח מאקרו על ${a.name}`, [`לניתוח הבוקר יש סעיפים רק על ${Object.values((morning && morning.assets) || {}).map(x => x.name).join(' ו') || 'אף נכס'}. אין מקור, אז לא ממציאה`, fed ? `הרקע הכללי: ${cut(fed.h, 80)}, ${fed.s}` : 'אין כותרת ריבית בניתוח'], { tags: ['macro'], reinforce: fact('nosrc') });
    const ind = (m.technical.indicators || []).filter(x => /DXY|דולר|תשואה|אג"ח/.test(x.n));
    const v = lean(null, 0);
    v.headline = cut(m.macro && m.macro.key ? m.macro.key : m.technical.trend, 90);
    v.args = ind.map(x => `${x.n}: ${cut(x.v, 60)}`).concat(fed ? [`${cut(fed.h, 70)}, ${fed.s}`] : []).slice(0, 3);
    v.reinforce = ind[0] ? cut(ind[0].what, 140) : '';
    v.different = 'המאקרו לא אומר מתי. הוא אומר לאיזה כיוון הרוח נושבת.';
    v.invalid = 'הפתעה בנתון הבא'; v.watching = ind.map(x => ({ label: x.n, value: cut(x.v, 30) }));
    v.tags = ['macro', 'news']; return v;
  },
  calendar(a, s, o, ag) {
    const ev = eventsWithin(72), hi = ev.filter(x => x.imp === 'גבוה'), e = ev[0], hrs = hoursTo(e);
    const v = lean(null, 0);
    v.headline = e ? `${ev.length} אירועים ב-72 שעות, ${hi.length} בחשיבות גבוהה. הבא בעוד ${hrs < 48 ? hrs.toFixed(1) + ' שעות' : Math.round(hrs / 24) + ' ימים'}` : 'אין אירועים ידועים ב-72 השעות הקרובות';
    v.args = ev.slice(0, 3).map(x => `${new Date(x.ts).toLocaleString('he-IL', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}: ${cut(x.e, 60)}`);
    if (!v.args.length) v.args = ['אין מקור לאירועים נוספים מעבר לניתוח הבוקר'];
    v.reinforce = fact('event60');
    v.different = hrs < 2 ? 'אנחנו בתוך החלון. עדיף לא להיכנס עכשיו.' : 'החלונות האסורים ידועים מראש. מתכננים סביבם.';
    v.invalid = ''; v.watching = ev.slice(0, 5).map(x => ({ label: new Date(x.ts).toLocaleString('he-IL', { weekday: 'short', hour: '2-digit', minute: '2-digit' }), value: cut(x.e, 34) }));
    v.tags = ['event']; return v;
  },
  sentiment(a, s, o, ag) {
    const ups = ASSETS.filter(x => market[x.id] && market[x.id].rep1h && market[x.id].rep1h.ch > 0), all = ASSETS.filter(x => market[x.id] && market[x.id].rep1h);
    const risk = ['BTC', 'ETH', 'NQ', 'SPX'].filter(id => market[id] && market[id].rep1h), riskUp = risk.filter(id => market[id].rep1h.ch > 0).length;
    const v = lean(null, 0);
    v.headline = `רוחב השוק: ${ups.length} מתוך ${all.length} נכסים עלו ב-24 שעות`;
    v.args = [`נכסי סיכון, קריפטו ומדדים: ${riskUp}/${risk.length} עולים. ${riskUp >= 3 ? 'תיאבון לסיכון' : riskUp <= 1 ? 'בריחה מסיכון' : 'מעורב'}`, `זהב: ${market.XAU && market.XAU.rep1h ? sg(market.XAU.rep1h.ch) + '%' : 'אין מקור'}`, 'מדד פחד וחמדנות וזרימות ETF: אין מקור חי, אז אני לא מצטט מספר'];
    v.reinforce = 'כשהכל עולה יחד, זה סנטימנט. כשנכס אחד עולה לבד, זו סיבה ספציפית.';
    v.different = 'הסנטימנט טוב לזיהוי קיצון. באמצע הוא רק רעש.';
    v.invalid = ''; v.watching = all.map(x => ({ label: x.name, value: sg(market[x.id].rep1h.ch) + '%' }));
    v.tags = ['sentiment']; return v;
  },
  headlines(a, s, o, ag) {
    const nw = (morning && morning.news) || [], src = (morning && morning.sources) || [], up = morning ? new Date(morning.updated) : null;
    const v = lean(null, 0);
    v.headline = nw.length ? `${nw.length} כותרות בניתוח הבוקר, מ-${new Set(nw.map(x => x.s)).size} מקורות` : 'אין כותרות, אין מקור';
    v.args = nw.slice(0, 3).map(x => `${cut(x.h, 70)}, ${x.s}`);
    v.reinforce = `לכל טענה בניתוח יש קישור: ${src.length} מקורות. ${up ? 'עודכן ' + up.toLocaleString('he-IL', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : ''}`;
    v.different = 'כותרת היא לא סיבה. אני שואלת: האם המחיר כבר הגיב?';
    v.invalid = ''; v.watching = nw.slice(0, 6).map(x => ({ label: x.s, value: cut(x.h, 40) }));
    v.tags = ['news']; return v;
  },
  quant(a, s, o, ag) {
    const b = btsOf(s), best = b[0], worst = b[b.length - 1];
    const v = lean(null, 0);
    v.headline = `בדיקות עבר על ${a.name}: ${best.name} מובילה, ${sg(best.avgR)}R ב-${best.n} עסקאות`;
    v.args = b.slice(0, 3).map(x => `${x.name}: ${x.n} עסקאות, ${Math.round(x.win * 100)}%, ${sg(x.avgR)}R, PF ${x.pf.toFixed(2)}`);
    v.reinforce = `הכי חלשה: ${worst.name}, ${sg(worst.avgR)}R. עלות 0.05R כלולה בכל עסקה.`;
    v.different = best.n < 20 ? 'פחות מ-20 עסקאות. זה רמז, לא הוכחה.' : 'הבדיקה על כל ההיסטוריה. מחוץ למדגם זה עשוי להיראות אחרת.';
    v.invalid = ''; v.bts = b; v.watching = b.map(x => ({ label: x.name, value: `${x.n} · ${sg(x.avgR)}R` }));
    v.tags = ['stats', 'history']; return v;
  },
  analog(a, s, o, ag) {
    const a12 = analogs(s.k1h, 12), a48 = analogs(s.k1h, 48);
    if (!a12 || !a48) return meta('אין מספיק היסטוריה לאנלוגים', ['פחות מחמישה מצבים דומים'], { tags: ['history'] });
    const agree = (a12.up > 0.5) === (a48.up > 0.5), dir = agree && Math.abs(a48.up - 0.5) > 0.12 ? (a48.up > 0.5 ? 'long' : 'short') : null;
    const v = lean(dir, 30 + Math.abs(a48.up - 0.5) * 100);
    v.headline = `12 שעות: ${Math.round(a12.up * 100)}% עלו · 48 שעות: ${Math.round(a48.up * 100)}% עלו`;
    v.args = [`חציון 12 שעות ${sg(a12.med)} ATR, 48 שעות ${sg(a48.med)} ATR`, `${a48.n} מצבים דומים. הקרוב ביותר: ${new Date(a48.when[0]).toLocaleDateString('he-IL')}`, agree ? 'שני הטווחים מסכימים' : 'הטווח הקצר והארוך לא מסכימים: תנועה קצרה נגד הכיוון הארוך'];
    v.reinforce = 'אנלוג טוב הוא מצב שדומה בכמה תכונות, לא רק במחיר.';
    v.different = 'העבר לא חוזר בדיוק. הוא רק מראה את טווח האפשרויות.';
    v.invalid = 'יציאה מהקונוס של 80%'; v.an = a48; v.watching = [{ label: '12h עלו', value: Math.round(a12.up * 100) + '%' }, { label: '48h עלו', value: Math.round(a48.up * 100) + '%' }, { label: 'מדגם', value: a48.n }];
    v.tags = ['history', 'stats']; return v;
  },
  replay(a, s, o, ag) {
    const v = meta(s.replay ? `שחזור פעיל: ${new Date(s.replay).toLocaleString('he-IL')}` : 'מצב שחזור: מחזירים את השוק לנקודה בעבר', [
      'בוחרים תאריך, כל הסוכנים מנתחים רק את מה שהיה ידוע אז', 'אחר כך חושפים מה קרה ב-24 השעות הבאות', `דיוק היסטורי שחושב עד עכשיו: ${H.done}/${H.total || '?'} נקודות`], { tags: ['history'] });
    v.reinforce = 'הדרך הכי כנה לבדוק סוכן: לשאול אותו על עבר שהוא לא ראה.';
    v.different = 'בשחזור קל להיות חכם בדיעבד. לכן הסוכנים לא רואים את העתיד עד שאתה חושף.';
    return v;
  },
  walkfwd(a, s, o, ag) {
    const k = s.k1h, cut65 = Math.floor(k.length * 0.65), rows = Object.keys(FAMS).map(f => { const g = { fam: f, a: f === 'emaX' ? 7 : f === 'pull' ? 50 : f === 'rsiR' ? 14 : 20, b: f === 'emaX' ? 13 : f === 'pull' ? 10 : f === 'rsiR' ? 30 : 0, stop: 1.2, tgt: 2, hold: 40 }; return { f, tr: backtestG(k, g, 60, cut65), te: backtestG(k, g, cut65, k.length) }; });
    const held = rows.filter(r => r.tr.avgR > 0 && r.te.avgR > 0 && r.te.n >= 10);
    const v = meta(`${held.length} מתוך ${rows.length} אסטרטגיות הבסיס החזיקו גם מחוץ למדגם`, rows.map(r => `${FAMS[r.f].name}: אימון ${sg(r.tr.avgR)}R, ${r.tr.n} → בדיקה ${sg(r.te.avgR)}R, ${r.te.n}`).slice(0, 4), { tags: ['stats'] });
    v.reinforce = 'אימון = 65% הראשונים. בדיקה = 35% האחרונים, שהאסטרטגיה לא ראתה.';
    v.different = 'אם התוצאה נעלמת מחוץ למדגם, היא לא הייתה אמיתית.';
    v.watching = rows.map(r => ({ label: FAMS[r.f].name, value: `${sg(r.tr.avgR)} → ${sg(r.te.avgR)}` }));
    return v;
  },
  drawdown(a, s, o, ag) {
    const b = btsOf(s), rows = b.map(x => ({ name: x.name, dd: x.dd, ls: streaks(x.trades.map(t => t.r)), n: x.n }));
    const v = meta(`הרצף הכי גרוע: ${Math.max(...rows.map(r => r.ls))} הפסדים ברצף, משיכה של ${Math.min(...rows.map(r => r.dd)).toFixed(1)}R`, rows.map(r => `${r.name}: משיכה ${r.dd.toFixed(1)}R, רצף ${r.ls} הפסדים`).slice(0, 3), { tags: ['risk', 'stats'] });
    v.reinforce = 'גם אסטרטגיה טובה עוברת רצפי הפסדים. אם לא מוכנים לרצף, נוטשים אותה בדיוק לפני שהיא מתאוששת.';
    v.different = 'אני לא שואל כמה מרוויחים. אני שואל כמה כואב בדרך.';
    v.watching = rows.map(r => ({ label: r.name, value: `${r.dd.toFixed(1)}R · ${r.ls}` }));
    return v;
  },
  sizing(a, s, o, ag) {
    const h = s.rep1h, d = h.trend === 'down' ? 'short' : 'long', p = plan(h, d), acct = specAccount(), eq = acct || 10000, risk = eq * 0.01, lf = lotsFor(a.id, risk, p.r), sp = spec(a.id), eqTxt = eq.toLocaleString('en-US') + '$' + (acct ? '' : ', דוגמה');
    const lotsTxt = lf ? (lf.lots >= 0.01 ? lf.lots.toFixed(2) + ' לוט' : 'פחות מ-0.01 לוט') : 'אין מחיר';
    const v = meta(`לסכן 1% מ-${eqTxt}: ${lotsTxt} ב-${sp ? sp.sym : a.en}`, [`מרחק סטופ: ${fmt(p.r)}, ${p.rAtr.toFixed(1)} ATR. כל 0.01 לוט מסכן ${lf ? specMoney(lf.per) : 'אין מקור'}`, sp ? `מפרט: לוט = ${sp.size.toLocaleString('en-US')} ${sp.unit}${sp.custom ? ', עדכנת' : ', מפרט נפוץ. בדוק אצל הברוקר שלך'}` : 'מפרט: אין מקור', lf && lf.lots < 0.01 ? 'הסטופ רחב מדי לסיכון הזה: גם הלוט הקטן ביותר מסכן יותר מ-1%' : `שווי הפוזיציה: ${lf ? specMoney((notional(a.id, lf.lots) || 0)) : '—'}`], { tags: ['risk'] });
    v.reinforce = 'סטופ רחב = פוזיציה קטנה. ככה הסיכון נשאר 1% בכל מצב.';
    v.different = 'אף אחד לא מפסיד חשבון מעסקה אחת. מפסידים מגודל לא נכון שחוזר על עצמו.';
    v.watching = [{ label: 'סטופ', value: fmt(p.r) }, { label: 'לוטים ל-1%', value: lf ? lf.lots.toFixed(2) : '—' }, { label: '0.01 לוט מסכן', value: lf ? specMoney(lf.per) : '—' }];
    return v;
  },
  tails(a, s, o, ag) {
    const k = s.k1h, A = s.rep1h.atr, big = k.slice(-500).filter(x => (x.h - x.l) > 3 * A), gaps = k.slice(-500).filter((x, i, arr) => i && Math.abs(x.o - arr[i - 1].c) > A);
    const v = meta(`ב-500 נרות: ${big.length === 1 ? 'נר אחד גדול' : big.length + ' נרות גדולים'} מ-3 ATR, ${gaps.length === 1 ? 'פער פתיחה אחד' : gaps.length + ' פערי פתיחה'} מעל ATR`, [big.length ? `האחרון: ${new Date(big[big.length - 1].t).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit' })}` : 'אין נרות קיצון בתקופה', `סיכוי לנר קיצון בשעה נתונה: ${(big.length / 5).toFixed(1)}%`, gaps.length ? 'פער פתיחה מדלג מעל הסטופ. הסטופ לא מבטיח את המחיר' : 'אין פערים: הסטופ יבוצע קרוב למחיר'], { tags: ['risk'] });
    v.reinforce = 'הנר הקיצוני הוא זה שמוחק שבוע של רווחים.';
    v.different = 'ממוצעים מסתירים את הזנבות. אני מסתכל רק עליהם.';
    v.watching = [{ label: '>3 ATR', value: big.length }, { label: 'פערים', value: gaps.length }];
    return v;
  },
  cost(a, s, o, ag) {
    const b = btsOf(s), gross = b.map(x => x.avgR + 0.05), flips = b.filter((x, i) => x.avgR < 0 && gross[i] > 0);
    const v = meta(`עלות 0.05R לעסקה: ב-20 עסקאות זה 1R שלם`, [...b.slice(0, 2).map((x, i) => `${x.name}: ${sg(gross[i])}R לפני עלות, ${sg(x.avgR)}R אחרי`), flips.length ? `${flips.length} אסטרטגיות הופכות מרווח להפסד בגלל העלות` : 'אף אסטרטגיה לא הופכת להפסד בגלל עלות'], { tags: ['cost', 'risk'] });
    v.reinforce = fact('cost');
    v.different = 'סטופ צר נראה זול, אבל העלות היא אחוז גדול יותר ממנו.';
    v.watching = b.map((x, i) => ({ label: x.name, value: `${sg(gross[i])} → ${sg(x.avgR)}` }));
    return v;
  },
  evo(a, s, o, ag) {
    const S = evoState(a.id), best = evoBest(a.id), proven = S.hall.length;
    const v = meta(`דור ${S.gen} על ${a.name}: ${proven} גרסאות מוכחות`, [best ? `המובילה: ${best.desc}` : 'עוד לא התחלנו', best ? `אימון ${sg(best.train.avgR)}R, ${best.train.n} · בדיקה ${sg(best.test.avgR)}R, ${best.test.n}` : 'אין מקור', S.log.length ? `אחרון: ${S.log[S.log.length - 1].how} → ${S.log[S.log.length - 1].verdict}` : ''], { tags: ['evo'] });
    v.reinforce = 'שינוי אחד בכל דור, כדי לדעת מה עזר.'; v.different = 'רוב המוטציות נכשלות. זה בסדר, זה המחיר של למידה.';
    v.watching = S.log.slice(-5).reverse().map(l => ({ label: '#' + l.id, value: l.verdict + ' · ' + sg(l.test) + 'R' }));
    return v;
  },
  mutator(a, s, o, ag) {
    const S = evoState(a.id), last = S.log.slice(-6), better = last.filter(l => l.test > 0).length;
    const v = meta(last.length ? `${better} מתוך ${last.length} המוטציות האחרונות הרוויחו מחוץ למדגם` : 'ממתין לדור הראשון', last.slice(-3).reverse().map(l => `#${l.id}: ${l.how}`), { tags: ['evo'] });
    v.reinforce = 'משנים פרמטר אחד, בודקים, ורושמים. בלי זה אין למידה, רק ניחוש.'; v.different = 'מוטציה גדולה מדי היא אסטרטגיה חדשה, לא שיפור.';
    return v;
  },
  validator(a, s, o, ag) {
    const S = evoState(a.id), all = S.pop, ok = all.filter(x => x.proven);
    const v = meta(`${ok.length} מתוך ${all.length} באוכלוסייה עברו את המבחן מחוץ למדגם`, ['תנאי: רווח בבדיקה מעל 0.05R, לפחות 10 עסקאות בבדיקה, ורווח גם באימון', ...ok.slice(0, 2).map(x => `#${x.id}: בדיקה ${sg(x.test.avgR)}R ב-${x.test.n} עסקאות`)], { tags: ['evo', 'stats'] });
    v.reinforce = 'תוצאה מחוץ למדגם היא הראיה היחידה שאני מקבלת.'; v.different = 'גם "מוכחת" פירושה רק: עברה מבחן אחד. השוק משתנה.';
    return v;
  },
  overfit(a, s, o, ag) {
    const S = evoState(a.id), of = S.pop.filter(x => x.overfit), gap = S.pop.length ? S.pop.reduce((t, x) => t + (x.train.avgR - x.test.avgR), 0) / S.pop.length : 0;
    const v = meta(`${of.length} גרסאות מסומנות כהתאמת-יתר. פער ממוצע אימון→בדיקה: ${sg(gap)}R`, of.slice(0, 2).map(x => `#${x.id}: אימון ${sg(x.train.avgR)}R → בדיקה ${sg(x.test.avgR)}R`).concat(['התאמת-יתר = אסטרטגיה שלמדה את הרעש של העבר במקום את הדפוס']), { tags: ['evo', 'stats'] });
    v.reinforce = 'ככל שיש יותר פרמטרים ופחות עסקאות, הסכנה גדלה.'; v.different = 'אסטרטגיה שנראית מושלמת היא החשודה הראשונה.';
    return v;
  },
  crossover(a, s, o, ag) {
    const S = evoState(a.id), x = S.log.filter(l => /הכלאה/.test(l.how)).slice(-3);
    const v = meta(x.length ? `${x.length} הכלאות אחרונות, ${x.filter(l => l.test > 0).length} רווחיות` : 'עוד אין הכלאות: צריך שתי גרסאות טובות מאותה משפחה', x.map(l => `#${l.id}: ${l.how} → ${l.verdict}`), { tags: ['evo'] });
    v.reinforce = 'הסטופ של אחת והיעד של השנייה לפעמים עובדים יחד טוב יותר.'; v.different = 'הכלאה לא תמיד מחברת את הטוב. לפעמים את הרע.';
    return v;
  },
  ranker(a, s, o, ag) {
    const S = evoState(a.id), top = [...S.pop].sort((x, y) => y.test.avgR - x.test.avgR).slice(0, 4);
    const v = meta(top.length ? `הדירוג מחוץ למדגם על ${a.name}` : 'אין עדיין דירוג', top.map((x, i) => `${i + 1}. #${x.id} ${FAMS[x.g.fam].name}: ${sg(x.test.avgR)}R ב-${x.test.n}`), { tags: ['evo'] });
    v.reinforce = 'מדרגת לפי בדיקה, לא לפי אימון.'; v.different = '0.3R על 5 עסקאות שווה פחות מ-0.1R על 40.';
    v.watching = top.map(x => ({ label: '#' + x.id, value: sg(x.test.avgR) + 'R/' + x.test.n }));
    return v;
  },
  archivist(a, s, o, ag) {
    const L = lessons(), ap = L.filter(l => l.status === 'approved'), cand = L.filter(l => l.status === 'candidate');
    const v = meta(`בזיכרון: ${L.length} מסקנות. ${ap.length} מאושרות, ${cand.length} ממתינות לך`, L.slice(-3).reverse().map(l => `${new Date(l.t).toLocaleDateString('he-IL')}: ${cut(l.text, 70)}`), { tags: ['memory'] });
    v.reinforce = 'שום מסקנה לא נמחקת. מה שנדחה עובר לארכיון.'; v.different = 'זיכרון בלי תאריך ומקור הוא רכילות.';
    return v;
  },
  lessons(a, s, o, ag) {
    const cand = lessons('candidate');
    const v = meta(cand.length ? `${cand.length} לקחים מחכים לאישור שלך` : 'אין לקחים ממתינים', cand.slice(-3).map(l => cut(l.text, 80)), { tags: ['memory'] });
    v.reinforce = 'לקח נכנס לשימוש רק אחרי שאתה מאשר.'; v.different = 'לקח טוב מנוסח ככלל: "כש-X, עושים Y".';
    return v;
  },
  mistakes(a, s, o, ag) {
    const h4 = s.rep4h || s.rep1h, shortsAgainst = h4.trend === 'up' ? AGENTS.filter(x => PRICE_LENSES.has(x.lens) && x.room === 'trade').map(x => cachedView(x.id, a.id)).filter(v => v && v.stance === 'short').length : 0;
    const v = meta(shortsAgainst ? `${shortsAgainst} סוכנים בחדר המסחר נוטים לשורט כשמגמת 4 שעות עולה` : 'לא מזהה עכשיו חזרה על טעות מוכרת', [fact('shorts'), fact('htf'), fact('dup')], { tags: ['memory', 'short'] });
    v.reinforce = 'טעות שחוזרת היא לא מזל רע. היא הרגל.'; v.different = 'אני לא שופטת עסקה לפי התוצאה. אני שופטת לפי האם שברנו כלל.';
    return v;
  },
  confirmer(a, s, o, ag) {
    const k = s.k1h, c = k.map(x => x.c), e200 = ema(c, Math.min(200, Math.floor(k.length / 3))), t = btsOf(s).find(x => x.id === 'emaX') || btsOf(s)[0];
    const al = t.trades.filter(x => e200[x.i] != null && Math.sign(c[x.i] - e200[x.i]) === x.dir), ag2 = t.trades.filter(x => e200[x.i] != null && Math.sign(c[x.i] - e200[x.i]) !== x.dir);
    const av = arr => arr.length ? arr.reduce((q, x) => q + x.r, 0) / arr.length : 0;
    const v = meta(`בדיקת הלקח "לא נגד המגמה הגבוהה" על ${a.name}: עם המגמה ${sg(av(al))}R, נגדה ${sg(av(ag2))}R`, [`${t.name}: ${al.length} עסקאות עם המגמה, מעל/מתחת EMA200, ${ag2.length} נגדה`, av(al) > av(ag2) ? 'הנתונים מאשרים את הלקח' : 'על הנכס הזה הנתונים לא מאשרים את הלקח. כדאי לבדוק שוב', al.length + ag2.length < 30 ? 'מדגם קטן: זו הערכה' : 'מדגם סביר'], { tags: ['memory', 'stats'] });
    v.reinforce = 'לקח שלא נבדק מול נתונים הוא רק דעה.'; v.different = 'לפעמים לקח נכון בנכס אחד ושגוי באחר.';
    return v;
  },
  journal(a, s, o, ag) {
    const T = trades(), cl = T.closed, w = cl.filter(x => x.r > 0).length, sum = cl.reduce((q, x) => q + x.r, 0);
    const v = meta(cl.length ? `ביומן של המתחם: ${cl.length} עסקאות סגורות, ${w} ברווח, סה״כ ${sg(sum, 1)}R` : 'מה היומן שלך אומר על מצב כזה', [fact('shorts'), fact('dup'), cl.length ? `עסקאות פתוחות: ${T.open.length}` : fact('cost')], { tags: ['memory', 'risk'] });
    v.reinforce = fact('sample'); v.different = 'אני לא שופטת עסקה לפי התוצאה שלה. אני שואלת אם היא עמדה בתוכנית.';
    const note = noteFor(a.id); if (note) v.note = note.text;
    return v;
  },
  history(a, s, o, ag) {
    const hs = (morning && morning.history || []).filter(x => x.a === MKEY[a.id]), ph = s.rep1h.ph;
    const v = meta(hs.length ? `${hs.length} פסקי בוקר על ${a.name}. האחרון: ${hs[hs.length - 1].v}, ${hs[hs.length - 1].bias}` : `אין פסקי בוקר על ${a.name}, אין מקור`, [ph.pdh ? `אתמול: גבוה ${fmt(ph.pdh)}, נמוך ${fmt(ph.pdl)}` : 'אין נתון על אתמול', ph.pwh ? `שבוע שעבר: גבוה ${fmt(ph.pwh)}, נמוך ${fmt(ph.pwl)}` : 'אין נתון על השבוע שעבר', ...hs.slice(-2).map(x => `${x.d}: ${x.v} ב-${fmt(x.p)}`)], { tags: ['history'] });
    v.reinforce = 'גבוה ונמוך של אתמול הם רמות שכולם רואים.'; v.different = 'השוק זוכר רמות, לא סיפורים.';
    v.watching = [{ label: 'PDH', value: fmt(ph.pdh) }, { label: 'PDL', value: fmt(ph.pdl) }, { label: 'PWH', value: fmt(ph.pwh) }, { label: 'PWL', value: fmt(ph.pwl) }];
    return v;
  },
  trademgr(a, s, o, ag) {
    const t = trades().open.find(x => x.asset === a.id);
    if (!t) return meta(`אין עסקה פתוחה על ${a.name}`, ['פותחים עסקה בחדר "הגנה על ההון" כדי שנעקוב אחריה', fact('tp')], { tags: ['trade'] });
    const st = tradeStatus(t, nextEvent());
    const v = meta(`${dirHe(t.dir)} מ-${fmt(t.entry)}: עכשיו ${sg(st.r)}R`, [...st.rules, ...st.warn].slice(0, 3).concat(st.rules.length + st.warn.length ? [] : ['הכל לפי התוכנית']), { tags: ['trade'] });
    v.reinforce = fact('tp'); v.different = 'אני לא מחליט אם לצאת. אני מזכיר את הכללים שקבעת מראש.';
    v.watching = [{ label: 'R', value: sg(st.r) }, { label: 'סטופ', value: fmt(t.stop) }, { label: 'נגרר', value: fmt(st.trail) }];
    return v;
  },
  stopguard(a, s, o, ag) {
    const t = trades().open.find(x => x.asset === a.id), h = s.rep1h;
    if (!t) { const p = plan(h, h.trend === 'down' ? 'short' : 'long'); return meta(`סטופ סביר עכשיו: ${p.rAtr.toFixed(1)} ATR, ${fmt(p.r)}`, ['סטופ מתחת ל-0.8 ATR נפגע מרעש', 'סטופ מעל 2 ATR דורש פוזיציה קטנה', `ATR שעה: ${fmt(h.atr)}`], { tags: ['risk'] }); }
    const st = tradeStatus(t, nextEvent()), moved = (t.stop - t.stop0) * (t.dir === 'long' ? 1 : -1);
    const v = meta(`הסטופ ${moved < 0 ? 'זז נגדך!' : moved > 0 ? 'זז לטובתך' : 'במקומו'}: ${fmt(t.stop)}, ${st.dStop.toFixed(2)} ATR מהמחיר`, [`סטופ מקורי: ${fmt(t.stop0)}`, moved < 0 ? 'כלל: סטופ זז רק לכיוון העסקה, אף פעם לא נגדה' : 'בסדר', st.dStop < 0.3 ? 'קרוב מאוד לסטופ' : 'מרחק סביר'], { tags: ['risk', 'trade'] });
    return v;
  },
  trail(a, s, o, ag) {
    const h = s.rep1h, t = trades().open.find(x => x.asset === a.id), sgn = t ? (t.dir === 'long' ? 1 : -1) : (h.trend === 'down' ? -1 : 1), tr = h.ma.e13 - sgn * 0.25 * h.atr;
    const v = meta(`הסטופ הנגרר ל${sgn > 0 ? 'לונג' : 'שורט'}: ${fmt(tr)}`, [`EMA13 ${fmt(h.ma.e13)} ${sgn > 0 ? 'פחות' : 'ועוד'} 0.25 × ATR ${fmt(h.atr)}`, `מרחק מהמחיר: ${(Math.abs(h.price - tr) / h.atr).toFixed(2)} ATR`, t ? ((tr - t.stop) * sgn > 0 ? `אפשר להזיז מ-${fmt(t.stop)} ל-${fmt(tr)}` : 'הסטופ הנוכחי כבר הדוק יותר') : 'אין עסקה פתוחה, זו רק דוגמה'], { tags: ['exit'] });
    v.reinforce = fact('trail'); return v;
  },
  partial(a, s, o, ag) {
    const t = trades().open.find(x => x.asset === a.id);
    const st = t ? tradeStatus(t, nextEvent()) : null;
    const v = meta(t ? `העסקה ב-${sg(st.r)}R: ${st.r >= 1.5 ? 'זמן למימוש חלקי' : st.r >= 1 ? 'זמן להזיז סטופ לכניסה' : 'עוד לא הגענו לנקודת ניהול'}` : 'כללי הניהול: 1R → סטופ לכניסה, 1.5R → מימוש חלקי', [fact('tp'), 'מימוש חלקי מקטין רווח מקסימלי, אבל מעלה את אחוז העסקאות שנסגרות בלי הפסד'], { tags: ['exit'] });
    return v;
  },
  capital(a, s, o, ag) {
    const T = trades(), open = T.open, risk = open.map(t => ({ t, r: Math.abs(t.entry - t.stop) * (t.size || 0) }));
    const tot = risk.reduce((q, x) => q + x.r, 0), pairs = open.filter(t => open.some(u => u !== t && PAIR[u.asset] === t.asset && u.dir === t.dir));
    const v = meta(open.length ? `${open.length} עסקאות פתוחות. סיכון כולל: ${tot ? tot.toFixed(0) + '$' : 'לא ידוע, חסר גודל'}` : 'אין עסקאות פתוחות. ההון כולו מוגן', [pairs.length ? fact('dup') : 'אין כפילות בין נכסים מתואמים', 'כלל אצבע: עד 3% סיכון פתוח בו-זמנית', `עסקאות סגורות ביומן המתחם: ${T.closed.length}`], { tags: ['risk'] });
    return v;
  },
  teacher(a, s, o, ag) {
    const h = s.rep1h, tp = ag && ag.topic, k = s.k1h;
    const L = {
      ind: [`RSI עכשיו ${h.rsi.toFixed(0)}`, 'RSI מודד כמה חזקה הייתה התנועה ב-14 הנרות האחרונים, מ-0 עד 100. מעל 70 = קנייה מוגזמת, מתחת ל-30 = מכירה מוגזמת.', `ATR ${fmt(h.atr)}: התנועה הממוצעת בנר. ממנו נגזר גודל הסטופ.`],
      candle: [`הנר האחרון: ${candle(k, k.length - 1).name}`, candle(k, k.length - 1).what, 'נר מספר מי ניצח בשעה האחרונה: הגוף = פתיחה וסגירה, הזנבות = עד לאן ניסו.'],
      struct: [`המבנה עכשיו: ${h.st.pts.slice(-4).map(p => p.lab).join(' → ') || 'אין'}`, 'HH = שיא גבוה יותר, HL = שפל גבוה יותר: מגמה עולה. LH ו-LL: מגמה יורדת.', 'BOS = שבירת מבנה בכיוון המגמה. CHoCH = שבירה נגד המגמה, סימן ראשון להיפוך.'],
      risk: [`דוגמה על ${a.name}: סטופ ${fmt(plan(h, 'long').r)}`, 'R = כמה אתה מסכן בעסקה. אם הסטופ 100$ ממך, אז 1R = 100$, ו-TP1 ב-1.5R = רווח של 150$.', 'נקודת איזון: ביעד 1.5R צריך לצדוק ב-40% מהעסקאות כדי לא להפסיד, לפני עלויות.'],
      dict: ['FVG: פער בין נרות שהמחיר נוטה לחזור למלא', 'VWAP: המחיר הממוצע של היום, משוקלל בנפח', 'EMA: ממוצע נע שנותן משקל גבוה יותר לנרות האחרונים'],
      quiz: [`שאלה: המחיר ${h.price > h.ma.e50 ? 'מעל' : 'מתחת ל'}-EMA50 ו-RSI ${h.rsi.toFixed(0)}. מה המגמה?`, `תשובה: ${trendHe(h.trend)}. ${h.stackUp ? 'כל הממוצעים מסודרים לעלייה' : h.stackDn ? 'כל הממוצעים מסודרים לירידה' : 'הממוצעים לא מסודרים, אז זה לא חד-משמעי'}`, 'הטעות הנפוצה: לקבוע מגמה לפי נר אחד.'],
    }[tp] || ['אין שיעור'];
    const v = meta(L[0], L.slice(1), { tags: ['academy'] });
    v.reinforce = 'כל דוגמה כאן היא מהגרף החי, לא מספר לימוד.'; v.different = 'מבינים את הכלי לפני שסומכים עליו.';
    return v;
  },
  accuracy(a, s, o, ag) {
    const lg = league(a.id);
    const v = meta(H.ready ? `דיוק היסטורי על ${a.name}: ${lg.length} סוכנים עם מדגם של 5 לפחות` : `מחשבת דיוק היסטורי: ${H.done}/${H.total || '?'} נקודות`, lg.slice(0, 3).map(x => `${agentById(x.id).name}, ${agentById(x.id).short}: ${x.h}/${x.n} = ${Math.round(x.p * 100)}%`), { tags: ['perf'] });
    v.reinforce = 'צדק = המחיר זז יותר מרבע ATR בכיוון שאמר, תוך 24 שעות.'; v.different = 'סוכן שאומר "ניטרלי" כל הזמן לא נספר. רק מי שמתחייב.';
    v.watching = lg.slice(0, 6).map(x => ({ label: agentById(x.id).name, value: Math.round(x.p * 100) + '% / ' + x.n }));
    return v;
  },
  weights(a, s, o, ag) {
    const lg = league(a.id), top = lg[0], bot = lg[lg.length - 1];
    const v = meta(top ? `המשקל הגבוה ביותר: ${agentById(top.id).name} ×${top.w.toFixed(2)}` : 'כולם במשקל 1 עד שיש מדגם', [top ? `הנמוך: ${agentById(bot.id).name} ×${bot.w.toFixed(2)}` : '', 'המשקל מכווץ לכיוון 1 כשהמדגם קטן, כדי לא ללמוד מרעש', 'טווח: 0.5 עד 1.5'], { tags: ['perf'] });
    return v;
  },
  report(a, s, o, ag) {
    const vs = verdictStats();
    const v = meta(vs.n ? `${vs.n} פסקי ועדה נבדקו אחרי 24 שעות: ${vs.h} צדקו, ${Math.round(vs.h / vs.n * 100)}%` : `אין עדיין פסקים שנבדקו. ${vs.pending} ממתינים ל-24 שעות`, Object.entries(vs.byV).map(([k2, x]) => `${k2}: ${x.h}/${x.n}`), { tags: ['perf'] });
    v.reinforce = 'כל דיון שמסתיים בפסק נשמר ונבדק מול המחיר אחרי 24 שעות.'; return v;
  },
  bias(a, s, o, ag) {
    const vs = AGENTS.filter(x => PRICE_LENSES.has(x.lens)).map(x => cachedView(x.id, a.id)).filter(Boolean), L = vs.filter(x => x.stance === 'long').length, S = vs.filter(x => x.stance === 'short').length;
    const v = meta(`עכשיו על ${a.name}: ${L} לונג, ${S} שורט, ${vs.length - L - S} ניטרלי`, [L > S * 2 ? 'נטייה חזקה ללונג. כדאי לבדוק אם זה בגלל המגמה או בגלל הרגל' : S > L * 2 ? 'נטייה חזקה לשורט. ' + fact('shorts') : 'אין הטיה חריגה', 'הטיה היא לא טעות. היא הופכת לטעות כשהיא לא תלויה בנתונים'], { tags: ['perf', 'short'] });
    return v;
  },
  calib(a, s, o, ag) {
    const bins = [0, 0, 0, 0, 0].map(() => ({ h: 0, n: 0 }));
    for (const id in H.cal) H.cal[id].forEach((c, i) => { bins[i].h += c.h; bins[i].n += c.n; });
    const v = meta('כיול: כשסוכן אומר X% ביטחון, באיזה אחוז הוא צודק?', bins.map((b, i) => b.n ? `ביטחון ${i * 20}–${i * 20 + 20}%: צדקו ${Math.round(b.h / b.n * 100)}%, ${b.n}` : '').filter(Boolean).slice(-3), { tags: ['perf'] });
    if (!v.args.length) v.args = ['אין עדיין מספיק נתונים'];
    v.reinforce = 'אם ביטחון גבוה לא צודק יותר מביטחון נמוך, המספר לא אומר כלום.'; return v;
  },
  streak(a, s, o, ag) {
    const vs = verdictStats();
    return meta(vs.n ? `הרצף הנוכחי: ${vs.streak > 0 ? vs.streak + ' צדקו' : -vs.streak + ' טעו'} ברצף. השיא: ${vs.best}` : 'אין עדיין פסקים שנבדקו', ['רצף הוא לא ראיה. 5 הצלחות ברצף קורות גם במטבע'], { tags: ['perf'] });
  },
  league(a, s, o, ag) {
    const lg = league();
    const v = meta(lg.length ? `מוביל הליגה: ${agentById(lg[0].id).name}, ${Math.round(lg[0].p * 100)}% ב-${lg[0].n}` : 'הליגה מתמלאת', lg.slice(0, 3).map((x, i) => `${i + 1}. ${agentById(x.id).name}, ${agentById(x.id).short}: ${Math.round(x.p * 100)}%, ${x.n}`), { tags: ['perf'] });
    v.watching = lg.slice(0, 8).map(x => ({ label: agentById(x.id).name, value: Math.round(x.p * 100) + '%' })); return v;
  },
  challenger(a, s, o, ag) {
    const lg = league(a.id), top = lg[0];
    if (!top) return meta('אין עדיין מוביל לאתגר', ['ממתינה לדיוק ההיסטורי'], { tags: ['perf'] });
    const tv = cachedView(top.id, a.id), wk = (H.byAsset[top.id] || {}), worst = Object.entries(wk).filter(([, x]) => x.n >= 5).sort((x, y) => x[1].h / x[1].n - y[1].h / y[1].n)[0];
    return meta(`${agentById(top.id).name} מוביל/ה על ${a.name}, ועכשיו אומר/ת ${dirHe(tv && tv.stance)}`, [worst ? `החולשה: על ${byId(worst[0]).name} רק ${Math.round(worst[1].h / worst[1].n * 100)}%` : 'לא מצאתי חולשה ברורה', 'גם המוביל טועה בחצי מהזמן כמעט. השאלה היא איפה'], { tags: ['perf'] });
  },
  publisher(a, s, o, ag) {
    const h = s.rep1h;
    return meta(`ניתוח ${a.name} מוכן לפרסום`, [`מחיר ${fmt(h.price)}, ${s.src}, מגמה ${trendHe(h.trend)}, RSI ${h.rsi.toFixed(0)}`, `תמיכה ${fmt(h.lv.sup[0] && h.lv.sup[0].p)}, התנגדות ${fmt(h.lv.res[0] && h.lv.res[0].p)}`, 'לא ייעוץ השקעות. ניתוח לימודי'], { tags: ['arena'] });
  },
  editor(a, s, o, ag) {
    return meta('כל מספר בניתוח מגיע עם מקור', [`מקור המחיר: ${s.src}${s.live ? ', חי' : ''}`, `מקור הרקע: ${morning ? 'ניתוח הבוקר, ' + new Date(morning.updated).toLocaleDateString('he-IL') : 'אין מקור'}`, fact('nosrc')], { tags: ['arena'] });
  },
  referee(a, s, o, ag) {
    const done = preds().filter(p => p.res && p.asset === a.id).slice(-3);
    return meta(done.length ? `${done.length} תחזיות אחרונות על ${a.name} נבדקו` : `אין עדיין תחזיות שנבדקו על ${a.name}`, done.map(p => `${new Date(p.t).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit' })}: זז ${sg(p.res.move, 1)} ATR. ${Object.values(p.res.ok || {}).filter(Boolean).length}/${Object.keys(p.res.ok || {}).length} צדקו`), { tags: ['perf'] });
  },
  chair(a, s, o, ag) {
    const c = consensus(a.id), top = c.rooms.filter(r => r.n).sort((x, y) => y.n - x.n).slice(0, 3);
    const v = lean(c.split < 0.35 && c.lead !== 'neutral' ? c.lead : null, c.split < 0.35 ? 40 + c.share * 30 : 20);
    Object.assign(v, { headline: c.n ? `עמדה רוחבית על ${a.name}: ${c.label}, ${Math.round(c.share * 100)}% מהמשקל` : `אין עדיין עמדות על ${a.name}`, args: [c.n ? `${c.L} לונג, ${c.S} שורט, ${c.N} ניטרלי מתוך ${c.n} עדשות` : 'ממתינה לסריקה', top.length ? 'לפי חדר: ' + top.map(r => `${r.name} ${r.label}`).join(', ') : '', c.split >= 0.35 ? 'יש מחלוקת אמיתית בין החדרים. מכנסת מועצה' : 'אין מחלוקת שמצדיקה כינוס'], reinforce: 'המשקל של כל עדשה הוא הדיוק שלה בעבר, אז רוב של עדשות חלשות לא מכריע.', different: '', invalid: '', tags: ['meta'] });
    v.watching = top.map(r => ({ label: r.name, value: r.label })); return v;
  },
  supervisor(a, s, o, ag) {
    const f = EXT.supervisor; if (!f) return meta('המפקח מתחיל סבב', ['עוד אין מספיק שיחות לבדוק גיוון']);
    return meta(...f(a));
  },
  crowd(a, s, o, ag) {
    const vs = AGENTS.filter(x => PRICE_LENSES.has(x.lens)).map(x => cachedView(x.id, a.id)).filter(Boolean), L = vs.filter(x => x.stance === 'long').length, S = vs.filter(x => x.stance === 'short').length;
    const dir = L > S + 3 ? 'long' : S > L + 3 ? 'short' : null;
    const v = lean(dir, 30); Object.assign(v, { headline: `הרוב: ${L} לונג מול ${S} שורט`, args: ['רוב הוא לא הוכחה. רוב של סוכנים שחולקים את אותם נתונים הוא בעצם קול אחד', fact('score')], reinforce: '', different: 'אני מייצגת את מה שכולם חושבים, כדי שיהיה מול מה לבדוק.', invalid: '', watching: [], tags: ['crowd'] });
    return v;
  },
});

// עדשות שנותנות כיוון מתוך נתוני המחיר בלבד: אותן אפשר לבדוק על העבר (דיוק היסטורי)
export const PRICE_LENSES = new Set(['scanner', 'entry', 'exit', 'risk', 'smc', 'momentum', 'volume', 'fib', 'regime', 'stats', 'mtf', 'pattern', 'siggen', 'scen', 'trigger', 'quality', 'seasonal', 'corr']);

// הרחבות שמתמלאות ממודולים אחרים (בלי תלות מעגלית): המפקח קורא את השיחות מ-council.js
export const EXT = {};

// עמדה רוחבית על נכס: כל העדשות שקוראות מחיר, משוקללות לפי הדיוק שלהן. גם לפי חדר.
const RNAME = { trade: 'מסחר', news: 'חדשות', lab: 'מכונת הזמן', risk: 'סיכונים', signals: 'איתותים', evo: 'אבולוציה', memory: 'זיכרון', protect: 'הגנה', academy: 'אקדמיה', perf: 'ביצועים', arena: 'זירה', council: 'מועצה' };
const lbl = (L, S) => L + S === 0 ? 'ניטרלי' : L > S * 1.5 ? 'נוטה ללונג' : S > L * 1.5 ? 'נוטה לשורט' : 'חלוק';
export function consensus(assetId) {
  let L = 0, S = 0, N = 0, wL = 0, wS = 0; const rooms = {};
  for (const ag of AGENTS) {
    if (!PRICE_LENSES.has(ag.lens)) continue; const v = cachedView(ag.id, assetId); if (!v) continue;
    const r = rooms[ag.room] = rooms[ag.room] || { id: ag.room, name: RNAME[ag.room] || ag.room, L: 0, S: 0, N: 0, n: 0 }; r.n++;
    const w = weight(ag.id, assetId) * (v.conf || 0);
    if (v.stance === 'long') { L++; wL += w; r.L++; } else if (v.stance === 'short') { S++; wS += w; r.S++; } else { N++; r.N++; }
  }
  const tot = wL + wS, lead = !tot ? 'neutral' : wL >= wS ? 'long' : 'short', share = tot ? Math.max(wL, wS) / tot : 0;
  const split = tot ? 1 - Math.abs(wL - wS) / tot : 0;
  Object.values(rooms).forEach(r => r.label = lbl(r.L, r.S));
  return { L, S, N, n: L + S + N, lead, share, split, label: !tot ? 'ניטרלי' : split >= 0.6 ? 'חלוק' : 'נוטה ל' + (lead === 'long' ? 'לונג' : 'שורט'), rooms: Object.values(rooms) };
}

const POINT = { scanner: 0, entry: 0, exit: 1, risk: 'h', smc: 'h', tm: 'h', news: 0, devil: 0, quant: 0 };
const vc = new Map();
// עמדה של סוכן על נכס. others: עמדות שכבר חושבו (לפרקליט השטן)
export function viewOf(agentId, assetId, others) {
  const a = byId(assetId), s = market[assetId], ag = agentById(agentId);
  if (!ag) return null;
  if (!s || !s.rep1h) return { agent: agentId, asset: assetId, stance: 'neutral', conf: 0, headline: `אין נתונים על ${a.name}: ${s ? s.src || 'אין מקור' : 'טוען'}`, args: ['אין מקור'], reinforce: '', different: '', invalid: '', watching: [], tags: [], point: 'אין מקור' };
  const f = VIEWS[ag.lens];
  let v;
  try { v = f ? f(a, s, others, ag) : meta(ag.role, [ag.desc]); }
  catch (e) { console.warn('lens', ag.lens, e); v = meta(`${ag.short}: אין מספיק נתונים`, ['אין מקור']); }
  v.agent = agentId; v.asset = assetId; v.price = s.price; v.src = s.src; v.lens = ag.lens;
  v.args = (v.args || []).filter(Boolean);
  const pk = POINT[ag.lens];
  v.point = v.point || (pk === 'h' ? v.headline : v.args[pk || 0]) || v.headline;
  const note = noteFor(assetId);
  if (note && (ag.lens === 'scanner' || ag.lens === 'journal') && !v.note) v.note = note.text;
  if (!s.hist) vc.set(agentId + '|' + assetId, { t: Date.now(), v });
  void round; void notes; void accOf; void live; void weight; void agentsIn;
  return v;
}
// עמדה מהמטמון (עד 20 שניות), כדי שסוכני "מטא" יוכלו לסכם את כולם בלי לחשב מחדש
export function cachedView(agentId, assetId) {
  const c = vc.get(agentId + '|' + assetId); if (c && Date.now() - c.t < 20000 && !(market[assetId] || {}).hist) return c.v;
  if ((market[assetId] || {}).hist) return null;
  const ag = agentById(agentId); if (!ag || !PRICE_LENSES.has(ag.lens)) return null;
  return viewOf(agentId, assetId);
}

export function allViews(assetId, ids) {
  const out = [];
  for (const id of ids.filter(x => agentById(x) && agentById(x).lens !== 'devil')) out.push(viewOf(id, assetId));
  for (const id of ids.filter(x => agentById(x) && agentById(x).lens === 'devil')) out.push(viewOf(id, assetId, out));
  return out;
}

// מחשבה קצרה לסריקה המתמשכת (מוצגת במחשב של הסוכן)
export function thought(agentId, assetId) {
  const v = viewOf(agentId, assetId), a = byId(assetId);
  return { t: Date.now(), asset: assetId, stance: v.stance, conf: v.conf, text: `${a.name}: ${v.headline}` };
}
