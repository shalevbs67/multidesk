// תוכן כל חדר: שולחנות, סוכנים, מסכים, לוחות, עיצוב (שור, דוב, זהב, כסף, ביטקוין, את׳ריום, NQ, SPX).
// כל ציור קורא את מצב העולם (S) בזמן הציור, כך שהמסכים תמיד מציגים נתון עדכני.
import * as THREE from '../vendor/three.bundle.js';
import { Surface, skyline, ROOMS, DOORS, EXITS, roomById, center, TRADE_SHIFT } from './scene.js';
import { AGENTS, agentById, agentsIn, ranking, nextEvent, hoursTo, viewOf, cachedView, PRICE_LENSES, stanceHe } from './agents.js';
import { ASSETS, market, morning, byId } from './data.js';
import { FACTS, notes } from './knowledge.js';
import { scenarios, fmt, plan } from './ta.js';
import { H as HIST, league, lessons, trades, tradeStatus, verdictStats, preds } from './learn.js';
import { evoState, evoBest, FAMS } from './evo.js';
import { feed } from './talk.js';
import * as D from './draw.js';
import { MAT } from './rendering/palette.js';
import { heat, status, diversity, councilLog, supLog } from './council.js';
import { consensus } from './agents.js';
import { row as specRow, money, DEF as SPEC_DEF } from './specs.js';
import { heatScreen, depthScreen, liqScreen, sdScreen, classicSigBoard, classicHistBoard } from './livedraw.js';
import { hasBook } from './live.js';

const PI = Math.PI;
const sg = (x, d = 2) => (x >= 0 ? '+' : '') + x.toFixed(d);
const trendHe = t => t === 'up' ? 'עולה' : t === 'down' ? 'יורדת' : 'דשדוש';

