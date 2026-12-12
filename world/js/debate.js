// מנוע הדיונים: בונה שיחה חיה בין הסוכנים מתוך העמדות המחושבות שלהם.
// אין כאן בינה מלאכותית: כל משפט נבנה מהנתונים (מספרים, רמות, עובדות מהיומן), ולכן כל טיעון ניתן לבדיקה.
import { AGENTS, agentById, allViews, viewOf, G, stanceHe, MKEY, nextEvent, hoursTo } from './agents.js';
import { byId, market, morning } from './data.js';
import { fmt } from './ta.js';
import { factFor, notes } from './knowledge.js';

const name = id => id === 'you' ? 'אתה' : (agentById(id) || { name: 'מערכת' }).name;
const pick = (arr, i) => arr[i % arr.length];
// חיבור משפטים בלי נקודות כפולות
const j = (...parts) => parts.filter(x => x && String(x).trim()).map(x => { x = String(x).trim().replace(/[.:]+$/, ''); return /[?!…]$/.test(x) ? x : x + '.'; }).join(' ');

export class Debate {
  constructor(assetId, ids, opts = {}) {
    this.asset = assetId; this.ids = ids; this.msgs = []; this.queue = []; this.t = 0; this.speed = opts.speed || 1;
    this.listeners = new Set(); this.done = false; this.paused = false; this.used = new Set();
    this.views = allViews(assetId, ids); this.stances = {};
    this.views.forEach(v => this.stances[v.agent] = { stance: v.stance, conf: v.conf, changed: false });
    this.build();
  }
  on(f) { this.listeners.add(f); return () => this.listeners.delete(f); }
  v(id) { return this.views.find(x => x.agent === id); }
  say(who, kind, text, extra = {}) { this.queue.push({ who, kind, text, ...extra }); }

  build() {
    const a = byId(this.asset), s = market[this.asset], V = this.views, order = ['scanner', 'smc', 'entry', 'exit', 'tm', 'news', 'risk', 'quant', 'anchor', 'journal', 'devil'].filter(x => this.ids.includes(x));
    this.say('system', 'system', `דיון על ${a.name} · מחיר ${fmt(s && s.price)} · מקור: ${s ? s.src : 'אין מקור'}`);
    const chair = order[0];
    if (chair) this.say(chair, 'open', `${G(agentById(chair), 'פותח', 'פותחת')} את הדיון על ${a.name}. כל אחד עמדה אחת וטיעון אחד, ואז נתווכח.`);
    // סבב פתיחה
    for (const id of order) {
      const v = this.v(id); if (!v) continue;
      this.say(id, 'argue', j(v.headline, v.args[0]), { stance: v.stance, conf: v.conf });
    }
    // מחלוקות: לונג מול שורט, ואחר כך כיוון מול ניטרלי
    const dirs = V.filter(v => v.stance !== 'neutral'), neu = V.filter(v => v.stance === 'neutral' && v.agent !== 'devil');
    const pairs = [];
    for (const x of dirs) for (const y of dirs) if (x.stance === 'long' && y.stance === 'short') pairs.push([y, x], [x, y]);
    for (const n of neu) { const t = dirs.filter(d => d.agent !== 'devil').sort((p, q) => q.conf - p.conf)[0]; if (t) pairs.push([n, t]); }
    const seen = new Set(), asCh = {}, asTg = {}; let ex = 0;
    for (const [ch, tg] of pairs) {
      const key = [ch.agent, tg.agent].sort().join('|');
      if (seen.has(key) || ex >= 4 || asCh[ch.agent] || (asTg[tg.agent] || 0) >= 1 || this.stances[tg.agent].changed || this.stances[ch.agent].changed) continue;
      seen.add(key); asCh[ch.agent] = 1; asTg[tg.agent] = (asTg[tg.agent] || 0) + 1; ex++;
      this.exchange(ch, tg, ex);
    }
    // חיזוקים בין מי שמסכימים
    const groups = { long: dirs.filter(v => v.stance === 'long' && v.agent !== 'devil'), short: dirs.filter(v => v.stance === 'short' && v.agent !== 'devil') };
    for (const g of Object.values(groups)) if (g.length >= 2) {
      const [p, q] = g.sort((x, y) => y.conf - x.conf);
      this.say(q.agent, 'support', `${G(agentById(q.agent), 'מסכים', 'מסכימה')} עם ${name(p.agent)}, ומכיוון אחר: ${q.args[1] || q.reinforce}`, { to: p.agent });
    }
    // מכונת הזמן מכריעה
    const tm = this.v('tm');
    if (tm && tm.conf > 0) this.say('tm', 'evidence', j('בואו נבדוק מה קרה בעבר', tm.headline, tm.args[0], tm.different));
    // מנהל הסיכונים: תנאים
    const rk = this.v('risk');
    if (rk) {
      const f = factFor('risk', ['short', 'risk'], this.used);
      this.say('risk', 'constraint', j('לפני שמחליטים: ' + rk.args[1], rk.args[2], f ? 'ומהיומן שלך: ' + f.text : ''));
    }
    // הערות המשתמש מהלוח
    const nt = notes().find(n => n.asset === this.asset) || notes().find(n => !n.asset);
    if (nt && this.ids.includes('scanner')) this.say('scanner', 'note', `על לוח המודעות כתבת: "${nt.text}". ${this.relateNote(nt.text)}`);
    // פרקליט השטן
    const dv = this.v('devil');
    if (dv) this.say('devil', 'challenge', j(dv.headline, ...dv.args.slice(0, 2)));
    // השאלה הפתוחה לשולחן
    this.say(chair || 'system', 'question', 'רוצה להתערב? אפשר לשאול כל אחד, לחבר שניים לוויכוח, או להשוות בין שניים.');
    this.say('system', 'vote', 'הצבעה');
    this.say(chair || 'system', 'summary', '');
  }

