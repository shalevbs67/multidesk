// לשוניות מחשב המייסד שמחוברות לשירות המחקר. כל מספר כאן נקרא מהדוח או מהיומן; אין חישוב נפרד למסך.
import { registerTab, el, table, h3, note, download, refreshTab } from './founder.js';
import { drawScreen } from './draw.js';
import { ASSETS, assetById, TF } from '../data/candles.js';
import { ROLES } from '../research/roles.js';
import { MAP, DECISION_NAMES } from '../research/mapping.js';
import { cutoffs, POLICY } from '../research/replay.js';
import { ENGINE_VERSION } from '../research/engine.js';
import { CONDS } from '../research/rules.js';
import { classic, CLASSIC_ID } from '../../js/classic.js';
import { migrateMemories, MEMORY_KEYS } from '../storage/migrate.js';
import { fmtTime, iso } from '../util.js';

const pc = x => x == null ? 'אין נתון' : (x * 100).toFixed(1) + '%';
// טווח מספרי בתוך טקסט RTL: בידוד LTR כדי שהגבול התחתון יופיע ראשון
const rg = ci => ci ? '\u2066' + pc(ci.lo) + '–' + pc(ci.hi) + '\u2069' : 'אין';
const name = id => assetById(id)?.name || id;
function assetSelect(S, val, onChange) {
  const s = el('select'); s.setAttribute('aria-label', 'נכס');
  for (const a of ASSETS) { const o = el('option', null, a.name + (S.series[a.id] ? '' : ' · אין נתון')); o.value = a.id; o.disabled = !S.series[a.id]; s.append(o); }
  s.value = val; s.onchange = () => onChange(s.value); return s;
}
const btn = (t, f, cls = 'btn') => { const b = el('button', cls, t); b.onclick = f; return b; };
const canvasOf = (id, S, w = 1024, h = 576) => { const c = el('canvas'); c.width = w; c.height = h; drawScreen(id, c.getContext('2d'), w, h, S); c.style.width = '100%'; return c; };

