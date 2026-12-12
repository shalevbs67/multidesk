// דוח רלוונטיות ADX (סעיף 3ח): דוח בלבד. לא מפעיל שום מסנן ולא משנה את המנוע.
// שאלה: האם התוצאה של עסקאות המנוע (R בסימולציה הקיימת sim) שונה לפי ערך ה-ADX בנר האיתות?
// נתונים: נרות 5 דקות אמיתיים מ-data/market/*.json (Yahoo, מתעדכנים ב-GitHub Actions), כפי שהם בריפו ברגע ההרצה.
// חישוב: בתוך דפדפן אמיתי עם קוד האתר עצמו (STR, mkX, sim, planFor, adxA), כך שאין חישוב כפול שיכול לסטות.
// הרצה: npm run report:adx  → כותב reports/adx-relevance.md
const fs = require('fs');
const path = require('path');
const { openApp, shutdown } = require('../tests/helpers/page');

const FILES = [['BTC_USD', 'ביטקוין'], ['ETH_USD', 'אתריום'], ['GC_F', 'זהב'], ['SI_F', 'כסף'], ['_NDX', 'נאסדק 100'], ['_GSPC', 'S&P 500']];
const BUCKETS = [[0, 20, 'מתחת ל-20 (אין מגמה)'], [20, 25, '20 עד 25'], [25, 40, '25 עד 40 (מגמה)'], [40, 1e9, '40 ומעלה (מגמה חזקה)']];

function stats(rows) {
  const n = rows.length; if (!n) return { n: 0 };
  const R = rows.map(r => r.R), sum = R.reduce((a, b) => a + b, 0), m = sum / n, w = R.filter(x => x > 0).length;
  const sd = Math.sqrt(R.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(1, n - 1));
  return { n, wr: w / n * 100, avg: m, sum, sd };
}
function tstat(a, b) { if (a.n < 2 || b.n < 2) return null; const se = Math.sqrt(a.sd ** 2 / a.n + b.sd ** 2 / b.n); return se > 0 ? (a.avg - b.avg) / se : null; }
const f2 = x => (x >= 0 ? '+' : '') + x.toFixed(3);