  relateNote(text) {
    const s = market[this.asset], h = s && s.rep1h; if (!h) return '';
    const nums = (text.match(/\d[\d,.]*/g) || []).map(x => +x.replace(/,/g, '')).filter(x => x > h.price * 0.5 && x < h.price * 1.5);
    if (nums.length) { const n = nums[0], d = (n - h.price) / h.atr; return `הרמה ${fmt(n)} נמצאת ${Math.abs(d).toFixed(1)} ATR ${d > 0 ? 'מעל' : 'מתחת ל'}מחיר. ${Math.abs(d) < 1 ? 'זה קרוב, שווה לשים לב.' : 'זה עוד רחוק.'}`; }
    return 'רשמתי את זה ואני לוקחת בחשבון.';
  }

  exchange(ch, tg, n = 0) {
    const A = agentById(ch.agent), B = agentById(tg.agent), you = G(B, 'אתה', 'את'), nm = name(tg.agent);
    const point = (ch.point || ch.args[1] || ch.args[0] || '').replace(/[.]+$/, '');
    const openers = ch.stance === 'neutral' ? [
      `${nm}, ${you} ${G(B, 'אומר', 'אומרת')} ${stanceHe(tg.stance)}, ואני לא ${G(A, 'רואה', 'רואה')} את זה. ${ch.different || point}`,
      `רגע, ${nm}. לפני ${stanceHe(tg.stance)}: ${ch.different || point}`,
      `${G(A, 'אני חולק', 'אני חולקת')} על ${nm}. ${ch.headline}`,
    ] : [
      `${nm}, ${you} ב${stanceHe(tg.stance)}? אצלי זה ${stanceHe(ch.stance)}: ${point}`,
      `${G(A, 'אני רואה', 'אני רואה')} את ההפך מ${nm}. ${point}`,
      `${nm}, ${G(B, 'תסתכל', 'תסתכלי')} על זה: ${point}. זה לא מסתדר עם ${stanceHe(tg.stance)}.`,
    ];
    this.say(ch.agent, 'challenge', pick(openers, n), { to: tg.agent });
    const gap = tg.conf - ch.conf;
    if (gap < -15) {
      this.say(tg.agent, 'concede', j(pick(['טיעון טוב', 'צודק' + (A.g === 'f' ? 'ת' : ''), 'אני מקבל' + (B.g === 'f' ? 'ת' : '') + ' את זה'], n), `${G(B, 'מוריד', 'מורידה')} את הביטחון שלי ל-${Math.max(10, tg.conf - 20)}% ${G(B, 'ועובר', 'ועוברת')} לניטרלי`, ch.invalid ? 'עד שיקרה ההפך: ' + ch.invalid : 'עד שיהיה אישור'), { to: ch.agent, stanceChange: 'neutral' });
      this.stances[tg.agent] = { stance: 'neutral', conf: Math.max(10, tg.conf - 20), changed: true };
    } else {
      const lead = pick([`${G(B, 'מבין', 'מבינה')}, אבל`, 'זה נכון חלקית, אבל', 'שמעתי, ועדיין:'], n);
      this.say(tg.agent, 'reply', j(`${lead} ${(tg.reinforce || tg.args[1] || '').replace(/[.]+$/, '')}`, tg.invalid ? 'מה יגרום לי לשנות דעה: ' + tg.invalid : ''), { to: ch.agent });
      if (gap > 20 && ch.stance !== 'neutral') {
        this.say(ch.agent, 'concede', `בסדר, ${G(A, 'מקבל', 'מקבלת')}. ${G(A, 'נשאר', 'נשארת')} עם הסתייגות, אבל ${G(A, 'מוריד', 'מורידה')} ביטחון.`, { to: tg.agent, stanceChange: 'neutral' });
        this.stances[ch.agent] = { stance: 'neutral', conf: Math.max(10, ch.conf - 15), changed: true };
      }
    }
  }

