// מנהל קומות (סעיף 20–23): קומה פעילה אחת בכל רגע. קומה עליונה נבנית כשנכנסים אליה, נשמרת במטמון קטן (2 קומות),
// ומשתחררת מהזיכרון כשהיא יוצאת מהמטמון. קומה 0 והרובע נשארים תמיד. התנגשויות, תקרת המצלמה והדמויות מתחלפים עם הקומה.
// היררכיה לניווט: רובע > מגדל > קומה > מחלקה > אזור > סוכן.
import { buildUpper } from '../architecture/upper.js';
import { FFL } from '../architecture/tower.js';
import { FLOORS, NEW_AGENTS } from '../agents/floors.js';
import { AGENTS } from '../roster.js';
import { makePerson, seat, stand } from '../characters/people.js';

export function agentInfo(id) {
  const a = AGENTS.find(x => x.id === id); if (a) return { id, name: a.name, sex: a.g || a.sex || 'm', role: a.role };
  const n = NEW_AGENTS.find(x => x[0] === id); return n ? { id, name: n[1], sex: n[2], role: n[3], isNew: true } : { id, name: id, sex: 'm', role: '' };
}
// כל 53 הסוכנים עם הקומה שלהם, לחיפוש
export const DIRECTORY = FLOORS.flatMap(f => f.agents.map(id => ({ ...agentInfo(id), floor: f.n, floorName: f.name })));

export function createFloors({ scene, W, ground, onChange }) {
  const cache = new Map(); // n -> { F, people }
  const st = { active: 0, people: ground.people };
  function shells(n, vis) { const s = W.floorShells && W.floorShells[n]; if (s) s.forEach(m => m.visible = vis); }
  function peopleFor(F) {
    const out = [];
    for (const [id, sp] of Object.entries(F.spots)) {
      const a = agentInfo(id), p = makePerson({ id, name: a.name, sex: a.sex === 'f' ? 'f' : 'm', seed: hash(id) });
      p.typing = !!sp.typing; scene.add(p.root);
      if (sp.type === 'sit') seat(p, sp.x, sp.z, sp.ry, sp.clip, F.y); else stand(p, sp.x, sp.z, sp.ry, sp.clip, F.y);
      p.floor = F.n; p.info = a; out.push(p);
    }
    return out;
  }
  function disposeEntry(e) {
    scene.remove(e.F.group); e.F.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); } });
    // הגיאומטריה של הדמויות משותפת במטמון (tailor), ולכן רק מסירים מהסצנה ועוצרים אנימציה
    for (const p of e.people) { scene.remove(p.root); p.mixer.stopAllAction(); p.mixer.uncacheRoot(p.root); }
  }
  function go(n) {
    if (n === st.active) return st;
    // יציאה מהקומה הנוכחית
    if (st.active === 0) { ground.group.visible = false; ground.people.forEach(p => p.root.visible = false); }
    else { const e = cache.get(st.active); e.F.group.visible = false; e.people.forEach(p => p.root.visible = false); shells(st.active, true); }
    // כניסה
    if (n === 0) { ground.group.visible = true; ground.people.forEach(p => p.root.visible = true); W.colliders = ground.colliders; W.ceilingAt = ground.ceilingAt; st.people = ground.people; }
    else {
      let e = cache.get(n);
      if (!e) { const F = buildUpper(n, W); scene.add(F.group); e = { F, people: peopleFor(F) }; cache.set(n, e); }
      cache.delete(n); cache.set(n, e); // סדר שימוש אחרון
      e.F.group.visible = true; e.people.forEach(p => p.root.visible = true); shells(n, false);
      W.colliders = e.F.colliders; W.ceilingAt = e.F.ceilingAt; st.people = e.people;
      // מטמון של 2 קומות עליונות לכל היותר
      while (cache.size > 2) { const [k, old] = cache.entries().next().value; if (k === n) break; disposeEntry(old); cache.delete(k); }
    }
    st.active = n; st.floor = n === 0 ? null : cache.get(n).F;
    onChange && onChange(n, st);
    return st;
  }
  st.go = go;
  st.y = () => FFL(st.active);
  st.spawn = () => st.active === 0 ? { x: -10.6, z: -22.1, yaw: -Math.PI / 2 } : st.floor.spawn;
  st.elevators = () => st.active === 0 ? W.elevators : st.floor.elevators;
  st.spotOf = id => { if (st.active === 0) return ground.spots[id]; return st.floor && st.floor.spots[id]; };
  st.screens = () => st.active === 0 ? W.floor0.screens : st.floor.screens;
  st.built = () => [...cache.keys()];
  return st;
}
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) % 100000 + 1; }
