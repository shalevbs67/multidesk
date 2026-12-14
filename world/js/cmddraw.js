// ציורי canvas למשרד המייסד ולוחות המחלקות. הכל מנתונים אמיתיים של שירותי המידע המשותפים (insight.js).
// המסך על השולחן: ערכת צבעים בהירה (סרגל כחול כהה, כרטיסים לבנים), כמו לוח בקרה. הלוחות במחלקות: כהים, כמו שאר המסכים.
import { txt, FONT, chart, levelsOf, T, al } from './draw.js';
import { overview, departments, KIND_HE, rn } from './insight.js';
import { byId, market } from './data.js';
import { stanceHe } from './agents.js';
import { items as kbItems, STATUS as KB_ST } from './fkb.js';
import { running, studies } from './research.js';

const L = { bg: '#F4F5F7', card: '#FFFFFF', line: '#DDE3E8', navy: '#1C3448', navy2: '#24465E', txt: '#18232D', txt2: '#52616C', mute: '#8A96A0', gold: '#B69A65', teal: '#327C83', ok: '#357557', warn: '#A66B26', err: '#B44444', soft: '#EEF2F5' };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function card(c, x, y, w, h, title, sub) {
  c.save(); c.shadowColor = 'rgba(24,35,45,.10)'; c.shadowBlur = 14; c.shadowOffsetY = 3; c.fillStyle = L.card; rr(c, x, y, w, h, 12); c.fill(); c.restore();
  c.strokeStyle = L.line; c.lineWidth = 1; rr(c, x + 0.5, y + 0.5, w - 1, h - 1, 12); c.stroke();
  if (title) txt(c, title, x + w - 16, y + 28, { size: 17, weight: 700, color: L.txt });
  if (sub) txt(c, sub, x + 16, y + 28, { size: 13, color: L.mute, align: 'left' });
}
const fit = (c, s, max, size, weight = 500) => { c.font = `${weight} ${size}px ${FONT}`; s = String(s || ''); if (c.measureText(s).width <= max) return s; while (s.length > 1 && c.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; };
const TABS = ['סקירה', 'פעילות חיה', 'אבחון איתותים', 'מחלקות', 'שיחות', 'מאגר ידע', 'כיסוי אקדמיה', 'מחקר', 'פגישות הנהלה', 'בריאות', 'יומן ביקורת'];
let OV = null, ovT = 0;
const ov = () => { if (!OV || Date.now() - ovT > 2500) { OV = overview(); ovT = Date.now(); } return OV; };

// ---------- המסך על שולחן המייסד: מרכז הפיקוד, סקירה ----------
export function deskDash(c, w, h) {
  const O = ov(), A = O.A, sb = Math.round(w * 0.13);
  c.fillStyle = L.bg; c.fillRect(0, 0, w, h);
  // סרגל צד מימין (עברית)
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, L.navy2); g.addColorStop(1, L.navy); c.fillStyle = g; c.fillRect(w - sb, 0, sb, h);
  txt(c, 'מרכז הפיקוד', w - 18, 38, { size: 21, weight: 800, color: '#fff' }); txt(c, 'משרד המייסד', w - 18, 60, { size: 12, color: '#B9C7D3' });
  c.fillStyle = L.gold; c.fillRect(w - sb + 18, 72, sb - 36, 2);
  const th = (h - 96) / TABS.length;
  TABS.forEach((t, i) => { const y = 92 + i * th; if (i === 0) { c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, w - sb + 8, y - th * 0.62, sb - 16, th * 0.86, 6); c.fill(); c.fillStyle = L.gold; c.fillRect(w - 10, y - th * 0.55, 3, th * 0.72); } txt(c, t, w - 22, y, { size: Math.min(15, th * 0.5), weight: i ? 500 : 700, color: i ? '#C9D5DF' : '#fff' }); });
  const X0 = 14, X1 = w - sb - 14, W0 = X1 - X0;
  // כותרת
  const now = new Date(); txt(c, 'סקירה כללית', X1, 34, { size: 24, weight: 800, color: L.txt });
  txt(c, `${now.toLocaleDateString('he-IL')} · ${now.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })} · נתונים חיים מהמתחם`, X0, 32, { size: 13, color: L.mute, align: 'left' });
  // כרטיסי מדדים
  const conv = O.D.reduce((s, d) => s + d.m60, 0), tested = O.hyps.filter(x => x.tested).length, kb = kbItems().filter(x => !x.archived), run = running();
  const K = [
    ['סוכנים פעילים', A.active.length + A.research.length, `${A.research.length} במחקר · ${A.moving.length} בתנועה · ${A.waiting.length} ממתינים`, L.teal],
    ['הודעות בשעה האחרונה', conv, `${A.talks.length} שיחות פעילות עכשיו`, L.navy2],
    ['השערות פתוחות', O.hyps.length, O.hyps.length ? `${tested} נבדקו מול תרחיש נגדי` : 'אין השערות עם ראיות', L.gold],
    ['סתירות', O.conflicts.length, O.conflicts.length ? fit(c, O.conflicts[0].roomName + ' · ' + byId(O.conflicts[0].asset).name, 200, 12) : 'אין סתירה בין השערות', O.conflicts.length ? L.warn : L.ok],
    ['מאגר הידע', kb.length, kb.length ? `${kb.filter(x => x.status === 'supported').length} נתמכו · ${kb.filter(x => x.status === 'testing').length} בבדיקה · ${run.length} מחקרים רצים` : 'עוד אין פריטים מהמייסד', L.teal],
    ['בריאות המערכת', `${O.Hh.ok}/${O.Hh.items.length}`, O.Hh.err ? (O.Hh.err === 1 ? 'בעיה אחת' : `${O.Hh.err} בעיות`) : O.Hh.warn ? (O.Hh.warn === 1 ? 'אזהרה אחת' : `${O.Hh.warn} אזהרות`) : 'הכל תקין', O.Hh.err ? L.err : O.Hh.warn ? L.warn : L.ok],
  ];
  const kw = (W0 - 10 * (K.length - 1)) / K.length, ky = 48, kh = 104;
  K.forEach(([t, v, s, col], i) => { const x = X1 - (i + 1) * kw - i * 10; card(c, x, ky, kw, kh); c.fillStyle = col; rr(c, x + kw - 6, ky + 14, 3, kh - 28, 2); c.fill();
    txt(c, t, x + kw - 18, ky + 26, { size: 13, weight: 600, color: L.txt2 }); txt(c, v, x + kw - 18, ky + 68, { size: 34, weight: 800, color: L.txt }); txt(c, fit(c, s, kw - 30, 12), x + kw - 18, ky + 92, { size: 12, color: L.mute }); });
  // מחלקות: פעילות מול איכות (בנפרד)
  const y2 = ky + kh + 14, h2 = h - y2 - 12, cw = W0 * 0.42;
  card(c, X1 - cw, y2, cw, h2, 'מחלקות: פעילות ואיכות', 'כמות היא לא איכות');
  const D = O.D.filter(d => d.agents), rowH = (h2 - 46) / D.length, mx = Math.max(10, ...D.map(d => d.m60));
  D.forEach((d, i) => { const y = y2 + 46 + i * rowH + rowH * 0.62, bx = X1 - cw + 16, bw = cw * 0.42;
    txt(c, fit(c, d.name, cw * 0.34, 13), X1 - 16, y, { size: 13, color: L.txt });
    c.fillStyle = L.soft; rr(c, bx + cw * 0.12, y - rowH * 0.42, bw, rowH * 0.5, 3); c.fill();
    c.fillStyle = d.color; rr(c, bx + cw * 0.12 + bw * (1 - d.m60 / mx), y - rowH * 0.42, bw * d.m60 / mx, rowH * 0.5, 3); c.fill();
    txt(c, d.m60, bx + cw * 0.12 - 6, y, { size: 12, color: L.txt2 });
    const q = d.qual.diversity; c.fillStyle = q == null ? L.line : q >= 60 ? L.ok : q >= 40 ? L.warn : L.err; c.beginPath(); c.arc(bx + 14, y - rowH * 0.18, 5, 0, 7); c.fill();
    txt(c, q == null ? '' : q, bx + 26, y, { size: 11, color: L.mute, align: 'left' }); });
  // שיחות פעילות
  const cw2 = W0 * 0.3, x2 = X1 - cw - 10 - cw2;
  card(c, x2, y2, cw2, h2, 'שיחות עכשיו', `${A.talks.length} חדרים`);
  if (!A.talks.length) txt(c, 'אין שיחה פעילה ב-3 הדקות האחרונות', x2 + cw2 - 16, y2 + 70, { size: 13, color: L.mute });
  A.talks.slice(0, 5).forEach((t, i) => { const y = y2 + 56 + i * ((h2 - 60) / 5); txt(c, fit(c, `${t.roomName}${t.topic ? ' · ' + t.topic : ''}`, cw2 - 32, 14, 700), x2 + cw2 - 16, y, { size: 14, weight: 700, color: L.txt }); txt(c, fit(c, `${t.who.length} משתתפים: ${t.text}`, cw2 - 32, 12), x2 + cw2 - 16, y + 18, { size: 12, color: L.txt2 }); });
  // סתירות ושינויים
  const cw3 = X1 - cw - cw2 - 20 - X0;
  card(c, X0, y2, cw3, h2, 'סתירות ושינויים', '');
  const lines = [...O.conflicts.slice(0, 3).map(x => [L.warn, `${byId(x.asset).name}: ${stanceHe(x.a.stance)} ${x.a.depth} מול ${stanceHe(x.b.stance)} ${x.b.depth}`, x.roomName]), ...O.changes.slice(0, 4).map(x => [L.teal, x.text, rn(x.room)])];
  if (!lines.length) txt(c, 'אין סתירות או שינויים משמעותיים', X0 + cw3 - 16, y2 + 70, { size: 13, color: L.mute });
  lines.slice(0, 5).forEach(([col, t, s], i) => { const y = y2 + 56 + i * ((h2 - 60) / 5); c.fillStyle = col; c.beginPath(); c.arc(X0 + cw3 - 20, y - 5, 4, 0, 7); c.fill(); txt(c, fit(c, t, cw3 - 46, 13, 600), X0 + cw3 - 32, y, { size: 13, weight: 600, color: L.txt }); txt(c, fit(c, s || '', cw3 - 46, 11), X0 + cw3 - 32, y + 16, { size: 11, color: L.mute }); });
}

