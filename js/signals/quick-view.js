/* איתותים · חלון 'מבט מהיר' על הנכס הנוכחי */
/* ===== מבט מהיר ===== */
function openQuick(){const m=$('quickModal');if(!m)return;renderQuick();m.classList.add('open');}
function renderQuick(){const a=currentAsset,p=ASSET_PROFILES[a],s=SIG[a],b=$('quickBody');if(!b)return;
 if(!s||!s.tfs){b.innerHTML=`<h3>${p.name}</h3><p class="muted">ממתין לנתונים חיים…</p>`;return;}
 const tfs=TFORD.filter(k=>s.tfs[k]),o0=s.tfs[tfs[0]],price=o0?o0.X.C[o0.X.n-1]:null;
 const chips=tfs.map(k=>{const v=s.tfs[k].bias,c=v>0.15?'g':v<-0.15?'r':'muted';return `<div class="chip"><span class="muted">${k}</span> <b class="${c}">${v>0.15?'▲ שורי':v<-0.15?'▼ דובי':'● ניטרלי'}</b></div>`;}).join('');
 let L=[];try{L=liveList(a,60,false);}catch(e){}const t=L[0];
 const live=$('dnaLive')?$('dnaLive').textContent:'';
 b.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3>${p.emoji} ${p.name}</h3><select onchange="selectAsset(this.value);renderQuick()">${Object.keys(ASSET_PROFILES).map(k=>`<option value="${k}"${k===a?' selected':''}>${ASSET_PROFILES[k].name}</option>`).join('')}</select></div>
 <div style="font-size:2.1rem;font-weight:800;margin:10px 0" class="ac">${fmtP(price)}</div>
 <div class="muted small" style="margin-bottom:6px">הטיית מגמה לפי טיים-פריים</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${chips}</div>
 <div class="muted small" style="margin-bottom:4px">האיתות החזק ביותר כרגע</div>
 ${t?`<div class="card" style="margin:0 0 12px;cursor:pointer" onclick="closeQuick();openSig('${t.key}')"><b class="${t.d>0?'g':'r'}">${t.d>0?'🟢 לונג':'🔴 שורט'} · ${t.tf}</b> · ציון ${t.score} (${t.grade})<div class="small" style="margin-top:6px">כניסה ${fmtP(t.e)} · סטופ ${fmtP(t.sl)} · יעד ראשון ${fmtP(t.tp[0])}</div></div>`:'<div class="muted" style="margin-bottom:12px">אין כרגע איתות פעיל חזק מספיק. זה גם מידע.</div>'}
 <div class="muted small" style="margin-bottom:4px">מצב השוק</div><div class="g" style="font-weight:700">${esc(live)||'—'}</div>`;}
function closeQuick(){const m=$('quickModal');if(m)m.classList.remove('open');}
