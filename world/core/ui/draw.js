// ציור 8 המסכים התלויים. אותו ציור משמש את המסך בתלת-ממד, את התצוגה המוגדלת ואת מצב ה-2D החלופי.
// כל מסך מציג מקור וזמן עדכון. חסר נתון = "אין נתון", לא ערך מומצא. המסכים תיאוריים בלבד, בלי המלצות.
// אין חישוב נפרד: הראיות, הטיעונים, המחקר והשחזור נקראים מאותו דוח (report.id) שבמצב המשותף.
import { TF, assetById } from '../data/candles.js';
import { fmtTime } from '../util.js';

export const SCREEN_META = {
  heat: { title: 'מפת חום: 9 הנכסים', what: 'שינוי ב-24 שעות ובשעה האחרונה לפי נרות שנסגרו' },
  chart: { title: 'גרף נתונים', what: 'נרות שעה של הנכס הנבחר' },
  news: { title: 'חדשות ואירועים', what: 'רק פריטים עם חותמת זמן אמינה' },
  evidence: { title: 'ראיות', what: 'הראיות של הדוח הנוכחי, מקובצות לפי מקור ותלות' },
  counter: { title: 'טיעונים סותרים ומגבלות', what: 'מה סותר את ההשערה המובילה, ומה הדוח לא יודע' },
  research: { title: 'תוצאות מחקר היסטורי', what: 'שחזורים שנמדדו אחרי אופק קבוע, מול קו בסיס' },
  replay: { title: 'סטטוס שחזור', what: 'הרצה סדרתית של מכונת הזמן' },
  liquidity: { title: 'נזילות: אומדן מנפח מסחר', what: 'פרופיל נפח לפי מחיר. אומדן, לא ספר פקודות' },
};

