/* גרפים · נרות עמוקים (1000) לפי דרישה וגרף SVG עם ממוצעים, רמות ומסלולי תרחיש */
/* ----- נתוני נרות עמוקים (1000) לפי דרישה, עם מטמון ----- */
const LV={cache:{},res:{},sel:{},busy:false,a:null,err:''};
async function lvFetch(a){const c=LV.cache[a];if(c&&Date.now()-c.t<3e5)return c;
 const [k1,k4,kd]=await Promise.all([getKlines(a,'1h',1000),getKlines(a,'4h',1000),getKlines(a,'1d',1000)]);if(!k1||!k4)return null;const o={t:Date.now(),k1,k4,kd};LV.cache[a]=o;return o;}
const lvTv=v=>v==='עולה'?1:v==='יורד'?-1:0;
function lvBuild(a,D){
 const r1=D.k1.data,r4=D.k4.data,rd=D.kd?D.kd.data:null,h1=analyze(r1),h4=analyze(r4),X4=mkX(r4,240),X1=mkX(r1,60);
 const ctx={h1,h4,e200:gEMA(X4,200)[X4.n-1],live:h1.price,ma:maCtxRaw(r1,r4)},M1=maCalc(r1.map(x=>x.c)),M4=maCalc(r4.map(x=>x.c)),Md=rd?maCalc(rd.map(x=>x.c)):null;
 const px=h1.price,atr=h1.atr,cost=((typeof COSTP!=='undefined'&&COSTP[ASSET_PROFILES[a].cat])||.001);
 const s1=maStackScore(M1,1).pts,s4=maStackScore(M4,1).pts,sd=Md?maStackScore(Md,1).pts:0;
 const T=Math.max(-1,Math.min(1,lvTv(h4.trend)*.35+lvTv(h1.trend)*.15+s4*.2+s1*.1+sd*.2)),dir=T>=0?1:-1,str=Math.abs(T);
 const ups=[...h1.res,...h4.res].map(x=>x.p).filter(v=>v>px).sort((x,y)=>x-y).filter((v,i,A)=>!i||v-A[i-1]>.3*atr),dns=[...h1.sup,...h4.sup].map(x=>x.p).filter(v=>v<px).sort((x,y)=>y-x).filter((v,i,A)=>!i||A[i-1]-v>.3*atr);
 const R1=ups[0]||px+2*atr,R2=ups[1]||R1+1.5*atr,S1=dns[0]||px-2*atr,S2=dns[1]||S1-1.5*atr;
 const e13=M1.rows[1].v,e50=M1.rows[2].v,hi12=Math.max(...r1.slice(-12).map(x=>x.h)),lo12=Math.min(...r1.slice(-12).map(x=>x.l));
 const rg=(Math.max(...r1.slice(-24).map(x=>x.h))-Math.min(...r1.slice(-24).map(x=>x.l)))/atr,rsi=h1.rsi;
 const vr=(()=>{const v=r1.map(x=>x.v),a6=v.slice(-6).reduce((p,q)=>p+q,0)/6,a48=v.slice(-48).reduce((p,q)=>p+q,0)/48;return a48?a6/a48:1;})();
 const mk=(id,name,d,en,st,trig,inval,why)=>{let risk=Math.abs(en-st);const mn=Math.max(.8*atr,8*cost*en);if(risk<mn)risk=mn;st=en-d*risk;const tp=[1.5,2.5,4].map(m=>en+d*m*risk);
  return {id,name,d,e:en,s:st,tp,risk,atrR:risk/atr,cr:cost*en/risk,trig,inval,why};};
 const SC=[];
 {const cands=[e13,e50].filter(v=>v!=null&&(dir>0?v<px:v>px)&&Math.abs(px-v)<=2.5*atr).sort((x,y)=>Math.abs(px-x)-Math.abs(px-y)),pb=cands[0]||px;
  SC.push(mk(1,'המשך מגמה',dir,pb,pb-dir*1.2*atr,pb===px?'כניסה במחיר הנוכחי, בכיוון המגמה הגבוהה':(dir>0?'נסיגה ל-':'עלייה ל-')+fmtP(pb)+' (EMA שעתי) וסגירת נר שמחזיקה',dir>0?'סגירה מתחת לסטופ או שבירת EMA50 שעתי':'סגירה מעל לסטופ או שבירת EMA50 שעתי','המגמה הגבוהה '+(dir>0?'עולה':'יורדת')+' (ציון '+(T>=0?'+':'')+T.toFixed(2)+'). נכנסים בנסיגה ולא רודפים.'));}
 {const lv=dir>0?R1:S1;SC.push(mk(2,'פריצת רמה',dir,lv+dir*.15*atr,lv-dir*.9*atr,'סגירת נר H1 '+(dir>0?'מעל ':'מתחת ל-')+fmtP(lv)+' עם נפח',dir>0?'חזרה מתחת לרמה':'חזרה מעל הרמה','הרמה הקרובה בכיוון המגמה. פריצה אמיתית דורשת נפח וסגירה, לא רק פתיל.'));}
 {const up=(R1-px)<(px-S1),lv=up?R1:S1,fd=up?-1:1;SC.push(mk(3,'דחייה מרמה (חזרה לטווח)',fd,lv-fd*.2*atr,lv+fd*.8*atr,'נר דחייה ב-'+fmtP(lv)+' (פתיל ארוך וסגירה חזרה לתוך הטווח)','סגירה '+(up?'מעל ':'מתחת ל-')+fmtP(lv+fd*-.8*atr*-1),'המחיר קרוב יותר ל'+(up?'התנגדות':'תמיכה')+'. אם הרמה מחזיקה, חוזרים לכיוון הנגדי.'));}
 {const fd=-dir,en=fd<0?(e50!=null?e50-.1*atr:px):(e50!=null?e50+.1*atr:px),st=fd<0?hi12+.2*atr:lo12-.2*atr;SC.push(mk(4,'היפוך מגמה',fd,en,st,'סגירת H1 '+(fd<0?'מתחת':'מעל')+' EMA50 שעתי ('+fmtP(e50)+') נגד המגמה הגבוהה','חזרה '+(fd<0?'מעל':'מתחת')+' לקצה האחרון ('+fmtP(fd<0?hi12:lo12)+')','תרחיש נגד המגמה הגבוהה. הסבירות נמוכה יותר, והסיכון גבוה יותר.'));}
 /* הסתברות יחסית (היוריסטיקה): כל גורם והנקודות שלו מוצגים */
 const nearL=(dist)=>Math.max(0,1-dist/(2*atr)),B=[[],[],[],[]],W=[0,0,0,0];
 const put=(i,l,v)=>{B[i].push([l,+v.toFixed(1)]);W[i]+=v;};
 put(0,'בסיס',28);put(0,'עוצמת המגמה הגבוהה',30*str);
 put(1,'בסיס',18);put(1,'קרבה לרמה',14*nearL(Math.abs((dir>0?R1:S1)-px)));put(1,'נפח עולה (פי '+vr.toFixed(1)+')',10*Math.max(0,Math.min(1,vr-1)));put(1,'עוצמת המגמה',8*str);
 const rx=(rsi>68&&SC[2].d<0)||(rsi<32&&SC[2].d>0);put(2,'בסיס',14);put(2,'שוק ללא מגמה חזקה',22*(1-str));put(2,rx?'RSI קיצוני לכיוון הדחייה':'RSI לא קיצוני',rx?8:0);put(2,rg<5?'טווח צר ב-24 שעות':'טווח רחב',rg<5?6:0);
 const cr=(dir>0&&h1.trend==='יורד')||(dir<0&&h1.trend==='עולה');put(3,'בסיס',8);put(3,cr?'השעתי כבר נגד המגמה הגבוהה':'השעתי עם המגמה הגבוהה',cr?18:0);put(3,'RSI קיצוני',(rsi>70||rsi<30)?10:0);put(3,'מגמה חלשה',10*(1-str));
 const tot=W.reduce((p,q)=>p+q,0);SC.forEach((s,i)=>{s.p=Math.round(W[i]/tot*100);s.B=B[i];});
 const dp=100-SC.reduce((p,s)=>p+s.p,0);SC[0].p+=dp;
 const ev=(typeof cmtEvents==='function'?cmtEvents(a):[]).find(e=>e.ts>Date.now()-36e5&&e.ts<Date.now()+8*36e5)||null,anaOk=typeof cmtAnaOk==='function'&&cmtAnaOk(Date.now());
 SC.forEach(s=>{try{s.P=cmtCore({a,dir:s.d>0?'long':'short',e:s.e,s:s.s,t:s.tp[1]},ctx,{noRiskState:true,noAna:!anaOk,evH:8});s.P.src='live';s.P.name=s.name;}catch(e){s.P=null;}});
 return {t:Date.now(),a,px,atr,T,dir,str,SC,lv:{R1,R2,S1,S2},lvReal:{R1:ups[0]!=null,R2:ups[1]!=null,S1:dns[0]!=null,S2:dns[1]!=null},M:{h1:M1,h4:M4,d:Md},r1,ev,src:D.k1.src.label||'Binance',nb:{h1:r1.length,h4:r4.length,d:rd?rd.length:0}};}
