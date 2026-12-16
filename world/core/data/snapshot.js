// Snapshot היסטורי: תמונה קפואה של כל מה שהיה ידוע בזמן cutoff, ושום דבר אחריו.
// נבנה מהסדרות המלאות, אבל מכיל רק נרות שנסגרו עד cutoff. אובייקט קפוא (deepFreeze), נפרד ממצב השוק החי,
// כך שמחקר לא יכול לשנות state גלובלי. ה-hash מחושב מהתוכן, ונשמר לפני חשיפת תוצאה.
import { TF, closedBy, ASSETS } from './candles.js';
import { sha256, stableJSON, deepFreeze } from '../util.js';

export const SNAPSHOT_SCHEMA = 'mdc-snapshot/1';
// כמה נרות לשמור לכל טווח: מספיק ל-warmup של כל התפקידים, לא יותר (זיכרון וזמן hash)
export const KEEP = { M5: 600, M15: 400, H1: 400, H4: 200, D1: 120 };

export function cutSnapshot(all, cutoff, { assets = ASSETS.map(a => a.id), keep = KEEP } = {}) {
  const data = {};
  for (const id of assets) {
    const s = all[id]; if (!s) { data[id] = null; continue; }
    const tfs = {};
    for (const k of Object.keys(TF)) { const b = closedBy(s.series[k] || [], TF[k], cutoff); tfs[k] = b.slice(-keep[k]); }
    const lastM5 = tfs.M5[tfs.M5.length - 1];
    data[id] = { tfs, lastClose: lastM5 ? lastM5.t + TF.M5 : null, source: s.quality?.source || null };
  }
  return { schema: SNAPSHOT_SCHEMA, cutoff, data };
}

export async function makeSnapshot(all, cutoff, opt) {
  const s = cutSnapshot(all, cutoff, opt);
  s.id = 'snap_' + (await sha256(stableJSON(s))).slice(0, 16);
  return deepFreeze(s);
}

// הבטחת אי-דליפה: אף נר בסנאפשוט לא נסגר אחרי cutoff
export function leakCheck(snap) {
  const bad = [];
  for (const [id, d] of Object.entries(snap.data)) if (d) for (const [k, bars] of Object.entries(d.tfs)) { const b = bars[bars.length - 1]; if (b && b.t + TF[k] > snap.cutoff) bad.push(`${id}/${k}`); }
  return bad;
}
