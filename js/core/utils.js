/* ליבה · כלי עזר כלליים: $, esc, זמנים ואזורי זמן, סשנים */
/* ===== MultiDesk Pro v5 | חלק 2: ליבה ותוכן ===== */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dayKey=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const todayStr=()=>new Date().toLocaleDateString('he-IL');
function fetchT(url,ms=8000,opt){const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);return fetch(url,Object.assign({signal:c.signal},opt||{})).finally(()=>clearTimeout(t));}
function dur(ms){ms=Math.abs(ms);const m=Math.round(ms/60000),h=Math.floor(m/60),d=Math.floor(h/24);if(d>=2)return d+' ימים';if(h>=1)return h+' שע׳ '+pad(m%60)+' דק׳';return m+' דק׳';}
function ilTime(ts){const o={timeZone:'Asia/Jerusalem'},dt=new Date(ts),t=dt.toLocaleTimeString('he-IL',{...o,hour:'2-digit',minute:'2-digit'});const same=dt.toLocaleDateString('en-CA',o)===new Date().toLocaleDateString('en-CA',o);return same?t:dt.toLocaleDateString('he-IL',{...o,weekday:'short',day:'numeric',month:'numeric'})+' '+t;}
function fmtP(x){if(x==null||isNaN(x))return '-';const a=Math.abs(x);return Number(x).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:a>=100?2:a>=1?4:6});}
function tzParts(ts,tz){const f=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'});const o={};f.formatToParts(new Date(ts)).forEach(p=>o[p.type]=p.value);return o;}
function tzOffset(ts,tz){const p=tzParts(ts,tz);return Date.UTC(+p.year,p.month-1,+p.day,+p.hour,+p.minute)-Math.floor(ts/60000)*60000;}
function localToUtc(y,m,d,h,mi,tz){const g=Date.UTC(y,m-1,d,h,mi);const o=tzOffset(g,tz);const u=g-o;return g-tzOffset(u,tz);}
function ilDayStart(){const p=tzParts(Date.now(),'Asia/Jerusalem');return localToUtc(+p.year,+p.month,+p.day,0,0,'Asia/Jerusalem');}
const SESS={
 asia:{name:'אסיה (טוקיו)',short:'אסיה',emoji:'🌏',tz:'Asia/Tokyo',open:[9,0],close:[18,0],days:[1,2,3,4,5],col:'#9b8cff'},
 london:{name:'לונדון',short:'לונדון',emoji:'🇬🇧',tz:'Europe/London',open:[8,0],close:[16,30],days:[1,2,3,4,5],col:'#5aa9e6'},
 ny:{name:'ניו יורק (מט״ח ומתכות)',short:'ניו יורק',emoji:'🇺🇸',tz:'America/New_York',open:[8,0],close:[17,0],days:[1,2,3,4,5],col:'#3ecf8e'},
 wall:{name:'וול סטריט (מניות)',short:'וול סטריט',emoji:'🏛️',tz:'America/New_York',open:[9,30],close:[16,0],days:[1,2,3,4,5],col:'#5b8def'}
};
function sessionState(s,now){
 const p=tzParts(now,s.tz);let cur=null,next=null;
 for(let k=-1;k<=7;k++){const dt=new Date(Date.UTC(+p.year,p.month-1,+p.day+k));if(!s.days.includes(dt.getUTCDay()))continue;
  const y=dt.getUTCFullYear(),m=dt.getUTCMonth()+1,d=dt.getUTCDate(),o=localToUtc(y,m,d,s.open[0],s.open[1],s.tz),c=localToUtc(y,m,d,s.close[0],s.close[1],s.tz);
  if(o<=now&&now<c)cur={o,c};else if(o>now&&(!next||o<next.o))next={o,c};}
 return {open:!!cur,cur,next};
}
async function hj(u){const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw 0;return await r.json();}finally{clearTimeout(t);}}
