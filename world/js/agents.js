// הסוכנים: מי הם, איפה הם יושבים, ואיך כל אחד קורא את השוק.
// כל סוכן מחזיר "עמדה" (view) מחושבת מהנתונים: כיוון, ביטחון, טיעונים עם מספרים, חיזוק, מה הוא רואה אחרת, ומה יבטל אותו.
import { market, morning, ASSETS, byId } from './data.js';
import { plan, scenarios, backtest, analogs, STRATS, fmt, round } from './ta.js';
import { FACTS, noteFor } from './knowledge.js';

export const G = (a, m, f) => a.g === 'f' ? f : m;

export const AGENTS = [
  { id: 'scanner', name: 'נועה', g: 'f', role: 'סורקת השוק', short: 'סורקת', color: '#4fc3f7', shirt: '#1e88e5', hair: '#2b1b12', skin: '#e0ac8a', hairStyle: 'long', room: 'trade', desc: 'עוברת על ששת הנכסים בלי הפסקה ומדרגת איפה יש הזדמנות: יישור מגמות בין טווחים, סידור ממוצעים ומומנטום.' },
  { id: 'news', name: 'איתי', g: 'm', role: 'חדשות ומאקרו', short: 'חדשות', color: '#ffb74d', shirt: '#ef6c00', hair: '#1a1a1a', skin: '#c68863', hairStyle: 'short', room: 'trade', desc: 'אחראי על לוח האירועים, ניתוח הבוקר והרקע המאקרו: ריבית, דולר, תשואות.' },
  { id: 'entry', name: 'מאיה', g: 'f', role: 'תזמון כניסה', short: 'כניסה', color: '#81c784', shirt: '#2e7d32', hair: '#6d3b1f', skin: '#f1c3a0', hairStyle: 'bun', room: 'trade', desc: 'יורדת לגרף 5 דקות: VWAP, FVG, משיכה לממוצע, RSI. לא רודפת אחרי מחיר.' },
  { id: 'exit', name: 'דניאל', g: 'm', role: 'תכנון יציאה', short: 'יציאה', color: '#ba68c8', shirt: '#6a1b9a', hair: '#3e2a1c', skin: '#d9a07c', hairStyle: 'short', room: 'trade', desc: 'בונה סטופ ושלושה יעדים (1.5R/2.5R/4R) ובודק מה עומד בדרך: רמות, נזילות, פיבונאצ׳י.' },
  { id: 'tm', name: 'רוני', g: 'f', role: 'מכונת הזמן', short: 'Time Machine', color: '#4db6ac', shirt: '#00897b', hair: '#111', skin: '#8d5a3b', hairStyle: 'curly', room: 'trade', desc: 'מחפשת בעבר מצבים דומים ובודקת מה קרה אחריהם. מריצה בדיקות עבר לארבע אסטרטגיות.' },
  { id: 'risk', name: 'אורי', g: 'm', role: 'מנהל הסיכונים', short: 'סיכונים', color: '#e57373', shirt: '#c62828', hair: '#9e9e9e', skin: '#e6b48f', hairStyle: 'bald', room: 'trade', desc: 'שואל כמה אפשר להפסיד: גודל סטופ ב-ATR, אירועים, מתאם בין נכסים, והלקחים מהביצועים שלך.' },
  { id: 'smc', name: 'שירה', g: 'f', role: 'מבנה שוק (SMC)', short: 'מבנה', color: '#f06292', shirt: '#ad1457', hair: '#d4a24c', skin: '#f3cfb3', hairStyle: 'long', room: 'trade', desc: 'קוראת מבנה: שיאים ושפלים, שבירת מבנה (BOS), שינוי אופי (CHoCH), בריכות נזילות ו-FVG.' },
  { id: 'devil', name: 'גיל', g: 'm', role: 'פרקליט השטן', short: 'שטן', color: '#90a4ae', shirt: '#37474f', hair: '#2a1a10', skin: '#d29b74', hairStyle: 'mohawk', room: 'trade', desc: 'תפקידו להתנגד לרוב. מחפש את החוליה החלשה בכל טיעון.' },
  { id: 'quant', name: 'תמר', g: 'f', role: 'חוקרת כמותית', short: 'כמותית', color: '#aed581', shirt: '#558b2f', hair: '#4e2c16', skin: '#e8b996', hairStyle: 'bun', room: 'lab', desc: 'מריצה בדיקות עבר בלי הפסקה ומשווה אסטרטגיות לפי נכס.' },
  { id: 'anchor', name: 'יואב', g: 'm', role: 'דסק החדשות', short: 'דסק', color: '#ffd54f', shirt: '#f9a825', hair: '#222', skin: '#b97a56', hairStyle: 'short', room: 'news', desc: 'עוקב אחרי הכותרות, הסשנים הפתוחים והאירוע הבא.' },
  { id: 'journal', name: 'ליאת', g: 'f', role: 'יומן וביצועים', short: 'יומן', color: '#ff8a65', shirt: '#d84315', hair: '#5d4037', skin: '#f0c4a4', hairStyle: 'long', room: 'risk', desc: 'שומרת את הלקחים מהעסקאות שלך ומזכירה אותם כשצריך.' },
];
export const agentById = id => AGENTS.find(a => a.id === id);

