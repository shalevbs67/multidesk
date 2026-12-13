// ריהוט בקנה מידה אנושי (סעיף 17). כל פריט בנוי מחלקים אמיתיים: רגליים, בסיסים, משענות, מסגרות, ידיות.
// מידות במטרים. עיגול קצוות 0.005–0.03 לפי הפריט. כל פונקציה מחזירה תבנית (kit.template) להצבה כמופעים.
import * as THREE from '../../vendor/three.bundle.js';
import { RB, CYL, BOX, template, slab, roundedRectShape } from './kit.js';
import { MAT, C } from '../rendering/palette.js';

const PI = Math.PI;
// שולחן עבודה 1.6×0.8×0.74: משטח אלון בעיגול 1 ס"מ, שתי רגלי מתכת בצורת T הפוכה, קורת חיבור, מגש כבלים ולוח פרטיות
export function desk({ top = 'oak', w = 1.6, d = 0.8 } = {}) {
  const T = MAT[top](), Mt = MAT.metal(), Dk = MAT.metalDark(), H = 0.74, tt = 0.025;
  const P = [[RB(w, tt, d, 0.008, 3), T, [0, H - tt / 2, 0]]];
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.09);
    P.push([RB(0.06, H - tt - 0.03, 0.04, 0.008), Mt, [x, (H - tt) / 2 + 0.015, 0]], [RB(0.07, 0.03, d - 0.08, 0.01), Mt, [x, 0.015, 0]], [RB(0.06, 0.02, d - 0.12, 0.006), Mt, [x, H - tt - 0.01, 0]]);
    for (const z of [-1, 1]) P.push([CYL(0.012, 0.014, 0.01, 12), Dk, [x, 0.005, z * (d / 2 - 0.06)]]);
  }
  P.push([RB(w - 0.2, 0.04, 0.04, 0.006), Mt, [0, H - 0.08, 0.1]], [RB(w - 0.4, 0.06, 0.16, 0.005), Dk, [0, H - 0.09, 0.22]], [RB(w - 0.24, 0.32, 0.012, 0.004), MAT.fabric('#6d7780'), [0, H - 0.2, d / 2 - 0.04]]);
  return template(P);
}
// כיסא עבודה 0.65×0.65×1.1: בסיס כוכב עם 5 גלגלים, בוכנה, מושב מרופד, משענת מעוגלת, ידיות
export function taskChair(fab = '#3F4A54') {
  const F = MAT.fabric(fab), Dk = MAT.metalDark(), Mt = MAT.metal(), P = [];
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; P.push([RB(0.3, 0.025, 0.045, 0.01), Dk, [Math.sin(a) * 0.15, 0.07, Math.cos(a) * 0.15], [0, a + PI / 2, 0]], [new THREE.SphereGeometry(0.025, 12, 8), Dk, [Math.sin(a) * 0.29, 0.025, Math.cos(a) * 0.29]]); }
  P.push([CYL(0.04, 0.05, 0.05, 16), Dk, [0, 0.08, 0]], [CYL(0.022, 0.022, 0.32, 14), Mt, [0, 0.25, 0]], [RB(0.2, 0.03, 0.22, 0.008), Dk, [0, 0.42, 0]]);
  P.push([RB(0.5, 0.075, 0.48, 0.03, 3), F, [0, 0.475, 0.01]]);
  // משענת: מעוגלת קלות, מחוברת בזרוע מתכת
  const back = RB(0.46, 0.5, 0.06, 0.03, 3);
  P.push([back, F, [0, 0.86, 0.25], [-0.1, 0, 0]], [RB(0.06, 0.32, 0.03, 0.01), Dk, [0, 0.62, 0.27], [-0.12, 0, 0]]);
  for (const s of [-1, 1]) P.push([RB(0.03, 0.2, 0.04, 0.01), Dk, [s * 0.27, 0.6, 0.06]], [RB(0.06, 0.025, 0.26, 0.012), Dk, [s * 0.27, 0.71, 0.04]]);
  return template(P);
}
// מסך 0.62×0.36 על מעמד, מקלדת ועכבר. המסך עצמו מוחזר בנפרד (screenAt) כדי שיציג תוכן
export function monitorSet() {
  const Dk = MAT.metalDark(), Mt = MAT.metal(), P = [];
  P.push([RB(0.64, 0.38, 0.022, 0.006), Dk, [0, 0.36, 0]], [RB(0.06, 0.22, 0.03, 0.006), Mt, [0, 0.12, 0.05]], [RB(0.22, 0.012, 0.16, 0.005), Mt, [0, 0.006, 0.05]]);
  P.push([RB(0.44, 0.018, 0.14, 0.004), MAT.leather('#2b3239'), [0, 0.009, -0.28]], [RB(0.06, 0.02, 0.1, 0.01), MAT.leather('#2b3239'), [0.32, 0.01, -0.28]]);
  return template(P);
}
// ספה 2.2×0.85×0.82: בסיס, כריות מושב וגב, ידיות, רגלי מתכת דקות
export function sofa(fab = '#7A8088') {
  const F = MAT.fabric(fab), Mt = MAT.metal(), P = [];
  P.push([RB(2.2, 0.2, 0.85, 0.03), F, [0, 0.27, 0]], [RB(2.2, 0.42, 0.2, 0.05), F, [0, 0.58, 0.32]]);
  for (const s of [-1, 1]) P.push([RB(0.18, 0.5, 0.85, 0.05), F, [s * 1.01, 0.42, 0]]);
  for (let i = 0; i < 2; i++) P.push([RB(0.9, 0.14, 0.62, 0.05, 3), F, [-0.46 + i * 0.92, 0.44, -0.07]]);
  for (const x of [-1.02, 1.02]) for (const z of [-0.36, 0.36]) P.push([CYL(0.015, 0.012, 0.17, 10), Mt, [x, 0.085, z]]);
  return template(P);
}
// שולחן קפה 1.1×0.6×0.42: משטח אגוז, בסיס מתכת
export function coffeeTable() {
  const P = [[RB(1.1, 0.03, 0.6, 0.01, 3), MAT.walnut(), [0, 0.405, 0]]];
  for (const x of [-0.48, 0.48]) for (const z of [-0.24, 0.24]) P.push([CYL(0.012, 0.012, 0.39, 10), MAT.metalDark(), [x, 0.195, z]]);
  P.push([RB(0.98, 0.015, 0.5, 0.005), MAT.metalDark(), [0, 0.12, 0]]);
  return template(P);
}
// ספסל חוץ 1.8×0.48×0.45: שני בסיסי אבן ומושב לוחות אלון
export function bench() {
  const P = [];
  for (const x of [-0.7, 0.7]) P.push([RB(0.16, 0.4, 0.44, 0.02), MAT.stoneOut(), [x, 0.2, 0]]);
  for (let i = 0; i < 5; i++) P.push([RB(1.8, 0.045, 0.085, 0.008), MAT.oak(), [0, 0.425, -0.19 + i * 0.095]]);
  return template(P);
}
// אדנית פנים 0.45×0.45×0.55 עם צמח: כלי בצבע קיר משני, אדמה, וכדור עלווה צפוף
export function planter(h = 0.55, w = 0.45) {
  const P = [[RB(w, h, w, 0.02), MAT.wall2(), [0, h / 2, 0]], [BOX(w - 0.04, 0.02, w - 0.04), MAT.soil(), [0, h - 0.03, 0]]];
  const r = 0.33; P.push([new THREE.IcosahedronGeometry(r, 3), MAT.hedge(), [0, h + r * 0.85, 0], [0, 0, 0], [1, 1.25, 1]], [new THREE.IcosahedronGeometry(r * 0.7, 3), MAT.hedge(), [0.12, h + r * 1.6, 0.05]]);
  return template(P);
}
// דלפק קבלה 4.5×0.9: גוף שיש מעוגל, משטח עבודה פנימי מאלון, רצועת מתכת בבסיס
export function reception() {
  const w = 4.5, d = 0.9, sh = roundedRectShape(w, d, 0.42);
  const body = slab(sh, 1.05, 0.015), top = slab(roundedRectShape(w + 0.08, d + 0.08, 0.46), 0.03, 0.006), plinth = slab(roundedRectShape(w - 0.06, d - 0.06, 0.4), 0.08, 0);
  return template([[plinth, MAT.metalDark(), [0, 0, 0]], [body, MAT.marble(), [0, 0.08, 0]], [top, MAT.walnut(), [0, 1.13, 0]], [RB(w - 0.5, 0.025, 0.42, 0.006), MAT.oak(), [0, 0.74, 0.18]]]);
}
// שולחן ישיבות: משטח מעוגל, רגל מרכזית רחבה
export function meetingTable(w = 2.4, d = 1.1, top = 'walnut') {
  const sh = roundedRectShape(w, d, Math.min(d / 2, 0.45));
  return template([[slab(sh, 0.04, 0.008), MAT[top](), [0, 0.7, 0]], [RB(w * 0.55, 0.66, 0.18, 0.02), MAT.metalDark(), [0, 0.35, 0]], [RB(w * 0.6, 0.02, d * 0.5, 0.01), MAT.metalDark(), [0, 0.01, 0]]]);
}
// כורסת המתנה
export function lounge(fab = '#8A8F87') {
  const F = MAT.fabric(fab), P = [[RB(0.78, 0.22, 0.78, 0.05), F, [0, 0.3, 0]], [RB(0.78, 0.44, 0.16, 0.06), F, [0, 0.6, 0.31]], [RB(0.7, 0.12, 0.6, 0.05), F, [0, 0.46, -0.05]]];
  for (const s of [-1, 1]) P.push([RB(0.12, 0.36, 0.78, 0.05), F, [s * 0.39, 0.44, 0]]);
  for (const x of [-0.33, 0.33]) for (const z of [-0.33, 0.33]) P.push([CYL(0.014, 0.01, 0.19, 10), MAT.metal(), [x, 0.095, z]]);
  return template(P);
}
// גוף תאורה תלוי: דיסקה דקה עם אור חם
export function pendant(drop = 1.2) {
  return template([[CYL(0.004, 0.004, drop, 6), MAT.metalDark(), [0, -drop / 2, 0]], [CYL(0.28, 0.3, 0.035, 32), MAT.metalDark(), [0, -drop, 0]], [CYL(0.27, 0.27, 0.004, 32), MAT.lightPanel(1.6), [0, -drop - 0.02, 0]]]);
}
// עמוד תאורה חוץ נמוך לשבילים
export function bollard() { return template([[CYL(0.07, 0.08, 0.8, 16), MAT.metalDark(), [0, 0.4, 0]], [CYL(0.066, 0.066, 0.06, 16), MAT.lightPanel(1.1), [0, 0.72, 0]]]); }
// אשפתון/מתקן מחזור קטן ליד ספסלים: פרט קטן שנותן קנה מידה
export function bin() { return template([[CYL(0.2, 0.18, 0.75, 20), MAT.metalDark(), [0, 0.375, 0]], [CYL(0.21, 0.21, 0.03, 20), MAT.metal(), [0, 0.76, 0]]]); }
export { C };
