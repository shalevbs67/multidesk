// אווירה וצליל: רחש משרד עדין, הקלדה, צליל התראה, וקול עברי (he-IL) לבועות הדיבור בחדר שבו אתה עומד.
// הכל כבוי עד שהמשתמש מפעיל (דפדפנים לא מאפשרים צליל לפני לחיצה). ההגדרות נשמרות בדפדפן.
import { lsSet } from './store.js';
const LS = k => localStorage.getItem(k) === '1';
export const audio = {
  ctx: null, master: null, amb: null, on: LS('mdw.sound'), voice: LS('mdw.voice'), heVoice: null, lastSpeak: 0,
  init() {
    if (this.ctx) return;
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const c = this.ctx; this.master = c.createGain(); this.master.gain.value = this.on ? 0.6 : 0; this.master.connect(c.destination);
    // רחש: רעש חום מסונן (מזגן ושיחות רחוקות)
    const len = c.sampleRate * 4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    const g = c.createGain(); g.gain.value = 0.16; src.connect(lp); lp.connect(g); g.connect(this.master); src.start(); this.amb = g;
    this.pickVoice(); if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => this.pickVoice();
  },
  pickVoice() { if (!window.speechSynthesis) return; const vs = speechSynthesis.getVoices(); this.heVoice = vs.find(v => /^he/i.test(v.lang)) || null; },
  setSound(on) { this.on = on; lsSet('mdw.sound', on ? '1' : '0'); this.init(); if (this.master) this.master.gain.value = on ? 0.6 : 0; if (on && this.ctx.state === 'suspended') this.ctx.resume(); },
  setVoice(on) { this.voice = on; lsSet('mdw.voice', on ? '1' : '0'); if (!on && window.speechSynthesis) speechSynthesis.cancel(); },
  // הקלדה: כמה נקישות קצרות
  type(level = 1) {
    if (!this.on || !this.ctx) return; const c = this.ctx, t = c.currentTime;
    for (let i = 0; i < 3 + Math.random() * 4; i++) {
      const o = c.createOscillator(), g = c.createGain(), at = t + i * (0.06 + Math.random() * 0.07);
      o.type = 'square'; o.frequency.value = 1800 + Math.random() * 1600; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.012 * level, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);
      o.connect(g); g.connect(this.master); o.start(at); o.stop(at + 0.04);
    }
  },
  beep(kind = 'info') {
    if (!this.on || !this.ctx) return; const c = this.ctx, t = c.currentTime, f = kind === 'warn' ? [880, 660] : kind === 'good' ? [660, 990] : [740, 880];
    f.forEach((fr, i) => { const o = c.createOscillator(), g = c.createGain(), at = t + i * 0.14; o.type = 'sine'; o.frequency.value = fr; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.12, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22); o.connect(g); g.connect(this.master); o.start(at); o.stop(at + 0.25); });
  },
  speak(text, g) {
    if (!this.voice || !window.speechSynthesis || Date.now() - this.lastSpeak < 400) return;
    if (speechSynthesis.speaking && speechSynthesis.pending) return;
    const u = new SpeechSynthesisUtterance(String(text).slice(0, 220)); u.lang = 'he-IL'; if (this.heVoice) u.voice = this.heVoice; u.rate = 1.05; u.pitch = g === 'f' ? 1.25 : 0.85; u.volume = 0.9;
    speechSynthesis.speak(u); this.lastSpeak = Date.now();
  },
};
