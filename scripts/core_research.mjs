// הרצת המחקר של האולם מחוץ לדפדפן, על data/history, לצורך דוח שלב. אותו קוד בדיוק כמו בדפדפן (world/core).
// לא כותב לשום מקום חוץ מקובץ הפלט שמבקשים. בלי אקראיות; שתי הרצות על אותם נתונים נותנות אותה תוצאה.
//   node scripts/core_research.mjs [--out docs/core-rebuild/D-results.md] [--json file]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ASSETS } from '../world/core/data/candles.js';
import { loadAll } from '../world/core/data/sources.js';
import { createJournal, memoryAdapter } from '../world/core/storage/journal.js';
import { runReplay, collect } from '../world/core/research/replay.js';
import { evaluate } from '../world/core/research/evaluate.js';
import { runAblation } from '../world/core/research/ablation.js';
import { engineFn, ENGINE_VERSION } from '../world/core/research/engine.js';
import { ROLES } from '../world/core/research/roles.js';
import { POLICY } from '../world/core/research/replay.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const fetchJson = async p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const pct = x => x == null ? 'אין' : (x * 100).toFixed(1) + '%';
const t0 = Date.now();
const { series, status } = await loadAll(fetchJson, '');
const j = createJournal(memoryAdapter()), quiet = { at: () => 0, pause: async () => {} };

const per = [];
for (const a of ASSETS) {
  if (!series[a.id]) continue;
  const s = await runReplay({ all: series, asset: a.id, engine: engineFn(), engineVersion: ENGINE_VERSION, journal: j, ...quiet });
  per.push({ a, s });
}
const { pairs, bad } = await collect(j);
const ev = evaluate(pairs, { embargoMs: POLICY.horizonBars * 3600000 });
const abl = await runAblation({ all: series, assets: ASSETS.map(a => a.id), journal: j, ...quiet });
const ver = await j.verify();

const L = [];
L.push('# שלב D: תוצאות אמיתיות של מנוע הראיות ובדיקת ההשמטה', '');
L.push(`נוצר ב-\`node scripts/core_research.mjs\` על \`data/history\` (נבנה ${new Date(Math.max(...status.map(s => s.fetchedAt || 0))).toISOString()}). מנוע ${ENGINE_VERSION}, מדיניות ${POLICY.id}. משך ${((Date.now() - t0) / 1000).toFixed(1)} שניות. יומן: ${ver.ok ? 'שרשרת תקינה, ' + ver.n + ' רשומות' : 'שבור'}; זוגות פסולים: ${bad.length}.`, '');
L.push('זהו שחזור משוחזר (reconstructed), לא יומן של מה שהמערכת אמרה בזמן אמת. "כיוון נכון" הוא מדד מחקרי ולא הצלחה מסחרית: אין עלויות, אין ביצוע, ואין ניהול סיכון.', '');
L.push('## שחזור לפי נכס', '', '| נכס | נקודות חיתוך | נמנע | לא ניתן למדוד |', '|---|---|---|---|');
for (const { a, s } of per) L.push(`| ${a.name} | ${s.total} | ${s.abstained} | ${s.unmeasurable} |`);
L.push('', '## הערכה (כל הנכסים יחד, פיצול כרונולוגי 60/20/20 עם embargo של 4 שעות)', '');
L.push(`גודל: אימון ${ev.split.sizes.train}, אימות ${ev.split.sizes.validation}, מבחן ${ev.split.sizes.test}; הוסרו בגלל embargo: ${ev.split.dropped}.`, '');
L.push('| קטע | מנוע: קריאות | מנוע: כיוון נכון | רווח סמך 95% | מומנטום | רוב האימון | שיעור הימנעות |', '|---|---|---|---|---|---|---|');
for (const k of ['train', 'validation', 'test']) { const r = ev[k]; L.push(`| ${k} | ${r.engine.called} | ${pct(r.engine.hit)} | ${r.engine.ci ? pct(r.engine.ci.lo) + '–' + pct(r.engine.ci.hi) : 'אין'} | ${pct(r.momentum.hit)} (${r.momentum.called}) | ${pct(r.majority.hit)} (${r.majority.called}) | ${pct(r.engine.abstainRate)} |`); }
L.push('', `**הכרעה:** ${ev.verdict}`, '');
L.push('### לפי משטר (כל המדגם, לתיאור בלבד)', '', '| משטר | קריאות | כיוון נכון |', '|---|---|---|');
for (const [r, s] of Object.entries(ev.byRegime)) L.push(`| ${r} | ${s.called} | ${pct(s.hit)} |`);
L.push('', '## בדיקת השמטה (leave-one-role-out)', '');
L.push(`מדגם: ${abl.sample.rows} נקודות חיתוך, מתוכן ${abl.sample.oos} מחוץ למדגם (40% האחרונים בזמן לכל נכס, אחרי embargo), ${abl.sample.measurable} מדידות. המנוע המלא מחוץ למדגם: ${abl.full.called} קריאות, כיוון נכון ${pct(abl.full.hit)}.`, '');
L.push('| תפקיד | סוג | מצביע | הפיק ראיות | שינה מסקנה | מקרים מכריעים | המלא עדיף | p (מבחן סימן) | עלות ממוצעת | סטטוס |', '|---|---|---|---|---|---|---|---|---|---|');
for (const r of ROLES) { const x = abl.roles[r.id]; if (!x) { L.push(`| ${r.name} | ${r.kind === 'rule' ? 'כלל' : 'חישובי'} | ${r.votes ? 'כן' : 'לא'} | | | | | | | נבדק לפי תפקידו (לא מושמט) |`); continue; } L.push(`| ${r.name} | ${r.kind === 'rule' ? 'כלל' : 'חישובי'} | ${r.votes ? 'כן' : 'לא'} | ${x.present} | ${x.changed} | ${x.decisive} | ${x.fullBetter} | ${x.p} | ${x.costMs} ms | ${x.status} |`); }
L.push('', 'מקרה מכריע = נקודת חיתוך מחוץ למדגם שבה ההשמטה שינתה ציון (נכון/שגוי/נמנע) על תוצאה מדידה. נדרשים לפחות 20 כאלה כדי להכריע.');
const out = L.join('\n') + '\n';
if (arg('--out')) fs.writeFileSync(path.join(ROOT, arg('--out')), out); else console.log(out);
if (arg('--json')) fs.writeFileSync(path.join(ROOT, arg('--json')), JSON.stringify({ engineVersion: ENGINE_VERSION, evaluation: ev, ablation: abl }, null, 1));
