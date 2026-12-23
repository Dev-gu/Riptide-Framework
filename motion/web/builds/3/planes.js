// The planes in the app: numbers only. Triangles in the plane's own axes (x left, y up, z the nose), which are drawn and
// which the rays that look for something to hold on to meet.
const mix = (a, b, t) => a + (b - a) * t;
function smoothAt(rows, z) { // through the rows, without corners
  let i = 0; while (i < rows.length - 2 && z < rows[i + 1][0]) i++; const p = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(rows.length - 1, i + 2)]], t = (z - p[1][0]) / (p[2][0] - p[1][0]);
  return p[1].map((_, k) => { const a = (p[2][k] - p[0][k]) / 2, b = (p[3][k] - p[1][k]) / 2, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[1][k] + (t3 - 2 * t2 + t) * a + (-2 * t3 + 3 * t2) * p[2][k] + (t3 - t2) * b; });
}
// a hull: rows of [z, middle x, middle y, half width, half height, squareness], from the nose back
function loft(out, part, rows, n = 40, m = 36) {
  const base = out.pos.length / 3, z0 = rows[0][0], z1 = rows[rows.length - 1][0];
  for (let i = 0; i <= n; i++) { const u = i / n, z = mix(z0, z1, u < .5 ? 2 * u * u * .9 + u * .1 : 1 - (2 * (1 - u) ** 2 * .3 + (1 - u) * .7)), r = smoothAt(rows, z); for (let j = 0; j < m; j++) { const a = j / m * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), e = 2 / r[5]; out.pos.push(r[1] + Math.sign(c) * Math.abs(c) ** e * Math.max(.004, r[3]), r[2] + Math.sign(s) * Math.abs(s) ** e * Math.max(.004, r[4]), z); out.part.push(part); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = base + i * m + j, b = base + i * m + (j + 1) % m, c = a + m, d = b + m; out.idx.push(a, b, c, b, d, c); }
  for (const [i, f] of [[0, 1], [n, 0]]) { const c = out.pos.length / 3; let x = 0, y = 0; for (let j = 0; j < m; j++) { x += out.pos[(base + i * m + j) * 3] / m; y += out.pos[(base + i * m + j) * 3 + 1] / m; } out.pos.push(x, y, out.pos[(base + i * m) * 3 + 2]); out.part.push(part); for (let j = 0; j < m; j++) { const a = base + i * m + j, b = base + i * m + (j + 1) % m; f ? out.idx.push(c, b, a) : out.idx.push(c, a, b); } }
}
// a wing: root and tip as [x, y, front z, chord, thickness]. up: standing instead (a fin)
function wing(out, part, a, b, up) {
  for (const s of up ? [1] : [1, -1]) {
    const base = out.pos.length / 3, P = [[0, 0], [.03, .5], [.12, .9], [.32, 1], [.65, .62], [1, .04], [.65, -.36], [.32, -.55], [.12, -.55], [.03, -.36]], n = 8, m = P.length;
    for (let i = 0; i <= n; i++) { const u = i / n, r = a.map((v, k) => mix(v, b[k], u)); for (const [c, h] of P) { const y = h * r[4] * .55 * (i === n ? .4 : 1); up ? out.pos.push(r[0] + y, r[1], r[2] - c * r[3]) : out.pos.push(s * r[0], r[1] + y, r[2] - c * r[3]); out.part.push(part); } }
    const face = (x, y, z) => (s > 0) !== !!up ? out.idx.push(x, y, z) : out.idx.push(x, z, y);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = base + i * m + j, q = base + i * m + (j + 1) % m; face(p, p + m, q); face(q, p + m, q + m); } for (let j = 1; j < m - 1; j++) { const t = base + n * m; face(t, t + j + 1, t + j); }
  }
}
const make = f => { const o = { pos: [], idx: [], part: [] }; f(o); return o; };
// eye: the pilot's head. speed m/s. glass: windows as [z from, z to, y from, y to, slant] on the sides. shield: the windshield
export const PLANES = {
  prop: { name: 'Small plane', eye: [.24, .8, -.09], speed: 62, prop: [0, .02, 3.0, 1.0], paint: ['#e9e7e0', '#b3282a'], stripe: [.02, .2], glass: [[.62, .02, .5, .96, -.25], [-.1, -.62, .52, .93, .12]], shield: [.62, 1.2, .5], engine: [0, .1, 2.3],
    mesh: make(o => { loft(o, 0, [[2.95, 0, .02, .1, .1, 2], [2.8, 0, .02, .34, .34, 2.2], [2.3, 0, .02, .5, .46, 2.5], [1.4, 0, .0, .57, .54, 2.7], [.4, 0, -.02, .6, .58, 2.8], [-.8, 0, .02, .55, .54, 2.7], [-2.2, 0, .14, .34, .38, 2.3], [-3.6, 0, .26, .13, .22, 2.1], [-4.3, 0, .32, .03, .1, 2]]);
      loft(o, 1, [[1.3, 0, .42, .3, .08, 2.2], [.95, 0, .5, .46, .26, 2.4], [.4, 0, .54, .54, .5, 2.6], [-.3, 0, .54, .55, .5, 2.6], [-.95, 0, .5, .5, .42, 2.5], [-1.7, 0, .42, .36, .28, 2.2], [-2.4, 0, .34, .18, .16, 2]], 34);
      wing(o, 2, [.4, -.38, 1.15, 1.75, .26], [5.3, -.05, .8, 1.15, .13]); wing(o, 2, [.05, .3, -3.35, .95, .1], [1.75, .34, -3.55, .6, .06]); wing(o, 2, [0, .3, -3.0, 1.25, .1], [0, 1.75, -3.75, .62, .06], 1); }) },
  jet: { name: 'Private jet', eye: [.42, .62, 5.35], speed: 125, paint: ['#f1f1ee', '#26343f'], stripe: [-.16, -.02], glass: [[5.95, 5.5, .42, .84, -.3], [5.3, 4.86, .46, .82, .1], [3.2, 2.85, .16, .5, 0], [2.4, 2.05, .16, .5, 0], [1.6, 1.25, .16, .5, 0], [.8, .45, .16, .5, 0], [0, -.35, .16, .5, 0]], shield: [5.95, 6.75, .42], engine: [1.22, .5, -3.4],
    mesh: make(o => { loft(o, 0, [[7.7, 0, -.3, .02, .02, 2], [7.35, 0, -.24, .3, .22, 2], [6.7, 0, -.1, .58, .48, 2.1], [6.0, 0, .06, .78, .76, 2.15], [5.2, 0, .12, .88, .92, 2.15], [4, 0, .12, .93, .95, 2.1], [0, 0, .12, .93, .95, 2.1], [-3.4, 0, .16, .88, .9, 2.1], [-6, 0, .5, .45, .5, 2], [-7.8, 0, .8, .06, .1, 2]], 70);
      for (const s of [1, -1]) loft(o, 1, [[-2.3, s * 1.42, .55, .3, .3, 2], [-2.5, s * 1.42, .55, .42, .42, 2], [-3.4, s * 1.42, .55, .46, .46, 2], [-4.6, s * 1.42, .56, .32, .32, 2], [-5.1, s * 1.42, .56, .24, .24, 2]], 18, 24);
      wing(o, 2, [.55, -.62, 1.7, 3.3, .34], [7.6, -.1, -1.9, 1.15, .13]); wing(o, 2, [.05, 2.9, -6.7, 1.4, .13], [2.7, 2.95, -7.6, .75, .07]); wing(o, 2, [0, .7, -4.9, 2.7, .2], [0, 3.0, -6.8, 1.5, .12], 1); }) },
  fighter: { name: 'Fighter jet', top: 1, eye: [0, .74, 3.9], speed: 150, paint: ['#8b949b', '#66717a'], stripe: [-9, -8.9], glass: [], shield: [90, 91, 9], bubble: [.5, 4.55, 2.45], engine: [0, .1, -5.6],
    mesh: make(o => { loft(o, 0, [[8.3, 0, -.12, .02, .02, 2], [7.6, 0, -.1, .17, .14, 2], [6.4, 0, -.02, .38, .33, 2], [5.2, 0, .04, .53, .5, 2.1], [3.6, 0, .05, .7, .6, 2.2], [1.6, 0, .04, .98, .66, 2.5], [-1, 0, .04, 1.12, .67, 2.7], [-4, 0, .08, 1.02, .6, 2.6], [-6.2, 0, .1, .72, .5, 2.2], [-7, 0, .1, .6, .42, 2]], 80);
      loft(o, 1, [[5.35, 0, .44, .05, .05, 2], [5.0, 0, .5, .27, .2, 2], [4.3, 0, .58, .41, .4, 2.1], [3.6, 0, .6, .44, .45, 2.1], [2.9, 0, .57, .4, .36, 2.1], [2.3, 0, .54, .28, .2, 2], [1.7, 0, .5, .1, .1, 2]], 34);
      for (const s of [1, -1]) loft(o, 0, [[2.5, s * .92, -.12, .27, .4, 5], [1.2, s * 1.0, -.1, .3, .42, 5], [-1.5, s * .95, -.05, .2, .36, 3]], 14, 24);
      wing(o, 2, [.95, .02, 1.6, 5.6, .26], [4.9, -.04, -2.4, 1.5, .07]); wing(o, 2, [.7, .06, -4.5, 2.4, .13], [2.9, 0, -6.1, .95, .05]); for (const s of [1, -1]) wing(o, 2, [s * .72, .5, -3.3, 2.7, .15], [s * 1.35, 2.7, -5.1, 1.1, .06], 1); }) },
  liner: { name: 'Airliner', eye: [.55, .95, 14.55], speed: 135, paint: ['#f3f4f4', '#1d5a86'], stripe: [-.5, -.05], glass: [[14.95, 14.42, .7, 1.16, -.35], [14.3, 13.86, .74, 1.14, .12], ...[...Array(26)].map((_, i) => [11.4 - i * .92, 11.1 - i * .92, .38, .8, 0])], shield: [14.95, 16.2, .7], engine: [5.6, -1.5, 3.4],
    mesh: make(o => { loft(o, 0, [[17.06, 0, -.52, .02, .02, 2], [17.0, 0, -.52, .24, .22, 2], [16.86, 0, -.5, .44, .41, 2], [16.5, 0, -.42, .76, .7, 2], [16, 0, -.3, 1.1, 1.0, 2.05], [14.9, 0, -.05, 1.55, 1.5, 2.05], [13.4, 0, .08, 1.85, 1.86, 2], [11.5, 0, .1, 1.95, 1.98, 2], [-8, 0, .1, 1.95, 1.98, 2], [-13, 0, .55, 1.35, 1.45, 2], [-18.5, 0, 1.3, .18, .3, 2]], 110, 44);
      for (const s of [1, -1]) loft(o, 1, [[5.4, s * 5.6, -1.5, .85, .85, 2], [5.0, s * 5.6, -1.5, 1.08, 1.08, 2], [3.4, s * 5.6, -1.5, 1.1, 1.1, 2], [1.4, s * 5.6, -1.45, .62, .62, 2]], 18, 28);
      wing(o, 2, [1.1, -1.1, 5.2, 6.8, .85], [17, .5, -4.6, 1.6, .24]); wing(o, 2, [.2, 1.2, -14, 3.6, .3], [6, 1.7, -17, 1.4, .13]); wing(o, 2, [0, 1.6, -11.6, 5.4, .38], [0, 7.6, -16.6, 2, .16], 1); }) },
  heli: { name: 'Helicopter', eye: [.4, .35, 1.0], speed: 48, rotor: [0, 1.62, -.25, 5.2], tail: [.16, .95, -6.6, .82], paint: ['#2f3a44', '#d8dbd6'], stripe: [-.34, -.1], glass: [[1.75, .72, -.05, .72, .25], [.5, -.62, 0, .72, .02]], shield: [1.5, 2.6, -.05], engine: [0, .95, -.7],
    mesh: make(o => { loft(o, 0, [[2.75, 0, -.38, .08, .08, 2], [2.45, 0, -.28, .46, .4, 2.1], [1.7, 0, -.06, .78, .78, 2.4], [.8, 0, .04, .88, .95, 2.7], [-.7, 0, .05, .86, .94, 2.7], [-1.7, 0, .3, .5, .56, 2.3], [-2.5, 0, .46, .22, .25, 2], [-6.4, 0, .66, .12, .14, 2], [-6.75, 0, .67, .05, .07, 2]], 80);
      loft(o, 1, [[.75, 0, 1.0, .16, .06, 2.4], [.35, 0, 1.1, .4, .26, 2.6], [-1, 0, 1.06, .42, .28, 2.6], [-1.8, 0, .82, .2, .14, 2.2]], 24); loft(o, 1, [[-.18, 0, 1.45, .07, .22, 2], [-.32, 0, 1.45, .07, .22, 2]], 4, 16);
      wing(o, 2, [.05, .62, -5.15, .62, .07], [1.15, .62, -5.25, .42, .04]); wing(o, 2, [0, .7, -6.0, .95, .08], [0, 1.9, -6.75, .42, .05], 1); wing(o, 2, [0, .1, -6.45, .3, .05], [0, .6, -6.1, .7, .07], 1);
      for (const s of [1, -1]) { loft(o, 1, [[2.2, s * 1.02, -1.02, .035, .035, 2], [1.95, s * 1.02, -1.28, .045, .045, 2], [1.4, s * 1.02, -1.36, .045, .045, 2], [-1.55, s * 1.02, -1.36, .045, .045, 2]], 16, 10); for (const z of [.85, -.85]) wing(o, 1, [s * .55, -.72, z, .09, .5], [s * 1.02, -1.34, z, .09, .5], 1); } }) },
  car: { name: 'Car', top: 1, eye: [.38, 1.0, .1], speed: 32, low: .02, paint: ['#a3272b', '#17191c'], stripe: [-9, -8.9], glass: [], shield: [90, 91, 9], bubble: [.92, 9, 9.1], engine: [0, .7, 1.5], wheels: [[.8, .33, 1.38], [.8, .33, -1.36]],
    mesh: make(o => { loft(o, 0, [[2.28, 0, .52, .7, .16, 4], [2.2, 0, .55, .83, .25, 5], [1.7, 0, .6, .9, .32, 5], [.8, 0, .64, .92, .37, 5.5], [-1.2, 0, .64, .92, .37, 5.5], [-2.0, 0, .64, .89, .35, 5], [-2.24, 0, .62, .82, .27, 5], [-2.3, 0, .6, .74, .2, 4]], 60);
      loft(o, 1, [[1.2, 0, .9, .7, .04, 4], [.95, 0, .98, .72, .14, 4], [.35, 0, 1.12, .69, .3, 4], [-.4, 0, 1.15, .67, .32, 4], [-1.1, 0, 1.08, .68, .26, 4], [-1.75, 0, .94, .7, .1, 4], [-1.9, 0, .9, .68, .03, 4]], 44); }) },
};
// where a line first meets it: { p, n }. Only triangles near the line are looked at closely.
export function rayOf(mesh) {
  const T = []; const P = i => [mesh.pos[i * 3], mesh.pos[i * 3 + 1], mesh.pos[i * 3 + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let i = 0; i < mesh.idx.length; i += 3) { const a = P(mesh.idx[i]), b = P(mesh.idx[i + 1]), c = P(mesh.idx[i + 2]), e = sub(b, a), f = sub(c, a), n = cross(e, f), l = Math.hypot(...n); if (l > 1e-9) T.push({ a, e, f, n: n.map(v => v / l), lo: [0, 1, 2].map(k => Math.min(a[k], b[k], c[k])), hi: [0, 1, 2].map(k => Math.max(a[k], b[k], c[k])) }); }
  return (from, to) => {
    const d = sub(to, from), lo = [0, 1, 2].map(k => Math.min(from[k], to[k])), hi = [0, 1, 2].map(k => Math.max(from[k], to[k])); let best = 1.0001, n = null;
    for (const t of T) { if (t.lo[0] > hi[0] || t.hi[0] < lo[0] || t.lo[1] > hi[1] || t.hi[1] < lo[1] || t.lo[2] > hi[2] || t.hi[2] < lo[2]) continue; const p = cross(d, t.f), det = dot(t.e, p); if (Math.abs(det) < 1e-12) continue; const s = sub(from, t.a), u = dot(s, p) / det; if (u < 0 || u > 1) continue; const q = cross(s, t.e), v = dot(d, q) / det; if (v < 0 || u + v > 1) continue; const w = dot(t.f, q) / det; if (w >= 0 && w < best) { best = w; n = t.n; } }
    if (!n) return null; if (dot(n, d) > 0) n = n.map(v => -v); return { p: from.map((v, k) => v + d[k] * best), n };
  };
}