export function furnish(scene, W, S) {
  const { M, box, plant, surfaceOn, addCol } = W;
  const SF = (w, h, px, py, o) => new Surface(w, h, px, py, o);
  W.byKind = {}; W.spinners = []; W.leds = [];
  const reg = (id, sf, title, action) => { sf.id = id; sf.title = title; const act = action || { type: 'surface', id }; sf.mesh.userData.action = act; sf.group.children.forEach(c => { if (c.userData.action) c.userData.action = act; }); W.byKind[id] = sf; return sf; };
  const G = id => W.roomGroups[id];
  const scr = (draw, o = {}) => SF(o.w || 3.2, o.h || 1.8, o.px || 1280, o.py || 720, { draw, ...o });
  const brd = draw => SF(3.2, 1.8, 1600, 900, { emissive: true, frame: 'board', draw });

  // ---------- עיצוב: תמונות ממוסגרות, מטילי זהב וכסף, מטבעות מסתובבים ----------
  function art(g, kind, x, z, ry, y = 1.75) {
    const sf = SF(1.15, 1.45, 460, 580, { emissive: false, frame: 'screen', draw: (c, w, h) => artwork(c, w, h, kind) });
    const A = ART[kind]; return reg('art_' + kind + '_' + Math.round(x * 10) + '_' + Math.round(z * 10), surfaceOn(g, sf, x, y, z, ry), A.title, { type: 'poster', title: A.title, lines: A.lines });
  }
  // לוח מפרט חוזים (MT5): כמה שווה כל לוט וכל תנועה, לכל 9 הנכסים
  function specOn(g, sid, x, y, z, ry, w = 3.0, h = 1.85) { return reg(sid, surfaceOn(g, SF(w, h, 1600, 990, { draw: (c, W2, H2) => specBoard(c, W2, H2) }), x, y, z, ry), 'מפרט חוזים MT5: שווי לוט ותנועה', { type: 'specs' }); }
  function barrel(g, x, z) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 32), MAT.metalDark()); b.position.set(x, 0.46, z); b.castShadow = true; g.add(b);
    [0.12, 0.46, 0.8].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.018, 8, 40), M.steel); r.rotation.x = PI / 2; r.position.set(x, y, z); g.add(r); });
    const lbl = SF(0.5, 0.36, 200, 144, { frame: 'none', keep: true, draw: (c, w, h) => { c.fillStyle = '#0a1020'; c.fillRect(0, 0, w, h); symbol(c, 'oil', w / 2, h * 0.38, h * 0.55); D.txt(c, 'נפט · WTI', w / 2, h * 0.92, { size: 26, weight: 800, align: 'center', color: '#d9b78c' }); } });
    lbl.render(); lbl.group.position.set(x, 0.5, z + 0.33); g.add(lbl.group); addCol(x - 0.36, z - 0.36, x + 0.36, z + 0.36);
    b.userData.action = { type: 'poster', title: ART.oil.title, lines: ART.oil.lines }; W.clickables.push(b);
  }
  function bars(g, x, z, metal = 'gold') {
    const m = M[metal], base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.9, 32), M.black); base.position.set(x, 0.45, z); base.castShadow = true; g.add(base); addCol(x - 0.5, z - 0.5, x + 0.5, z + 0.5);
    const geo = new THREE.CylinderGeometry(0.07, 0.1, 0.32, 4, 1); geo.rotateY(PI / 4); geo.rotateZ(PI / 2);
    [[-0.11, 0, -0.08], [0.11, 0, -0.08], [-0.11, 0, 0.1], [0.11, 0, 0.1], [0, 0.085, -0.08], [0, 0.085, 0.1]].forEach(([dx, dy, dz]) => { const b = new THREE.Mesh(geo, m); b.position.set(x + dx * 1.2, 0.95 + dy, z + dz * 1.4); b.rotation.y = PI / 2; b.castShadow = true; g.add(b); });
    const lbl = SF(0.7, 0.18, 280, 72, { frame: 'none', keep: true, draw: (c, w, h) => { c.fillStyle = '#0a1020'; c.fillRect(0, 0, w, h); D.txt(c, metal === 'gold' ? 'זהב · XAU' : 'כסף · XAG', w / 2, h * 0.68, { size: 34, weight: 800, align: 'center', color: metal === 'gold' ? '#d9b45a' : '#b9c2cc' }); } });
    lbl.render(); lbl.group.position.set(x, 0.75, z + 0.51); g.add(lbl.group);
  }
  function coin(g, x, z, kind, y = 1.55, r = 0.32) {
    const A = ART[kind], tex = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x2 = c.getContext('2d'); const gr = x2.createRadialGradient(128, 110, 20, 128, 128, 128); gr.addColorStop(0, A.c2); gr.addColorStop(1, A.c1); x2.fillStyle = gr; x2.beginPath(); x2.arc(128, 128, 126, 0, 7); x2.fill(); x2.strokeStyle = 'rgba(255,255,255,.5)'; x2.lineWidth = 8; x2.beginPath(); x2.arc(128, 128, 108, 0, 7); x2.stroke(); symbol(x2, kind, 128, 128, 150); return c; })());
    tex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.6 }), edge = new THREE.MeshStandardMaterial({ color: A.c1, roughness: 0.3, metalness: 0.9 });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 48), [edge, face, face]); m.rotation.x = PI / 2; const piv = new THREE.Group(); piv.position.set(x, y, z); piv.add(m); g.add(piv); W.spinners.push(piv);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, y - 0.3, 8), M.steel); stand.position.set(x, (y - 0.3) / 2 + 0.05, z); g.add(stand);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.1, 24), M.black); foot.position.set(x, 0.05, z); g.add(foot); addCol(x - 0.32, z - 0.32, x + 0.32, z + 0.32);
    piv.userData.action = { type: 'poster', title: A.title, lines: A.lines }; m.userData.action = piv.userData.action; W.clickables.push(m);
  }
  const corners = (r, k = 0.8) => [[r.x1 + k, r.z1 + k], [r.x2 - k, r.z1 + k], [r.x1 + k, r.z2 - k], [r.x2 - k, r.z2 - k]];

  // ---------- נקודות פנויות על הקירות (לא מעל דלת) ----------
  function spots(r) {
    const out = [], [cx, cz] = center(r), hw = (r.x2 - r.x1) / 2, hd = (r.z2 - r.z1) / 2, off = [-3.4, 0, 3.4];
    const doorsOn = (horiz, c) => [...DOORS, ...EXITS].filter(d => horiz ? Math.abs(d.z - c) < 0.01 && d.x > r.x1 && d.x < r.x2 : Math.abs(d.x - c) < 0.01 && d.z > r.z1 && d.z < r.z2).map(d => horiz ? d.x : d.z);
    const walls = [[true, r.z1, 0, cx, hw], [false, r.x2, -PI / 2, cz, hd], [true, r.z2, PI, cx, hw], [false, r.x1, PI / 2, cz, hd]];
    for (const [horiz, c, ry, mid, half] of walls) {
      const ds = doorsOn(horiz, c), inset = c === r.z1 || c === r.x1 ? 0.16 : -0.16;
      for (const o of off) { if (Math.abs(o) + 1.7 > half) continue; const p = mid + o; if (ds.some(d => Math.abs(d - p) < 2.9)) continue; out.push(horiz ? { x: p, z: c + inset, ry } : { x: c + inset, z: p, ry }); }
    }
    return out;
  }
  // מסך שמחליף כל כמה זמן בין הסוכנים בחדר
  const cycleDraw = (room, k) => (c, w, h) => { const ags = agentsIn(room), ag = ags[(S.rot + k) % ags.length], v = S.views[ag.id] && S.views[ag.id].asset === S.focus ? S.views[ag.id] : viewOf(ag.id, S.focus); D.agentScreen(c, w, h, ag, v, S.logs[ag.id] || []); };

  // ---------- מסכים חיים לפי תפקיד החדר: גרף 5 דקות, מפת חום, נזילות, ליקווידציות, ואיתותים מהקלאסית ----------
  const LV = {
    m5: ['גרף 5 דקות חי', (c, w, h) => D.wallChart(c, w, h, S.focus, '5m')],
    heat: ['מפת חום: 9 הנכסים', (c, w, h) => heatScreen(c, w, h)],
    depth: ['נזילות: ספר הפקודות', (c, w, h) => hasBook(S.focus) ? depthScreen(c, w, h, S.focus) : liqScreen(c, w, h, S.focus)],
    liq: ['מפת ליקווידציות משוערת', (c, w, h) => liqScreen(c, w, h, S.focus)],
    sd: ['היצע וביקוש', (c, w, h) => sdScreen(c, w, h, S.focus)],
    cSig: ['לוח האיתותים מהקלאסית', (c, w, h) => classicSigBoard(c, w, h), { type: 'classicSignals' }],
    cHist: ['היסטוריית איתותים מהקלאסית', (c, w, h) => classicHistBoard(c, w, h, null), { type: 'classicSignals' }],
    cHistF: ['היסטוריית איתותים על הנכס', (c, w, h) => classicHistBoard(c, w, h, S.focus), { type: 'classicSignals' }],
  };
  const LIVE = { news: ['heat', 'm5'], lab: ['m5', 'liq'], risk: ['liq', 'depth', 'heat'], signals: ['m5', 'depth'], evo: ['heat', 'm5'], memory: ['cHistF', 'heat'], protect: ['depth', 'liq'], academy: ['m5', 'depth'], perf: ['cHist', 'heat'], arena: ['heat', 'cSig'], council: ['heat', 'liq'] };
  W.liveIds = [];
  // ---------- חדר עגול (תבנית): שולחן במרכז, 6 סוכנים, מסכים על הקירות ----------
  function roundRoom(id, surfaces, decor = []) {
    const r = roomById(id), g = G(id), [cx, cz] = center(r);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.07, 64), M.walnut); top.position.set(cx, 0.75, cz); top.castShadow = top.receiveShadow = true; g.add(top);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 0.72, 24), M.black); leg.position.set(cx, 0.36, cz); g.add(leg);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.02, 8, 64), new THREE.MeshBasicMaterial({ color: r.color, toneMapped: false })); ring.rotation.x = PI / 2; ring.position.set(cx, 0.79, cz); g.add(ring);
    top.userData.action = { type: 'table', room: id }; W.clickables.push(top);
    addCol(cx - 1.5, cz - 1.5, cx + 1.5, cz + 1.5);
    const rug = new THREE.Mesh(new THREE.CircleGeometry(3.3, 64), MAT.fabric('#8C8676')); rug.rotation.x = -PI / 2; rug.position.set(cx, 0.006, cz); rug.receiveShadow = true; g.add(rug);
    const ags = agentsIn(id), n = ags.length;
    ags.forEach((ag, i) => { const an = (i + 0.5) / n * PI * 2 + PI / 2, x = cx + Math.cos(an) * 2.05, z = cz + Math.sin(an) * 2.05; W.seatAgent(ag, x, z, Math.atan2(x - cx, z - cz), 0.785, 0.64); });
    const sp = spots(r); let k = 0;
    for (const [sid, title, draw, kind, action] of surfaces) { const s = sp.shift(); if (!s) break; reg(sid, surfaceOn(g, kind === 'board' ? brd(draw) : scr(draw), s.x, kind === 'board' ? 1.85 : 2.3, s.z, s.ry), title, action); }
    { const s = sp.shift(); if (s) specOn(g, id + '_spec', s.x, 2.05, s.z, s.ry); }
    for (const lk of LIVE[id] || []) { const s = sp.shift(); if (!s) break; const [title, draw, action] = LV[lk], sid = id + '_lv_' + lk; reg(sid, surfaceOn(g, scr(draw), s.x, 2.3, s.z, s.ry), title, action); W.liveIds.push(sid); }
    while (sp.length > 2 && k < 1) { const s = sp.shift(); reg(id + '_cyc' + k, surfaceOn(g, scr(cycleDraw(id, k * 3)), s.x, 2.3, s.z, s.ry), 'מה הסוכנים בחדר רואים'); k++; }
    const left = sp.slice(); decor.forEach((d, i) => { const s = left[i]; if (s) art(g, d, s.x, s.z, s.ry); });
    corners(r).forEach(([x, z], i) => { if (i % 2 === 0 || id === 'academy') plant(g, x, z, 1.05); });
    W.tables[id] = { x: cx, z: cz, y: 0.79 };
    return { r, g, cx, cz };
  }
  W.tables = {};

  // ================= חדר המסחר =================
  // נבנה בקואורדינטות המקוריות (קיר הגרפים בצפון, הכניסה בדרום) ומוזז כולו לכיתה שלו ליד החלון
  const tradeMark = { ch: G('trade').children.length, col: W.colliders.length, ag: W.agents.length, seat: W.seats.length };
  {
    const g = G('trade'), T = { x: 0, z: -15.9, w: 2.5, l: 10.6 };
    const top = new THREE.Mesh(new THREE.RoundedBoxGeometry(T.w, 0.08, T.l, 4, 0.035), M.walnut); top.position.set(T.x, 0.74, T.z); top.castShadow = top.receiveShadow = true; g.add(top);
    const inlay = new THREE.Mesh(new THREE.PlaneGeometry(0.16, T.l - 1.2), new THREE.MeshBasicMaterial({ color: '#3aa0ff', toneMapped: false, transparent: true, opacity: 0.3 })); inlay.rotation.x = -PI / 2; inlay.position.set(T.x, 0.781, T.z); g.add(inlay);
    // שפת ניאון סביב משטח השולחן
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.008, 4, 4), new THREE.MeshBasicMaterial({ color: '#5b7cff', toneMapped: false })); rim.rotation.set(PI / 2, 0, PI / 4); rim.scale.set(T.w / 2 * Math.SQRT2 + 0.01, T.l / 2 * Math.SQRT2 + 0.01, 1); rim.position.set(T.x, 0.765, T.z); g.add(rim);
    [-3.4, 0, 3.4].forEach(dz => box(g, 1.1, 0.7, 0.9, M.black, T.x, 0.35, T.z + dz));
    top.userData.action = inlay.userData.action = { type: 'table', room: 'trade' }; W.clickables.push(top, inlay);
    addCol(T.x - T.w / 2 - 0.05, T.z - T.l / 2 - 0.05, T.x + T.w / 2 + 0.05, T.z + T.l / 2 + 0.05);
    W.table = W.tables.trade = { x: T.x, z: T.z, y: 0.78 };
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 14), MAT.fabric('#8C8676')); rug.rotation.x = -PI / 2; rug.position.set(0, 0.005, T.z); rug.receiveShadow = true; g.add(rug);
    const L = ['scanner', 'smc', 'entry', 'exit', 'mom', 'vol', 'fib'], R = ['tm', 'news', 'risk', 'devil', 'corr', 'regime', 'stat'];
    L.forEach((id, i) => W.seatAgent(agentById(id), -1.68, -20.4 + i * 1.5, -PI / 2, 0.78, 0.6));
    R.forEach((id, i) => W.seatAgent(agentById(id), 1.68, -20.4 + i * 1.5, PI / 2, 0.78, 0.6));
    W.emptySeat('trade', 0, -21.95, PI);
    W.userSeat = { x: 0, z: -9.55, ry: 0 }; W.emptySeat('trade', 0, -9.75, 0);
    const zW = -25 + 0.16;
    reg('wall', surfaceOn(g, SF(6.6, 3.7, 2560, 1436, { draw: (c, w, h) => D.wallChart(c, w, h, S.focus, '1h') }), 0, 2.25, zW, 0), 'הגרף הראשי');
    reg('tiles', surfaceOn(g, SF(3.1, 2.3, 1280, 950, { draw: (c, w, h) => D.tiles(c, w, h, S.focus) }), -5.9, 2.3, zW, 0), 'מחירים');
    reg('m5', surfaceOn(g, SF(3.1, 2.3, 1280, 950, { draw: (c, w, h) => D.wallChart(c, w, h, S.focus, '5m') }), 5.9, 2.3, zW, 0), 'גרף 5 דקות');
    reg('strip', surfaceOn(g, SF(16, 0.34, 3072, 66, { frame: 'none', draw: (c, w, h) => strip(c, w, h) }), 0, 3.98, zW, 0), 'פס מחירים');
    box(g, 16.5, 0.12, 0.5, M.black, 0, 0.35, -24.7);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(16.6, 0.05), new THREE.MeshBasicMaterial({ color: '#3aa0ff', toneMapped: false })); glow.position.set(0, 0.42, -24.44); g.add(glow);
    reg('bLevels', surfaceOn(g, SF(4.4, 2.2, 2048, 1024, { emissive: true, frame: 'board', draw: (c, w, h) => D.boardLevels(c, w, h, S.focus) }), -10.86, 1.85, -19.6, PI / 2), 'לוח: תרשים ונקודות ציון');
    reg('bScen', surfaceOn(g, SF(4.4, 2.2, 2048, 1024, { emissive: true, frame: 'board', draw: (c, w, h) => D.boardScenarios(c, w, h, S.focus, market[S.focus] && market[S.focus].rep1h ? scenarios(market[S.focus].rep1h) : null) }), -10.86, 1.85, -9.5, PI / 2), 'לוח: תרחישים');
    reg('bBT', surfaceOn(g, SF(4.4, 2.2, 2048, 1024, { emissive: true, frame: 'board', draw: (c, w, h) => D.boardBacktest(c, w, h, S.focus) }), 10.86, 1.85, -9.5, -PI / 2), 'לוח: בדיקה היסטורית ועתידית');
    reg('tFeed', surfaceOn(g, scr((c, w, h) => feedScreen(c, w, h, 'trade')), -5.8, 2.3, -7.16, PI), 'השיחות בחדר', { type: 'feed', room: 'trade' });
    reg('tVotes', surfaceOn(g, scr((c, w, h) => votesScreen(c, w, h, S.focus)), 5.8, 2.3, -7.16, PI), 'מפת עמדות: 14 הסוכנים');
    // מפות חיות בחדר המסחר: ליקווידציות ומפת היצע וביקוש משני צדי קיר הגרפים, ומפת חום גדולה בקיר המזרחי
    reg('tLiq', surfaceOn(g, scr(LV.liq[1], { w: 3.0, h: 2.0 }), -9.25, 2.2, zW, 0), LV.liq[0]);
    reg('tSD', surfaceOn(g, scr(LV.sd[1], { w: 3.0, h: 2.0 }), 9.25, 2.2, zW, 0), LV.sd[0]);
    reg('tHeat', surfaceOn(g, scr(LV.heat[1], { w: 4.4, h: 2.4 }), 10.86, 2.15, -19.6, -PI / 2), LV.heat[0]);
    W.liveIds.push('tLiq', 'tSD', 'tHeat');
    art(g, 'bull', -10.86, -23.45, PI / 2); art(g, 'bear', 10.86, -23.85, -PI / 2);
    specOn(g, 'tSpec', -10.86, 1.95, -14.55, PI / 2, 2.9, 1.8); reg('tDepth', surfaceOn(g, scr(LV.depth[1], { w: 3.6, h: 2.0 }), 10.86, 2.2, -14.1, -PI / 2), 'נזילות: ספר הפקודות'); W.liveIds.push('tDepth');
    plant(g, -10.2, -7.8, 1.1); plant(g, 10.2, -7.8, 1.1);
  }
  {
    const { x: dx, z: dz } = TRADE_SHIFT, g = G('trade');
    g.children.slice(tradeMark.ch).forEach(o => { o.position.x += dx; o.position.z += dz; });
    W.colliders.slice(tradeMark.col).forEach(c => { c.x1 += dx; c.x2 += dx; c.z1 += dz; c.z2 += dz; });
    W.agents.slice(tradeMark.ag).forEach(a => { a.seat.x += dx; a.seat.z += dz; a.stand[0] += dx; a.stand[1] += dz; });
    W.seats.slice(tradeMark.seat).forEach(s => { s.x += dx; s.z += dz; });
    for (const o of [W.table, W.userSeat]) { o.x += dx; o.z += dz; }
  }

  // ================= לובי =================
  {
    const g = G('lobby');
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, 0.35, 64), M.black); ped.position.set(0, 0.175, 0); ped.castShadow = true; g.add(ped); addCol(-1.4, -1.4, 1.4, 1.4);
    const ringL = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.025, 12, 96), new THREE.MeshBasicMaterial({ color: '#3aa0ff', toneMapped: false })); ringL.rotation.x = PI / 2; ringL.position.y = 0.36; g.add(ringL);
    const tick = SF(1, 1, 4096, 256, { frame: 'none', keep: true, draw: (c, w, h) => tickerTape(c, w, h) });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.42, 96, 1, true), new THREE.MeshBasicMaterial({ map: tick.tex, toneMapped: false, side: THREE.DoubleSide, transparent: true }));
    ring.position.y = 2.75; g.add(ring); tick.mesh = ring; tick.room = 'lobby'; W.surfaces.push(tick); tick.id = 'ticker'; W.ticker = ring;
    W.holo = new THREE.Group(); W.holo.position.set(0, 0.4, 0); g.add(W.holo);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 2.1, 48, 1, true), new THREE.MeshBasicMaterial({ color: '#3aa0ff', transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); beam.position.y = 1.05; W.holo.add(beam);
    ped.userData.action = { type: 'surface', id: 'wall' }; W.clickables.push(ped);
    reg('cork', surfaceOn(g, SF(3.4, 1.9, 1700, 950, { emissive: true, frame: 'board', draw: (c, w, h) => D.cork(c, w, h, notes()) }), -6.86, 1.75, 4.2, PI / 2), 'לוח מודעות', { type: 'cork' });
    W.posterAt(g, 'חדר המסחר', ['14 סוכנים סביב שולחן אחד, קיר מסכים חי ולוחות כתיבה.', 'דיון רחב על כל נכס: מחזקים, מבקרים, לומדים.', 'לחץ כאן כדי ללכת'], '#1565c0', -3.6, -6.86, 0, { type: 'goto', room: 'trade' });
    W.posterAt(g, 'מכונת הזמן', ['מצבים דומים בעבר, בדיקות עבר ושחזור.', 'לחץ כדי ללכת'], '#00796b', -6.86, -4, PI / 2, { type: 'goto', room: 'lab' });
    W.posterAt(g, 'חדר החדשות', ['לוח האירועים, ניתוח הבוקר, מאקרו וסשנים.', 'לחץ כדי ללכת'], '#0277bd', 6.86, -4, -PI / 2, { type: 'goto', room: 'news' });
    W.posterAt(g, 'חדר הסיכונים', ['תנודתיות, גודל פוזיציה, זנבות ועלויות.', 'לחץ כדי ללכת'], '#5e35b1', 3.6, 6.86, PI, { type: 'goto', room: 'risk' });
    reg('morningP', surfaceOn(g, SF(2.6, 1.85, 1100, 780, { draw: (c, w, h) => morningPoster(c, w, h) }), 6.86, 1.65, 4, -PI / 2), 'ניתוח הבוקר');
    reg('lFeed', surfaceOn(g, scr((c, w, h) => feedScreen(c, w, h, null), { w: 2.9, h: 1.65 }), -3.6, 2.0, 6.86, PI), 'שיחות חיות מכל המתחם', { type: 'feed' });
    reg('dir', surfaceOn(g, scr((c, w, h) => dirScreen(c, w, h), { w: 2.9, h: 1.65 }), 3.6, 2.0, -6.86, 0), 'מפת המתחם', { type: 'map' });
    for (const [x, z, ry] of [[-4.2, -3.6, PI / 2], [-3.6, -5.2, 0]]) { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); const b = new THREE.Mesh(new THREE.RoundedBoxGeometry(2, 0.42, 0.85, 3, 0.08), M.sofa); b.position.y = 0.3; b.castShadow = true; s.add(b); const bk = new THREE.Mesh(new THREE.RoundedBoxGeometry(2, 0.55, 0.2, 3, 0.08), M.sofa); bk.position.set(0, 0.62, -0.35); s.add(bk); addCol(x - 1.05, z - 1.05, x + 1.05, z + 1.05); }
    box(g, 1, 0.05, 1, M.glass, -3.2, 0.42, -3.4); box(g, 0.06, 0.4, 0.06, M.steel, -3.2, 0.2, -3.4);
    plant(g, -6.3, -6.3, 1.2); plant(g, 6.3, -6.3, 1.2); plant(g, -6.3, 6.3, 1.2);
    const desk = new THREE.Mesh(new THREE.RoundedBoxGeometry(3.2, 1.05, 0.7, 4, 0.08), new THREE.MeshStandardMaterial({ color: '#f5f6f8', roughness: 0.25, metalness: 0.1 })); desk.position.set(4.3, 0.525, 4.6); desk.castShadow = true; g.add(desk); addCol(2.6, 4.2, 6.0, 5.0);
    const dl = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.06), new THREE.MeshBasicMaterial({ color: '#3aa0ff', toneMapped: false })); dl.position.set(4.3, 0.85, 4.24); dl.rotation.y = PI; g.add(dl);
    bars(g, -4.6, 2.4, 'gold'); bars(g, -4.6, 4.9, 'silver');
    coin(g, 4.6, -2.6, 'btc'); coin(g, 4.6, -4.9, 'eth');
    coin(g, 2.4, -5.7, 'eur'); coin(g, 5.9, -5.9, 'ils'); barrel(g, -2.3, 5.9); barrel(g, -1.5, 6.1);
    { const x = -3.0, z = 2.4, ry = Math.atan2(-x, -z); const st = new THREE.Group(); st.position.set(x, 0, z); st.rotation.y = ry; g.add(st);
      const back = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 0.08), M.black); back.position.set(0, 1.55, -0.08); back.castShadow = true; st.add(back);
      [-1.3, 1.3].forEach(dx => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.5), M.steel); leg.position.set(dx, 0.3, -0.08); st.add(leg); });
      specOn(g, 'lSpec', x + Math.sin(ry) * 0.0, 1.55, z, ry); addCol(x - 0.8, z - 0.8, x + 0.8, z + 0.8); }
    art(g, 'nq', -6.86, 0.0 - 1.6 - 0.3 + 0, PI / 2, 1.75); // ליד הדלת המערבית, בין המודעה ללוח
  }

  // ================= החדרים העגולים =================
  roundRoom('news', [
    ['events', 'לוח אירועים', (c, w, h) => newsEvents(c, w, h)],
    ['heads', 'כותרות', (c, w, h) => newsHeads(c, w, h)],
    ['macro', 'רקע מאקרו', (c, w, h) => newsMacro(c, w, h)],
    ['sessions', 'סשנים פתוחים', (c, w, h) => sessionsScr(c, w, h)],
    ['ctx', 'הקשר: DXY, תשואות, VIX', (c, w, h) => contextBoard(c, w, h)],
  ], ['oil', 'spx']);
  roundRoom('lab', [
    ['cone', 'קונוס האנלוגים', (c, w, h) => { const ag = agentById('analog'), v = S.views.analog && S.views.analog.asset === S.focus ? S.views.analog : viewOf('analog', S.focus); D.agentScreen(c, w, h, ag, v, S.logs.analog || []); }],
    ['bBT2', 'לוח: בדיקות עבר', (c, w, h) => D.boardBacktest(c, w, h, S.focus), 'board'],
    ['rank', 'לוח: דירוג הסורקת', (c, w, h) => rankBoard(c, w, h), 'board'],
    ['replayScr', 'מצב שחזור', (c, w, h) => replayScreen(c, w, h), null, { type: 'replay' }],
    ['wfScr', 'אימון מול בדיקה', (c, w, h) => listScreen(c, w, h, 'אימון מול בדיקה, מחוץ למדגם', byId(S.focus).name, '#19d3c5', [viewOf('wf', S.focus).headline, ...viewOf('wf', S.focus).args])],
  ], ['ils', 'gold']);
  for (let i = 0; i < 2; i++) { const g = G('lab'), r = roomById('lab'), x = r.x2 - 0.8, z = i ? r.z2 - 0.8 : r.z1 + 0.8; box(g, 0.7, 2.1, 0.65, M.black, x, 1.05, z); addCol(x - 0.4, z - 0.4, x + 0.4, z + 0.4); for (let j = 0; j < 12; j++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.02), new THREE.MeshBasicMaterial({ color: j % 3 ? '#22d39a' : '#3aa0ff', toneMapped: false })); l.position.set(x - 0.355, 0.4 + j * 0.13, z - 0.2 + (j % 4) * 0.1); l.rotation.y = -PI / 2; g.add(l); W.leds.push(l); } }
  roundRoom('risk', [
    ['riskDash', 'לוח סיכונים: כל הנכסים', (c, w, h) => riskDash(c, w, h)],
    ['volTbl', 'תנודתיות וזנבות', (c, w, h) => volTable(c, w, h)],
    ['sizeScr', 'גודל פוזיציה', (c, w, h) => listScreen(c, w, h, 'כמה לקנות כדי לסכן 1%', byId(S.focus).name, '#b07bff', [viewOf('size', S.focus).headline, ...viewOf('size', S.focus).args])],
    ['costScr', 'עלויות מסחר', (c, w, h) => listScreen(c, w, h, 'כמה העלות לוקחת מה-R', byId(S.focus).name, '#b07bff', [viewOf('cost', S.focus).headline, ...viewOf('cost', S.focus).args])],
  ], ['bear', 'silver']);
  roundRoom('signals', [
    ['cSigMain', 'לוח האיתותים מהמערכת הקלאסית', (c, w, h) => classicSigBoard(c, w, h), null, { type: 'classicSignals' }],
    ['cHistMain', 'היסטוריית איתותים מהמערכת הקלאסית', (c, w, h) => classicHistBoard(c, w, h, null), null, { type: 'classicSignals' }],
    ['sigBoard', 'איתותים: כל הנכסים', (c, w, h) => sigBoard(c, w, h)],
    ['mtfBoard', 'מטריצת טווחים', (c, w, h) => mtfBoard(c, w, h)],
    ['bScen2', 'לוח: תרחישים', (c, w, h) => D.boardScenarios(c, w, h, S.focus, market[S.focus] && market[S.focus].rep1h ? scenarios(market[S.focus].rep1h) : null), 'board'],
    ['qualScr', 'רשימת בדיקה', (c, w, h) => checklist(c, w, h)],
  ], ['eur', 'bull', 'btc']);
  roundRoom('evo', [
    ['evoBoard', 'האוכלוסייה: דור אחרי דור', (c, w, h) => evoBoard(c, w, h), null, { type: 'evo' }],
    ['evoCurve', 'עקומת ההון של המובילה', (c, w, h) => evoCurve(c, w, h), null, { type: 'evo' }],
    ['evoLog', 'יומן מוטציות', (c, w, h) => evoLog(c, w, h), 'board', { type: 'evo' }],
    ['evoHall', 'היכל התהילה: מוכחות', (c, w, h) => evoHall(c, w, h), null, { type: 'evo' }],
  ], ['eth']);
  roundRoom('memory', [
    ['memLessons', 'לקחים: ממתינים ומאושרים', (c, w, h) => lessonsBoard(c, w, h), 'board', { type: 'memory' }],
    ['bLessons', 'לוח: לקחים מהביצועים שלך', (c, w, h) => D.boardLessons(c, w, h, FACTS), 'board'],
    ['memFeed', 'מסקנות אחרונות מהשיחות', (c, w, h) => feedScreen(c, w, h, null, ['lesson', 'conclude']), null, { type: 'feed', kinds: ['lesson', 'conclude'] }],
    ['memHist', 'היסטוריית פסקי בוקר', (c, w, h) => listScreen(c, w, h, 'מה היה', byId(S.focus).name, '#ffc23d', [viewOf('hist', S.focus).headline, ...viewOf('hist', S.focus).args])],
  ], ['gold']);
  roundRoom('protect', [
    ['tradeBoard', 'עסקה חיה במעקב', (c, w, h) => tradeBoard(c, w, h), null, { type: 'trade' }],
    ['bPos', 'לוח: ניהול עסקה', (c, w, h) => posBoard(c, w, h, S.focus), 'board'],
    ['trailScr', 'סטופ נגרר', (c, w, h) => listScreen(c, w, h, 'סטופ נגרר: EMA13 − 0.25 ATR', byId(S.focus).name, '#c06bff', [viewOf('trail', S.focus).headline, ...viewOf('trail', S.focus).args])],
  ], ['silver', 'bull']);
  roundRoom('academy', agentsIn('academy').slice(0, 6).map(ag => ['chalk_' + ag.id, 'שיעור: ' + ag.role, (c, w, h) => chalk(c, w, h, ag), 'board']), ['nq', 'spx']);
  roundRoom('perf', [
    ['leagueBoard', 'דיוק לפי סוכן', (c, w, h) => leagueBoard(c, w, h, S.focus), null, { type: 'perf' }],
    ['calibBoard', 'כיול ביטחון', (c, w, h) => calibBoard(c, w, h), null, { type: 'perf' }],
    ['verdBoard', 'פסקי הוועדה שנבדקו', (c, w, h) => verdBoard(c, w, h), null, { type: 'perf' }],
    ['biasBoard', 'הטיות: לונג מול שורט', (c, w, h) => crowdBoard(c, w, h), null, { type: 'perf' }],
  ], ['ils', 'btc']);
  roundRoom('arena', [
    ['podium', 'ליגת הסוכנים', (c, w, h) => podium(c, w, h), null, { type: 'perf' }],
    ['pubBoard', 'ניתוח לפרסום', (c, w, h) => pubBoard(c, w, h), null, { type: 'publish' }],
    ['refBoard', 'מי צדק', (c, w, h) => refBoard(c, w, h), 'board'],
    ['crowdScr', 'מה הרוב חושב', (c, w, h) => crowdBoard(c, w, h), null],
  ], ['oil', 'bear', 'eth']);
  roundRoom('council', [
    ['consBoard', 'עמדה רוחבית: 9 הנכסים', (c, w, h) => consBoard(c, w, h), null, { type: 'consensus' }],
    ['heatBoard', 'אנרגיית דיון ומצב החדרים', (c, w, h) => heatBoard(c, w, h), null, { type: 'map' }],
    ['superBoard', 'המפקח: גיוון הדיון', (c, w, h) => superBoard(c, w, h), null, { type: 'summary' }],
    ['cLog', 'החלטות המועצה', (c, w, h) => listScreen(c, w, h, 'החלטות המועצה', 'הערכה משוקללת, לא הוראה', '#a8b8ff', councilLog().length ? councilLog().slice(0, 6).map(x => `${new Date(x.t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })} ${byId(x.asset).name}: ${x.res}`) : ['המועצה עוד לא התכנסה', 'היא מתכנסת כשיש מחלוקת גדולה בין העדשות, לפני אירוע מאקרו, או כשאתה לוחץ 🏛️'])],
  ], ['gold', 'btc']);
  // לוח עמדה רוחבית בלובי, מעל הספות
  reg('lCons', surfaceOn(G('lobby'), scr((c, w, h) => consBoard(c, w, h), { w: 2.9, h: 1.65 }), -3.6, 2.15, -6.86, 0), 'עמדה רוחבית: הסכמה ומחלוקת', { type: 'consensus' });
  // עיצוב נוסף בחדרים
  { const R = id => roomById(id);
    bars(G('news'), R('news').x2 - 1.4, R('news').z1 + 1.6, 'gold'); coin(G('signals'), R('signals').x2 - 1.4, R('signals').z1 + 1.4, 'btc'); coin(G('evo'), R('evo').x1 + 1.4, R('evo').z1 + 1.4, 'eth');
    bars(G('protect'), R('protect').x2 - 1.4, R('protect').z2 - 1.4, 'silver'); bars(G('perf'), R('perf').x2 - 1.4, R('perf').z2 - 1.4, 'gold'); coin(G('arena'), R('arena').x1 + 1.4, R('arena').z2 - 1.4, 'btc'); }

  // ---------- ציורים ----------
  function feedScreen(c, w, h, room, kinds) {
    D.bg(c, w, h); D.header(c, w, room ? 'השיחות בחדר' : kinds ? 'מסקנות ולקחים' : 'שיחות חיות · כל המתחם', `${feed.length} הודעות`, '#3aa0ff');
    const list = feed.filter(m => (!room || m.room === room) && (!kinds || kinds.includes(m.kind))).slice(-7).reverse(); let y = 112;
    if (!list.length) D.txt(c, 'הסוכנים מתחילים לדבר…', w / 2, h / 2, { align: 'center', size: 32, color: '#8a95a5' });
    for (const m of list) { const ag = agentById(m.who); if (!ag) continue; D.txt(c, ag.name, w - 28, y, { size: 24, weight: 800, color: ag.color }); D.txt(c, (roomById(m.room) || {}).name || '', 28, y, { size: 16, color: '#8a95a5', align: 'left' }); y += 26 * D.wrap(c, m.text, w - 150, y, w - 190, 26, { size: 20, lines: 2, color: m.kind === 'lesson' ? '#ffc23d' : '#e4e9f0' }) + 12; if (y > h - 30) break; }
  }
  function votesScreen(c, w, h, id) {
    D.bg(c, w, h); D.header(c, w, 'מפת עמדות · ' + byId(id).name, 'כל סוכן בחדר המסחר', '#3aa0ff');
    const ags = agentsIn('trade'), cw = (w - 60) / 7;
    ags.forEach((ag, i) => { const v = cachedView(ag.id, id) || S.views[ag.id], x = w - 30 - (i % 7 + 1) * cw, y = 100 + Math.floor(i / 7) * 300; const col = !v ? '#555' : v.stance === 'long' ? '#22d39a' : v.stance === 'short' ? '#ff4d6a' : '#ffc23d';
      c.fillStyle = col + '33'; D.rr(c, x + 6, y, cw - 12, 270, 16); c.fill(); c.fillStyle = col; c.fillRect(x + 6, y + 270 - (v ? v.conf : 0) * 2.4, cw - 12, 6);
      D.txt(c, ag.name, x + cw / 2, y + 44, { align: 'center', size: 26, weight: 800, color: ag.color }); D.txt(c, ag.short, x + cw / 2, y + 76, { align: 'center', size: 18, color: '#9aa6b6' });
      D.txt(c, v ? stanceHe(v.stance) : '…', x + cw / 2, y + 150, { align: 'center', size: 34, weight: 900, color: col }); D.txt(c, v ? v.conf + '%' : '', x + cw / 2, y + 196, { align: 'center', size: 26, color: '#e4e9f0' }); });
  }
  function dirScreen(c, w, h) {
    D.bg(c, w, h); D.header(c, w, 'מפת המתחם', `${ROOMS.length} חדרים · ${AGENTS.length} סוכנים`, '#3aa0ff');
    const xs = ROOMS.flatMap(r => [r.x1, r.x2]), zs = ROOMS.flatMap(r => [r.z1, r.z2]), X0 = Math.min(...xs), X1 = Math.max(...xs), Z0 = Math.min(...zs), Z1 = Math.max(...zs), sc = Math.min((w - 80) / (X1 - X0), (h - 130) / (Z1 - Z0)), ox = (w - (X1 - X0) * sc) / 2, oz = 100;
    for (const r of ROOMS) { const x = ox + (X1 - r.x2) * sc, y = oz + (r.z1 - Z0) * sc, rw = (r.x2 - r.x1) * sc, rh = (r.z2 - r.z1) * sc; c.fillStyle = r.color + '30'; c.fillRect(x + 2, y + 2, rw - 4, rh - 4); c.strokeStyle = r.color; c.lineWidth = 3; c.strokeRect(x + 2, y + 2, rw - 4, rh - 4); D.txt(c, r.name, x + rw / 2, y + rh / 2, { align: 'center', size: Math.min(26, rw / 6), weight: 800 }); const n = agentsIn(r.id).length; if (n) D.txt(c, n + ' סוכנים', x + rw / 2, y + rh / 2 + 28, { align: 'center', size: 16, color: '#9aa6b6' }); }
  }
  function listScreen(c, w, h, title, sub, color, lines) {
    D.bg(c, w, h); D.header(c, w, title, sub, color); let y = 120;
    lines.filter(Boolean).forEach((l, i) => { y += (i ? 30 : 38) * D.wrap(c, (i ? '• ' : '') + l, w - 30, y, w - 60, i ? 30 : 38, { size: i ? 24 : 30, weight: i ? 500 : 800, lines: 2, color: i ? '#e4e9f0' : color }) + 16; });
  }
  // הסכמה ומחלוקת לכל נכס: כמה עדשות לונג, ניטרלי ושורט, ואיפה הדיון הכי חם
  function consBoard(c, w, h) {
    D.bg(c, w, h, '#a8b8ff'); D.header(c, w, 'עמדה רוחבית · הסכמה ומחלוקת', 'משוקלל לפי דיוק', '#a8b8ff');
    const rows = ASSETS, rh = (h - 100) / rows.length;
    rows.forEach((a, i) => {
      const y = 92 + i * rh, cs = market[a.id] && market[a.id].rep1h ? consensus(a.id) : null;
      D.txt(c, a.name, w - 24, y + rh * 0.62, { size: 26, weight: 800, color: a.color });
      if (!cs || !cs.n) { D.txt(c, 'אין מקור', w - 260, y + rh * 0.62, { size: 22, color: '#8a95a5' }); return; }
      const bx = 230, bw = w - 260 - bx, n = cs.n; let x = bx + bw;
      [[cs.L, '#22d39a'], [cs.N, '#ffc23d'], [cs.S, '#ff4d6a']].forEach(([k, col]) => { const ww = bw * k / n; x -= ww; c.fillStyle = col; c.fillRect(x, y + rh * 0.25, ww, rh * 0.5); });
      const split = cs.split >= 0.5; c.fillStyle = split ? 'rgba(255,77,106,.22)' : 'rgba(34,211,154,.16)'; D.rr(c, 18, y + rh * 0.18, 196, rh * 0.64, 12); c.fill();
      D.txt(c, split ? '⚡ ' + cs.label : cs.label, 116, y + rh * 0.62, { size: 21, weight: 800, align: 'center', color: split ? '#ff8095' : '#7ff0c4' });
    });
  }
  function heatBoard(c, w, h) {
    D.bg(c, w, h, '#4fd0ff'); D.header(c, w, 'אנרגיית דיון', 'חם = הרבה ויכוח והודעות עכשיו', '#4fd0ff');
    const R = ROOMS.filter(r => agentsIn(r.id).length), rh = (h - 100) / R.length;
    R.forEach((r, i) => { const y = 92 + i * rh, ht = heat(r.id), st = status(r.id), bw = w - 520;
      D.txt(c, st.icon + ' ' + r.name, w - 24, y + rh * 0.7, { size: 22, weight: 700, color: r.color });
      c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(220, y + rh * 0.25, bw, rh * 0.5);
      const g = c.createLinearGradient(220 + bw, 0, 220, 0); g.addColorStop(0, '#3aa0ff'); g.addColorStop(1, '#c06bff'); c.fillStyle = g; c.fillRect(220 + bw * (1 - ht), y + rh * 0.25, bw * ht, rh * 0.5);
      D.txt(c, st.label, 200, y + rh * 0.7, { size: 18, color: '#c3cee3', align: 'right' }); });
  }
  function superBoard(c, w, h) {
    const R = ROOMS.map(r => [r, diversity(r.id)]).filter(x => x[1]);
    listScreen(c, w, h, 'המפקח: גיוון הדיון', 'אלי עובר בין החדרים', '#9d7bff', R.length ? [`ממוצע ${Math.round(R.reduce((s, x) => s + x[1].score, 0) / R.length)}/100 ב-${R.length} חדרים`, ...R.sort((a, b) => a[1].score - b[1].score).slice(0, 5).map(([r, d]) => `${r.name} ${d.score}/100${d.issues[0] ? ': ' + d.issues[0] : ''}`), supLog[0] ? `ביקור אחרון: ${(ROOMS.find(r => r.id === supLog[0].room) || {}).name}` : ''] : ['עוד אין מספיק שיחות לבדוק גיוון', 'המפקח בודק: אותו נכס שוב ושוב, אותה זווית, אותם דוברים, הסכמה בלי ביקורת']);
  }
  function replayScreen(c, w, h) {
    const st = S.replayInfo;
    listScreen(c, w, h, 'מצב שחזור', st ? 'פעיל' : 'לחץ כדי להתחיל', '#19d3c5', st ? [`השוק מוחזר ל-${new Date(st.at).toLocaleString('he-IL')}`, `נכס: ${byId(st.asset).name}`, st.revealed ? `מה קרה אחרי 24 שעות: ${sg(st.move, 1)} ATR` : 'הסוכנים רואים רק את מה שהיה ידוע אז. חשוף כדי לראות מה קרה', st.revealed ? `${st.right}/${st.total} סוכנים צדקו` : ''] : ['בוחרים נקודה בעבר', 'כל 74 הסוכנים מנתחים רק את הנרות שהיו עד אז', 'אחר כך חושפים את 24 השעות הבאות ובודקים מי צדק', `דיוק היסטורי שנאסף: ${HIST.done}/${HIST.total || '?'} נקודות`]);
  }
  function volTable(c, w, h) {
    D.bg(c, w, h); D.header(c, w, 'תנודתיות וזנבות', 'ATR, יחס לממוצע, נרות קיצון, 500 שעות', '#b07bff');
    const cols = ['נכס', 'ATR', '% מהמחיר', 'יחס', 'נרות >3 ATR'], X = i => w - 40 - i * ((w - 80) / cols.length);
    cols.forEach((t, i) => D.txt(c, t, X(i), 116, { size: 22, color: '#8a95a5', weight: 700 }));
    ASSETS.forEach((a, j) => { const s = market[a.id], y = 160 + j * 62; if (!s || !s.rep1h) { D.txt(c, a.name + ': אין מקור', X(0), y, { size: 26 }); return; } const r = s.rep1h, big = s.k1h.slice(-500).filter(x => x.h - x.l > 3 * r.atr).length;
      [[a.name, a.color], [fmt(r.atr)], [(r.atr / r.price * 100).toFixed(2) + '%'], [r.atrRatio.toFixed(2), r.atrRatio > 1.6 ? '#ff4d6a' : r.atrRatio < 0.75 ? '#3aa0ff' : '#e4e9f0'], [String(big), big > 5 ? '#c06bff' : '#e4e9f0']].forEach(([v, col], i) => D.txt(c, v, X(i), y, { size: 28, weight: 800, color: col || '#e4e9f0' })); });
  }
  function sigBoard(c, w, h) {
    D.bg(c, w, h); D.header(c, w, 'איתותים · כל הנכסים', 'מגמת 4 שעות + משיכה + רשימת בדיקה', '#22d39a'); let y = 120;
    for (const a of ASSETS) { if (!market[a.id] || !market[a.id].rep1h) { D.txt(c, a.name + ': אין מקור', w - 30, y, { size: 24 }); y += 66; continue; } const v = viewOf('sig', a.id), q = viewOf('qual', a.id), col = v.stance === 'long' ? '#22d39a' : v.stance === 'short' ? '#ff4d6a' : '#ffc23d';
      D.txt(c, a.name, w - 30, y, { size: 28, weight: 800, color: a.color }); D.txt(c, q.headline.match(/\d+ מתוך \d+/) ? q.headline.match(/\d+ מתוך \d+/)[0] : '', 30, y, { size: 22, align: 'left', color: '#9aa6b6' });
      D.txt(c, v.headline, w - 30, y + 28, { size: 18, color: col, max: w - 60 }); y += 66; }
  }
  function mtfBoard(c, w, h) {
    D.bg(c, w, h); D.header(c, w, 'מטריצת טווחים', '5 דקות · שעה · 4 שעות', '#22d39a'); const tf = [['5 דק\'', 'rep5'], ['שעה', 'rep1h'], ['4 שעות', 'rep4h']], cw = (w - 300) / 3;
    tf.forEach(([n], i) => D.txt(c, n, w - 280 - i * cw - cw / 2, 116, { align: 'center', size: 24, color: '#8a95a5', weight: 700 }));
    ASSETS.forEach((a, j) => { const s = market[a.id], y = 138 + j * 64; D.txt(c, a.name, w - 30, y + 38, { size: 28, weight: 800, color: a.color }); if (!s || !s.rep1h) return;
      tf.forEach(([, k], i) => { const r = s[k] || s.rep1h, col = r.trend === 'up' ? '#22d39a' : r.trend === 'down' ? '#ff4d6a' : '#ffc23d', x = w - 280 - (i + 1) * cw; c.fillStyle = col + '40'; D.rr(c, x + 8, y + 6, cw - 16, 54, 12); c.fill(); D.txt(c, trendHe(r.trend) + ' · RSI ' + r.rsi.toFixed(0), x + cw / 2, y + 42, { align: 'center', size: 22, weight: 700, color: col }); }); });
  }
  function checklist(c, w, h) { const v = viewOf('qual', S.focus); D.bg(c, w, h); D.header(c, w, 'רשימת בדיקה לפני איתות', byId(S.focus).name, '#22d39a'); let y = 130; D.txt(c, v.headline, w - 30, y, { size: 30, weight: 800, color: '#ffc23d' }); y += 60; for (const x of v.watching) { D.txt(c, x.value, w - 30, y, { size: 32, weight: 900, color: x.value === '✓' ? '#22d39a' : '#ff4d6a' }); D.txt(c, x.label, w - 80, y, { size: 26 }); y += 52; } }
  function evoBoard(c, w, h) {
    const S2 = evoState(S.focus); D.bg(c, w, h); D.header(c, w, `אבולוציה · ${byId(S.focus).name} · דור ${S2.gen}`, 'אימון (65%) מול בדיקה, 35% שלא נראו', '#9d7bff');
    if (!S2.pop.length) { D.txt(c, 'הדור הראשון בדרך…', w / 2, h / 2, { align: 'center', size: 34 }); return; }
    let y = 120; for (const x of S2.pop.slice(0, 8)) { const col = x.proven ? '#22d39a' : x.overfit ? '#ff4d6a' : '#9aa6b6'; D.txt(c, `#${x.id} ${x.desc}`, w - 30, y, { size: 19, color: '#e4e9f0', max: w * 0.62 }); D.txt(c, `${sg(x.train.avgR)} → ${sg(x.test.avgR)}R, ${x.test.n}`, 220, y, { size: 20, weight: 800, color: col, align: 'right' }); D.txt(c, x.proven ? 'מוכחת' : x.overfit ? 'התאמת-יתר' : 'לא מוכחת', 30, y, { size: 18, color: col, align: 'left' }); y += 70; }
  }
  function evoCurve(c, w, h) {
    const b = evoBest(S.focus); D.bg(c, w, h); D.header(c, w, 'עקומת ההון של המובילה', b ? b.desc : 'אין עדיין', '#9d7bff'); if (!b) return;
    const cv = [...b.train.curve, ...b.test.curve.slice(1).map(x => x + b.train.total)], lo = Math.min(0, ...cv), hi = Math.max(1, ...cv), X = i => 40 + i / (cv.length - 1 || 1) * (w - 80), Y = v => h - 60 - (v - lo) / (hi - lo) * (h - 200);
    c.strokeStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.moveTo(40, Y(0)); c.lineTo(w - 40, Y(0)); c.stroke();
    const cut = b.train.curve.length - 1; c.lineWidth = 5; c.strokeStyle = '#9aa6b6'; c.beginPath(); cv.slice(0, cut + 1).forEach((v, i) => i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v))); c.stroke();
    c.strokeStyle = b.proven ? '#22d39a' : '#c06bff'; c.beginPath(); cv.slice(cut).forEach((v, i) => i ? c.lineTo(X(cut + i), Y(v)) : c.moveTo(X(cut), Y(v))); c.stroke();
    c.setLineDash([10, 10]); c.strokeStyle = '#ffc23d'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(cut), 110); c.lineTo(X(cut), h - 50); c.stroke(); c.setLineDash([]);
    D.txt(c, 'אימון', X(cut) + 14, 140, { size: 22, color: '#9aa6b6' }); D.txt(c, 'בדיקה, לא נראתה', X(cut) - 14, 140, { size: 22, color: '#ffc23d', align: 'left' });
  }
  function evoLog(c, w, h) { const S2 = evoState(S.focus); D.boardBg(c, w, h); D.H(c, 'יומן מוטציות · ' + byId(S.focus).name, w - 40, 64, 42, '#6a1b9a'); let y = 130; for (const l of S2.log.slice(-9).reverse()) { D.H(c, `#${l.id} ${l.how}`, w - 40, y, 26); D.H(c, `${l.verdict} · ${sg(l.test)}R`, 40, y, 26, l.verdict === 'מוכחת' ? '#22d39a' : l.verdict === 'התאמת-יתר' ? '#ff4d6a' : '#777', 'left'); y += 82; } }
  function evoHall(c, w, h) { D.bg(c, w, h); D.header(c, w, 'היכל התהילה', 'רק גרסאות שהחזיקו מחוץ למדגם, 10+ עסקאות, מעל 0.05R', '#9d7bff'); let y = 120; for (const a of ASSETS) { const hl = evoState(a.id).hall[0]; D.txt(c, a.name, w - 30, y, { size: 26, weight: 800, color: a.color }); D.txt(c, hl ? `${hl.desc} · ${sg(hl.test.avgR)}R/${hl.test.n}` : 'עוד אין גרסה מוכחת', w - 200, y, { size: 19, color: hl ? '#22d39a' : '#8a95a5', max: w - 240 }); y += 64; } }
  function lessonsBoard(c, w, h) { D.boardBg(c, w, h); const L = lessons(); D.H(c, `לקחים · ${L.filter(l => l.status === 'candidate').length} ממתינים לך`, w - 40, 64, 42, '#a8b8ff'); let y = 130; for (const l of L.slice(-8).reverse()) { const col = l.status === 'approved' ? '#22d39a' : l.status === 'rejected' ? '#999' : '#c06bff'; y += 32 * D.wrap(c, (l.status === 'approved' ? '✔ ' : l.status === 'rejected' ? '✗ ' : '? ') + l.text, w - 40, y, w - 80, 32, { size: 24, color: col, font: D.HAND, weight: 700, lines: 2 }) + 14; if (y > h - 40) break; } if (!L.length) D.H(c, 'עוד אין לקחים. הם יגיעו מהשיחות בחדרים.', w / 2, h / 2, 32, '#888', 'center'); }
  function tradeBoard(c, w, h) {
    const T = trades(); D.bg(c, w, h); D.header(c, w, 'עסקה חיה במעקב', T.open.length ? `${T.open.length} פתוחות` : 'לחץ כדי לפתוח עסקה למעקב', '#c06bff');
    if (!T.open.length) { D.wrap(c, 'כשאתה בעסקה אמיתית, הזן כאן כניסה וסטופ. שישה סוכנים יעקבו: R נוכחי, סטופ לכניסה ב-1R, מימוש ב-1.5R, סטופ נגרר ואזהרת אירוע.', w - 40, 160, w - 80, 40, { size: 30, lines: 5 }); return; }
    let y = 130; for (const t of T.open.slice(0, 3)) { const st = tradeStatus(t, nextEvent()), a = byId(t.asset); D.txt(c, `${a.name} · ${stanceHe(t.dir)} מ-${fmt(t.entry)}`, w - 30, y, { size: 28, weight: 800, color: a.color }); D.txt(c, st.r != null ? sg(st.r) + 'R' : 'אין מקור', 30, y, { size: 34, weight: 900, align: 'left', color: st.r >= 0 ? '#22d39a' : '#ff4d6a' }); y += 38; for (const x of [...st.warn, ...st.rules].slice(0, 2)) { D.txt(c, '• ' + x, w - 30, y, { size: 20, color: st.warn.includes(x) ? '#c06bff' : '#ffc23d', max: w - 60 }); y += 28; } y += 18; }
  }
  function chalk(c, w, h, ag) {
    D.boardBg(c, w, h); const v = viewOf(ag.id, S.focus); const T = (s, x, y, o) => D.txt(c, s, x, y, { font: D.HAND, color: '#e4e9f0', weight: 700, ...o });
    T(ag.role + ' · ' + ag.name, w - 40, 70, { size: 44, color: '#4fd0ff' }); let y = 150; y += 46 * D.wrap(c, v.headline, w - 40, y, w - 80, 46, { size: 38, font: D.HAND, color: '#fff', weight: 700, lines: 2 }) + 20;
    for (const a of v.args.slice(0, 3)) { y += 38 * D.wrap(c, '• ' + a, w - 40, y, w - 80, 38, { size: 30, font: D.HAND, color: '#cfe0ff', weight: 700, lines: 3 }) + 14; }
    c.strokeStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 6; i++) { c.lineWidth = 30; c.beginPath(); c.moveTo(Math.random() * w, Math.random() * h); c.lineTo(Math.random() * w, Math.random() * h); c.stroke(); }
  }
  function leagueBoard(c, w, h, id) { const lg = league(id); D.bg(c, w, h); D.header(c, w, 'דיוק לפי סוכן · ' + byId(id).name, HIST.ready ? 'עבר + תחזיות חיות' : `מחשב… ${HIST.done}/${HIST.total || '?'}`, '#3fe0c0'); let y = 120; lg.slice(0, 9).forEach((x, i) => { const ag = agentById(x.id); D.txt(c, `${i + 1}. ${ag.name} · ${ag.short}`, w - 30, y, { size: 22, weight: 700, color: ag.color }); c.fillStyle = '#aed58155'; c.fillRect(200, y - 20, (w - 560) * x.p, 24); D.txt(c, `${Math.round(x.p * 100)}%, ${x.n} ×${x.w.toFixed(2)}`, 30, y, { size: 20, align: 'left' }); y += 44; }); if (!lg.length) D.txt(c, 'אוסף נתונים…', w / 2, h / 2, { align: 'center', size: 32 }); }
  function calibBoard(c, w, h) { const v = viewOf('calib', S.focus); listScreen(c, w, h, 'כיול ביטחון', 'האם ביטחון גבוה = יותר צודק?', '#3fe0c0', [v.headline, ...v.args]); }
  function verdBoard(c, w, h) { const vs = verdictStats(), v = viewOf('rep', S.focus); listScreen(c, w, h, 'פסקי הוועדה', `${vs.pending} ממתינים ל-24 שעות`, '#3fe0c0', [v.headline, ...v.args, vs.n ? `רצף נוכחי: ${vs.streak}` : 'כל דיון שמסתיים נשמר ונבדק אוטומטית']); }
  function crowdBoard(c, w, h) {
    D.bg(c, w, h); D.header(c, w, 'מה הרוב חושב', 'כל הסוכנים שנותנים כיוון', '#d47bff'); let y = 130;
    for (const a of ASSETS) { const vs = AGENTS.filter(x => PRICE_LENSES.has(x.lens)).map(x => cachedView(x.id, a.id)).filter(Boolean), L = vs.filter(x => x.stance === 'long').length, Sh = vs.filter(x => x.stance === 'short').length, n = vs.length || 1;
      D.txt(c, a.name, w - 30, y + 26, { size: 26, weight: 800, color: a.color }); const bw = w - 330; c.fillStyle = '#22d39a'; c.fillRect(40 + bw * (1 - L / n), y, bw * L / n, 34); c.fillStyle = '#ff4d6a'; c.fillRect(40, y, bw * Sh / n, 34); D.txt(c, `${L} לונג · ${Sh} שורט`, 40 + bw / 2, y + 26, { size: 20, align: 'center', weight: 700 }); y += 64; }
  }
  function podium(c, w, h) { const lg = league(); D.bg(c, w, h); D.header(c, w, 'ליגת הסוכנים', 'כל הנכסים · מדגם 5+', '#d47bff'); const top = lg.slice(0, 3), pos = [[w / 2, 250, '#ffc23d'], [w / 2 + 320, 320, '#b9c2cc'], [w / 2 - 320, 360, '#c06bff']]; top.forEach((x, i) => { const [px, py, col] = pos[i], ag = agentById(x.id); c.fillStyle = col + '55'; c.fillRect(px - 140, py, 280, h - py - 30); D.txt(c, String(i + 1), px, py + 70, { align: 'center', size: 64, weight: 900, color: col }); D.txt(c, ag.name, px, py - 40, { align: 'center', size: 34, weight: 800, color: ag.color }); D.txt(c, `${Math.round(x.p * 100)}% · ${x.n}`, px, py - 8, { align: 'center', size: 24 }); }); if (!top.length) D.txt(c, 'הליגה מתמלאת…', w / 2, h / 2, { align: 'center', size: 34 }); }
  function pubBoard(c, w, h) { const v = viewOf('pub', S.focus); listScreen(c, w, h, 'ניתוח לפרסום · ' + byId(S.focus).name, 'לחץ להעתקה', '#d47bff', [v.headline, ...v.args]); }
  function refBoard(c, w, h) { D.boardBg(c, w, h); D.H(c, 'מי צדק? תחזיות שנבדקו', w - 40, 64, 42, '#ad1457'); const done = preds().filter(p => p.res).slice(-8).reverse(); let y = 140; for (const p of done) { const ok = Object.values(p.res.ok || {}), a = byId(p.asset); D.H(c, `${a.name} · ${new Date(p.t).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit' })}: זז ${sg(p.res.move, 1)} ATR · ${ok.filter(Boolean).length}/${ok.length} צדקו`, w - 40, y, 26); y += 52; } if (!done.length) D.H(c, 'התחזיות נבדקות אחרי 24 שעות. חזור מחר.', w / 2, h / 2, 32, '#888', 'center'); }
  void hoursTo; void plan; void ranking; void morning;
}

