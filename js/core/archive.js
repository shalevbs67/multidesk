/* ליבה · ארכיון: לפני כל שינוי שמסיר נתונים, עותק מלא נשמר כאן (IndexedDB נפרד) ואפשר להוריד אותו כקובץ.
   כלל: לא מוחקים נתוני משתמש. מה שיוצא מהתצוגה עובר לארכיון. */
const ARCH={db:'multiDeskArchive',store:'snaps',ver:1};
function archOpen(){return new Promise((res,rej)=>{if(!window.indexedDB)return rej(new Error('no idb'));const r=indexedDB.open(ARCH.db,ARCH.ver);
 r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(ARCH.store))d.createObjectStore(ARCH.store,{keyPath:'id'});};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
function archTx(mode,fn){return archOpen().then(d=>new Promise((res,rej)=>{const t=d.transaction(ARCH.store,mode),s=t.objectStore(ARCH.store);let out;const q=fn(s);if(q)q.onsuccess=()=>{out=q.result;};t.oncomplete=()=>{d.close();res(out);};t.onerror=()=>{d.close();rej(t.error);};}));}
/* שמירת רשומה. data חייב להיות ניתן ל-JSON */
function archPut(id,label,data){return archTx('readwrite',s=>s.put({id,label,at:Date.now(),n:Array.isArray(data)?data.length:null,data:JSON.parse(JSON.stringify(data))}));}
function archGet(id){return archTx('readonly',s=>s.get(id));}
function archList(){return archTx('readonly',s=>s.getAll()).then(L=>(L||[]).map(x=>({id:x.id,label:x.label,at:x.at,n:x.n})).sort((a,b)=>b.at-a.at));}
/* הוספה לרשומה קיימת (למשל איתותים ישנים שיוצאים מהרשימה הפעילה) */
async function archAppend(id,label,items){const cur=await archGet(id).catch(()=>null);return archPut(id,label,[...((cur&&cur.data)||[]),...items]);}
async function archDownload(id){const r=await archGet(id);if(!r)return toast('לא נמצא בארכיון');const b=new Blob([JSON.stringify(r,null,1)],{type:'application/json'}),a=document.createElement('a');
 a.href=URL.createObjectURL(b);a.download='MultiDesk-archive-'+id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
/* מיגרציה v15: הסרת CEO מהמערכת. קודם צילום מלא, ורק אחרי שנשמר בהצלחה, איתותי CEO עוברים לארכיון */
async function archMigrateV15(){if(appData.mig15)return;
 try{await archPut('pre-v15-full','גיבוי מלא לפני הסרת CEO והוועדה מהאיתותים',appData);
  const ceo=(appData.signals||[]).filter(s=>s.eng==='CEO'||s.ceo);
  if(ceo.length){await archPut('ceo-signals','איתותי CEO (האסטרטגיה הוסרה)',ceo);appData.signals=appData.signals.filter(s=>!(s.eng==='CEO'||s.ceo));}
  delete appData.ceoOn;appData.mig15=Date.now();saveData();}
 catch(e){/* אין IndexedDB: לא מוחקים כלום, ננסה שוב בטעינה הבאה */}}
function renderArchive(){const e=$('archList');if(!e)return;archList().then(L=>{e.innerHTML=L.length?L.map(x=>`<div class="g-box" style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px"><div><b>${esc(x.label||x.id)}</b><div class="muted small">${new Date(x.at).toLocaleString('he-IL')}${x.n!=null?' · '+x.n+' רשומות':''}</div></div><button class="mini-btn" onclick="archDownload('${esc(x.id)}')">📥 הורד</button></div>`).join(''):'<p class="muted small">הארכיון ריק.</p>';}).catch(()=>{e.innerHTML='<p class="muted small">הדפדפן לא מאפשר ארכיון (IndexedDB).</p>';});}
