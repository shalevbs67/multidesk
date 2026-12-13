// מסכים בעולם (סעיף 19): קנבס ברזולוציה מוגבלת, תוכן מנתוני data.js בלבד. כל מסך מציין מקור וזמן עדכון,
// ומבדיל בין חי, היסטורי באיחור ואין מקור. אין ערכים ממציאים: בלי נתונים מוצג "אין מקור".
// גדלים מקסימליים: שולחן 1024×512, מחלקה 1024×1024, מרכזי 2048×1024. לחיצה על מסך פותחת תצוגת HTML קריאה (ממשק, שלב 9).
import * as THREE from '../../vendor/three.bundle.js';
import { ASSETS, market, morning } from '../data.js';
import * as L from '../live.js';
import * as SP from '../specs.js';

const BG = '#1b2731', PANEL = '#22313d', LINE = '#33444f', TXT = '#e8edf1', SUB = '#9fb0bc', UP = '#5c9e7c', DN = '#c46b6b', ACC = '#7fb2bf';
const FONT = '"Heebo","Segoe UI",Arial,sans-serif';
const fmt = (v, id) => v == null || !isFinite(v) ? '—' : v >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: 0 }) : v >= 10 ? v.toFixed(2) : v.toFixed(id === 'ILS' || id === 'EUR' ? 4 : 3);
const hhmm = t => { if (!t) return '—'; const d = new Date(t); return d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }); };
export const srcKind = s => !s || !s.k5 ? 'none' : s.live ? 'live' : 'hist';
const KIND = { live: ['חי', UP], hist: ['היסטורי, באיחור', '#c9a35c'], none: ['אין מקור', SUB] };

function spark(x, k, X, Y, W, H, col) {
  if (!k || k.length < 2) { x.fillStyle = SUB; x.font = `400 ${H * 0.22}px ${FONT}`; x.textAlign = 'center'; x.fillText('אין מקור', X + W / 2, Y + H / 2); return; }
  let lo = Infinity, hi = -Infinity; for (const c of k) { lo = Math.min(lo, c.l ?? c.c); hi = Math.max(hi, c.h ?? c.c); } const sp = hi - lo || 1;
  const px = i => X + i / (k.length - 1) * W, py = v => Y + H - (v - lo) / sp * H;
  const g = x.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, col + '55'); g.addColorStop(1, col + '00');
  x.beginPath(); x.moveTo(px(0), Y + H); k.forEach((c, i) => x.lineTo(px(i), py(c.c))); x.lineTo(px(k.length - 1), Y + H); x.closePath(); x.fillStyle = g; x.fill();
  x.beginPath(); k.forEach((c, i) => i ? x.lineTo(px(i), py(c.c)) : x.moveTo(px(i), py(c.c))); x.strokeStyle = col; x.lineWidth = Math.max(2, H / 70); x.stroke();
}
function candles(x, k, X, Y, W, H) {
  if (!k || k.length < 2) return spark(x, null, X, Y, W, H);
  let lo = Infinity, hi = -Infinity; for (const c of k) { lo = Math.min(lo, c.l); hi = Math.max(hi, c.h); } const sp = hi - lo || 1, cw = W / k.length, py = v => Y + H - (v - lo) / sp * H;
  x.strokeStyle = LINE; x.lineWidth = 1; for (let i = 0; i <= 4; i++) { const yy = Y + i * H / 4; x.beginPath(); x.moveTo(X, yy); x.lineTo(X + W, yy); x.stroke(); }
  k.forEach((c, i) => { const cx = X + i * cw + cw / 2, up = c.c >= c.o; x.strokeStyle = x.fillStyle = up ? UP : DN; x.lineWidth = Math.max(1, cw * 0.12); x.beginPath(); x.moveTo(cx, py(c.h)); x.lineTo(cx, py(c.l)); x.stroke(); const t = py(Math.max(c.o, c.c)), b = py(Math.min(c.o, c.c)); x.fillRect(cx - cw * 0.32, t, cw * 0.64, Math.max(1.5, b - t)); });
}
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, x: c.getContext('2d'), t }; }

