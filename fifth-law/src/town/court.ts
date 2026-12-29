import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Add, Goals, Settlement, Task } from './settlement';
import { type Case, CASES, COURT, type Side, type Stranger, type Verdict } from '../data/settle';
import { canJoin, canJudge, judge, nextCase, stands } from '../quests/settle';
import type { Npc } from '../characters/npc';
import type { Side as Quest } from '../data/content';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { V3 } from '../core/math';
import { lines, t } from '../localization/he';
import type { Row } from '../ui/ui';
import { ACT } from './folk';
const CROWD = ['student', 'villager_b', 'porter', 'florist', 'storyteller'];
/** Two strangers, two stories and a crowd. The founder asks, looks for proof, and decides. */
export class Court {
  private mob: Npc[] = []; private cheer = 0; private busy = false;
  constructor(private c: Settlement) {}
  reset() { this.leave(); this.cheer = 0; this.busy = false; }
  private leave() { for (const n of this.mob) { n.post = null; if (n.body.overlay) n.body.overlay = { ...n.body.overlay, w: 0, rate: 5 }; } this.mob = []; this.c.folk.free('case-a'); this.c.folk.free('case-b'); }
  private get now(): Case | null { return CASES.find(x => x.id === this.c.s.trial?.id) ?? null; }
  /** Someone from an earlier case, as "case-side". */
  party(id: string): Stranger | null { const [a, b] = id.split('-'), c = CASES.find(x => x.id === a); return c && (b === 'a' || b === 'b') ? { ...c[b], id } : null; }
  goals(): Goals[] { const c = this.now, T = this.c.s.trial; if (!c || !T || !canJudge(this.c.s)) return []; return c.ev.map((e, i) => ({ q: { id: '~ev.' + c.id } as unknown as Quest, left: T.found.includes(i) ? [] : [{ p: e.at as number[], i }], mesh: e.mesh, pack: e.mesh === 'page' ? undefined : this.c.pack })); }
  find(i: number) { const c = this.now, T = this.c.s.trial, g = this.c.g; if (!c || !T || T.found.includes(i)) return; T.found.push(i); g.adv.say(t(`case.${c.id}.ev${i}`), t(`case.${c.id}.ev${i}note`), 'chime'); if (T.found.length === 3) g.ui.toast(t('court.all')); void g.saveTo('auto', true); }
  task(ev: Vector3 | null): Task | null { const c = this.now, T = this.c.s.trial; if (!c || !T) return null; const heard = canJudge(this.c.s), all = T.found.length === 3; return { id: 'trial', title: t(`case.${c.id}.title`), text: t(!heard ? 'court.hear' : !all ? 'court.seek' : T.cracked ? 'court.decide' : 'court.press'), n: T.found.length, of: 3, at: heard && !all && ev ? ev : V3(COURT.x, 13, COURT.z) }; }
  offers(p: Vector3, add: Add) {
    const c = this.now, T = this.c.s.trial, C = this.c; if (this.busy) return; const L = C.s.loser; if (!c && L && C.folk.get('loser')) { const n = C.folk.get('loser')!, d = Math.hypot(p.x - n.pos.x, p.z - n.pos.z); if (d < 3) add(d * .4, t('prompt.talk', { name: t(`case.${L.id}.${L.side}`) }), () => void this.returned(n)); } if (!c || !T) return;
    for (const k of ['a', 'b'] as Side[]) { const n = C.folk.get('case-' + k); if (!n || !n.out) continue; const d = Math.hypot(p.x - n.pos.x, p.z - n.pos.z); if (d < 2.9) add(d * .3 - .4, t('prompt.talk', { name: t(`case.${c.id}.${k}`) }), () => void this.ask(k)); }
    if (canJudge(C.s) && Math.hypot(p.x - COURT.x, p.z - COURT.z + 1.9) < 1.5) add(-.6, t('court.verdict'), () => void this.decide()); for (const id of c.saw) { const n = C.g.npcs.find(x => x.def.id === id); if (!n || T.heard.includes(id) || !T.heard.length) continue; const d = Math.hypot(p.x - n.pos.x, p.z - n.pos.z); if (d < 3.2) add(d - 1, t('court.witness', { name: t(`npc.${id}.role`) }), () => void this.witness(n)); }
  }
  private async witness(n: Npc) { const c = this.now!, T = this.c.s.trial!; this.busy = true; try { await this.c.chat(n, t(`npc.${n.def.id}.role`), lines(`case.${c.id}.saw${c.saw.indexOf(n.def.id)}`)); T.heard.push(n.def.id); this.c.g.ui.toast(t('court.noted')); } finally { this.busy = false; } }
  /** First the story; later any finding can be laid before either of them. */
  private async ask(k: Side) {
    const C = this.c, c = this.now!, T = C.s.trial!, n = C.folk.get('case-' + k)!, name = t(`case.${c.id}.${k}`), key = `case.${c.id}`; this.busy = true; try {
      if (!T.heard.includes(k)) { await C.chat(n, name, lines(`${key}.${k}Says`)); T.heard.push(k); C.track = 'trial'; if (canJudge(C.s)) { C.g.adv.syncSides(); C.g.adv.say(t(`${key}.title`), t('court.seek'), 'chime'); } return; }
      if (!T.found.length) { await C.chat(n, name, [t(T.cracked && c.crack.who === k ? 'court.sorry' : 'court.nothing')]); return; } const R: Row[] = T.found.map(i => ({ id: String(i), icon: 'quest', name: t(`${key}.ev${i}`), desc: t(`${key}.ev${i}note`) })), id = await C.g.ui.choose(t('court.show', { name }), t('court.showSub'), R); if (id === null) return; const i = +id, hit = c.crack.who === k && c.crack.ev === i;
      if (hit && !T.cracked) { T.cracked = true; C.g.audio.play('drum'); C.g.cam.shake(.25); for (const m of this.mob) m.body.overlay = { pose: ACT.think(1), w: 1, rate: 9 }; C.sparks(n.pos.add(V3(0, 2, 0)), [2.2, 1.6, .6], 26, 1.4); await C.chat(n, name, lines(`${key}.crack`), 1); C.g.adv.say(t('court.cracked'), t('court.crackedSub'), 'chime'); void C.g.saveTo('auto', true); } else await C.chat(n, name, [t(hit ? 'court.sorry' : c.crack.who === k ? 'court.shrugs' : 'court.agrees')]);
    } finally { this.busy = false; }
  }
  private async decide() {
    const C = this.c, c = this.now!, T = C.s.trial!, key = `case.${c.id}`, join = canJoin(C.s); this.busy = true; try {
      const id = await C.g.ui.choose(t('court.verdict'), t('court.verdictSub', { n: T.found.length }), [{ id: 'a', icon: 'guard', name: t('court.for', { name: t(key + '.a') }), desc: t(key + '.forA') }, { id: 'b', icon: 'guard', name: t('court.for', { name: t(key + '.b') }), desc: t(key + '.forB') }, { id: 'c', icon: 'weave', name: t('court.join'), desc: t(join ? key + '.forC' : 'court.joinLocked'), off: !join }]) as Verdict | null; if (!id) return;
      const r = judge(C.s, id, C.day); if (!r) return; this.cheer = 6; if (C.track === 'trial') C.track = null; C.g.audio.play('gift'); C.g.adv.syncSides(); await C.g.ui.say(t(key + '.title'), [t(`${key}.end${id.toUpperCase()}`), t(id === 'c' ? 'court.both' : r.fair ? 'court.fair' : 'court.unsure')]); C.f.pay(r.pay); C.work(c.work); if (id !== 'b') C.welcome(c.id + '-a'); if (id !== 'a') C.welcome(c.id + '-b'); C.deed(3);
    } finally { this.busy = false; }
  }
  /** Whoever went away comes back with a surprise, and nobody stays outside the town. */
  private async returned(n: Npc) { const C = this.c, L = C.s.loser!, id = `${L.id}-${L.side}`; this.busy = true; try { await C.chat(n, t(`case.${L.id}.${L.side}`), lines(`case.${L.id}.back`)); C.s.loser = null; C.f.pay(20); C.gift('nectar'); C.welcome(id); C.folk.free('loser'); C.deed(1); } finally { this.busy = false; } }
  update(dt: number) {
    const C = this.c, s = C.s, g = C.g, near = C.near(COURT.x, COURT.z, 80), feast = !!C.f.town.feast, day = G.hour > 7.5 && G.hour < 19.5; if (!s.trial && !s.guest && !(s.loser && C.day >= s.loser.day) && !feast && day && stands(s, 'inn') && s.stage > 1 && C.day >= s.next.trial && near && this.cheer <= 0 && C.f.ready('case', 12)) { const c = nextCase(s); if (c) { s.trial = { id: c.id, heard: [], found: [], cracked: false }; g.audio.play('bell'); g.adv.say(t('court.news'), t(`case.${c.id}.title`), 'chime'); } }
    // a returning guest from an old case waits by the fountain
    const L = s.loser; if (L && C.day >= L.day && !s.trial && this.cheer <= 0 && near && !feast) { const q = C.folk.who('loser', { ...CASES.find(x => x.id === L.id)![L.side], id: 'loser' }, -5.4, 8.6, 2.6); if (q && !q.talking) g.world.fx.sprite(q.pos.x, q.pos.y + 2.35, q.pos.z, .42, [2.4, 1.8, .6], .95, Spr.Spark, 1); } else if (C.folk.get('loser')) C.folk.free('loser');
    const c = this.now; if (this.cheer > 0) { this.cheer -= dt; for (const [i, n] of this.mob.entries()) if (!n.talking) n.body.overlay = { pose: ACT.cheer(G.time, i), w: 1, rate: 9 }; if (this.cheer <= 0) this.leave(); return; } if (!c || feast || !near) { if (this.mob.length) this.leave(); return; }
    const T = s.trial!; for (const k of ['a', 'b'] as Side[]) { const x = COURT.x + (k === 'a' ? -1.35 : 1.35), face = k === 'a' ? Math.PI / 2 : -Math.PI / 2, n = C.folk.who('case-' + k, { ...c[k], id: c.id + k }, x, COURT.z, face); if (!n) continue; const broke = T.cracked && c.crack.who === k, close = C.near(COURT.x, COURT.z, 4); if (n.talking) { if (n.body.overlay && !broke) n.body.overlay = { ...n.body.overlay, w: 0, rate: 5 }; } else n.body.overlay = { pose: broke ? ACT.sulk() : ACT.argue(G.time * (close ? .7 : 1), k === 'a' ? 0 : 2.4), w: broke || !close ? 1 : .55, rate: 7 }; }
    if (!this.mob.length && day) { this.mob = CROWD.map(id => g.npcs.find(n => n.def.id === id)!).filter(n => n && !n.post); this.mob.forEach((n, i) => { const q = this.ring(i); C.bring(n, q); }); } this.mob.forEach((n, i) => { n.post = { ...this.ring(i), speed: 2.6 }; C.fetch(n, n.post, dt); if (n.there && !n.talking && n.body.overlay !== null && !n.body.overlay.w) n.body.overlay = null; if (n.there && !n.talking && i % 2) n.body.overlay = { pose: ACT.think(G.time + i), w: .8, rate: 4 }; });
    if (canJudge(s)) g.world.fx.sprite(COURT.x, 10.1, COURT.z - 1.9, 1.3, [2, 1.6, .7], .7, Spr.Ring, 1, G.time * .3, true);
  }
  private ring(i: number) { const a = -.95 + i * .47, r = 3.7, x = COURT.x + Math.sin(a) * r, z = COURT.z + .4 + Math.cos(a) * r; return { x, z, face: a + Math.PI }; }
}
