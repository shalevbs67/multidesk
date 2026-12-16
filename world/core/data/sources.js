// מתאמי מקור: ארכיון היסטורי (data/history), המשיכה האחרונה (data/market), ובינאנס חי לקריפטו בלבד.
// המתאם מקבל פונקציית טעינה (fetchJson), כדי שאותו קוד ירוץ בדפדפן וב-Node.
// כל סדרה נושאת את המקור שלה. מקור שנכשל מדווח, ולא מוחלף בערכים.
import { ASSETS, buildSeries } from './candles.js';

export const SOURCES = {
  history: { name: 'ארכיון Yahoo מאוחד', note: 'נרות 5 דקות מכל המשיכות השמורות ב-git, scripts/build_history.py' },
  market: { name: 'משיכת Yahoo אחרונה', note: 'data/market, מתעדכן ב-GitHub Actions' },
};

// base: נתיב יחסי לשורש האתר, למשל '../' מתוך world/
export async function loadAll(fetchJson, base = '../', assets = ASSETS) {
  const out = {}, status = [];
  for (const a of assets) {
    let raw = null, src = null, err = [];
    for (const [k, dir] of [['history', 'data/history/'], ['market', 'data/market/']]) {
      try { raw = await fetchJson(base + dir + a.file); if (raw && Array.isArray(raw.t) && raw.t.length) { src = k; break; } raw = null; } catch (e) { err.push(`${k}: ${e.message}`); }
    }
    if (!raw) { status.push({ asset: a.id, ok: false, why: err.join(' · ') || 'אין קובץ' }); continue; }
    const s = buildSeries(raw, { source: SOURCES[src].name });
    s.sourceKey = src; out[a.id] = s;
    status.push({ asset: a.id, ok: true, source: src, bars: s.series.M5.length, first: s.first, last: s.last, fetchedAt: s.quality.fetchedAt });
  }
  return { series: out, status };
}

export const browserFetchJson = async url => { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
