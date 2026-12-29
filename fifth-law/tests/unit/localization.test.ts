import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SPELLS } from '../../src/data/spells';
import { KEEPERS, NPCS, PLACES, REGIONS } from '../../src/data/world';
import { allStrings, HE, lines, t } from '../../src/localization/he';
import { CHAPTER } from '../../src/quests/quests';
import { BUILDS, DAILY, DRAGON_SLOTS, HERO_SLOTS, ITEMS, PAIRS, POWERS, RACES, SIDES } from '../../src/data/content';
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : /\.(ts|css)$/.test(e.name) ? [join(d, e.name)] : [])), files = walk('src'), S = allStrings(), get = (k: string) => k.split('.').reduce((n: any, p) => n?.[p], HE);
describe('Hebrew text', () => {
  it('lives only in the dictionary', () => { for (const f of files) if (!f.endsWith('he.ts') && !f.includes('diagnostics')) expect(readFileSync(f, 'utf8').match(/[֐-׿]+/g) ?? [], f).toEqual([]); });
  it('has every key the code asks for', () => { const miss: string[] = []; for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/\bt\('([\w.]+)'/g)) if (!m[1].endsWith('.') && typeof get(m[1]) !== 'string') miss.push(m[1]); expect(miss).toEqual([]); });
  it('covers all data: people, places, regions, quests, spells', () => { const need = [...[...NPCS, ...KEEPERS].flatMap(n => [`npc.${n.id}.role`]), ...PLACES.map(p => 'places.' + p.id), ...REGIONS.map(r => `regions.${r.id}.name`), ...CHAPTER.flatMap(q => [`quest.${q.id}.title`, `quest.${q.id}.body`]), ...SPELLS.flatMap(s => [`spells.${s.id}.name`, `spells.${s.id}.desc`, 'family.' + s.family])]; expect(need.filter(k => typeof get(k) !== 'string')).toEqual([]); for (const n of NPCS) expect(lines(`talk.${n.id}.idle`).length, n.id).toBeGreaterThan(0); });
  it('names every treasure, race, power, building and request', () => { const need = [...ITEMS.map(i => 'item.' + i.id), ...[...HERO_SLOTS, ...DRAGON_SLOTS, 'decor'].map(s => 'slot.' + s), ...RACES.flatMap(r => [`race.${r.id}.name`, `race.${r.id}.desc`]), ...Object.values(POWERS).flat().map(p => 'power.' + p.id), ...BUILDS.flatMap(b => [`build.${b}.name`, `build.${b}.desc`]), ...DAILY.map(d => 'daily.' + d.id), ...PAIRS.flatMap(p => [`combo.${p.id}.name`, `combo.${p.id}.desc`]), ...SIDES.flatMap(s => [`side.${s.id}.title`, `side.${s.id}.todo`, `side.${s.id}.end`])]; expect(need.filter(k => typeof get(k) !== 'string')).toEqual([]); for (const s of SIDES) expect(lines(`side.${s.id}.ask`).length, s.id).toBeGreaterThan(0); });
  it('calls people by role only', () => { for (const [k, v] of Object.entries(HE.npc as Record<string, object>)) expect(Object.keys(v), k).toEqual(['role']); });
  it('is clean: no Latin leaks, stray spaces, doubled words or brackets', () => { for (const [k, s] of S) { if (k === 'titleLatin') continue; expect(s, k).toBe(s.trim()); expect(/ {2}|[()\[\]]|\.\.\./.test(s), k).toBe(false); expect(/(^| )([֐-׿]{2,}) \2( |$)/.test(s), k).toBe(false); if (!/^(settings|keys|error|diag|saves)/.test(k)) expect(s.replace(/\{\w+\}/g, '').match(/[A-Za-z]{2,}/), k + ': ' + s).toBeNull(); } });
  it('fills placeholders', () => expect(t('hud.meters', { n: 12 })).toContain('12'));
  it('respects the approved boundaries', () => { const all = S.map(s => s[1]).join('\n'); for (const w of ['הכלאה', 'הכלאת', 'קסם אפל', 'חושך', 'עייפות', 'סיבולת', 'מוזיקה', 'לרכוש', 'רכישה']) expect(all.includes(w), w).toBe(false); });
});