  // תוצאה: ספירת קולות משוקללת בביטחון, ופסק לבצע / לחכות / לוותר
  verdict() {
    let L = 0, S = 0, N = 0; const rows = [];
    for (const id of this.ids) { const s = this.stances[id]; if (!s) continue; rows.push({ id, ...s }); if (s.stance === 'long') L += s.conf; else if (s.stance === 'short') S += s.conf; else N += Math.max(20, s.conf); }
    const tot = L + S + N || 1, dir = L > S ? 'long' : 'short', top = Math.max(L, S);
    const cons = Math.round(top / tot * 100);
    let v = cons >= 55 && Math.min(L, S) < top * 0.35 ? 'לבצע' : cons >= 35 ? 'לחכות' : 'לוותר';
    // בלמים: מתיחה קיצונית, RSI קיצוני נגד הכיוון, או אירוע קרוב מורידים "לבצע" ל"לחכות"
    const h = market[this.asset] && market[this.asset].rep1h, why = [];
    if (h) {
      if (Math.abs(h.stretch) > 3) why.push(`המחיר מתוח ${Math.abs(h.stretch).toFixed(1)} ATR מ-EMA50`);
      if ((dir === 'short' && h.rsi < 25) || (dir === 'long' && h.rsi > 75)) why.push(`RSI ${h.rsi.toFixed(0)} קיצוני`);
    }
    const ev = nextEvent(); if (hoursTo(ev) < 1) why.push('אירוע מאקרו בתוך שעה');
    if (v === 'לבצע' && why.length) v = 'לחכות';
    const ex = this.v('exit'), s = market[this.asset];
    let pl = null;
    if (s && s.rep1h && v !== 'לוותר') { const { plan } = PLAN; pl = plan(s.rep1h, dir); }
    return { L: Math.round(L), S: Math.round(S), N: Math.round(N), dir, cons, v, rows, plan: pl, exitView: ex, why };
  }

  // התקדמות בזמן: כל הודעה לוקחת זמן קריאה לפי האורך
  update(dt) {
    if (this.paused || this.done) return;
    this.t -= dt * this.speed;
    if (this.t > 0) return;
    const m = this.queue.shift();
    if (!m) { this.done = true; this.emit({ kind: 'end' }); return; }
    if (m.kind === 'vote') { m.votes = this.ids.map(id => ({ id, ...this.stances[id] })); }
    if (m.kind === 'summary') { const r = this.verdict(); m.result = r; m.text = this.summaryText(r); }
    if (m.kind === 'question' && this.queue.length) this.t = 3.5;
    else this.t = Math.min(7, 1.6 + (m.text || '').length / 38);
    m.ts = Date.now(); this.msgs.push(m); this.emit(m);
  }
  emit(m) { this.listeners.forEach(f => f(m, this)); }
  skip() { while (!this.done) { this.t = 0; this.update(1); } }

  summaryText(r) {
    const a = byId(this.asset), changed = Object.entries(this.stances).filter(([, s]) => s.changed).map(([id]) => name(id));
    let t = `סיכום על ${a.name}: ${r.v}. ${r.cons}% מהמשקל ב${stanceHe(r.dir)} (לונג ${r.L} · שורט ${r.S} · ניטרלי ${r.N}).`;
    if (r.why.length) t += ` הרוב ב${stanceHe(r.dir)}, אבל יש בלמים: ${r.why.join(', ')}. לכן לחכות לכניסה טובה יותר.`;
    if (changed.length) t += ` שינו עמדה בדיון: ${changed.join(', ')}.`;
    if (r.plan && r.v !== 'לוותר') t += ` אם נכנסים: ${stanceHe(r.plan.dir)} ב-${fmt(r.plan.entry)}, סטופ ${fmt(r.plan.stop)}, יעדים ${r.plan.tps.map(fmt).join(' / ')}.`;
    t += ' זה דיון של מנוע חוקים, לא ייעוץ. ההחלטה שלך.';
    return t;
  }

