// מחשב המייסד: 12 לשוניות לפי המפרט. כל לשונית מציגה מצב אמיתי; מה שעוד לא נבנה מוצג ככזה, לא כנתון.
// לשוניות נרשמות ב-registerTab, כך שמודולי המחקר מוסיפים תוכן בלי לשכפל חישוב.
import { exportAll, importAll, validateBackup } from '../storage/backup.js';
import { fmtTime } from '../util.js';
import { assetById } from '../data/candles.js';

export const TABS = [
  ['overview', 'סקירה'], ['analysis', 'חדר ניתוח'], ['replay', 'שחזור'], ['history', 'היסטוריה'], ['diag', 'אבחון'], ['stats', 'סטטיסטיקה'],
  ['agents', 'סוכנים'], ['knowledge', 'ידע'], ['research', 'מחקר'], ['lessons', 'לקחים'], ['health', 'בריאות וביקורת'], ['classic', 'הקלאסית'],
];
const R = {};
export const registerTab = (id, render) => { R[id] = render; };
let cur = null, C = null, token = 0;
export const founderOpen = () => !!cur;

export function openFounder(ctx, tab = 'overview') {
  C = ctx; const w = document.getElementById('founder'); w.hidden = false;
  if (!w.dataset.built) {
    w.innerHTML = '<div class="fbox" role="dialog" aria-modal="true" aria-label="מחשב המייסד"><header><h2>מחשב המייסד</h2><span class="fver"></span><button class="x" aria-label="סגירה">סגירה</button></header><nav role="tablist"></nav><section class="fbody" role="tabpanel" tabindex="0"></section></div>';
    w.querySelector('.x').onclick = closeFounder;
    const nav = w.querySelector('nav');
    for (const [id, name] of TABS) { const b = document.createElement('button'); b.role = 'tab'; b.dataset.tab = id; b.textContent = name; b.onclick = () => show(id); nav.append(b); }
    w.dataset.built = '1';
  }
  w.querySelector('.fver').textContent = `${ctx.ENGINE_VERSION} · ${ctx.RESEARCH_ENGINE}`;
  show(tab);
}
export function closeFounder() { const w = document.getElementById('founder'); w.hidden = true; cur = null; window.__core && (window.__core.founderTab = null); }

async function show(id) {
  cur = id; const w = document.getElementById('founder');
  w.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
  const body = w.querySelector('.fbody'), my = ++token;
  if (!body.firstChild || body.dataset.tab !== id) body.replaceChildren(el('p', 'note', 'טוען...'));
  window.__core && (window.__core.founderTab = id, window.__core.tabReady = false);
  // הלשונית נבנית בצד ומוחלפת בבת אחת; אם בינתיים נבחרה לשונית אחרת, התוצאה נזרקת
  const tmp = el('div');
  try { await (R[id] || BUILT[id] || notYet)(tmp, C); } catch (e) { tmp.replaceChildren(el('p', 'err', 'שגיאה בלשונית: ' + e.message)); C.health.errors.push({ at: Date.now(), where: 'tab:' + id, msg: e.message }); }
  if (my !== token) return;
  body.replaceChildren(...tmp.childNodes); body.dataset.tab = id;
  window.__core && (window.__core.tabReady = true);
}
export const refreshTab = () => cur && show(cur);

// ---------- עזרי DOM ----------
export function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
export function table(rows, head) {
  const t = el('table'); if (head) { const th = el('thead'), tr = el('tr'); head.forEach(h => tr.append(el('th', null, h))); th.append(tr); t.append(th); }
  const tb = el('tbody'); for (const r of rows) { const tr = el('tr'); r.forEach(c => { const td = el('td'); if (c instanceof Node) td.append(c); else td.textContent = c == null || c === '' ? 'אין נתון' : String(c); tr.append(td); }); tb.append(tr); } t.append(tb); return t;
}
export const h3 = t => el('h3', null, t);
export const note = t => el('p', 'note', t);
function notYet(body) { body.append(note('הלשונית הזאת עוד לא חוברה לנתונים. היא תוצג כאן כשהמודול שלה ייבנה; עד אז אין מה להציג, ולא מוצג ערך לדוגמה.')); }

