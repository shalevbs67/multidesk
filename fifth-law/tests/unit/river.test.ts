import { expect, test } from 'vitest';
import { riverAt, riverSlow } from '../../src/world/layout';
test('the quick way to find the river gives exactly what the full search gives', () => {
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; let bad = 0;
  for (let i = 0; i < 60000; i++) { const x = (R() - .5) * 640, z = (R() - .5) * 640, a = riverAt(x, z), b = riverSlow(x, z); if (a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2]) bad++; }
  expect(bad).toBe(0);
});
