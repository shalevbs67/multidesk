/* איתותים · תצוגת בדיקות SMC: חיבור הפונקציות הטהורות (smc-checks.js) לנתוני המערכת, לפי המתגים (smcOn).
   1. שורה קטנה בכרטיס איתות + פירוט בחלון האיתות   2. הערה בשולחן היומי   3. גרף רמות בסקטור "גרף חי ומפות".
   כשכל בדיקות ה-SMC כבויות לא מוצג כלום, והמערכת נראית כמו בלעדיהן. */
const SMCV={tf:'H1',marks:[],markAsset:null,markNote:'',cache:{}};
function smcAnyOn(){return SMC_KEYS.some(k=>smcOn(k));}

/* רמות לנכס/טיים-פריים מנתוני המנוע הרב-אסטרטגי (SIG/AN), נרות סגורים בלבד. מטמון לפי זמן הרענון */
function smcForTf(asset,tf){const s=SIG[asset],o=s&&s.tfs&&s.tfs[tf];if(!o)return null;const k=asset+'|'+tf+'|'+s.ts;if(SMCV.cache[k]!==undefined)return SMCV.cache[k];
 const X=o.X,bars=X.raw.slice(0,X.lc+1),D=s.tfs.Daily,daily=D?D.X.raw.slice(0,D.X.lc+1):smcDaily(bars),an=AN[asset]&&AN[asset].tf&&AN[asset].tf[tf];
 const L=smcLevels(asset,bars,{daily,fib:an?an.fib:null,now:Date.now()});SMCV.cache[k]=L;return L;}
/* רמות לשולחן היומי מנרות 5 הדקות שלו */
function smcForDesk(asset,now){const c=DDD.cache[asset];if(!c||!c.bars)return null;const bars=c.bars.filter(b=>b.t+DD_STEP<=now);if(bars.length<130)return null;
 return smcLevels(asset,bars,{daily:smcDaily(bars),fib:analyze(bars.slice(-300)).fib,now});}

/* שורה קטנה: רק הבדיקות הדולקות. סמל + שם (המידע לא רק בצבע) */
function smcLineHtml(N){const on=SMC_KEYS.filter(k=>smcOn(k));if(!on.length||!N)return '';
 return `<div class="small muted" style="margin-top:4px" dir="rtl">SMC: ${on.map(k=>`<span title="${esc(N[k].why)}">${N[k].s} ${SMC_NAMES[k]}</span>`).join(' · ')}</div>`;}
function smcBlockHtml(N,src){const on=SMC_KEYS.filter(k=>smcOn(k));if(!on.length||!N)return '';
 return `<h4 style="margin:14px 0 4px" class="ac">בדיקות SMC (מידע בלבד, לא משנה ציון)</h4><div class="kv">${on.map(k=>`<div><span>${N[k].s} ${SMC_NAMES[k]}</span>${esc(N[k].why)}</div>`).join('')}</div><p class="muted small" style="margin-top:4px">✓ רמה תומכת קרובה · ⚠ רמה מתנגדת קרובה · ○ אין רמה קרובה (פחות מ-${SMC_CFG.near} ATR). ${esc(src||'')}</p>`;}
function smcSigNote(s){if(!smcAnyOn())return null;const L=smcForTf(s.asset,s.tf);return L?smcNote(L,s.d,s.e,s.atr):null;}
function smcSigLine(s){try{return smcLineHtml(smcSigNote(s));}catch(e){return '';}}
function smcSigBlock(s){try{const L=smcAnyOn()&&smcForTf(s.asset,s.tf);return L?smcBlockHtml(smcNote(L,s.d,s.e,s.atr),'רמות של '+s.tf+' נכון לרענון האחרון.'):'';}catch(e){return '';}}
function smcDeskBlock(asset,s){try{if(!smcAnyOn()||!s||!s.plan||!s.plan.ok)return '';const L=smcForDesk(asset,Date.now());if(!L)return '';
 return smcLineHtml(smcNote(L,s.plan.d,s.plan.e,L.atr));}catch(e){return '';}}

