/** A mesh as plain arrays. uv2.y carries the surface code, so corners of different surfaces are never mixed. */
export interface Shape { p: Float32Array; n: Float32Array; c: Float32Array | null; cs: number; u: Float32Array | null; k: Float32Array | null; i: Uint32Array }
/** Gathers corners that fall into the same small cube. What is thinner than the cube melts into its surroundings; surfaces, colours and outline stay. */
export function coarse(s: Shape, size: number): Shape {
  const V = s.p.length / 3, cell = new Map<string, number>(), spot = new Int32Array(V), X: number[] = [], Y: number[] = [], Z: number[] = [], W: number[] = [];
  for (let v = 0; v < V; v++) { const x = s.p[v * 3], y = s.p[v * 3 + 1], z = s.p[v * 3 + 2], k = `${Math.round(x / size)},${Math.round(y / size)},${Math.round(z / size)}`; let q = cell.get(k); if (q === undefined) { q = X.length; cell.set(k, q); X.push(0); Y.push(0); Z.push(0); W.push(0); } spot[v] = q; X[q] += x; Y[q] += y; Z[q] += z; W[q]++; }
  const face = new Map<string, number>(), to = new Int32Array(V), P: number[] = [], N: number[] = [], C: number[] = [], U: number[] = [], K: number[] = [], n: number[] = [], cs = s.cs;
  for (let v = 0; v < V; v++) {
    const q = spot[v], a = s.n[v * 3], b = s.n[v * 3 + 1], d = s.n[v * 3 + 2], c = s.c, code = s.k ? Math.round(s.k[v * 2 + 1] * 32) : 0, lit = s.k ? (s.k[v * 2] > .1 ? 1 : 0) + (s.u && s.u[v * 2] > .1 ? 2 : 0) : 0, hue = c ? Math.round(c[v * cs] * 5) * 36 + Math.round(c[v * cs + 1] * 5) * 6 + Math.round(c[v * cs + 2] * 5) : 0, k = `${q},${Math.round(a * 1.4)},${Math.round(b * 1.4)},${Math.round(d * 1.4)},${code},${lit},${hue}`; let f = face.get(k);
    if (f === undefined) { f = n.length; face.set(k, f); n.push(0); P.push(X[q] / W[q], Y[q] / W[q], Z[q] / W[q]); N.push(0, 0, 0); for (let i = 0; i < cs; i++) C.push(0); U.push(0, 0); K.push(0, 0); }
    to[v] = f; n[f]++; N[f * 3] += a; N[f * 3 + 1] += b; N[f * 3 + 2] += d; if (c) for (let i = 0; i < cs; i++) C[f * cs + i] += c[v * cs + i]; if (s.u) { U[f * 2] += s.u[v * 2]; U[f * 2 + 1] += s.u[v * 2 + 1]; } if (s.k) { K[f * 2] += s.k[v * 2]; K[f * 2 + 1] += s.k[v * 2 + 1]; }
  }
  for (let f = 0; f < n.length; f++) { const l = Math.hypot(N[f * 3], N[f * 3 + 1], N[f * 3 + 2]) || 1; for (let i = 0; i < 3; i++) N[f * 3 + i] /= l; for (let i = 0; i < cs; i++) C[f * cs + i] /= n[f]; for (let i = 0; i < 2; i++) { U[f * 2 + i] /= n[f]; K[f * 2 + i] /= n[f]; } }
  const I: number[] = [], seen = new Set<string>(); for (let t = 0; t < s.i.length; t += 3) { const a = s.i[t], b = s.i[t + 1], d = s.i[t + 2], A = spot[a], B = spot[b], D = spot[d]; if (A === B || B === D || A === D) continue; const k = A < B ? (A < D ? `${A},${B},${D}` : `${D},${A},${B}`) : B < D ? `${B},${D},${A}` : `${D},${A},${B}`; if (seen.has(k)) continue; seen.add(k); I.push(to[a], to[b], to[d]); }
  return { p: new Float32Array(P), n: new Float32Array(N), c: s.c && new Float32Array(C), cs, u: s.u && new Float32Array(U), k: s.k && new Float32Array(K), i: new Uint32Array(I) };
}
