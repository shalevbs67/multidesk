// תוכן כל חדר: שולחנות, סוכנים, מסכים, לוחות, מודעות. כל ציור קורא את מצב העולם (S) בזמן הציור.
import * as THREE from '../vendor/three.bundle.js';
import { Surface, skyline, WALL_H } from './scene.js';
import { AGENTS, agentById, ranking, nextEvent, hoursTo, MKEY } from './agents.js';
import { ASSETS, market, morning, byId } from './data.js';
import { FACTS, notes } from './knowledge.js';
import { scenarios, fmt, plan } from './ta.js';
import * as D from './draw.js';

const PI = Math.PI;

export function furnish(scene, W, S) {
  const { M, box, plant, surfaceOn, addCol } = W;
  const SF = (w, h, px, py, o) => new Surface(w, h, px, py, o);
  W.byKind = {};
  const reg = (id, sf, title) => { sf.id = id; sf.title = title; sf.mesh.userData.action = { type: 'surface', id }; sf.group.children.forEach(c => { if (c.userData.action) c.userData.action = { type: 'surface', id }; }); W.byKind[id] = sf; return sf; };

  // ================= חדר המסחר =================
  {
    const T = { x: 0, z: -15.5, w: 2.5, l: 8.6 };
    const top = new THREE.Mesh(new (THREE.RoundedBoxGeometry)(T.w, 0.08, T.l, 4, 0.035), M.walnut); top.position.set(T.x, 0.74, T.z); top.castShadow = top.receiveShadow = true; scene.add(top);
    const inlay = new THREE.Mesh(new THREE.PlaneGeometry(0.5, T.l - 1.2), new THREE.MeshBasicMaterial({ color: '#4fc3f7', toneMapped: false, transparent: true, opacity: 0.55 })); inlay.rotation.x = -PI / 2; inlay.position.set(T.x, 0.781, T.z); scene.add(inlay);
    [-2.6, 2.6].forEach(dz => box(1.1, 0.7, 0.9, M.black, T.x, 0.35, T.z + dz));
    top.userData.action = { type: 'table' }; W.clickables.push(top, inlay); inlay.userData.action = { type: 'table' };
    addCol(T.x - T.w / 2 - 0.05, T.z - T.l / 2 - 0.05, T.x + T.w / 2 + 0.05, T.z + T.l / 2 + 0.05);
    W.table = { x: T.x, z: T.z, y: 0.78 };
    // שטיח
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 12), new THREE.MeshStandardMaterial({ color: '#1a2233', roughness: 1 })); rug.rotation.x = -PI / 2; rug.position.set(0, 0.005, T.z); rug.receiveShadow = true; scene.add(rug);
    const order = [['scanner', -1.68, -18.7], ['smc', -1.68, -17.0], ['entry', -1.68, -15.3], ['exit', -1.68, -13.6], ['tm', 1.68, -18.7], ['news', 1.68, -17.0], ['risk', 1.68, -15.3], ['devil', 1.68, -13.6]];
    for (const [id, x, z] of order) W.seatAgent(agentById(id), x, z, x < 0 ? -PI / 2 : PI / 2, 0.78, 0.6);
    W.emptySeat(-1.68, -11.9, -PI / 2); W.emptySeat(1.68, -11.9, PI / 2); W.emptySeat(0, -20.6, PI);
    W.userSeat = { x: 0, z: -10.2, ry: 0 }; W.emptySeat(0, -10.35, 0);
    // קיר מסכים
    const zW = -25 + 0.16;
    reg('wall', surfaceOn(SF(6.6, 3.7, 2560, 1436, { draw: (c, w, h) => D.wallChart(c, w, h, S.focus, '1h') }), 0, 2.25, zW, 0), 'הגרף הראשי');
    reg('tiles', surfaceOn(SF(3.1, 2.3, 1280, 950, { draw: (c, w, h) => D.tiles(c, w, h, S.focus) }), -5.9, 2.3, zW, 0), 'מחירים');
    reg('m5', surfaceOn(SF(3.1, 2.3, 1280, 950, { draw: (c, w, h) => D.wallChart(c, w, h, S.focus, '5m') }), 5.9, 2.3, zW, 0), 'גרף 5 דקות');
    box(16.5, 0.12, 0.5, M.black, 0, 0.35, -24.7); // מדף תחתון
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(16.6, 0.05), new THREE.MeshBasicMaterial({ color: '#4fc3f7', toneMapped: false })); glow.position.set(0, 0.42, -24.44); scene.add(glow);
    // לוחות כתיבה
    reg('bLevels', surfaceOn(SF(4.4, 2.2, 2048, 1024, { emissive: false, frame: 'board', draw: (c, w, h) => D.boardLevels(c, w, h, S.focus) }), -10.86, 1.85, -19.2, PI / 2), 'לוח: תרשים ונקודות ציון');
    reg('bScen', surfaceOn(SF(4.4, 2.2, 2048, 1024, { emissive: false, frame: 'board', draw: (c, w, h) => D.boardScenarios(c, w, h, S.focus, market[S.focus] && market[S.focus].rep1h ? scenarios(market[S.focus].rep1h) : null) }), -10.86, 1.85, -13.2, PI / 2), 'לוח: תרחישים');
    reg('bBT', surfaceOn(SF(4.4, 2.2, 2048, 1024, { emissive: false, frame: 'board', draw: (c, w, h) => D.boardBacktest(c, w, h, S.focus) }), 10.86, 1.85, -20.2, -PI / 2), 'לוח: בדיקה היסטורית ועתידית');
    // חלון לעיר
    const win = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.6), new THREE.MeshBasicMaterial({ map: skyline(), toneMapped: false })); win.position.set(10.89, 2.1, -12.5); win.rotation.y = -PI / 2; win.material.color.setScalar(0.85); scene.add(win);
    for (let i = 0; i <= 4; i++) box(0.08, 2.7, 0.08, M.black, 10.84, 2.1, -15.5 + i * 1.5);
    box(0.1, 0.08, 6.1, M.black, 10.84, 3.43, -12.5); box(0.14, 0.08, 6.1, M.black, 10.82, 0.78, -12.5);
    plant(-10.2, -24.2, 1.3); plant(10.2, -24.2, 1.3); plant(-10.2, -7.8, 1.1); plant(10.2, -7.8, 1.1);
    // שולחנות עבודה צדדיים עם מסכים (אווירה של חדר מסחר)
    for (const [x, ry] of [[-8.6, PI / 2], [8.6, -PI / 2]]) for (const z of [-23.2]) {
      box(1.8, 0.05, 0.8, M.walnut, x, 0.75, z, ry); box(1.7, 0.72, 0.05, M.black, x, 0.37, z, ry);
      [-0.45, 0.45].forEach((o, i) => { const sf = SF(0.78, 0.46, 640, 380, { draw: (c, w, h) => D.wallChart(c, w, h, ASSETS[(i + (x > 0 ? 2 : 0) + S.rot) % 6].id, '5m') }); surfaceOn(sf, x + Math.sin(ry) * -0.15, 1.12, z + o, ry); sf.id = 'deskScr' + x + i; sf.mesh.userData.action = { type: 'surface', id: sf.id }; W.byKind[sf.id] = sf; sf.title = 'מסך עבודה'; });
      addCol(x - 0.6, z - 1, x + 0.6, z + 1);
    }
  }

  // ================= לובי =================
  {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, 0.35, 64), M.black); ped.position.set(0, 0.175, 0); ped.castShadow = true; scene.add(ped); addCol(-1.4, -1.4, 1.4, 1.4);
    const ringL = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.025, 12, 96), new THREE.MeshBasicMaterial({ color: '#4fc3f7', toneMapped: false })); ringL.rotation.x = PI / 2; ringL.position.y = 0.36; scene.add(ringL);
    const tick = SF(1, 1, 4096, 256, { frame: 'none', draw: (c, w, h) => tickerTape(c, w, h) });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.42, 96, 1, true), new THREE.MeshBasicMaterial({ map: tick.tex, toneMapped: false, side: THREE.DoubleSide, transparent: true }));
    ring.position.y = 2.75; scene.add(ring); tick.mesh = ring; W.surfaces.push(tick); tick.id = 'ticker'; W.ticker = ring;
    // הולוגרמה: גרף תלת-ממדי של הנכס בפוקוס
    W.holo = new THREE.Group(); W.holo.position.set(0, 0.4, 0); scene.add(W.holo);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 2.1, 48, 1, true), new THREE.MeshBasicMaterial({ color: '#4fc3f7', transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); beam.position.y = 1.05; W.holo.add(beam);
    ped.userData.action = { type: 'surface', id: 'wall' }; W.clickables.push(ped);
    // לוח מודעות
    reg('cork', surfaceOn(SF(3.4, 1.9, 1700, 950, { emissive: false, frame: 'board', draw: (c, w, h) => D.cork(c, w, h, notes()) }), -6.86, 1.75, 4.2, PI / 2), 'לוח מודעות').mesh.userData.action = { type: 'cork' };
    W.byKind.cork.group.children.forEach(c => c.userData.action = { type: 'cork' });
    // מודעות: לכל חדר מודעה שמובילה אליו
    W.posterAt('חדר המסחר', ['8 סוכנים סביב שולחן אחד, קיר מסכים חי ולוחות כתיבה.', 'דיון חי על כל נכס: טיעונים, חיזוקים, הצבעה.', 'לחץ כאן כדי ללכת'], '#1565c0', -3.6, -6.86, 0, { type: 'goto', room: 'trade' });
    W.posterAt('מכונת הזמן', ['מצבים דומים בעבר ומה קרה אחריהם.', 'בדיקות עבר ל-4 אסטרטגיות.', 'לחץ כדי ללכת'], '#00796b', -6.86, -4, PI / 2, { type: 'goto', room: 'lab' });
    W.posterAt('חדר החדשות', ['לוח האירועים, ניתוח הבוקר והרקע המאקרו.', 'לחץ כדי ללכת'], '#e65100', 6.86, -4, -PI / 2, { type: 'goto', room: 'news' });
    W.posterAt('חדר הסיכונים', ['הלקחים מהביצועים שלך, ניהול עסקה ומתאם בין נכסים.', 'לחץ כדי ללכת'], '#b71c1c', 3.6, 6.86, PI, { type: 'goto', room: 'risk' });
    reg('morningP', surfaceOn(SF(2.6, 1.85, 1100, 780, { draw: (c, w, h) => morningPoster(c, w, h) }), 6.86, 1.65, 4, -PI / 2), 'ניתוח הבוקר');
    // ספות ושולחן קפה
    for (const [x, z, ry] of [[-4.2, -3.6, PI / 2], [-3.6, -5.2, 0]]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const s = new THREE.Mesh(new (THREE.RoundedBoxGeometry)(2, 0.42, 0.85, 3, 0.08), M.sofa); s.position.y = 0.3; s.castShadow = true; g.add(s); const b = new THREE.Mesh(new (THREE.RoundedBoxGeometry)(2, 0.55, 0.22, 3, 0.08), M.sofa); b.position.set(0, 0.62, 0.32); g.add(b); addCol(x - 1.05, z - 1.05, x + 1.05, z + 1.05); }
    box(1, 0.05, 1, M.glass, -3.2, 0.42, -3.4); box(0.06, 0.4, 0.06, M.steel, -3.2, 0.2, -3.4);
    plant(-6.3, -6.3, 1.2); plant(6.3, -6.3, 1.2); plant(6.3, 6.3, 1.2); plant(-6.3, 6.3, 1.2);
    // דלפק קבלה
    const desk = new THREE.Mesh(new (THREE.RoundedBoxGeometry)(3.2, 1.05, 0.7, 4, 0.08), new THREE.MeshStandardMaterial({ color: '#f5f6f8', roughness: 0.25, metalness: 0.1 })); desk.position.set(4.3, 0.525, 4.6); desk.castShadow = true; scene.add(desk); addCol(2.6, 4.2, 6.0, 5.0);
    const dl = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.06), new THREE.MeshBasicMaterial({ color: '#4fc3f7', toneMapped: false })); dl.position.set(4.3, 0.85, 4.24); dl.rotation.y = Math.PI; scene.add(dl);
  }

  // ================= חדר החדשות =================
  {
    const xE = 19 - 0.16, names = [['events', 'לוח אירועים', (c, w, h) => newsEvents(c, w, h)], ['heads', 'כותרות', (c, w, h) => newsHeads(c, w, h)], ['macro', 'רקע מאקרו', (c, w, h) => newsMacro(c, w, h)], ['sessions', 'סשנים פתוחים', (c, w, h) => sessions(c, w, h)], ['ctx', 'הקשר: VIX ו-DXY', (c, w, h) => contextBoard(c, w, h)], ['nqTile', 'מחירים', (c, w, h) => D.tiles(c, w, h, S.focus)]];
    names.forEach(([id, title, draw], i) => reg(id, surfaceOn(SF(3.4, 1.9, 1280, 715, { draw }), xE, i < 3 ? 2.9 : 1.0 + 0.05, -3.6 + (i % 3) * 3.6, -PI / 2), title));
    // דסק עם הסוכן יואב
    box(1, 0.05, 2.4, M.walnut, 14.62, 0.76, 0); box(0.9, 0.7, 0.05, M.black, 14.62, 0.38, 1.15); box(0.9, 0.7, 0.05, M.black, 14.62, 0.38, -1.15);
    addCol(14.1, -1.25, 15.15, 1.25);
    W.seatAgent(agentById('anchor'), 13.55, 0, -PI / 2, 0.785, 0.85);
    reg('bEvents', surfaceOn(SF(4.4, 2.2, 2048, 1024, { emissive: false, frame: 'board', draw: (c, w, h) => D.boardEvents(c, w, h) }), 13, 1.85, -6.86, 0), 'לוח: אירועים');
    plant(8, -6.2, 1.1); plant(18.2, 6.2, 1.1); plant(8, 6.2, 1.1);
    W.posterAt('מדיניות נתונים', ['אין מקור = "אין מקור". לא ממציאים ערך.', 'DXY: עדיין בלי מקור חי.', 'VIX: CBOE, ואם נכשל: קירוב.'], '#5d4037', 13, 6.86, PI);
  }

  // ================= מכונת הזמן (מעבדה) =================
  {
    reg('cone', surfaceOn(SF(5.2, 2.9, 2048, 1142, { draw: (c, w, h) => { const ag = agentById('tm'); const v = S.views.tm && S.views.tm.asset === S.focus ? S.views.tm : null; if (v) D.agentScreen(c, w, h, ag, v, S.logs.tm || []); else { D.bg(c, w, h); D.txt(c, 'מכונת הזמן מחשבת…', w / 2, h / 2, { align: 'center', size: 40 }); } } }), -18.84, 2.2, 0, PI / 2), 'מכונת הזמן: אנלוגים');
    reg('bBT2', surfaceOn(SF(4.4, 2.2, 2048, 1024, { emissive: false, frame: 'board', draw: (c, w, h) => D.boardBacktest(c, w, h, S.focus) }), -13, 1.85, -6.86, 0), 'לוח: בדיקות עבר');
    reg('rank', surfaceOn(SF(4.4, 2.2, 2048, 1024, { emissive: false, frame: 'board', draw: (c, w, h) => rankBoard(c, w, h) }), -13, 1.85, 6.86, PI), 'לוח: דירוג הסורקת');
    box(1, 0.05, 2.4, M.walnut, -14.62, 0.76, 0); box(0.9, 0.7, 0.05, M.black, -14.62, 0.38, 1.15); box(0.9, 0.7, 0.05, M.black, -14.62, 0.38, -1.15);
    addCol(-15.15, -1.25, -14.1, 1.25);
    W.seatAgent(agentById('quant'), -13.55, 0, PI / 2, 0.785, 0.85);
    // ארונות שרתים עם נורות מהבהבות
    W.leds = [];
    for (let i = 0; i < 4; i++) {
      const x = -18.4, z = -5.8 + i * 0.75 + (i > 1 ? 9.2 : 0); box(0.7, 2.1, 0.65, M.black, x, 1.05, z); addCol(x - 0.4, z - 0.4, x + 0.4, z + 0.4);
      for (let j = 0; j < 12; j++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.02), new THREE.MeshBasicMaterial({ color: j % 3 ? '#26d07c' : '#4fc3f7', toneMapped: false })); l.position.set(x + 0.355, 0.4 + j * 0.13, z - 0.2 + (j % 4) * 0.1); l.rotation.y = PI / 2; scene.add(l); W.leds.push(l); }
    }
    plant(-7.8, -6.2, 1.1); plant(-7.8, 6.2, 1.1);
  }

  // ================= חדר הסיכונים =================
  {
    reg('riskDash', surfaceOn(SF(5.2, 2.9, 2048, 1142, { draw: (c, w, h) => riskDash(c, w, h) }), 0, 2.2, 18.84, PI), 'לוח סיכונים: כל הנכסים');
    reg('bLessons', surfaceOn(SF(4.4, 2.2, 2048, 1024, { emissive: false, frame: 'board', draw: (c, w, h) => D.boardLessons(c, w, h, FACTS) }), -6.86, 1.85, 13, PI / 2), 'לוח: לקחים');
    reg('bPos', surfaceOn(SF(4.4, 2.2, 2048, 1024, { emissive: false, frame: 'board', draw: (c, w, h) => posBoard(c, w, h, S.focus) }), 6.86, 1.85, 13, -PI / 2), 'לוח: ניהול עסקה');
    box(2.4, 0.05, 1, M.walnut, 0, 0.76, 14.62); box(0.05, 0.7, 0.9, M.black, 1.15, 0.38, 14.62); box(0.05, 0.7, 0.9, M.black, -1.15, 0.38, 14.62);
    addCol(-1.25, 14.1, 1.25, 15.15);
    W.seatAgent(agentById('journal'), 0, 13.55, PI, 0.785, 0.85);
    plant(-6.2, 18.2, 1.1); plant(6.2, 18.2, 1.1); plant(-6.2, 7.8, 1); plant(6.2, 7.8, 1);
  }
  void WALL_H; void hoursTo; void MKEY; void fmt; void byId; void morning; void AGENTS;
}

