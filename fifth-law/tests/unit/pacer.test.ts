import { expect, test } from 'vitest';
import { Pacer, STEPS } from '../../src/rendering/pacer';
const feed = (p: Pacer, ms: number, n: number) => { let k = 0; for (let i = 0; i < n; i++) if (p.sample(ms)) k++; return k; };
test('a steady 60 keeps full sharpness, single hitches included', () => { const p = new Pacer(); for (let i = 0; i < 3000; i++) p.sample(i % 60 === 0 ? 80 : 16.7); expect(p.level).toBe(0); });
test('a slow stretch steps down, and a long even one brings the sharpness back', () => { const p = new Pacer(); expect(feed(p, 25, 220)).toBe(1); expect(p.level).toBe(1); feed(p, 16.7, 900); expect(p.level).toBe(1); feed(p, 16.7, 600); expect(p.level).toBe(0); });
test('a device that cannot hold the sharper step tries again ever more rarely', () => { const p = new Pacer(); let n = 0; const real = () => (p.level === 0 ? 25 : 16.7); for (let i = 0; i < 60 * 600; i++) if (p.sample(real())) n++; expect(p.level).toBeLessThan(2); expect(n).toBeLessThan(13); expect(n).toBeGreaterThan(4); });
test('an overloaded device ends at an even 30', () => { const p = new Pacer(); feed(p, 40, 700); p.capped = STEPS[p.level].cap; expect(p.capped).toBe(true); expect(p.due(16)).toBe(false); expect(p.due(33)).toBe(true); });
test('motion time is evened out but does not drift', () => { const p = new Pacer(); let a = 0, b = 0, d = 0, last = 1 / 60; for (let i = 0; i < 600; i++) { const raw = i % 2 ? 0.012 : 0.0213, s = p.smooth(raw); a += raw; b += s; if (i > 60) d = Math.max(d, Math.abs(s - last)); last = s; } expect(Math.abs(a - b)).toBeLessThan(0.02); expect(d).toBeLessThan(0.002); });