  // ---- התערבויות של המשתמש ----
  ask(agentId, q) {
    const v = viewOf(agentId, this.asset, this.views), A = agentById(agentId), text = String(q || '');
    this.queue.unshift({ who: agentId, kind: 'answer', text: this.answer(A, v, text) });
    this.queue.unshift({ who: 'you', kind: 'question', text: text || 'למה?', to: agentId });
    this.t = 0; this.paused = false;
  }
  answer(A, v, q) {
    const has = (...w) => w.some(x => q.includes(x)), s = market[this.asset], h = s && s.rep1h;
    if (has('סטופ', 'יעד', 'TP', 'יציאה')) { const p = (this.v('exit') || viewOf('exit', this.asset)).plan; return p ? `לפי התוכנית של דניאל: סטופ ${fmt(p.stop)}, יעדים ${p.tps.map(fmt).join(' / ')}. הסיכון ${p.rAtr.toFixed(1)} ATR.` : 'אין תוכנית בלי נתונים.'; }
    if (has('היסטוריה', 'עבר', 'סטטיסטיקה', 'בדיקה')) { const t = viewOf('tm', this.asset); return `${t.headline}. ${t.args[1] || ''}`; }
    if (has('חדשות', 'אירוע', 'מאקרו', 'פד', 'ריבית')) { const n = viewOf('news', this.asset); return `${n.headline}. ${n.args[0] || ''}`; }
    if (has('מבנה', 'נזילות', 'BOS', 'FVG')) { const m = viewOf('smc', this.asset); return `${m.headline}. ${m.args.slice(1).join('. ')}`; }
    if (has('כניסה', 'מתי', 'VWAP')) { const e = viewOf('entry', this.asset); return `${e.headline}. ${e.args[0]}.`; }
    if (has('סיכון', 'כמה', 'גודל')) { const r = viewOf('risk', this.asset); return `${r.headline}. ${r.args[0]}. ${r.invalid}.`; }
    if (has('יבטל', 'טועה', 'ביטול', 'משנה')) return v.invalid ? `מה יגרום לי לשנות דעה: ${v.invalid}.` : `${G(A, 'אין לי', 'אין לי')} תנאי ביטול ברור כאן.`;
    if (has('שונה', 'אחרת', 'מה אתה רואה', 'מה את רואה')) return v.different || v.reinforce;
    if (has('RSI') && h) return `RSI שעה ${h.rsi.toFixed(0)}, RSI 5 דק' ${s.rep5 ? s.rep5.rsi.toFixed(0) : '—'}.`;
    if (has('ממוצע', 'EMA') && h) return `EMA7 ${fmt(h.ma.e7)} · EMA13 ${fmt(h.ma.e13)} · EMA50 ${fmt(h.ma.e50)} · EMA200 ${fmt(h.ma.e200)}. ${h.stackUp ? 'מסודרים לעלייה' : h.stackDn ? 'מסודרים לירידה' : 'לא מסודרים'}.`;
    if (has('למה', 'הסבר', 'נמק')) return v.args.join('. ') + '.';
    return `${v.headline}. ${v.reinforce || ''}`;
  }
  connect(x, y) {
    const vx = viewOf(x, this.asset, this.views), vy = viewOf(y, this.asset, this.views), X = agentById(x), Y = agentById(y), seq = [];
    seq.push({ who: 'you', kind: 'question', text: `${name(x)} ו${name(y)}, תתווכחו ביניכם.` });
    seq.push({ who: x, kind: 'argue', text: `${name(y)}, אני ב${stanceHe(vx.stance)} (${vx.conf}%). ${vx.args[0]}.`, to: y, stance: vx.stance, conf: vx.conf });
    seq.push({ who: y, kind: vx.stance === vy.stance ? 'support' : 'challenge', text: vx.stance === vy.stance ? `${G(Y, 'מסכים', 'מסכימה')}, ו${G(Y, 'מוסיף', 'מוסיפה')}: ${vy.args[1] || vy.reinforce}` : `ואני ב${stanceHe(vy.stance)} (${vy.conf}%). ${vy.different || vy.args[0]}`, to: x, stance: vy.stance, conf: vy.conf });
    seq.push({ who: x, kind: 'reply', text: j(vx.reinforce || vx.args[1]) + ' מה ישכנע אותך?', to: y });
    seq.push({ who: y, kind: 'reply', text: `${vy.invalid ? vy.invalid + '. ' : ''}${vy.conf < vx.conf ? `${G(Y, 'מודה', 'מודה')} שהטיעון שלך חזק יותר כרגע.` : `עד אז ${G(Y, 'אני נשאר', 'אני נשארת')} בעמדה.`}`, to: x });
    seq.push({ who: 'system', kind: 'system', text: `פער ביטחון: ${name(x)} ${vx.conf}% מול ${name(y)} ${vy.conf}%. ${vx.stance === vy.stance ? 'מסכימים על הכיוון.' : 'מחלוקת פתוחה.'}` });
    void X;
    this.queue.unshift(...seq); this.t = 0; this.paused = false; this.done = false;
  }
}

// הפניה פנימית כדי לא לייבא מעגלית
import { plan as _plan } from './ta.js';
const PLAN = { plan: _plan };

export function compareViews(assetId, x, y) {
  return [viewOf(x, assetId), viewOf(y, assetId)];
}
export { name as agentName, MKEY, morning, AGENTS, pick };
