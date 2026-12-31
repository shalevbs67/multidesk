// The grand hotel by the lake: ordered at the planning table, built, and walked through from the water to its door.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { open } from './kit.mjs';
let G; const run = (f, a) => G.run(f, a);
before(async () => { G = await open({ w: 640, h: 360 }); await G.begin(); await run(async () => {
  const g = fifthLaw, F = window.F = g.adv.front, S = window.S = F.settle, C = window.C = F.crews; for (let i = 0; i < 200 && !F.on; i++) { kit.wait(.05); await new Promise(r => setTimeout(r, 60)); }
  g.adv.j.s.tips.push('done'); g.log.state.step = 9; const D = await import('/src/data/settle.ts'); for (const id of Object.keys(D.LOTS)) S.s.lots[id] = 0; g.setHour(10); F.sync(); kit.wait(1); C.s.built.store = [-40, 20, 0]; C.s.auto = false; C.s.stock.wood = 500; S.s.mine.ore[0] = 900; C.sync();
  window.rest = ms => new Promise(r => setTimeout(r, ms)); window.answers = []; window.asked = []; g.ui.choose = async (title, sub, rows) => { asked.push([title, ...rows.map(r => r.name + (r.off ? ' -' : ''))]); return answers.shift() ?? null; };
  /** Walks straight on; tells where it ended. */
  window.go = (from, to, max = 14) => { const P = g.player; kit.put(...from); kit.wait(.4); kit.walk(to[0], to[1], .8, max); kit.keys(); kit.wait(.2); return [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(2)).concat(+Math.hypot(P.pos.x - to[0], P.pos.z - to[1]).toFixed(1)); };
}); }); after(() => G?.close());
test('is never begun without the founder, and is ordered at the table', async () => {
  const r = await run(async () => { const { think } = await import('/src/quests/crews.ts'), o = {}; o.think = think(C.s); answers = ['ideas', 'hotel', null]; await C.plan(); await rest(100); o.work = C.s.work && [C.s.work.id, C.s.work.begun]; F.grow(60); kit.wait(.5); F.grow(60); kit.wait(4); o.built = 'hotel' in C.s.built; return o; });
  assert.ok(!r.think.includes('hotel')); assert.deepEqual(r.work, ['hotel', true]); assert.ok(r.built, JSON.stringify(r));
});
test('one walks from the water up to the door, and from the road to the terrace', async () => {
  const r = await run(async () => { const { project } = await import('/src/data/crews.ts'); for (const id of ['lido', 'pool', 'bistro']) C.s.built[id] = project(id).fixed; C.sync(); kit.wait(1); return { up: go([15, 9, -118.6], [24, -117]), steps: go([24, 9, -117], [30, -117]), door: go([30, 9, -113], [36.4, -113]), side: go([33.2, 8, -92], [33.2, -102], 20), out: go([33.2, 9, -102], [33.2, -92], 20), lido: go([14.2, 8, -122.4], [6, -124]), pool: go([60.4, 7, -114], [62.3, -111.5]), deck: go([5.5, 7, -103.9], [5.5, -106.5]) }; });
  for (const k of Object.keys(r)) assert.ok(r[k][3] < 1.2, k + ' ' + JSON.stringify(r)); assert.ok(Math.abs(r.steps[1] - 8.95) < .1, JSON.stringify(r)); assert.ok(Math.abs(r.side[1] - 8.95) < .1, JSON.stringify(r)); assert.ok(Math.abs(r.lido[1] - 5.51) < .1, JSON.stringify(r)); assert.ok(Math.abs(r.deck[1] - 5.9) < .15, JSON.stringify(r));
});
test('nobody passes through its walls', async () => { const r = await run(() => ({ front: go([34, 9, -121.5], [46, -121.5], 6), back: go([62, 7, -117], [47, -117], 6), under: go([31, 8, -140], [31, -120], 7) })); assert.ok(r.front[0] < 41, JSON.stringify(r)); assert.ok(r.back[0] > 53.5, JSON.stringify(r)); assert.ok(r.under[2] < -133.5, JSON.stringify(r)); });
test('guests are there by day, the reception offers a room, and every morning they pay', async () => {
  const r = await run(async () => { const g = fifthLaw, o = {}; g.setHour(11); kit.put(35, 9.2, -115); g.cam.yaw = 1.57; kit.wait(3); o.folk = C.near.length; o.sit = C.near.filter(q => q.sit).length; const L = []; C.resort.offers(g.player.pos.clone().set(37.4, 8.95, -117), (d, s, f) => L.push([s, f])); o.offer = L.map(x => x[0]); answers = [null]; await L[0]?.[1](); await rest(80); o.asked = asked.at(-1); const { harvest, dawn } = await import('/src/quests/crews.ts'); o.pay = harvest(C.s, 'hotel', []).shards; return o; });
  assert.ok(r.folk >= 4, JSON.stringify(r)); assert.ok(r.sit >= 1); assert.equal(r.offer.length, 1); assert.ok(r.asked.length >= 3); assert.ok(r.pay >= 12, JSON.stringify(r));
});
test('no script errors', () => assert.deepEqual(G.errors, []));