// ---------- ציורים ייעודיים לחדרים ----------
function tickerTape(c, w, h) {
  c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(6,14,30,.78)'; c.fillRect(0, 30, w, h - 60);
  c.fillStyle = '#4fc3f7'; c.fillRect(0, 30, w, 4); c.fillRect(0, h - 34, w, 4);
  let x = w - 40; const items = [...ASSETS, ...ASSETS];
  for (const a of items) {
    const s = market[a.id], p = s && s.price ? fmt(s.price) : 'אין מקור', ch = s && s.chg != null ? (s.chg >= 0 ? '▲' : '▼') + Math.abs(s.chg).toFixed(2) + '%' : '';
    D.txt(c, a.name, x, h / 2 + 18, { size: 62, weight: 800, color: a.color }); x -= c.measureText(a.name).width + 24;
    D.txt(c, p, x, h / 2 + 18, { size: 62, weight: 800, color: '#fff' }); x -= c.measureText(p).width + 18;
    D.txt(c, ch, x, h / 2 + 18, { size: 50, weight: 700, color: s && s.chg >= 0 ? '#26d07c' : '#ff5468' }); x -= c.measureText(ch).width + 80;
    if (x < 0) break;
  }
}
function morningPoster(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'ניתוח הבוקר', morning ? new Date(morning.updated).toLocaleString('he-IL') : 'אין מקור', '#ffd54f');
  if (!morning) return;
  let y = 110; for (const [k, a] of Object.entries(morning.assets)) { const hi = (morning.history || []).filter(x => x.a === k).pop(); D.txt(c, `${a.name}: ${hi ? hi.v + ' · ' + hi.bias : ''}`, w - 30, y, { size: 34, weight: 800, color: '#ffd54f' }); y += 44; y += 32 * D.wrap(c, a.technical.trend, w - 30, y, w - 60, 32, { size: 24, lines: 3 }) + 20; }
  D.wrap(c, (morning.note || '').slice(0, 400), w - 30, y + 10, w - 60, 30, { size: 22, color: '#9fb3d9', lines: 6 });
}
function newsEvents(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'האירועים הבאים', 'מתוך analyses.json', '#ffb74d');
  if (!morning) { D.txt(c, 'אין מקור', w / 2, h / 2, { align: 'center', size: 40 }); return; }
  const now = Date.now(); let y = 120;
  for (const e of (morning.events || []).slice(0, 6)) { const t = new Date(e.t), hrs = (t - now) / 36e5; D.txt(c, (hrs > 0 ? (hrs < 48 ? `בעוד ${hrs.toFixed(0)} ש׳` : `בעוד ${Math.round(hrs / 24)} ימים`) : 'עבר'), 30, y, { size: 22, align: 'left', color: e.imp === 'גבוה' ? '#ff5468' : '#9fb3d9', weight: 700 }); D.txt(c, e.e, w - 30, y, { size: 24, max: w - 260 }); y += 52; }
}
function newsHeads(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'כותרות', 'מקורות בקישור (לחץ לפתיחה)', '#ffb74d');
  let y = 120; for (const n of (morning && morning.news || []).slice(0, 6)) { y += 34 * D.wrap(c, '◆ ' + n.h, w - 30, y, w - 60, 34, { size: 26, lines: 2 }); D.txt(c, n.s || '', w - 30, y, { size: 18, color: '#7d8db0' }); y += 30; }
  if (!morning) D.txt(c, 'אין מקור', w / 2, h / 2, { align: 'center', size: 40 });
}
function newsMacro(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'רקע מאקרו · זהב', '', '#ffb74d');
  const m = morning && morning.assets.XAUUSD && morning.assets.XAUUSD.macro; if (!m) { D.txt(c, 'אין מקור', w / 2, h / 2, { align: 'center', size: 40 }); return; }
  let y = 116; for (const d of m.drivers.slice(0, 5)) { D.txt(c, d.n, w - 30, y, { size: 28, weight: 800 }); D.txt(c, d.impact, 30, y, { size: 26, weight: 800, align: 'left', color: d.impact === 'שלילי' ? '#ff5468' : d.impact === 'חיובי' ? '#26d07c' : '#ffd54f' }); y += 34; y += 28 * D.wrap(c, d.why, w - 30, y, w - 60, 28, { size: 20, color: '#9fb3d9', lines: 2 }) + 10; }
}
const SESS = [['אסיה (טוקיו)', 0, 9, '#ff8a80'], ['לונדון', 7, 16, '#82b1ff'], ['ניו יורק', 13.5, 20, '#b9f6ca']];
function sessions(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'סשנים (שעון UTC)', new Date().toUTCString().slice(17, 22) + ' UTC', '#ffb74d');
  const now = new Date(), hr = now.getUTCHours() + now.getUTCMinutes() / 60, x0 = 40, x1 = w - 40, X = t => x1 - (t / 24) * (x1 - x0);
  SESS.forEach(([n, a, b, col], i) => { const y = 150 + i * 150, open = hr >= a && hr < b; c.fillStyle = col + (open ? 'cc' : '44'); D.rr(c, X(b), y, X(a) - X(b), 70, 14); c.fill(); D.txt(c, n + (open ? ' · פתוח' : ''), X(a) - 16, y + 46, { size: 30, weight: 800, color: '#06101c' }); });
  c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(X(hr), 120); c.lineTo(X(hr), h - 40); c.stroke();
  const wk = now.getUTCDay(); if (wk === 6 || wk === 0) D.txt(c, 'סוף שבוע: השווקים המסורתיים סגורים, הקריפטו פתוח', w / 2, h - 60, { align: 'center', size: 26, color: '#ffd54f' });
}
function contextBoard(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'הקשר חי: VIX ו-DXY', 'מדיניות: אין מקור = אין מקור', '#ffb74d');
  const note = morning ? morning.note || '' : '', dxy = note.match(/DXY[^0-9]*([0-9]{2,3}(?:\.[0-9])?)/), y10 = note.match(/10 שנים[^0-9]*([0-9]\.[0-9]+)%/);
  D.txt(c, 'DXY', w - 40, 170, { size: 40, weight: 800 }); D.txt(c, dxy ? dxy[1] + ' (מניתוח הבוקר, לא חי)' : 'אין מקור', w - 240, 170, { size: 34, color: dxy ? '#ffd54f' : '#7d8db0' });
  D.txt(c, 'תשואת 10 שנים', w - 40, 260, { size: 34, weight: 800 }); D.txt(c, y10 ? y10[1] + '% (מניתוח הבוקר)' : 'אין מקור', w - 400, 260, { size: 34, color: y10 ? '#ffd54f' : '#7d8db0' });
  D.txt(c, 'VIX', w - 40, 350, { size: 40, weight: 800 }); D.txt(c, 'אין מקור חי במתחם (CBOE לא נבדק)', w - 240, 350, { size: 30, color: '#7d8db0' });
  const e = nextEvent(); if (e) D.txt(c, `האירוע הבא: ${e.e.slice(0, 50)}`, w - 40, 470, { size: 26, color: '#ff8a65', max: w - 80 });
}
function rankBoard(c, w, h) {
  D.boardBg(c, w, h); D.H(c, 'דירוג הסורקת · כל הנכסים', w - 40, 60, 42, '#e63946');
  const rk = ranking(); let y = 140;
  rk.forEach((r, i) => { const a = byId(r.id); D.H(c, `${i + 1}. ${a.name}`, w - 40, y, 34); c.fillStyle = r.dir === 'long' ? 'rgba(42,157,143,.4)' : r.dir === 'short' ? 'rgba(230,57,70,.35)' : 'rgba(120,120,120,.3)'; c.fillRect(w - 1100 - r.sc * 8, y - 30, r.sc * 8, 38); D.H(c, `${r.sc} ${r.dir === 'long' ? 'לונג' : r.dir === 'short' ? 'שורט' : 'ניטרלי'}`, w - 1110 - r.sc * 8, y, 28, '#1d3557'); y += 66; });
  if (!rk.length) D.H(c, 'טוען נתונים…', w / 2, h / 2, 36, '#888', 'center');
}
function riskDash(c, w, h) {
  D.bg(c, w, h); D.header(c, w, 'סיכונים · כל הנכסים', 'ATR, מגמה גבוהה, מתיחה, אירוע', '#e57373');
  const cols = ['נכס', 'מגמת 4H', 'מותר', 'ATR ×ממוצע', 'מתיחה (ATR)', 'RSI'], X = i => w - 40 - i * ((w - 80) / cols.length);
  cols.forEach((t, i) => D.txt(c, t, X(i), 120, { size: 24, color: '#7d8db0', weight: 700 }));
  ASSETS.forEach((a, j) => {
    const s = market[a.id], y = 180 + j * 70; if (!s || !s.rep1h) { D.txt(c, a.name + ': ' + (s ? s.src || 'טוען' : 'טוען'), X(0), y, { size: 28 }); return; }
    const h4 = s.rep4h || s.rep1h, r = s.rep1h, ok = h4.trend === 'up' ? 'רק לונג' : h4.trend === 'down' ? 'רק שורט' : 'קטן בלבד';
    const vals = [[a.name, a.color], [h4.trend === 'up' ? 'עולה' : h4.trend === 'down' ? 'יורדת' : 'דשדוש'], [ok, h4.trend === 'range' ? '#ffd54f' : '#26d07c'], [r.atrRatio.toFixed(2), r.atrRatio > 1.6 ? '#ff5468' : '#dfe8ff'], [r.stretch.toFixed(1), Math.abs(r.stretch) > 3 ? '#ff5468' : '#dfe8ff'], [r.rsi.toFixed(0), r.rsi > 70 || r.rsi < 30 ? '#ffd54f' : '#dfe8ff']];
    vals.forEach(([v, col], i) => D.txt(c, v, X(i), y, { size: 30, weight: 800, color: col || '#dfe8ff' }));
  });
  const e = nextEvent(); D.txt(c, e ? `האירוע הבא בעוד ${hoursTo(e).toFixed(0)} שעות: ${e.e.slice(0, 60)}` : 'אין אירוע ידוע', w - 40, h - 40, { size: 24, color: '#ff8a65', max: w - 80 });
}
function posBoard(c, w, h, id) {
  D.boardBg(c, w, h); const a = byId(id), s = market[id]; D.H(c, `ניהול עסקה · ${a.name}`, w - 40, 60, 42, '#e63946');
  if (!s || !s.rep1h) { D.H(c, 'אין מקור', w / 2, h / 2, 40, '#888', 'center'); return; }
  const r = s.rep1h, d = (s.rep4h || r).trend === 'down' ? 'short' : 'long', p = plan(r, d);
  const rows = [['כיוון לפי 4H', d === 'long' ? 'לונג' : 'שורט'], ['כניסה', fmt(p.entry)], ['סטופ', fmt(p.stop) + ` (${p.rAtr.toFixed(1)} ATR)`], ['TP1 · 1.5R', fmt(p.tps[0]) + ' → סטופ לכניסה ב-1R'], ['TP2 · 2.5R', fmt(p.tps[1]) + ' → מימוש חלקי ב-1.5R'], ['TP3 · 4R', fmt(p.tps[2])], ['סטופ נגרר', fmt(r.ma.e13 - (d === 'long' ? 1 : -1) * 0.25 * r.atr) + ' (EMA13 ∓ 0.25 ATR)'], ['מכשול לפני TP1', p.obstacle ? fmt(p.obstacle) : 'אין']];
  let y = 140; for (const [l, v] of rows) { D.H(c, l + ':', w - 40, y, 28, '#457b9d'); D.H(c, v, w - 420, y, 30, '#1d3557'); y += 56; }
  D.H(c, 'הערכה מכללים, לא ייעוץ', 40, h - 24, 22, '#e63946', 'left');
}
