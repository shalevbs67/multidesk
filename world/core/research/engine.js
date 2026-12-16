// מנוע הראיות: מריץ את התפקידים על snapshot, מקבץ ראיות חופפות לפי מקור ותלות, מנקד 4 השערות בניקוד יחסי,
// ומפיק דוח אחיד אחד (mdc-report/1). אין אחוזי הסתברות: אין כיול. אין המלצת כניסה/יציאה: רק תיאור היסטורי.
// הדוח הוא מקור האמת היחיד לכל המסכים; מסך לא מחשב לבד.
import { sha256, stableJSON } from '../util.js';
import * as K from './tools.js';
import { ROLES } from './roles.js';
import { POLICY } from './replay.js';

export const ENGINE_VERSION = 'evidence-1.0.0';
export const REPORT_SCHEMA = 'mdc-report/1';
export const HYPS = [['cont', 'המשך'], ['brk', 'פריצה'], ['rej', 'דחייה'], ['rev', 'היפוך']];
const LEAD_MARGIN = 0.25, LEAD_MIN = 0.2;
// ראיות תלויות (אותו מקור ואותם נתונים) לא נספרות פעמיים: סכום הקבוצה חסום ל-±1, וראיה בלי עמדה לא מדללת אותה
const clip = x => Math.max(-1, Math.min(1, x));

// שלב 1: ראיות. מחושב פעם אחת לכל snapshot; ההשמטה (ablation) מקבצת מחדש בלי לחשב מחדש
export function collectEvidence(snap, asset, { rules = [] } = {}) {
  const data = snap.data[asset];
  if (!data || data.tfs.H1.length < 2) return { ctx: { asset, integrity: { ok: false } }, evidence: [], cost: {} };
  const h1 = data.tfs.H1, last = h1[h1.length - 1].c, a = K.atr(h1, 14) || (last * 0.001);
  const c = K.closes(h1), e20 = K.ema(c, 20), e50 = K.ema(c, 50);
  const ctx = { snap, asset, data, h1, last, atr: a, T: e20 && e50 ? Math.sign(e20 - e50) : 0, source: data.source, observedAt: data.lastClose, rules };
  const evidence = [], cost = {};
  for (const r of ROLES) {
    if (r.id === 'auditor') continue;
    if (r.id !== 'integrity' && !ctx.integrity?.ok) continue;
    const t0 = (globalThis.performance || Date).now();
    try { evidence.push(...r.run(ctx, r)); } catch (e) { evidence.push({ id: r.id + ':error', role: r.id, roleName: r.name, error: String(e.message), h: {}, direction: 0, empty: true, text: 'שגיאה בחישוב', limitations: ['שגיאה: ' + e.message], dependencies: [], observedAt: ctx.observedAt }); }
    cost[r.id] = (globalThis.performance || Date).now() - t0;
  }
  ctx.baseline = h1.length > 5 ? Math.sign(last - h1[h1.length - 5].c) : 0; // קו בסיס מומנטום: 4 נרות שעה אחרונים
  return { ctx, evidence, cost };
}

// קבוצת תלות: אותו מקור ואותם נתונים בסיסיים (מחיר/נפח של נכס), בלי קשר לטווח הזמן או לשם התכונה
export const depKey = e => (e.dependencies || []).map(d => { const [a, , f] = d.split(':'); return a + ':' + (f === 'volume' ? 'volume' : f === 'time' ? 'time' : 'price'); }).sort().filter((x, i, s) => s.indexOf(x) === i).join('+') || e.role;

