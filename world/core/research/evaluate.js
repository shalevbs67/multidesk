// הערכה: מדגם, שיעור הימנעות, שיעור כיוון נכון מול קו בסיס, רווח סמך, פיצול כרונולוגי עם embargo ופיצול לפי משטר.
// "כיוון נכון" הוא מדד מחקרי בלבד ואינו הצלחה מסחרית (אין עלויות, אין ביצוע, אין ניהול סיכון).
// אין כיוונון על קבוצת המבחן: הספים קבועים במדיניות לפני ההרצה, וקבוצת המבחן רק נמדדת.
import { wilson } from '../util.js';

export const SPLIT = Object.freeze({ train: 0.6, validation: 0.2, test: 0.2 });

// פיצול כרונולוגי לפי זמן החיתוך. embargo: מסירים מתחילת כל קטע את מה שקרוב לסוף הקטע הקודם בפחות מאופק התוצאה
export function chronoSplit(pairs, embargoMs, frac = SPLIT) {
  const s = pairs.slice().sort((a, b) => a.out.cutoff - b.out.cutoff), n = s.length;
  const i1 = Math.floor(n * frac.train), i2 = Math.floor(n * (frac.train + frac.validation));
  const parts = { train: s.slice(0, i1), validation: s.slice(i1, i2), test: s.slice(i2) };
  let dropped = 0;
  for (const [k, prev] of [['validation', 'train'], ['test', 'validation']]) {
    const lastPrev = parts[prev][parts[prev].length - 1]; if (!lastPrev) continue;
    const before = parts[k].length; parts[k] = parts[k].filter(p => p.out.cutoff - lastPrev.out.cutoff > embargoMs); dropped += before - parts[k].length;
  }
  return { ...parts, dropped };
}

// מדדים לקבוצה. dirOf: מאיפה לקחת את הכיוון (המנוע או קו בסיס)
export function score(pairs, dirOf = p => p.pre.direction) {
  const m = pairs.filter(p => p.out.measurable);
  const called = m.filter(p => dirOf(p));
  const hits = called.filter(p => dirOf(p) === p.out.label).length;
  const flat = called.filter(p => p.out.label === 0).length;
  const ci = wilson(hits, called.length);
  const meanMove = called.length ? called.reduce((a, p) => a + dirOf(p) * p.out.moveAtr, 0) / called.length : null;
  return { n: m.length, unmeasurable: pairs.length - m.length, called: called.length, abstained: m.length - called.length, abstainRate: m.length ? (m.length - called.length) / m.length : null, hits, flat, hit: called.length ? hits / called.length : null, ci, meanSignedMoveAtr: meanMove };
}

// קו בסיס 1: מומנטום (כיוון 4 נרות השעה האחרונים לפני החיתוך, נרשם מראש). קו בסיס 2: הכיוון השכיח בקבוצת האימון בלבד
export function evaluate(pairs, { embargoMs, minN = 30 } = {}) {
  const sp = chronoSplit(pairs, embargoMs);
  const trainUp = sp.train.filter(p => p.out.measurable && p.out.label > 0).length, trainDn = sp.train.filter(p => p.out.measurable && p.out.label < 0).length;
  const majority = trainUp === trainDn ? 0 : trainUp > trainDn ? 1 : -1;
  const res = {};
  for (const k of ['train', 'validation', 'test']) {
    const engine = score(sp[k]), mom = score(sp[k], p => p.pre.baseline || 0), maj = score(sp[k], () => majority);
    res[k] = { engine, momentum: mom, majority: maj };
  }
  const regimes = {};
  for (const p of pairs) { const r = p.pre.regime || 'לא ידוע'; (regimes[r] ||= []).push(p); }
  const byRegime = Object.fromEntries(Object.entries(regimes).map(([r, ps]) => [r, score(ps)]));
  const t = res.test.engine, b = res.test.momentum;
  let verdict, decided = false;
  if (t.called < minN) verdict = `לא הוכרע: רק ${t.called} קריאות כיוון בקבוצת המבחן (נדרשות לפחות ${minN})`;
  else if (!t.ci || !b.ci) verdict = 'לא הוכרע: אין רווח סמך';
  else if (t.ci.lo > b.hit) { verdict = 'במבחן מחוץ למדגם: מעל קו הבסיס (גבול תחתון של רווח הסמך מעל שיעור המומנטום)'; decided = true; }
  else if (t.ci.hi < b.hit) { verdict = 'במבחן מחוץ למדגם: מתחת לקו הבסיס'; decided = true; }
  else verdict = 'לא הוכרע: רווח הסמך חופף לקו הבסיס';
  return { split: { sizes: { train: sp.train.length, validation: sp.validation.length, test: sp.test.length }, dropped: sp.dropped, embargoMs }, majority, ...res, byRegime, verdict, decided };
}
