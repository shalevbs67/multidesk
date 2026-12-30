import { type JourneyState, newJourney, validJourney } from '../quests/journey';
import { type QuestState, validQuest } from '../quests/quests';
export const SAVE_VERSION = 3, DB = 'the-fifth-law', STORE = 'slots';
export type Slot = 'auto' | 'manual' | 'backup';
export interface SaveData { version: number; at: number; played: number; pos: [number, number, number]; yaw: number; hour: number; quest: QuestState; lit: boolean[]; bloom: boolean[]; creature: { trust: number; flights: number; dist: number; pos: [number, number, number]; yaw: number }; safe: [number, number, number]; journey: JourneyState }
export interface Envelope { app: 'fifth-law'; sum: string; data: SaveData }
/** FNV-1a over canonical JSON: detects truncation and hand edits, it is not a security feature. */
export const checksum = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };
export const pack = (data: SaveData): Envelope => ({ app: 'fifth-law', sum: checksum(JSON.stringify(data)), data });
export class SaveError extends Error { constructor(public code: 'bad' | 'newer') { super(code); } }
const num = (v: any) => typeof v === 'number' && Number.isFinite(v), vec = (v: any) => Array.isArray(v) && v.length === 3 && v.every(num), flags = (v: any, n: number) => Array.isArray(v) && v.length === n && v.every(b => typeof b === 'boolean');
/** v1 (internal builds) stored no safe position and no flight distance. v2 had eight steps: the sky bells came in at 4, the flight grew from 5 to 14 rings and a second part follows. */
const MIGRATE: Record<number, (d: any) => any> = { 1: d => ({ ...d, version: 2, safe: d.pos, creature: { dist: 0, ...d.creature } }), 2: d => { const q = d.quest ?? {}; return { ...d, version: 3, quest: { step: q.step >= 4 ? q.step + 1 : q.step, hits: q.step === 6 ? [] : q.hits }, journey: { ...newJourney(), tips: q.step > 0 ? ['done'] : [] } }; } };
export function unpack(e: any): SaveData {
  if (!e || e.app !== 'fifth-law' || !e.data || typeof e.sum !== 'string') throw new SaveError('bad'); if (num(e.data.version) && e.data.version > SAVE_VERSION) throw new SaveError('newer'); if (checksum(JSON.stringify(e.data)) !== e.sum) throw new SaveError('bad');
  let d = e.data; while (d.version < SAVE_VERSION) { const m = MIGRATE[d.version]; if (!m) throw new SaveError('bad'); d = m(d); } const c = d.creature;
  if (!num(d.at) || !num(d.played) || !vec(d.pos) || !vec(d.safe) || !num(d.yaw) || !num(d.hour) || !validQuest(d.quest) || !flags(d.lit, 4) || !flags(d.bloom, 3) || !c || !num(c.trust) || !num(c.flights) || !num(c.dist) || !vec(c.pos) || !num(c.yaw) || !validJourney(d.journey)) throw new SaveError('bad'); return d;
}
const req = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export class SaveStore {
  private db: Promise<IDBDatabase> | null = null; /** used when IndexedDB is blocked, e.g. some private windows */ private mem = new Map<Slot, Envelope>(); volatile = false;
  private open() { return this.db ??= new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); }); }
  async raw(s: Slot): Promise<Envelope | undefined> { try { return await req((await this.open()).transaction(STORE).objectStore(STORE).get(s)); } catch { this.volatile = true; return this.mem.get(s); } }
  /** The previous valid save becomes the backup in the same transaction. */
  async write(s: Slot, d: SaveData): Promise<boolean> {
    const e = pack(d); try { const tx = (await this.open()).transaction(STORE, 'readwrite'), o = tx.objectStore(STORE), old = await req(o.get(s)); let ok = false; try { unpack(old); ok = true; } catch { /* nothing valid to keep */ } if (ok && s !== 'backup') o.put(old, 'backup'); o.put(e, s); await new Promise<void>((y, n) => { tx.oncomplete = () => y(); tx.onabort = tx.onerror = () => n(tx.error); }); return true; }
    catch { this.volatile = true; this.mem.set(s, e); return false; }
  }
  async read(s: Slot): Promise<SaveData | null> { const e = await this.raw(s); return e ? unpack(e) : null; }
  /** Newest valid save; falls back to the backup when the newest one is damaged. */
  async latest(): Promise<{ data: SaveData | null; recovered: boolean; newer: boolean }> { let best: SaveData | null = null, broken = false, newer = false; for (const s of ['auto', 'manual'] as const) try { const d = await this.read(s); if (d && (!best || d.at > best.at)) best = d; } catch (x) { if ((x as SaveError).code === 'newer') newer = true; else broken = true; } if (!best && broken) try { best = await this.read('backup'); } catch { /* backup is damaged too */ } return { data: best, recovered: broken && !!best, newer }; }
  async list() { const o = {} as Record<Slot, SaveData | null | 'bad'>; for (const s of ['auto', 'manual', 'backup'] as const) try { o[s] = await this.read(s); } catch { o[s] = 'bad'; } return o; }
}
export const parseFile = (text: string): SaveData => { let j; try { j = JSON.parse(text); } catch { throw new SaveError('bad'); } return unpack(j); };
export interface Settings { quality: 'low' | 'medium' | 'high' | 'ultra' | ''; adaptive: boolean; sens: number; invert: boolean; master: number; ambient: number; effects: number; vfx: number; shake: number; reduced: boolean; diag: boolean; text: 's' | 'm' | 'l'; day: number; /** generation of the automatic quality choice */ qv: number; /** resolution step this device settled on */ pace: number; /** the view turns with the walk, 0..1 */ follow: number; /** a tap on the ground walks there */ tap: boolean }
export const DEFAULTS: Settings = { quality: '', adaptive: true, sens: 1, invert: false, master: 0.8, ambient: 0.8, effects: 0.9, vfx: 1, shake: 1, reduced: false, diag: false, text: 's', day: 1, qv: 0, pace: 0, follow: .5, tap: true };
const KEY = 'fifth-law.settings';
export const loadSettings = (): Settings => { const s: any = { ...DEFAULTS, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches }; try { const j = JSON.parse(localStorage.getItem(KEY) ?? '{}'); for (const k in DEFAULTS) if (typeof j[k] === typeof (DEFAULTS as any)[k] && (typeof j[k] !== 'number' || Number.isFinite(j[k]))) s[k] = j[k]; } catch { /* unreadable settings fall back to defaults */ } if (!['', 'low', 'medium', 'high', 'ultra'].includes(s.quality)) s.quality = ''; if (!['s', 'm', 'l'].includes(s.text)) s.text = 's'; return s; };
export const storeSettings = (s: Settings) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked: settings last for this session */ } };
