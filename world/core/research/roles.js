// 12 תחומי אחריות מועמדים (סעיף 4). הם תפקידים, לא 12 קולות: חלק מצביעים בראיה, חלק רק בודקים או מתארים הקשר.
// kind: 'computational' = חישוב מספרי על נרות; 'rule' = כלל קבוע (סף/תנאי). אף תפקיד אינו מודל שפה.
// כל ראיה: id, snapshotId, asset, timeframe, observedAt, source, featureFamily, dependencies, methodVersion, value, limitations,
// ובנוסף direction (+1/-1/0) ו-h: תמיכה בכל אחת מ-4 ההשערות (המשך/פריצה/דחייה/היפוך) בטווח -1..1.
import { TF } from '../data/candles.js';
import * as K from './tools.js';

const ev = (ctx, role, o) => ({
  id: `${role.id}:${o.feature}`, role: role.id, roleName: role.name, snapshotId: ctx.snap.id, asset: ctx.asset, timeframe: o.tf || 'H1',
  observedAt: o.observedAt ?? ctx.observedAt, source: o.source || ctx.source, featureFamily: o.family, dependencies: o.deps, methodVersion: role.v,
  value: o.value, direction: o.direction || 0, h: { cont: 0, brk: 0, rej: 0, rev: 0, ...o.h }, text: o.text, limitations: o.limitations || [],
});
const fx = (x, d = 2) => x == null ? 'אין נתון' : (+x).toFixed(d);

// מאקרו: אילו נכסים אחרים משמשים הקשר לכל נכס (רק מה שב-snapshot, ולכן נכון לנקודת הזמן)
export const MACRO = { XAU: [['EUR', 1, 'יורו/דולר כמדד הפוך לדולר']], XAG: [['EUR', 1, 'יורו/דולר כמדד הפוך לדולר']], BTC: [['NQ', 1, 'נאסד״ק כתיאבון סיכון']], ETH: [['BTC', 1, 'ביטקוין']], NQ: [['SPX', 1, 'S&P 500']], SPX: [['NQ', 1, 'נאסד״ק']], OIL: [['SPX', 1, 'S&P 500 כביקוש כללי']], EUR: [['XAU', 1, 'זהב כמדד חולשת דולר']], ILS: [['NQ', -1, 'נאסד״ק: תיאבון סיכון מחזק שקל (דולר/שקל יורד)']] };

