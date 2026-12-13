// סיור של כ-20 שניות למשתמש חדש: 6 תחנות, כל אחת מדגישה חלק במסך. נשמר רק דגל אחד (mdw.tour).
import { lsSet } from './store.js';
const STEPS = [
  ['#gl', 'ברוך הבא למתחם', '13 חדרים ו-76 סוכנים שסורקים 9 נכסים, מתווכחים ולומדים. גרירה = הסתכלות, הקשה על הרצפה = הליכה.'],
  ['#assets', 'בחירת נכס', 'הנכס שתבחר כאן מופיע בכל המסכים והלוחות במתחם.'],
  ['#mini', 'המפה', 'צבע חם = ויכוח. לחיצה על המפה פותחת חיפוש ולוקחת אותך עד הסוכן.'],
  ['#ctrl', 'סרגל השליטה', 'עצירה, שאלה לחדר, צ׳אט פרטי, מועצה, דוח סבב וסיכום.'],
  ['#rooms', 'החדרים', 'מעבר מהיר בין החדרים. הסמל ליד כל חדר הוא המצב שלו עכשיו.'],
  ['#helpBtn', 'עזרה', 'כל ההסברים לפי נושאים, וגם הסיור הזה שוב.'],
];
export function tour(onEnd) {
  const ov = document.createElement('div'); ov.id = 'tour'; ov.innerHTML = '<div class="hole"></div><div class="tip"><b></b><p></p><div class="bar"><i></i></div><div class="row"><button class="b sm" data-a="skip">דלג</button><button class="b sm" data-a="next">הבא</button></div></div>';
  document.body.appendChild(ov);
  const hole = ov.querySelector('.hole'), tip = ov.querySelector('.tip'), fill = ov.querySelector('.bar i'); let i = -1, timer = null;
  const end = () => { clearTimeout(timer); ov.remove(); lsSet('mdw.tour', '1'); onEnd && onEnd(); };
  const show = () => {
    i++; if (i >= STEPS.length) return end();
    const [sel, h, p] = STEPS[i], el = document.querySelector(sel), r = el && el.offsetParent !== null ? el.getBoundingClientRect() : null;
    const full = !r || sel === '#gl';
    Object.assign(hole.style, full ? { left: '50%', top: '45%', width: '0px', height: '0px' } : { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' });
    tip.querySelector('b').textContent = `${i + 1}/${STEPS.length} · ${h}`; tip.querySelector('p').textContent = p;
    const tw = Math.min(340, innerWidth - 24), below = full || r.bottom + 170 < innerHeight;
    tip.style.width = tw + 'px'; tip.style.left = Math.max(12, Math.min(innerWidth - tw - 12, full ? (innerWidth - tw) / 2 : r.left + r.width / 2 - tw / 2)) + 'px';
    tip.style.top = (full ? innerHeight * 0.32 : below ? r.bottom + 14 : Math.max(12, r.top - 160)) + 'px';
    fill.style.transition = 'none'; fill.style.width = '0%'; void fill.offsetWidth; fill.style.transition = 'width 3.3s linear'; fill.style.width = '100%';
    clearTimeout(timer); timer = setTimeout(show, 3400);
  };
  ov.onclick = e => { const a = e.target.dataset && e.target.dataset.a; if (a === 'skip') end(); else if (a === 'next') show(); };
  show(); return { end };
}