// ---------- לשוניות שנבנו בשלב הזה ----------
const BUILT = {
  overview(body, c) {
    const { S, health } = c;
    body.append(h3('מקורות נתונים'));
    body.append(table(S.status.map(s => [assetById(s.asset)?.name || s.asset, s.ok ? (s.source === 'history' ? 'ארכיון מאוחד' : 'משיכה אחרונה') : 'נכשל', s.ok ? s.bars : '', s.ok ? fmtTime(s.last) : s.why, s.ok ? fmtTime(s.fetchedAt) : '']), ['נכס', 'מקור', 'נרות 5 דק׳', 'נר סגור אחרון', 'נמשך']));
    if (!S.status.length) body.append(note('אין נתון: הנרות עוד לא נטענו או שהטעינה נכשלה.'));
    body.append(h3('מערכת'));
    body.append(table([
      ['גרסת האולם', c.ENGINE_VERSION], ['גרסת מנוע המחקר', c.RESEARCH_ENGINE], ['תצוגה', health.mode === '3d' ? 'תלת-ממד' : 'דו-ממד'], ['איכות', c.QUALITY[health.quality]?.name],
      ['רשומות ביומן המחקר', S.journalCount], ['דוח נוכחי', S.report ? `${S.report.id} · ${assetById(S.report.asset)?.name} · ${fmtTime(S.report.cutoff)}` : 'אין'], ['מחקר היסטורי ביומן', S.evaluation ? `${S.evaluation.n} זוגות · ${S.evaluation.verdict}` : 'לא הורץ'], ['בדיקת השמטה', S.ablation ? fmtTime(S.ablation.at) : 'לא הורצה'], ['זמן טעינת נתונים', health.loadMs != null ? health.loadMs + ' ms' : 'אין נתון'],
    ]));
    body.append(h3('מגבלות ידועות'));
    const ul = el('ul'); for (const t of [
      'כל המחקר הוא סימולציה היסטורית לימודית. אין כאן המלצת מסחר, מינוף או ביצוע.',
      'מקור הנרות: Yahoo Finance בנרות 5 דקות. היסטוריה זמינה רק מהתקופה שנשמרה ב-git (כשבועיים, ולמדדים כשלושה חודשים).',
      'לכותרות החדשות אין חותמת זמן משלהן, ולכן הן לא משמשות בשחזור היסטורי.',
      'מפת הנזילות היא אומדן מנפח מסחר, לא ספר פקודות.',
    ]) ul.append(el('li', null, t)); body.append(ul);
  },
  health(body, c) {
    const { health, journal } = c;
    body.append(h3('ביצועים'));
    body.append(table([['תצוגה', health.mode], ['WebGL', health.webgl], ['איכות', health.quality], ['FPS בזמן תנועה', health.fps ?? 'לא נמדד עדיין (נמדד רק בזמן תנועה)'], ['זמן ציור פריים', health.renderMs != null ? health.renderMs + ' ms' : 'אין נתון'], ['לולאות פעילות', c.core.loops], ['ירידות איכות אוטומטיות', health.downgrades.length], ...(c.core.gpu && c.core.gpu() ? (g => [['GPU: גאומטריות / טקסטורות', `${g.geometries} / ${g.textures}`], ['קריאות ציור / משולשים בפריים', `${g.calls} / ${g.triangles.toLocaleString('en-US')}`], ['יחס פיקסלים', g.dpr]])(c.core.gpu()) : [])]));
    body.append(h3('אחסון'));
    const st = el('div'); body.append(st);
    if (navigator.storage?.estimate) navigator.storage.estimate().then(e => st.append(table([['בשימוש', Math.round(e.usage / 1024) + ' KB'], ['מכסה', Math.round(e.quota / 1048576) + ' MB']]))).catch(() => st.append(note('אין נתון')));
    body.append(h3('יומן המחקר (append-only)'));
    const jv = el('p', null, 'בודק שרשרת...'); body.append(jv);
    journal.verify().then(v => { jv.textContent = v.ok ? `השרשרת תקינה: ${v.n} רשומות` : `שבירה בשרשרת ברשומה ${v.at}: ${v.why}`; jv.className = v.ok ? 'ok' : 'err'; });
    body.append(h3('גיבוי ושחזור'));
    body.append(note('הגיבוי כולל את מפתחות המתחם (mdw.*, mdc.*), את מסדי המתחם ב-IndexedDB, ועותק לקריאה בלבד של נתוני הקלאסית. שחזור לא כותב לנתוני הקלאסית ולא דורס ערכים קיימים.'));
    const ex = el('button', 'btn', 'ייצוא גיבוי מלא (JSON)'); ex.onclick = async () => { ex.disabled = true; try { const b = await exportAll(); download(`multidesk-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(b)); await journal.append('backup.export', { counts: b.counts }); } catch (e) { alert('הייצוא נכשל: ' + e.message); } ex.disabled = false; };
    const im = el('input'); im.type = 'file'; im.accept = 'application/json'; im.className = 'file';
    const res = el('p'); im.onchange = async () => { const f = im.files[0]; if (!f) return; try { const b = JSON.parse(await f.text()); const v = validateBackup(b); if (v.length) { res.textContent = 'קובץ לא תקין: ' + v.join(', '); return; } const r = await importAll(b); res.textContent = `נכתבו ${r.written} מפתחות ו-${r.dbRecords} רשומות. זהים: ${r.same}. התנגשויות שלא נדרסו: ${r.conflicts.length}.`; await journal.append('backup.import', { written: r.written, dbRecords: r.dbRecords, conflicts: r.conflicts.length }); } catch (e) { res.textContent = 'השחזור נכשל: ' + e.message; } };
    body.append(ex, el('span', null, ' '), im, res);
    if (c.healthExtra) body.append(c.healthExtra());
    body.append(h3('שגיאות'));
    body.append(health.errors.length ? table(health.errors.slice(-30).reverse().map(e => [fmtTime(e.at), e.where, e.msg]), ['זמן', 'איפה', 'הודעה']) : note('אין שגיאות מאז הטעינה.'));
    body.append(h3('יומן ביקורת'));
    const au = el('div'); body.append(au);
    journal.list().then(rows => { au.append(rows.length ? table(rows.slice(-40).reverse().map(r => [r.seq, fmtTime(r.at), r.type, r.hash.slice(0, 10)]), ['#', 'זמן', 'סוג', 'hash']) : note('היומן ריק.')); });
  },
  classic(body) {
    body.append(note('המערכת הקלאסית נשארת כפי שהיא ונפתחת בלשונית נפרדת. האולם רק קורא ממנה, ולא מריץ את המנוע שלה במקביל.'));
    const a = el('a', 'btn', 'פתיחת המערכת הקלאסית'); a.href = '../index.html'; a.target = '_blank'; a.rel = 'noopener'; body.append(a);
    body.append(h3('המתחם הישן'));
    body.append(note('המתחם התלת-ממדי הקודם (קומות, משרדים, 76 סוכנים) נשמר כנתיב נפרד שאינו פעיל כברירת מחדל. הנתונים שלו לא נמחקו.'));
    const l = el('a', 'btn ghost', 'פתיחת המתחם הישן (legacy)'); l.href = 'legacy.html'; l.target = '_blank'; l.rel = 'noopener'; body.append(l);
  },
};

export function download(name, text, type = 'application/json') { const u = URL.createObjectURL(new Blob([text], { type })); const a = el('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