// ---------- חדר ניתוח ----------
registerTab('analysis', async (body, { S, svc }) => {
  const row = el('div', 'row'); body.append(row);
  const cs = S.series[S.focus] ? cutoffs(S.series[S.focus]) : [];
  const sel = el('select'); sel.setAttribute('aria-label', 'נקודת זמן');
  const o0 = el('option', null, 'הנר האחרון שנסגר'); o0.value = ''; sel.append(o0);
  for (const c of cs.slice().reverse()) { const o = el('option', null, fmtTime(c)); o.value = c; sel.append(o); }
  sel.value = S.report?.mode === 'historical' ? String(S.reportCutoff) : '';
  row.append(el('span', null, 'נכס:'), assetSelect(S, S.focus, async v => { await svc.report(v); refreshTab(); }), el('span', null, 'זמן:'), sel);
  sel.onchange = async () => { await svc.report(S.focus, sel.value ? +sel.value : null); refreshTab(); };
  const R = S.report;
  if (!R) { body.append(note('אין דוח: אין נתונים לנכס הזה.')); return; }
  body.append(note(`דוח ${R.id} · ${R.mode === 'historical' ? 'נקודת זמן היסטורית' : 'הנר האחרון שנסגר'} ${fmtTime(R.cutoff)} · snapshot ${R.snapshotId} · מנוע ${R.engineVersion}. מחקר תיאורי בלבד: לא המלצה ולא איתות.`));
  body.append(canvasOf('chart', S));
  body.append(h3('ארבע השערות · ניקוד יחסי (לא הסתברות)'));
  const ev = id => R.evidence.find(e => e.id === id);
  body.append(table(R.hypotheses.map(h => [h.name + (R.lead === h.id ? ' · מובילה' : ''), h.rel.toFixed(2), h.support.map(i => ev(i)?.roleName).filter((v, i, a) => a.indexOf(v) === i).join(', ') || 'אין', h.against.map(i => ev(i)?.roleName).filter((v, i, a) => a.indexOf(v) === i).join(', ') || 'אין']), ['השערה', 'ניקוד יחסי', 'תומכים', 'נגד']));
  body.append(el('p', R.lead ? 'ok' : 'warn', R.lead ? `השערה מובילה: ${R.hypotheses.find(h => h.id === R.lead).name}. כיוון תיאורי ${R.direction > 0 ? 'עלייה' : 'ירידה'} באופק ${R.horizonBars} שעות` : `לא מוכרע: ${R.abstainWhy}`));
  body.append(h3('ראיות לפי קבוצת תלות'));
  for (const g of R.groups) { body.append(el('p', 'badge', g.label)); body.append(table(g.members.map(id => { const e = ev(id); return [e.roleName, e.text, e.featureFamily, e.timeframe, e.direction > 0 ? 'עלייה' : e.direction < 0 ? 'ירידה' : 'ללא כיוון', fmtTime(e.observedAt)]; }), ['תפקיד', 'ראיה', 'משפחה', 'טווח', 'כיוון', 'נצפה'])); }
  const emp = R.evidence.filter(e => e.empty); if (emp.length) { body.append(h3('בלי ראיה בדוח הזה')); body.append(table(emp.map(e => [e.roleName, e.text]))); }
  body.append(h3('ביקורת (לא מצביעה)'));
  body.append(table([['שלמות', R.audit.complete ? 'כל התפקידים המצביעים הפיקו ראיה' : 'חסר: ' + R.audit.missing.map(id => ROLES.find(r => r.id === id)?.name).join(', ')], ['סתירות', R.audit.contradictions], ['דליפת מידע עתידי', R.audit.leakFree ? 'לא נמצאה' : R.audit.leak.join(', ')], ['אי-ודאות', R.audit.uncertainty.join(' · ') || 'אין הערה']]));
  body.append(h3('מגבלות')); const ul = el('ul'); R.limitations.forEach(l => ul.append(el('li', null, l))); body.append(ul);
});

