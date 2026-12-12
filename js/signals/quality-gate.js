/* איתותים · שער האיכות של המנוע הרב-אסטרטגי: ציון מינימלי (QG_MIN), בלי M15, בלי נגד הטיים-פריים הגבוה, ובלימה לפי תוצאות אמיתיות */
/* ציון מינימלי: 50, כדי שגם דרגה C (50-63) תוצג ותירשם (הוחלט 2026-12-12; היה 68) */
const QG_MIN=50;
/* בלימה: אם האיתותים האמיתיים שנסגרו בנכס/טיים-פריים/כיוון הזה מפסידים בבירור */
function realBlock(asset,tf,d){const L=appData.signals.filter(s=>s.asset===asset&&s.tf===tf&&s.d===d&&s.src!=='backfill'&&s.eng!=='CEO'&&(s.done||s.st!=='open'));if(L.length<8)return false;return L.reduce((a,s)=>a+s.R,0)/(L.length+8)<-0.05;}
function qGate(asset,tf,c){if(c.score<QG_MIN)return false;if(tf==='M15')return false;if(c.parts&&c.parts.htf<0)return false;if(realBlock(asset,tf,c.d))return false;return true;}
