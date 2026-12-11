/* איתותים · תרחישי לייב (מה מחכים לראות) */
/* ===== MultiDesk Pro | תרחישי לייב (מה מחכים לראות) + ייצוא נתונים לשליחה ===== */
const LSS={wait:['ממתין','b-lo'],near:['קרוב לטריגר','b-md'],armed:['סוויפ זוהה, מחכים לשחזור','b-md'],fired:['הופעל','b-w'],hit:['הושג יעד','b-w'],failed:['בוטל / נכשל','b-hi']};
function lsMapEv(asset){
  const out={ok:false};if(typeof MP==='undefined'||!MP.snap||!MP.on)return out;const p=ASSET_PROFILES[asset];if(!p||MP.sym!==p.bm||Date.now()-MP.snap.t>60000)return out;
  const sn=MP.snap,bin=MP.bin||1,qs=Array.from(sn.q).filter(v=>v>0).sort((a,b)=>a-b),med=qs.length?qs[Math.floor(qs.length/2)]:0;
  const walls=[];for(let k=0;k<sn.i.length;k++){if(med&&sn.q[k]>=6*med)walls.push({p:(sn.i[k]+.5)*bin,usd:sn.q[k]});}
  const H=MP.H.slice(-60);let cvd=0;H.forEach(h=>{cvd+=(h.bu||0)-(h.su||0);});
  const t0=Date.now()-15*60000;let lL=0,lS=0;(MP.liqs||[]).forEach(l=>{if(l.t>=t0){if(l.long)lL+=l.usd;else lS+=l.usd;}});
  return {ok:true,walls,cvd,lL,lS,mid:sn.mid};
}
function lsUsd(v){return v>=1e6?(v/1e6).toFixed(1)+'M$':(v/1e3).toFixed(0)+'K$';}
function lsBuild(asset){
  const s=SIG[asset];if(!s||!s.tfs||!s.tfs.H1)return null;const X=s.tfs.H1.X,lc=X.lc,n=X.n-1,px=X.C[n],at=gATR(X)[lc]||px*.003,vma=gVMA(X);
  const an=AN[asset]&&AN[asset].tf;if(!an||!an.H1)return null;
  const all=r=>[...(an.H1?an.H1[r]:[]),...(an.H4?an.H4[r]:[])].map(x=>x.p).concat(typeof lsAiLv==='function'?lsAiLv(asset,r,px):[]);
  const dd=(a,asc)=>{const o=[];a.sort((x,y)=>asc?x-y:y-x).forEach(v=>{if(!o.length||Math.abs(v-o[o.length-1])>.3*at)o.push(v);});return o;};
  const res=dd(all('res').filter(p=>p>=px-3*at),true),sup=dd(all('sup').filter(p=>p<=px+3*at),false);
  if(!res.length||!sup.length)return {list:[],px,at,msg:'אין מספיק רמות תמיכה והתנגדות קרובות.'};
  const hb=((s.tfs.H4?s.tfs.H4.bias:0)+(s.tfs.Daily?s.tfs.Daily.bias:0))/2,ev=lsMapEv(asset),T=X.T;
  const defs=[];
  {const lv=res[0];defs.push({id:'bol',d:1,name:'פריצת התנגדות (לונג)',lv,tgt:Math.max(res[1]||0,lv+1.5*at),inv:lv-.5*at,kind:'brk',txt:'סגירת נר H1 מעל '+fmtP(lv)});}
  {const lv=sup[0];defs.push({id:'bos',d:-1,name:'שבירת תמיכה (שורט)',lv,tgt:Math.min(sup[1]||1e18,lv-1.5*at),inv:lv+.5*at,kind:'brk',txt:'סגירת נר H1 מתחת ל-'+fmtP(lv)});}
  {const lv=sup[0];const tg=res[0]&&res[0]-lv>=1.2*at?res[0]:lv+1.5*at;defs.push({id:'swl',d:1,name:'סוויפ נזילות ושחזור (לונג)',lv,tgt:tg,inv:lv-1*at,kind:'swp',txt:'ירידה מתחת ל-'+fmtP(lv)+' ואז סגירת H1 חזרה מעליו'});}
  {const lv=res[0];const tg=sup[0]&&lv-sup[0]>=1.2*at?sup[0]:lv-1.5*at;defs.push({id:'sws',d:-1,name:'סוויפ נזילות ושחזור (שורט)',lv,tgt:tg,inv:lv+1*at,kind:'swp',txt:'עלייה מעל '+fmtP(lv)+' ואז סגירת H1 חזרה מתחתיו'});}
  const j0=Math.max(2,lc-11),list=defs.map(sc=>{
    const d=sc.d,lv=sc.lv;let st='wait',fj=-1,sw=null,note='';
    const dist=d>0?(sc.kind==='brk'?lv-px:px-lv)/at:(sc.kind==='brk'?px-lv:lv-px)/at;
    if(sc.kind==='brk'){for(let j=lc;j>=j0;j--){const crossed=d>0?(X.C[j]>lv&&X.C[j-1]<=lv):(X.C[j]<lv&&X.C[j-1]>=lv);if(crossed){fj=j;break;}}
      if(fj>=0){st='fired';for(let k=fj+1;k<=n;k++){if(d>0?X.L[k]<=sc.inv:X.H[k]>=sc.inv){st='failed';break;}if(d>0?X.H[k]>=sc.tgt:X.L[k]<=sc.tgt){st='hit';break;}}
        if(st==='fired'&&(d>0?px<lv:px>lv))st='failed';}
      else st=dist<.5&&dist>=0?'near':'wait';}
    else{let aj=-1;for(let j=j0;j<=n;j++){if(d>0?X.L[j]<lv-.05*at:X.H[j]>lv+.05*at){aj=j;break;}}
      if(aj>=0){sw=d>0?Math.min(...X.L.slice(aj,n+1)):Math.max(...X.H.slice(aj,n+1));sc.inv=d>0?sw-.2*at:sw+.2*at;let rj=-1;for(let k=aj;k<=lc;k++){if(d>0?X.C[k]>lv:X.C[k]<lv){rj=k;break;}}
        if(rj>=0){fj=rj;st='fired';for(let k=rj+1;k<=n;k++){if(d>0?X.L[k]<=sc.inv:X.H[k]>=sc.inv){st='failed';break;}if(d>0?X.H[k]>=sc.tgt:X.L[k]<=sc.tgt){st='hit';break;}}}
        else st=(n-aj>3&&(d>0?X.C[n]<lv:X.C[n]>lv))?'failed':'armed';}
      else st=Math.abs(dist)<.6?'near':'wait';}
    /* עדויות */
    const E=[];let sc2=0;
    if(d*hb>=.2){E.push(['g','עם הטיית H4 ו-Daily']);sc2++;}else if(d*hb<=-.2){E.push(['r','נגד הטיית H4 ו-Daily']);sc2--;}else E.push(['m','הטיית H4 ו-Daily ניטרלית']);
    if(fj>=0&&vma[fj]){const q=X.V[fj]/vma[fj];if(q>=1.2){E.push(['g','נפח בנר ההפעלה פי '+q.toFixed(1)+' מהממוצע']);sc2++;}else if(q<.8){E.push(['r','נפח חלש בנר ההפעלה']);sc2--;}}
    if(ev.ok){
      const ahead=ev.walls.filter(w=>d>0?(w.p>lv&&w.p<=sc.tgt):(w.p<lv&&w.p>=sc.tgt)).sort((a,b)=>b.usd-a.usd)[0];
      if(ahead&&sc.kind==='brk'){E.push(['r',(d>0?'קיר מכירה':'קיר קנייה')+' בדרך ליעד: '+fmtP(ahead.p)+' ('+lsUsd(ahead.usd)+')']);sc2--;}
      const back=ev.walls.filter(w=>d>0?(w.p<lv&&w.p>=lv-1.2*at):(w.p>lv&&w.p<=lv+1.2*at)).sort((a,b)=>b.usd-a.usd)[0];
      if(back){E.push(['g',(d>0?'קיר קנייה':'קיר מכירה')+' ליד הרמה: '+fmtP(back.p)+' ('+lsUsd(back.usd)+')'+(sc.kind==='swp'?' (נזילות שנאספת בסוויפ)':' (תומך)')]);if(sc.kind==='brk')sc2++;}
      if(ev.cvd*d>0){E.push(['g','לחץ '+(d>0?'קנייה':'מכירה')+' אגרסיבי בדקות האחרונות (CVD)']);sc2++;}else if(ev.cvd*d<0){E.push(['r','לחץ '+(d>0?'מכירה':'קנייה')+' אגרסיבי בדקות האחרונות (CVD)']);sc2--;}
      if(ev.lL+ev.lS>0)E.push(['m','ליקווידציות 15 דק׳: לונגים '+lsUsd(ev.lL)+' · שורטים '+lsUsd(ev.lS)]);
    }else E.push(['m','נתוני ספר פקודות: פתח את "גרף חי ומפות" לנכס הזה כדי להוסיף קירות, CVD וליקווידציות']);
    const q=sc2>=2?'חזק':sc2>=0?'בינוני':'חלש';
    return Object.assign({},sc,{st,fj,dist,E,q,t:fj>=0?T[fj]:0,key:asset+'|'+sc.id+'|'+(+lv).toPrecision(5)});
  });
  return {list,px,at,ev};
}
function lsLog(asset,L){
  try{appData.scenSeen=appData.scenSeen||{};appData.scenLog=appData.scenLog||[];let ch=false;const now=Date.now();
    L.forEach(x=>{const seen=appData.scenSeen[x.key];if(!seen){if(x.st==='wait'||x.st==='near'||x.st==='armed'){appData.scenSeen[x.key]=now;ch=true;}return;}
      if((x.st==='hit'||x.st==='failed')&&!appData.scenLog.some(l=>l.k===x.key&&l.t0===seen)&&x.t>=seen-36e5){appData.scenLog.unshift({cm:(appData.scenCm||{})[x.key]||null,k:x.key,a:asset,id:x.id,d:x.d,r:x.st==='hit'?1:0,t0:seen,t:now});ch=true;delete appData.scenSeen[x.key];}});
    const ks=Object.keys(appData.scenSeen);if(ks.length>80){ks.sort((a,b)=>appData.scenSeen[a]-appData.scenSeen[b]).slice(0,ks.length-80).forEach(k=>delete appData.scenSeen[k]);ch=true;}
    if(appData.scenLog.length>200)appData.scenLog.length=200;
    if(ch){try{localStorage.setItem(MD_KEY,JSON.stringify(appData));}catch(e){}}}catch(e){}
}
function lsHTML(asset){
  const B=lsBuild(asset);if(!B)return '<p class="muted small">ממתין לנתוני H1 ולרמות. המתן לסיום הטעינה.</p>';
  if(!B.list.length)return `<p class="muted small">${esc(B.msg||'')}</p>`;
  lsLog(asset,B.list);
  const L=appData.scenLog||[],mine=L.filter(l=>l.a===asset),hit=a=>a.length?Math.round(a.filter(l=>l.r).length/a.length*100)+'% ('+a.filter(l=>l.r).length+'/'+a.length+')':'אין עדיין';
  const order={fired:0,armed:1,near:2,wait:3,hit:4,failed:5};
  const rows=B.list.slice().sort((a,b)=>order[a.st]-order[b.st]).map(x=>{const [lab,cls]=LSS[x.st];const pr=x.d>0?'b-w':'b-hi';
    const prog=x.st==='fired'||x.st==='hit'?`<div class="muted small">הופעל ב-${new Date(x.t).toLocaleTimeString('he-IL',{timeZone:'Asia/Jerusalem',hour:'2-digit',minute:'2-digit'})} · מחיר עכשיו ${fmtP(B.px)}</div>`:`<div class="muted small">מרחק מהטריגר: ${Math.abs(x.dist).toFixed(1)} ATR${x.dist<0?' (כבר עבר)':''}</div>`;
    return `<div class="g-box" style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><div><span class="badge ${pr}">${x.d>0?'לונג':'שורט'}</span> <b>${x.name}</b></div><div><span class="badge ${cls}">${lab}</span> <span class="badge b-pu">איכות ${x.q}</span></div></div>
    <div class="small" style="margin-top:6px"><b class="ac">מחכים ל:</b> ${esc(x.txt)}${x.kind==='brk'?' ועם נפח':''} · <b class="g">יעד:</b> ${fmtP(x.tgt)} · <b class="r">ביטול:</b> ${x.kind==='swp'&&x.st!=='fired'&&x.st!=='hit'&&x.st!=='failed'?'מתחת/מעל קצה הסוויפ (ייקבע כשיתרחש)':fmtP(x.inv)}</div>${prog}
    ${(()=>{try{const r=cmtScen(asset,x,B.px);if(!r)return '';const k=Object.keys(CMTC.rev).find(z=>CMTC.rev[z]===r);return `<div class="cmt-chip" style="margin-top:6px" onclick="cmtScenOpen('${k}')"><span class="cmt-seal">${r.score}</span><span>הוועדה${x.st==='fired'?'':' (אם יופעל)'}: <b class="${r.v==='לבצע'?'g':r.v==='לוותר'?'r':''}">${r.v}</b></span><span class="muted small">פרוטוקול ›</span></div>`;}catch(e){return '';}})()}<div class="small" style="margin-top:4px">${x.E.map(([c,t])=>`<span class="${c==='g'?'g':c==='r'?'r':'muted'}">• ${esc(t)}</span>`).join(' &nbsp; ')}</div></div>`;}).join('');
  return `<p class="doc" style="margin-bottom:8px">אלה התנאים שמחכים לראות בגרף, לא המלצות. כל תרחיש נבנה מהרמות של H1/H4 ומתעדכן לפי הנרות, ומקבל "איכות" לפי הטיית טיים-פריים גבוה, נפח ו (כשהגרף החי פתוח) קירות בספר הפקודות, CVD וליקווידציות. <span class="muted">CVD = הפרש בין קנייה אגרסיבית למכירה אגרסיבית. סוויפ = חציית רמה קצרה כדי לאסוף סטופים וחזרה.</span></p>${rows}
  <p class="muted small">מעקב אמיתי: תרחישים שהוצגו ואז הסתיימו (${L.length} סה״כ): ${hit(L)} הגיעו ליעד לפני הביטול. בנכס הזה: ${hit(mine)}. דגימה קטנה, אל תסיק ממנה מוקדם.</p>`;
}
function liveScenCard(asset){return `<div class="card" id="lsSig"><div class="card-header"><h3><span class="live-dot"></span>תרחישי לייב: מה מחכים לראות</h3></div>${lsHTML(asset)}</div>`;}
function renderLS(){const a=currentAsset;const e=$('lsCard');if(e)e.innerHTML=`<div class="card-header"><h3><span class="live-dot"></span>תרחישי לייב: מה מחכים לראות (${esc(ASSET_PROFILES[a].short)})</h3></div>${lsHTML(a)}`;const g=$('lsSig');if(g)g.innerHTML=`<div class="card-header"><h3><span class="live-dot"></span>תרחישי לייב: מה מחכים לראות</h3></div>${lsHTML(a)}`;}
