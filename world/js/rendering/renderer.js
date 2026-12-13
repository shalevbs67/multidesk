// רנדרר, שמיים, שמש ואיכות. יום קיץ קבוע בערך ב-12:00 (סעיף 14): שמש בגובה 55°, אור שמיים, ACES, בלי Bloom.
// סביבת השתקפות נבנית פעם אחת מהשמיים עצמם (PMREM), כך שזכוכית ומתכת משקפות את אותם שמיים שרואים.
import * as THREE from '../../vendor/three.bundle.js';
import { C, setAniso } from './palette.js';

// תקציבי איכות (סעיף 23). ערכי התחלה, מכוילים במדידה
export const QUALITY = {
  low: { pr: 1.0, shadow: 512, aniso: 2, glassFull: false, people: 6, tex: 512 },
  medium: { pr: 1.5, shadow: 1024, aniso: 4, glassFull: false, people: 12, tex: 1024 },
  high: { pr: 2.0, shadow: 2048, aniso: 8, glassFull: true, people: 20, tex: 2048 },
};
export function pickQuality() {
  const saved = localStorage.getItem('mdx.q'); if (saved && QUALITY[saved]) return saved;
  const touch = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory || 4;
  return touch ? (mem >= 6 ? 'medium' : 'low') : 'high';
}

const SKY_V = 'varying vec3 vDir; void main(){ vDir = normalize((modelMatrix*vec4(position,0.)).xyz); vec4 p = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); gl_Position = p.xyww; }';
// שמיים: אופק בהיר וחם מעט, זנית כחולה, הילה עדינה סביב השמש. בלי עננים מצוירים
const SKY_F = `uniform vec3 uSun; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uGround; varying vec3 vDir;
void main(){ vec3 d = normalize(vDir); float h = d.y;
  vec3 c = mix(uHor, uZen, pow(clamp(h, 0., 1.), 0.55));
  c = mix(c, uGround, smoothstep(0.0, -0.08, h));
  float s = max(dot(d, normalize(uSun)), 0.);
  c += vec3(1.0, 0.95, 0.85) * (pow(s, 900.) * 6. + pow(s, 28.) * 0.10 + pow(s, 4.) * 0.04);
  gl_FragColor = vec4(c, 1.); }`;
export function makeSky(sunDir) {
  const m = new THREE.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { uSun: { value: sunDir.clone() }, uZen: { value: new THREE.Color('#6FA8DA') }, uHor: { value: new THREE.Color('#DCEBF6') }, uGround: { value: new THREE.Color('#9aa68a') } } });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); s.renderOrder = -1000; s.frustumCulled = false; s.scale.setScalar(800); return s;
}

export function createRenderer(canvas, qName) {
  const Q = QUALITY[qName];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = qName === 'low' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pr));
  setAniso(Math.min(Q.aniso, renderer.capabilities.getMaxAnisotropy()));
  const scene = new THREE.Scene();
  // שמש: גובה 55°, מגיעה מדרום-מערב, כך שחזית הכניסה (דרום, +z) מוארת ולא שטוחה
  const el = 55 * Math.PI / 180, az = -35 * Math.PI / 180;
  const sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
  const sky = makeSky(sunDir); scene.add(sky);
  scene.fog = new THREE.Fog(new THREE.Color('#d3e2ec'), 110, 560);
  const hemi = new THREE.HemisphereLight('#DCEEFF', '#bfbdb6', 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#FFF2DC', 2.5); sun.position.copy(sunDir).multiplyScalar(120); sun.castShadow = true;
  sun.shadow.mapSize.set(Q.shadow, Q.shadow); sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3;
  const sc = sun.shadow.camera; sc.near = 20; sc.far = 260; scene.add(sun, sun.target);
  // סביבת השתקפות מהשמיים עצמם + קרקע ירקרקה ומבנים בהירים רחוקים כפסים באופק
  const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(); const s2 = makeSky(sunDir); s2.scale.setScalar(50); envScene.add(s2);
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(48, 32), new THREE.MeshBasicMaterial({ color: '#a9a497' })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -3; envScene.add(gnd);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(6, 4 + (i * 7 % 9), 6), new THREE.MeshBasicMaterial({ color: i % 3 ? '#cfd6da' : '#b9c7cf' })); b.position.set(Math.cos(a) * 40, 0, Math.sin(a) * 40); envScene.add(b); }
  scene.environment = pm.fromScene(envScene, 0.02).texture; scene.environmentIntensity = 0.62; pm.dispose();
  // מיקוד הצל: נע עם המצלמה, כך שמפת צל קטנה מספיקה לאזור הנראה
  function focusShadow(target, size = 70) {
    sun.target.position.set(Math.round(target.x / 2) * 2, 0, Math.round(target.z / 2) * 2); sun.position.copy(sun.target.position).addScaledVector(sunDir, 140);
    if (sc.right !== size) { sc.left = -size; sc.right = size; sc.top = size; sc.bottom = -size; sc.updateProjectionMatrix(); }
    renderer.shadowMap.needsUpdate = true;
  }
  return { renderer, scene, sun, hemi, sky, sunDir, Q, focusShadow };
}
