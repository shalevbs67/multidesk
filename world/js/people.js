// דמויות הסוכנים בתלת-ממד: גוף מסוגנן מצורות בסיס, ישיבה מול מחשב, אנימציות הקלדה, נשימה, מבט ודיבור.
import * as THREE from '../vendor/three.bundle.js';

const mat = (color, rough = 0.7, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const cap = (r, l, m) => { const g = new THREE.CapsuleGeometry(r, l, 8, 16); const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; return x; };
const sph = (r, m, ws = 32) => { const x = new THREE.Mesh(new THREE.SphereGeometry(r, ws, ws * 0.75), m); x.castShadow = true; return x; };

// כיסא משרדי
export function chair(color = '#1d2433') {
  const g = new THREE.Group(), fab = mat(color, 0.9), metal = mat('#9aa3b2', 0.35, 0.8), dark = mat('#15181f', 0.6, 0.2);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.5), fab); seat.position.y = 0.47; seat.castShadow = true; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.07), fab); back.position.set(0, 0.86, 0.24); back.rotation.x = -0.12; back.castShadow = true; g.add(back);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 12), metal); pole.position.y = 0.26; g.add(pole);
  for (let i = 0; i < 5; i++) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.32), dark); const a = i / 5 * Math.PI * 2; leg.position.set(Math.sin(a) * 0.16, 0.06, Math.cos(a) * 0.16); leg.rotation.y = a; g.add(leg); const wh = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), dark); wh.position.set(Math.sin(a) * 0.3, 0.03, Math.cos(a) * 0.3); g.add(wh); }
  [-1, 1].forEach(s => { const ar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.32), dark); ar.position.set(s * 0.28, 0.68, 0.02); g.add(ar); const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), metal); st.position.set(s * 0.28, 0.58, 0.1); g.add(st); });
  return g;
}

// מחשב נייד: מחזיר את הקבוצה ואת המסך (שיקבל טקסטורה)
export function laptop() {
  const g = new THREE.Group(), body = mat('#c9ced8', 0.35, 0.85), black = mat('#0c0f16', 0.4, 0.3);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.29), body); base.position.y = 0.009; base.castShadow = true; g.add(base);
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.13), black); kb.rotation.x = -Math.PI / 2; kb.position.set(0, 0.0185, 0.02); g.add(kb);
  const lid = new THREE.Group(); lid.position.set(0, 0.018, -0.14); lid.rotation.x = -0.28; g.add(lid);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.01), body); back.position.y = 0.14; back.castShadow = true; lid.add(back);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.244), new THREE.MeshBasicMaterial({ color: '#0b1220', toneMapped: false })); scr.position.set(0, 0.142, 0.0056); lid.add(scr);
  return { group: g, screen: scr };
}