/* ---------- גרף רמות (SVG) בסקטור הניתוח ---------- */
const SMC_TFS=['M15','H1','H4','Daily'];
function smcChartSvg(bars,L,W,H,marks){const n=bars.length,pad={l:8,r:132,t:10,b:18},iw=W-pad.l-pad.r,ih=H-pad.t-pad.b;
 const ys=[];bars.forEach(b=>{ys.push(b.h,b.l);});const hi0=Math.max(...ys),lo0=Math.min(...ys),rg=hi0-lo0||1,hi=hi0+rg*.08,lo=lo0-rg*.08;
 const y=p=>pad.t+(hi-p)/(hi-lo)*ih,x=i=>pad.l+(i+.5)/n*iw,cw=Math.max(1,iw/n*.6),inR=p=>p>=lo&&p<=hi,t0=bars[0].t;
 let g='';const line=(p,col,dash,lab,w)=>{if(!inR(p))return;g+=`<line x1="${pad.l}" x2="${pad.l+iw}" y1="${y(p).toFixed(1)}" y2="${y(p).toFixed(1)}" stroke="${col}" stroke-width="${w||1}" ${dash?`stroke-dasharray="${dash}"`:''}/><text x="${W-4}" y="${(y(p)+3).toFixed(1)}" font-size="9" fill="${col}" text-anchor="start" direction="rtl">${esc(lab)} ${fmtP(p)}</text>`;};
 const box=(a,b,i0,col,lab)=>{const top=y(Math.min(hi,Math.max(a,b))),bot=y(Math.max(lo,Math.min(a,b)));if(bot<=top)return;const xs=i0>=0?x(i0):pad.l;g+=`<rect x="${xs.toFixed(1)}" y="${top.toFixed(1)}" width="${(pad.l+iw-xs).toFixed(1)}" height="${(bot-top).toFixed(1)}" fill="${col}" fill-opacity=".14" stroke="${col}" stroke-opacity=".5"/><text x="${(pad.l+iw-3).toFixed(1)}" y="${(top+9).toFixed(1)}" font-size="9" fill="${col}" direction="rtl" text-anchor="start">${esc(lab)}</text>`;};
 const idx=t=>bars.findIndex(b=>b.t>=t);
 if(L){
  if(smcOn('psych'))L.psych.forEach(z=>line(z.p,'#8c98a9',z.major?'':'2 3',z.major?'עגול':'',z.major?1:.6));
  if(smcOn('fib')&&L.fib)L.fib.lv.forEach(z=>line(z.p,'#c79bff','6 3','פיבו '+z.r));
  if(smcOn('pdhl')&&L.pd){line(L.pd.h,'#5b8def','8 3','PDH');line(L.pd.l,'#5b8def','8 3','PDL');}
  if(smcOn('pwhl')&&L.pw){line(L.pw.h,'#e0a84a','10 4','PWH');line(L.pw.l,'#e0a84a','10 4','PWL');}
  if(smcOn('liquidity'))L.eq.filter(z=>z.status!=='broken').forEach(z=>line(z.level,'#f0616d','3 2',(z.type==='eqh'?'EQH':'EQL')+(z.status==='swept'?' (נסחף)':''),1.4));
  if(smcOn('fvg'))L.fvg.filter(z=>z.status!=='filled').forEach(z=>box(z.lo,z.hi,idx(z.t),z.type==='bull'?'#3ecf8e':'#f0616d',(z.type==='bull'?'FVG ▲':'FVG ▼')+(z.status==='partial'?' חלקי':'')));
  if(smcOn('bos')&&L.ms.last&&idx(L.ms.last.t)>=0){const m=L.ms.last,xi=x(idx(m.t));if(inR(m.level))g+=`<line x1="${(xi-40).toFixed(1)}" x2="${xi.toFixed(1)}" y1="${y(m.level).toFixed(1)}" y2="${y(m.level).toFixed(1)}" stroke="#ffd166" stroke-width="2"/><text x="${(xi-40).toFixed(1)}" y="${(y(m.level)+(m.d>0?-4:11)).toFixed(1)}" font-size="10" fill="#ffd166" direction="ltr">${m.kind} ${m.d>0?'▲':'▼'}</text>`;}
 }
 (marks||SMCV.marks).forEach(m=>{if(m.lo!=null)box(m.lo,m.hi,-1,'#ffffff','◆ '+(m.label||''));else line(m.p,'#ffffff','', '◆ '+(m.label||''),2);});
 let c='';bars.forEach((b,i)=>{const up=b.c>=b.o,col=up?'#3ecf8e':'#f0616d',xi=x(i);c+=`<line x1="${xi.toFixed(1)}" x2="${xi.toFixed(1)}" y1="${y(b.h).toFixed(1)}" y2="${y(b.l).toFixed(1)}" stroke="${col}"/><rect x="${(xi-cw/2).toFixed(1)}" y="${y(Math.max(b.o,b.c)).toFixed(1)}" width="${cw.toFixed(1)}" height="${Math.max(1,Math.abs(y(b.o)-y(b.c))).toFixed(1)}" fill="${up?'none':col}" stroke="${col}"/>`;});
 return `<svg id="smcSvg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="גרף נרות עם רמות SMC" style="background:#0d1219;border-radius:10px;display:block;direction:ltr">${c}${g}<text x="${pad.l}" y="${H-4}" font-size="9" fill="#8c98a9" direction="ltr" unicode-bidi="embed">${new Date(t0).toLocaleDateString('he-IL',{day:'numeric',month:'numeric'})} → ${new Date(bars[n-1].t).toLocaleString('he-IL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jerusalem'})}</text></svg>`;}
