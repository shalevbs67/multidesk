// מנוע התשובות של הסוכנים: צ׳אט פרטי, שאלה שמוזרקת לחדר, ובדיקת פריט מלוח המודעות.
// לפני כל תשובה הסוכן בודק: איכות הנתונים, הדיוק שלו בעבר על הנכס, זיכרון של מצבים דומים, כללי זהירות ומה שלמד מהלוח.
// מנוע חוקים: כל מספר מחושב מהנרות. אין נתון = אומרים שאין, לא מנחשים.
import { agentById, viewOf, stanceHe, G, consensus } from './agents.js';
import { ASSETS, byId, market } from './data.js';
import { think, recallText, cautionRules } from './mind.js';
import { learnedFor, usedLearned, tagsOf } from './knowledge.js';
import { fmt } from './ta.js';

const clean = s => String(s || '').trim().replace(/[.:]+$/, '');
const ALIAS = { XAU: ['זהב', 'xau', 'gold'], XAG: ['כסף', 'xag', 'silver'], BTC: ['ביטקוין', 'btc', 'bitcoin'], ETH: ['את׳ריום', "את'ריום", 'אתריום', 'eth'], NQ: ['נאסד', 'nq', 'nasdaq', 'נאסדק'], SPX: ['s&p', 'spx', 'אס אנד פי', 'spy'], OIL: ['נפט', 'oil', 'wti'], EUR: ['יורו', 'eur'], ILS: ['שקל', 'ils'] };
// זיהוי נכס בטקסט חופשי
export function assetIn(q, def = null) {
  const t = String(q || '').toLowerCase();
  for (const a of ASSETS) if ((ALIAS[a.id] || []).some(w => t.includes(w))) return a.id;
  return def;
}
// מחירים שמוזכרים בטקסט ונראים כמו מחיר של הנכס (בטווח של חצי מהמחיר הנוכחי)
export function pricesIn(q, assetId) {
  const s = market[assetId]; if (!s || !s.price) return [];
  return (String(q).match(/\d[\d,]*(?:\.\d+)?/g) || []).map(x => +x.replace(/,/g, '')).filter(p => p > s.price * 0.5 && p < s.price * 1.5);
}
// מה קורה ליד מחיר: מרחק ב-ATR ורמות קרובות
export function priceCheck(assetId, p) {
  const s = market[assetId], h = s && s.rep1h; if (!h) return null;
  const d = (p - s.price) / h.atr, pct = (p - s.price) / s.price * 100;
  const lv = [...(h.lv.sup || []).map(x => ['תמיכה', x.p]), ...(h.lv.res || []).map(x => ['התנגדות', x.p])].filter(([, x]) => x && Math.abs(x - p) < h.atr * 0.4);
  return { p, d, pct, near: lv[0] ? `${lv[0][0]} ${fmt(lv[0][1])}` : '', text: `${fmt(p)} נמצא ${Math.abs(pct).toFixed(2)}% ${pct >= 0 ? 'מעל' : 'מתחת'} למחיר, ${Math.abs(d).toFixed(1)} ATR${lv[0] ? `, קרוב ל${lv[0][0]} ${fmt(lv[0][1])}` : ''}` };
}
// תרחיש "מה אם": אחוז או מחיר יעד, וכיוון
export function scenarioOf(q, assetId) {
  const s = market[assetId], h = s && s.rep1h; if (!h) return null;
  const t = String(q), down = /יורד|ירידה|נופל|קורס|צונח|נשבר|שובר למטה/.test(t), up = /עולה|עלייה|מזנק|פורץ|קופץ|מטפס/.test(t);
  const m = t.match(/(\d+(?:\.\d+)?)\s*%/); let target = null;
  if (m && (up || down)) target = s.price * (1 + (down ? -1 : 1) * +m[1] / 100);
  else { const ps = pricesIn(t, assetId); if (ps.length && /אם|תרחיש|מה יקרה|מגיע|יגיע/.test(t)) target = ps[0]; }
  if (!target) return null;
  const c = priceCheck(assetId, target), dir = target > s.price ? 'up' : 'down';
  const crossed = [...(h.lv.sup || []), ...(h.lv.res || [])].map(x => x.p).filter(p => p && (dir === 'up' ? p > s.price && p <= target : p < s.price && p >= target)).length;
  return { target, dir, c, crossed, sigma: Math.abs(c.d) };
}