const K = { bg: '#0f1a24', bg2: '#16242f', line: '#26394a', text: '#e8eef3', mute: '#93a6b5', teal: '#5fb3b8', blue: '#7fa7c9', up: '#4caf7d', down: '#d9645c', warn: '#d9a441' };
const font = (s, w = 500) => `${w} ${s}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
export function txt(c, s, x, y, { size = 20, weight = 500, color = K.text, align = 'right', max } = {}) {
  c.font = font(size, weight); c.fillStyle = color; c.textAlign = align; c.direction = 'rtl'; c.textBaseline = 'alphabetic';
  if (max) { let t = String(s); while (t.length > 3 && c.measureText(t).width > max) t = t.slice(0, -2); if (t !== String(s)) t = t.slice(0, -1) + '…'; s = t; }
  c.fillText(String(s), x, y);
}
function frame(c, w, h, id, sub) {
  c.fillStyle = K.bg; c.fillRect(0, 0, w, h); c.fillStyle = K.bg2; c.fillRect(0, 0, w, 64);
  txt(c, SCREEN_META[id].title, w - 24, 42, { size: 28, weight: 700 }); if (sub) txt(c, sub, 24, 42, { size: 18, color: K.mute, align: 'left' });
}
function footer(c, w, h, src, at, extra) {
  c.fillStyle = K.bg2; c.fillRect(0, h - 40, w, 40);
  txt(c, `מקור: ${src || 'אין נתון'}`, w - 24, h - 14, { size: 16, color: K.mute, max: w * 0.55 });
  txt(c, `עודכן: ${at ? fmtTime(at) : 'אין נתון'}${extra ? ' · ' + extra : ''}`, 24, h - 14, { size: 16, color: K.mute, align: 'left' });
}
const empty = (c, w, h, msg, sub) => { txt(c, msg, w / 2, h / 2, { size: 26, align: 'center', color: K.mute }); if (sub) txt(c, sub, w / 2, h / 2 + 36, { size: 18, align: 'center', color: K.mute }); };
const pct = x => x == null ? 'אין נתון' : (x >= 0 ? '+' : '') + (x * 100).toFixed(2) + '%';
const num = x => x == null || !isFinite(x) ? 'אין נתון' : Math.abs(x) >= 1000 ? x.toLocaleString('en-US', { maximumFractionDigits: 1 }) : Math.abs(x) >= 10 ? x.toFixed(2) : x.toFixed(4);

// שינוי לפי נרות שעה סגורים: עכשיו מול לפני n נרות
export function change(series, n) { const b = series?.series?.H1; if (!b || b.length <= n) return null; return b[b.length - 1].c / b[b.length - 1 - n].c - 1; }

export const DRAW = {
  heat(c, w, h, S) {
    frame(c, w, h, 'heat', 'נרות שעה סגורים');
    const ids = Object.keys(S.series || {}); if (!ids.length) { empty(c, w, h, 'אין נתון', 'הנרות לא נטענו'); footer(c, w, h, null, null); return; }
    const cols = 3, gw = (w - 48) / cols, gh = (h - 64 - 40 - 24) / 3; let latest = 0;
    ids.forEach((id, i) => {
      const s = S.series[id], d24 = change(s, 24), d1 = change(s, 1), x = w - 24 - (i % cols + 1) * gw, y = 76 + Math.floor(i / cols) * gh;
      latest = Math.max(latest, s.last || 0);
      const a = d24 == null ? 0 : Math.min(1, Math.abs(d24) / 0.03);
      c.fillStyle = d24 == null ? '#1d2a35' : d24 >= 0 ? `rgba(76,175,125,${0.18 + a * 0.55})` : `rgba(217,100,92,${0.18 + a * 0.55})`; c.fillRect(x + 4, y + 4, gw - 8, gh - 8);
      txt(c, assetById(id)?.name || id, x + gw - 16, y + 38, { size: 24, weight: 700 });
      txt(c, `24 שעות ${pct(d24)}`, x + gw - 16, y + 72, { size: 19 }); txt(c, `שעה ${pct(d1)}`, x + gw - 16, y + 100, { size: 17, color: K.mute });
    });
    footer(c, w, h, 'ארכיון Yahoo, נרות 5 דקות שאוגדו לשעה', latest || null);
  },
  chart(c, w, h, S) {
    const id = S.focus, s = S.series?.[id]; frame(c, w, h, 'chart', `${assetById(id)?.name || id} · שעה`);
    const hist = S.report?.mode === 'historical' && S.report.asset === id ? S.snapshot?.data?.[id] : null;
    const b = (hist ? hist.tfs.H1 : s?.series?.H1)?.slice(-96); if (!b || b.length < 5) { empty(c, w, h, 'אין נתון', 'אין מספיק נרות שעה שלמים'); footer(c, w, h, s?.quality?.source, s?.last); return; }
    const lo = Math.min(...b.map(x => x.l)), hi = Math.max(...b.map(x => x.h)), x0 = 90, x1 = w - 24, y0 = 84, y1 = h - 60, Y = v => y1 - (v - lo) / (hi - lo || 1) * (y1 - y0), bw = (x1 - x0) / b.length;
    c.strokeStyle = K.line; c.lineWidth = 1; for (let i = 0; i <= 4; i++) { const v = lo + (hi - lo) * i / 4, y = Y(v); c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); txt(c, num(v), 80, y + 5, { size: 14, color: K.mute }); }
    b.forEach((k, i) => { const x = x0 + i * bw + bw / 2, up = k.c >= k.o; c.strokeStyle = c.fillStyle = up ? K.up : K.down; c.beginPath(); c.moveTo(x, Y(k.h)); c.lineTo(x, Y(k.l)); c.stroke(); const t = Y(Math.max(k.o, k.c)), bt = Y(Math.min(k.o, k.c)); c.fillRect(x - bw * 0.35, t, bw * 0.7, Math.max(1, bt - t)); });
    txt(c, `סגירה אחרונה ${num(b[b.length - 1].c)}`, w - 24, 100, { size: 18, color: K.mute });
    footer(c, w, h, s.quality?.source, hist ? hist.lastClose : s.last, `${b.length} נרות${hist ? ' · עד נקודת החיתוך בלבד' : ''}`);
  },
  news(c, w, h, S) {
    frame(c, w, h, 'news'); const N = S.news;
    if (!N) { empty(c, w, h, 'אין נתון', 'ניתוח הבוקר לא נטען'); footer(c, w, h, null, null); return; }
    let y = 100; txt(c, 'אירועים מתוזמנים', w - 24, y, { size: 20, weight: 700, color: K.teal }); y += 30;
    const ev = (N.events || []).filter(e => isFinite(new Date(e.t))).slice(0, 4);
    if (!ev.length) { txt(c, 'אין אירוע עם זמן מוגדר', w - 24, y, { size: 18, color: K.mute }); y += 28; }
    for (const e of ev) { txt(c, fmtTime(new Date(e.t).getTime()), w - 24, y, { size: 16, color: K.mute }); txt(c, e.e, w - 200, y, { size: 17, max: w - 240 }); y += 28; }
    y += 10; txt(c, `כותרות מתוך ניתוח הבוקר, נאספו עד ${fmtTime(N.updatedAt)}`, w - 24, y, { size: 20, weight: 700, color: K.teal }); y += 30;
    for (const n of (N.items || []).slice(0, Math.max(0, Math.floor((h - 60 - y) / 28)))) { txt(c, `${n.h} · ${n.s}`, w - 24, y, { size: 17, max: w - 48 }); y += 28; }
    footer(c, w, h, 'analyses.json: ניתוח הבוקר. לכותרות אין זמן פרסום משלהן', N.updatedAt, 'לא משמש לשחזור היסטורי');
  },
  evidence(c, w, h, S) {
    const R = S.report; frame(c, w, h, 'evidence', R ? `${assetById(R.asset)?.name || R.asset} · ${R.tf}` : '');
    if (!R) { empty(c, w, h, 'אין דוח עדיין', 'הדוח נבנה אחרי טעינת הנרות'); footer(c, w, h, null, null); return; }
    let y = 96; const groups = R.groups || [];
    for (const g of groups) {
      if (y > h - 70) break;
      txt(c, `${g.label} · ${g.members.length} ראיות · תקרת משקל ${g.weight}`, w - 24, y, { size: 17, color: K.teal, weight: 700 }); y += 26;
      for (const id of g.members) { const e = R.evidence.find(x => x.id === id); if (!e || y > h - 70) continue; const col = e.direction > 0 ? K.up : e.direction < 0 ? K.down : K.mute; txt(c, `${e.roleName}: ${e.text}`, w - 40, y, { size: 16, color: col, max: w - 70 }); y += 24; }
      y += 4;
    }
    footer(c, w, h, `דוח ${R.id.slice(0, 12)} · מנוע ${R.engineVersion}`, R.cutoff, 'ניקוד יחסי, לא הסתברות');
  },
  counter(c, w, h, S) {
    const R = S.report; frame(c, w, h, 'counter');
    if (!R) { empty(c, w, h, 'אין דוח עדיין'); footer(c, w, h, null, null); return; }
    const lead = R.hypotheses.find(x => x.id === R.lead); let y = 100;
    txt(c, lead ? `ההשערה המובילה בניקוד יחסי: ${lead.name}` : 'אין השערה מובילה: לא מוכרע', w - 24, y, { size: 20, weight: 700 }); y += 34;
    const against = lead ? lead.against.map(id => R.evidence.find(e => e.id === id)).filter(Boolean) : [];
    txt(c, 'ראיות נגד', w - 24, y, { size: 18, color: K.teal, weight: 700 }); y += 26;
    if (!against.length) { txt(c, lead ? 'לא נמצאה ראיה נגד' : 'אין', w - 40, y, { size: 16, color: K.mute }); y += 24; }
    for (const e of against.slice(0, 5)) { txt(c, `${e.roleName}: ${e.text}`, w - 40, y, { size: 16, max: w - 70 }); y += 24; }
    y += 8; txt(c, 'מגבלות', w - 24, y, { size: 18, color: K.teal, weight: 700 }); y += 26;
    for (const l of (R.limitations || []).slice(0, 6)) { if (y > h - 60) break; txt(c, l, w - 40, y, { size: 16, color: K.warn, max: w - 70 }); y += 24; }
    footer(c, w, h, `דוח ${R.id.slice(0, 12)}`, R.cutoff);
  },
  research(c, w, h, S) {
    frame(c, w, h, 'research'); const E = S.evaluation;
    if (!E) { empty(c, w, h, 'טרם הורץ מחקר היסטורי', 'מריצים ממחשב המייסד, לשונית מחקר'); footer(c, w, h, null, null); return; }
    let y = 100;
    txt(c, `מדגם: ${E.n} שחזורים · נמנע: ${E.abstained} · ${E.horizonLabel}`, w - 24, y, { size: 19 }); y += 32;
    for (const [k, r] of Object.entries(E.splits || {})) {
      if (y > h - 70) break;
      const ci = r.ci ? `\u2066${(r.ci.lo * 100).toFixed(0)}%–${(r.ci.hi * 100).toFixed(0)}%\u2069` : 'אין';
      txt(c, `${r.label}: כיוון נכון ${r.hit == null ? 'אין נתון' : (r.hit * 100).toFixed(1) + '%'} מתוך ${r.n} · רווח סמך ${ci} · קו בסיס ${r.base == null ? 'אין' : (r.base * 100).toFixed(1) + '%'}`, w - 24, y, { size: 17, max: w - 48 }); y += 28;
    }
    y += 6; txt(c, E.verdict, w - 24, y, { size: 18, weight: 700, color: E.verdictColor === 'warn' ? K.warn : K.teal, max: w - 48 });
    footer(c, w, h, `יומן המחקר · מנוע ${E.engineVersion}`, E.at, 'כיוון נכון אינו הצלחה מסחרית');
  },
  replay(c, w, h, S) {
    frame(c, w, h, 'replay'); const P = S.replay;
    if (!P) { empty(c, w, h, 'אין הרצה פעילה', 'שחזור רץ רק לפי בקשה'); footer(c, w, h, null, null); return; }
    txt(c, P.label, w - 24, 104, { size: 22, weight: 700 });
    const x0 = 24, x1 = w - 24, y = 130; c.fillStyle = K.line; c.fillRect(x0, y, x1 - x0, 22); c.fillStyle = K.teal; c.fillRect(x1 - (x1 - x0) * (P.done / Math.max(1, P.total)), y, (x1 - x0) * (P.done / Math.max(1, P.total)), 22);
    txt(c, `${P.done} מתוך ${P.total} · ${P.state}`, w - 24, 186, { size: 19 });
    let yy = 224; for (const l of (P.lines || []).slice(-6)) { txt(c, l, w - 24, yy, { size: 16, color: K.mute, max: w - 48 }); yy += 26; }
    footer(c, w, h, 'מכונת הזמן: snapshot לכל נקודת חיתוך', P.at);
  },
  liquidity(c, w, h, S) {
    const id = S.focus, s = S.series?.[id]; frame(c, w, h, 'liquidity', `${assetById(id)?.name || id} · 7 ימים`);
    const hist = S.report?.mode === 'historical' && S.report.asset === id ? S.snapshot?.data?.[id] : null;
    const b = hist ? hist.tfs.M5 : s?.series?.M5; if (!b || b.length < 50) { empty(c, w, h, 'אין נתון'); footer(c, w, h, s?.quality?.source, s?.last); return; }
    const last = b[b.length - 1], from = last.t - 7 * 24 * 3600000, L = b.filter(x => x.t >= from), lo = Math.min(...L.map(x => x.l)), hi = Math.max(...L.map(x => x.h));
    const N = 36, bins = new Array(N).fill(0); let tot = 0;
    for (const k of L) { const v = k.v || 0, a = Math.floor((k.l - lo) / (hi - lo || 1) * (N - 1)), z = Math.floor((k.h - lo) / (hi - lo || 1) * (N - 1)); for (let i = a; i <= z; i++) bins[i] += v / (z - a + 1); tot += v; }
    if (!tot) { empty(c, w, h, 'אין נתון נפח במקור הזה', 'Yahoo לא מדווח נפח לחלק מהנכסים'); footer(c, w, h, s.quality?.source, s.last); return; }
    const mx = Math.max(...bins), y0 = 84, y1 = h - 60, bh = (y1 - y0) / N;
    bins.forEach((v, i) => { const y = y1 - (i + 1) * bh, bw = (w - 220) * v / mx; c.fillStyle = 'rgba(127,167,201,0.55)'; c.fillRect(w - 24 - bw, y + 1, bw, bh - 2); });
    for (let i = 0; i <= 4; i++) { const v = lo + (hi - lo) * i / 4; txt(c, num(v), 110, y1 - (y1 - y0) * i / 4 + 5, { size: 14, color: K.mute }); }
    const py = y1 - (last.c - lo) / (hi - lo || 1) * (y1 - y0); c.strokeStyle = K.warn; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(120, py); c.lineTo(w - 24, py); c.stroke(); c.setLineDash([]);
    txt(c, 'אומדן מנפח מסחר לפי מחיר, לא ספר פקודות', w - 24, 100, { size: 17, color: K.warn });
    footer(c, w, h, s.quality?.source, s.last, `${L.length} נרות 5 דקות`);
  },
};

export function drawScreen(id, c, w, h, S) { try { DRAW[id](c, w, h, S); } catch (e) { c.fillStyle = K.bg; c.fillRect(0, 0, w, h); txt(c, 'שגיאה בציור המסך', w / 2, h / 2, { size: 24, align: 'center', color: K.warn }); txt(c, String(e.message), w / 2, h / 2 + 30, { size: 16, align: 'center', color: K.mute }); } }
void TF;
