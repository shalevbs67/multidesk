import type { Frontier } from '../frontier';
import { type Agenda as State, decide, forget, newAgenda, type Own, OWN, OWN_MAX, type OwnKind, reached } from '../quests/agenda';
import { PLACES } from '../data/world';
import { BOARD, LOTS } from '../data/settle';
import { TABLE } from '../data/crews';
import type { RiseId } from '../data/rise';
import { stands } from '../quests/settle';
import { room } from '../quests/crews';
import { needCount } from '../data/content';
import { plots } from '../quests/land';
import { design } from '../data/land';
import { heightAt } from '../world/layout';
import { V3 } from '../core/math';
import { t } from '../localization/he';
import { Asking } from './ask';
import type { Row } from '../ui/ui';
import type { Task } from './settlement';
const LOW = 12, STONE_MAX = 60, KINDS = Object.keys(OWN) as OwnKind[], ICONS: Record<OwnKind, string> = { go: 'map', wood: 'leaf', stone: 'gem', light: 'shard', pieces: 'cube', fly: 'dragon', homes: 'home', calm: 'guard', fish: 'fish' }, FOR_TOWN: Record<string, string> = { wood: 'leaf', stone: 'gem', homes: 'home', plots: 'plan', table: 'hammer', board: 'quest' };
/** The line at the top of the screen and the list behind it: what the story asks, what would help the town now, and what the founder has decided alone. */
export class Agenda {
  private wait = 0; private open_ = false;
  ask: Asking;
  constructor(private f: Frontier) { this.ask = new Asking(f); }
  get s(): State { return this.f.s.agenda ??= newAgenda(); } private get g() { return this.f.g; }
  private at(x: number, z: number, up = 2.8) { return V3(x, heightAt(x, z) + up, z); }
  // ---------------------------------------------------------------- counting
  private homes() { const s = this.f.settle.s, L = this.f.s.land; return Object.keys(s.lots).filter(k => /^h\d/.test(k) && stands(s, k)).length + (L?.areas.flatMap(a => a.lots).filter(h => h && !h.left && design(h.k).flats).length ?? 0); }
  private have(k: OwnKind): number { const f = this.f, J = this.g.adv.j.s; return k === 'wood' ? Math.floor(f.crews.s.stock.wood) : k === 'stone' ? Math.floor(f.settle.s.mine.ore[0]) : k === 'light' ? J.shards : k === 'pieces' ? f.s.craft?.p.length ?? 0 : k === 'fly' ? Math.round(this.g.flown) : k === 'homes' ? this.homes() : k === 'calm' ? J.calmed : k === 'fish' ? Object.keys(f.s.fish).length : 0; }
  private top(k: OwnKind) { return k === 'wood' ? room(this.f.crews.s) : k === 'stone' ? STONE_MAX : Infinity; }
  private now(o: Own) { if (o.k !== 'go') return this.have(o.k); const p = PLACES.find(q => q.id === o.p), at = this.g.player.pos; return !p || (Math.hypot(at.x - p.x, at.z - p.z) < Math.min(p.r, 20) && (!p.y || at.y > p.y)) ? 1 : 0; }
  // ---------------------------------------------------------------- lists
  /** Things nobody asked for, but the town would be glad of. */
  private helpful(): Task[] {
    const f = this.f, C = f.settle; if (!C.open) return []; const o: Task[] = [], add = (id: string, at: Task['at'], n = 0, of = 1) => o.push({ id: 'help:' + id, title: t(`agenda.help.${id}.name`), text: t(`agenda.help.${id}.do`), n, of, at }), wood = this.have('wood'), stone = this.have('stone'), L = f.s.land, home = Object.values(f.s.visits?.homes ?? {});
    if (wood < LOW) add('wood', this.at(TABLE[0], TABLE[1]), wood, LOW); if (stone < LOW && stands(C.s, 'mine')) add('stone', this.at(LOTS.mine.x, LOTS.mine.z), stone, LOW); if (new Set(home).size < home.length) add('homes', this.at(TABLE[0], TABLE[1])); const a = L?.areas.find(q => q.state === 'ready' && plots(L, q).length); if (a) add('plots', this.at(a.x, a.z)); if (!f.crews.s.work && !L?.todo.length) add('table', this.at(TABLE[0], TABLE[1])); if (!C.s.job) add('board', this.at(BOARD.x, BOARD.z)); return o;
  }
  private own(): Task[] { return this.s.own.map(o => { const n = this.now(o), p = o.k === 'go' ? PLACES.find(q => q.id === o.p)! : null, m = o.k === 'stone' && stands(this.f.settle.s, 'mine') ? this.at(LOTS.mine.x, LOTS.mine.z) : o.k === 'homes' ? this.at(TABLE[0], TABLE[1]) : null; return { id: 'own:' + o.id, title: p ? t('agenda.goTo', { place: t('places.' + p.id) }) : t(`agenda.own.${o.k}.name`), text: p ? t('agenda.own.go.do') : t(`agenda.own.${o.k}.goal`, { n: o.k === 'fly' ? Math.max(0, Math.round((o.to - n) / 10) * 10) : o.to }), n: o.k === 'go' ? 0 : Math.max(0, Math.min(10, Math.floor((n - o.from) / (o.to - o.from) * 10))), of: o.k === 'go' || o.to - o.from === 1 ? 1 : 10, at: p ? (p.y ? V3(p.x, p.y + 8, p.z) : this.at(p.x, p.z)) : m }; }); }
  private sides(): Task[] { const J = this.g.adv.j; return J.active().map(s => { const n = J.need(s); return { id: 'side:' + s.id, title: t(`side.${s.id}.title`), text: t(`side.${s.id}.todo`), n: J.s.side[s.id].hits.length, of: n ? needCount(n) : 1, at: this.g.adv.goalSide(s) }; }); }
  private find(id: string): Task | null { const [k] = id.split(':'); if (k === 'find') return this.ask.task(id.slice(5)); if (k === 'crew') { const n = id.slice(5), [x, z] = this.f.crews.watch.spot(n), p = this.g.player.pos; if (Math.hypot(p.x - x, p.z - z) < 7) { this.track = null; return null; } return { id, title: t('crew.team.' + n), text: t('watch.seeDo'), n: 0, of: 1, at: this.at(x, z) }; } if (k === 'land') { const [x, z] = this.f.rise.town(id.slice(5) as RiseId), p = this.g.player.pos; if (Math.hypot(p.x - x, p.z - z) < 12) { this.track = null; return null; } return { id, title: t(`regions.${id.slice(5)}.town`), text: t('rise.go'), n: 0, of: 1, at: this.at(x, z) }; } return (k === 'own' ? this.own() : k === 'side' ? this.sides() : k === 'help' ? this.helpful() : this.f.settle.tasks()).find(x => x.id === id) ?? null; }
  get track() { return this.s.track; } set track(id: string | null) { this.s.track = id; }
  /** The task the founder is on, or null while the story leads. */
  get task(): Task | null { return this.s.track ? this.find(this.s.track) : null; }
  // ---------------------------------------------------------------- the window
  async open() {
    const g = this.g; if (this.open_ || g.busy || g.ui.talking || g.ui.modal) return; this.open_ = true;
    try {
      for (; ;) {
        const S = this.s, cur = this.task, q = g.log.step, row = (x: Task, icon: string, head?: string): Row => ({ id: x.id, icon, name: x.title, desc: x.text, head, tag: x.id === cur?.id ? t('agenda.now') : x.of > 1 ? `${x.n}/${x.of}` : '', on: x.id === cur?.id }), first = <T,>(L: T[], f: (x: T, h: boolean) => Row) => L.map((x, i) => f(x, !i));
        const story: Row[] = [...(q ? [{ id: 'story', icon: 'emblem', name: t(`quest.${q.id}.title`), desc: t(`quest.${q.id}.body`), tag: cur ? '' : t('agenda.now'), on: !cur, head: t('agenda.story') }] : []), ...this.sides().map((x, i) => row(x, 'call', !q && !i ? t('agenda.story') : undefined))], town = [...this.f.settle.tasks().map(x => ({ x, i: 'quest' })), ...this.helpful().map(x => ({ x, i: FOR_TOWN[x.id.slice(5)] }))], own = this.own();
        const rows: Row[] = [{ id: 'ask', icon: 'search', name: t('ask.title'), desc: t('ask.sub'), wide: true }, ...(g.goal() ? [{ id: 'way', icon: 'flag', name: t('agenda.way'), desc: cur?.title ?? (q ? t(`quest.${q.id}.title`) : '') }] : []), ...first(town, (x, h) => row(x.x, x.i, h ? t('agenda.town') : undefined)), ...(town.length ? [] : [{ id: 'locked', icon: 'quest', name: t('agenda.locked'), desc: t('agenda.lockedDo'), off: true, head: t('agenda.town') }]), ...first(own, (x, h) => row(x, ICONS[S.own.find(o => 'own:' + o.id === x.id)!.k], h ? t('agenda.mine') : undefined)), { id: 'new', icon: 'check', name: t('agenda.fresh'), desc: t(S.own.length < OWN_MAX ? 'agenda.freshDo' : 'agenda.full'), off: S.own.length >= OWN_MAX, head: own.length ? undefined : t('agenda.mine') }, ...(own.length ? [{ id: 'drop', icon: 'close', name: t('agenda.drop') }] : []), ...story];
        const id = await g.ui.choose(t('agenda.title'), cur ? t('agenda.sub', { name: cur.title }) : q ? t('agenda.sub', { name: t(`quest.${q.id}.title`) }) : t('agenda.none'), rows); if (!id) return;
        if (id === 'ask') { if (await this.ask.open()) return; continue; } if (id === 'way') { g.adv.guide(); return; } if (id === 'new') { if (await this.fresh()) return; continue; } if (id === 'drop') { const k = await g.ui.choose(t('agenda.drop'), t('agenda.dropSub'), own.map(x => ({ id: x.id, icon: 'close', name: x.title, desc: x.text })), t('crew.back')); if (k) { forget(S, +k.slice(4)); g.ui.quest(g.log); } continue; }
        S.track = id === 'story' ? null : id; g.audio.play('ui'); g.ui.quest(g.log, true); g.adv.guide(); void g.saveTo('auto', true); return;
      }
    } finally { this.open_ = false; }
  }
  /** A task only the founder decides on. */
  private async fresh(): Promise<boolean> {
    const g = this.g, S = this.s, past = this.f.settle.open, k = await g.ui.choose(t('agenda.fresh'), t('agenda.freshSub'), KINDS.filter(q => past || ['go', 'light', 'fish'].includes(q)).map(q => { const has = q !== 'go' && S.own.some(o => o.k === q), full = this.have(q) >= this.top(q); return { id: q, icon: ICONS[q], name: t(`agenda.own.${q}.name`), desc: full ? t('agenda.stocked') : t(`agenda.own.${q}.do`), off: has || full, tag: has ? t('agenda.has') : '' }; }), t('crew.back')) as OwnKind | null; if (!k) return false; let p: string | undefined;
    if (k === 'go') { const at = g.player.pos; p = await g.ui.choose(t('agenda.own.go.name'), t('agenda.own.go.do'), PLACES.filter(q => q.x < 2000 && (past || q.x > -420) && Math.hypot(q.x - at.x, q.z - at.z) > q.r && !S.own.some(o => o.p === q.id)).map(q => ({ id: q.id, icon: 'map', name: t('places.' + q.id), desc: t('crew.far', { n: Math.round(Math.hypot(q.x - at.x, q.z - at.z)) }) })), t('crew.back')) ?? undefined; if (!p) return false; }
    const o = decide(S, k, this.have(k), this.top(k), p); if (!o) return false; g.audio.play('chime'); g.ui.quest(g.log, true); g.ui.toast(this.task!.title, t('agenda.set')); g.adv.guide(); void g.saveTo('auto', true); return true;
  }
  update(dt: number) {
    if ((this.wait -= dt) > 0) return; this.wait = .7; if (this.s.track?.startsWith('find:')) { const p = this.ask.spot(this.s.track.slice(5)), me = this.g.player.pos; if (!p || Math.hypot(p.x - me.x, p.z - me.z) < 5) { const name = this.task?.title; this.s.track = null; this.g.ui.quest(this.g.log); if (p && name) { this.g.audio.play('chime'); this.g.ui.toast(name, t('ask.here')); } } } if (!this.s.own.length) return; const S = this.s, T = new Map(this.own().map(x => [x.id, x])), r = reached(S, o => this.now(o), this.f.s.day); if (!r.done.length) return; const g = this.g; for (const o of r.done) g.adv.say(T.get('own:' + o.id)!.title, t('agenda.done'), 'gift'); if (r.thanks) { this.f.pay(6); if (this.f.settle.open) this.f.settle.deed(1); } this.f.hearts(g.player.pos.add(V3(0, 1.4, 0)), 24, [2.2, 1.8, .7]); g.ui.quest(g.log); void g.saveTo('auto', true);
  }
}
