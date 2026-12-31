// The other lands grow: ordered from the page of supervision, raised by their people, walked into, and kept in the save.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { open } from './kit.mjs';
let G; const run = (f, a) => G.run(f, a);
before(async () => { G = await open({ w: 640, h: 360 }); await G.begin(); await run(async () => {
  const g = fifthLaw, F = window.F = g.adv.front, S = window.S = F.settle; window.R = F.rise; for (let i = 0; i < 200 && !F.on; i++) { kit.wait(.05); await new Promise(r => setTimeout(r, 60)); }
  g.adv.j.s.tips.push('done'); g.log.state.step = 9; const D = await import('/src/data/settle.ts'); for (const id of Object.keys(D.LOTS)) S.s.lots[id] = 0; g.setHour(10); F.sync(); kit.wait(1); window.W = await import('/src/data/rise.ts'); window.LY = await import('/src/world/layout.ts');
  window.rest = ms => new Promise(r => setTimeout(r, ms)); window.answers = []; window.asked = []; g.ui.choose = async (title, sub, rows) => { asked.push([title, ...rows.map(r => r.id + (r.off ? ' -' : ''))]); return answers.shift() ?? null; };
  window.of = (a, u, v) => [a[0] + u * Math.cos(a[2]) + v * Math.sin(a[2]), a[1] - u * Math.sin(a[2]) + v * Math.cos(a[2])];
}); }); after(() => G?.close());
test('the page of supervision shows every land and what it needs', async () => { const r = await run(() => { F.crews.s.stock = { wood: 3, food: 3, cloth: 3 }; S.s.mine.ore[0] = 2; return F.crews.watch.view().lands.map(c => [c.id, c.mood, c.line]); }); assert.equal(r.length, 4); for (const c of r) assert.equal(c[1], 'work', JSON.stringify(c)); });
test('a great work is chosen, paid for once, and built by the people of the land', async () => {
  const r = await run(async () => { const s = F.crews.s, o = {}; s.stock = { wood: 600, food: 600, cloth: 600 }; S.s.mine.ore[0] = 900; o.can = F.crews.watch.view().lands.map(c => c.mood); answers = ['caravan']; await F.crews.watch.act('land:solmara'); o.asked = asked.at(-1); o.stone = S.s.mine.ore[0]; answers = ['dates']; await R.menu('solmara'); o.again = R.s.lands.solmara.work.id; o.stone2 = S.s.mine.ore[0]; F.grow(60); o.built = R.s.lands.solmara.built; return o; });
  assert.deepEqual(r.can, ['wait', 'wait', 'wait', 'wait']); assert.equal(r.asked.filter(x => x.endsWith(' -')).length, 0); assert.equal(r.stone, 640); assert.equal(r.again, 'caravan'); assert.equal(r.stone2, 640); assert.deepEqual(r.built, ['caravan']);
});
for (const land of ['verdania', 'solmara', 'frostveil', 'nympha']) test('in ' + land + ' one walks up the steps into both great works and the houses stand', async () => {
  const r = await run(async land => { const g = fifthLaw, P = g.player, l = R.s.lands[land], o = {}; l.p = 100; l.built = W.worksIn(land).map(w => w.id); const [x, z] = R.town(land); kit.put(x + 5, LY.heightAt(x + 5, z + 5) + 1, z + 5); for (let i = 0; i < 260 && (R.lands[land].up.size < 10 || (F.far.lands.find(q => q.L.id === land) && !F.far.get(land).on)); i++) { kit.wait(.1); await rest(60); } R.show(land, false); o.up = R.lands[land].up.size;
    for (const w of W.worksIn(land)) { const [a, b] = of(w.at, 0, (w.floor ? w.floor[1] ?? w.floor[0] : 6) + 9), [c, d] = of(w.at, w.use[0], w.use[1]), y = LY.heightAt(a, b); kit.put(a, y + .4, b); kit.wait(.5); kit.walk(c, d, .9, 14); kit.keys(); kit.wait(.3); const L = []; R.offers(P.pos, (n, text) => L.push(text)); o[w.id] = [+Math.hypot(P.pos.x - c, P.pos.z - d).toFixed(1), +(P.pos.y - (w.floor ? R.base(w) : LY.heightAt(c, d))).toFixed(2), L.length, +P.pos.x.toFixed(1), +P.pos.z.toFixed(1), y]; }
    o.folk = R.folk.length; return o; }, land);
  assert.equal(r.up, 10, JSON.stringify(r)); for (const [k, v] of Object.entries(r)) if (Array.isArray(v)) { assert.ok(v[0] < 2.6, k + ' ' + JSON.stringify(r)); assert.ok(Math.abs(v[1]) < .5, k + ' ' + JSON.stringify(r)); assert.ok(v[2] >= 1, k + ' ' + JSON.stringify(r)); } assert.ok(r.folk > 0, JSON.stringify(r));
});
test('the works are of use: fruit once a day, a warm bath, a fair price', async () => {
  const r = await run(async () => { const g = fifthLaw, o = {}, J = g.adv.j.s, w = id => W.workOf(id); let n = J.nectar; await R.use(w('dates')); await R.use(w('dates')); o.fruit = J.nectar - n; g.caster.energy = 5; await R.use(w('baths')); await rest(50); o.energy = g.caster.energy; const s = F.crews.s; s.stock.cloth = 50; n = J.shards; answers = ['cloth']; await R.use(w('pearls')); o.cloth = s.stock.cloth; o.paid = J.shards - n; return o; });
  assert.equal(r.fruit, 1); assert.ok(r.energy > 90, JSON.stringify(r)); assert.equal(r.cloth, 30); assert.equal(r.paid, 14);
});
test('all of it is in the save, and an older save without it still opens', async () => { const r = await run(async () => { const { Journey } = await import('/src/quests/journey.ts'), J = JSON.parse(JSON.stringify(fifthLaw.journey().s)), a = new Journey(JSON.parse(JSON.stringify(J))).s.front.rise, b = JSON.parse(JSON.stringify(J)); delete b.front.rise; const c = JSON.parse(JSON.stringify(J)); c.front.rise.lands.nympha = 7; return [a.lands.solmara.built.length, new Journey(b).s.front.rise ?? null, new Journey(c).s.front.rise ?? null, !!new Journey(c).s.front]; }); assert.deepEqual(r, [2, null, null, true]); });
test('no script errors', () => assert.deepEqual(G.errors, []));
