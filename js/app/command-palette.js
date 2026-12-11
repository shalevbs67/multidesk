/* אפליקציה · פלטת פקודות (Ctrl+K) */
/* ===== פלטת פקודות ===== */
function cmdItems(){const o=[];NAVM.forEach(([c,it])=>it.forEach(([id,l])=>o.push({t:l,s:'סקטור',f:()=>switchSector(id,document.querySelector('[data-sec='+id+']'))})));
 Object.keys(ASSET_PROFILES).forEach(k=>o.push({t:ASSET_PROFILES[k].name,s:'נכס · '+k,f:()=>selectAsset(k)}));
 PL.forEach((p,i)=>o.push({t:p.n,s:'תבנית נרות',f:()=>{PLS.f='all';PLS.g=0;PLS.i=i;switchSector('academy',document.querySelector('[data-sec=academy]'));acGo('plib');}}));
 LESSONS.forEach(l=>o.push({t:l.t,s:'שיעור',f:()=>{switchSector('academy',document.querySelector('[data-sec=academy]'));acGo('lessons');}}));
 GLOSS.forEach(g=>o.push({t:g[0],s:'מילון · '+g[1],f:()=>{switchSector('academy',document.querySelector('[data-sec=academy]'));acGo('gloss');}}));return o;}
let CMD={i:0,l:[]};
function cmdOpen(){let e=$('cmdK');if(!e){e=document.createElement('div');e.id='cmdK';e.className='cmd';e.innerHTML='<div class="cmd-box"><input id="cmdQ" placeholder="חפש סקטור, נכס, תבנית, שיעור או מונח…" oninput="cmdRender()" onkeydown="cmdKey(event)"><div id="cmdL"></div></div>';e.onclick=ev=>{if(ev.target===e)cmdClose();};document.body.appendChild(e);}
 e.classList.add('open');$('cmdQ').value='';CMD.i=0;cmdRender();setTimeout(()=>$('cmdQ').focus(),30);}
function cmdClose(){const e=$('cmdK');if(e)e.classList.remove('open');}
function cmdRender(){const q=($('cmdQ').value||'').trim().toLowerCase(),all=cmdItems();CMD.l=(q?all.filter(x=>(x.t+' '+x.s).toLowerCase().includes(q)):all.slice(0,14)).slice(0,14);if(CMD.i>=CMD.l.length)CMD.i=0;
 $('cmdL').innerHTML=CMD.l.map((x,i)=>`<div class="cmd-r ${i===CMD.i?'sel':''}" onclick="CMD.i=${i};cmdGo()"><b>${esc(x.t)}</b><span>${esc(x.s)}</span></div>`).join('')||'<div class="muted small" style="padding:12px">לא נמצא.</div>';}
function cmdGo(){const x=CMD.l[CMD.i];cmdClose();if(x)x.f();}
function cmdKey(e){if(e.key==='ArrowDown'){CMD.i=Math.min(CMD.l.length-1,CMD.i+1);cmdRender();e.preventDefault();}else if(e.key==='ArrowUp'){CMD.i=Math.max(0,CMD.i-1);cmdRender();e.preventDefault();}else if(e.key==='Enter')cmdGo();else if(e.key==='Escape')cmdClose();}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();cmdOpen();}else if(e.key==='Escape')cmdClose();});
