// מסכים בעולם (סעיף 19): קנבס ברזולוציה מוגבלת, תוכן מנתוני data.js בלבד. כל מסך מציין מקור וזמן עדכון,
// ומבדיל בין חי, היסטורי באיחור ואין מקור. אין ערכים ממציאים: בלי נתונים מוצג "אין מקור".
// גדלים מקסימליים: שולחן 1024×512, מחלקה 1024×1024, מרכזי 2048×1024. לחיצה על מסך פותחת תצוגת HTML קריאה (ממשק, שלב 9).
import * as THREE from '../../vendor/three.bundle.js';
import { ASSETS, market } from '../data.js';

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
export function deskScreen(id) {
  const S = mk(1024, 512);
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
