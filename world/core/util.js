// כלי עזר משותפים לליבה החדשה. בלי תלות בדפדפן: רץ גם ב-Node לבדיקות.

// SHA-256 ב-hex. WebCrypto קיים בדפדפן וב-Node 20+
export async function sha256(text) {
  const buf = new TextEncoder().encode(String(text));
  const h = await globalThis.crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// JSON יציב: מפתחות ממוינים, כדי ש-hash של אותו תוכן יהיה זהה תמיד
export function stableJSON(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v === undefined ? null : v);
  if (Array.isArray(v)) return '[' + v.map(stableJSON).join(',') + ']';
  return '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stableJSON(v[k])).join(',') + '}';
}

// מחולל מספרים אקראיים עם seed קבוע (mulberry32): אותה הרצה = אותה תוצאה
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const deepFreeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); } return o; };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
export const sd = a => { if (a.length < 2) return null; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };

// רווח סמך של Wilson לשיעור (95%). n=0 → null
export function wilson(k, n, z = 1.96) {
  if (!n) return null;
  const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return { p, lo: Math.max(0, c - h), hi: Math.min(1, c + h) };
}

export const iso = t => t == null ? 'אין נתון' : new Date(t).toISOString().replace('.000Z', 'Z');
export const fmtTime = t => t == null ? 'אין נתון' : new Date(t).toLocaleString('he-IL', { timeZone: 'UTC', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' UTC';