async function lvRun(){const a=LV.a||currentAsset;if(LV.busy)return;LV.busy=true;LV.err='';agRender();
 try{const D=await lvFetch(a);if(!D)throw 'לא הצלחתי למשוך נרות לנכס הזה. נסה שוב בעוד רגע.';const R=lvBuild(a,D);LV.res[a]=R;LV.sel[a]=0;
  appData.lvLog=appData.lvLog||[];appData.lvLog.unshift({t:R.t,a,px:R.px,p:R.SC.map(s=>s.p),d:R.SC.map(s=>s.d),v:R.SC.map(s=>s.P?s.P.v:null)});if(appData.lvLog.length>40)appData.lvLog.length=40;saveData();}
 catch(e){LV.err=typeof e==='string'?e:'שגיאה בהרצה: '+(e&&e.message||e);}
 LV.busy=false;agRender();}
function lvPick(i){const a=LV.a||currentAsset;LV.sel[a]=i;agRender();}
function lvOpen(i){const R=LV.res[LV.a||currentAsset];if(!R||!R.SC[i].P)return;PV.cur=R.SC[i].P;PV.err='';AG.view='pos';agRender();setTimeout(()=>window.scrollTo({top:0,behavior:'smooth'}),60);}
/* ----- גרף SVG: נרות, ממוצעים, רמות, מסלולי התרחיש ----- */
function lvChart(R,si){const N=90,r=R.r1.slice(-N),W=880,H=400,pad=14,x1=W-175,cw=(x1-8)/r.length,s=R.SC[si];
 let hi=Math.max(...r.map(x=>x.h)),lo=Math.min(...r.map(x=>x.l));[s.e,s.s,s.tp[1]].forEach(v=>{if(v>hi)hi=v;if(v<lo)lo=v;});const sp=(hi-lo)||1;hi+=sp*.04;lo-=sp*.04;
 const y=v=>pad+(hi-v)/(hi-lo)*(H-2*pad),xi=i=>8+i*cw+cw/2;let g='';
 [R.lv.R1,R.lv.R2,R.lv.S1,R.lv.S2].forEach((v,i)=>{if(v>lo&&v<hi)g+=`<line x1="8" x2="${x1}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${i<2?'#f0616d':'#3ecf8e'}" stroke-opacity=".45" stroke-dasharray="4 4"/><text x="${x1+4}" y="${(y(v)+3).toFixed(1)}" fill="${i<2?'#f0616d':'#3ecf8e'}" font-size="10">${i<2?'R':'S'}${i%2+1} ${fmtP(v)}</text>`;});
 r.forEach((c,i)=>{const up=c.c>=c.o,col=up?'#3ecf8e':'#f0616d',x=xi(i);g+=`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${y(c.h).toFixed(1)}" y2="${y(c.l).toFixed(1)}" stroke="${col}" stroke-width="1"/><rect x="${(x-cw*.35).toFixed(1)}" y="${Math.min(y(c.o),y(c.c)).toFixed(1)}" width="${(cw*.7).toFixed(1)}" height="${Math.max(1,Math.abs(y(c.o)-y(c.c))).toFixed(1)}" fill="${col}"/>`;});
 const off=R.M.h1.n-r.length;let leg='';R.M.h1.rows.forEach(m=>{let d='',pen=false;if(m.ok){for(let i=0;i<r.length;i++){const v=m.a[off+i];if(v==null||v<lo||v>hi){pen=false;continue;}d+=(pen?'L':'M')+xi(i).toFixed(1)+' '+y(v).toFixed(1)+' ';pen=true;}}
  if(d)g+=`<path d="${d}" fill="none" stroke="${MAC[m.p]}" stroke-width="1.3" opacity=".9"/>`;leg+=`<span style="color:${MAC[m.p]};margin-inline-end:10px">● EMA${m.p}${!m.ok?' (אין מספיק נרות)':!d?' (מחוץ לטווח הגרף)':''}</span>`;});
 const lx=xi(r.length-1),py=y(R.px),ex=x1+28,col=s.d>0?'#3ecf8e':'#f0616d';
 g+=`<line x1="${x1}" x2="${W-6}" y1="${y(s.e).toFixed(1)}" y2="${y(s.e).toFixed(1)}" stroke="#6ea8fe" stroke-width="1.4"/><text x="${W-8}" y="${(y(s.e)-3).toFixed(1)}" fill="#6ea8fe" font-size="10" text-anchor="end">E ${fmtP(s.e)}</text>`;
 g+=`<line x1="${x1}" x2="${W-6}" y1="${y(s.s).toFixed(1)}" y2="${y(s.s).toFixed(1)}" stroke="#f0616d" stroke-width="1.4"/><text x="${W-8}" y="${(y(s.s)+11).toFixed(1)}" fill="#f0616d" font-size="10" text-anchor="end">SL ${fmtP(s.s)}</text>`;
 s.tp.forEach((v,i)=>{g+=`<line x1="${x1}" x2="${W-6}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="#3ecf8e" stroke-opacity="${1-i*.2}" stroke-dasharray="3 3"/><text x="${W-8}" y="${(y(v)-3).toFixed(1)}" fill="#3ecf8e" font-size="10" text-anchor="end">T${i+1} ${fmtP(v)}</text>`;});
 g+=`<polyline points="${lx.toFixed(1)},${py.toFixed(1)} ${ex},${y(s.e).toFixed(1)} ${x1+85},${y(s.tp[0]).toFixed(1)} ${W-70},${y(s.tp[1]).toFixed(1)}" fill="none" stroke="#3ecf8e" stroke-width="2" stroke-dasharray="6 4"/>`;
 g+=`<polyline points="${ex},${y(s.e).toFixed(1)} ${x1+70},${y(s.s).toFixed(1)}" fill="none" stroke="#f0616d" stroke-width="2" stroke-dasharray="6 4"/><circle cx="${lx.toFixed(1)}" cy="${py.toFixed(1)}" r="3.5" fill="#fff"/><text x="${(lx-6).toFixed(1)}" y="${(py-8).toFixed(1)}" fill="#fff" font-size="10" text-anchor="end">${fmtP(R.px)}</text>`;
 return `<div style="overflow-x:auto"><svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:640px;height:auto;direction:ltr;background:rgba(0,0,0,.18);border-radius:10px">${g}</svg></div><div class="small" style="margin-top:6px">${leg}</div><div class="muted small">ירוק מקווקו: מסלול ההצלחה (עד T2). אדום מקווקו: מסלול הכישלון (סטופ). הקווים הם מסלולי תכנון ולא תחזית מחיר.</div>`;}
