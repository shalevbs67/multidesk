// דמויות הסוכנים (רובוטים): כל חלק גוף מאוחד לרשת אחת עם צבעי קודקודים (מעט קריאות ציור = מהיר).
// מפרקים: אגן, גו, ראש, כתפיים/מרפקים, ירכיים/ברכיים. תנוחות: ישיבה (הקלדה, דיבור) והליכה.
import * as THREE from '../vendor/three.bundle.js';

const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.02 });
const MAT_SHINY = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.75 });
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();

// parts: [geometry, color, [x,y,z], [rx,ry,rz]?, [sx,sy,sz]?]
export function merged(parts, mat = MAT) {
  const geos = parts.map(([g, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]]) => {
    const x = (g.index ? g.toNonIndexed() : g.clone());
    _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), _s.set(...s)); x.applyMatrix4(_m);
    _c.set(col).convertSRGBToLinear(); const n = x.attributes.position.count, ca = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { ca[i * 3] = _c.r; ca[i * 3 + 1] = _c.g; ca[i * 3 + 2] = _c.b; }
    x.setAttribute('color', new THREE.BufferAttribute(ca, 3)); x.deleteAttribute('uv'); return x;
  });
  let n = 0; geos.forEach(g => n += g.attributes.position.count);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.computeBoundingSphere();
  const mesh = new THREE.Mesh(out, mat); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
}
const CAP = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 12), SPH = (r, w = 20) => new THREE.SphereGeometry(r, w, Math.round(w * 0.7)), BOX = (a, b, c) => new THREE.BoxGeometry(a, b, c);

export function chair(color = '#1d2433') {
  const P = [[BOX(0.52, 0.09, 0.5), color, [0, 0.47, 0]], [BOX(0.5, 0.62, 0.07), color, [0, 0.86, 0.24], [-0.12, 0, 0]], [new THREE.CylinderGeometry(0.03, 0.03, 0.36, 10), '#9aa3b2', [0, 0.26, 0]]];
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; P.push([BOX(0.04, 0.035, 0.32), '#15181f', [Math.sin(a) * 0.16, 0.06, Math.cos(a) * 0.16], [0, a, 0]], [SPH(0.03, 8), '#15181f', [Math.sin(a) * 0.3, 0.03, Math.cos(a) * 0.3]]); }
  [-1, 1].forEach(s => P.push([BOX(0.05, 0.04, 0.32), '#15181f', [s * 0.28, 0.68, 0.02]], [BOX(0.03, 0.2, 0.03), '#9aa3b2', [s * 0.28, 0.58, 0.1]]));
  return merged(P);
}
// עמדת עבודה: בסיס מתכת דק עם מקלדת זוהרת, ומסך זכוכית עם מסגרת ניאון (אותו ממשק: group + screen)
const TERM_EDGE = new THREE.MeshBasicMaterial({ color: '#4fb6ff', toneMapped: false });
export function laptop() {
  const g = new THREE.Group();
  g.add(merged([[BOX(0.44, 0.014, 0.28), '#1a2234', [0, 0.007, 0]], [BOX(0.38, 0.002, 0.13), '#0a0f19', [0, 0.0145, 0.03]], [BOX(0.06, 0.1, 0.02), '#1a2234', [0, 0.06, -0.12], [-0.2, 0, 0]], [BOX(0.41, 0.256, 0.004), '#0c1424', [0, 0.154, -0.177], [-0.28, 0, 0]]], MAT_SHINY));
  const edge = merged([[BOX(0.36, 0.002, 0.004), '#fff', [0, 0.016, 0.098]], [BOX(0.42, 0.004, 0.004), '#fff', [0, 0.155 + 0.13, -0.172 - 0.035], [-0.28, 0, 0]], [BOX(0.42, 0.004, 0.004), '#fff', [0, 0.155 - 0.128, -0.172 + 0.034], [-0.28, 0, 0]]], TERM_EDGE);
  edge.castShadow = false; g.add(edge);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.256), IDLE); scr.position.set(0, 0.155, -0.172); scr.rotation.x = -0.28; g.add(scr);
  return { group: g, screen: scr };
}
export const IDLE = new THREE.MeshBasicMaterial({ color: '#16304f', toneMapped: false });