// ---------- שחזור ----------
registerTab('replay', async (body, { S, svc }) => {
  body.append(note('שחזור משוחזר: המנוע רץ על snapshot של מה שהיה ידוע בזמן החיתוך. הכיוון נרשם ביומן לפני שנקראים הנתונים שאחריו. זה לא יומן של מה שנאמר בזמן אמת.'));
  const row = el('div', 'row'); body.append(row);
  const cs = S.series[S.focus] ? cutoffs(S.series[S.focus]) : [];
  const sel = el('select'); for (const c of cs) { const o = el('option', null, fmtTime(c)); o.value = c; sel.append(o); } sel.value = String(cs[Math.floor(cs.length / 2)] || '');
  row.append(el('span', null, 'נכס:'), assetSelect(S, S.focus, v => { S.focus = v; refreshTab(); }), el('span', null, 'חיתוך:'), sel, el('span', 'note', `אופק ${POLICY.horizonBars} שעות`));
  const out = el('div'); body.append(out);
  row.append(btn('הרץ ורשום מראש', async () => {
    out.innerHTML = ''; const { pre, rep } = await svc.preregOne(S.focus, +sel.value);
    out.append(table([['רשומה ביומן', '#' + pre.seq + ' · ' + pre.hash.slice(0, 12)], ['snapshot', rep.snapshotId], ['השערה מובילה', rep.lead ? rep.hypotheses.find(h => h.id === rep.lead).name : 'לא מוכרע'], ['כיוון תיאורי', rep.direction > 0 ? 'עלייה' : rep.direction < 0 ? 'ירידה' : 'נמנע: ' + rep.abstainWhy], ['קו בסיס (מומנטום)', rep.baseline > 0 ? 'עלייה' : rep.baseline < 0 ? 'ירידה' : 'אפס']]));
    const rv = btn('חשוף תוצאה', async () => { rv.disabled = true; const o = await svc.reveal(pre); out.append(table([['תוצאה', o.measurable ? `${o.moveAtr} ATR · ${o.label > 0 ? 'עלייה' : o.label < 0 ? 'ירידה' : 'ללא תזוזה'}` : 'לא ניתן למדוד: ' + o.why], ['השוואה', o.measurable && rep.direction ? (rep.direction === o.label ? 'הכיוון התאים' : 'הכיוון לא התאים') : 'אין השוואה']])); out.append(journalCompare(S.focus, +sel.value)); });
    out.append(rv);
  }));
  body.append(h3('הרצה סדרתית'));
  const r2 = el('div', 'row'); body.append(r2);
  r2.append(btn('שחזור לנכס הזה', () => { svc.startReplay([S.focus]); setTimeout(refreshTab, 50); }), btn('שחזור לכל 9 הנכסים', () => { svc.startReplay(ASSETS.map(a => a.id)); setTimeout(refreshTab, 50); }), btn('עצירה', () => svc.stop(), 'btn ghost'));
  body.append(canvasOf('replay', S, 1024, 360));
  body.append(note('ההרצה לא מתחילה לבד. כל חיתוך נשמר ביומן כשהוא מסתיים, כך שעצירה לא מוחקת דבר.'));
});
// השוואה ליומן שנצפה (איתותי הקלאסית, קריאה בלבד): מה נרשם שם סביב החיתוך
function journalCompare(asset, cutoff) {
  const c = classic(), w = el('div'); w.append(h3('השוואה ליומן הקלאסית (נצפה, לא משוחזר)'));
  if (!CLASSIC_ID[asset]) { w.append(note('הנכס לא קיים בקלאסית: אין יומן להשוואה.')); return w; }
  if (!c.ok) { w.append(note(c.why)); return w; }
  const near = c.signals.filter(s => s.asset === asset && Math.abs(s.t - cutoff) <= POLICY.horizonBars * TF.H1);
  w.append(near.length ? table(near.map(s => [fmtTime(s.t), s.tf, s.d > 0 ? 'לונג' : 'שורט', s.score, s.st, s.R]), ['זמן', 'טווח', 'כיוון', 'ציון', 'מצב', 'R']) : note('לא נרשם איתות בקלאסית סביב החיתוך.'));
  return w;
}

