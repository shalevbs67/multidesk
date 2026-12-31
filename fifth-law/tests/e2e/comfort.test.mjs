// Comfort: a tap on the ground walks there, the thumb always wins, and the view turns with the walk as strongly as the player chose.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { open } from './kit.mjs';
let G; const run = (f, a) => G.run(f, a);
before(async () => { G = await open(); await G.begin(); await run(async () => { const g = fifthLaw; await g.adv.prepare(); await g.adv.front.load(); g.adv.j.s.tips.push('done'); g.log.state.step = 9; g.trust = 1; g.setHour(11); window.put = (x, z, y = 60) => { g.player.teleport(g.player.pos.clone().set(x, g.world.col.ground(x, z, y, 0) + .02, z)); kit.wait(.5); };
  /** the screen point of a place in the world */ window.spot = (x, z, up = 0) => { const s = g.stage, c = s.camera, V = g.player.pos.clone().set(x, g.world.col.ground(x, z, 60, 0) + up, z), m = c.getViewMatrix(true).multiply(c.getProjectionMatrix(true)), q = V.constructor.TransformCoordinates(V, m), W = s.canvas.clientWidth, H = s.canvas.clientHeight; return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; }; }); });
after(async () => { await G.close(); });
test('a tap walks to the place, round what stands between', async () => {
  const r = await run(() => { const g = fifthLaw, P = g.player, o = {}; put(-84, -14); g.cam.yaw = Math.PI; kit.wait(.4); const to = [-81, -18], a = spot(...to); o.a = a; const h = g.stroll.pick(...a); o.hit = h && Math.hypot(h.p.x - to[0], h.p.z - to[1]); o.ok = g.stroll.tap(...a); o.t = kit.until(() => !g.stroll.on, 20); o.d = Math.hypot(P.pos.x - to[0], P.pos.z - to[1]);
    // the house is between here and there
    put(-83, 0); const go = { x: -108, z: 2 }; g.stroll.goal = { at: () => P.pos.clone().set(go.x, 14.5, go.z), near: .3, act: false }; o.plan = g.stroll.plan(); o.legs = g.stroll.path.length; o.t2 = kit.until(() => !g.stroll.on, 40); o.d2 = Math.hypot(P.pos.x - go.x, P.pos.z - go.z); return o; });
  assert.ok(r.hit < .6, JSON.stringify(r)); assert.ok(r.ok && r.t > 0 && r.d < .7, JSON.stringify(r)); assert.ok(r.plan && r.legs > 1 && r.t2 > 0 && r.d2 < .8, JSON.stringify(r));
});
test('the thumb takes over at once, and the setting turns it off', async () => {
  const r = await run(() => { const g = fifthLaw, o = {}; put(-84, -14); g.cam.yaw = Math.PI; kit.wait(.3); g.stroll.tap(...spot(-82, -26)); kit.wait(.3); o.on = g.stroll.on; g.input.held.add('KeyA'); g.simulate(1 / 30, true); g.simulate(1 / 30, true); o.off = !g.stroll.on; g.input.held.clear(); g.s.tap = false; o.no = g.stroll.tap(...spot(-82, -20)); g.s.tap = true; return o; });
  assert.deepEqual(r, { on: true, off: true, no: false });
});
test('a real finger: a short touch walks, a drag only looks', async () => {
  const r = await run(async () => { const g = fifthLaw, c = g.stage.canvas, o = {}, ev = (n, x, y) => { const e = new PointerEvent(n, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true }); c.dispatchEvent(e); }; put(-84, -14); g.cam.yaw = Math.PI; kit.wait(.4); const [x, y] = spot(-83, -22); ev('pointerdown', x, y); ev('pointerup', x, y); g.simulate(1 / 30, true); o.tap = g.stroll.on; g.stroll.stop(); ev('pointerdown', x, y); ev('pointermove', x + 40, y); ev('pointerup', x + 40, y); g.simulate(1 / 30, true); o.drag = g.stroll.on; return o; });
  assert.deepEqual(r, { tap: true, drag: false });
});
test('a tap on a person walks over and greets', async () => {
  const r = await run(() => { const g = fifthLaw, P = g.player, n = g.npcs.find(n => n.out && !n.def.quiet), o = { id: n.def.id }; let said = 0; const was = g.interact.bind(g); g.interact = () => { said++; }; put(n.pos.x + 7, n.pos.z); g.cam.yaw = Math.atan2(n.pos.x - P.pos.x, n.pos.z - P.pos.z); kit.wait(.5); o.ok = g.stroll.tap(...spot(n.pos.x, n.pos.z, 1)); o.t = kit.until(() => !g.stroll.on, 20); o.d = Math.hypot(P.pos.x - n.pos.x, P.pos.z - n.pos.z); o.said = said; g.interact = was; return o; });
  assert.ok(r.ok && r.said === 1 && r.d < 2.6, JSON.stringify(r));
});
test('only the founder turns the view: walking and flying leave it alone', async () => {
  const r = await run(() => { const g = fifthLaw, o = {}, turn = y => Math.abs(Math.atan2(Math.sin(g.cam.yaw - y), Math.cos(g.cam.yaw - y))); put(-60, -40); g.cam.yaw = 0; kit.wait(.2); kit.until(t => { kit.keys('KeyD', 'ShiftLeft'); return t > 4; }, 5); o.walk = turn(0);
    const D = g.dragon; g.trust = 1; g.player.mount(D); kit.until(() => g.player.state === 'riding', 5); kit.tap('jump'); kit.until(() => { kit.keys('Space'); return D.drive.air === 1; }, 8); o.ride = g.player.state; g.cam.yaw = 1; const from = D.pos.clone(); kit.until(t => { kit.keys('KeyW', 'KeyD', 'Space'); return t > 5; }, 6); o.fly = turn(1); o.went = Math.hypot(D.pos.x - from.x, D.pos.z - from.z); g.input.held.clear(); return o; });
  assert.ok(r.walk < .001 && r.fly < .001, JSON.stringify(r)); assert.ok(r.ride === 'riding' && r.went > 10, JSON.stringify(r)); assert.deepEqual(G.errors, []);
});