// ---------- אמנות: שור, דוב, זהב, כסף, ביטקוין, את׳ריום, נאסד״ק, S&P ----------
const ART = {
  bull: { title: 'השור', c1: '#1f3a2e', c2: '#22d39a', lines: ['שוק שורי: מחירים עולים לאורך זמן.', 'השור תוקף מלמטה למעלה עם הקרניים.', 'אצלך: 82% מהעסקאות היו שורט. השור מזכיר לבדוק את המגמה הגבוהה.'] },
  bear: { title: 'הדוב', c1: '#3d2424', c2: '#ff4d6a', lines: ['שוק דובי: מחירים יורדים לאורך זמן.', 'הדוב מכה מלמעלה למטה עם הכפה.', 'שורט נכון רק כשהמגמה הגבוהה יורדת.'] },
  gold: { title: 'זהב · XAU', c1: '#4a3b1c', c2: '#d9b45a', lines: ['נכס מקלט. מתומחר בדולר, ולכן רגיש לדולר ולתשואות.', 'זוג מתואם: כסף (XAG).'] },
  silver: { title: 'כסף · XAG', c1: '#33383f', c2: '#e6ebf2', lines: ['תנודתי יותר מזהב, ונגרר אחריו.', 'שני איתותים על זהב וכסף יחד = אותו הימור פעמיים.'] },
  btc: { title: 'ביטקוין · BTC', c1: '#4a3218', c2: '#e09a45', lines: ['נסחר 24/7. סוף שבוע = נזילות נמוכה.', 'זוג מתואם: את׳ריום.'] },
  eth: { title: 'את׳ריום · ETH', c1: '#272c4a', c2: '#8f9bd6', lines: ['נוטה לזוז חזק יותר מביטקוין באותו כיוון.', 'מתאם גבוה עם BTC: לא מכפילים סיכון.'] },
  nq: { title: 'נאסד״ק 100', c1: '#1d3a3f', c2: '#5fb3c0', lines: ['100 חברות הטכנולוגיה הגדולות.', 'רגיש לריבית ולדוחות. זוג מתואם: S&P 500.'] },
  oil: { title: 'נפט · WTI', c1: '#2e2420', c2: '#c98a36', lines: ['נפט גולמי אמריקאי. MT5: USOIL, חוזה נפוץ 1,000 חביות.', '0.01 לוט = 10 חביות: כל 10 סנט במחיר = 1$.', 'רגיש למלאי הנפט, יום רביעי, ל-OPEC ולגיאופוליטיקה.'] },
  eur: { title: 'יורו/דולר · EURUSD', c1: '#1c2c46', c2: '#7aa6cc', lines: ['צמד המטבעות הנסחר ביותר בעולם.', '0.01 לוט = 1,000 יורו: כל פיפ (0.0001) = 0.10$.', 'עולה כשהדולר נחלש. הפוך לרוב למדד הדולר (DXY).'] },
  ils: { title: 'דולר/שקל · USDILS', c1: '#1d2d40', c2: '#93b4cf', lines: ['כמה שקלים עולה דולר אחד.', '0.01 לוט = 1,000$: כל אגורה בשער = 10 ₪, כ-2.7$.', 'השקל נוטה להתחזק כשהבורסות בארה״ב עולות, גופים מוסדיים מגדרים.'] },
  spx: { title: 'S&P 500', c1: '#223626', c2: '#7fae86', lines: ['500 החברות הגדולות בארה״ב.', 'מדד הסיכון של העולם. כשהוא יורד חזק, הכל מושפע.'] },
};
function symbol(c, kind, x, y, s) {
  c.save(); c.translate(x, y); c.fillStyle = '#dfe5ec'; c.strokeStyle = '#dfe5ec'; c.lineJoin = 'round'; c.lineCap = 'round';
  if (kind === 'btc') { c.font = `900 ${s * 0.75}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('B', 0, 4); c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(-s * 0.08, -s * 0.42); c.lineTo(-s * 0.08, s * 0.42); c.moveTo(s * 0.08, -s * 0.42); c.lineTo(s * 0.08, s * 0.42); c.stroke(); }
  else if (kind === 'eth') { c.lineWidth = s * 0.03; c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(0, -s * 0.45); c.lineTo(s * 0.26, s * 0.02); c.lineTo(0, s * 0.16); c.lineTo(-s * 0.26, s * 0.02); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.moveTo(-s * 0.26, s * 0.09); c.lineTo(0, s * 0.24); c.lineTo(s * 0.26, s * 0.09); c.lineTo(0, s * 0.45); c.closePath(); c.fill(); }
  else if (kind === 'gold' || kind === 'silver') { const bar = (bx, by) => { c.beginPath(); c.moveTo(bx - s * 0.2, by + s * 0.1); c.lineTo(bx + s * 0.2, by + s * 0.1); c.lineTo(bx + s * 0.14, by - s * 0.06); c.lineTo(bx - s * 0.14, by - s * 0.06); c.closePath(); c.fill(); c.stroke(); }; c.fillStyle = kind === 'gold' ? '#ffe28a' : '#f3f6fa'; c.strokeStyle = kind === 'gold' ? '#8a6410' : '#69737f'; c.lineWidth = 3; bar(-s * 0.21, s * 0.2); bar(s * 0.21, s * 0.2); bar(0, s * 0.03); }
  else if (kind === 'bull' || kind === 'bear') { const up = kind === 'bull'; c.lineWidth = s * 0.07; c.beginPath(); const pts = up ? [[-0.4, 0.3], [-0.15, 0.05], [0.05, 0.18], [0.38, -0.3]] : [[-0.4, -0.3], [-0.15, -0.05], [0.05, -0.18], [0.38, 0.3]]; pts.forEach(([px, py], i) => i ? c.lineTo(px * s, py * s) : c.moveTo(px * s, py * s)); c.stroke(); const [ex, ey] = pts[3], [qx, qy] = pts[2], an = Math.atan2(ey - qy, ex - qx); c.beginPath(); c.moveTo(ex * s, ey * s); c.lineTo(ex * s - Math.cos(an - 0.5) * s * 0.2, ey * s - Math.sin(an - 0.5) * s * 0.2); c.lineTo(ex * s - Math.cos(an + 0.5) * s * 0.2, ey * s - Math.sin(an + 0.5) * s * 0.2); c.closePath(); c.fill(); }
  else if (kind === 'oil') { c.fillStyle = '#d9b78c'; c.beginPath(); c.moveTo(0, -s * 0.42); c.bezierCurveTo(s * 0.12, -s * 0.2, s * 0.3, 0, s * 0.3, s * 0.16); c.arc(0, s * 0.16, s * 0.3, 0, PI); c.bezierCurveTo(-s * 0.3, 0, -s * 0.12, -s * 0.2, 0, -s * 0.42); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-s * 0.1, s * 0.12, s * 0.05, s * 0.1, 0.3, 0, 7); c.fill(); }
  else if (kind === 'eur' || kind === 'ils') { c.font = `900 ${s * 0.7}px Arial, "Noto Sans Hebrew", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(kind === 'eur' ? '€' : '₪', 0, s * 0.04); }
  else if (kind === 'nq' || kind === 'spx') { const vals = kind === 'nq' ? [0.2, 0.05, 0.12, -0.1, -0.02, -0.2, -0.32] : [0.25, 0.18, 0.2, 0.05, 0.1, -0.08, -0.2]; vals.forEach((v, i) => { const px = (-0.36 + i * 0.12) * s, up2 = i === 0 || v < vals[i - 1]; c.fillStyle = up2 ? '#bfe0cc' : '#e8c9cb'; c.fillRect(px - s * 0.035, v * s - s * 0.06, s * 0.07, s * 0.12); c.fillRect(px - 2, v * s - s * 0.11, 4, s * 0.22); }); }
  c.restore();
}
function artwork(c, w, h, kind) {
  // הדפס ממוסגר: פספרטו כהה, לוח פנימי בגוון עמוק, רשת דקה, סמל מאופק וכיתוב קטן
  const A = ART[kind], m = 34; c.fillStyle = D.T.bg1; c.fillRect(0, 0, w, h);
  const g = c.createLinearGradient(0, m, 0, h - 130); g.addColorStop(0, A.c1); g.addColorStop(1, D.T.bg0); c.fillStyle = g; c.fillRect(m, m, w - 2 * m, h - 130 - m);
  c.fillStyle = 'rgba(11,15,21,.45)'; c.fillRect(m, m, w - 2 * m, h - 130 - m);
  c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; for (let x = m; x < w - m; x += 28) { c.beginPath(); c.moveTo(x + 0.5, m); c.lineTo(x + 0.5, h - 130); c.stroke(); } for (let y = m; y < h - 130; y += 28) { c.beginPath(); c.moveTo(m, y + 0.5); c.lineTo(w - m, y + 0.5); c.stroke(); }
  c.strokeStyle = D.T.line2; c.strokeRect(m + 0.5, m + 0.5, w - 2 * m - 1, h - 130 - m - 1);
  c.save(); c.globalAlpha = 0.88; symbol(c, kind, w / 2, (h - 130 + m) / 2, w * 0.62); c.restore();
  c.fillStyle = A.c2; c.fillRect(w / 2 - 28, h - 104, 56, 2);
  D.txt(c, A.title, w / 2, h - 58, { align: 'center', size: 34, weight: 600, color: D.T.txt });
}