// ---------- מסך הקיר הגדול: גרף ענק לנכס הנבחר + מפת המחלקות ----------
export function wallDash(c, w, h, focus) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, T.bg1); g.addColorStop(1, T.bg0); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const a = byId(focus), s = market[focus], cw = w * 0.68;
  txt(c, `${a.name} · שעה`, w - 28, 50, { size: 34, weight: 800, color: '#fff' });
  txt(c, s ? (s.live ? 'לייב · ' : 'באיחור · ') + (s.src || 'אין מקור') : 'טוען', w - cw + 10, 48, { size: 18, color: T.muted, align: 'left' });
  if (s && s.k1h && s.rep1h) chart(c, w - cw + 10, 74, cw - 30, h - 104, s.k1h, { bars: 140, levels: levelsOf(s.rep1h, ['sr', 'fib']), structure: s.rep1h.st.pts.slice(-8), gaps: s.rep1h.gaps });
  else txt(c, s ? s.src || 'אין מקור' : 'טוען…', w - cw / 2, h / 2, { size: 30, color: T.muted, align: 'center' });
  // מפת המחלקות
  const D = departments().filter(d => d.agents), x0 = 20, x1 = w - cw - 20, cols = 2, cellW = (x1 - x0 - 12) / cols, cellH = (h - 100) / Math.ceil(D.length / cols);
  txt(c, 'המתחם עכשיו', x1, 50, { size: 26, weight: 800, color: '#fff' });
  D.forEach((d, i) => { const cx = x1 - (i % cols + 1) * cellW - (i % cols) * 12, cy = 74 + Math.floor(i / cols) * cellH, hh = cellH - 10;
    c.fillStyle = al(d.color, 0.16 + d.heat * 0.5); rr(c, cx, cy, cellW, hh, 10); c.fill(); c.strokeStyle = al(d.color, 0.7); c.lineWidth = 2; rr(c, cx, cy, cellW, hh, 10); c.stroke();
    txt(c, fit(c, d.name, cellW - 70, 20, 700), cx + cellW - 14, cy + 30, { size: 20, weight: 700, color: '#fff' }); txt(c, d.status.icon, cx + 14, cy + 30, { size: 20, align: 'left' });
    txt(c, d.lead ? fit(c, `${byId(d.lead.asset).name} ${stanceHe(d.lead.stance)} · עומק ${d.lead.depth}`, cellW - 28, 16) : `${d.m10} הודעות ב-10 דק׳`, cx + cellW - 14, cy + hh - 14, { size: 16, color: '#c9d6e6' }); });
}

