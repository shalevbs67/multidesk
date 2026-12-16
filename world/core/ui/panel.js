// תצוגה דו-ממדית קריאה של מסך: אותו ציור כמו במסך התלוי, בגודל מלא, עם הסבר מה מוצג ומה המקור.
import { drawScreen, SCREEN_META } from './draw.js';

let open = null;
export const panelOpen = () => !!open;

export function openPanel(id, S, opt = {}) {
  closePanel();
  const wrap = document.getElementById('panel'); wrap.hidden = false; wrap.innerHTML = '';
  const box = document.createElement('div'); box.className = 'pbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  const head = document.createElement('header');
  const h = document.createElement('h2'); const x = document.createElement('button'); x.className = 'x'; x.textContent = 'סגירה'; x.onclick = closePanel; x.setAttribute('aria-label', 'סגירה');
  head.append(h, x); box.append(head);
  if (id === 'station') {
    const r = S.stations?.[opt.index];
    h.textContent = r ? r.name : `עמדה ${opt.index + 1}`;
    const p = document.createElement('div'); p.className = 'pbody';
    p.innerHTML = r ? '' : '<p>העמדה פנויה. העמדות מאוישות רק בתפקידים שהוכיחו תרומה בבדיקת השמטה, לא כדי למלא את השולחן.</p>';
    if (r) { for (const [k, v] of [['סוג', r.kind], ['תפקיד', r.desc], ['סטטוס', r.status], ['שורה אחרונה', r.line || 'אין']]) { const d = document.createElement('p'); d.innerHTML = `<b></b> <span></span>`; d.querySelector('b').textContent = k + ':'; d.querySelector('span').textContent = v || 'אין נתון'; p.append(d); } }
    box.append(p);
  } else {
    const M = SCREEN_META[id]; h.textContent = M.title;
    const sub = document.createElement('p'); sub.className = 'psub'; sub.textContent = M.what; box.append(sub);
    const c = document.createElement('canvas'); const dpr = Math.min(2, devicePixelRatio || 1); c.width = 1024 * dpr; c.height = 576 * dpr; c.className = 'pcanvas';
    const g = c.getContext('2d'); g.scale(dpr, dpr); drawScreen(id, g, 1024, 576, S); box.append(c);
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', M.title);
  }
  wrap.append(box);
  wrap.onclick = e => { if (e.target === wrap) closePanel(); };
  open = { id }; x.focus();
  window.__core && (window.__core.panel = id);
}
export function closePanel() { const w = document.getElementById('panel'); if (w) { w.hidden = true; w.innerHTML = ''; } open = null; window.__core && (window.__core.panel = null); }
