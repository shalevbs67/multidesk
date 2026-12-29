import { FIRST_FLIGHT } from '../data/content';
/** Pure quest logic: a linear chapter driven by events, with no knowledge of rendering. */
export type QEvent = 'talk' | 'ignite' | 'bloom' | 'collect' | 'bond' | 'ring' | 'touch' | 'chime' | 'arrive' | 'spire' | 'calm';
export interface Step { id: string; on: QEvent; target?: string; count: number }
export const CHAPTER: Step[] = [{ id: 'welcome', on: 'talk', target: 'manager', count: 1 }, { id: 'braziers', on: 'ignite', count: 4 }, { id: 'meet_tamer', on: 'talk', target: 'tamer', count: 1 }, { id: 'garden', on: 'bloom', count: 3 }, { id: 'chimes', on: 'chime', count: 3 }, { id: 'heart', on: 'collect', target: 'heart', count: 1 }, { id: 'bond', on: 'bond', target: 'aetherion', count: 1 }, { id: 'flight', on: 'ring', count: FIRST_FLIGHT.length }, { id: 'temple', on: 'touch', target: 'temple', count: 1 },
  // second part: the sky region behind the academy gate
  { id: 'gate', on: 'arrive', target: 'aetheria', count: 1 }, { id: 'spires', on: 'spire', count: 3 }, { id: 'guardian', on: 'calm', target: 'guardian', count: 1 }, { id: 'windheart', on: 'talk', target: 'keeper', count: 1 }];
/** Steps of the first chapter; the rest belong to the second. */
export const FIRST_PART = 9;
export interface QuestState { step: number; hits: string[] }
export class QuestLog {
  constructor(public state: QuestState = { step: 0, hits: [] }, private onAdvance: (done: Step, next: Step | null) => void = () => {}) {}
  get step(): Step | null { return CHAPTER[this.state.step] ?? null; }
  get finished() { return this.state.step >= CHAPTER.length; }
  at(id: string) { return this.step?.id === id; }
  past(id: string) { return this.state.step > CHAPTER.findIndex(s => s.id === id); }
  /** Each distinct target counts once, so relighting a brazier cannot farm progress. */
  emit(e: QEvent, target: string): 'none' | 'progress' | 'done' { const s = this.step; if (!s || s.on !== e || (s.target && s.target !== target) || this.state.hits.includes(target)) return 'none'; this.state.hits.push(target); if (this.state.hits.length < s.count) return 'progress'; this.state.step++; this.state.hits = []; this.onAdvance(s, this.step); return 'done'; }
}
export const validQuest = (q: any): q is QuestState => !!q && Number.isInteger(q.step) && q.step >= 0 && q.step <= CHAPTER.length && Array.isArray(q.hits) && q.hits.every((h: any) => typeof h === 'string') && q.hits.length < (CHAPTER[q.step]?.count ?? 1);