// מסך מרכזי 2048×1024: 9 הנכסים בשלוש שורות, מחיר, שינוי 24 שעות, גרף שעה, מקור וזמן
export function centralScreen() {
  const S = mk(2048, 1024);
  S.draw = () => {
    const x = S.x; x.fillStyle = BG; x.fillRect(0, 0, 2048, 1024); x.direction = 'rtl';
    x.fillStyle = TXT; x.textAlign = 'right'; x.font = `600 46px ${FONT}`; x.fillText('תמונת שוק · 9 נכסים', 1990, 70);
    x.fillStyle = SUB; x.font = `400 28px ${FONT}`; x.textAlign = 'left'; x.fillText('שינוי 24 שעות · גרף שעתי · מקור ועדכון בכל כרטיס', 58, 70);
    const cw = 632, ch = 290, gx = 26, gy = 22;
    ASSETS.forEach((a, i) => {
      const col = i % 3, row = Math.floor(i / 3), X = 2048 - 58 - (col + 1) * cw - col * gx, Y = 118 + row * (ch + gy), s = market[a.id] || {}, kd = srcKind(s);
      x.fillStyle = PANEL; roundRect(x, X, Y, cw, ch, 14); x.fill();
      x.textAlign = 'right'; x.fillStyle = TXT; x.font = `600 38px ${FONT}`; x.fillText(a.name, X + cw - 26, Y + 54);
      x.fillStyle = SUB; x.font = `400 24px ${FONT}`; x.fillText(a.en, X + cw - 26, Y + 88);
      x.textAlign = 'left'; x.fillStyle = TXT; x.font = `600 50px ${FONT}`; x.fillText(kd === 'none' ? '—' : fmt(s.price, a.id), X + 26, Y + 60);
      if (kd !== 'none' && isFinite(s.chg)) { x.fillStyle = s.chg >= 0 ? UP : DN; x.font = `600 30px ${FONT}`; x.fillText((s.chg >= 0 ? '+' : '') + s.chg.toFixed(2) + '%', X + 26, Y + 98); }
      spark(x, s.k1h && s.k1h.slice(-72), X + 26, Y + 118, cw - 52, 118, kd === 'none' ? SUB : (s.chg >= 0 ? UP : DN));
      const [lab, lc] = KIND[kd]; x.fillStyle = lc; x.beginPath(); x.arc(X + cw - 34, Y + ch - 28, 7, 0, 7); x.fill();
      x.textAlign = 'right'; x.fillStyle = SUB; x.font = `400 22px ${FONT}`; x.fillText(lab + (kd === 'none' ? '' : ' · עודכן ' + hhmm(s.live ? s.updated : (s.k5 && s.k5[s.k5.length - 1].t))), X + cw - 50, Y + ch - 20);
    });
    S.t.needsUpdate = true;
  };
  S.draw(); return S;
}
// מסך שולחן 1024×512: נכס אחד, נרות 5 דקות
const _desk = new Map();
export function deskScreen(id) {
  if (_desk.has(id)) return _desk.get(id);
  const S = mk(1024, 512); _desk.set(id, S);
  S.draw = () => {
    const x = S.x, a = ASSETS.find(q => q.id === id), s = market[id] || {}, kd = srcKind(s);
    x.fillStyle = BG; x.fillRect(0, 0, 1024, 512); x.direction = 'rtl';
    x.fillStyle = TXT; x.textAlign = 'right'; x.font = `600 40px ${FONT}`; x.fillText(a.name, 990, 58);
    x.textAlign = 'left'; x.font = `600 40px ${FONT}`; x.fillText(kd === 'none' ? '—' : fmt(s.price, id), 34, 58);
    candles(x, s.k5 && s.k5.slice(-60), 34, 96, 956, 330);
    const [lab, lc] = KIND[kd]; x.textAlign = 'right'; x.fillStyle = lc; x.font = `400 24px ${FONT}`; x.fillText(lab + ' · נרות 5 דקות', 990, 480);
    S.t.needsUpdate = true;
  };
  S.draw(); return S;
}
function roundRect(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
// חומר מסך: מאיר בעצמו בעדינות, בלי זוהר. toneMapped=false כדי שהטקסט יישאר קריא
export const screenMat = tex => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(0.86, 0.86, 0.86) });