// ---------- היסטוריה ----------
registerTab('history', async (body, { S, journal }) => {
  const rows = await journal.list(), pre = new Map(rows.filter(r => r.type === 'replay.prereg').map(r => [r.seq, r]));
  const pairs = rows.filter(r => r.type === 'replay.outcome').map(o => ({ p: pre.get(o.body.preregSeq), o })).filter(x => x.p);
  const f = { asset: '', from: '', to: '', version: '', status: '' };
  const bar = el('div', 'row'); body.append(bar);
  const as = el('select'); as.append(new Option('כל הנכסים', '')); ASSETS.forEach(a => as.append(new Option(a.name, a.id)));
  const vs = el('select'); vs.append(new Option('כל הגרסאות', '')); [...new Set(pairs.map(x => x.p.body.engineVersion))].forEach(v => vs.append(new Option(v, v)));
  const st = el('select'); [['', 'כל המצבים'], ['called', 'קריאת כיוון'], ['abstain', 'נמנע'], ['unmeasurable', 'לא ניתן למדוד']].forEach(([v, t]) => st.append(new Option(t, v)));
  const d1 = el('input'); d1.type = 'date'; const d2 = el('input'); d2.type = 'date';
  bar.append(as, el('span', null, 'מ:'), d1, el('span', null, 'עד:'), d2, vs, st, el('span', 'note', 'טווח: H1 · מקור: ארכיון Yahoo'));
  const out = el('div'); body.append(out);
  const filtered = () => pairs.filter(({ p, o }) => (!f.asset || p.body.asset === f.asset) && (!f.version || p.body.engineVersion === f.version) && (!f.from || p.body.cutoff >= Date.parse(f.from)) && (!f.to || p.body.cutoff < Date.parse(f.to) + 864e5) && (!f.status || (f.status === 'unmeasurable' ? !o.body.measurable : f.status === 'abstain' ? !p.body.direction : !!p.body.direction)));
  const flat = () => filtered().map(({ p, o }) => ({ cutoff: iso(p.body.cutoff), asset: p.body.asset, tf: 'H1', engineVersion: p.body.engineVersion, source: S.series[p.body.asset]?.quality.source || '', snapshotId: p.body.snapshotId, run: p.body.runId, lead: p.body.lead || '', direction: p.body.direction, baseline: p.body.baseline, measurable: o.body.measurable, outcome: o.body.label ?? '', moveAtr: o.body.moveAtr ?? '', preregSeq: p.seq, outcomeSeq: o.seq }));
  const draw = () => { out.innerHTML = ''; const L = flat(); out.append(el('p', 'note', `${L.length} רשומות`)); out.append(L.length ? table(L.slice(-300).reverse().map(r => [r.cutoff.replace('T', ' ').slice(0, 16), name(r.asset), r.engineVersion, r.lead || 'לא מוכרע', r.direction > 0 ? 'עלייה' : r.direction < 0 ? 'ירידה' : 'נמנע', r.measurable ? (r.outcome > 0 ? 'עלייה' : r.outcome < 0 ? 'ירידה' : 'ללא תזוזה') + ` (${r.moveAtr})` : 'לא ניתן למדוד']), ['חיתוך UTC', 'נכס', 'גרסה', 'השערה', 'כיוון', 'תוצאה']) : note('אין רשומות. מריצים שחזור בלשונית "שחזור" או "מחקר".')); };
  for (const [elx, k] of [[as, 'asset'], [vs, 'version'], [st, 'status'], [d1, 'from'], [d2, 'to']]) elx.onchange = () => { f[k] = elx.value; draw(); };
  const csv = L => { const k = Object.keys(L[0] || { cutoff: '' }); return [k.join(','), ...L.map(r => k.map(x => JSON.stringify(r[x] ?? '')).join(','))].join('\n'); };
  bar.append(btn('ייצוא JSON', () => download('replay-history.json', JSON.stringify(flat(), null, 1))), btn('ייצוא CSV', () => download('replay-history.csv', '\ufeff' + csv(flat()), 'text/csv'), 'btn ghost'));
  draw();
});