// ---------- לוח מפרט החוזים (MT5) ----------
const ICON = { XAU: 'gold', XAG: 'silver', BTC: 'btc', ETH: 'eth', NQ: 'nq', SPX: 'spx', OIL: 'oil', EUR: 'eur', ILS: 'ils' };
export function specBoard(c, w, h) {
  D.bg(c, w, h); const rows = ASSETS.filter(a => SPEC_DEF[a.id]).map(a => specRow(a.id)), eq = rows[0] ? rows[0].eq : 10000, acct = rows[0] && rows[0].acct;
  D.header(c, w, 'מפרט חוזים MT5 · כמה שווה כל תנועה', `ל-0.01 לוט · סטופ 1.8 ATR · 1% מ-${eq.toLocaleString('en-US')}$${acct ? '' : ', דוגמה'}`, '#ffc23d');
  const cols = ['נכס', '0.01 לוט =', 'תנועה של', 'רווח/הפסד', '1 ATR שעה', 'מרווח ל-0.01', 'לוטים ל-1%'], cx = [w - 30, w - 330, w - 600, w - 820, w - 1000, w - 1180, w - 1400];
  cols.forEach((t, i) => D.txt(c, t, cx[i], 122, { size: 22, color: '#8a95a5', weight: 700 }));
  const top = 150, rh = (h - top - 46) / rows.length;
  rows.forEach((r, j) => {
    const y = top + j * rh, mid = y + rh / 2 + 9; if (j % 2 === 0) { c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(20, y, w - 40, rh); }
    const ic = ART[ICON[r.id]]; if (ic) { const gr = c.createRadialGradient(w - 62, y + rh / 2 - 6, 4, w - 58, y + rh / 2, rh * 0.42); gr.addColorStop(0, ic.c2); gr.addColorStop(1, ic.c1); c.fillStyle = gr; c.beginPath(); c.arc(w - 58, y + rh / 2, rh * 0.38, 0, 7); c.fill(); symbol(c, ICON[r.id], w - 58, y + rh / 2, rh * 0.62); }
    D.txt(c, r.a.name, w - 110, mid - 6, { size: 27, weight: 800, color: r.a.color }); D.txt(c, r.s.sym + (r.s.custom ? ' ✎' : ''), w - 110, mid + 20, { size: 16, color: '#9aa6b6' });
    D.txt(c, r.lotTxt, cx[1], mid, { size: 22, max: 250 });
    D.txt(c, r.moveTxt, cx[2], mid, { size: 22, max: 210 });
    D.txt(c, r.perMove != null ? money(r.perMove) : 'אין מחיר', cx[3], mid, { size: 30, weight: 900, color: '#ffc23d' });
    D.txt(c, r.perAtr != null ? money(r.perAtr) : 'אין מקור', cx[4], mid, { size: 26, weight: 700 });
    D.txt(c, r.margin ? money(r.margin.v) + (r.margin.est ? ' ~' : '') : 'הזן מ-MT5', cx[5], mid, { size: 24, weight: 700, color: r.margin ? (r.margin.est ? '#4fd0ff' : '#22d39a') : '#8a95a5' });
    D.txt(c, r.lots ? (r.lots.lots >= 0.01 ? r.lots.lots.toFixed(2) : 'פחות מ-0.01') : '—', cx[6], mid, { size: 26, weight: 800, color: r.lots && r.lots.lots < 0.01 ? '#c06bff' : '#e4e9f0' });
  });
  D.txt(c, 'ירוק = הזנת בעצמך · ~ כתום = הערכה מנכס דומה · ✎ = עדכנת מפרט. כל ברוקר שונה: בדוק ב-MT5 ← Market Watch ← Specification. לחץ לעריכה', w - 30, h - 16, { size: 18, color: '#9aa6b6', max: w - 60 });
}

