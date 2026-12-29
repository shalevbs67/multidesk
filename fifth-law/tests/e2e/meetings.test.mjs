// Every meeting on the way, begun and carried to its happy end.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { open } from './kit.mjs';
const MEET = ['foal', 'cart', 'lantern', 'riddle', 'meteor', 'painter', 'rider', 'wolves', 'wisp', 'whale', 'feather', 'box', 'singing', 'crates', 'echo', 'door', 'ring', 'scarecrow', 'bottle', 'kite'];
let G; before(async () => { G = await open(); await G.begin(); await G.run(async () => { const g = fifthLaw; await g.adv.prepare(); await g.adv.front.load(); g.adv.j.s.tips.push('done'); /* passers-by may answer the same button */ g.ui.say = async () => {}; g.ui.choose = async (_a, _b, l) => (l.find(x => x.id === '1') || l[0]).id;
  window.pick = () => { const o = g.findOffer(); if (o) g.interact(); return o && o.text; }; window.near = (v, d = 1.6) => { const p = g.player.pos, a = Math.atan2(p.x - v.x, p.z - v.z); kit.put(v.x + Math.sin(a) * d, v.y + .6, v.z + Math.cos(a) * d); kit.wait(.4); kit.face(v.x, v.z); kit.wait(.2); }; }); });
