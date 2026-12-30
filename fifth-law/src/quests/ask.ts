/** Finds the answer to a question in plain Hebrew. Works without a network: every word is compared with the words of the known questions. */
export type AskKind = 'where' | 'how' | 'why' | 'when'; export const ASK_KINDS: AskKind[] = ['where', 'how', 'why', 'when'];
export interface Entry { id: string; kind: AskKind; /** the question as shown */ q: string; /** more words people use for it */ k?: string }
export interface Words { kinds: Record<AskKind, string>; /** words that say nothing by themselves */ stop: string; /** groups of words with one meaning, divided by a bar */ same: string }
const END: Record<string, string> = { '\u05da': '\u05db', '\u05dd': '\u05de', '\u05df': '\u05e0', '\u05e3': '\u05e4', '\u05e5': '\u05e6' };
export const plain = (s: string) => s.replace(/[\u0591-\u05C7]/g, '').replace(/[\u05da\u05dd\u05df\u05e3\u05e5]/g, c => END[c]).replace(/[^\u05d0-\u05ea0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
/** The word without the small letters that Hebrew joins to it. */
export function root(w: string) { let s = w; while (s.length > (s[0] === '\u05d4' ? 3 : 4) && '\u05d4\u05d5\u05dc\u05d1\u05de\u05e9\u05db'.includes(s[0])) s = s.slice(1); if (s.length > 4) s = s.replace(/(\u05d9\u05de|\u05d5\u05ea|\u05d9\u05d9\u05d4|\u05d9\u05d4)$/, ''); if (s.length > 3) s = s.replace(/(\u05d9|\u05d4|\u05ea)$/, ''); return s; }
/** At most one letter differs. */
function close(a: string, b: string) { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const [x, y] = [a.slice(i), b.slice(i)]; return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y; }
const match = (a: string, b: string) => { if (a === b) return 3; const x = root(a), y = root(b); if (x === y) return 2.7; const n = Math.min(x.length, y.length); if (n >= 3 && (x.startsWith(y) || y.startsWith(x))) return 2.1; return n >= 4 && close(x, y) ? 1.5 : n >= 3 && a.length > 3 && close(a, b) ? 1.2 : 0; };
export function search<T extends Entry>(list: readonly T[], text: string, W: Words, top = 8): T[] {
  const all = plain(text).split(' ').filter(Boolean), kind = ASK_KINDS.find(k => plain(W.kinds[k]).split(' ').some(w => all.includes(w))), stop = new Set(plain(W.stop).split(' ').concat(ASK_KINDS.flatMap(k => plain(W.kinds[k]).split(' ')))), T = all.filter(w => !stop.has(w)); if (!T.length) return kind ? list.filter(e => e.kind === kind).slice(0, top) : [];
  const groups = W.same.split('|').map(g => plain(g).split(' ')), also = T.map(w => groups.filter(g => g.some(x => match(w, x) > 2.5)).flat());
  return list.map((e, i) => { const q = plain(e.q).split(' ').filter(w => !stop.has(w)), k = plain(e.k ?? '').split(' ').filter(Boolean); let s = 0, hit = 0; T.forEach((w, n) => { const m = Math.max(0, ...q.map(x => match(w, x)), ...k.map(x => match(w, x) * .92), ...also[n].flatMap(a => [...q, ...k].map(x => (match(a, x) > 2.5 ? 2 : 0)))); s += m; if (m) hit++; }); s = s * (hit / T.length) - q.length * .06 + (kind && e.kind === kind ? 1.2 : 0); return { e, s: hit ? s : 0, i }; }).filter(o => o.s > 1.1).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, top).map(o => o.e);
}
