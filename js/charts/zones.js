/* גרפים · אזורי היצע וביקוש */
/* ===== אזורי היצע וביקוש ===== */
function findZones(X,tfName){const n=X.n,at=gATR(X),Z=[];const o=X.O,h=X.H,l=X.L,c=X.C;
 for(let i=4;i<n-1;i++){const a=at[i-1];if(!a||a<=0)continue;const body=Math.abs(c[i]-o[i]);if(body<1.6*a)continue;const up=c[i]>o[i];
  let bs=i-1,k=0;while(k<3&&bs>=1&&Math.abs(c[bs]-o[bs])<0.6*at[Math.max(0,bs-1)]+1e-12){bs--;k++;}if(k===0)continue;
  let lo=Infinity,hi=-Infinity;for(let j=bs+1;j<=i-1;j++){lo=Math.min(lo,l[j]);hi=Math.max(hi,h[j]);}
  if(!(hi>lo)||(hi-lo)>2.2*a)continue;
  let st='fresh',tests=0;for(let j=i+1;j<n;j++){if(up){if(c[j]<lo){st='broken';break;}if(l[j]<=hi){tests++;st='tested';}}else{if(c[j]>hi){st='broken';break;}if(h[j]>=lo){tests++;st='tested';}}}
  if(st==='broken')continue;Z.push({type:up?'demand':'supply',lo,hi,st,tests,age:n-1-i,t:X.T?X.T[i]:null});}
 return Z;}
function renderZones(){const box=$('zonesCard');if(!box)return;const s=SIG[currentAsset];if(!s||!s.tfs){box.innerHTML='<h3>אזורי היצע וביקוש</h3><p class="muted small">ממתין לנתונים חיים…</p>';return;}
 const tfs=TFORD.filter(k=>s.tfs[k]);if(!tfs.includes(ZN.tf))ZN.tf=tfs.includes('H4')?'H4':tfs[0];const o=s.tfs[ZN.tf];if(!o){return;}
 const X=o.X,price=X.C[X.n-1],Z=findZones(X,ZN.tf),dem=Z.filter(z=>z.type==='demand'&&z.hi<=price).sort((a,b)=>b.hi-a.hi).slice(0,3),sup=Z.filter(z=>z.type==='supply'&&z.lo>=price).sort((a,b)=>a.lo-b.lo).slice(0,3);
 const row=(z)=>{const d=z.type==='demand'?(price-z.hi)/price*100:(z.lo-price)/price*100;return `<tr><td>${z.type==='demand'?'<span class="g">🟢 ביקוש</span>':'<span class="r">🔴 היצע</span>'}</td><td>${fmtP(z.lo)} – ${fmtP(z.hi)}</td><td>${d.toFixed(2)}%</td><td>${z.st==='fresh'?'טרי (לא נגעו)':'נבדק '+z.tests+' פעמים'}</td><td class="muted">לפני ${z.age} נרות</td></tr>`;};
 box.innerHTML=`<div class="card-header"><h3>אזורי היצע וביקוש (${ASSET_PROFILES[currentAsset].name})</h3><div class="tf-bar">${tfs.map(k=>`<button class="tf-btn ${k===ZN.tf?'active':''}" onclick="ZN.tf='${k}';renderZones()">${k}</button>`).join('')}</div></div>
 <p class="muted small" style="margin-bottom:8px">מחיר נוכחי: <b>${fmtP(price)}</b>. אזור הוא מקום שבו המחיר נח כמה נרות ואז זינק או צנח בכוח. הסיבה: שם נותרו הוראות קנייה או מכירה שלא מומשו, והמחיר נוטה להגיב כשהוא חוזר אליהם. אזור "טרי" לא נבדק מאז, ולכן נחשב חזק יותר.</p>
 ${(dem.length||sup.length)?`<div class="table-wrapper"><table style="min-width:480px"><thead><tr><th>סוג</th><th>טווח מחירים</th><th>מרחק</th><th>מצב</th><th>גיל</th></tr></thead><tbody>${sup.slice().reverse().map(row).join('')}<tr><td colspan="5" style="text-align:center;background:var(--accent-soft)"><b>▶ מחיר עכשיו ${fmtP(price)}</b></td></tr>${dem.map(row).join('')}</tbody></table></div>`:'<p class="muted">לא נמצאו אזורים שלמים בטיים-פריים הזה.</p>'}
 <p class="muted small" style="margin-top:6px">אזור שהמחיר סגר מעבר אליו נמחק אוטומטית. זה כלי עזר לסימון רמות, לא איתות כניסה בפני עצמו.</p>`;}
