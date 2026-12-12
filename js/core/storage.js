/* ליבה · שמירה וטעינה (localStorage + IndexedDB), appData, פח מיחזור, toast */
const CHECK_Q=[
 'בדקתי את הלוח הכלכלי להיום (Red Folder) ואני יודע מתי אסור לי לסחור.',
 'זיהיתי את הסשן הנוכחי ואת חלון הנזילות של הנכס.',
 'סימנתי תמיכה, התנגדות ופיבונאצ׳י בטיים-פריים גבוה (H4/Daily) ויש לי כיוון (Bias).',
 'הגדרתי מראש כניסה, סטופ ויעד, ויחס סיכוי/סיכון של 1:2 לפחות.',
 'חישבתי גודל פוזיציה כך שהסיכון לא עולה על האחוז שקבעתי.',
 'אני מכיר את מגבלת ההפסד היומית ואת מספר האיתותים הפתוחים המקסימלי.',
 'מצב מנטלי: ישנתי, אני רגוע, ואין לי צורך "להחזיר" הפסד.',
 'יש לי תוכנית אם-אז: מה עושים אם המחיר הולך נגדי, ואם אין סטאפ אז לא סוחרים.'];
/* ===== MultiDesk Pro v5 | חלק 4: נתונים, שמירה, חדשות, גרף וניתוח אוטומטי ===== */
const MD_KEY='multiDeskV31';
function mergeDefaults(d){d=d||{};['news','srLevels','analyses','trades','trash','published','signals','custom'].forEach(k=>{if(!Array.isArray(d[k]))d[k]=[];});
 if(!Array.isArray(d.checklist)||d.checklist.length!==8||typeof d.checklist[0]!=='boolean')d.checklist=CHECK_Q.map(()=>false);
 d.checkDay=d.checkDay||dayKey();d.checkLog=d.checkLog||{};d.quiz=d.quiz||{};
 d.risk=Object.assign({capital:0,riskPct:1,dailyLimit:0,maxTrades:5,streak:3,cooldown:0},d.risk||{});
 d.flags=Object.assign({exp1:false,exp2:false,exp3:false,exp10:false,exp12:false,exp14:false,exp15:false},d.flags||{});
 d.flags.smcChecks=Object.assign({liquidity:true,fvg:true,bos:true,fib:true,psych:true,pdhl:true,pwhl:true},d.flags.smcChecks||{});
 d.author=d.author||'';d.arena=Object.assign({name:'',room:'',feed:[],cards:{},posts:0},d.arena||{});d.method=d.method||'';d.sound=d.sound!==false;return d;}
function readKey(k){try{const r=localStorage.getItem(k);return r?JSON.parse(r):null;}catch(e){return null;}}
function loadBest(){for(const k of [MD_KEY,MD_KEY+'_b1',MD_KEY+'_b2']){const d=readKey(k);if(d)return mergeDefaults(d);}return null;}
let appData=loadBest()||mergeDefaults({});
function idbOpen(){return new Promise((res,rej)=>{const r=indexedDB.open('multiDeskDB',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function idbSave(){try{const db=await idbOpen();db.transaction('kv','readwrite').objectStore('kv').put(JSON.stringify(appData),'data');}catch(e){}}
async function idbLoad(){try{const db=await idbOpen();return await new Promise(res=>{const q=db.transaction('kv').objectStore('kv').get('data');q.onsuccess=()=>res(q.result?JSON.parse(q.result):null);q.onerror=()=>res(null);});}catch(e){return null;}}
function saveData(){
 try{const cur=localStorage.getItem(MD_KEY);if(cur){const b1=localStorage.getItem(MD_KEY+'_b1');if(b1)localStorage.setItem(MD_KEY+'_b2',b1);localStorage.setItem(MD_KEY+'_b1',cur);}
  localStorage.setItem(MD_KEY,JSON.stringify(appData));localStorage.setItem(MD_KEY+'_savedAt',new Date().toISOString());}
 catch(e){toast('⚠️ השמירה נכשלה! ייצא גיבוי עכשיו (הגנה על ההון).');}
 idbSave();renderAll();
}
function deleteItem(type,id){if(!confirm('להעביר לפח המיחזור? אפשר לשחזר.'))return;const item=appData[type].find(i=>i.id===id);if(!item)return;appData.trash.unshift({type,item,deletedAt:Date.now()});appData[type]=appData[type].filter(i=>i.id!==id);saveData();}
function editField(type,id,field,label){const it=appData[type].find(i=>i.id===id);if(!it)return;const v=prompt(label,it[field]||'');if(v===null)return;(it.edits=it.edits||[]).push({field,old:it[field],at:Date.now()});it[field]=v;saveData();}
function restoreTrash(i){const t=appData.trash[i];if(!t)return;appData[t.type].unshift(t.item);appData.trash.splice(i,1);saveData();}
function rollChecklist(){const k=dayKey();if(appData.checkDay!==k){const n=appData.checklist.filter(Boolean).length;if(n>0)appData.checkLog[appData.checkDay]=n;appData.checklist=CHECK_Q.map(()=>false);appData.checkDay=k;saveData();}}
function toast(msg){const t=document.createElement('div');t.style.cssText='position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#111720;border:1px solid #5b8def;color:#fff;padding:12px 18px;border-radius:12px;z-index:5000;max-width:90vw;font-size:.9rem;box-shadow:0 6px 24px #000a';t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),4200);}
function beep(){try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.frequency.value=880;g.gain.value=0.05;o.connect(g);g.connect(a.destination);o.start();setTimeout(()=>{o.stop();a.close();},180);}catch(e){}}
function setNet(ok){const c=$('netChip');if(!c)return;c.className='chip '+(ok===true?'ok':ok===false?'stop':'');c.textContent=ok===true?'🌐 נתונים חיים · '+new Date().toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'}):ok===false?'🌐 אין נתונים חיים (חסימת רשת?)':'🌐 טוען…';}