const HIPY = { sit: 0.56, stand: 0.95 };
// סוכן = רובוט מפורט. שני גימורים לפי חדר: לבן מבריק בחדרי המחקר, גרפיט כהה עם ניאון בחדר המסחר ובאולם המועצה.
// כל חלק גוף = רשת מעטפת אחת + רשת זוהר אחת (טבעות מפרקים, עיניים, קו שדרה), כך שמספר קריאות הציור נשאר נמוך.
// אותם מפרקים ושמות כמו קודם (pelvis, torso, head, arm/fore, hip/knee), כך שהאנימציה והתנועה לא משתנות.
const MAT_BOT = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.12 });
const MAT_DARK = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 });
const GLOW = {}; const glow = c => GLOW[c] = GLOW[c] || new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const FINISH = {
  white: { SHELL: '#dde4ee', SHELL2: '#b9c4d6', JOINT: '#1a2132', SEAM: '#8b97ab', VISOR: '#060a12', mat: MAT_BOT },
  dark: { SHELL: '#5a657c', SHELL2: '#3c4559', JOINT: '#10141e', SEAM: '#6a7590', VISOR: '#03060c', mat: MAT_DARK },
};
export const DARK_ROOMS = new Set(['trade', 'council']);
const TOR = (r, t) => new THREE.TorusGeometry(r, t, 6, 20);
// מוסיף לקבוצה מעטפת + זוהר. glowParts יכול להיות ריק
function part(grp, F, shell, glowParts, col) {
  const m = merged(shell, F.mat); grp.add(m);
  if (glowParts && glowParts.length) { const g = merged(glowParts, glow(col)); g.castShadow = false; g.receiveShadow = false; grp.add(g); }
  return m;
}
export function person(ag) {
  const F = FINISH[DARK_ROOMS.has(ag.room) ? 'dark' : 'white'];
  const { SHELL, SHELL2, JOINT, SEAM, VISOR } = F;
  const root = new THREE.Group(), P = {}, col = ag.color || '#3aa0ff';
  root.userData.finish = DARK_ROOMS.has(ag.room) ? 'dark' : 'white';
  const pelvis = new THREE.Group(); pelvis.position.set(0, HIPY.sit, 0.02); root.add(pelvis); P.pelvis = pelvis;
  part(pelvis, F, [[BOX(0.3, 0.12, 0.22), JOINT, [0, 0.02, 0]], [BOX(0.33, 0.07, 0.25), SHELL2, [0, -0.03, 0]], [BOX(0.14, 0.09, 0.02), SHELL, [0, -0.02, -0.128]]],
    [[TOR(0.13, 0.008), col, [0, 0.055, 0], [Math.PI / 2, 0, 0], [1.15, 0.85, 1]]], col);
  [-1, 1].forEach(s => {
    const hip = new THREE.Group(); hip.position.set(s * 0.1, 0, 0); pelvis.add(hip);
    part(hip, F, [[SPH(0.062, 14), JOINT, [0, 0, 0]], [CAP(0.072, 0.24), SHELL, [0, -0.21, 0]], [BOX(0.1, 0.16, 0.03), SHELL2, [0, -0.22, -0.068]], [CAP(0.04, 0.12), JOINT, [s * 0.06, -0.2, 0.02]]], null, col);
    const knee = new THREE.Group(); knee.position.y = -0.42; hip.add(knee);
    part(knee, F, [[SPH(0.056, 14), JOINT, [0, 0, 0]], [BOX(0.09, 0.07, 0.04), SHELL2, [0, 0.0, -0.055]], [CAP(0.058, 0.28), SHELL, [0, -0.2, 0]], [BOX(0.07, 0.22, 0.025), SEAM, [0, -0.2, -0.058]],
      [BOX(0.11, 0.05, 0.23), JOINT, [0, -0.43, -0.05]], [BOX(0.1, 0.025, 0.08), SHELL2, [0, -0.4, -0.12]]],
      [[TOR(0.06, 0.006), col, [0, 0, 0], [0, Math.PI / 2, 0]], [BOX(0.012, 0.012, 0.004), col, [s * 0.03, -0.12, -0.062]]], col);
    P[s < 0 ? 'hipL' : 'hipR'] = hip; P[s < 0 ? 'kneeL' : 'kneeR'] = knee;
  });
  const torso = new THREE.Group(); torso.position.set(0, 0.06, 0.02); pelvis.add(torso); P.torso = torso;
  // בטן מפולחת, חזה עם לוח קדמי ותפר, צווארון, צוואר מפולח, קו שדרה זוהר בגב
  const abd = []; for (let i = 0; i < 3; i++) abd.push([new THREE.CylinderGeometry(0.1 - i * 0.004, 0.1 - i * 0.004, 0.035, 18), i % 2 ? SEAM : JOINT, [0, 0.06 + i * 0.045, 0]]);
  part(torso, F, [...abd, [CAP(0.16, 0.2), SHELL, [0, 0.33, 0], [0, 0, 0], [1.12, 1, 0.74]], [BOX(0.24, 0.17, 0.03), SHELL2, [0, 0.36, -0.115], [0.08, 0, 0]],
    [BOX(0.006, 0.16, 0.034), SEAM, [0, 0.36, -0.117]], [BOX(0.22, 0.05, 0.17), SHELL2, [0, 0.47, 0]], [BOX(0.16, 0.2, 0.05), SHELL2, [0, 0.33, 0.115]],
    [new THREE.CylinderGeometry(0.035, 0.045, 0.04, 12), JOINT, [0, 0.52, 0]], [new THREE.CylinderGeometry(0.04, 0.04, 0.012, 12), SEAM, [0, 0.548, 0]], [new THREE.CylinderGeometry(0.033, 0.036, 0.05, 12), JOINT, [0, 0.58, 0]]],
    [[new THREE.CircleGeometry(0.032, 24), col, [0, 0.36, -0.133], [0, Math.PI, 0]], [TOR(0.046, 0.005), col, [0, 0.36, -0.133]],
      [BOX(0.012, 0.2, 0.006), col, [0, 0.33, 0.142]], [BOX(0.06, 0.006, 0.006), col, [-0.09, 0.42, -0.124]], [BOX(0.06, 0.006, 0.006), col, [0.09, 0.42, -0.124]]], col);
  const head = new THREE.Group(); head.position.y = 0.7; torso.add(head); P.head = head;
  part(head, F, [[SPH(0.118, 28), SHELL, [0, 0.01, 0.01], [0, 0, 0], [0.95, 1.02, 1.04]], [new THREE.SphereGeometry(0.112, 28, 16, Math.PI * 0.6, Math.PI * 0.8, Math.PI * 0.3, Math.PI * 0.38), VISOR, [0, 0.0, -0.008], [0, 0, 0], [1, 1, 1.07]],
    [BOX(0.2, 0.018, 0.2), SEAM, [0, 0.075, 0.01]], [BOX(0.05, 0.03, 0.16), SHELL2, [0, 0.12, 0.02]],
    [new THREE.CylinderGeometry(0.038, 0.038, 0.035, 18), JOINT, [-0.118, 0, 0], [0, 0, Math.PI / 2]], [new THREE.CylinderGeometry(0.038, 0.038, 0.035, 18), JOINT, [0.118, 0, 0], [0, 0, Math.PI / 2]],
    [new THREE.CylinderGeometry(0.006, 0.006, 0.08, 8), JOINT, [0.1, 0.1, 0.03], [0, 0, -0.3]]],
    [[TOR(0.026, 0.004), col, [-0.137, 0, 0], [0, Math.PI / 2, 0]], [TOR(0.026, 0.004), col, [0.137, 0, 0], [0, Math.PI / 2, 0]], [SPH(0.01, 8), col, [0.113, 0.14, 0.03]], [BOX(0.03, 0.006, 0.004), col, [0, 0.07, -0.118]]], col);
  // עיניים: שני מקטעים + פס דק ביניהם. "מדבר" = הבהוב, ולכן הם משמשים כמו הפה
  const eyes = merged([[BOX(0.04, 0.018, 0.008), col, [-0.035, 0, 0]], [BOX(0.04, 0.018, 0.008), col, [0.035, 0, 0]], [BOX(0.12, 0.004, 0.006), col, [0, -0.002, 0.001]]], glow(col));
  eyes.castShadow = false; eyes.position.set(0, 0.012, -0.123); head.add(eyes); P.mouth = eyes;
  [-1, 1].forEach(s => {
    const shd = new THREE.Group(); shd.position.set(s * 0.215, 0.43, 0); torso.add(shd); shd.rotation.set(0.55, 0, s * 0.12);
    part(shd, F, [[SPH(0.068, 16), JOINT, [0, 0, 0]], [SPH(0.085, 16), SHELL2, [s * 0.015, 0.02, 0], [0, 0, 0], [1, 0.7, 1.05]], [CAP(0.052, 0.18), SHELL, [0, -0.15, 0]], [BOX(0.03, 0.12, 0.07), SEAM, [s * 0.05, -0.15, 0]]],
      [[TOR(0.072, 0.005), col, [0, -0.02, 0], [0, 0, Math.PI / 2]]], col);
    const el = new THREE.Group(); el.position.y = -0.28; el.rotation.x = 1.15; shd.add(el);
    const fing = []; for (let i = 0; i < 3; i++) fing.push([BOX(0.014, 0.05, 0.016), JOINT, [-0.022 + i * 0.022, -0.315, -0.004], [0.25, 0, 0]]);
    part(el, F, [[SPH(0.046, 12), JOINT, [0, 0, 0]], [CAP(0.044, 0.17), SHELL, [0, -0.12, 0]], [BOX(0.06, 0.12, 0.02), SHELL2, [0, -0.13, -0.04]], [BOX(0.07, 0.075, 0.04), JOINT, [0, -0.26, 0]], ...fing, [BOX(0.016, 0.04, 0.016), JOINT, [s * 0.042, -0.28, -0.012], [0, 0, s * 0.5]]],
      [[TOR(0.048, 0.005), col, [0, 0, 0], [0, 0, Math.PI / 2]], [BOX(0.03, 0.005, 0.004), col, [0, -0.2, -0.052]]], col);
    P[s < 0 ? 'armL' : 'armR'] = shd; P[s < 0 ? 'foreL' : 'foreR'] = el;
  });
  const hit = new THREE.Mesh(BOX(0.6, 1.5, 0.8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(0, 0.75, -0.1); root.add(hit);
  root.userData.parts = P; root.userData.hit = hit; root.userData.pose = 'sit';
  setPose(root, 'sit');
  return root;
}

export function setPose(p, pose) {
  const P = p.userData.parts; p.userData.pose = pose;
  if (pose === 'sit') { P.pelvis.position.y = HIPY.sit; P.hipL.rotation.x = P.hipR.rotation.x = Math.PI / 2; P.kneeL.rotation.x = P.kneeR.rotation.x = -Math.PI / 2; P.torso.rotation.x = 0.12; }
  else { P.pelvis.position.y = HIPY.stand; P.hipL.rotation.x = P.hipR.rotation.x = 0; P.kneeL.rotation.x = P.kneeR.rotation.x = 0; P.torso.rotation.x = 0.02; P.armL.rotation.set(0, 0, -0.08); P.armR.rotation.set(0, 0, 0.08); P.foreL.rotation.x = P.foreR.rotation.x = 0.25; }
}

// אנימציה לכל פריים. st: {talk, look:Vector3|null, typing, walk:0..1}
const tmpV = new THREE.Vector3(), tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion();
export function animate(p, t, st, ph) {
  const P = p.userData.parts; if (!P) return;
  if (p.userData.pose === 'stand') {
    const w = st.walk || 0, f = t * 7 + ph;
    P.hipL.rotation.x = Math.sin(f) * 0.5 * w; P.hipR.rotation.x = -Math.sin(f) * 0.5 * w;
    P.kneeL.rotation.x = -Math.max(0, -Math.sin(f)) * 0.7 * w; P.kneeR.rotation.x = -Math.max(0, Math.sin(f)) * 0.7 * w;
    P.armL.rotation.x = -Math.sin(f) * 0.45 * w + (st.talk ? 0.3 : 0); P.armR.rotation.x = Math.sin(f) * 0.45 * w + (st.talk ? 0.6 + Math.sin(t * 3) * 0.2 : 0);
    P.pelvis.position.y = HIPY.stand + Math.abs(Math.sin(f)) * 0.025 * w;
    P.mouth.scale.y = st.talk ? 1 + Math.abs(Math.sin(t * 13)) * 1.6 : 1;
    P.head.rotation.y *= 0.9; P.head.rotation.x = st.talk ? Math.sin(t * 5) * 0.03 : 0;
    return;
  }
  P.torso.rotation.x = 0.12 + Math.sin(t * 1.3 + ph) * 0.012 + (st.talk ? Math.sin(t * 2.2) * 0.03 : 0);
  const typing = st.typing && !st.talk;
  P.foreL.rotation.x = 1.15 + (typing ? Math.sin(t * 14 + ph) * 0.07 : 0) + (st.talk ? Math.sin(t * 3.1) * 0.25 : 0);
  P.foreR.rotation.x = 1.15 + (typing ? Math.sin(t * 13 + ph + 1.4) * 0.07 : 0) + (st.talk ? Math.sin(t * 2.7 + 1) * 0.2 : 0);
  P.armR.rotation.z = 0.12 + (st.talk ? 0.15 + Math.sin(t * 2) * 0.1 : 0);
  P.mouth.scale.y = st.talk ? 1 + Math.abs(Math.sin(t * 13)) * 1.6 : 1;
  let yaw = Math.sin(t * 0.4 + ph) * 0.05, pitch = 0.25;
  if (st.look) {
    P.head.getWorldPosition(tmpV); const d = st.look.clone().sub(tmpV);
    tmpM.extractRotation(p.matrixWorld); tmpQ.setFromRotationMatrix(tmpM).invert(); d.applyQuaternion(tmpQ);
    yaw = Math.max(-1.2, Math.min(1.2, Math.atan2(-d.x, -d.z))); pitch = Math.max(-0.4, Math.min(0.4, -Math.atan2(d.y, Math.hypot(d.x, d.z)))) - 0.12;
  }
  P.head.rotation.y += (yaw - P.head.rotation.y) * 0.08; P.head.rotation.x += (pitch - P.head.rotation.x) * 0.08;
  if (st.talk) P.head.rotation.x += Math.sin(t * 5) * 0.015;
}
