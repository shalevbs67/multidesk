/* אפליקציה · בורר הנכסים בסרגל העליון */
/* ===== בורר נכסים ===== */
function apPrice(k){const s=SIG[k];if(!s||!s.tfs)return '';const o=s.tfs.H1||s.tfs.M15||s.tfs.H4;if(!o)return '';return fmtP(o.X.C[o.X.n-1]);}
function apMono(k){const p=ASSET_PROFILES[k];return (p.mono||k.replace(/USD$|USDT$/,'').slice(0,3)).toUpperCase();}
function renderAssetPick(q){const box=$('assetPick');if(!box)return;const cur=ASSET_PROFILES[currentAsset];q=(q||'').trim().toLowerCase();
 const cats={};Object.keys(ASSET_PROFILES).forEach(k=>{const p=ASSET_PROFILES[k];if(q&&!(k.toLowerCase().includes(q)||p.name.toLowerCase().includes(q)||(p.short||'').toLowerCase().includes(q)))return;(cats[p.catName]=cats[p.catName]||[]).push(k);});
 const list=Object.keys(cats).map(c=>`<div class="ap-g">${esc(c)}</div>`+cats[c].map(k=>{const p=ASSET_PROFILES[k];return `<div class="ap-row ${k===currentAsset?'sel':''}" onclick="selectAsset('${k}');apClose()"><div class="ap-mono">${esc(apMono(k))}</div><div class="ap-t"><b>${esc(p.name)}</b><span>${k}</span></div><div class="ap-px">${apPrice(k)}</div></div>`;}).join('')).join('')||'<div class="muted small" style="padding:10px">לא נמצא נכס.</div>';
 const open=box.classList.contains('open');
 box.innerHTML=`<button class="ap-btn" onclick="apToggle(event)"><div class="ap-mono">${esc(apMono(currentAsset))}</div><div class="ap-t"><b>${esc(cur.name)}</b><span>${currentAsset} · לחץ להחלפת נכס</span></div><div class="ap-px">${apPrice(currentAsset)}</div><span class="ap-car">▾</span></button><div class="ap-pop"><input class="ap-q" id="apQ" placeholder="חיפוש נכס…" value="${esc(q)}" oninput="renderAssetPick(this.value);const e=$('apQ');if(e){e.focus();try{e.setSelectionRange(e.value.length,e.value.length);}catch(x){}}">${list}</div>`;
 if(open)box.classList.add('open');}
function apToggle(e){const b=$('assetPick');if(!b)return;if(e&&e.stopPropagation)e.stopPropagation();b.classList.toggle('open');if(b.classList.contains('open')){renderAssetPick('');b.classList.add('open');}}
function apClose(){const b=$('assetPick');if(b)b.classList.remove('open');renderAssetPick('');}
document.addEventListener('click',e=>{const b=$('assetPick');if(b&&b.classList&&b.classList.contains('open')&&e.target&&e.target.closest&&!e.target.closest('#assetPick'))apClose();});
