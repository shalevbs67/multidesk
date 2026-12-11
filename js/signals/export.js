/* איתותים · ייצוא היסטוריה ודוח לשליחה */
/* ===== ייצוא היסטוריה לשליחה ===== */
function exportReportData(){
  const S=(appData.signals||[]).filter(s=>s.src!=='backfill'&&(s.done||s.st!=='open')&&isFinite(s.R));
  const rows=S.map(s=>[s.asset,s.tf,s.d>0?'L':'S',s.score,s.grade,s.eng==='CEO'?'CEO':'C',s.st,+(+s.R).toFixed(2),(s.fams||[]).slice(0,4).map(f=>f[0]).join('+'),new Date(s.t).toISOString().slice(0,16),s.cm?s.cm.v:'',s.cm?s.cm.sc:null]);
  const tot=S.reduce((a,s)=>(a.R+=s.R,a.w+=s.R>0?1:0,a),{R:0,w:0});
  return {app:'MultiDeskPro',at:new Date().toISOString(),costModel:COSTP,closedLive:S.length,wins:tot.w,netR:+tot.R.toFixed(2),cols:['asset','tf','dir','score','grade','eng','status','R','families','time','committee','cmScore'],rows,
    scenLog:(appData.scenLog||[]).slice(0,80).map(l=>[l.a,l.id,l.r,new Date(l.t).toISOString().slice(0,16)]),realFam:realFam()};
}
function exportReportCopy(){const t=JSON.stringify(exportReportData());if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(()=>toast('הועתק. הדבק את זה בצ׳אט איתי.'),()=>toast('לא הצלחתי להעתיק. השתמש בהורדה.'));}else toast('הדפדפן לא מאפשר העתקה. השתמש בהורדה.');}
function exportReportFile(){const b=new Blob([JSON.stringify(exportReportData(),null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='MultiDesk-report-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
