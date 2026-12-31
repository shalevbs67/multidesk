/** Resolution steps from sharpest to lightest. The first steps are too small to notice. After them comes a full picture at an even 30 frames a second, which looks smoother than an uneven 40; only a device that cannot hold even that gets fewer pixels. */
export const STEPS = [{ res: 1, cap: false }, { res: 0.9, cap: false }, { res: 0.8, cap: false }, { res: 1, cap: true }, { res: 0.85, cap: true }, { res: 0.7, cap: true }];
const HOLD = 3, WINDOW = 90;
/** Watches frame times. An uneven stretch steps down at once; a long even one tries a step back up, and every failed try doubles the wait, so the picture does not keep changing. */
export class Pacer {
  level = 0; capped = false; private t: number[] = []; private w: number[] = []; private skip = 90; private calm = 0; private wait = 30; private tried = 99; private beat = 1 / 60; private recent: number[] = []; private debt = 0; private bad = 0;
  start(level: number) { this.level = Math.max(0, Math.min(STEPS.length - 1, Math.floor(level) || 0)); this.rest(); }
  private rest() { this.t.length = this.w.length = 0; this.skip = 45; }
  /** False while a capped device should wait for the next screen refresh. */
  due(ms: number) { return !this.capped || ms > 29; }
  /** A frame stays on the glass for a whole number of screen refreshes, so motion advances by whole refreshes too. The tiny difference from the clock is paid back unnoticed; real pauses pass through. */
  smooth(raw: number) {
    if (raw > 0.06) { this.debt = 0; return Math.min(raw, 0.1); } this.recent.push(raw); if (this.recent.length >= 40) { const m = this.recent.sort((a, b) => a - b)[20]; this.beat = m < 0.0098 ? 1 / 120 : m < 0.0135 ? 1 / 90 : 1 / 60; this.recent = []; }
    const n = Math.max(1, Math.round(raw / this.beat)), dt = n * this.beat, pay = Math.max(-0.0008, Math.min(0.0008, this.debt * 0.05)); this.debt += raw - dt - pay; return dt + pay;
  }
  /** Feed one frame time and the part of it the game itself worked, in ms. Returns true when the level changed. */
  sample(ms: number, work = 0) {
    if (this.skip > 0) { this.skip--; return false; } this.t.push(ms); this.w.push(work); if (this.t.length < WINDOW) return false;
    const by = (x: number, y: number) => x - y, a = this.t.sort(by), b = this.w.sort(by), mid = a[WINDOW >> 1], slow = a[WINDOW * .85 | 0], busy = b[WINDOW * .7 | 0], last = STEPS.length - 1; this.t = []; this.w = []; this.tried++;
    // even: hardly any frame missed its refresh
    if (this.capped ? mid <= 38 && slow <= 45 : mid <= 20 && slow <= 26) { this.bad = 0;
      if (!this.level || (this.capped ? busy > 11 || slow > 38 : slow > 19)) { this.calm = 0; return false; } this.calm += mid * WINDOW / 1000; if (this.calm < this.wait) return false; this.calm = 0; this.tried = 0; this.level = this.level === HOLD ? 2 : this.level - 1; this.rest(); return true;
    }
    this.calm = 0; if (mid <= 32 && ++this.bad < 2) return false; /* one rough stretch, such as new ground coming into view, is not worth a softer picture */ this.bad = 0; if (this.tried <= 4) { this.wait = Math.min(900, this.wait * 2); this.tried = 99; } if (this.level >= last) return false;
    // fewer pixels cannot help when the game's own work fills the frame, or when the frame is far too long: go straight to an even 30
    this.level = !this.capped && (busy > 14 || mid > 32) ? HOLD : this.level + 1; this.rest(); return true;
  }
}