(async () => {
  const { page, errors, close } = await openApp();
  let res;
  try {
    res = await page.evaluate(async FILES => {
      const out = [], meta = [];
      for (const [f] of FILES) {
        let j; try { j = await (await fetch('data/market/' + f + '.json?t=' + Math.random())).json(); } catch (e) { meta.push({ f, err: 'לא נטען' }); continue; }
        const b5 = j.t.map((t, i) => ({ t, o: j.o[i], h: j.h[i], l: j.l[i], c: j.c[i], v: j.v[i] || 0 })).filter(b => b.c != null && b.h != null && b.l != null);
        meta.push({ f, n: b5.length, from: b5[0].t, to: b5[b5.length - 1].t, at: j.at });
        for (const [tf, ms] of [['M5', 3e5], ['M15', 9e5]]) {
          const bars = tf === 'M5' ? b5 : chAgg(b5, ms); if (bars.length < 300) { meta.push({ f, tf, skip: bars.length }); continue; }
          const X = mkX(bars, ms), A = adxA(X, 14).adx;
          for (const s of STR) for (let i = 210; i <= X.lc; i++) {
            let d = 0; try { d = s.f(X, i); } catch (e) { d = 0; } if (!d) continue;
            const r = sim(X, i, d, planFor(X, i, d), X.maxB); if (!r.done) continue;
            const a = A[i]; if (!(a === a)) continue;
            out.push({ f, tf, cat: s.cat, adx: a, R: r.R, d });
          }
        }
      }
      return { out, meta, cats: CATN, nStr: STR.length };
    }, FILES);
  } finally { await close(); await shutdown(); }
  if (errors.length) console.error('שגיאות JS:', errors);

  const { out, meta, cats } = res, now = new Date();
  const L = [];
  L.push('# דוח רלוונטיות ADX', '');
  L.push(`נוצר: ${now.toISOString()} ע"י scripts/adx-report.js. **דוח בלבד: שום דבר לא הופעל על סמך ADX.**`, '');
  L.push('## נתונים', '', '| נכס | נרות 5 דק׳ | מ- | עד | עודכן בקובץ |', '|---|---|---|---|---|');
  meta.filter(m => m.n).forEach(m => L.push(`| ${FILES.find(x => x[0] === m.f)[1]} | ${m.n} | ${new Date(m.from).toISOString().slice(0, 16)} | ${new Date(m.to).toISOString().slice(0, 16)} | ${m.at ? new Date(m.at).toISOString().slice(0, 16) : 'לא ידוע'} |`));
  meta.filter(m => m.err || m.skip != null).forEach(m => L.push(`| ${m.f} ${m.tf || ''} | ${m.err || 'דולג: רק ' + m.skip + ' נרות'} | | | |`));
  L.push('', `מקור: Yahoo דרך data/market (קבצי הריפו). טיים-פריים: M5 כמו שהוא, ו-M15 מקובץ מ-M5. ${res.nStr} אסטרטגיות. כל איתות שנסגר בסימולציה הקיימת (sim, אותם יעדים 1.5/2.5/4R) נספר, עם ה-ADX(14) בנר האיתות.`, '');

  const table = (title, rows) => {
    L.push(`## ${title}`, '', '| ADX בנר האיתות | עסקאות | הצלחה | R ממוצע | R מצטבר |', '|---|---|---|---|---|');
    const S = BUCKETS.map(([lo, hi, nm]) => { const s = stats(rows.filter(r => r.adx >= lo && r.adx < hi)); L.push(`| ${nm} | ${s.n} | ${s.n ? s.wr.toFixed(1) + '%' : '—'} | ${s.n ? f2(s.avg) : '—'} | ${s.n ? f2(s.sum) : '—'} |`); return s; });
    const lo = stats(rows.filter(r => r.adx < 20)), hi = stats(rows.filter(r => r.adx >= 25)), t = tstat(hi, lo);
    L.push('', t == null ? 'אין מספיק עסקאות להשוואה.' : `השוואה ADX≥25 מול ADX<20: הפרש R ממוצע ${f2(hi.avg - lo.avg)}, t≈${t.toFixed(2)} ${Math.abs(t) >= 2 ? '(הבדל שנראה מובהק בדגימה הזו)' : '(לא מובהק: ייתכן שזה רעש)'}.`, '');
    return { S, t, hi, lo };
  };
  const all = table('כל העסקאות', out);
  const catRes = {};
  Object.keys(cats).forEach(c => { const rows = out.filter(r => r.cat === c); if (rows.length >= 40) catRes[c] = table(`משפחה: ${cats[c]}`, rows); });
  ['M5', 'M15'].forEach(tf => table(`טיים-פריים ${tf}`, out.filter(r => r.tf === tf)));

  L.push('## מסקנה (מחושבת אוטומטית מהטבלאות)', '');
  const sig = Object.entries(catRes).filter(([, v]) => v.t != null && Math.abs(v.t) >= 2);
  L.push(all.t == null ? '- לא אומת: אין מספיק עסקאות.' : Math.abs(all.t) >= 2 ? `- בכלל העסקאות יש הבדל שנראה מובהק לפי ADX (t≈${all.t.toFixed(2)}).` : `- בכלל העסקאות אין הבדל מובהק לפי ADX (t≈${all.t.toFixed(2)}).`);
  if (sig.length) sig.forEach(([c, v]) => L.push(`- במשפחת "${cats[c]}" ההבדל נראה מובהק (t≈${v.t.toFixed(2)}, ADX≥25: ${f2(v.hi.avg)}R ממוצע ב-${v.hi.n} עסקאות, ADX<20: ${f2(v.lo.avg)}R ב-${v.lo.n}).`));
  else L.push('- אין משפחה עם הבדל מובהק.');
  const span = meta.filter(m => m.n).map(m => `${FILES.find(x => x[0] === m.f)[1]} ${Math.round((m.to - m.from) / 864e5)} ימים`).join(', ');
  L.push(`- **לא אומת לשימוש:** התקופה קצרה (${span}, זה מה שיש בקבצי הריפו), עסקאות חופפות ואותו נר נספר בכמה אסטרטגיות, ולכן הן לא בלתי תלויות. t כאן הוא אינדיקציה, לא הוכחה.`, '- לפי ההחלטה: ADX מקבל רק את הדוח הזה. אין מסנן ADX במנוע.', '');
  L.push('## הרצה מחדש', '', '`npm run report:adx` (צריך Chromium של Playwright). הקבצים ב-data/market מתעדכנים אוטומטית, כך שכל הרצה מאוחרת יותר מכסה תקופה אחרת.', '');

  const dir = path.join(__dirname, '..', 'reports'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'adx-relevance.md'), L.join('\n'));
  console.log(`נכתב reports/adx-relevance.md (${out.length} עסקאות)`);
})();