// ---------- ציורים ייעודיים (מהגרסה הקודמת) ----------
function strip(c, w, h) {
  c.fillStyle = '#060b16'; c.fillRect(0, 0, w, h); let x = w - 30;
  for (const a of ASSETS) { const s = market[a.id], p = s && s.price ? fmt(s.price) : 'אין מקור', ch = s && s.chg != null ? (s.chg >= 0 ? '▲' : '▼') + Math.abs(s.chg).toFixed(2) + '%' : '';
    D.txt(c, a.name, x, h * 0.72, { size: 40, weight: 800, color: a.color }); x -= c.measureText(a.name).width + 16; D.txt(c, p, x, h * 0.72, { size: 40, weight: 800, color: '#fff' }); x -= c.measureText(p).width + 14; D.txt(c, ch, x, h * 0.72, { size: 34, weight: 700, color: s && s.chg >= 0 ? '#22d39a' : '#ff4d6a' }); x -= c.measureText(ch).width + 70; }
}
function tickerTape(c, w, h) {
  c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(6,14,30,.78)'; c.fillRect(0, 30, w, h - 60);
  c.fillStyle = '#3aa0ff'; c.fillRect(0, 30, w, 4); c.fillRect(0, h - 34, w, 4);
  let x = w - 40; const items = [...ASSETS, ...ASSETS];
  for (const a of items) {
    const s = market[a.id], p = s && s.price ? fmt(s.price) : 'אין מקור', ch = s && s.chg != null ? (s.chg >= 0 ? '▲' : '▼') + Math.abs(s.chg).toFixed(2) + '%' : '';
    D.txt(c, a.name, x, h / 2 + 18, { size: 62, weight: 800, color: a.color }); x -= c.measureText(a.name).width + 24;
    D.txt(c, p, x, h / 2 + 18, { size: 62, weight: 800, color: '#fff' }); x -= c.measureText(p).width + 18;
    D.txt(c, ch, x, h / 2 + 18, { size: 50, weight: 700, color: s && s.chg >= 0 ? '#22d39a' : '#ff4d6a' }); x -= c.measureText(ch).width + 80;
    if (x < 0) break;
  }
}
function morningPoster(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'ניתוח הבוקר', morning ? new Date(morning.updated).toLocaleString('he-IL') : 'אין מקור', '#ffc23d');
  if (!morning) return;
  let y = 110; for (const [k, a] of Object.entries(morning.assets)) { const hi = (morning.history || []).filter(x => x.a === k).pop(); D.txt(c, `${a.name}: ${hi ? hi.v + ' · ' + hi.bias : ''}`, w - 30, y, { size: 34, weight: 800, color: '#ffc23d' }); y += 44; y += 32 * D.wrap(c, a.technical.trend, w - 30, y, w - 60, 32, { size: 26, lines: 2 }) + 20; }
  D.wrap(c, (morning.note || '').slice(0, 400), w - 30, y + 10, w - 60, 30, { size: 22, color: '#9aa6b6', lines: 6 });
}
function newsEvents(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'האירועים הבאים', 'מתוך analyses.json', '#4fd0ff');
  if (!morning) { D.txt(c, 'אין מקור', w / 2, h / 2, { align: 'center', size: 40 }); return; }
  const now = Date.now(); let y = 120;
  for (const e of (morning.events || []).slice(0, 6)) { const t = new Date(e.t), hrs = (t - now) / 36e5; D.txt(c, (hrs > 0 ? (hrs < 48 ? `בעוד ${hrs.toFixed(0)} ש׳` : `בעוד ${Math.round(hrs / 24)} ימים`) : 'עבר'), 30, y, { size: 22, align: 'left', color: e.imp === 'גבוה' ? '#ff4d6a' : '#9aa6b6', weight: 700 }); D.txt(c, t.toLocaleString('he-IL', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }), w - 30, y, { size: 22, color: '#4fd0ff', weight: 700 }); y += 30; y += 28 * D.wrap(c, e.e, w - 30, y, w - 60, 28, { size: 22, lines: 2 }) + 12; }
}
function newsHeads(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'כותרות', 'כל כותרת עם מקור', '#4fd0ff');
  let y = 120; for (const n of (morning && morning.news || []).slice(0, 6)) { y += 34 * D.wrap(c, '◆ ' + n.h, w - 30, y, w - 60, 34, { size: 26, lines: 2 }); D.txt(c, n.s || '', w - 30, y, { size: 18, color: '#8a95a5' }); y += 30; }
  if (!morning) D.txt(c, 'אין מקור', w / 2, h / 2, { align: 'center', size: 40 });
}
function newsMacro(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'רקע מאקרו · זהב', '', '#4fd0ff');
  const m = morning && morning.assets.XAUUSD && morning.assets.XAUUSD.macro; if (!m || !m.drivers) { D.txt(c, 'אין מקור', w / 2, h / 2, { align: 'center', size: 40 }); return; }
  let y = 116; for (const d of m.drivers.slice(0, 5)) { D.txt(c, d.n, w - 30, y, { size: 28, weight: 800 }); D.txt(c, d.impact, 30, y, { size: 26, weight: 800, align: 'left', color: d.impact === 'שלילי' ? '#ff4d6a' : d.impact === 'חיובי' ? '#22d39a' : '#ffc23d' }); y += 34; y += 28 * D.wrap(c, d.why || '', w - 30, y, w - 60, 28, { size: 22, color: '#9aa6b6', lines: 2 }) + 10; }
}
const SESS = [['אסיה, טוקיו', 0, 9, '#d18a84'], ['לונדון', 7, 16, '#82b1ff'], ['ניו יורק', 13.5, 20, '#bfe0cc']];
function sessionsScr(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'סשנים, שעון UTC', new Date().toUTCString().slice(17, 22) + ' UTC', '#4fd0ff');
  const now = new Date(), hr = now.getUTCHours() + now.getUTCMinutes() / 60, x0 = 40, x1 = w - 40, X = t => x1 - (t / 24) * (x1 - x0);
  SESS.forEach(([n, a, b, col], i) => { const y = 150 + i * 150, open = hr >= a && hr < b; c.fillStyle = col + (open ? 'cc' : '44'); D.rr(c, X(b), y, X(a) - X(b), 70, 14); c.fill(); D.txt(c, n + (open ? ' · פתוח' : ''), X(a) - 16, y + 46, { size: 30, weight: 800, color: '#070b16' }); });
  c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(X(hr), 120); c.lineTo(X(hr), h - 40); c.stroke();
  const wk = now.getUTCDay(); if (wk === 6 || wk === 0) D.txt(c, 'סוף שבוע: השווקים המסורתיים סגורים, הקריפטו פתוח', w / 2, h - 60, { align: 'center', size: 26, color: '#ffc23d' });
}
function contextBoard(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'הקשר: DXY, תשואות, VIX', 'מדיניות: אין מקור = אין מקור', '#4fd0ff');
  const note = morning ? JSON.stringify(morning.assets) : '', dxy = note.match(/DXY\)?","v":"כ-([0-9]{2,3}(?:\.[0-9]+)?)/), y10 = note.match(/10 שנים","v":"כ-([0-9]\.[0-9]+)%/);
  D.txt(c, 'DXY', w - 40, 170, { size: 40, weight: 800 }); D.txt(c, dxy ? dxy[1] + ', מניתוח הבוקר, לא חי' : 'אין מקור', w - 240, 170, { size: 34, color: dxy ? '#ffc23d' : '#8a95a5' });
  D.txt(c, 'תשואת 10 שנים', w - 40, 260, { size: 34, weight: 800 }); D.txt(c, y10 ? y10[1] + '%, מניתוח הבוקר' : 'אין מקור', w - 400, 260, { size: 34, color: y10 ? '#ffc23d' : '#8a95a5' });
  D.txt(c, 'VIX', w - 40, 350, { size: 40, weight: 800 }); D.txt(c, 'אין מקור חי במתחם', w - 240, 350, { size: 30, color: '#8a95a5' });
  const e = nextEvent(); if (e) D.txt(c, `האירוע הבא: ${e.e.slice(0, 50)}`, w - 40, 470, { size: 26, color: '#c06bff', max: w - 80 });
}
function rankBoard(c, w, h) {
  D.boardBg(c, w, h); D.H(c, 'דירוג הסורקת · כל הנכסים', w - 40, 60, 42, '#ff4d6a');
  const rk = ranking(); let y = 140;
  rk.forEach((r, i) => { const a = byId(r.id); D.H(c, `${i + 1}. ${a.name}`, w - 40, y, 34); c.fillStyle = r.dir === 'long' ? 'rgba(42,157,143,.4)' : r.dir === 'short' ? 'rgba(230,57,70,.35)' : 'rgba(120,120,120,.3)'; c.fillRect(w - 600 - r.sc * 7, y - 30, r.sc * 7, 38); D.H(c, `${r.sc} ${r.dir === 'long' ? 'לונג' : r.dir === 'short' ? 'שורט' : ''}`, w - 610 - r.sc * 7, y, 28, '#cfe0ff'); y += 74; });
  if (!rk.length) D.H(c, 'טוען נתונים…', w / 2, h / 2, 36, '#888', 'center');
}
function riskDash(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'סיכונים · כל הנכסים', 'ATR, מגמה גבוהה, מתיחה, אירוע', '#b07bff');
  const cols = ['נכס', 'מגמת 4H', 'מותר', 'ATR ×ממוצע', 'מתיחה', 'RSI'], X = i => w - 40 - i * ((w - 80) / cols.length);
  cols.forEach((t, i) => D.txt(c, t, X(i), 116, { size: 22, color: '#8a95a5', weight: 700 }));
  ASSETS.forEach((a, j) => {
    const s = market[a.id], y = 160 + j * 62; if (!s || !s.rep1h) { D.txt(c, a.name + ': ' + (s ? s.src || 'טוען' : 'טוען'), X(0), y, { size: 26 }); return; }
    const h4 = s.rep4h || s.rep1h, r = s.rep1h, ok = h4.trend === 'up' ? 'רק לונג' : h4.trend === 'down' ? 'רק שורט' : 'קטן בלבד';
    const vals = [[a.name, a.color], [trendHe(h4.trend)], [ok, h4.trend === 'range' ? '#ffc23d' : '#22d39a'], [r.atrRatio.toFixed(2), r.atrRatio > 1.6 ? '#ff4d6a' : '#e4e9f0'], [r.stretch.toFixed(1), Math.abs(r.stretch) > 3 ? '#ff4d6a' : '#e4e9f0'], [r.rsi.toFixed(0), r.rsi > 70 || r.rsi < 30 ? '#ffc23d' : '#e4e9f0']];
    vals.forEach(([v, col], i) => D.txt(c, v, X(i), y, { size: 28, weight: 800, color: col || '#e4e9f0' }));
  });
  const e = nextEvent(); D.txt(c, e ? `האירוע הבא בעוד ${hoursTo(e).toFixed(0)} שעות: ${e.e.slice(0, 60)}` : 'אין אירוע ידוע', w - 40, h - 30, { size: 22, color: '#c06bff', max: w - 80 });
}
function posBoard(c, w, h, id) {
  D.boardBg(c, w, h); const a = byId(id), s = market[id]; D.H(c, `ניהול עסקה · ${a.name}`, w - 40, 60, 42, '#ff4d6a');
  if (!s || !s.rep1h) { D.H(c, 'אין מקור', w / 2, h / 2, 40, '#888', 'center'); return; }
  const r = s.rep1h, d = (s.rep4h || r).trend === 'down' ? 'short' : 'long', p = plan(r, d);
  const rows = [['כיוון לפי 4H', d === 'long' ? 'לונג' : 'שורט'], ['כניסה', fmt(p.entry)], ['סטופ', fmt(p.stop) + `, ${p.rAtr.toFixed(1)} ATR`], ['TP1 · 1.5R', fmt(p.tps[0])], ['TP2 · 2.5R', fmt(p.tps[1])], ['TP3 · 4R', fmt(p.tps[2])], ['נגרר', fmt(r.ma.e13 - (d === 'long' ? 1 : -1) * 0.25 * r.atr) + ' (EMA13 − 0.25 ATR)']];
  let y = 130; for (const [l, v] of rows) { D.H(c, l + ':', w - 40, y, 28, '#4fd0ff'); D.H(c, v, w - 360, y, 30, '#cfe0ff'); y += 54; }
  D.H(c, 'ב-1R סטופ לכניסה · ב-1.5R מימוש חלקי · הערכה מכללים, לא ייעוץ', 40, h - 24, 22, '#ff4d6a', 'left');
}
void FAMS; void THREE;