export function person(ag) {
  const root = new THREE.Group(), skin = mat(ag.skin, 0.55), shirt = mat(ag.shirt, 0.82), pants = mat('#262c3a', 0.85), shoe = mat('#14161b', 0.5), hair = mat(ag.hair, 0.75), eye = mat('#141414', 0.3), white = mat('#f4f4f4', 0.3);
  const P = {};
  // ירכיים ורגליים (ישיבה)
  [-1, 1].forEach(s => {
    const th = cap(0.075, 0.36, pants); th.rotation.x = Math.PI / 2; th.position.set(s * 0.1, 0.56, -0.17); root.add(th);
    const sh = cap(0.062, 0.36, pants); sh.position.set(s * 0.1, 0.32, -0.38); root.add(sh);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.22), shoe); f.position.set(s * 0.1, 0.05, -0.44); f.castShadow = true; root.add(f);
  });
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.24), pants); pelvis.position.set(0, 0.58, 0.02); pelvis.castShadow = true; root.add(pelvis);
  // פלג גוף עליון (נשען מעט קדימה)
  const torso = new THREE.Group(); torso.position.set(0, 0.62, 0.04); torso.rotation.x = 0.12; root.add(torso); P.torso = torso;
  const chest = cap(0.17, 0.3, shirt); chest.scale.set(1.08, 1, 0.72); chest.position.y = 0.27; torso.add(chest);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 20), shirt); collar.rotation.x = Math.PI / 2; collar.position.y = 0.5; torso.add(collar);
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.01), new THREE.MeshStandardMaterial({ color: ag.color, emissive: ag.color, emissiveIntensity: 0.6 })); badge.position.set(-0.08, 0.32, -0.125); torso.add(badge);
  const neck = cap(0.05, 0.06, skin); neck.position.y = 0.53; torso.add(neck);
  // ראש
  const head = new THREE.Group(); head.position.y = 0.68; torso.add(head); P.head = head;
  const skull = sph(0.115, skin); skull.scale.set(0.92, 1.05, 0.98); head.add(skull);
  [-1, 1].forEach(s => {
    const e = sph(0.017, white, 14); e.position.set(s * 0.04, 0.015, -0.1); head.add(e);
    const p = sph(0.01, eye, 10); p.position.set(s * 0.04, 0.015, -0.114); head.add(p);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.008, 0.01), hair); br.position.set(s * 0.042, 0.045, -0.106); br.rotation.z = s * 0.12; head.add(br);
    const ear = sph(0.025, skin, 12); ear.scale.set(0.5, 1, 0.8); ear.position.set(s * 0.108, 0, 0); head.add(ear);
  });
  const nose = sph(0.018, skin, 12); nose.scale.set(0.8, 1, 1.2); nose.position.set(0, -0.01, -0.115); head.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.008, 0.01), mat('#7a3b33', 0.6)); mouth.position.set(0, -0.05, -0.105); head.add(mouth); P.mouth = mouth;
  // שיער
  const hs = ag.hairStyle;
  if (hs !== 'bald') {
    const capG = new THREE.SphereGeometry(0.124, 32, 20, 0, Math.PI * 2, 0, Math.PI * (hs === 'short' || hs === 'mohawk' ? 0.42 : 0.5));
    const c = new THREE.Mesh(capG, hair); c.scale.set(0.95, 1.05, 1.02); c.rotation.x = 0.25; c.position.set(0, 0.01, 0.01); c.castShadow = true;
    if (hs !== 'mohawk') head.add(c);
    if (hs === 'long') { const b = cap(0.1, 0.18, hair); b.scale.set(1.05, 1, 0.45); b.position.set(0, -0.08, 0.06); head.add(b); }
    if (hs === 'bun') { const b = sph(0.06, hair, 18); b.position.set(0, 0.1, 0.1); head.add(b); }
    if (hs === 'curly') { for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, b = sph(0.045, hair, 10); b.position.set(Math.cos(a) * 0.1, 0.06 + Math.sin(i * 1.7) * 0.03, Math.sin(a) * 0.1 + 0.02); head.add(b); } }
    if (hs === 'mohawk') { const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 0.2), hair); m.position.set(0, 0.12, 0.01); head.add(m); }
  } else { const beard = sph(0.1, hair); beard.scale.set(0.95, 0.55, 0.7); beard.position.set(0, -0.07, -0.03); head.add(beard); mouth.position.z = -0.118; }
  // ידיים: כתף -> מרפק -> אמה אל המקלדת
  [-1, 1].forEach(s => {
    const sh = new THREE.Group(); sh.position.set(s * 0.21, 0.43, 0); torso.add(sh);
    const up = cap(0.055, 0.22, shirt); up.position.y = -0.14; sh.add(up); sh.rotation.x = 0.55; sh.rotation.z = s * 0.12;
    const el = new THREE.Group(); el.position.y = -0.28; sh.add(el);
    const fo = cap(0.045, 0.2, skin); fo.position.y = -0.12; el.add(fo); el.rotation.x = 1.15;
    const hand = sph(0.05, skin, 14); hand.scale.set(0.9, 0.6, 1.2); hand.position.y = -0.26; el.add(hand);
    P[s < 0 ? 'armL' : 'armR'] = sh; P[s < 0 ? 'foreL' : 'foreR'] = el;
  });
  root.userData.parts = P;
  root.traverse(o => { if (o.isMesh) o.userData.agent = ag.id; });
  return root;
}

// אנימציה לכל פריים. state: {talk, look:Vector3|null, typing}
const tmpV = new THREE.Vector3(), tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion();
export function animate(p, t, st, ph) {
  const P = p.userData.parts; if (!P) return;
  P.torso.rotation.x = 0.12 + Math.sin(t * 1.3 + ph) * 0.012 + (st.talk ? Math.sin(t * 2.2) * 0.03 : 0);
  const typing = st.typing && !st.talk;
  P.foreL.rotation.x = 1.15 + (typing ? Math.sin(t * 14 + ph) * 0.07 : 0) + (st.talk ? Math.sin(t * 3.1) * 0.25 : 0);
  P.foreR.rotation.x = 1.15 + (typing ? Math.sin(t * 13 + ph + 1.4) * 0.07 : 0) + (st.talk ? Math.sin(t * 2.7 + 1) * 0.2 : 0);
  P.armR.rotation.z = 0.12 + (st.talk ? 0.15 + Math.sin(t * 2) * 0.1 : 0);
  P.mouth.scale.y = st.talk ? 1 + Math.abs(Math.sin(t * 13)) * 2.6 : 1;
  // מבט: אל הדובר או אל המסך
  let yaw = Math.sin(t * 0.4 + ph) * 0.05, pitch = 0.25;
  if (st.look) {
    P.head.getWorldPosition(tmpV); const d = st.look.clone().sub(tmpV);
    tmpM.extractRotation(p.matrixWorld); tmpQ.setFromRotationMatrix(tmpM).invert(); d.applyQuaternion(tmpQ);
    yaw = Math.max(-1.2, Math.min(1.2, Math.atan2(-d.x, -d.z))); pitch = Math.max(-0.4, Math.min(0.4, -Math.atan2(d.y, Math.hypot(d.x, d.z)))) - 0.12;
  }
  P.head.rotation.y += (yaw - P.head.rotation.y) * 0.08; P.head.rotation.x += (pitch - P.head.rotation.x) * 0.08;
  if (st.talk) P.head.rotation.x += Math.sin(t * 5) * 0.015;
}