after(async () => { await G.close(); });
const start = id => { const g = fifthLaw, M = g.adv.front.meet; g.cam.yaw = 0; for (let k = 0; k < 6; k++) { kit.put(-30, 12, -90); kit.wait(.5); if (id === 'echo') kit.until(t => { kit.face(-30 + Math.sin(t * .35) * 25, -90 + Math.cos(t * .35) * 25); kit.keys('KeyW', 'ShiftLeft'); return t > 16; }, 17); if (M.begin(id)) break; } if (id !== 'wolves' && id !== 'echo') kit.wait(id === 'meteor' ? 3.6 : id === 'lantern' ? 16 : 1); return M.now?.id; };
const play = id=>{const g=fifthLaw,F=g.adv.front,M=F.meet,L=M.now,P=g.player.pos;if(!L)return 'no '+ok;const V=L.p.constructor,o=[];
   if(id==='foal'){const h=F.horses.center;for(let i=0;i<70&&!F.s.met.foal;i++){const a=M.foal.pos,d=Math.hypot(h.x-a.x,h.z-a.z);const k=Math.min(5,d);kit.put(a.x+(h.x-a.x)/d*k,a.y+1.5,a.z+(h.z-a.z)/d*k);kit.wait(.6)}o.push(Math.hypot(M.foal.pos.x-h.x,M.foal.pos.z-h.z))}
   if(id==='cart'){near(L.p,3);o.push(pick());F.hit('earth',L.p.clone(),1)}
   if(id==='lantern'){near(L.p,1);o.push(pick())} if(id==='riddle'){near(L.p,2.4);o.push(pick())}
   if(id==='meteor'){near(L.p,2.4);o.push(pick());F.hit('water',L.p.clone(),1);kit.wait(2);o.push(pick())}
   if(id==='painter'){const n=M.walker,f=n.yaw;kit.put(L.p.x+Math.sin(f)*4.4,L.p.y+.6,L.p.z+Math.cos(f)*4.4);kit.wait(9.5)}
   if(id==='rider'){kit.put(L.p.x,L.p.y+1,L.p.z);kit.wait(1)}
   if(id==='wolves'){const W=F.wild.packs.find(k=>k.kind==='wolf'&&k.prey)||F.wild.packs.find(k=>k.kind==='wolf');o.push(!!W.prey);kit.wait(3);for(let i=0;i<8&&!F.s.met.wolves;i++){const q=W.L[0].a.pos;near(q,4);if(i)F.hit('fire',q.clone(),6);kit.wait(1);o.push(W.L[0].mood)}}
   if(id==='wisp'){for(let i=0;i<60&&!F.s.met.wisp;i++){kit.put(L.p.x+1.5,L.p.y+.2,L.p.z);kit.wait(.8)}}
   if(id==='whale'){for(let i=0;i<30&&!F.s.met.whale;i++){const m=L.m[0].position;kit.put(m.x,m.y+9,m.z);kit.wait(.2);if(L.t<20)kit.wait(1)}}
   if(id==='feather'){const fx=g.world.fx,sp=fx.sprite.bind(fx),K={};fx.sprite=(x,y,z,sz,c,...a)=>{if(sz===1&&c[0]===1.6&&c[2]===2.6)K[Math.round(x*10)+'|'+Math.round(z*10)]=[x,y,z];return sp(x,y,z,sz,c,...a)};kit.put(L.p.x,L.p.y+.5,L.p.z);kit.wait(1);for(const q of Object.values(K).sort((a,b)=>a[1]-b[1])){const gy=g.world.col.ground(q[0],q[2],60,60);kit.put(q[0],gy+.3,q[2]);kit.wait(1);let m=9;g.input.press('jump');kit.until(t=>{if(t>1&&t<1.05)g.input.press('jump');const p=g.player.pos;m=Math.min(m,Math.hypot(q[0]-p.x,q[1]-p.y-1,q[2]-p.z));return t>4.5},5);o.push([+(q[1]-gy).toFixed(1),+m.toFixed(1),g.player.gravity]);}o.push(Object.values(K).map(q=>+(q[1]-L.p.y).toFixed(1)));fx.sprite=sp}
   if(id==='box'){for(let i=0;i<3;i++){near(L.p,1.6);o.push(pick());kit.wait(1.2)}}
   if(id==='crates'){for(const m of L.m)F.hit('air',m.position.clone(),1);kit.wait(3)}
   if(id==='echo'){kit.wait(28)}
   if(id==='door'){near(L.p,1.8);o.push(pick())}
   if(id==='ring'){kit.put(L.p.x,L.p.y+.5,L.p.z);kit.wait(.6);for(let i=0;i<3;i++){g.input.press('jump');kit.wait(1.35)}}
   if(id==='scarecrow'){for(let i=0;i<2;i++){g.cam.yaw=Math.atan2(L.p.x-P.x,L.p.z-P.z);kit.wait(1);g.cam.yaw+=3.14;kit.wait(1)}near(L.p,1.6);o.push(pick())}
   if(id==='bottle'){near(L.p,1.4);o.push(pick());near(L.p,1.8);o.push(pick());F.hit('earth',L.p.clone(),1);kit.wait(1.6);o.push(pick())}
   if(id==='kite'){F.hit('air',L.p.clone(),1)}
   if(id==='singing'){kit.put(L.p.x,L.p.y+.6,L.p.z);kit.wait(6);const seen=[];const au=g.audio.play.bind(g.audio);const song=[];g.audio.play=(n,...a)=>{if(/^sing\d/.test(n))song.push(+n[4]);return au(n,...a)};const S=L.m.map(m=>m.position);const hitS=j=>{const s=S[j];kit.put(L.p.x+(s.x-L.p.x)*.62,L.p.y+.5,L.p.z+(s.z-L.p.z)*.62);kit.wait(.25);kit.face(s.x,s.z);return pick()};
     hitS(0);if(1){song.length=0;/*force replay*/hitS(1);hitS(2);hitS(3);kit.put(L.p.x,L.p.y+.6,L.p.z)};for(let r=0;r<9&&!F.s.met.singing;r++){song.length=0;kit.wait(6);const want=song.slice();o.push(want.join(''));if(!want.length){hitS((r)%4);continue}for(const j of want)o.push(hitS(j));kit.put(L.p.x,L.p.y+.6,L.p.z)}g.audio.play=au}
   return o};
for (const id of MEET) test(id, async () => { assert.equal(await G.run(start, id), id); const log = await G.run(play, id); for (let i = 0; i < 12 && !(await G.run(k => fifthLaw.adv.front.s.met[k], id)); i++) { await G.page.waitForTimeout(100); await G.run(() => { kit.wait(.3); }); } assert.ok(await G.run(k => fifthLaw.adv.front.s.met[k], id), JSON.stringify(log)); assert.deepEqual(G.errors, []); });
