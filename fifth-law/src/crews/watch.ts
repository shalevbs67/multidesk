import type { Crews } from './index';
import type { CrewCard, CrewView } from '../ui/watch';
import type { Row } from '../ui/ui';
import { type Give, project, TABLE, TEAMS, team, type Spot } from '../data/crews';
import { LOTS } from '../data/settle';
import { JOB_AT } from '../data/lands';
import { teamOf } from '../quests/crews';
import { type Duty, dispatch, duties, idle, lacks, type Village, wanted } from '../quests/duty';
import { crewNow, prosAt, prosNow, stands } from '../quests/settle';
import { feastOn, SITES } from '../data/frontier';
import { region } from '../works/overview';
import { SPOTS } from '../world/layout';
import { G } from '../rendering/globals';
import { t } from '../localization/he';
const LOOK: Record<string, string> = { wood: 'crew.wood', food: 'crew.food', cloth: 'crew.cloth', stone: 'crew.stone', shards: 'watch.shards', nectar: 'watch.nectar', lure: 'watch.lure' };
export const isDay = () => G.hour > 7.5 && G.hour < 18.5;
/** The founder's page of supervision: who works, where, what came out of it, who has nothing to do, and one touch to send them where they are missed. */
export class Watch {
  constructor(private c: Crews) {}
  private get f() { return this.c.f; } private get g() { return this.c.g; }
  /** The village as it is at this moment. */
  get village(): Village { const S = this.c.c.s, M = S.mine, L = this.f.s.land, stone = stands(S, 'mine'); return { folk: this.c.folk, stone: M.ore[0], horses: this.f.s.horses.length, land: !!L?.todo.length && !L.hold, feast: !!this.f.town.feast && !!feastOn(this.f.s.day, this.f.s.called), mine: stone ? { hands: crewNow(S) + prosNow(S), day: M.crew[0] * 12 + prosAt(S, this.c.wayOf('mine'))[0] * 6 } : null }; }
  private goods(g: Give) { return Object.entries(g).filter(([, n]) => n > 0).map(([k, n]) => t(LOOK[k], { n })).join(', '); }
  who(p: string) { return this.c.folk.includes(p) ? this.c.c.name(p) : t(`npc.${p}.role`); }
  /** Where a team is found during the day. */
  spot(id: string): [number, number] {
    const s = this.c.s, T = team(id), of = (q: Spot): [number, number] => [q[0], q[1]]; if (id === 'mine') return [LOTS.mine.x, LOTS.mine.z - 3]; if (id === 'build' && s.work?.begun && s.work.at) return of(s.work.at); if (T.at && s.built[T.at]) return of(s.built[T.at]); if (id === 'dock' || id === 'yard' || id === 'berth' || id === 'fish') return of(project('quay').fixed!); if (id === 'train' || id === 'groom') return [SITES.stable.x, SITES.stable.z];
    const n = T.lead ? this.g.npcs.find(x => x.def.id === T.lead) : null; if (n) return [n.pos.x, n.pos.z]; for (const p of this.c.folk) if (teamOf(s, p) === id) { const q = this.c.station(p); if (q) return of(q.at); } return [TABLE[0], TABLE[1]];
  }
  private line(d: Duty) { const of = d.of ? t(d.of in { row: 1, cargo: 1, great: 1 } ? `crew.ship.${d.of}` : `crew.project.${d.of}`) : ''; return t(`watch.why.${d.why}`, { n: d.n ?? 0, name: of }); }
  view(): CrewView | null {
    if (!this.c.open) return null; const v = this.village, s = this.c.s, L = duties(s, v), day = this.f.s.day, cards: CrewCard[] = L.map(d => { const [x, z] = this.spot(d.id), names = d.people.map(p => this.who(p)), fresh = d.last && day - d.last.d <= 1 ? this.goods(d.last.g) : '';
      return { id: d.id, icon: team(d.id).icon, name: t('crew.team.' + d.id), mood: d.mood, n: d.people.length + d.staff, line: this.line(d), who: [...names, ...(d.staff ? [t(d.id === 'mine' ? 'watch.miners' : 'watch.staff', { n: d.staff })] : [])].join(', '), place: d.mood === 'empty' || d.mood === 'rest' ? '' : t('live.at', { place: region(x, z) }), gives: d.mood === 'work' ? this.goods(d.gives) : '', last: fresh }; });
    const free = idle(L).length, best = wanted(s, v)[0], low = lacks(s, v)[0], sum: Give = {}; for (const d of L) if (d.last && day - d.last.d <= 1) for (const [k, n] of Object.entries(d.last.g)) sum[k as keyof Give] = (sum[k as keyof Give] ?? 0) + n; if (v.mine) sum.stone = (sum.stone ?? 0) + v.mine.day;
    const Z = this.f.far.s.beasts.map(b => ({ id: b.kind, icon: 'leaf', name: `${this.f.zoo.name(b.kind)}, ${t('live.beast.' + b.kind)}`, mood: b.job ? 'work' as const : 'free' as const, n: 0, line: this.f.zoo.about(b), who: '', place: b.job ? t('live.at', { place: region(JOB_AT[b.job][0], JOB_AT[b.job][1]) }) : t('live.at', { place: region(SPOTS.home[0], SPOTS.home[1]) }), gives: '', last: '' }));
    return { cards, beasts: Z, lands: this.f.rise.cards(), night: !isDay(), free, low: low.part < 1 ? t('watch.low', { name: t(`supply.good.${low.k}`) }) : t('watch.plenty'), to: best ? t('crew.team.' + best.id) : '', sum: this.goods(sum), stock: this.c.stock() };
  }
  /** What was touched on the page. */
  async act(what: string) {
    const [k, id] = what.split(':'); if (k === 'all') { this.send(); return; } if (k === 'beasts') { this.f.zoo.rouse(); return; } if (k === 'beast') { await this.f.zoo.menu(id as never); return; } if (k === 'land') { await this.f.rise.menu(id as never); return; } if (k === 'team') await this.page(id);
  }
  /** Everyone who is free goes where they are missed most. */
  private send() { const s = this.c.s, L = dispatch(s, this.village); this.g.audio.play(L.length ? 'chime' : 'deny'); if (!L.length) { this.g.ui.toast(t('watch.noone')); return; } const to = [...new Set(L.map(x => x.to))].map(x => t('crew.team.' + x)).join(', '); this.g.ui.toast(t(L.length === 1 ? 'watch.sent1' : 'watch.sent', { n: L.length, to })); this.c.moved(); }
  /** One team: help for it, its people to somewhere else, a look at them, and how they work. */
  private async page(id: string) {
    const g = this.g, s = this.c.s, d = duties(s, this.village).find(x => x.id === id); if (!d) return; const L: Row[] = [], rest = s.rest.includes(id);
    if (id === 'ideas' && d.why === 'choose') L.push({ id: 'choose', icon: 'quest', name: t('watch.choose'), on: true }); if (id === 'build' && s.work) L.push({ id: 'work', icon: 'act', name: t('crew.menu.work'), desc: this.line(d), on: d.mood === 'wait' }); if (d.why === 'building' && d.of) L.push({ id: 'choose', icon: 'home', name: t('watch.build', { name: t('crew.project.' + d.of) }), off: !!s.work });
    if (id !== 'mine') L.push({ id: 'help', icon: 'robe', name: t('watch.help'), desc: t('watch.helpDo') }); if (d.people.length) L.push({ id: 'move', icon: 'dash', name: t('watch.move'), desc: t('watch.moveDo') }); if (d.mood !== 'empty') L.push({ id: 'see', icon: 'map', name: t('watch.see'), desc: t('watch.seeDo') }); L.push({ id: 'way', icon: 'gear', name: t('watch.way'), desc: rest ? t('crew.resting') : t(`crew.way.${id}.${team(id).ways[this.c.wayOf(id)].id}`) });
    const k = await g.ui.choose(t('crew.team.' + id), this.line(d), L, t('crew.back')); if (!k) return; if (k === 'way') await this.c.team(id); else if (k === 'choose' || k === 'work') await this.c.menuAt(() => this.c.order()); else if (k === 'see') { this.c.c.track = 'crew:' + id; g.ui.toast(t('watch.go', { name: t('crew.team.' + id) })); g.adv.guide(); return; }
    else if (k === 'help') { const free = new Set(idle(duties(s, this.village))), all = [...TEAMS.flatMap(q => (q.lead ? [q.lead] : [])), ...this.c.folk].filter(p => teamOf(s, p) !== id).sort((a, b) => +free.has(b) - +free.has(a)), who = await g.ui.choose(t('watch.help'), t('crew.team.' + id), all.map((p, i) => ({ id: p, icon: 'robe', head: i === 0 && free.has(p) ? t('watch.mood.free') : !free.has(p) && (i === 0 || free.has(all[i - 1])) ? t('watch.busy') : undefined, name: this.who(p), desc: t('crew.inTeam', { team: t('crew.team.' + teamOf(s, p)) }), on: free.has(p) })), t('crew.back')); if (who) this.c.assign(who, id); }
    else if (k === 'move') { const who = d.people.length === 1 ? d.people[0] : await g.ui.choose(t('watch.move'), t('crew.team.' + id), d.people.map(p => ({ id: p, icon: 'robe', name: this.who(p) })), t('crew.back')); if (!who) return; const W = wanted(s, this.village).filter(w => w.id !== id), rest2 = TEAMS.filter(q => q.id !== 'mine' && q.id !== id && !W.some(w => w.id === q.id)), to = await g.ui.choose(this.who(who), t('watch.where'), [...W.map((w, i) => ({ id: w.id, icon: team(w.id).icon, head: i ? undefined : t('watch.needed'), name: t('crew.team.' + w.id), desc: t('watch.for.' + w.why), on: i < 3 })), ...rest2.map((q, i) => ({ id: q.id, icon: q.icon, head: i ? undefined : t('watch.others'), name: t('crew.team.' + q.id) }))], t('crew.back')); if (to) this.c.assign(who, to); }
  }
}