function renderSmcChart(){const box=$('smcCard');if(!box)return;if(!smcAnyOn()&&!SMCV.marks.length){box.style.display='none';box.innerHTML='';return;}box.style.display='';
 const a=currentAsset,s=SIG[a],p=ASSET_PROFILES[a];if(!s||!s.tfs){box.innerHTML='<h3>רמות SMC על הגרף</h3><p class="muted small">ממתין לנתונים…</p>';return;}
 const tfs=SMC_TFS.filter(k=>s.tfs[k]);if(!tfs.includes(SMCV.tf))SMCV.tf=tfs.includes('H1')?'H1':tfs[0];const o=s.tfs[SMCV.tf];if(!o){box.innerHTML='';return;}
 const bars=o.X.raw.slice(0,o.X.lc+1),L=smcForTf(a,SMCV.tf),show=bars.slice(-SMC_CFG.win);
 const leg=L?[smcOn('liquidity')&&`נזילות: ${L.eq.filter(z=>z.status==='active').length} פעילות`,smcOn('fvg')&&`FVG פתוחים: ${L.fvg.filter(z=>z.status==='open').length}`,smcOn('bos')&&(L.ms.last?`${L.ms.last.kind} אחרון ${L.ms.last.d>0?'▲ למעלה':'▼ למטה'} ב-${fmtP(L.ms.last.level)}`:'אין BOS/CHoCH בחלון'),smcOn('pwhl')&&!L.pw&&'PWH/PWL: לא זמין (אין נרות לשבוע שעבר)'].filter(Boolean):[];
 box.innerHTML=`<div class="card-header"><h3>רמות SMC על הגרף · ${esc(p.short||a)}</h3><div class="tf-bar">${tfs.map(k=>`<button class="tf-btn ${k===SMCV.tf?'active':''}" onclick="SMCV.tf='${k}';renderSmcChart()">${k}</button>`).join('')}</div></div>
 ${L?smcChartSvg(show,L,760,340,SMCV.markAsset===a?SMCV.marks:[]):'<p class="muted small">אין מספיק נרות סגורים לחישוב.</p>'}
 ${SMCV.marks.length&&SMCV.markAsset===a?`<p class="small" style="margin-top:6px">◆ סימון לבן מהשיחה בחדר הניתוחים: ${esc(SMCV.markNote)} <button class="mini-btn" onclick="SMCV.marks=[];renderSmcChart()">נקה סימון</button></p>`:''}
 <p class="small" style="margin-top:6px">${leg.map(esc).join(' · ')}</p>
 <p class="muted small">${SMC_CFG.win} הנרות הסגורים האחרונים. מקור: ${esc(s.src?s.src.label:'')} · עודכן ${new Date(s.ts).toLocaleTimeString('he-IL',{timeZone:'Asia/Jerusalem',hour:'2-digit',minute:'2-digit'})}. קווים מקווקווים שונים לכל סוג רמה, ושם הרמה כתוב לידה. מתגים בסקטור "ניסויים".</p>`;}