// ---------- לוח מחלקה: רק המידע הרלוונטי לחדר ----------
export function deptBoard(c, w, h, room) {
  const D = departments().find(d => d.id === room); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, T.bg1); g.addColorStop(1, T.bg0); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (!D) { txt(c, 'אין מקור', w / 2, h / 2, { size: 28, align: 'center', color: T.muted }); return; }
  c.fillStyle = al(D.color, 0.5); c.fillRect(0, 0, w, 6);
  txt(c, `${D.name} · לוח המחלקה`, w - 24, 46, { size: 28, weight: 800, color: '#fff' }); txt(c, `${D.status.icon} ${D.status.label}`, 24, 46, { size: 20, color: '#c9d6e6', align: 'left' });
  const kb = kbItems().filter(x => !x.archived && x.rooms.includes(room)), st = studies().filter(s => s.ref && kb.some(x => x.id === s.ref));
  const sec = [
    ['פעילות עכשיו', [`${D.m10} הודעות ב-10 דקות · ${D.m60} בשעה`, D.qual.diversity != null ? `גיוון הדיון ${D.qual.diversity} · ביקורת ${D.qual.critique ?? 0}%` : 'מעט מדי הודעות למדוד גיוון']],
    ['השערות ומחקר פתוח', D.hyps.length ? D.hyps.slice(0, 3).map(x => `${byId(x.asset).name} ${stanceHe(x.stance)} · עומק ${x.depth}${x.tested ? x.tested.held ? ' · עמדה בבדיקה נגדית' : ' · נפלה בבדיקה נגדית' : ' · לא נבדקה'}`) : ['אין השערה פתוחה']],
    ['ידע חדש מהמייסד', kb.length ? kb.slice(0, 3).map(x => `${x.title} · ${KB_ST[x.status]}${x.reads[room] ? '' : ' · טרם נקרא'}`) : ['אין פריט שהופנה למחלקה']],
    ['ממצאים שנבדקו', st.length ? st.slice(0, 2).map(s => `${s.title} · ${s.v.he}`) : ['אין ממצא מאומת עדיין']],
    ['שאלות פתוחות ונושאים', [...D.issues.slice(0, 2), ...(D.lessons ? [`${D.lessons} לקחים מחכים לאישור`] : [])].concat(D.issues.length || D.lessons ? [] : ['אין'])],
  ];
  let y = 92; const lh = Math.max(22, (h - 110) / 15);
  for (const [t, L2] of sec) { txt(c, t, w - 24, y, { size: 19, weight: 700, color: al(D.color, 1) === D.color ? '#9fd1d6' : '#9fd1d6' }); y += lh; for (const l of L2.slice(0, 3)) { txt(c, fit(c, l, w - 60, 17), w - 40, y, { size: 17, color: '#dfe7f1' }); y += lh * 0.92; } y += 4; if (y > h - 10) break; }
  void KIND_HE;
}
