// ניתוח סטטי של קבצי ה-JS לפי סדר הטעינה ב-index.html.
// כל הקבצים הם סקריפטים רגילים שחולקים מרחב גלובלי אחד, ולכן:
//  1. אסור ששם גלובלי יוגדר פעמיים (const/let כפול = קריסה, function כפול = דריסה שקטה).
//  2. קוד שרץ מיד בזמן הטעינה (ולא בתוך פונקציה שנקראת אחר כך) יכול להשתמש רק במה שכבר נטען.
const fs = require('fs');
const path = require('path');
const acorn = require('acorn');
const eslintScope = require('eslint-scope');

const ROOT = path.resolve(__dirname, '..', '..');

function scriptOrder(html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')) {
  return [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)].map(m => m[1]).filter(s => !/^https?:/.test(s));
}

function styleOrder(html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')) {
  return [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map(m => m[1]).filter(s => !/^https?:/.test(s));
}

function parseFile(rel) {
  const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', locations: true, ranges: true });
  return { rel, code, ast };
}

// פונקציות שהקולבק שלהן רץ מאוחר יותר (לא בזמן הטעינה)
const DEFERRED_CALLEES = new Set(['setTimeout', 'setInterval', 'requestAnimationFrame', 'addEventListener', 'then', 'catch', 'finally', 'queueMicrotask']);

function isFn(n) { return n && (n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression' || n.type === 'FunctionDeclaration'); }

// האם פונקציה מקוננת רצה בזמן ההרצה של ההורה שלה: IIFE או ארגומנט לקריאה רגילה (forEach, map, reg וכו')
function runsSync(fnNode, parentOf) {
  const p = parentOf.get(fnNode);
  if (!p) return false;
  if (p.type === 'CallExpression' || p.type === 'NewExpression') {
    if (p.callee === fnNode) return true; // IIFE
    const c = p.callee, name = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : null;
    return !DEFERRED_CALLEES.has(name);
  }
  if (p.type === 'ParenthesizedExpression') return runsSync(p, parentOf);
  return false;
}

function analyze(files = scriptOrder()) {
  const parsed = files.map(parseFile);
  const decl = new Map(); // name -> {file index, stmt index, kind}
  const duplicates = [];
  parsed.forEach((f, fi) => f.ast.body.forEach((s, si) => {
    const names = s.type === 'FunctionDeclaration' ? [[s.id.name, 'function']] : s.type === 'ClassDeclaration' ? [[s.id.name, 'class']] :
      s.type === 'VariableDeclaration' ? s.declarations.flatMap(d => idsOf(d.id)).map(n => [n, s.kind]) : [];
    for (const [n, kind] of names) {
      if (decl.has(n)) duplicates.push({ name: n, first: parsed[decl.get(n).fi].rel, second: f.rel });
      else decl.set(n, { fi, si, kind });
    }
  }));

  // הפניות גלובליות לכל צומת פונקציה/משפט, עם סימון אם הן רצות מיד
  const fnRefs = new Map(); // top-level function name -> Set of sync global refs inside it
  const violations = [];

  parsed.forEach((f, fi) => {
    const sm = eslintScope.analyze(f.ast, { ecmaVersion: 2022, sourceType: 'script' });
    const parentOf = new Map();
    walk(f.ast, null, (n, p) => parentOf.set(n, p));
    const globalScope = sm.globalScope;
    // כל ההפניות שנפתרות לסקופ הגלובלי או לא נפתרות בכלל
    const globalRefs = [];
    for (const scope of sm.scopes) for (const r of scope.references) {
      if (r.init) continue; // ההצהרה עצמה
      const v = r.resolved;
      if (v && v.scope !== globalScope) continue;
      const id = r.identifier;
      const par = parentOf.get(id);
      if (par && par.type === 'UnaryExpression' && par.operator === 'typeof') continue;
      globalRefs.push(id);
    }
    // מציאת השרשרת: האם ההפניה רצה סינכרונית ביחס למשפט/פונקציה העליונים
    const owner = id => { // מחזיר {top, sync}
      let n = id, sync = true;
      for (;;) {
        const p = parentOf.get(n);
        if (!p) return null;
        if (p.type === 'Program') return { top: n, sync };
        if (isFn(p) && p.body && (n === p.body || p.params.includes(n))) {
          if (p.type === 'FunctionDeclaration' && parentOf.get(p).type === 'Program') return { top: p, sync, inFn: p.id.name };
          if (!runsSync(p, parentOf)) sync = false;
        }
        n = p;
      }
    };
    f._refs = globalRefs.map(id => ({ id, o: owner(id) })).filter(x => x.o);
    for (const { id, o } of f._refs) if (o.inFn && o.sync) {
      if (!fnRefs.has(o.inFn)) fnRefs.set(o.inFn, new Set());
      fnRefs.get(o.inFn).add(id.name);
    }
  });

  // בדיקת משפטים שרצים בזמן טעינה
  parsed.forEach((f, fi) => {
    const stmtIndex = new Map(f.ast.body.map((s, i) => [s, i]));
    for (const { id, o } of f._refs) {
      if (o.inFn || !o.sync) continue;
      const si = stmtIndex.get(o.top);
      const seen = new Set();
      const check = (name, via) => {
        if (seen.has(name)) return; seen.add(name);
        const d = decl.get(name);
        if (!d) return; // גלובלי של הדפדפן
        const ok = d.fi < fi || (d.fi === fi && (d.kind === 'function' || d.kind === 'var' || d.si < si));
        if (!ok) violations.push({ file: f.rel, line: id.loc.start.line, name, via, definedIn: parsed[d.fi].rel });
        if (d.kind === 'function' && fnRefs.has(name)) for (const n2 of fnRefs.get(name)) check(n2, via ? via + ' → ' + name : name);
      };
      check(id.name, '');
    }
  });
  return { files: parsed.map(p => p.rel), declarations: decl, duplicates, violations };
}

function idsOf(p) {
  if (!p) return [];
  if (p.type === 'Identifier') return [p.name];
  if (p.type === 'ObjectPattern') return p.properties.flatMap(x => idsOf(x.value || x.argument));
  if (p.type === 'ArrayPattern') return p.elements.flatMap(idsOf);
  if (p.type === 'RestElement') return idsOf(p.argument);
  if (p.type === 'AssignmentPattern') return idsOf(p.left);
  return [];
}

function walk(n, parent, cb) {
  if (!n || typeof n.type !== 'string') return;
  cb(n, parent);
  for (const k of Object.keys(n)) {
    if (k === 'loc' || k === 'range') continue;
    const v = n[k];
    if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && walk(c, n, cb));
    else if (v && typeof v.type === 'string') walk(v, n, cb);
  }
}

module.exports = { ROOT, scriptOrder, styleOrder, parseFile, analyze };
