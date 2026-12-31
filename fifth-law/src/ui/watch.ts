import { t } from '../localization/he';
import { ICON } from './icons';
import type { Mood } from '../quests/duty';
/** One team or one animal, in words. */
export interface CrewCard { id: string; icon: string; name: string; mood: Mood; n: number; line: string; who: string; place: string; gives: string; last: string }
export interface CrewView { cards: CrewCard[]; beasts: CrewCard[]; night: boolean; /** people with nothing to do */ free: number; low: string; /** the team that needs hands most */ to: string; sum: string; stock: string }
const el = (tag: string, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
let show: Mood | 'all' = 'all';
const MOODS: Mood[] = ['work', 'wait', 'free'];
/** The page of supervision: three numbers, one button that sends the idle, and a card for every team. Touching a number keeps only those cards. */
export function watchPage(b: HTMLElement, V: CrewView | null, act: (id: string) => void) {
  if (!V) { b.append(el('p', 'note', t('watch.later'))); return; } const count = (m: Mood) => V.cards.filter(c => c.mood === m).reduce((n, c) => n + c.n, 0), top = el('div', 'w-top'), list = el('div');
  const fill = () => { for (const x of top.children) x.setAttribute('aria-pressed', String((x as HTMLElement).dataset.id === 'm-' + show)); list.replaceChildren(); const part = (title: string, L: CrewCard[], key: string) => { if (!L.length) return; const g = el('div', 'w-grid'); for (const c of L) { const x = el('button', 'w-card ' + c.mood, `<i>${ICON[c.icon] ?? ICON.gem}</i><span><b>${c.name}</b><em>${t('watch.mood.' + c.mood)}</em><p>${c.line}</p>${c.who ? `<small>${c.who}</small>` : ''}${c.place ? `<small>${c.place}</small>` : ''}${c.last ? `<strong>${t('watch.last', { list: c.last })}</strong>` : c.gives ? `<strong>${t('watch.gives', { list: c.gives })}</strong>` : ''}</span>`); x.dataset.id = `${key}:${c.id}`; x.onclick = () => act(`${key}:${c.id}`); g.append(x); } list.append(el('h3', 'sec', title), g); };
    const only = (L: CrewCard[]) => L.filter(c => show === 'all' || c.mood === show); for (const m of ['wait', 'free', 'work', 'rest', 'empty'] as Mood[]) part(t('watch.head.' + m), only(V.cards).filter(c => c.mood === m), 'team'); part(t('watch.beasts'), only(V.beasts), 'beast'); };
  for (const m of MOODS) { const x = el('button', 'w-num ' + m, `<b>${m === 'free' ? V.free : count(m)}</b><span>${t('watch.mood.' + m)}</span>`); x.dataset.id = 'm-' + m; x.onclick = () => { show = show === m ? 'all' : m; fill(); }; top.append(x); } b.append(top);
  const go = el('button', 'btn main w-go', V.free ? t(V.free === 1 ? 'watch.send1' : 'watch.send', { n: V.free }) : t('watch.none')) as HTMLButtonElement; go.disabled = !V.free || !V.to; go.dataset.id = 'all'; go.onclick = () => act('all'); b.append(go, el('p', 'note', [V.low, V.stock].filter(Boolean).join('. '))); const lazy = V.beasts.filter(c => c.mood === 'free').length; if (lazy) { const z = el('button', 'btn w-go', t(lazy === 1 ? 'watch.rouse1' : 'watch.rouse', { n: lazy })); z.dataset.id = 'beasts'; z.onclick = () => act('beasts'); b.append(z); }
  if (V.sum) b.append(el('p', 'w-sum', t('watch.sum', { list: V.sum }))); if (V.night) b.append(el('p', 'note', t('watch.night'))); b.append(list); fill();
}
