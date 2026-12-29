// The journey to Verdania, its three hearts and the third dragon, played through the prompts a person uses.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { open } from './kit.mjs';
let G; const run = (f, a) => G.run(f, a);
before(async () => {
  G = await open(); await G.begin(); await run(async () => {
    const g = fifthLaw; await g.adv.prepare(); await g.adv.front.load(); g.adv.j.s.tips.push('done'); g.log.state.step = 9; window.F = g.adv.front; window.V = F.verd; window.menus = []; window.answers = [];
    g.ui.choose = async (title, sub, l) => { menus.push(l); const w = answers.shift(); return typeof w === 'function' ? w(l) : w ?? null; }; g.ui.say = async () => {}; g.ui.fade = async f => { await f(); };
    window.rest = ms => new Promise(r => setTimeout(r, ms)); window.put = (x, z, y = 90) => { g.player.teleport(g.player.pos.clone().set(x, g.world.col.ground(x, z, y, 0) + .02, z)); kit.wait(.5); };
    window.list = () => { const all = []; g.adv.offers(g.player.pos, all); return all.map(a => a[1]); }; window.act = async w => { const o = list().find(a => a.text.includes(w)); if (!o) return null; o.run(); await rest(60); kit.wait(.3); return o.text; };
    g.setHour(10); kit.wait(.5); });
});
after(async () => { await G.close(); });
test('the root bridge is crossed on foot from Elyndor to Verdania without a portal', async () => {
  const r = await run(async () => { const g = fifthLaw, L = await import('/src/world/layout.ts'), W = L.ROADS2[0].p; put(-196, -118, 30); let low = 99, off = 0; const go = (x, z, m = 40) => kit.until(() => { const p = g.player.pos, q = L.bridgeAt(p.x, p.z); if (q && q.s > 4 && q.s < L.BRIDGE_LEN - 4) { low = Math.min(low, p.y - q.y); off = Math.max(off, q.d - q.w); } if (Math.hypot(x - p.x, z - p.z) < 2) return true; kit.face(x, z); kit.keys('KeyW', 'ShiftLeft'); return false; }, m); const t = []; for (let s = 0; s <= L.BRIDGE_LEN; s += 24) { const q = L.bridgePoint(s); t.push(go(q.x, q.z)); } t.push(go(-530, -385)); t.push(go(...L.ROADS2[2].p[1])); return { bad: t.filter(x => x < 0).length, low, off, in: L.inVerdania(g.player.pos.x, g.player.pos.z), seen: F.more.seen, realm: g.adv.realm, mid: g.where().mid.x }; });
  assert.equal(r.bad, 0); assert.ok(r.low > -1.2, `fell ${r.low}`); assert.ok(r.off < .6, `left the deck by ${r.off}`); assert.ok(r.in); assert.ok(r.seen); assert.equal(r.realm, 'elyndor'); assert.equal(r.mid, -690);
});
test('a wide mushroom throws the founder up to the highest cap', async () => {
  const r = await run(async () => { const g = fifthLaw, h = V.hearts.find(x => x.id === 'caps'), c = V.caps.find(x => x.v === 24); put(c.x, c.z, c.y + 1.2); const from = g.player.pos.y; let top = from; const t = kit.until(() => { top = Math.max(top, g.player.pos.y); kit.face(h.p.x, h.p.z); if (Math.hypot(h.p.x - g.player.pos.x, h.p.z - g.player.pos.z) > 1.8) kit.keys('KeyW'); else kit.keys(); return g.player.onGround && Math.abs(g.player.pos.y - h.p.y) < 1.2; }, 14); return { from, top, need: h.p.y, t, y: g.player.pos.y }; });
  assert.ok(r.top > r.need, JSON.stringify(r)); assert.ok(r.t >= 0, JSON.stringify(r));
});
test('each heart wakes only to its own element, and the forest dragon stays hidden until all three bloom', async () => {
  const r = await run(async () => { const g = fifthLaw, o = [], D = g.adv.green, vis = () => D.body.model.root.isEnabled(); for (const [id, cast] of [['glade', 'water'], ['caps', 'fire'], ['range', 'earth']]) { const h = V.hearts.find(x => x.id === id); put(h.p.x + 2.2, h.p.z, h.p.y + 1.5); const hid = !vis(); V.hit(cast === 'fire' ? 'water' : 'fire', h.p, 1); const no = !F.more.hearts.includes(id); g.adv.hit({ family: cast }, h.p.clone(), 1); kit.wait(.3); o.push({ hid, no, yes: F.more.hearts.includes(id) }); } return { o, out: V.out }; });
  for (const x of r.o) assert.deepEqual(x, { hid: true, no: true, yes: true }); assert.ok(r.out);
});
test('the third dragon lands, is fed, joins, and any of three can be called and sent home', async () => {
  const r = await run(async () => { const g = fifthLaw, D = g.adv.green, m = await import('/src/data/verdania.ts'); put(m.MEET.x + 9, m.MEET.z + 3, 36); const down = kit.until(() => D.grounded, 40); put(D.pos.x + 5, D.pos.z, D.pos.y + 2); await rest(80); const met = F.more.trust; g.adv.j.s.nectar = 2; const dbg = [D.grounded, D.mode, D.pos.subtract(g.player.pos).asArray().map(v => +v.toFixed(1)), list().map(x => x.text)]; const fed = !!await act('הגשת צוף'); const t2 = F.more.trust; const touched = !!await act('הושטת יד אל דרקון'); const t3 = F.more.trust, rider = g.adv.j.s.rider; kit.wait(2); const ride = kit.until(() => { g.input.held.clear(); return D.grounded; }, 20); put(D.pos.x + 3, D.pos.z, D.pos.y + 2); const list1 = list().map(x => x.text); g.trust = 1; g.adv.companion('aetherion'); const back = g.adv.j.s.rider; g.adv.companion('verdian'); return { dbg, down, met, fed, t2, touched, t3, rider, ride, list1, back, again: g.adv.j.s.rider }; });
  assert.ok(r.down >= 0); assert.equal(r.met, 1); assert.ok(r.fed, JSON.stringify(r.dbg)); assert.equal(r.t2, 2); assert.ok(r.touched); assert.equal(r.t3, 3); assert.equal(r.rider, 'verdian'); assert.equal(r.back, 'aetherion'); assert.equal(r.again, 'verdian');
});
test('a saved game brings the forest back as it was', async () => {
  const r = await run(async () => { const g = fifthLaw, s = JSON.parse(JSON.stringify(g.snapshot('auto'))); g.restore(s); kit.wait(.5); return { h: F.more.hearts.length, t: F.more.trust, r: g.adv.j.s.rider, green: g.dragon === g.adv.green }; }); assert.deepEqual(r, { h: 3, t: 3, r: 'verdian', green: true }); assert.deepEqual(G.errors, []);
});
