// The founder's yard: every animal is sent there and is called from there.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { open } from './kit.mjs';
let G; const run = (f, a) => G.run(f, a);
before(async () => { G = await open(); await G.begin(); await run(async () => { const g = fifthLaw; await g.adv.prepare(); await g.adv.front.load(); g.adv.j.s.tips.push('done'); g.log.state.step = 9; g.trust = 1; g.setHour(10); window.F = g.adv.front; F.more.trust = 3; F.more.seen = true; F.more.hearts = (await import('/src/data/verdania.ts')).HEARTS.map(h => h.id); g.adv.j.s.aqua.trust = 3; F.s.horses = [{ coat: 3, name: 0, care: 0 }, { coat: 1, name: 2, care: 0 }, { coat: 5, name: 3, care: 0 }]; F.horses.sync(); g.adv.homes();
  window.put = (x, z, y = 60) => { g.player.teleport(g.player.pos.clone().set(x, g.world.col.ground(x, z, y, 0) + .02, z)); kit.wait(.5); }; window.yard = p => Math.hypot(p.x + 97, p.z + 4); kit.wait(.5); }); });
after(async () => { await G.close(); });
test('three dragons fly home to beds of their own in the yard', async () => {
  const r = await run(() => { const g = fifthLaw, o = {}; put(-40, -60); for (const w of g.adv.known()) { const D = g.adv.wyrm(w); D.place(-46 + 7 * g.adv.known().indexOf(w), -70, 60, 0); D.mode = 'follow'; } kit.wait(1); F.dismiss(g.adv.known()); o.t = kit.until(() => g.adv.known().every(w => g.adv.wyrm(w).atHome), 70); o.at = g.adv.known().map(w => { const p = g.adv.wyrm(w).pos; return [w, +p.x.toFixed(1), +p.z.toFixed(1), +yard(p).toFixed(1)]; }); return o; });
  assert.ok(r.t > 0, JSON.stringify(r)); assert.equal(r.at.length, 3); for (const a of r.at) assert.ok(a[3] < 25, JSON.stringify(r.at)); for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(r.at[i][1] - r.at[j][1], r.at[i][2] - r.at[j][2]) > 8, JSON.stringify(r.at));
});
test('a called dragon sets out from the yard', async () => {
  const r = await run(() => { const g = fifthLaw, D = g.dragon, o = {}; put(-60, 40); o.from = yard(D.pos); D.summon(g.player.pos, g.player.yaw); kit.wait(.4); o.start = yard(D.pos); o.t = kit.until(() => D.mode === 'follow' && D.grounded, 40); o.d = Math.hypot(D.pos.x - g.player.pos.x, D.pos.z - g.player.pos.z); return o; });
  assert.ok(r.from < 25 && r.start < 32, JSON.stringify(r)); assert.ok(r.t > 0 && r.d < 14, JSON.stringify(r));
});
test('horses: one at the door, the others at the rail; called from there and sent back', async () => {
  const r = await run(() => { const g = fifthLaw, H = F.horses, o = {}; put(-70, 0); o.at = H.mine.slice(0, F.s.horses.length).map(m => +yard(m.a.pos).toFixed(1)); o.call = H.call(2); o.t = kit.until(() => H.mine[2].duty === 'wait', 40); o.d = Math.hypot(H.mine[2].a.pos.x - g.player.pos.x, H.mine[2].a.pos.z - g.player.pos.z); H.goHome(2); o.back = kit.until(() => H.mine[2].duty === 'stable', 60); kit.wait(1); o.end = +yard(H.mine[2].a.pos).toFixed(1); return o; });
  assert.ok(r.at.every(d => d < 14), JSON.stringify(r)); assert.ok(r.call && r.t > 0 && r.d < 6, JSON.stringify(r)); assert.ok(r.back > 0 && r.end < 14, JSON.stringify(r)); assert.deepEqual(G.errors, []);
});
