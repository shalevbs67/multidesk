import { describe, expect, it } from 'vitest';
import { decide, forget, newAgenda, OWN_MAX, reached, validAgenda } from '../../src/quests/agenda';
import { type Entry, root, search, type Words } from '../../src/quests/ask';
import { ASKS } from '../../src/data/ask';
import { TEAMS } from '../../src/data/crews';
import { HE, t } from '../../src/localization/he';
import { ICON } from '../../src/ui/icons';
const W: Words = { kinds: HE.ask.words as unknown as Words['kinds'], stop: HE.ask.words.stop, same: HE.ask.words.same };
const L: Entry[] = [...ASKS.map(a => ({ id: a.id, kind: a.kind, q: t(`ask.say.${a.id}.q`), k: t(`ask.say.${a.id}.k`) })), ...TEAMS.map(T => ({ id: 'team:' + T.id, kind: 'where' as const, q: t('ask.where', { name: t('ask.team', { name: t(`crew.team.${T.id}`) }) }), k: t(`ask.who.${T.id}`) })), ...Object.keys(HE.npc).map(k => ({ id: 'npc:' + k, kind: 'where' as const, q: t('ask.where', { name: t(`npc.${k}.role`) }) }))];
const first = (q: string) => search(L, q, W)[0]?.id;
describe('questions of the founder', () => {
  it('understands questions as people write them', () => {
    const Q: [string, string][] = [['איך שולחים עובדים להביא חומרים', 'orders'], ['איפה נמצא מטפלי הסוסים', 'team:groom'], ['איפה מטפל סוסים?', 'team:groom'], ['איפה הנפח', 'npc:smith'], ['נפח', 'npc:smith'], ['איך אני בונה בית של 30 דירות', 'thirty'], ['למה אנשים מצטופפים', 'share'], ['מתי יש שוק', 'market'], ['איך להשיג עץ', 'wood'], ['איך מזיזים בית', 'move'], ['למה הבניה תקועה', 'halt'], ['איך משנים בגדים', 'clothes'], ['איפה הכורים', 'team:mine'], ['איך קוראים לדרקון', 'call'], ['דיג', 'fish'], ['איך מכשירים קרקע', 'sites'], ['איפה האופה', 'npc:baker'], ['איך נותנים שמות לרחובות', 'names'], ['מתי יש חג', 'feast'], ['איך קושרים חבלים', 'rope']];
    const bad = Q.map(([q, id]) => [q, id, first(q)]).filter(([, a, b]) => a !== b); expect(bad).toEqual([]);
  });
  it('forgives one wrong letter, and says nothing about nonsense', () => { expect(first('איפה הנפךח')).toBe('npc:smith'); expect(search(L, 'קשקשתבנ', W)).toEqual([]); expect(search(L, 'איך', W).every(e => e.kind === 'how')).toBe(true); });
  it('takes the small letters off a word', () => { expect(root('הסוסימ')).toBe(root('סוס')); });
  it('has every word it needs', () => { for (const a of ASKS) for (const k of ['q', 'k', 'a'] as const) expect((HE.ask.say as any)[a.id][k].length).toBeGreaterThan(3); for (const a of ASKS) if (a.act) expect((HE.ask.act as any)[a.act]).toBeTruthy(); expect(Object.keys(HE.ask.say).sort()).toEqual(ASKS.map(a => a.id).sort()); expect(ICON.search).toBeTruthy(); });
});
describe('tasks of the founder', () => {
  it('keeps what was decided, and lets go when it is reached', () => {
    const a = newAgenda(), o = decide(a, 'wood', 4, 40)!; expect(o.to).toBe(14); expect(a.track).toBe('own:1'); expect(decide(a, 'wood', 4, 40)).toBeNull(); expect(decide(a, 'stone', 60, 60)).toBeNull(); expect(decide(a, 'go', 0)).toBeNull(); expect(decide(a, 'go', 0, 1, 'farm')).toBeTruthy(); expect(validAgenda(JSON.parse(JSON.stringify(a)))).toBe(true);
    const r = reached(a, q => (q.k === 'wood' ? 15 : 0), 3); expect(r.done.map(q => q.k)).toEqual(['wood']); expect(r.thanks).toBe(true); expect(a.own.length).toBe(1); decide(a, 'fly', 10); expect(reached(a, q => (q.k === 'fly' ? 1e9 : 0), 3).thanks).toBe(false); forget(a, a.own[0].id); expect(a.own).toEqual([]); expect(a.track).toBeNull();
    for (const p of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) decide(a, 'go', 0, 1, p); expect(a.own.length).toBe(OWN_MAX);
  });
  it('drops a damaged list', () => { for (const x of [null, {}, { track: 3, own: [], n: 1, day: 0 }, { track: null, own: [{ id: 0, k: 'nope', from: 0, to: 1 }], n: 2, day: 0 }, { track: null, own: [{ id: 0, k: 'go', from: 0, to: 1 }], n: 2, day: 0 }]) expect(validAgenda(x)).toBe(false); });
});
