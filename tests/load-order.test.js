// כל קבצי ה-JS הם סקריפטים רגילים שחולקים מרחב שמות גלובלי אחד.
// הבדיקה הזו תופסת את שתי הטעויות הנפוצות אחרי הוספת קוד או העברתו בין קבצים.
const test = require('node:test');
const assert = require('node:assert');
const { analyze } = require('./helpers/analyze');

const result = analyze();

test('אין שם גלובלי שמוגדר פעמיים', () => {
  const msg = result.duplicates.map(d => `${d.name}: ב-${d.first} וגם ב-${d.second}`).join('\n');
  assert.strictEqual(result.duplicates.length, 0, 'הגדרות כפולות (const כפול מפיל את האתר, function כפול דורס בשקט):\n' + msg);
});

test('קוד שרץ בזמן הטעינה משתמש רק במה שכבר נטען', () => {
  const msg = result.violations.map(v => `${v.file}:${v.line} משתמש ב-${v.name}${v.via ? ' (דרך ' + v.via + ')' : ''}, שמוגדר רק ב-${v.definedIn}`).join('\n');
  assert.strictEqual(result.violations.length, 0, 'תלות בסדר טעינה. העבר את ההגדרה לקובץ מוקדם יותר, או את הקריאה ל-js/app/main.js:\n' + msg);
});
