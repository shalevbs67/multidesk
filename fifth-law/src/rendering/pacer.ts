/** Resolution steps from sharpest to lightest. The last ones hold an even 30 frames a second, which looks smoother than an uneven 40. */
export const STEPS = [{ res: 1, cap: false }, { res: 0.88, cap: false }, { res: 0.77, cap: false }, { res: 0.68, cap: false }, { res: 0.77, cap: true }, { res: 0.62, cap: true }];
/** Watches frame times and only ever steps down, after a sustained slow stretch, so the picture does not keep changing. */
export class Pacer {
  level = 0; capped = false; private t: number[] = []; private skip = 90; private sm = 1 / 60;
  start(level: number) { this.level = Math.max(0, Math.min(STEPS.length - 1, Math.floor(level) || 0)); this.rest(); }
  private rest() { this.t.length = 0; this.skip = 90; }
  /** False while a capped device should wait for the next screen refresh. */
  due(ms: number) { return !this.capped || ms > 29; }
  /** Evens out timer noise so motion advances steadily; real pauses pass through. */
  smooth(raw: number) { if (raw > 0.06) return Math.min(raw, 0.1); this.sm += (raw - this.sm) * 0.2; return this.sm; }
  /** Feed one frame time in ms. Returns true when the level changed. */
  sample(ms: number) {
    if (this.skip > 0) { this.skip--; return false; } this.t.push(ms); if (this.t.length < 120) return false;
    const a = this.t.sort((x, y) => x - y), mid = a[60], slow = a[96]; this.t = []; const last = STEPS.length - 1; if (this.level >= last) return false;
    if (this.capped ? mid <= 38 : mid <= 20 && slow <= 26) return false; this.level = Math.min(last, this.level + (!this.capped && mid > 32 ? 2 : 1)); this.rest(); return true;
  }
}
