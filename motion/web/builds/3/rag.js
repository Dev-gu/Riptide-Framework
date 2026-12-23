// A limp body: points held together by what a body is held together with, pulled by whatever holds one of them. It hangs,
// trails, is whirled round and falls. Only for the app: the game has its own. No renderer in here.
import { Q, V } from './motion.js';
import { legBones } from './body.js';
const D = Math.PI / 180, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = v => Math.hypot(v[0], v[1], v[2]), unit = v => V.mul(v, 1 / (len(v) || 1)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const frame = (x, p) => Q.cols(x, p, V.cross(x, p)), nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => v + (b[i] * s - v) * t), l = Math.hypot(...q); return q.map(v => v / l); };
export const P = { Lhip: 0, Rhip: 1, mid: 2, Lsh: 3, Rsh: 4, head: 5, Lkn: 6, Rkn: 7, Lan: 8, Ran: 9, Lel: 10, Rel: 11, Lwr: 12, Rwr: 13 };
const W = [.55, .55, .5, .7, .7, 1, 1, 1, 1.6, 1.6, 1.8, 1.8, 2.4, 2.4], THICK = [.1, .1, .11, .08, .08, .1, .06, .06, .05, .05, .045, .045, .04, .04]; // how easily each is moved, how thick it is there
const WILL = [26, 26, 32, 34, 34, 30, 12, 12, 9, 9, 13, 13, 10, 10];
export class Rag {
  // from somebody's bones and hips; v: how fast all of it goes
  constructor(rig, b, hips, v = [0, 0, 0]) {
    this.rig = rig; const pt = this.p = new Array(14), add = (p, q, o) => V.add(p, Q.rot(q, o)); let c = add(hips, b.Pelvis, rig.spine0); c = add(c, b.Spine0, rig.spine1); const mid = add(hips, b.Pelvis, [rig.spine0[0], rig.spine0[1] + rig.spine1[1] * .5, rig.spine0[2]]); c = add(c, b.Spine1, rig.spine2); pt[P.mid] = mid; pt[P.head] = add(add(c, b.Spine2, [0, .2, .02]), b.Head, [0, .12, .03]);
    for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, M = o => [o[0] * m, o[1], o[2]]; const sh = add(add(c, b.Spine2, M(rig.clav)), b[s + '_Clavicle'], M(rig.upper)), el = add(sh, b[s + '_UpperArm'], [m * rig.arm, 0, 0]); pt[P[s + 'sh']] = sh; pt[P[s + 'el']] = el; pt[P[s + 'wr']] = add(el, b[s + '_Forearm'], [m * rig.fore, 0, 0]); const hp = add(hips, b.Pelvis, M(rig.hip)), kn = add(hp, b[s + '_Thigh'], [0, -rig.thigh, 0]); pt[P[s + 'hip']] = hp; pt[P[s + 'kn']] = kn; pt[P[s + 'an']] = add(kn, b[s + '_Calf'], [0, -rig.calf, 0]); }
    this.v = pt.map(() => [...v]); this.pins = {}; this.poles = {}; this.flow = null; // flow { at, v, om, k }: what it is carried along by: it settles into that instead of whirling on for ever
    this.floor = 0; this.headless = false;
    // what holds what: from, to, at least, at most, how stiff. Lengths as in a straight body
    const R = rig, w = 2 * (R.clav[0] + R.upper[0]), hw = 2 * R.hip[0], low = R.spine0[1] + R.spine1[1] * .5 - R.hip[1], high = R.spine1[1] * .5 + R.spine2[1] + R.clav[1] + R.upper[1], a = Math.hypot(hw / 2, low), c1 = Math.hypot(w / 2, high), side = Math.hypot((w - hw) / 2, low + high), cross = Math.hypot((w + hw) / 2, low + high), hs = .32 - R.clav[1], nh = Math.hypot(w / 2, hs), hm = high + hs, T = R.thigh, C = R.calf;
    const L = this.links = [], tie = (i, j, l, lo = 1, hi = 1, k = 1) => L.push([P[i], P[j], l * lo, l * hi, k]);
    tie('Lhip', 'Rhip', hw); tie('Lhip', 'mid', a); tie('Rhip', 'mid', a); tie('Lsh', 'Rsh', w); tie('Lsh', 'mid', c1); tie('Rsh', 'mid', c1); tie('Lhip', 'Lsh', side, .84, 1.03, .5); tie('Rhip', 'Rsh', side, .84, 1.03, .5); tie('Lhip', 'Rsh', cross, .86, 1.02, .5); tie('Rhip', 'Lsh', cross, .86, 1.02, .5);
    tie('head', 'Lsh', nh, .84, 1.12, .6); tie('head', 'Rsh', nh, .84, 1.12, .6); tie('head', 'mid', hm, .86, 1.01, .8);
    for (const s of ['L', 'R']) { tie(s + 'hip', s + 'kn', T); tie(s + 'kn', s + 'an', C); tie(s + 'sh', s + 'el', R.arm); tie(s + 'el', s + 'wr', R.fore); tie(s + 'hip', s + 'an', T + C, .42, .998); tie(s + 'sh', s + 'wr', R.arm + R.fore, .4, .998); tie(s + 'kn', 'mid', T + low, .5, 1.02, .4); tie(s + 'wr', 'mid', .3, .6, 9, .3); tie(s + 'el', 'mid', .3, .75, 9, .3); }
    tie('Lkn', 'Rkn', .16, 1, 9, .5); tie('Lan', 'Ran', .14, 1, 9, .5); this.toBones();
  }
  // still alive: it tries to keep a shape (points, as from shape()) round the pinned point i, limbs only a little
  alive(shape, i, q, at, speed, hard = 1) { this.will = shape ? { at, speed, hard, to: shape.map(o => V.add(at, Q.rot(q, sub(o, shape[i])))) } : null; }
  static shape(rig, b) { return new Rag(rig, b, [0, 0, 0]).p; }
  axes() { const p = this.p, hx = unit(sub(p[0], p[1])), hm = V.mul(V.add(p[0], p[1]), .5), sm = V.mul(V.add(p[3], p[4]), .5), sx = unit(sub(p[3], p[4])), square = (x, y) => { const z = unit(V.cross(x, y)); return Q.cols(x, V.cross(z, x), z); }; return { pel: square(hx, sub(p[2], hm)), chest: square(sx, sub(sm, p[2])), hm, sm }; }
  step(dt, g = [0, -9.8, 0]) {
    const n = Math.max(1, Math.ceil(dt * 480 - 1e-6)), h = dt / n, p = this.p, v = this.v, start = {}; for (const i in this.pins) start[i] = [...p[i]];
    const f = this.flow, calm = f ? 1 - Math.exp(-f.k * h) : 0; for (let s = 1; s <= n; s++) { const fl = f && p.map(q => V.add(f.v, V.cross(f.om, sub(q, f.at))));
      const was = p.map(q => [...q]), k = Math.exp(-.12 * h); for (let i = 0; i < 14; i++) { if (this.pins[i]) { p[i] = start[i].map((q, c) => q + (this.pins[i][c] - q) * s / n); continue; } for (let c = 0; c < 3; c++) { v[i][c] = (v[i][c] + g[c] * h) * k; if (this.will) { const u = this.will, w = WILL[i] * u.hard; v[i][c] += (w * w * (u.to[i][c] + u.speed[c] * dt * (s / n - 1) - p[i][c]) - 1.5 * w * (v[i][c] - u.speed[c]) - g[c] * (i < 6 ? .9 : .4)) * h; } if (fl) v[i][c] += (fl[i][c] - v[i][c]) * calm; p[i][c] += v[i][c] * h; } }
      for (let r = 0; r < 3; r++) {
        for (const [i, j, lo, hi, stiff] of this.links) { const d = sub(p[j], p[i]), l = len(d) || 1e-6, o = l < lo ? l - lo : l > hi ? l - hi : 0; if (!o) continue; const wi = this.pins[i] ? 0 : W[i], wj = this.pins[j] ? 0 : W[j], w = wi + wj; if (!w) continue; const q = o / l * stiff / w; for (let c = 0; c < 3; c++) { p[i][c] += d[c] * q * wi; p[j][c] -= d[c] * q * wj; } }
        const { pel, chest } = this.axes(), f = Q.rot(pel, [0, 0, 1]), cf = Q.rot(chest, [0, 0, 1]); // knees and elbows only one way, a thigh not far behind the hip
        for (const [a, b, c, d, sgn] of [[0, 6, 8, f, 1], [1, 7, 9, f, 1], [3, 10, 12, cf, -1], [4, 11, 13, cf, -1]]) { const m = V.mul(V.add(p[a], p[c]), .5), o = V.dot(sub(p[b], m), d) * sgn, ln = len(sub(p[c], p[a])); if (o < .006) { const e = (.006 - o) * .6 * clamp(ln * 2, 0, 1); p[b] = V.add(p[b], V.mul(d, e * sgn)); if (!this.pins[c]) p[c] = V.add(p[c], V.mul(d, -e * sgn * .5)); } }
        for (const [a, b] of [[0, 6], [1, 7]]) { const o = V.dot(sub(p[b], p[a]), f); if (o < -.3 * this.rig.thigh) p[b] = V.add(p[b], V.mul(f, (-.3 * this.rig.thigh - o) * .5)); }
        for (let i = 0; i < 14; i++) if (!this.pins[i] && p[i][1] < this.floor + THICK[i]) p[i][1] = this.floor + THICK[i];
      }
      for (let i = 0; i < 14; i++) { v[i] = V.mul(sub(p[i], was[i]), 1 / h); const l = len(v[i]); if (l > 160) v[i] = V.mul(v[i], 160 / l); if (p[i][1] <= this.floor + THICK[i] + 1e-4) { const f = Math.exp(-9 * h); v[i][0] *= f; v[i][2] *= f; } }
      const kd = 1 - Math.exp(-5 * h); for (const [i, j, lo, hi] of this.links) if (lo === hi) for (let c = 0; c < 3; c++) { const d = (v[j][c] - v[i][c]) * kd * .5; if (!this.pins[i]) v[i][c] += d * .5; if (!this.pins[j]) v[j][c] -= d * .5; } // muscles that still give a little
    }
    this.toBones(dt); return this;
  }
  toBones() {
    const p = this.p, R = this.rig, b = this.bones = {}, { pel, chest, hm, sm } = this.axes(); b.Pelvis = pel; b.Spine0 = nlerp(pel, chest, .3); b.Spine1 = nlerp(pel, chest, .66); b.Spine2 = chest; this.hips = sub(hm, Q.rot(pel, [0, R.hip[1], R.hip[2]]));
    const up = Q.rot(chest, [0, 1, 0]), to = unit(sub(p[5], V.add(sm, V.mul(up, .06)))), ax = V.cross(up, to), l = len(ax), a = Math.atan2(l, V.dot(up, to)) / D, sw = q => l < 1e-5 ? chest : Q.mul(Q.axis(V.mul(ax, 1 / l), Math.min(70, a) * q), chest); b.Neck0 = sw(.45); b.Head = sw(1);
    ['L', 'R'].forEach((s, i) => {
      const m = i ? -1 : 1, sh = p[3 + i], el = p[10 + i], wr = p[12 + i], x = unit(sub(el, sh)), y = unit(sub(wr, el)), rest = Q.conj(frame([m, 0, 0], [0, 0, -1])), keep = (n, now, w, from) => { const old = this.poles[n] || from, t = clamp((w - .03) / .12, 0, 1), q = unit(V.add(V.mul(unit(old), 1 - t), V.mul(now, t))); return this.poles[n] = q; };
      const c = V.cross(x, y), bw = len(c), pa = keep(s + 'a', bw > 1e-4 ? unit(V.cross(c, x)) : [0, 0, 0], bw, Q.rot(chest, [0, 0, 1])), flat = (q, d) => unit(sub(q, V.mul(d, V.dot(q, d)))), a1 = flat(pa, x), a2 = flat(V.add(V.mul(a1, V.dot(x, y)), V.mul(x, -bw)), y); b[s + '_Clavicle'] = chest; b[s + '_UpperArm'] = Q.mul(frame(x, V.mul(a1, -1)), rest); b[s + '_Forearm'] = Q.mul(frame(y, V.mul(a2, -1)), rest); const h = b[s + '_Hand'] = Q.mul(b[s + '_Forearm'], Q.axis([0, 0, -1], m * 16)); b[s + '_Fingers'] = [16, 34, 46].map(d => Q.mul(h, Q.axis([0, 0, -1], m * d))); b[s + '_Thumb'] = [8, 14, 20].map(d => Q.mul(h, Q.axis([0, 1, 0], m * d)));
      const hp = p[i], kn = p[6 + i], an = p[8 + i], t = unit(sub(kn, hp)), q = unit(sub(an, kn)), cc = V.cross(t, q), kw = len(cc), pp = keep(s + 'k', kw > 1e-4 ? unit(V.cross(t, cc)) : [0, 0, 0], kw, Q.rot(pel, [0, 0, 1])), fw = Q.rot(pel, [0, 0, 1]), pole = V.dot(pp, fw) < -.2 ? V.mul(pp, -1) : pp, { thigh, calf } = legBones({ x: t, y: q, p: flat(pole, t) }); const l = Math.hypot(...calf); for (let i = 0; i < 4; i++) calf[i] /= l; b[s + '_Thigh'] = thigh; b[s + '_Calf'] = calf; b[s + '_Foot'] = Q.mul(calf, Q.axis([1, 0, 0], 34)); b[s + '_Toe0'] = Q.mul(calf, Q.axis([1, 0, 0], 40));
    });
    return b;
  }
  get pos() { return this.hips; }
}