export const cut = (s, n) => { s = String(s || ''); if (s.length <= n) return s; const c = s.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(' '), n * 0.6)) + '…'; };
const dirHe = d => d === 'long' ? 'לונג' : d === 'short' ? 'שורט' : 'ניטרלי';
export const stanceHe = dirHe;
const trendHe = t => t === 'up' ? 'עולה' : t === 'down' ? 'יורדת' : 'דשדוש';
export const MKEY = { XAU: 'XAUUSD', BTC: 'BTCUSD' };

export function nextEvent() {
  if (!morning || !morning.events) return null;
  const now = Date.now(), ev = morning.events.map(e => ({ ...e, ts: new Date(e.t).getTime() })).filter(e => e.ts > now - 36e5).sort((a, b) => a.ts - b.ts);
  return ev[0] || null;
}
export function hoursTo(e) { return e ? (e.ts - Date.now()) / 36e5 : Infinity; }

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

const VIEWS = {
  scanner(a, s) {
    const h = s.rep1h, h4 = s.rep4h || h, rk = ranking(), pos = rk.findIndex(x => x.id === a.id) + 1, me = rk.find(x => x.id === a.id) || { sc: 0 };
    const al = h.trend === h4.trend && h.trend !== 'range';
    const v = lean(al ? (h.trend === 'up' ? 'long' : 'short') : null, me.sc);
    v.headline = `${a.name} מדורג ${pos} מתוך ${rk.length} בסריקה (ציון ${me.sc})`;
    v.args = [
      `מגמת שעה ${trendHe(h.trend)}, מגמת 4 שעות ${trendHe(h4.trend)}${al ? ': הטווחים מיושרים' : ': הטווחים לא מסכימים'}`,
      `ממוצעים 7/13/50${h.ma.e200 ? '/200' : ''} ${h.stackUp ? 'מסודרים לעלייה' : h.stackDn ? 'מסודרים לירידה' : 'לא מסודרים'}`,
      `שינוי ב-24 נרות: ${h.ch >= 0 ? '+' : ''}${h.ch.toFixed(2)}%`,
    ];
    const best = rk[0]; v.different = best && best.id !== a.id ? `ההזדמנות הנקייה יותר עכשיו היא ${byId(best.id).name} (ציון ${best.sc}).` : 'זה הנכס עם הסידור הכי נקי בסריקה כרגע.';
    v.reinforce = al ? 'כששני הטווחים מסכימים, עסקאות בכיוון המגמה הגבוהה עבדו טוב יותר אצלך מאשר נגדה.' : 'כשהטווחים לא מסכימים אני מעדיפה לחכות ליישור.';
    v.invalid = al ? `סגירת שעה ${h.trend === 'up' ? 'מתחת' : 'מעל'} EMA50 (${fmt(h.ma.e50)})` : 'יישור של שני הטווחים';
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
    if (m) v.args.push(m.macro && m.macro.key ? m.macro.key : m.technical.trend);
    if (hist) v.args.push(`פסק הבוקר (${hist.d}): ${hist.v}, הטיה ${hist.bias}`);
    if (e) v.args.push(`${e.imp === 'גבוה' ? 'אירוע בחשיבות גבוהה' : 'אירוע בחשיבות ' + (e.imp || 'לא ידועה')} ב-${new Date(e.ts).toLocaleString('he-IL', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}`);
    if (!m) v.args.push(`לניתוח הבוקר אין סעיף על ${a.name}. אין מקור, אז אני לא ממציא רקע מאקרו.`);
    v.reinforce = m && m.macro && m.macro.drivers ? m.macro.drivers.slice(0, 2).map(d => `${d.n}: ${d.impact}`).join(' · ') : 'החדשות לא אמורות להחליף את הגרף, רק לתזמן אותו.';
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
      `5 דקות: המחיר ${aboveV ? 'מעל' : 'מתחת'} VWAP (${fmt(m.vwap)}), RSI ${m.rsi.toFixed(0)}`,
      g ? `FVG ${g.dir === 'up' ? 'עולה' : 'יורד'} פתוח בין ${fmt(g.bot)} ל-${fmt(g.top)}` : 'אין FVG פתוח קרוב',
      `מרחק מ-EMA13 (5 דק'): ${((m.price - m.ma.e13) / m.atr).toFixed(1)} ATR`,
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
      `הסיכון לעסקה: ${fmt(p.r)} (${p.rAtr.toFixed(1)} ATR)`,
      clear ? 'הדרך ל-TP1 פנויה מרמות' : `יש ${d === 'long' ? 'התנגדות' : 'תמיכה'} ב-${fmt(p.obstacle)} לפני TP1. זה ייקח מהעסקה את ה-1.5R`,
      liq ? `בריכת נזילות ב-${fmt(liq.p)} (${liq.n} נגיעות): יעד טבעי` : 'אין בריכת נזילות ברורה בכיוון',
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
    const k = s.k1h, an = analogs(k, 24), bts = STRATS.map(st => ({ ...backtest(k, st.id), name: st.name })).sort((x, y) => y.avgR - x.avgR), best = bts[0];
    s._bt = bts; s._an = an;
    if (!an) { const v = lean(null, 15); v.headline = 'אין מספיק היסטוריה לאנלוגים'; v.args = ['פחות מחמישה מצבים דומים בעבר']; v.reinforce = ''; v.different = 'בלי מדגם אין לי מה להגיד.'; v.invalid = ''; v.watching = []; v.tags = ['stats']; return v; }
    const dir = an.up > 0.6 ? 'long' : an.up < 0.4 ? 'short' : null;
    const v = lean(dir, 30 + Math.abs(an.up - 0.5) * 120 * Math.min(1, an.n / 20));
    v.headline = `ב-${an.n} מצבים דומים בעבר: ${Math.round(an.up * 100)}% עלו אחרי 24 שעות, חציון ${an.med >= 0 ? '+' : ''}${an.med.toFixed(2)} ATR`;
    v.args = [
      `טווח 80% מהמקרים: ${an.cone[24].p10.toFixed(1)} עד ${an.cone[24].p90 >= 0 ? '+' : ''}${an.cone[24].p90.toFixed(1)} ATR (≈ ${fmt(an.price + an.cone[24].p10 * an.atr)} עד ${fmt(an.price + an.cone[24].p90 * an.atr)})`,
      `האסטרטגיה הכי טובה בשעה על ${a.name}: ${best.name}: ${best.n} עסקאות, ${Math.round(best.win * 100)}% הצלחה, ${best.avgR >= 0 ? '+' : ''}${best.avgR.toFixed(2)}R בממוצע`,
      `הכי חלשה: ${bts[bts.length - 1].name} (${bts[bts.length - 1].avgR.toFixed(2)}R)`,
    ];
    v.reinforce = `המצב הנוכחי (RSI, מתיחה מ-EMA50, שיפוע) הכי דומה למה שהיה ב-${an.when.slice(0, 2).map(t => new Date(t).toLocaleDateString('he-IL')).join(' וב-')}.`;
    v.different = an.n < 15 ? 'המדגם קטן. אני מציגה את זה כהערכה, לא כחוק.' : 'ההיסטוריה לא יודעת על האירועים של השבוע. היא רק אומרת מה קורה בדרך כלל.';
    v.invalid = 'כשהמחיר יוצא מהקונוס של 80%';
    v.watching = bts.map(b => ({ label: b.name, value: `${b.n} · ${Math.round(b.win * 100)}% · ${b.avgR.toFixed(2)}R` }));
    v.tags = ['stats', 'history'];
    return v;
  },
  risk(a, s) {
    const h = s.rep1h, h4 = s.rep4h || h, e = nextEvent(), hrs = hoursTo(e), pair = { XAU: 'XAG', XAG: 'XAU', BTC: 'ETH', ETH: 'BTC', NQ: 'SPX', SPX: 'NQ' }[a.id];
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
      ps && ps.rep1h ? `${byId(pair).name} באותו כיוון (${trendHe(ps.rep1h.trend)}). ${corrSame ? 'שתי עסקאות = אותו הימור פעמיים' : 'אין כפילות'}` : 'אין נתון על הנכס המתואם',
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
      `רצף נקודות הקיצון האחרונות (שעה): ${labs || 'אין'}`,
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
  quant(a, s) { const v = VIEWS.tm(a, s); v.headline = `בדיקות עבר על ${a.name}: ${(s._bt || [])[0] ? s._bt[0].name + ' מובילה' : 'אין'}`; return v; },
  anchor(a, s) { return VIEWS.news(a, s); },
  journal(a, s) {
    const v = VIEWS.risk(a, s);
    v.headline = 'מה היומן שלך אומר על מצב כזה';
    v.args = [FACTS.find(f => f.id === 'shorts').text, FACTS.find(f => f.id === 'dup').text, FACTS.find(f => f.id === 'cost').text];
    return v;
  },
};

// עמדה של סוכן על נכס. others: עמדות שכבר חושבו (לפרקליט השטן)
export function viewOf(agentId, assetId, others) {
  const a = byId(assetId), s = market[assetId], ag = agentById(agentId);
  if (!s || !s.rep1h) return { agent: agentId, asset: assetId, stance: 'neutral', conf: 0, headline: `אין נתונים על ${a.name} (${s ? s.src || 'אין מקור' : 'טוען'})`, args: ['אין מקור'], reinforce: '', different: '', invalid: '', watching: [], tags: [] };
  const v = VIEWS[agentId](a, s, others);
  v.agent = agentId; v.asset = assetId; v.price = s.price; v.src = s.src;
  // הטיעון החזק ביותר של כל תפקיד (משמש בוויכוחים)
  v.point = ({ scanner: v.args[0], smc: v.headline, entry: v.args[0], exit: v.args[1], tm: v.headline, news: v.args[0], risk: v.headline, devil: v.args[0], quant: v.args[1], anchor: v.args[0], journal: v.args[0] })[agentId] || v.args[0];
  const note = noteFor(assetId);
  if (note && (agentId === 'scanner' || agentId === 'journal')) v.note = note.text;
  v.args = v.args.filter(Boolean);
  void ag; void round; void scenarios;
  return v;
}

export function allViews(assetId, ids) {
  const out = [];
  for (const id of ids.filter(x => x !== 'devil')) out.push(viewOf(id, assetId));
  if (ids.includes('devil')) out.push(viewOf('devil', assetId, out));
  return out;
}

// מחשבה קצרה לסריקה המתמשכת (מוצגת במחשב של הסוכן)
export function thought(agentId, assetId) {
  const v = viewOf(agentId, assetId), a = byId(assetId);
  return { t: Date.now(), asset: assetId, stance: v.stance, conf: v.conf, text: `${a.name}: ${v.headline}` };
}