// ---------- מסכי מחלקה 1024×1024: כל מסך מציג רק מה שיש לו מקור ----------
const readLS = k => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v; } catch (e) { return null; } };
const len = v => Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0;
function head(x, t, sub) { x.fillStyle = BG; x.fillRect(0, 0, 1024, 1024); x.direction = 'rtl'; x.textAlign = 'right'; x.fillStyle = TXT; x.font = `600 46px ${FONT}`; x.fillText(t, 976, 80); x.fillStyle = SUB; x.font = `400 26px ${FONT}`; x.fillText(sub, 976, 122); x.fillStyle = LINE; x.fillRect(48, 148, 928, 2); }
function foot(x, t) { x.textAlign = 'right'; x.fillStyle = SUB; x.font = `400 22px ${FONT}`; x.fillText(t, 976, 990); }
function clip(x, t, w) { if (x.measureText(t).width <= w) return t; while (t.length > 4 && x.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
const DRAW = {
  intel(x) {
    head(x, 'מודיעין שוק', 'אירועים קרובים וכותרות, מתוך ניתוח הבוקר');
    const m = morning; if (!m) { x.fillStyle = SUB; x.font = `400 34px ${FONT}`; x.fillText('אין מקור: ניתוח הבוקר לא נטען', 976, 240); return foot(x, 'analyses.json'); }
    let y = 205; x.font = `600 30px ${FONT}`; x.fillStyle = ACC; x.fillText('לוח אירועים', 976, y); y += 20;
    (m.events || []).slice(0, 6).forEach(e => { y += 58; const d = new Date(e.t); x.fillStyle = e.imp === 'גבוה' ? '#c9a35c' : SUB; x.font = `600 24px ${FONT}`; x.fillText(d.toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }), 976, y); x.fillStyle = TXT; x.font = `400 26px ${FONT}`; x.fillText(clip(x, e.e, 700), 790, y); });
    y += 80; x.font = `600 30px ${FONT}`; x.fillStyle = ACC; x.fillText('כותרות', 976, y); y += 10;
    (m.news || []).slice(0, 5).forEach(n => { y += 56; x.fillStyle = TXT; x.font = `400 26px ${FONT}`; x.fillText(clip(x, n.h, 840), 976, y); x.fillStyle = SUB; x.font = `400 20px ${FONT}`; x.textAlign = 'left'; x.fillText(n.s || '', 48, y); x.textAlign = 'right'; });
    foot(x, 'מקור: ניתוח הבוקר · עודכן ' + new Date(m.updated).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' }));
  },
  risk(x) {
    head(x, 'מפת סיכון', 'שינוי 24 שעות ותנודתיות יחסית (ATR שעתי), 9 נכסים');
    ASSETS.forEach((a, i) => { const s = market[a.id] || {}, X = 976 - (i % 3 + 1) * 300 - (i % 3) * 14, Y = 190 + Math.floor(i / 3) * 250, has = isFinite(s.chg);
      const k = has ? Math.min(1, Math.abs(s.chg) / 3) : 0, base = has ? (s.chg >= 0 ? [92, 158, 124] : [196, 107, 107]) : [60, 72, 82];
      x.fillStyle = `rgba(${base.join(',')},${has ? 0.18 + k * 0.5 : 1})`; roundRect(x, X, Y, 300, 232, 14); x.fill();
      x.textAlign = 'right'; x.fillStyle = TXT; x.font = `600 32px ${FONT}`; x.fillText(a.name, X + 280, Y + 52);
      x.font = `600 44px ${FONT}`; x.fillText(has ? (s.chg >= 0 ? '+' : '') + s.chg.toFixed(2) + '%' : 'אין מקור', X + 280, Y + 118);
      const ar = s.rep1h && s.rep1h.atrRatio; x.fillStyle = SUB; x.font = `400 24px ${FONT}`; x.fillText(isFinite(ar) ? 'תנודתיות יחסית ' + ar.toFixed(2) : 'תנודתיות: אין נתון', X + 280, Y + 170);
      x.fillText(KIND[srcKind(s)][0], X + 280, Y + 208); });
    foot(x, 'הערכה מנתוני מחיר בלבד. לא מודל סיכון של תיק');
  },
  academy(x) {
    head(x, 'שיעור: אנטומיה של נר', 'הנר השעתי האחרון של הזהב, על נתונים אמיתיים');
    const s = market.XAU || {}, k = s.k1h && s.k1h[s.k1h.length - 1];
    if (!k) { x.fillStyle = SUB; x.font = `400 34px ${FONT}`; x.fillText('אין מקור לנר: השיעור יוצג כשהנתונים ייטענו', 976, 260); return foot(x, '—'); }
    const lo = k.l, hi = k.h, sp = hi - lo || 1, py = v => 300 + (hi - v) / sp * 520, up = k.c >= k.o, cx = 380;
    x.strokeStyle = up ? UP : DN; x.lineWidth = 6; x.beginPath(); x.moveTo(cx, py(hi)); x.lineTo(cx, py(lo)); x.stroke();
    x.fillStyle = up ? UP : DN; x.fillRect(cx - 70, py(Math.max(k.o, k.c)), 140, Math.max(6, py(Math.min(k.o, k.c)) - py(Math.max(k.o, k.c))));
    const lab = (t, v) => { x.strokeStyle = SUB; x.lineWidth = 2; x.setLineDash([8, 8]); x.beginPath(); x.moveTo(cx + 90, py(v)); x.lineTo(640, py(v)); x.stroke(); x.setLineDash([]); x.textAlign = 'right'; x.fillStyle = TXT; x.font = `600 30px ${FONT}`; x.fillText(t, 976, py(v) + 10); x.fillStyle = SUB; x.font = `400 26px ${FONT}`; x.fillText(fmt(v, 'XAU'), 820, py(v) + 10); };
    lab('גבוה', hi); lab('נמוך', lo); lab(up ? 'פתיחה' : 'סגירה', Math.min(k.o, k.c)); lab(up ? 'סגירה' : 'פתיחה', Math.max(k.o, k.c));
    x.textAlign = 'right'; x.fillStyle = SUB; x.font = `400 26px ${FONT}`; x.fillText(up ? 'גוף ירוק: הסגירה מעל הפתיחה' : 'גוף אדום: הסגירה מתחת לפתיחה', 976, 900);
    foot(x, KIND[srcKind(s)][0] + ' · ' + new Date(k.t).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' }));
  },
  quant(x) {
    head(x, 'שיטת המחקר', 'כך נבדקת כל אסטרטגיה לפני שהיא נחשבת מוכחת');
    const bars = [['אימון', 0.5, '#52616C'], ['אימות', 0.2, '#327C83'], ['מבחן סופי', 0.3, '#24465E']]; let X = 976;
    bars.forEach(([t, w, c]) => { const W = w * 880; x.fillStyle = c; x.fillRect(X - W, 200, W - 6, 90); x.fillStyle = TXT; x.textAlign = 'center'; x.font = `600 28px ${FONT}`; x.fillText(t, X - W / 2, 256); X -= W; });
    x.textAlign = 'right'; x.fillStyle = SUB; x.font = `400 24px ${FONT}`; x.fillText('ציר הזמן: מהישן לחדש. המבחן הסופי נפתח פעם אחת בלבד', 976, 330);
    const rules = ['בלי מבט לעתיד: כל חישוב משתמש רק במה שהיה ידוע באותו נר', 'בלי דליפה בין אימון למבחן', 'גרסת נתונים, זרע ופרמטרים נרשמים לכל ריצה', 'בדיקת רגישות לפרמטרים לפני קבלה', 'גודל מדגם ואי ודאות מוצגים לצד כל תוצאה', 'ממצא שלא משוחזר על ידי מעיין לא מתקבל'];
    rules.forEach((r, i) => { x.fillStyle = ACC; x.beginPath(); x.arc(960, 420 + i * 84 - 9, 8, 0, 7); x.fill(); x.fillStyle = TXT; x.font = `400 30px ${FONT}`; x.fillText(r, 936, 420 + i * 84); });
    foot(x, 'תוצאות ריצות יוצגו כאן רק אחרי שישוחזרו. כרגע: אין ריצה מאומתת');
  },
  memory(x) {
    head(x, 'בריאות מערכת', 'מקור, סוג וזמן הנתון האחרון לכל נכס');
    ASSETS.forEach((a, i) => { const s = market[a.id] || {}, kd = srcKind(s), y = 210 + i * 62, [lab, lc] = KIND[kd];
      x.textAlign = 'right'; x.fillStyle = TXT; x.font = `600 28px ${FONT}`; x.fillText(a.name, 976, y);
      x.fillStyle = lc; x.beginPath(); x.arc(760, y - 9, 9, 0, 7); x.fill(); x.fillStyle = SUB; x.font = `400 24px ${FONT}`; x.fillText(lab, 740, y);
      x.textAlign = 'left'; x.fillText(kd === 'none' ? '—' : hhmm(s.k5[s.k5.length - 1].t), 48, y); });
    const st = [['תחזיות שמורות', len(readLS('mdw.preds'))], ['לקחים', len(readLS('mdw.lessons'))], ['עסקאות חיות', len(readLS('mdw.trades'))]];
    st.forEach(([t, v], i) => { const X = 976 - i * 310; x.fillStyle = PANEL; roundRect(x, X - 290, 800, 290, 140, 12); x.fill(); x.textAlign = 'right'; x.fillStyle = SUB; x.font = `400 24px ${FONT}`; x.fillText(t, X - 20, 845); x.fillStyle = TXT; x.font = `600 48px ${FONT}`; x.fillText(String(v), X - 20, 910); });
    foot(x, 'הנתונים נקראים מהדפדפן הזה בלבד');
  },
  council(x) {
    head(x, 'לוח ראיות', 'החלטה נשענת על ראיות עצמאיות, לא על רוב קולות');
    const ST = [['לא נבדק', SUB], ['השערה', '#9fb0bc'], ['בבדיקה', ACC], ['נתמך חלקית', '#c9a35c'], ['נתמך בראיות', UP], ['הופרך', DN], ['אין מספיק מידע', '#7d8b96']];
    ST.forEach(([t, c], i) => { const y = 220 + i * 70; x.fillStyle = c; roundRect(x, 700, y - 34, 276, 48, 10); x.fill(); x.fillStyle = BG; x.textAlign = 'center'; x.font = `600 26px ${FONT}`; x.fillText(t, 838, y); });
    const c = readLS('mdw.council'), n = len(c && c.decisions ? c.decisions : c);
    x.textAlign = 'right'; x.fillStyle = TXT; x.font = `600 34px ${FONT}`; x.fillText('החלטות שמורות', 640, 230); x.font = `600 72px ${FONT}`; x.fillText(String(n), 640, 320);
    x.fillStyle = SUB; x.font = `400 26px ${FONT}`; ['כל ראיה: מקור, גרסת נתונים, שיטה,', 'קבוצת עצמאות ומגבלות.', 'שתי ראיות מאותו מקור נספרות כאחת.'].forEach((t, i) => x.fillText(t, 640, 420 + i * 44));
    foot(x, n ? 'מתוך המועצה במתחם הקיים, קריאה בלבד' : 'אין החלטות שמורות בדפדפן הזה');
  },
};
export function deptScreen(kind) {
  const S = mk(1024, 1024);
  S.draw = () => { DRAW[kind](S.x); S.t.needsUpdate = true; };
  S.draw(); return S;
}

// ---------- מסכים נוספים (תוספות לקומות): מפת חום, מפת ליקווידציות, לוטים לפי שווי, איורי שוק שורי ודובי ----------
// מפת החום והליקווידציות מחושבות ב-live.js מנרות השעה. מפת הליקווידציות היא מודל (מינופים 10/25/50/100), לא נתון מהבורסה,
// והמסך אומר את זה. טבלת הלוטים נלקחת מ-specs.js, אותו מפרט MT5 שהמתחם משתמש בו. האיורים הם איורים, לא נתונים.
const HEAT_POS = [92, 158, 116], HEAT_NEG = [196, 107, 107];
function heatCol(v, max) { const k = Math.max(-1, Math.min(1, v / max)), a = Math.abs(k), c = k >= 0 ? HEAT_POS : HEAT_NEG; return `rgba(${c[0]},${c[1]},${c[2]},${0.14 + a * 0.76})`; }
function head2(x, w, t, sub) { x.fillStyle = BG; x.fillRect(0, 0, w, x.canvas.height); x.direction = 'rtl'; x.textAlign = 'right'; x.fillStyle = TXT; x.font = `600 34px ${FONT}`; x.fillText(t, w - 40, 58); x.fillStyle = SUB; x.font = `400 20px ${FONT}`; x.fillText(sub, w - 40, 90); x.fillStyle = LINE; x.fillRect(40, 108, w - 80, 2); }
function tag(x, t, X, Y, col) { x.font = `600 18px ${FONT}`; const w = x.measureText(t).width + 24; x.fillStyle = col + '33'; roundRect(x, X - w, Y - 22, w, 30, 15); x.fill(); x.fillStyle = col; x.textAlign = 'center'; x.fillText(t, X - w / 2, Y); x.textAlign = 'right'; }

const EXTRA = {
  heat(x) {
    const w = 1024; head2(x, w, 'מפת חום · 9 נכסים', 'שינוי באחוזים לפי טווח, עוצמת הצבע לפי ATR שעתי');
    const G = L.heatGrid(), top = 150, lw = 170, cw = (w - lw - 80) / L.HEAT_TF.length, rh = (512 - top - 44) / G.length;
    x.textAlign = 'center'; x.fillStyle = SUB; x.font = `600 18px ${FONT}`; L.HEAT_TF.forEach(([lab], i) => x.fillText(lab, w - 40 - lw - cw * i - cw / 2, top - 12));
    G.forEach((r, j) => { const y = top + j * rh; x.textAlign = 'right'; x.fillStyle = TXT; x.font = `600 20px ${FONT}`; x.fillText(r.a.name, w - 40, y + rh * 0.68);
      if (!r.cells) { x.fillStyle = SUB; x.font = `400 18px ${FONT}`; x.fillText('אין מקור', w - 40 - lw, y + rh * 0.68); return; }
      r.cells.forEach((c, i) => { const cx = w - 40 - lw - cw * (i + 1); x.fillStyle = c.atrs != null ? heatCol(c.atrs, 3) : heatCol(c.pct, 2); roundRect(x, cx + 3, y + 3, cw - 6, rh - 6, 6); x.fill();
        x.fillStyle = TXT; x.textAlign = 'center'; x.font = `600 17px ${FONT}`; x.direction = 'ltr'; x.fillText((c.pct >= 0 ? '+' : '') + c.pct.toFixed(2) + '%', cx + cw / 2, y + rh * 0.66); x.direction = 'rtl'; }); });
    x.textAlign = 'right'; x.fillStyle = SUB; x.font = `400 16px ${FONT}`; x.fillText('מקור: נרות שעה של המתחם · ' + hhmm(Date.now()), w - 40, 496);
  },
  liq(x, id) {
    const w = 1024, h = 512, a = ASSETS.find(q => q.id === id); head2(x, w, 'מפת ליקווידציות · ' + (a ? a.name : id), 'הערכה ממודל מינופים 10/25/50/100 על נרות שעה, לא נתון מהבורסה');
    const M = L.liqModel(id); if (!M) { x.fillStyle = SUB; x.font = `400 28px ${FONT}`; x.fillText('אין מקור', w - 40, 220); return; }
    const X = 40, Y = 126, W = w - 200, H = h - Y - 50; let mx = 0; for (let i = 0; i < M.G.length; i++) mx = Math.max(mx, M.G[i]); mx = mx || 1;
    const cw = W / M.win, rh = H / M.rows;
    for (let r = 0; r < M.rows; r++) for (let c = 0; c < M.win; c++) { const v = M.G[r * M.win + c]; if (!v) continue; const k = Math.pow(v / mx, 0.45);
      x.fillStyle = `rgba(${Math.round(50 + 150 * k)},${Math.round(90 + 90 * k)},${Math.round(130 + 60 * k)},${0.15 + 0.8 * k})`; x.fillRect(X + c * cw, Y + H - (r + 1) * rh, cw + 0.6, rh + 0.6); }
    const py = v => Y + H - (v - M.lo) / (M.hi - M.lo) * H;
    x.beginPath(); M.K.forEach((k, i) => { const px = X + (i + 0.5) * cw; i ? x.lineTo(px, py(k.c)) : x.moveTo(px, py(k.c)); }); x.strokeStyle = TXT; x.lineWidth = 2; x.stroke();
    x.textAlign = 'left'; x.font = `600 18px ${FONT}`;
    const lab = (p, t, col) => { if (!p) return; const yy = py(p.p); x.strokeStyle = col; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(X, yy); x.lineTo(X + W, yy); x.stroke(); x.setLineDash([]); x.fillStyle = col; x.fillText(t + ' ' + fmt(p.p), X + W + 12, yy + 6); };
    lab(M.up, 'שורטים', DN); lab(M.dn, 'לונגים', UP); x.fillStyle = TXT; x.fillText('מחיר ' + fmt(M.price), X + W + 12, py(M.price) + 6);
    x.textAlign = 'right'; x.fillStyle = SUB; x.font = `400 16px ${FONT}`; x.fillText((M.hasV ? 'משוקלל בנפח' : 'בלי נתון נפח, משקל שווה') + ' · 240 שעות אחרונות', w - 40, 496);
  },
  lots(x) {
    const w = 1024; const acc = SP.account(); head2(x, w, 'לוטים ביחס לשווי · MT5', acc ? `סיכון 1% מחשבון של ${SP.money(acc)}, סטופ 1.8 ATR` : 'חשבון לדוגמה 10,000$, סיכון 1%, סטופ 1.8 ATR. הזן גודל חשבון כדי לחשב לפי שלך');
    const cols = [['נכס', 984], ['0.01 לוט =', 830], ['שווי פוזיציה', 610], ['תזוזה', 470], ['לוטים ל-1%', 250]];
    x.font = `600 17px ${FONT}`; x.fillStyle = SUB; cols.forEach(([t, X]) => x.fillText(t, X, 140));
    ASSETS.forEach((a, i) => { const y = 176 + i * 34, r = SP.row(a.id); if (i % 2) { x.fillStyle = PANEL; x.fillRect(40, y - 24, w - 80, 34); }
      x.font = `600 18px ${FONT}`; x.fillStyle = TXT; x.fillText(a.name, 984, y);
      x.font = `400 17px ${FONT}`; x.fillStyle = TXT; x.fillText(clip(x, r.lotTxt, 200), 830, y); x.fillText(r.notional != null ? SP.money(r.notional) : 'אין מקור', 610, y);
      x.fillText(SP.money(r.perMove) + ' ל-' + r.moveTxt, 470, y);
      x.fillStyle = r.lots ? ACC : SUB; x.font = `600 18px ${FONT}`; x.fillText(r.lots ? r.lots.lots.toFixed(2) : 'אין מקור', 250, y); });
    x.fillStyle = SUB; x.font = `400 15px ${FONT}`; x.fillText('מפרט נפוץ אצל ברוקרים. כל ברוקר שונה: בדוק בחלון Specification ב-MT5', 984, 496);
  },
};
// איורים ממוסגרים: גרף שורי וגרף דובי. מצוירים פעם אחת, בלי נתונים, ומסומנים "איור"
function poster(x, bull) {
  const w = 768, h = 1024, col = bull ? UP : DN; x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, w, h);
  x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#18232D'; x.font = `600 64px ${FONT}`; x.fillText(bull ? 'שוק שורי' : 'שוק דובי', w / 2, 120);
  x.fillStyle = '#52616C'; x.font = `400 30px ${FONT}`; x.fillText(bull ? 'שיאים גבוהים יותר, שפלים גבוהים יותר' : 'שיאים נמוכים יותר, שפלים נמוכים יותר', w / 2, 168);
  const X = 70, Y = 230, W = w - 140, H = 600; x.strokeStyle = '#d9d4c9'; x.lineWidth = 1; for (let i = 0; i <= 6; i++) { x.beginPath(); x.moveTo(X, Y + i * H / 6); x.lineTo(X + W, Y + i * H / 6); x.stroke(); }
  // 20 נרות: שלוש דחיפות ושני תיקונים, כך שרואים שיאים ושפלים עולים (או יורדים)
  const path = [0, 1, 2, 3, 2.2, 1.6, 2.4, 3.4, 4.4, 5.2, 4.4, 3.9, 4.6, 5.6, 6.6, 7.4, 6.8, 7.3, 8.2, 9];
  let s = bull ? 11 : 29; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const n = path.length, cw = W / n, ks = [];
  const lv = i => { const v = 0.1 + path[i] / 9 * 0.8; return bull ? v : 1 - v; };
  for (let i = 0; i < n; i++) { const o = i ? lv(i - 1) : lv(0) + (bull ? -0.04 : 0.04), c = lv(i); ks.push({ o, c, h: Math.max(o, c) + 0.012 + r() * 0.03, l: Math.min(o, c) - 0.012 - r() * 0.03 }); }
  const py = v => Y + H - v * H;
  x.beginPath(); ks.forEach((k, i) => { const px = X + (i + 0.5) * cw; i ? x.lineTo(px, py(k.c)) : x.moveTo(px, py(k.c)); }); x.strokeStyle = col + '40'; x.lineWidth = 16; x.lineJoin = 'round'; x.stroke();
  ks.forEach((k, i) => { const cx = X + (i + 0.5) * cw, up = k.c >= k.o; x.strokeStyle = x.fillStyle = up ? UP : DN; x.lineWidth = 4; x.beginPath(); x.moveTo(cx, py(k.h)); x.lineTo(cx, py(k.l)); x.stroke(); x.fillRect(cx - cw * 0.34, py(Math.max(k.o, k.c)), cw * 0.68, Math.max(4, Math.abs(py(k.o) - py(k.c)))); });
  x.fillStyle = '#7d878e'; x.font = `400 26px ${FONT}`; x.fillText('איור להמחשה, לא נתוני שוק', w / 2, 930);
}
export function extraScreen(kind, id) { const S = mk(1024, 512); S.draw = () => { try { EXTRA[kind](S.x, id); } catch (e) { S.x.fillStyle = BG; S.x.fillRect(0, 0, 1024, 512); } S.t.needsUpdate = true; }; S.draw(); return S; }
const _post = {};
export function posterTex(bull) { const k = bull ? 'bull' : 'bear'; if (_post[k]) return _post[k]; const S = mk(768, 1024); poster(S.x, bull); S.t.needsUpdate = true; return (_post[k] = S.t); }
