/* נתונים · מדדי הקשר: VIX ומדד הדולר (DXY). להקשר בלבד: לא משפיעים על איתותים, ציונים או החלטות.
   מקור יחיד: קבצי data/market/VIX.json ו-DXY.json, שנמשכים מ-Yahoo (^VIX, DX-Y.NYB) ע"י GitHub Actions כל ~20 דקות בימי חול.
   אם הקובץ חסר או לא תקין: "לא זמין", בלי אומדן. */
const CTX_SYMS=[['vix','VIX','^VIX','VIX'],['dxy','DXY','DX-Y.NYB','מדד הדולר']];
const CTX={ts:0,d:{}};
/* ערך אחרון, שינוי מול סגירת יום המסחר הקודם (לפי תאריך UTC של הנר), זמן הנר האחרון וזמן עדכון הקובץ */
function ctxParse(j){if(!j||!Array.isArray(j.t)||!j.t.length||!Array.isArray(j.c))return null;const n=j.t.length-1,v=j.c[n];if(!(v>0))return null;
 const day=Math.floor(j.t[n]/864e5);let prev=null;for(let i=n;i>=0;i--)if(Math.floor(j.t[i]/864e5)<day){prev=j.c[i];break;}
 return {v,prev,ch:prev>0?v-prev:null,t:j.t[n],at:j.at||null};}
async function ctxLoad(force){if(!force&&Date.now()-CTX.ts<12e4)return CTX.d;
 await Promise.all(CTX_SYMS.map(async([k,f])=>{let r=null;try{r=ctxParse(await hj('data/market/'+f+'.json?t='+Math.floor(Date.now()/6e4)));}catch(e){r=null;}CTX.d[k]=r;}));
 CTX.ts=Date.now();return CTX.d;}
function ctxHtml(){const one=([k,,sym,name])=>{const x=CTX.d[k];if(!x)return `${name}: <b>לא זמין</b>`;
  return `${name} <b>${fmtP(x.v)}</b>${x.ch!=null?` <span dir="ltr">(${x.ch>=0?'+':''}${fmtP(x.ch)} מאתמול)</span>`:''} <span class="muted">נר אחרון ${new Date(x.t).toLocaleString('he-IL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jerusalem'})}</span>`;};
 return `<div class="small" style="margin-top:8px">🌡️ <b>הקשר בלבד (לא משפיע על איתותים):</b> ${CTX_SYMS.map(one).join(' · ')}<div class="muted small">מקור: Yahoo (^VIX, DX-Y.NYB) דרך קובץ באתר שמתעדכן כל ~20 דקות בימי חול, כלומר "כמעט חי".</div></div>`;}