// שלב 2: קיבוץ, ניקוד, השערה מובילה, ביקורת
export function aggregate(ctx, evidence, { exclude = [] } = {}) {
  const ex = new Set(exclude);
  const live = evidence.filter(e => !ex.has(e.role) && !e.empty && e.role !== 'integrity');
  const gmap = new Map();
  for (const e of live) { const k = depKey(e); (gmap.get(k) || gmap.set(k, []).get(k)).push(e); }
  const groups = [...gmap.entries()].map(([k, m]) => ({ key: k, label: k.replace(/\+/g, ' + ').replace(/:price/g, ' מחיר').replace(/:volume/g, ' נפח'), members: m.map(e => e.id), weight: 1 }));
  const G = groups.length;
  const hyps = HYPS.map(([id, name]) => {
    let s = 0; const support = [], against = [];
    for (const g of groups) { const ms = g.members.map(i => live.find(e => e.id === i)); s += clip(ms.reduce((a, e) => a + (e.h[id] || 0), 0)); for (const e of ms) { if (e.h[id] > 0) support.push(e.id); else if (e.h[id] < 0) against.push(e.id); } }
    return { id, name, score: +s.toFixed(4), rel: G ? +(s / G).toFixed(4) : 0, support, against };
  });
  const sorted = hyps.slice().sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const top = sorted[0], second = sorted[1];
  const integrityOk = !!ctx.integrity?.ok;
  let lead = null, why = null;
  if (!integrityOk) why = 'שלמות נתונים: ' + (evidence.find(e => e.role === 'integrity')?.text || 'אין נתונים');
  else if (!G) why = 'אין ראיות';
  else if (top.rel < LEAD_MIN) why = `ההשערה החזקה (${top.name}) חלשה מדי בניקוד יחסי`;
  else if (top.score - second.score < LEAD_MARGIN) why = `פער קטן בין ${top.name} ל${second.name}`;
  else lead = top.id;
  // כיוון נגזר מההשערה המובילה בלבד; בלי השערה מובילה אין כיוון
  const D = groups.reduce((a, g) => { const ms = g.members.map(i => live.find(e => e.id === i)); return a + clip(ms.reduce((x, e) => x + (e.direction || 0), 0)); }, 0);
  const side = ctx.range ? (ctx.range.pos >= 0.5 ? 1 : -1) : 0;
  let direction = 0;
  if (lead === 'cont') direction = ctx.T; else if (lead === 'rev') direction = -ctx.T; else if (lead === 'brk') direction = Math.sign(D) || side; else if (lead === 'rej') direction = -side;
  if (lead && !direction) why = 'השערה מובילה בלי כיוון מוגדר (אין מגמה)';
  // ביקורת: לא מצביעה
  const voting = ROLES.filter(r => r.votes && !ex.has(r.id)).map(r => r.id);
  const missing = voting.filter(id => !live.some(e => e.role === id));
  const pos = live.filter(e => e.direction > 0).map(e => e.id), neg = live.filter(e => e.direction < 0).map(e => e.id);
  const leak = evidence.filter(e => e.observedAt != null && e.observedAt > ctx.snap?.cutoff).map(e => e.id);
  const unc = [];
  if (G < 2) unc.push('פחות משתי קבוצות ראיה בלתי תלויות');
  if (ctx.tail) unc.push('זנבות כבדים');
  if (ctx.regime === 'מעבר') unc.push('משטר שוק במעבר');
  if (pos.length && neg.length) unc.push(`ראיות סותרות: ${pos.length} לעלייה, ${neg.length} לירידה`);
  const audit = { complete: !missing.length, missing, contradictions: Math.min(pos.length, neg.length), for: pos, against: neg, leak, leakFree: !leak.length, uncertainty: unc };
  const limitations = [...new Set(evidence.filter(e => !ex.has(e.role)).flatMap(e => e.limitations || []))];
  if (leak.length) { lead = null; direction = 0; why = 'דליפת מידע עתידי: ' + leak.join(','); }
  return { groups, hypotheses: hyps, lead, direction: lead ? direction : 0, abstainWhy: lead && direction ? null : why, audit, limitations, D: +D.toFixed(4) };
}

export async function buildReport(snap, asset, { exclude = [], rules = [], pre } = {}) {
  const { ctx, evidence, cost } = pre || collectEvidence(snap, asset, { rules });
  const ag = aggregate(ctx, evidence, { exclude });
  const stances = ROLES.map(r => { const es = evidence.filter(e => e.role === r.id && !e.empty); return { role: r.id, name: r.name, kind: r.kind, votes: r.votes, n: es.length, direction: es.reduce((a, e) => a + (e.direction || 0), 0) }; });
  const body = { schema: REPORT_SCHEMA, asset, cutoff: snap.cutoff, snapshotId: snap.id, engineVersion: ENGINE_VERSION, tf: 'H1', horizonBars: POLICY.horizonBars, exclude, evidence, ...ag, regime: ctx.regime || null, baseline: ctx.baseline ?? null, trend: ctx.T ?? null, range: ctx.range || null, stances, cost };
  body.id = 'rep_' + (await sha256(stableJSON({ s: snap.id, a: asset, v: ENGINE_VERSION, x: exclude, r: rules.map(r => r.id) }))).slice(0, 16);
  body.scores = Object.fromEntries(ag.hypotheses.map(h => [h.id, h.rel]));
  return body;
}

// מתאם למכונת הזמן
export const engineFn = (opts = {}) => (snap, asset) => buildReport(snap, asset, opts);
