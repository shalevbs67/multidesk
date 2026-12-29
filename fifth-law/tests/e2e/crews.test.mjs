// The teams of the village, the harbour, the deep mine and the new wares, played through the prompts and menus a person uses.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { open } from './kit.mjs';
let G; const run = (f, a) => G.run(f, a);
before(async () => {
  G = await open(); await G.begin(); await run(async () => {
    const g = fifthLaw; await g.adv.prepare(); await g.adv.front.load(); g.adv.j.s.tips.push('done'); g.log.state.step = 9; window.F = g.adv.front; window.S = F.settle; window.C = F.crews; S.s.lots.inn = 0; S.s.lots.mine = 0; S.s.folk = ['potter', 'v_verdania0']; S.sync(); window.said = []; window.answers = []; window.menus = [];
    g.ui.choose = async (title, sub, l) => { menus.push(l); const w = answers.shift(); return typeof w === 'function' ? w(l) : w ?? null; }; g.ui.say = async (n, L) => { said.push([n, ...L]); };
    window.rest = ms => new Promise(r => setTimeout(r, ms)); window.put = (x, z, y = 60) => { g.player.teleport(g.player.pos.clone().set(x, g.world.col.ground(x, z, y, 0) + .02, z)); kit.wait(.5); };
    /** Presses the action button on the offer whose text holds a word. */
    window.act = async (word, r = 1.5) => { let o = null; const p = g.player.pos.clone(); for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { if (dx || dz) put(p.x + dx, p.z + dz, p.y + 1); const all = []; g.adv.offers(g.player.pos, all); o = all.map(a => a[1]).find(a => a.text.includes(word)); if (o) break; } if (!o) return null; o.run(); await rest(30); kit.wait(.2); return o.text; };
    /** Does everything a task asks for in the field: touches what must be picked, meets every rune with its element. */
    window.field = kind => { for (let k = 0; k < 9; k++) { const q = g.adv.loot.goals.find(x => !x.done && x.side.startsWith('~' + kind)); if (!q) return true; put(q.p.x + (q.cast ? 3 : 0), q.p.z); if (q.cast) g.adv.hit({ family: q.cast }, q.p.clone(), 2); kit.wait(1.2); } return false; };
    g.setHour(9); });
});
after(async () => { await G.close(); });
test('newcomers get a useful part by themselves, and the founder can change it', async () => {
  const r = await run(async () => { const g = fifthLaw; kit.wait(1); F.grow(1); const who = { ...C.s.who }; put(17, -16.4); answers = ['folk', 'potter', 'bees', null, null, null]; const t = await act('שולחן התכנון'); await rest(120); return { who, now: C.s.who.potter, t, desk: menus[0]?.length }; });
  assert.ok(r.t); assert.equal(Object.keys(r.who).length, 2); assert.equal(r.now, 'bees'); assert.ok(r.desk >= 8);
});
test('a plan is chosen, placed in the field, built by hand and moved', async () => {
  const r = await run(async () => {
    const g = fifthLaw, o = {}; C.s.stock.wood = 40; S.s.mine.ore[0] = 40; put(17, -16.4); answers = ['ideas', 'salon', null, null, null]; await act('שולחן התכנון'); await rest(150); o.stakes = C.stakeAt?.L.length; o.task = S.tasks().some(x => x.id === 'plan'); const q = C.stakeAt.L[0]; put(q[0], q[1]); o.pick = await act('לבנות כאן'); o.begun = C.s.work?.begun; kit.wait(4); g.setHour(11); put(q[0] + 9, q[1] + 3); kit.wait(12); o.crew = S.crew.length; F.grow(40); kit.wait(4); o.built = !!C.s.built.salon;
    // the founder's own place
    g.setHour(11); put(17, -16.4); answers = ['village', 'salon', 'move', 'own']; await act('שולחן התכנון'); await rest(150); o.ghost = !!C.ghost; put(-60, 25); g.cam.yaw = 2; let okd = false; for (let k = 0; k < 40 && !okd; k++) { g.cam.yaw += .3; kit.wait(.1); okd = C.ghost?.ok; if (!okd && k % 8 === 7) put(-60 + k, 25 + k / 3); } o.ok = okd; o.text = g.adv.front.special()?.text; g.adv.front.special()?.run(); await rest(30); o.moving = C.s.work?.begun; F.grow(30); kit.wait(3); o.at = C.s.built.salon; o.first = q; o.worn = F.s.horses.length ? C.worn.length : -1; return o;
  });
  assert.equal(r.stakes, 3); assert.ok(r.task && r.pick && r.begun && r.built, JSON.stringify(r)); assert.ok(r.crew >= 1, 'builders come'); assert.ok(r.ghost && r.ok && r.moving, JSON.stringify(r)); assert.ok(Math.hypot(r.at[0] - r.first[0], r.at[1] - r.first[1]) > 4);
});
test('teams change their way, rest and go back to work', async () => {
  const r = await run(async () => { put(17, -16.4); answers = ['teams', 'forest', '2', 'rest', null, null, null, null]; await act('שולחן התכנון'); await rest(200); const a = [C.s.way.forest, C.s.rest.includes('forest')]; put(17, -16.4); answers = ['teams', 'forest', 'rest', null, null, 'auto', null]; await act('שולחן התכנון'); await rest(200); const b = C.s.auto; C.s.auto = true; return { a, b, c: C.s.rest.length }; });
  assert.deepEqual(r.a, [2, true]); assert.equal(r.b, false); assert.equal(r.c, 0);
});
test('people work at their places with their tools', async () => {
  const r = await run(async () => { const g = fifthLaw, o = {}; g.setHour(11); for (const [id, x, z] of [['fishhut', -60, 26], ['joinery', 29, -19]]) { C.s.built[id] = [x, z, 1]; } C.sync(); kit.wait(.5); for (const id of ['fishhut', 'joinery']) { const a = C.s.built[id]; put(a[0] + 8, a[1] + 5); kit.wait(3); o[id] = C.near.filter(n => n.key.includes(id)).map(n => { const b = S.folk.get(n.key); return b.there && !!b.body.overlay?.w && !!C.tools.get(n.key)?.isEnabled(); }); } put(-55, -120); kit.wait(4); o.fish = C.near.filter(n => n.key.startsWith('~c:fish')).length; put(-44, -60); g.adv.front.cool = {}; let cart = false; for (let k = 0; k < 20 && !cart; k++) { C.s.who.potter = 'carters'; kit.wait(1); cart = !!S.folk.get('~c:cart') && C.barrow?.isEnabled(); } o.cart = cart; return o; });
  assert.ok(r.joinery.length && r.joinery.every(Boolean), JSON.stringify(r)); assert.ok(r.fish >= 2, JSON.stringify(r)); assert.ok(r.cart, JSON.stringify(r));
});
test('the harbour grows and three ships are built, berthed and sent out', async () => {
  const r = await run(async () => {
    const o = [], g = fifthLaw; for (const [k, a] of [['store', [14, 40, 0]], ['quay', [-53.4, -177, Math.PI / 2]], ['slip', [-62.4, -153, Math.PI / 2]], ['quay2', [18.6, -146, -Math.PI / 2]]]) C.s.built[k] = a; C.sync(); for (const id of ['row', 'cargo', 'great']) { C.s.stock = { wood: 80, food: 0, cloth: 80 }; put(-67, -153); answers = ['ships', '+', null, null]; await C.plan(); const lay = C.s.ships.at(-1)?.state; const s = C.s.ships.at(-1); put(-56, -140); C.s.auto = false; F.grow(s.left + 30 > 23 ? s.left + 30 : 23); kit.wait(2); g.setHour(11); const slide = C.fleet.boats.get(id).go?.k; kit.wait(30); const m = C.fleet.boats.get(id).m.position; o.push({ id, lay, slide, home: s.state, x: +m.x.toFixed(0), z: +m.z.toFixed(0), rest: !C.fleet.boats.get(id).go }); }
    const deck = g.world.col.ground(-42, -177, 12, 1), wl = C.wl; answers = ['wood']; await C.fleet.send('cargo'); kit.wait(33); const gone = !C.fleet.boats.get('cargo').m.isVisible, w = C.s.stock.wood = 10; F.grow(23); F.grow(23); F.grow(5); kit.wait(2); const back = C.fleet.boats.get('cargo').go?.k; kit.wait(36); return { o, deck: deck - wl, gone, back, more: C.s.stock.wood - w, home: C.s.ships[1].state };
  });
  for (const q of r.o) { assert.equal(q.lay, 'build', JSON.stringify(r)); assert.equal(q.home, 'home'); assert.ok(q.rest, JSON.stringify(r.o)); } assert.deepEqual([r.o[1].x, r.o[1].z, r.o[2].x, r.o[2].z], [-33, -177, -3, -146]); assert.ok(Math.abs(r.deck - .6) < .1, 'the new quay carries people'); assert.ok(r.gone && r.back === 'in' && r.more > 5 && r.home === 'home', JSON.stringify(r));
});
test('the deep mine: crew, passage, goals, cart', async () => {
  const r = await run(async () => {
    const g = fifthLaw, M = S.mine, o = {}, P = g.player; g.setHour(11); S.s.mine.depth = 2; S.s.mine.ore = [60, 60, 60, 60, 60, 60]; await M.enter(); kit.wait(.5); o.crew = M.crew.length; const go = (x, z) => { P.teleport(P.pos.clone().set(1200 + x, g.world.col.ground(1200 + x, -1200 + z, 408, 40) + .05, -1200 + z)); kit.wait(.4); return +(P.pos.y - 400).toFixed(1); };
    // the last gate of the old hall is walked up to and opened
    go(0, -28.6); g.cam.yaw = P.yaw = Math.PI; kit.until(t => { kit.face(1200, -1300); kit.keys('KeyW'); return t > 3; }, 4); kit.keys(); o.stop = +(P.pos.z + 1200).toFixed(1); o.open = await act('לפנות'); kit.wait(1); go(0, -28.6); kit.until(t => { kit.face(1200, -1300); kit.keys('KeyW'); return t > 8; }, 9); kit.keys(); o.walk = [+(P.pos.z + 1200).toFixed(1), +(P.pos.y - 400).toFixed(1)]; for (const z of [-55, -75.5]) { go(1.5, z); S.s.mine.ore = [60, 60, 60, 60, 60, 60]; await act('לפנות'); } o.depth = S.s.mine.depth; o.low = go(3, -86);
    // every goal, from its own place
    const GO = (await import('/src/data/settle.ts')).GOALS; for (const q of GO) for (let i = 0; i < q.stages.length; i++) { S.s.mine.ore = [60, 60, 60, 60, 60, 60]; go(q.at[0], q.at[1] + (q.id === 'heart' ? 2.6 : 1.6)); answers = ['go']; await act(((await import('/src/localization/he.ts')).HE.goal)[q.id].name); } o.goals = { ...S.s.mine.goals };
    go(1.5, -35); await act('קרונית'); o.st = P.state; kit.wait(16); o.ride = [P.state, +(P.pos.z + 1200).toFixed(1), +(P.pos.y - 400).toFixed(1)]; o.vein = 0; const V = (await import('/src/data/settle.ts')).VEINS, k = V.findIndex(v => v[2] === 5); S.s.mine.dug = {}; S.s.mine.ore[5] = 0; go(V[k][0] - Math.sign(V[k][0]) * 2, V[k][1]); await act('לחצוב'); kit.wait(4); o.vein = S.s.mine.ore[5]; o.men = M.crew.length; await M.leave?.(); return o;
  });
  assert.ok(r.crew >= 4, JSON.stringify(r)); assert.ok(r.stop > -31, JSON.stringify(r)); assert.ok(r.walk[0] < -38 && r.walk[1] < -2, JSON.stringify(r)); assert.equal(r.depth, 5, JSON.stringify(r)); assert.equal(r.low, -19); assert.deepEqual(r.goals, { tools: 1, rails: 1, fossil: 4, lamps: 1, well: 1, heart: 2 }); assert.equal(r.st, 'carried'); assert.ok(r.ride[0] === 'foot' && r.ride[1] < -84 && r.ride[2] < -18, JSON.stringify(r)); assert.ok(r.vein > 0, JSON.stringify(r)); assert.ok(r.men >= 7);
});
test('bows shoot on foot and from the saddle', async () => {
  const r = await run(async () => {
    const g = fifthLaw, J = g.adv.j.s, P = g.player, o = {}; if (S.mine.inside) S.mine.drop(); J.shards = 500; g.setHour(11); put(-140, 40); answers = ['bow_ash', 'bow_horse', 'hb_royal', null]; await g.adv.shop('smith'); o.own = ['bow_ash', 'bow_horse', 'hb_royal'].every(x => J.own.includes(x)); o.tack = J.on.tack; g.adv.wear('bow_ash'); const b = C.range.butts[4], a = b.m.rotation.y; put(b.at.x + Math.sin(a) * 14, b.at.z + Math.cos(a) * 14); g.cam.yaw = P.yaw = a + Math.PI; const s = J.shards; g.adv.strike(); kit.wait(1.2); o.paid = J.shards - s; o.stuck = C.range.arrows.some(q => q.t > 5);
    if (!F.s.horses.length) { F.s.horses = [{ coat: 0, name: 0, care: 0 }]; F.horses.sync(); C.groom(); } o.worn = C.worn.length; g.adv.wear('bow_horse'); const m = F.horses.mine[0]; m.a.place(-190, 14, -1.57); put(-189, 13.4); F.horses.mount(m); kit.wait(1.4); const q = C.range.butts[1].at; g.cam.yaw = Math.atan2(q.x - P.pos.x, q.z - P.pos.z); kit.wait(.1); const n = J.shards; g.adv.strike(); kit.wait(1); o.ride = [P.state, J.shards - n]; F.horses.dismount(); kit.wait(.5); return o;
  });
  assert.ok(r.own && r.tack === 'hb_royal' && r.worn >= 1, JSON.stringify(r)); assert.ok(r.paid >= 2 && r.stuck, JSON.stringify(r)); assert.ok(r.ride[0] === 'carried' && r.ride[1] >= 2, JSON.stringify(r));
});
test('garden goods are bought, placed, moved and stored', async () => {
  const r = await run(async () => { const g = fifthLaw, J = g.adv.j.s; J.shards = 500; put(-60, 20); answers = ['gd_fountain']; await g.adv.shop('merchant'); const ghost = !!C.ghost; for (let k = 0; k < 40 && !C.ghost?.ok; k++) { g.cam.yaw += .3; kit.wait(.1); } const sp = F.special(); sp?.run(); await rest(20); const at = C.s.yard?.[0]?.at, n = C.yard.length, solid = !!at && g.world.col.resolve({ x: at[0], y: g.world.col.ground(at[0], at[1], 60, 0) + .2, z: at[1] }, .3, 1.7); answers = ['yard', 'gd_fountain', null]; await C.plan(); answers = ['dc_clock', null]; await g.adv.shop('merchant'); return { ghost, at, n, solid, after: C.s.yard[0].at, clock: J.decor.includes('dc_clock') }; });
  assert.ok(r.ghost && r.at && r.n === 1 && r.solid, JSON.stringify(r)); assert.equal(r.after, null); assert.ok(r.clock);
});
test('weeks pass alone without trouble, and everything survives a save', async () => {
  const r = await run(async () => { const g = fifthLaw; C.s.auto = true; const n0 = Object.keys(C.s.built).length; for (let d = 0; d < 16; d++) { F.s.day++; F.grow(24); kit.wait(.3); } const n = Object.keys(C.s.built).length - n0, s = JSON.parse(JSON.stringify(g.snapshot())), a = JSON.stringify(s.journey.front.crews); g.restore(s); const now = JSON.stringify(g.snapshot().journey.front.crews), same = now === a; kit.wait(2); const live = C.live.size; const old = JSON.parse(a); delete s.journey.front.crews; for (const k of ['crew', 'ore', 'part']) s.journey.front.settle.mine[k].length = 3; s.journey.front.settle.mine.depth = 2; delete s.journey.front.settle.mine.goals; const folk = s.journey.front.settle.folk.length; g.restore(s); kit.wait(1); return { n, same, dif: same ? '' : a + '\n' + now, live, old: !!old, folk: S.s.folk.length === folk, ore: S.s.mine.ore.length, fresh: Object.keys(C.s.built).length }; });
  assert.ok(r.n >= 3, JSON.stringify(r)); assert.ok(r.same, r.dif); assert.ok(r.live >= r.n); assert.ok(r.folk, 'an older save keeps its people'); assert.equal(r.ore, 6); assert.equal(r.fresh, 0);
});
test('nothing complained along the way', () => assert.deepEqual([...new Set(G.errors)], []));
