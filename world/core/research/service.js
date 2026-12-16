// שירות המחקר בדפדפן: מחבר את המנוע, היומן והמצב המשותף (S). כל תוצאה נשמרת ביומן, וממנו נקראת למסכים ולמחשב המייסד.
// עבודה ארוכה (שחזור, השמטה) רצה רק לפי בקשה, אחת בכל פעם, סדרתית, ואפשר לעצור אותה.
import { TF, assetById } from '../data/candles.js';
import { makeSnapshot } from '../data/snapshot.js';
import { buildReport, engineFn, ENGINE_VERSION } from './engine.js';
import { runReplay, collect, measureOutcome, POLICY } from './replay.js';
import { evaluate } from './evaluate.js';
import { runAblation } from './ablation.js';
import { ROLES } from './roles.js';
import { testRule, validRule, ruleText, prep, holdsAt } from './rules.js';
import { iso } from '../util.js';

export function createService({ S, journal, refresh, toast = () => {} }) {
  let job = null;
  const lastH1Close = id => { const h = S.series[id]?.series.H1; return h?.length ? h[h.length - 1].t + TF.H1 : null; };

  // ---------- ידע: פריטים מהמאגר הישן (קריאה בלבד) + סטטוסים חדשים ביומן ----------
  const LSread = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
  async function kb() {
    const items = (LSread('mdw.fkb') || []).filter(x => x && !x.archived);
    const rows = await journal.list(), log = {};
    for (const r of rows) if (r.type.startsWith('kb.')) (log[r.body.id] ||= []).push(r);
    return items.map(x => {
      const L = log[x.id] || [], tests = L.filter(r => r.type === 'kb.test'), lastTest = tests[tests.length - 1];
      const read = L.some(r => r.type === 'kb.read'), approved = L.filter(r => r.type === 'kb.approve').pop();
      const rule = validRule(x.rule) ? { ...x.rule, h: +x.rule.h } : null;
      // הובן = הכלל נוסח כך שאפשר לבדוק אותו, ובדיקה עצמאית רצה. ניסוח מחדש לבד לא נחשב
      let status = !read && !tests.length ? 'התקבל' : 'נקרא';
      if (tests.length) status = lastTest.body.status === 'נתמך' ? 'נתמך' : lastTest.body.status === 'נדחה' ? 'נדחה' : lastTest.body.status === 'לא מספיק' ? 'לא מספיק' : 'נבדק';
      return { id: x.id, title: x.title, content: x.content, source: x.source || '', cat: x.cat || '', version: x.v || 1, legacyStatus: x.status, rule, ruleText: rule ? ruleText(rule) : null, testable: !!rule, understood: tests.length > 0, status, tests: tests.map(t => t.body), approved: !!approved && lastTest?.body.status === 'נתמך' && approved.seq > lastTest.seq, updated: x.updated };
    });
  }
  async function approvedRules() {
    return (await kb()).filter(k => k.approved && k.rule).map(k => ({ id: 'kb_' + k.id, status: 'נתמך', claim: k.ruleText, rule: k.rule, apply: ctx => { const x = prep(ctx.h1); return holdsAt(x, x.n - 1, k.rule) ? (k.rule.dir === 'short' ? -1 : 1) : 0; } }));
  }

  // ---------- דוח נוכחי: אחד לכל המסכים ----------
  async function report(asset = S.focus, cutoff = null) {
    if (!S.series[asset]) { S.report = null; S.snapshot = null; S.stations = []; refresh(); return null; }
    const cut = cutoff || lastH1Close(asset);
    const snap = await makeSnapshot(S.series, cut), rules = await approvedRules();
    const rep = await buildReport(snap, asset, { rules });
    rep.mode = cutoff ? 'historical' : 'latest';
    S.focus = asset; S.report = rep; S.snapshot = snap; S.reportCutoff = cut;
    S.stations = ROLES.map(r => { const es = rep.evidence.filter(e => e.role === r.id && !e.empty), st = rep.stances.find(x => x.role === r.id); return { id: r.id, name: r.name, kind: r.kind === 'rule' ? 'כלל' : 'חישובי', desc: r.what, status: S.ablation?.roles?.[r.id]?.status || 'לא נבדק בהשמטה', line: r.id === 'auditor' ? (rep.audit.leakFree ? `שלמות ${rep.audit.complete ? 'מלאה' : 'חסרה'} · סתירות ${rep.audit.contradictions}` : 'דליפה!') : es[0]?.text || (st?.n ? '' : 'לא הפיק ראיה בדוח הזה') }; });
    const k = 'rep:' + rep.id; if (!(await journal.getKV(k))) { const r = await journal.append('report', { id: rep.id, asset, cutoff: cut, snapshotId: snap.id, engineVersion: ENGINE_VERSION, mode: rep.mode, lead: rep.lead, direction: rep.direction, abstainWhy: rep.abstainWhy, scores: rep.scores, groups: rep.groups.length }); await journal.setKV(k, { seq: r.seq }); }
    S.journalCount = (await journal.list()).length;
    refresh(); return rep;
  }

  // ---------- הערכה מהיומן ----------
  async function loadEvaluation(engineVersion = ENGINE_VERSION) {
    const { pairs, bad } = await collect(journal);
    const mine = pairs.filter(p => p.pre.engineVersion === engineVersion);
    const rows = await journal.list(), abl = rows.filter(r => r.type === 'ablation.result' && r.body.engineVersion === engineVersion).pop();
    S.ablation = abl ? { ...abl.body, at: abl.at } : null;
    if (!mine.length) { S.evaluation = null; S.evalPairs = []; refresh(); return null; }
    const ev = evaluate(mine, { embargoMs: POLICY.horizonBars * TF.H1 });
    const pctv = x => x == null ? null : x;
    S.evalPairs = mine; S.evalBad = bad.length;
    S.evaluation = { n: mine.length, abstained: mine.filter(p => !p.pre.direction).length, horizonLabel: `אופק ${POLICY.horizonBars} שעות, ${POLICY.id}`, engineVersion,
      splits: Object.fromEntries(['train', 'validation', 'test'].map(k => [k, { label: { train: 'אימון', validation: 'אימות', test: 'מבחן (מחוץ למדגם)' }[k], hit: pctv(ev[k].engine.hit), n: ev[k].engine.called, ci: ev[k].engine.ci, base: ev[k].momentum.hit }])),
      verdict: ev.verdict, verdictColor: ev.decided ? 'teal' : 'warn', at: Math.max(...mine.map(p => p.out.cutoff)), full: ev, assets: [...new Set(mine.map(p => p.pre.asset))] };
    refresh(); return S.evaluation;
  }

  // ---------- עבודות ארוכות ----------
  const busy = () => job && !job.done;
  // עדכון המסכים בזמן עבודה: לכל היותר 4 פעמים בשנייה (העלאת טקסטורות היא העלות העיקרית באייפד)
  let lastP = 0;
  function progress(label, done, total, state, lines) { S.replay = { label, done, total, state, lines, at: Date.now() }; const t = Date.now(); if (state !== 'רץ' || t - lastP > 250) { lastP = t; refresh(); } }
  async function startReplay(assets) {
    if (busy()) return toast('עבודה אחרת רצה. אפשר לעצור אותה קודם');
    const ctl = {}, lines = [], plan = assets.filter(a => S.series[a]);
    job = { kind: 'replay', ctl, done: false };
    let done = 0; const total = plan.length;
    try {
      for (const a of plan) {
        if (ctl.stopped) break;
        progress(`שחזור: ${assetById(a).name}`, done, total, 'רץ', lines);
        const s = await runReplay({ all: S.series, asset: a, engine: engineFn({ rules: await approvedRules() }), engineVersion: ENGINE_VERSION, journal, ctl, onStep: st => progress(`שחזור: ${assetById(a).name} · חיתוך ${st.done}/${st.total}`, done, total, 'רץ', lines) });
        lines.push(`${assetById(a).name}: ${s.done}/${s.total} חיתוכים, נמנע ${s.abstained}, לא ניתן למדוד ${s.unmeasurable}${s.stopped ? ' · נעצר' : ''}`); done++;
      }
      progress('שחזור', done, total, ctl.stopped ? 'נעצר. מה שהושלם נשמר ביומן' : 'הסתיים', lines);
    } catch (e) { progress('שחזור', done, total, 'שגיאה: ' + e.message, lines); }
    job.done = true; await loadEvaluation(); S.journalCount = (await journal.list()).length; refresh();
  }
  async function startAblation(assets) {
    if (busy()) return toast('עבודה אחרת רצה. אפשר לעצור אותה קודם');
    const ctl = {}; job = { kind: 'ablation', ctl, done: false }; const lines = [];
    try {
      const r = await runAblation({ all: S.series, assets, journal, ctl, onStep: st => progress(`בדיקת השמטה · ${assetById(st.asset).name}`, st.done, st.total, 'רץ', lines) });
      lines.push(`נדגמו ${r.sample.rows} חיתוכים, ${r.sample.oos} מחוץ למדגם`);
      progress('בדיקת השמטה', r.done, r.total, r.stopped ? 'נעצר. התוצאה החלקית נשמרה' : 'הסתיים', lines);
    } catch (e) { progress('בדיקת השמטה', 0, 0, 'שגיאה: ' + e.message, lines); }
    job.done = true; await loadEvaluation(); refresh();
  }
  const stop = () => { if (job) job.ctl.stopped = true; };

  // ---------- שחזור בודד עם חשיפה מבוקרת ----------
  async function preregOne(asset, cutoff) {
    const snap = await makeSnapshot(S.series, cutoff), rep = await buildReport(snap, asset, { rules: await approvedRules() });
    const pre = await journal.append('replay.prereg', { runId: 'single', mode: 'reconstructed', asset, cutoff, snapshotId: snap.id, engineVersion: ENGINE_VERSION, policy: POLICY.id, horizonBars: POLICY.horizonBars, reportId: rep.id, direction: rep.direction, lead: rep.lead, scores: rep.scores, evidence: rep.evidence.map(e => ({ id: e.id, role: e.role, direction: e.direction, value: e.value })), abstainWhy: rep.abstainWhy, regime: rep.regime, baseline: rep.baseline });
    S.report = rep; S.snapshot = snap; S.reportCutoff = cutoff; S.focus = asset; refresh();
    return { pre, rep };
  }
  async function reveal(pre) {
    const out = measureOutcome(S.series[pre.body.asset], pre.body.cutoff);
    await journal.append('replay.outcome', { runId: 'single', preregSeq: pre.seq, preregHash: pre.hash, asset: pre.body.asset, cutoff: pre.body.cutoff, ...out });
    await loadEvaluation(); return out;
  }

  // ---------- ידע ולקחים ----------
  async function kbMark(id, type, extra = {}) { await journal.append(type, { id, ...extra }); }
  async function kbTest(item) {
    if (!item.rule) return null;
    const t = testRule(S.series, item.rule);
    await journal.append('kb.test', { id: item.id, title: item.title, version: item.version, rule: item.rule, status: t.status, why: t.why, events: t.events, base: t.base, rate: t.rate, engine: 'rules/1', dataTo: Math.max(...Object.values(S.series).map(s => s.last || 0)) });
    return t;
  }
  async function lessons() {
    const legacy = (LSread('mdw.lessons') || []).map((l, i) => ({ id: 'legacy_' + (l.id ?? i), text: String(l.text || l.title || ''), src: 'מתחם ישן', status: l.status === 'approved' ? 'אושר במתחם הישן, בלי בדיקה עצמאית' : l.status === 'rejected' ? 'נדחה במתחם הישן' : 'מועמד במתחם הישן', legacy: true }));
    const rows = await journal.list(), props = rows.filter(r => r.type === 'lesson.proposal'), dec = rows.filter(r => r.type === 'lesson.decision');
    return [...props.map(p => { const d = dec.filter(x => x.body.proposal === p.seq).pop(); return { id: p.seq, text: p.body.claim, reason: p.body.reason, counter: p.body.counter, research: p.body.research, status: d ? d.body.decision : 'ממתין לבדיקה', at: p.at }; }), ...legacy];
  }

  return { report, loadEvaluation, startReplay, startAblation, stop, busy, preregOne, reveal, kb, kbMark, kbTest, approvedRules, lessons, lastH1Close, iso };
}
