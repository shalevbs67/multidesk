import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import { ASKS } from '../data/ask';
import { TEAMS, TABLE } from '../data/crews';
import { BOARD, COURT, LOTS } from '../data/settle';
import { GREAT } from '../data/garden';
import { SITE } from '../data/dig';
import { POLES } from '../data/emblem';
import { YARD } from '../data/more';
import { LIFE } from '../data/life';
import { PLACES } from '../data/world';
import { type AskKind, type Entry, search } from '../quests/ask';
import { stands } from '../quests/settle';
import { heightAt } from '../world/layout';
import { V3 } from '../core/math';
import { t } from '../localization/he';
import { Overview } from '../works/overview';
import type { LiveItem } from '../ui/live';
import type { Row } from '../ui/ui';
import type { Task } from './settlement';
interface Known extends Entry { icon: string; say: string; at?: string; act?: string }
/** Who does the work of a team until it has a house and a leader. */
const UNTIL: Record<string, string> = { groom: 'tamer', train: 'tamer', hosts: 'manager', dock: 'marshal', store: 'porter', bees: 'gardener', forest: 'florist', fish: 'baker', yard: 'engineer', roads: 'scholar', feast: 'manager', mine: 'engineer' };
const KIND_ICON: Record<AskKind, string> = { where: 'map', how: 'act', why: 'quest', when: 'medal' };
/** Questions of the founder. Answers are short, true for this moment, and lead somewhere: a mark in the world or the right page. */
export class Asking {
  private text = ''; private view: Overview | null = null; private seen: { at: number; id: string; i: LiveItem | null } = { at: -1, id: '', i: null };
  constructor(private f: Frontier) {}
  private items() { return (this.view ??= new Overview(this.f.works)).items(); }
  /** One thing on the living map. Looked up twice a second at most: the list is long. */
  private live(id: string) { const n = performance.now(); if (this.seen.id !== id || n - this.seen.at > 500) this.seen = { at: n, id, i: this.items().find(x => x.id === id) ?? null }; return this.seen.i; }
  private get g() { return this.f.g; }
  private on(x: number, z: number) { return V3(x, (x > 1500 ? 0 : heightAt(x, z)) + 2.6, z); }
  /** Where something is right now, or null when it is not in the world. */
  spot(id: string): Vector3 | null {
    const f = this.f, g = this.g, i = id.indexOf(':'), k = i < 0 ? id : id.slice(0, i), v = id.slice(i + 1); if (k === 'npc') { const n = g.npcs.find(q => q.def.id === v); return n ? n.pos.add(V3(0, 2.3, 0)) : null; }
    if (k === 'place') { const p = PLACES.find(q => q.id === v); return p ? (p.y ? V3(p.x, p.y + 8, p.z) : this.on(p.x, p.z)) : null; } if (k === 'lot') return stands(f.settle.s, v) ? this.on(LOTS[v].x, LOTS[v].z) : null; if (k === 'made') { const q = f.crews.s.built[v]; return q ? this.on(q[0], q[1]) : null; }
    if (k === 'team') { const T = TEAMS.find(q => q.id === v)!, q = T.at ? f.crews.s.built[T.at] : null; return v === 'mine' ? this.spot('lot:mine') : q ? this.on(q[0], q[1]) : T.lead ? this.spot('npc:' + T.lead) : null; }
    if (k === 'live') { const q = this.live(v); return q ? this.on(q.x, q.z) : null; } if (k === 'work') return f.supply.works().find(w => w.id === v)?.at ?? null; if (k === 'ship') return f.ship.owned ? this.on(f.ship.pos.x, f.ship.pos.z) : null;
    const P: Record<string, [number, number]> = { table: [TABLE[0], TABLE[1]], board: [BOARD.x, BOARD.z], court: [COURT.x, COURT.z], carts: [YARD.x, YARD.z], port: [LIFE.jetty.x, LIFE.jetty.z], flag: [POLES.e.x, POLES.e.z], dig: [SITE.bed.x, SITE.bed.z], beds: [GREAT.x, GREAT.z] }, q = P[k]; return q ? this.on(...q) : null;
  }
  /** What is known now: written answers, and everything and everyone with a place in the world. */
  private known(): Known[] {
    const f = this.f, L: Known[] = ASKS.map(a => ({ ...a, icon: KIND_ICON[a.kind], q: t(`ask.say.${a.id}.q`), k: t(`ask.say.${a.id}.k`), say: t(`ask.say.${a.id}.a`) })), seen = new Set<string>(), where = (at: string, name: string, icon: string, k = '', say = '') => { if (seen.has(name)) return; seen.add(name); L.push({ id: 'at-' + at, kind: 'where', icon, q: t('ask.where', { name }), k, say, at }); };
    if (f.settle.open) for (const T of TEAMS) where('team:' + T.id, t('ask.team', { name: t(`crew.team.${T.id}`) }), T.icon, t(`ask.who.${T.id}`)); for (const n of this.g.npcs) if (n.pos.x < 1500 && n.pos.x > -420 && !n.def.quiet) where('npc:' + n.def.id, t(`npc.${n.def.id}.role`), 'robe', '');
    for (const i of this.items()) if (i.kind !== 'folk' && !i.id.startsWith('task:') && i.id !== 'you') where('live:' + i.id, i.name, i.icon, '', i.note); for (const p of PLACES) if (p.x < 2000) where('place:' + p.id, t('places.' + p.id), 'map'); if (f.settle.open) { where('table', t('crew.title'), 'plan'); where('board', t('settle.board'), 'quest'); for (const id of Object.keys(f.settle.s.lots)) if (!/^h\d/.test(id)) where('lot:' + id, t('lot.' + id), 'home'); for (const id of Object.keys(f.crews.s.built)) where('made:' + id, t('crew.project.' + id), 'home'); }
    return L;
  }
  /** The page with the line to write in. Returns true when it led the founder somewhere. */
  async open(): Promise<boolean> {
    const g = this.g, K = this.known(), W = { kinds: { where: t('ask.words.where'), how: t('ask.words.how'), why: t('ask.words.why'), when: t('ask.words.when') }, stop: t('ask.words.stop'), same: t('ask.words.same') }, row = (e: Known): Row => ({ id: e.id, icon: e.icon, name: e.q });
    for (; ;) {
      const id = await g.ui.search({ title: t('ask.title'), hint: t('ask.hint'), text: this.text, none: t('ask.none'), chips: (['where', 'how', 'why', 'when'] as const).map(k => ({ id: k, name: t('ask.kind.' + k) })), find: (text, kind) => { this.text = text; const P = kind ? K.filter(e => e.kind === kind) : K; return (text.trim() ? search(P, text, W) : kind ? P.slice(0, 60) : K.filter(e => ['orders', 'at-team:groom', 'sites', 'thirty', 'locked', 'market'].includes(e.id))).map(row); } }); if (!id) return false;
      const e = K.find(q => q.id === id)!, r = await this.answer(e); if (r) return true;
    }
  }
  private async answer(e: Known): Promise<boolean> {
    const g = this.g, own = e.at ? this.spot(e.at) : null, until = !own && e.at?.startsWith('team:') ? 'npc:' + UNTIL[e.at.slice(5)] : null, to = until ?? e.at, act = e.act ?? (until ? 'plan' : undefined), p = to ? this.spot(to) : null, me = g.adv.outside(g.player.pos), d = p ? Math.round(Math.hypot(p.x - me.x, p.z - me.z)) : 0, away = e.at && !own ? this.missing(e.at) + (until && p ? ' ' + t('ask.until', { who: t(`npc.${until.slice(4)}.role`) }) : '') : '', say = [e.say, e.kind === 'where' && p ? t('ask.dist', { n: d }) : '', away].filter(Boolean).join('. ').replace(/\.\. /g, '. '), id = await g.ui.choose(e.q, say, [...(p ? [{ id: 'mark', icon: 'flag', name: t('ask.mark'), desc: t('ask.markDo') }] : []), ...(act && (this.f.settle.open || !['plan', 'land', 'orders', 'craft'].includes(act)) ? [{ id: 'act', icon: KIND_ICON.how, name: t('ask.act.' + act) }] : [])], t('ask.more')); if (!id) return false;
    if (id === 'mark') { this.f.agenda.track = 'find:' + to; g.audio.play('chime'); g.ui.quest(g.log, true); g.adv.guide(); return true; } this.run(act!); return true;
  }
  /** Not here now: when it will be. */
  private missing(at: string) { const [k, v] = at.split(':'); if (!this.f.settle.open) return t('ask.later.flight'); if (k === 'team') { const T = TEAMS.find(q => q.id === v)!; return v === 'mine' ? t('ask.later.mine') : t('ask.later.house', { name: t('crew.project.' + T.at) }); } return v === 'mine' ? t('ask.later.mine') : k === 'ship' ? t('ask.later.ship') : ''; }
  private run(a: string) { const g = this.g; if (a === 'plan') void this.f.crews.plan(); else if (a === 'land') void this.f.land.menu(); else if (a === 'orders') void this.f.crews.menuAt(() => this.f.supply.menu()); else if (a === 'items' || a === 'saves' || a === 'settings') g.ui.open(a); else if (a === 'craft') g.act('weave'); else if (a === 'home') g.act('summon'); else if (a === 'pocket') g.act('pocket'); }
  /** The name of what is marked, taken from the same list. */
  task(at: string): Task | null { const p = this.spot(at); if (!p) return null; const [k, v] = [at.split(':')[0], at.slice(at.indexOf(':') + 1)], name = k === 'npc' ? t(`npc.${v}.role`) : k === 'place' ? t('places.' + v) : k === 'lot' ? t('lot.' + v) : k === 'made' ? t('crew.project.' + v) : k === 'team' ? t('ask.team', { name: t(`crew.team.${v}`) }) : k === 'work' ? t(`supply.work.${v}.name`) : k === 'live' ? this.live(v)!.name : k === 'table' ? t('crew.title') : k === 'board' ? t('settle.board') : t('ask.thing.' + k); const me = this.g.player.pos; return { id: 'find:' + at, title: name, text: t('ask.far', { n: Math.round(Math.hypot(p.x - me.x, p.z - me.z) / 5) * 5 }), n: 0, of: 1, at: p }; }
}