export const ROLES = [
  { id: 'integrity', name: 'שלמות נתונים', kind: 'rule', votes: false, v: 'integrity/1', what: 'בודק שיש מספיק נרות שלמים, שהנר האחרון עדכני לזמן החיתוך, ושאין חורים חריגים. לא מצביע; כשהנתונים לא מספיקים הדוח נמנע.',
    run(ctx, role) {
      const d = ctx.data, h1 = d.tfs.H1, m15 = d.tfs.M15, lim = [];
      const staleH = d.lastClose == null ? Infinity : (ctx.snap.cutoff - d.lastClose) / 3600000;
      const okBars = h1.length >= 120, fresh = staleH <= 1.01;
      if (!okBars) lim.push(`רק ${h1.length} נרות שעה (נדרשים 120)`);
      if (!fresh) lim.push(`הנר האחרון ${staleH === Infinity ? 'חסר' : fx(staleH, 1) + ' שעות'} לפני החיתוך`);
      if (m15.length < 96) lim.push('פחות מ-96 נרות M15 שלמים: M15 לא זמין לניתוח');
      ctx.integrity = { ok: okBars && fresh, staleH, h1: h1.length, m15: m15.length };
      return [ev(ctx, role, { feature: 'coverage', family: 'data-quality', deps: [`${ctx.asset}:M5:time`], value: { h1: h1.length, m15: m15.length, staleH: +fx(staleH, 2) || null }, text: ctx.integrity.ok ? 'נתונים מספיקים ועדכניים' : 'נתונים לא מספיקים: ' + lim.join('; '), limitations: lim })];
    } },
  { id: 'structure', name: 'מבנה שוק', kind: 'rule', votes: true, v: 'structure/1', what: 'נקודות תפנית בנרות שעה: שיאים ושפלים עולים/יורדים ופריצת מבנה אחרונה.',
    run(ctx, role) {
      const b = ctx.h1.slice(-80), { hi, lo } = K.swings(b, 2); if (hi.length < 2 || lo.length < 2) return [];
      const [h1, h2] = hi.slice(-2), [l1, l2] = lo.slice(-2), last = b[b.length - 1].c;
      const up = h2.p > h1.p && l2.p > l1.p, dn = h2.p < h1.p && l2.p < l1.p, t = up ? 1 : dn ? -1 : 0;
      const bos = last > h2.p ? 1 : last < l2.p ? -1 : 0, out = [];
      out.push(ev(ctx, role, { feature: 'swings', family: 'price-structure', deps: [`${ctx.asset}:H1:ohlc`], value: t, direction: t, h: t ? { cont: 0.8, rev: -0.5 } : { rej: 0.3, cont: -0.3 }, text: t > 0 ? 'שיאים ושפלים עולים' : t < 0 ? 'שיאים ושפלים יורדים' : 'מבנה מעורב, בלי רצף ברור' }));
      if (bos) out.push(ev(ctx, role, { feature: 'bos', family: 'price-structure', deps: [`${ctx.asset}:H1:ohlc`], value: bos, direction: bos, h: { brk: 0.8, rej: -0.5, cont: bos === t ? 0.4 : 0, rev: bos === -t ? 0.6 : 0 }, text: bos > 0 ? `סגירה מעל השיא האחרון ${fx(h2.p)}` : `סגירה מתחת לשפל האחרון ${fx(l2.p)}` }));
      return out;
    } },
  { id: 'liquidity', name: 'נזילות ונפח', kind: 'computational', votes: true, v: 'liquidity/1', what: 'מחיר מול VWAP של 24 שעות (מנרות 5 דקות) ונפח יחסי. בלי נפח במקור אין ראיה.',
    run(ctx, role) {
      const m5 = ctx.data.tfs.M5, w = m5.filter(x => x.t >= ctx.snap.cutoff - 24 * 3600000), vw = K.vwap(w);
      if (vw == null) return [ev(ctx, role, { feature: 'vwap', family: 'volume', deps: [`${ctx.asset}:M5:volume`], value: null, text: 'אין נתון נפח במקור לנכס הזה', limitations: ['Yahoo לא מדווח נפח לנכס זה: אין ראיה'] })].map(e => ({ ...e, empty: true }));
      const last = ctx.last, dist = (last - vw) / ctx.atr, d = Math.abs(dist) < 0.3 ? 0 : Math.sign(dist);
      return [ev(ctx, role, { feature: 'vwap', tf: 'M5', family: 'volume', deps: [`${ctx.asset}:M5:volume`, `${ctx.asset}:M5:ohlc`], value: +fx(dist, 3), direction: d, h: d ? { cont: 0.4 * (d === ctx.T ? 1 : -1), rev: 0.4 * (d === -ctx.T && ctx.T ? 1 : 0) } : { rej: 0.2 }, text: `מחיר ${d > 0 ? 'מעל' : d < 0 ? 'מתחת ל' : 'סמוך ל'}VWAP של 24 שעות (${fx(dist)} ATR)` })];
    } },
  { id: 'quant', name: 'מחקר כמותי', kind: 'computational', votes: true, v: 'quant/1', what: 'סטיית מחיר מהממוצע של 50 שעות (z-score). חריגה גדולה נבדקת כהשערת חזרה לממוצע.',
    run(ctx, role) {
      const z = K.zscore(K.closes(ctx.h1), 50); if (z == null) return [];
      const ext = Math.abs(z) >= 2, d = ext ? -Math.sign(z) : 0;
      return [ev(ctx, role, { feature: 'z50', family: 'price-distribution', deps: [`${ctx.asset}:H1:close`], value: +fx(z, 3), direction: d, h: ext ? { rej: 0.6, rev: 0.3, cont: -0.4 } : {}, text: `מרחק מהממוצע: ${fx(z)} סטיות תקן${ext ? ', חריג' : ''}` })];
    } },
  { id: 'volatility', name: 'תנודתיות', kind: 'computational', votes: false, v: 'volatility/1', what: 'ATR קצר מול ארוך. דחיסה תומכת בהשערת פריצה, בלי כיוון.',
    run(ctx, role) {
      const a14 = K.atr(ctx.h1, 14), a100 = K.atr(ctx.h1, 100); if (!a14 || !a100) return [];
      const r = a14 / a100;
      return [ev(ctx, role, { feature: 'atr-ratio', family: 'volatility', deps: [`${ctx.asset}:H1:ohlc`], value: +fx(r, 3), h: r < 0.75 ? { brk: 0.6 } : r > 1.4 ? { rev: 0.2, cont: 0.2 } : {}, text: `ATR(14)/ATR(100) = ${fx(r)}${r < 0.75 ? ': דחיסה' : r > 1.4 ? ': התרחבות' : ''}` })];
    } },
  { id: 'macro', name: 'מודיעין מאקרו', kind: 'computational', votes: true, v: 'macro/1', what: 'כיוון 24 שעות בנכס קשור מתוך אותו snapshot (נכון לנקודת הזמן), עם בדיקת עדכניות. אירועי לוח שנה אינם משמשים: אין להם היסטוריה אמינה.',
    run(ctx, role) {
      const out = [];
      for (const [id, sgn, why] of MACRO[ctx.asset] || []) {
        const o = ctx.snap.data[id]; const lim = ['אירועים וחדשות לא נכללים: אין להם היסטוריה עם חותמת זמן אמינה'];
        if (!o || !o.tfs.H1.length) { out.push({ ...ev(ctx, role, { feature: id, family: 'cross-asset', deps: [`${id}:H1:close`], value: null, text: `אין נתון ל${why}`, limitations: lim }), empty: true }); continue; }
        const stale = (ctx.snap.cutoff - o.lastClose) / 3600000;
        if (stale > 2) { out.push({ ...ev(ctx, role, { feature: id, family: 'cross-asset', deps: [`${id}:H1:close`], value: null, observedAt: o.lastClose, text: `${why}: הנתון האחרון לפני ${fx(stale, 1)} שעות, לא נכלל`, limitations: [...lim, 'נתון מאקרו לא עדכני'] }), empty: true }); continue; }
        const h = o.tfs.H1, n = h.length; if (n < 25) continue;
        const ch = h[n - 1].c / h[n - 25].c - 1, a = K.atr(h, 14) / h[n - 1].c, s = Math.abs(ch) < a * 0.5 ? 0 : Math.sign(ch) * sgn;
        out.push(ev(ctx, role, { feature: id, family: 'cross-asset', deps: [`${id}:H1:close`], source: o.source, observedAt: o.lastClose, value: +fx(ch * 100, 3), direction: s, h: s ? { cont: s === ctx.T ? 0.4 : -0.2, rev: s === -ctx.T && ctx.T ? 0.4 : 0 } : {}, text: `${why}: ${ch >= 0 ? '+' : ''}${fx(ch * 100)}% ב-24 שעות`, limitations: lim }));
      }
      return out;
    } },
  { id: 'regime', name: 'משטר שוק', kind: 'computational', votes: false, v: 'regime/1', what: 'יחס יעילות של 24 שעות: מגמה או טווח. מתאר הקשר, לא מצביע.',
    run(ctx, role) {
      const er = K.efficiency(K.closes(ctx.h1), 24); if (er == null) return [];
      ctx.regime = er > 0.35 ? 'מגמה' : er < 0.2 ? 'טווח' : 'מעבר';
      return [ev(ctx, role, { feature: 'er24', family: 'price-path', deps: [`${ctx.asset}:H1:close`], value: +fx(er, 3), h: ctx.regime === 'מגמה' ? { cont: 0.4, rej: -0.3 } : ctx.regime === 'טווח' ? { rej: 0.4, cont: -0.2, brk: -0.2 } : {}, text: `יחס יעילות ${fx(er)}: ${ctx.regime}` })];
    } },
  { id: 'scenario', name: 'מחקר תרחישים', kind: 'rule', votes: false, v: 'scenario/1', what: 'מיקום המחיר בטווח של 48 שעות וקביעת הרמות לכל אחת מ-4 ההשערות.',
    run(ctx, role) {
      const w = ctx.h1.slice(-48), hi = Math.max(...w.map(x => x.h)), lo = Math.min(...w.map(x => x.l)), pos = (ctx.last - lo) / (hi - lo || 1);
      ctx.range = { hi, lo, pos };
      const edge = pos > 0.85 || pos < 0.15;
      return [ev(ctx, role, { feature: 'range48', family: 'price-range', deps: [`${ctx.asset}:H1:ohlc`], value: { hi: +fx(hi, 5), lo: +fx(lo, 5), pos: +fx(pos, 3) }, h: edge ? { brk: 0.3, rej: 0.3 } : { cont: 0.1 }, text: `מיקום בטווח 48 שעות: ${Math.round(pos * 100)}% (${fx(lo)}–${fx(hi)})` })];
    } },
  { id: 'risk', name: 'מחקר סיכון', kind: 'computational', votes: false, v: 'risk/1', what: 'זנבות התשואות (קורטוזיס) והתזוזה הגדולה האחרונה ביחס ל-ATR. מוסיף אי-ודאות, לא כיוון.',
    run(ctx, role) {
      const r = K.returns(K.closes(ctx.h1.slice(-120))), k = K.kurtosis(r); if (k == null) return [];
      const big = Math.max(...ctx.h1.slice(-6).map(x => x.h - x.l)) / ctx.atr;
      ctx.tail = k > 6 || big > 3;
      return [ev(ctx, role, { feature: 'tails', family: 'return-distribution', deps: [`${ctx.asset}:H1:close`], value: { kurtosis: +fx(k, 2), bigBarAtr: +fx(big, 2) }, text: `קורטוזיס עודף ${fx(k)}, נר גדול אחרון ${fx(big)} ATR${ctx.tail ? ': זנבות כבדים' : ''}`, limitations: ctx.tail ? ['זנבות כבדים: אי-ודאות גבוהה מהרגיל'] : [] })];
    } },
  { id: 'historical', name: 'מחקר היסטורי', kind: 'computational', votes: true, v: 'analog/1', what: '15 המצבים הדומים ביותר בעבר של אותו נכס (8 תשואות שעה מנורמלות), רק כאלה שהתוצאה שלהם הסתיימה לפני החיתוך.',
    run(ctx, role) {
      const c = K.closes(ctx.h1), r = K.returns(c), L = 8, H = 4; if (r.length < 80) return [];
      const a = ctx.atr / ctx.last, cur = r.slice(-L).map(x => x / a), cand = [];
      for (let i = L; i + H < r.length - L; i++) { const v = r.slice(i - L, i); let d = 0; for (let j = 0; j < L; j++) d += (v[j] / a - cur[j]) ** 2; cand.push({ d, fwd: c[i + H] / c[i] - 1 }); }
      cand.sort((x, y) => x.d - y.d); const k = cand.slice(0, 15); if (k.length < 15) return [];
      const up = k.filter(x => x.fwd > 0).length, s = up >= 10 ? 1 : up <= 5 ? -1 : 0;
      return [ev(ctx, role, { feature: 'analog15', family: 'price-history', deps: [`${ctx.asset}:H1:close`], value: { up, n: 15 }, direction: s, h: s ? { cont: s === ctx.T ? 0.4 : -0.2, rev: s === -ctx.T && ctx.T ? 0.4 : 0 } : {}, text: `${up} מתוך 15 מצבים דומים עלו ב-4 השעות שאחריהם`, limitations: ['מצבים דומים מאותו נכס ואותה תקופה קצרה: מדגם תלוי'] })];
    } },
  { id: 'knowledge', name: 'ידע ולמידה', kind: 'rule', votes: true, v: 'knowledge/1', what: 'מפעיל רק כללים מבסיס הידע שאושרו אחרי בדיקה עצמאית. כלל שלא נבדק לא משפיע.',
    run(ctx, role) {
      const rules = (ctx.rules || []).filter(r => r.status === 'נתמך');
      if (!rules.length) return [{ ...ev(ctx, role, { feature: 'none', family: 'knowledge', deps: [], value: 0, text: 'אין כללים מאושרים בבסיס הידע', limitations: ['כללי ידע משפיעים רק אחרי בדיקה עצמאית ואישור'] }), empty: true }];
      return rules.map(r => { const d = r.apply ? r.apply(ctx) : 0; return ev(ctx, role, { feature: r.id, family: 'knowledge', deps: [`${ctx.asset}:H1:ohlc`], value: d, direction: d, h: d ? (d === ctx.T ? { cont: 0.5 } : ctx.T ? { rev: 0.5 } : { brk: 0.3 }) : {}, text: `${r.claim}: ${d ? 'התנאי מתקיים' : 'התנאי לא מתקיים'}`, limitations: ['כלל מבסיס הידע, אושר לשימוש במחקר אחרי בדיקה עצמאית'] }); });
    } },
  { id: 'auditor', name: 'מבקר עצמאי', kind: 'rule', votes: false, v: 'audit/1', what: 'בודק שלמות, סתירות, דליפת מידע עתידי ואי-ודאות. לא מוסיף קול.', run: () => [] },
];
export const roleById = id => ROLES.find(r => r.id === id);
export { TF };