// התשובה של סוכן: בדיקות מקדימות + תשובה + שורה אחת לשליחה לחדר
export function answer(agId, assetId, q, opt = {}) {
  const ag = agentById(agId); assetId = assetIn(q, assetId) || assetId;
  const a = byId(assetId), s = market[assetId];
  if (!ag) return { checks: [], text: 'אין סוכן כזה', asset: assetId };
  if (!s || !s.rep1h) return { checks: [`נתונים על ${a.name}: ${s ? s.src || 'אין מקור' : 'טוען'}`], text: `אין לי נתונים על ${a.name} כרגע, אז לא אנחש.`, asset: assetId, line: '' };
  const T = think(agId, assetId), v = T.v, h = s.rep1h, has = (...w) => w.some(x => q.includes(x));
  const L = learnedFor(assetId, tagsOf(q), 2), mem = recallText(assetId), rules = cautionRules(agId);
  const checks = [
    `נתונים: ${T.dq.score}/100, ${T.dq.label}`,
    `הדיוק שלי: ${T.rep.text}`,
    `זיכרון של מצבים דומים: ${mem ? 'נמצא' : 'אין מספיק'}`,
    `כללי זהירות: ${rules.length || 'אין'}`,
    `מה שלמדנו מהלוח: ${L.length ? L.length + ' פריטים רלוונטיים' : 'אין רלוונטי'}`,
  ];
  const out = []; const sc = scenarioOf(q, assetId);
  if (opt.angle) {
    // תשובה מהזווית של העדשה שלי בלבד (כשכבר מישהו אחר בחדר פתח בתמונה הכללית)
    out.push(`מהזווית של ${ag.short}: ${clean(v.point || v.headline)}`);
    if (/volatility|tails|risk|sizing/.test(ag.lens)) out.push(`התנודתיות פי ${h.atrRatio.toFixed(1)} מהרגיל, ATR ${fmt(h.atr)}`);
    if (/exit|trail|stopguard|partial/.test(ag.lens)) { const p = viewOf('exit', assetId).plan; if (p) out.push(`סטופ ${fmt(p.stop)}, יעד ראשון ${fmt(p.tps[0])}`); }
    if (sc && v.stance !== 'neutral') out.push(v.stance === (sc.dir === 'up' ? 'long' : 'short') ? 'התרחיש הזה תומך בעמדה שלי' : `התרחיש הזה נגד העמדה שלי${v.invalid ? ', ומה שמבטל אותה: ' + clean(v.invalid) : ''}`);
    else if (sc) out.push(sc.sigma > 3 ? 'מבחינתי זו תנועה חריגה, מעל 3 ATR' : 'מבחינתי זו תנועה בגבולות הרגיל');
  } else if (sc) {
    out.push(`תרחיש: ${a.name} ${sc.dir === 'up' ? 'עולה' : 'יורד'} ל-${fmt(sc.target)}. ${sc.c.text}`);
    out.push(sc.sigma > 3 ? 'זו תנועה של יותר מ-3 ATR: חריגה, קורה לעתים רחוקות בשעות ספורות' : sc.sigma > 1.5 ? 'תנועה גדולה אבל לא חריגה' : 'תנועה רגילה לטווח של שעות');
    if (sc.crossed) out.push(`בדרך היא חוצה ${sc.crossed} רמות מפתח`);
    if (v.stance !== 'neutral') out.push(v.stance === (sc.dir === 'up' ? 'long' : 'short') ? `זה בכיוון של העמדה שלי (${stanceHe(v.stance)})` : `זה נגד העמדה שלי (${stanceHe(v.stance)}). ${v.invalid ? 'מה שמבטל אותה: ' + clean(v.invalid) : 'הייתי יוצא בסטופ'}`);
    const p = viewOf('exit', assetId).plan; if (p) { const L = p.dir === 'long', name = L ? 'הלונג' : 'השורט', hitStop = L ? sc.target <= p.stop : sc.target >= p.stop, hitTp = L ? sc.target >= p.tps[0] : sc.target <= p.tps[0]; out.push(hitStop ? `שובר את הסטופ ${fmt(p.stop)} של תוכנית ${name}` : hitTp ? `מגיע ליעד הראשון ${fmt(p.tps[0])} של תוכנית ${name}` : `נשאר בין הסטופ ${fmt(p.stop)} ליעד ${fmt(p.tps[0])} של תוכנית ${name}`); }
  } else if (has('סטופ', 'יעד', 'TP', 'יציאה')) { const p = viewOf('exit', assetId).plan; out.push(p ? `סטופ ${fmt(p.stop)}, יעדים ${p.tps.map(fmt).join(' / ')}. הסיכון ${p.rAtr.toFixed(1)} ATR` : 'אין תוכנית יציאה כרגע'); }
  else if (has('לוט', 'גודל', 'כמה לקנות', 'כמה לפתוח')) { const z = viewOf('size', assetId); out.push(z.headline, z.args[0]); }
  else if (has('היסטוריה', 'עבר', 'סטטיסטיקה', 'בדיקה')) { const t = viewOf('tm', assetId); out.push(t.headline, t.args[1]); if (mem) out.push(mem); }
  else if (has('חדשות', 'אירוע', 'מאקרו', 'ריבית', 'פד')) { const n = viewOf('news', assetId); out.push(n.headline, n.args[0]); }
  else if (has('מבנה', 'נזילות', 'BOS', 'FVG')) { const m = viewOf('smc', assetId); out.push(m.headline, m.args[1]); }
  else if (has('כניסה', 'מתי', 'VWAP')) { const e = viewOf('entry', assetId); out.push(e.headline, e.args[0]); }
  else if (has('סיכון', 'תנודתיות', 'ATR')) { const r = viewOf('risk', assetId); out.push(r.headline, r.args[0]); }
  else if (has('RSI')) out.push(`RSI שעה ${h.rsi.toFixed(0)}${s.rep5 ? `, RSI 5 דקות ${s.rep5.rsi.toFixed(0)}` : ''}`);
  else if (has('ממוצע', 'EMA')) out.push(`EMA13 ${fmt(h.ma.e13)}, EMA50 ${fmt(h.ma.e50)}, EMA200 ${fmt(h.ma.e200)}. ${h.stackUp ? 'מסודרים לעלייה' : h.stackDn ? 'מסודרים לירידה' : 'לא מסודרים'}`);
  else if (has('יבטל', 'טועה', 'ביטול')) out.push(v.invalid ? `מה ישנה את דעתי: ${clean(v.invalid)}` : 'אין לי תנאי ביטול ברור כאן');
  else if (has('מועצה', 'כולם', 'הסכמה', 'מחלוקת')) { const c = consensus(assetId); out.push(`עמדה רוחבית: ${c.label}. ${c.L} לונג, ${c.S} שורט, ${c.N} ניטרלי`); }
  else if (has('למה', 'הסבר', 'נמק')) out.push(...v.args.slice(0, 3));
  else { out.push(v.headline, v.args[0]); if (v.reinforce) out.push(v.reinforce); }
  // מחירים שהוזכרו בשאלה
  if (!sc && !opt.angle) for (const p of pricesIn(q, assetId).slice(0, 2)) out.push(priceCheck(assetId, p).text);
  // העמדה שלי + ביטחון אחרי התאמות
  out.push(v.stance !== 'neutral' ? `העמדה שלי: ${stanceHe(v.stance)}, ביטחון ${T.conf}%${T.conf !== T.conf0 ? `, לפני התאמות ${T.conf0}%` : ''}` : 'אין לי כרגע כיוון ברור');
  if (T.rules[0]) out.push(`כלל זהירות פעיל: ${T.rules[0].text}`);
  if (L[0]) { out.push(`מה שלמדנו מהלוח: ${clean(L[0].text)}`); usedLearned(L[0].id); }
  const text = out.map(clean).filter(Boolean).join('. ') + '.';
  const line = `${ag.name} על ${a.name}: ${clean(out[0])}`;
  return { checks, text, line, asset: assetId, stance: v.stance, conf: T.conf, learned: L.map(x => x.id) };
}
// מי בחדר הכי מתאים לשאלה: עדשה שמתאימה למילות המפתח
const LENS_FOR = [[/סטופ|יעד|יציאה|tp/i, ['exit', 'trail', 'stopguard']], [/לוט|גודל|סיכון|תנודתיות/, ['sizing', 'risk', 'volatility']], [/חדשות|אירוע|ריבית|מאקרו/, ['news', 'macro', 'calendar']], [/מבנה|נזילות|bos|fvg/i, ['smc']], [/כניסה|vwap/i, ['entry', 'volume']], [/היסטוריה|עבר|בדיקה|אם/, ['tm', 'analog', 'quant']], [/rsi|מומנטום/i, ['momentum']]];
export function bestFor(agents, q) {
  for (const [re, lenses] of LENS_FOR) if (re.test(q)) { const x = agents.filter(a => lenses.includes(a.lens)); if (x.length) return [...x, ...agents.filter(a => !x.includes(a))]; }
  return agents;
}
void G;