// ---------- אבחון (קריאה בלבד מהקלאסית) ----------
registerTab('diag', async body => {
  body.append(note('קריאה בלבד מ-localStorage של הקלאסית (multiDeskV31). לא נכתב שם דבר, ומסד IndexedDB של הקלאסית לא נפתח. שער האיכות לא שונה.'));
  const c = classic(true);
  if (!c.ok) { body.append(el('p', 'warn', c.why)); }
  body.append(h3('שרשרת ההחלטה בקלאסית: מה ידוע ומה לא'));
  body.append(table([
    ['נתון חסר', 'לא מתועד', 'הקלאסית לא שומרת מועמדים שנחסמו בגלל חוסר נתונים'],
    ['ציון מתחת לסף (68)', 'לא מתועד', 'רק איתותים שעברו נשמרים; דחייה לפי ציון לא נרשמת'],
    ['חסימת M15', 'לא מתועד', 'נחסם לפני השמירה'],
    ['טווח גבוה (HTF) נגדי', 'לא מתועד', 'נחסם לפני השמירה'],
    ['realBlock (היסטוריה שלילית)', 'מחושב מחדש למטה', 'אפשר לשחזר מהאיתותים השמורים איזה דלי היה נחסם עכשיו; זה חישוב, לא אירוע שנרשם'],
    ['שגיאה', 'לא מתועד', 'אין יומן שגיאות של המנוע'],
  ], ['סיבת דחייה', 'מצב', 'הסבר']));
  if (!c.ok) return;
  const sig = c.signals;
  body.append(h3(`איתותים שנשמרו (עברו את השער): ${sig.length}`));
  const by = (f) => { const m = {}; sig.forEach(s => { const k = f(s); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  body.append(table(by(s => s.tf || 'אין').map(([k, v]) => [k, v]), ['טווח', 'מספר']));
  body.append(table(by(s => s.score >= 85 ? '85+' : s.score >= 75 ? '75-84' : s.score >= 68 ? '68-74' : 'מתחת ל-68').map(([k, v]) => [k, v]), ['טווח ציון', 'מספר']));
  const m15 = sig.filter(s => s.tf === 'M15').length, noHtf = sig.filter(s => s.htf == null).length, below = sig.filter(s => s.score < 68).length;
  body.append(table([['איתותי M15 שנשמרו למרות החסימה', m15, m15 ? 'נוצרו לפני החסימה או ממקור אחר' : ''], ['בלי ערך HTF שמור', noHtf, 'אי אפשר לדעת אם HTF נבדק'], ['ציון מתחת לסף שנשמר', below, below ? 'נוצרו לפני הסף או בגיבוי' : '']], ['בדיקה', 'מספר', 'פירוש']));
  body.append(h3('realBlock מחושב מחדש (לא אירוע מתועד)'));
  const real = sig.filter(s => s.done && !/backfill|seed|demo/i.test(s.src)), B = {};
  for (const s of real) { const k = `${s.asset || s.raw}|${s.tf}|${s.d > 0 ? 'לונג' : 'שורט'}`; (B[k] ||= { n: 0, R: 0 }); B[k].n++; B[k].R += s.R; }
  const rows = Object.entries(B).map(([k, v]) => { const sc = v.R / (v.n + 8); return [...k.split('|').map((x, i) => i === 0 ? name(x) : x), v.n, v.R.toFixed(2), sc.toFixed(3), v.n >= 8 && sc < -0.05 ? 'היה נחסם עכשיו' : 'לא נחסם']; });
  body.append(rows.length ? table(rows, ['נכס', 'טווח', 'כיוון', 'סגורים אמיתיים', 'סכום R', 'R/(n+8)', 'לפי הכלל']) : note('אין איתותים סגורים אמיתיים.'));
});

// ---------- סטטיסטיקה ----------
registerTab('stats', async (body, { S, svc }) => {
  await svc.loadEvaluation(); const E = S.evaluation;
  if (!E) { body.append(note('אין עדיין תוצאות שחזור ביומן לגרסת המנוע הנוכחית. מריצים בלשונית "מחקר".')); return; }
  const F = E.full;
  body.append(note(`מדגם: ${E.n} זוגות רישום→תוצאה · נכסים: ${E.assets.map(name).join(', ')} · ${E.horizonLabel} · מנוע ${E.engineVersion}. "כיוון נכון" אינו הצלחה מסחרית.`));
  body.append(table(['train', 'validation', 'test'].map(k => { const r = F[k]; return [{ train: 'אימון', validation: 'אימות', test: 'מבחן (מחוץ למדגם)' }[k], F.split.sizes[k], r.engine.called, pc(r.engine.hit), rg(r.engine.ci), pc(r.momentum.hit), pc(r.majority.hit), pc(r.engine.abstainRate), r.engine.unmeasurable]; }), ['קטע', 'גודל', 'קריאות', 'כיוון נכון', 'רווח סמך 95%', 'מומנטום', 'רוב האימון', 'הימנעות', 'לא ניתן למדוד']));
  body.append(note(`פיצול כרונולוגי 60/20/20, embargo ${POLICY.horizonBars} שעות (הוסרו ${F.split.dropped}). הספים נקבעו מראש ולא כוונו על המבחן.`));
  body.append(el('p', F.decided ? 'ok' : 'warn', 'הכרעה: ' + F.verdict));
  body.append(h3('לפי משטר שוק (תיאורי, כל המדגם)'));
  body.append(table(Object.entries(F.byRegime).map(([r, s]) => [r, s.called, pc(s.hit), rg(s.ci)]), ['משטר', 'קריאות', 'כיוון נכון', 'רווח סמך']));
  body.append(canvasOf('research', S, 1024, 576));
});

// ---------- סוכנים ----------
registerTab('agents', async (body, { S, svc }) => {
  await svc.loadEvaluation(); const A = S.ablation;
  body.append(note('תפקידים, לא דמויות. אף תפקיד אינו מודל שפה: "חישובי" = חישוב מספרי על נרות, "כלל" = תנאי קבוע. הסטטוס נקבע רק בבדיקת השמטה מחוץ למדגם.'));
  const r = el('div', 'row'); body.append(r);
  r.append(btn('הרץ בדיקת השמטה על 9 הנכסים', () => { svc.startAblation(ASSETS.map(a => a.id)); }), btn('עצירה', () => svc.stop(), 'btn ghost'));
  body.append(el('p', 'note', A ? `בדיקה אחרונה: ${fmtTime(A.at)} · ${A.sample.rows} חיתוכים, ${A.sample.oos} מחוץ למדגם, ${A.sample.measurable} מדידים · המנוע המלא: ${A.full.called} קריאות, ${pc(A.full.hit)}${A.stopped ? ' · נעצרה באמצע' : ''}` : 'בדיקת השמטה עוד לא הורצה בדפדפן הזה.'));
  body.append(table(ROLES.map(x => { const a = A?.roles?.[x.id]; return [x.name, x.kind === 'rule' ? 'כלל' : 'חישובי', x.votes ? 'כן' : 'לא', x.what, MAP.filter(m => m.target === x.id).map(m => m.old).join(', '), a ? `${a.changed} / ${a.decisive}` : '', a ? a.p : '', a ? a.costMs + ' ms' : '', a ? a.status : (['integrity', 'auditor'].includes(x.id) ? 'נבדק לפי תפקידו' : 'לא נבדק')]; }), ['תפקיד', 'סוג', 'מצביע', 'מה הוא עושה', 'מקורות ישנים', 'שינה / מכריע', 'p', 'עלות', 'סטטוס']));
  body.append(h3('מיפוי 76 הסוכנים הישנים'));
  const sum = Object.entries(DECISION_NAMES).map(([k, v]) => `${v}: ${MAP.filter(m => m.decision === k).length}`).join(' · '); body.append(note(sum + '. שום סוכן או זיכרון לא נמחק; המתחם הישן נשאר בנתיב נפרד.'));
  body.append(table(MAP.map(m => [m.old, DECISION_NAMES[m.decision], m.target ? (ROLES.find(r => r.id === m.target)?.name || m.target) : '', m.reason]), ['מזהה ישן', 'החלטה', 'יעד', 'נימוק']));
});

// ---------- ידע ----------
registerTab('knowledge', async (body, { svc }) => {
  const items = await svc.kb();
  body.append(note('המקור: מאגר הידע של המייסד (mdw.fkb), קריאה בלבד. הסטטוסים החדשים נרשמים ביומן. "הובן" דורש כלל שאפשר לבדוק ובדיקה עצמאית שרצה; ניסוח מחדש לא נחשב הבנה. כלל נכנס למחקר רק אחרי "נתמך" ואישור מפורש.'));
  const bar = el('div', 'row'); const q = el('input'); q.placeholder = 'חיפוש'; q.setAttribute('aria-label', 'חיפוש'); const cat = el('select'); cat.append(new Option('כל הקטגוריות', '')); [...new Set(items.map(i => i.cat).filter(Boolean))].forEach(c => cat.append(new Option(c, c)));
  const stS = el('select'); ['', 'התקבל', 'נקרא', 'נבדק', 'נתמך', 'נדחה', 'לא מספיק'].forEach(s => stS.append(new Option(s || 'כל המצבים', s)));
  bar.append(q, cat, stS); body.append(bar);
  const out = el('div'); body.append(out);
  const draw = () => {
    out.innerHTML = '';
    const L = items.filter(i => (!q.value || (i.title + ' ' + i.content + ' ' + i.source).includes(q.value)) && (!cat.value || i.cat === cat.value) && (!stS.value || i.status === stS.value));
    if (!items.length) { out.append(note('מאגר הידע ריק בדפדפן הזה.')); return; }
    out.append(table(L.map(i => {
      const act = el('div', 'row');
      if (i.status === 'התקבל') act.append(btn('סמן נקרא', async () => { await svc.kbMark(i.id, 'kb.read'); refreshTab(); }, 'btn ghost'));
      if (i.testable) act.append(btn('בדיקה עצמאית', async e => { e.target.disabled = true; const t = await svc.kbTest(i); alert(`${t.status}: ${t.why}`); refreshTab(); }, 'btn ghost'));
      if (i.status === 'נתמך' && !i.approved) act.append(btn('אשר לשימוש במחקר', async () => { if (confirm('הכלל ייכנס לתפקיד "ידע ולמידה" בדוחות ובשחזורים הבאים. להמשיך?')) { await svc.kbMark(i.id, 'kb.approve'); refreshTab(); } }));
      return [i.title, i.cat || 'אין', i.source || 'אין מקור', 'v' + i.version, i.ruleText || 'אין כלל שאפשר לבדוק', i.status + (i.approved ? ' · מאושר למחקר' : ''), i.understood ? 'כן (נבדק)' : 'לא', i.tests.length ? i.tests[i.tests.length - 1].why : '', act];
    }), ['טענה', 'קטגוריה', 'מקור', 'גרסה', 'כלל לבדיקה', 'סטטוס', 'הובן', 'בדיקה אחרונה', '']));
  };
  q.oninput = draw; cat.onchange = draw; stS.onchange = draw; draw();
  body.append(h3('תנאים שאפשר לבדוק'));
  body.append(note(Object.values(CONDS).map(c => c.he).join(' · ')));
});

// ---------- מחקר ----------
registerTab('research', async (body, { S, svc, journal }) => {
  body.append(note('תור ההרצה: עבודה אחת בכל פעם, סדרתית, ניתנת לעצירה. התוצאות נכתבות ליומן append-only ונקראות ממנו בכל המסכים.'));
  const r = el('div', 'row'); body.append(r);
  r.append(btn('שחזור 9 הנכסים', () => svc.startReplay(ASSETS.map(a => a.id))), btn('בדיקת השמטה', () => svc.startAblation(ASSETS.map(a => a.id))), btn('עצירה', () => svc.stop(), 'btn ghost'), btn('רענון', () => refreshTab(), 'btn ghost'));
  body.append(el('p', 'note', svc.busy() ? 'עבודה רצה: ' + (S.replay?.label || '') : 'אין עבודה פעילה.'));
  body.append(canvasOf('replay', S, 1024, 360));
  const rows = await journal.list();
  body.append(h3('הרצות'));
  const runs = rows.filter(x => x.type === 'replay.end' || x.type === 'ablation.result');
  body.append(runs.length ? table(runs.slice(-30).reverse().map(x => [fmtTime(x.at), x.type === 'replay.end' ? 'שחזור' : 'השמטה', x.body.runId, x.type === 'replay.end' ? `${x.body.done}/${x.body.total}, נמנע ${x.body.abstained}` : `${x.body.done}/${x.body.total}`, x.body.stopped ? 'נעצר' : 'הושלם']), ['זמן', 'סוג', 'מזהה', 'היקף', 'מצב']) : note('אין הרצות עדיין.'));
  body.append(h3('השוואת גרסאות מנוע'));
  const pre = new Map(rows.filter(x => x.type === 'replay.prereg').map(x => [x.seq, x.body])), byV = {};
  for (const o of rows.filter(x => x.type === 'replay.outcome')) { const p = pre.get(o.body.preregSeq); if (!p) continue; const v = (byV[p.engineVersion] ||= { n: 0, called: 0, hits: 0 }); v.n++; if (o.body.measurable && p.direction) { v.called++; if (p.direction === o.body.label) v.hits++; } }
  body.append(Object.keys(byV).length ? table(Object.entries(byV).map(([v, x]) => [v + (v === ENGINE_VERSION ? ' · נוכחית' : ''), x.n, x.called, x.called ? pc(x.hits / x.called) : 'אין']), ['גרסה', 'חיתוכים', 'קריאות מדידות', 'כיוון נכון (כל המדגם)']) : note('אין נתונים להשוואה.'));
});

// ---------- לקחים ----------
registerTab('lessons', async (body, { svc, journal }) => {
  body.append(note('לקח הוא הצעה מנומקת. הוא לא משנה את המנוע. כדי שישפיע צריך לנסח אותו ככלל בבסיס הידע, לבדוק אותו בבדיקה עצמאית ולאשר במפורש.'));
  const f = el('div', 'row'); const claim = el('input'); claim.placeholder = 'הטענה'; const reason = el('input'); reason.placeholder = 'נימוק'; const counter = el('input'); counter.placeholder = 'ראיה נגדית ידועה'; const research = el('input'); research.placeholder = 'מזהה מחקר (אם יש)';
  [claim, reason, counter, research].forEach(i => { i.style.minWidth = '180px'; i.setAttribute('aria-label', i.placeholder); });
  f.append(claim, reason, counter, research, btn('הוסף הצעה', async () => { if (!claim.value.trim() || !reason.value.trim()) return alert('צריך טענה ונימוק'); await journal.append('lesson.proposal', { claim: claim.value.trim(), reason: reason.value.trim(), counter: counter.value.trim(), research: research.value.trim() || null }); refreshTab(); }));
  body.append(f);
  const L = await svc.lessons();
  body.append(L.length ? table(L.map(l => { const a = el('div', 'row'); if (!l.legacy && l.status === 'ממתין לבדיקה') { const ok = btn('אשר', async () => { await journal.append('lesson.decision', { proposal: l.id, decision: 'אושר כהצעה, ממתין לבדיקה ככלל' }); refreshTab(); }, 'btn ghost'); ok.disabled = !l.research; ok.title = l.research ? '' : 'אישור דורש מחקר מקושר'; a.append(ok, btn('דחה', async () => { await journal.append('lesson.decision', { proposal: l.id, decision: 'נדחה' }); refreshTab(); }, 'btn ghost')); } return [l.text, l.reason || '', l.counter || '', l.research || (l.legacy ? l.src : 'אין'), l.status, a]; }), ['טענה', 'נימוק', 'ראיה נגדית', 'מחקר', 'מצב', '']) : note('אין לקחים.'));
});

// ---------- בריאות: העברת זיכרונות (בנוסף ללשונית הבסיסית) ----------
export function migrationBlock(journal) {
  const w = el('div'); w.append(h3('העברת זיכרונות מהמתחם הישן'));
  w.append(note('העתקה ליומן עם מקור. המפתחות המקוריים נשארים כמו שהם. ריצה חוזרת לא משכפלת. מפתחות: ' + MEMORY_KEYS.map(k => k[0]).join(', ')));
  const res = el('p'); w.append(btn('העתק זיכרונות ליומן', async e => { e.target.disabled = true; const r = await migrateMemories({ journal }); res.textContent = `הועתקו ${r.imported.length}, ללא שינוי ${r.unchanged.length}, לא קיימים ${r.missing.length}${r.bad.length ? ', לא תקינים ' + r.bad.length : ''}`; e.target.disabled = false; }), res);
  return w;
}
