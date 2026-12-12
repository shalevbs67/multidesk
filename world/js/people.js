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
export function laptop() {
  const g = new THREE.Group();
  g.add(merged([[BOX(0.42, 0.018, 0.29), '#c9ced8', [0, 0.009, 0]], [BOX(0.36, 0.002, 0.13), '#0c0f16', [0, 0.0185, 0.02]], [BOX(0.42, 0.28, 0.01), '#c9ced8', [0, 0.018 + 0.134, -0.14 - 0.04], [-0.28, 0, 0]]], MAT_SHINY));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.244), IDLE); scr.position.set(0, 0.155, -0.170); scr.rotation.x = -0.28; g.add(scr);
  return { group: g, screen: scr };
}
export const IDLE = new THREE.MeshBasicMaterial({ color: '#16304f', toneMapped: false });

const HIPY = { sit: 0.56, stand: 0.95 };
// סוכן = רובוט: מעטפת לבנה מבריקה, מפרקים כהים, מצחייה כהה עם פס עיניים זוהר בצבע הסוכן, ונורת חזה.
// אותם מפרקים ושמות כמו קודם (pelvis, torso, head, arm/fore, hip/knee), כך שהאנימציה והתנועה לא משתנות.
const MAT_BOT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.12 });
const GLOW = {}; const glow = c => GLOW[c] = GLOW[c] || new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const SHELL = '#e8edf4', SHELL2 = '#cfd7e3', JOINT = '#1a2132', VISOR = '#070b14';
export function person(ag) {
  const root = new THREE.Group(), P = {}, col = ag.color || '#3aa0ff';
  const pelvis = new THREE.Group(); pelvis.position.set(0, HIPY.sit, 0.02); root.add(pelvis); P.pelvis = pelvis;
  pelvis.add(merged([[BOX(0.3, 0.12, 0.22), JOINT, [0, 0.02, 0]], [BOX(0.32, 0.07, 0.24), SHELL2, [0, -0.03, 0]]], MAT_BOT));
  [-1, 1].forEach(s => {
    const hip = new THREE.Group(); hip.position.set(s * 0.1, 0, 0); pelvis.add(hip);
    hip.add(merged([[SPH(0.06, 12), JOINT, [0, 0, 0]], [CAP(0.07, 0.26), SHELL, [0, -0.21, 0]]], MAT_BOT));
    const knee = new THREE.Group(); knee.position.y = -0.42; hip.add(knee);
    knee.add(merged([[SPH(0.055, 12), JOINT, [0, 0, 0]], [CAP(0.058, 0.3), SHELL, [0, -0.2, 0]], [BOX(0.1, 0.06, 0.22), JOINT, [0, -0.43, -0.05]]], MAT_BOT));
    P[s < 0 ? 'hipL' : 'hipR'] = hip; P[s < 0 ? 'kneeL' : 'kneeR'] = knee;
  });
  const torso = new THREE.Group(); torso.position.set(0, 0.06, 0.02); pelvis.add(torso); P.torso = torso;
  torso.add(merged([[CAP(0.09, 0.12), JOINT, [0, 0.1, 0]], [CAP(0.16, 0.2), SHELL, [0, 0.33, 0], [0, 0, 0], [1.12, 1, 0.74]], [BOX(0.2, 0.05, 0.16), SHELL2, [0, 0.47, 0]], [new THREE.CylinderGeometry(0.035, 0.045, 0.12, 12), JOINT, [0, 0.55, 0]]], MAT_BOT));
  const core = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), glow(col)); core.position.set(0, 0.36, -0.124); core.rotation.y = Math.PI; torso.add(core);
  const head = new THREE.Group(); head.position.y = 0.7; torso.add(head); P.head = head;
  head.add(merged([[SPH(0.118, 24), SHELL, [0, 0.01, 0.01], [0, 0, 0], [0.95, 1.02, 1.04]], [new THREE.SphereGeometry(0.112, 24, 14, Math.PI * 0.62, Math.PI * 0.76, Math.PI * 0.3, Math.PI * 0.38), VISOR, [0, 0.0, -0.008], [0, 0, 0], [1, 1, 1.06]],
    [new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), JOINT, [-0.118, 0, 0], [0, 0, Math.PI / 2]], [new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), JOINT, [0.118, 0, 0], [0, 0, Math.PI / 2]]], MAT_BOT));
  // פס עיניים זוהר: "מדבר" = הבהוב, ולכן הוא משמש כמו הפה של הדמות הקודמת
  const eyes = new THREE.Mesh(BOX(0.12, 0.016, 0.01), glow(col)); eyes.position.set(0, 0.012, -0.121); head.add(eyes); P.mouth = eyes;
  [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.RingGeometry(0.02, 0.028, 18), glow(col)); e.position.set(s * 0.135, 0, 0); e.rotation.y = s * Math.PI / 2; head.add(e); });
  [-1, 1].forEach(s => {
    const shd = new THREE.Group(); shd.position.set(s * 0.215, 0.43, 0); torso.add(shd); shd.rotation.set(0.55, 0, s * 0.12);
    shd.add(merged([[SPH(0.07, 14), SHELL2, [0, 0, 0]], [CAP(0.05, 0.2), SHELL, [0, -0.15, 0]]], MAT_BOT));
    const el = new THREE.Group(); el.position.y = -0.28; el.rotation.x = 1.15; shd.add(el);
    el.add(merged([[SPH(0.045, 10), JOINT, [0, 0, 0]], [CAP(0.042, 0.18), SHELL, [0, -0.12, 0]], [BOX(0.07, 0.08, 0.04), JOINT, [0, -0.26, 0]]], MAT_BOT));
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
