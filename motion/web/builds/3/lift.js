// Riptide Motion: something big over his head, held up with both hands. No renderer and no game in here.
//
//  - liftOf(): where the hands go, found by rays: under the sill first (a car on the ground), then under its middle.
//  - Lift: a car on the ground is torn up by its side, thrown up, caught overhead in a squat and stood up with; something with
//    room under it is pressed up from there; something in the air is met from below with both palms. After that it is his: he
//    stands or walks under it, or hangs under it and flies, and throws it with both arms.
//
// The load is what everything is built on, as in toss.js: the hands are on it to the millimetre and the body comes after.
import { NAMES, POSES, Q, V } from './motion.js';
import { RIG } from './fight.js';
import { Air, Spring, mixed, heading } from './toss.js';
import { curve } from './acts.js';
const D = Math.PI / 180, SIDES = ['L', 'R'], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = u => { u = clamp(u, 0, 1); return u * u * u * (u * (6 * u - 15) + 10); };
const len = v => Math.hypot(v[0], v[1], v[2]), unit = v => V.mul(v, 1 / (len(v) || 1)), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mixv = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => mix(v, b[i] * s, t)), l = Math.hypot(...q); return q.map(v => v / l); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), turnY = a => Q.axis([0, 1, 0], a / D), wave = (t, a, b, c) => Math.sin(t * a) * .5 + Math.sin(t * b + 1.7) * .3 + Math.sin(t * c + 4.1) * .2;
const both = o => { const r = {}; for (const k in o) r['L' + k] = r['R' + k] = o[k]; return r; };
const legs = (Lh, Lk, Rh, Rk, more = {}) => ({ Lhip: Lh, Lknee: Lk, Rhip: Rh, Rknee: Rk, ...both({ out: 6, kneeOut: 7, point: 34 }), ...more });

// ---- where the hands go ----
// A palm up against something: n, the way the surface looks (down), dir, where the fingers point.
const palm = (p, n, dir, m, rig, k, curl, thumb, under) => { const d = unit(sub(dir, V.mul(n, V.dot(dir, n)))); return { p: V.add(p, V.add(V.mul(d, -.62 * rig.fist), V.mul(n, .03 * k))), q: Q.cols(V.mul(d, m), n, V.cross(V.mul(d, m), n)), curl, thumb, under, pole: [.8, -.35, .55] }; };
// ray, box: as for tailOf (toss.js). side: 1 or -1, which of its sides (its x) he stands at; 0: it is held from the middle, along its nose.
export function liftOf(ray, box, side, rig = RIG) {
  const k = rig.h / .95, [lo, hi] = box, H = hi[1] - lo[1], cx = side ? (lo[0] + hi[0]) / 2 : 0, cz = 0, up = (x, z) => { const h = ray([x, lo[1] - .6, z], [x, lo[1] + .8 * H, z]); return h && h.n[1] < -.3 ? h.p[1] : null; };
  let best = null; const L = hi[2] - lo[2];
  // the flattest place under its middle, shoulder-wide
  for (let i = 0; i <= 10; i++) { const off = (i & 1 ? 1 : -1) * Math.ceil(i / 2) * Math.min(.22, L * .03), a = side ? [cx, cz + off + .35 * k] : [cx + .35 * k, cz + off], b = side ? [cx, cz + off - .35 * k] : [cx - .35 * k, cz + off], ya = up(...a), yb = up(...b); if (ya === null || yb === null) continue; const c = Math.abs(ya - yb) * 4 + Math.abs(off) * .5 + Math.max(0, Math.min(ya, yb) - lo[1] - .5) * .3; if (!best || c < best.c) best = { c, a, b, ya, yb }; }
  if (!best) { const y = lo[1] + (side ? .25 : .12) * Math.min(H, 1.6); best = { a: side ? [cx, cz + .35 * k] : [cx + .35 * k, cz], b: side ? [cx, cz - .35 * k] : [cx - .35 * k, cz], ya: y, yb: y }; }
  // his left hand: seen from the side he faces across it, so left is one end or the other
  const dir = side ? [-side, 0, 0] : [0, 0, 1], flip = side > 0, one = [best.a[0], best.ya, best.a[1]], two = [best.b[0], best.yb, best.b[1]], [l, r] = side ? flip ? [one, two] : [two, one] : [one, two], out = (m, v) => V.add(dir, side ? [0, 0, m * v * side] : [m * v, 0, 0]), open = m => V.add(V.mul(dir, -.3), side ? [0, 0, m * side] : [m, 0, 0]);
  const top = { L: palm(l, [0, -1, 0], open(1), 1, rig, k, [6, 10, 8], [10, 4, 0], 2), R: palm(r, [0, -1, 0], open(-1), -1, rig, k, [6, 10, 8], [10, 4, 0], 2) }; top.o = V.mul(V.add(top.L.p, top.R.p), .5); let low = null, wide = side ? side > 0 ? hi[0] - cx : cx - lo[0] : 0;
  if (side) { // under the sill: the lowest thing a hand's breadth in from the side
    const at = z => { for (const d of [.06, .1, .16, .24]) { const x = cx + side * (wide - d), y = up(x, z); if (y !== null && y < lo[1] + .5 * H) return [x, y, z]; } return [cx + side * (wide - .1), lo[1] + .2 * H, z]; }, a = at(cz + .34 * k), b = at(cz - .34 * k), y = Math.max(a[1], b[1]), [p, q] = flip ? [a, b] : [b, a]; const g = (p, m) => palm([p[0], y, p[2]], [0, -1, 0], out(m, .1), m, rig, k, [30, 58, 40], [26, 8, 0], -14); low = { L: g(p, 1), R: g(q, -1) }; low.o = V.mul(V.add(low.L.p, low.R.p), .5); low.y = y; }
  return { top, low, wide, dir, side, long: L, high: H, under: (best.ya + best.yb) / 2 };
}

// ---- the poses ----
const armsUp = both({ raise: 168, swing: 20, spread: -2, elbow: 16, elbowOut: 24, palm: 40, wrist: -30, fist: .1, reach: 4, shrug: 14 });
export const L_COMING = { pelvisPitch: 10, bend: 14, headPitch: 0, ...both({ raise: 62, swing: 18, elbow: 34, elbowOut: 24, palm: 80, wrist: -10, fist: .15, reach: 6 }), ...legs(50, 54, 66, 86, both({ point: 6, out: 10, kneeOut: 12 })) };
export const L_GRIP = { pelvisPitch: 34, bend: 22, headPitch: -34, ...both({ raise: 74, swing: 10, elbow: 10, elbowOut: 20, palm: 84, fist: .7, reach: 10, shrug: -4 }), ...legs(104, 108, 100, 112, both({ out: 15, kneeOut: 16, flat: 1 })) };
export const L_PULL = { pelvisPitch: 4, bend: -8, headPitch: -16, ...both({ raise: 40, swing: 14, elbow: 26, elbowOut: 30, palm: 84, fist: .7, shrug: 12 }), ...legs(12, 18, 10, 20, both({ out: 10, kneeOut: 12, flat: 1 })) };
export const L_THROWN = { pelvisPitch: -5, bend: -14, headPitch: -20, ...both({ raise: 112, swing: 14, elbow: 72, elbowOut: 28, palm: 70, fist: .2, shrug: 14, wrist: -40 }), ...legs(30, 50, 14, 32, both({ out: 11, kneeOut: 12, point: 20 })) };
export const L_CAUGHT = { pelvisPitch: 13, bend: 0, headPitch: -22, ...armsUp, ...legs(84, 96, 78, 98, both({ out: 18, kneeOut: 20, flat: 1 })) };
export const L_ATLAS = { pelvisPitch: 22, bend: 22, headPitch: 4, ...armsUp, ...both({ raise: 150, swing: 34, elbow: 84, shrug: 10, wrist: -40 }), ...legs(104, 112, 96, 114, both({ out: 18, kneeOut: 20, flat: 1 })) };
export const L_STAND = { pelvisPitch: 1, bend: -9, headPitch: -14, ...armsUp, ...legs(6, 9, 2, 8, both({ out: 10, kneeOut: 10, flat: 1 })) };
export const L_HANG = { pelvisPitch: -3, bend: -9, headPitch: -20, headYaw: 4, ...armsUp, ...legs(0, 14, 24, 52, both({ point: 50, out: 4 })) };
export const L_TRAIL = { pelvisPitch: -4, bend: -16, headPitch: -34, headYaw: 3, ...armsUp, ...legs(-10, 10, 0, 34, both({ point: 60, out: 3, kneeOut: 4 })) };
export const L_COCK = { pelvisPitch: -10, bend: -26, headPitch: 2, ...armsUp, ...both({ elbow: 58, raise: 172, shrug: 12 }), ...legs(-8, 34, 26, 58, both({ out: 8, point: 30 })) };
export const L_HURL = { pelvisPitch: 22, bend: 30, headPitch: -26, ...both({ raise: 118, swing: 12, elbow: 8, elbowOut: 20, palm: 50, wrist: 10, fist: .05, reach: 26, shrug: 4 }), ...legs(40, 26, -16, 40, both({ out: 8, point: 44 })) };
export const L_AFTER = { pelvisPitch: 14, bend: 22, headPitch: -20, ...both({ raise: 62, swing: 26, elbow: 22, elbowOut: 22, palm: 40, fist: .2, reach: 8 }), ...legs(30, 34, 6, 50, both({ out: 8, point: 36 })) };
const DUTY = .6, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }; // DUTY: how much of two steps a foot is on the ground
export const MEET = .34; // s from the outstretched hands to both palms on it

export class Lift extends Air {
  // o: { how: 'car' | 'under' | 'air', at: liftOf(), base: how high over the ground its underside is there }. p, q: how it lies (its origin), in the frame
  // everything here is in: for the ground its floor is y 0, he faces +z, and it stands with its middle over x 0, z 0.
  take(o, p, q, from) {
    this.o = o; this.p = [...p]; this.q = [...q]; this.q0 = [...q]; this.p0 = [...p]; const L = o.at.long, k = this.k; this.big = clamp((L - 4) / 16, 0, 1.5); this.B = 1 / (1 + .5 * this.big); this.x = Float64Array.from(from.x); this.v = Float64Array.from(from.v); this.root0 = from.root; this.root = [...from.root]; this.from = { p: [...from.hips], v: [...from.speed] }; this.hips = [...from.hips];
    this.phase = o.how; this.t = 0; this.th = 0; this.C = null; this.Cv = [0, 0, 0]; this.acc = [0, 0, 0]; this.events = []; this.slack = null; this.on = o.how === 'air' ? 0 : 1; this.want = null; this.off = null; this.slip = [0, 0, 0];
    Object.assign(this, { lean: new Spring(0), bank: new Spring(0), ext: new Spring(.8), pitch: new Spring(0), roll: new Spring(0), push: new Spring(0), up: new Spring(0), dip: new Spring(0), rel: null, fast: 0 }); const t0 = this.root0; void t0;
    this.feet = SIDES.map((s, i) => ({ p: [0, 0], yaw: (i ? -1 : 1) * 12 * D, u: 1, w: 0, lift: 0, heel: 0, st: 1 })); this.g = 0; this.A = 0; this.going = 0; this.trod = 0; this.T = 1 + .22 * this.big; if (o.how === 'car') this.car(k); if (o.how === 'under') this.under(k); return this;
  }
  // how high its underside is when he stands under it with his arms up
  tall() { const x = this.x, R = this.rig, k = this.k, L = R.arm + R.fore; this.x = Float64Array.from(NAMES, n => L_STAND[n] || 0); const keep = this.root; this.root = [0, 0, 0, 1]; const a = this.shoulder('L', this.pose()), w = .35 * k - a[0]; this.x = x; this.root = keep; return .912 * k + a[1] + Math.sqrt((.955 * L) ** 2 - w * w) + .03 * k; }
  // moments: hips [t, y, z], the middle of its underside [t, y, z, how far its near side is up (deg)]
  car(k) {
    const o = this.o, W = o.at.wide, zs = -(W + .45 * k), zf = zs + .5 * k, b = o.base, s = b + o.at.low.y - o.at.under, top = this.tall(), sn = r => W * Math.sin(r * D); this.zf = zf;
    this.hk = [[0, .66 * k, zs - .06], [.15, .47 * k, zs], [.27, .46 * k, zs], [.5, .9 * k, zs - .1 * k], [.62, .96 * k, zs - .06 * k], [.8, .6 * k, zf], [.92, .53 * k, zf], [1.08, .57 * k, zf], [1.5, .912 * k, zf]];
    this.mk = [[.24, b, 0, 0], [.5, Math.max(b + .1, .8 * k - sn(20)), -.1, 20], [.64, Math.max(b + .5, 1.62 * k - sn(24)), -.34 * W - .1, 24], [.79, 1.86 * k, mix(-.34 * W, zf, .72), 9], [.92, top - .4 * k, zf, 0], [1.08, top - .36 * k, zf, -1], [1.5, top, zf, 0]]; void s;
    this.keys = [[0, L_COMING], [.12, L_GRIP], [.28, L_GRIP], [.46, L_PULL], [.62, L_THROWN], [.8, L_CAUGHT], [1.08, L_CAUGHT], [1.45, L_STAND]]; this.end = 1.62; this.marks = [[.02, 'land'], [.24, 'grab'], [.5, 'heave'], [.9, 'caught'], [1.5, 'up']];
    this.plan = [[[-.02, .16, zs - .1 * k, 14], [.72, .19, zf + .02, 16]], [[.0, -.17, zs - .06 * k, -14], [.93, -.2, zf - .1 * k, -18]]].map(f => f.map(([t, x, z, y]) => [t, x * k, z, y])); // each foot: when it comes down, and where
  }
  under(k) {
    const b = this.o.base, h = clamp(mix(.42, .84, (b - 1.15 * k) / (.75 * k)), .4, .93) * k, top = this.tall() - Math.abs(this.o.at.top.L.p[1] - this.o.at.top.R.p[1]) / 2; this.zf = 0; this.hk = [[0, h + .12 * k, -.04], [.16, h, -.02], [.42, h - .02, 0], [1.0, .912 * k, 0]]; this.mk = [[.36, b, 0, 0], [.55, b + .05, 0, 0], [1.02, Math.max(b, top), 0, 0]];
    const low = b < 1.6 * k ? L_ATLAS : L_CAUGHT; this.keys = [[0, { ...low, headPitch: 10 }], [.4, low], [.62, low], [1.0, L_STAND]]; this.end = 1.12; this.marks = [[.1, 'land'], [.24, 'grab'], [.4, 'heave'], [1.0, 'up']]; this.plan = [[[.1, .18 * k, .04, 14]], [[.13, -.18 * k, -.12, -16]]];
  }
  get held() { return this.phase === 'hold' || this.phase === 'cock' || this.phase === 'hurl'; }
  get mid() { return this.o.at.top.o; }
  // no wrist bends back further than it can: its heel comes off what it holds, not its palm
  wrist(s, g) { const y = this.fore[s]; if (!y) return g; const m = s === 'L' ? 1 : -1, x = Q.rot(g.q, [m, 0, 0]), a = Math.acos(clamp(V.dot(x, y), -1, 1)) / D, by = clamp(a - 78, 0, 50), c = V.cross(x, y); if (!by || len(c) < .05) return g; const r = Q.axis(unit(c), by), palm = V.mul(x, .75 * this.rig.fist); return { ...g, p: sub(V.add(g.p, palm), Q.rot(r, palm)), q: Q.mul(r, g.q) }; }
  // letting go: joint by joint from how the arms held it into the pose
  loose(b, was, u) { const own = { ...b }; for (const s of SIDES) { let up = 'Spine2'; for (const n of ['_Clavicle', '_UpperArm', '_Forearm', '_Hand']) { b[s + n] = Q.mul(b[up], nlerp(Q.mul(Q.conj(was[up]), was[s + n]), Q.mul(Q.conj(own[up]), own[s + n]), u)); up = s + n; } for (const n of ['_Fingers', '_Thumb']) b[s + n] = own[s + n].map((q, i) => Q.mul(b[up], nlerp(Q.mul(Q.conj(was[up]), was[s + n][i]), Q.mul(Q.conj(own[up]), q), u))); } }
  grip(set, s) { const g = this.o.at[set][s]; return { ...g, p: V.add(this.p, Q.rot(this.q, g.p)), q: Q.mul(this.q, g.q) }; }
  // throw it that way (yaw and how far up, in the frame here)
  toss(yaw, up = 0) { this.aim = { yaw, up: clamp(up, -.8, .9) }; if (this.phase !== 'hold') return false; this.phase = 'cock'; this.t = 0; this.kick({ bend: -120 }); return true; }
  // e: { at, turn, speed: how it flies before he has it; drive: how fast he wants to go with it; floor: what is under his feet (y), or nothing; face: which way he turns }
  step(dt, e = {}) { this.events = []; this.fresh2 = 0; const n = Math.max(1, Math.ceil(dt * 240 - 1e-6)); if (this.phase === 'air' && e.at) { this.p = [...e.at]; this.q = [...e.turn]; this.sp = [...e.speed]; } for (let i = 0; i < n; i++) this.sub(dt / n, e); return this; }
  sub(dt, e) {
    this.t += dt; const T = this.time, B = this.B, br = Math.sin(T * 1.9), k = this.k; let P = L_HANG, soft = .55, give = { bend: -br * 1.1, Lshrug: br, Rshrug: br, headYaw: 5 * wave(T, .5, .9, 1.7) }, lean = 0, bank = 0, ext = .962, pitch = 0, roll = 0, push = 0, up = 0;
    if (this.phase === 'air') { const u = this.t / MEET; P = mixed({ ...L_HANG, headPitch: -40, ...both({ elbow: 40, raise: 160 }) }, L_HANG, ease(u)); soft = .85; ext = .8; lean = 6; for (const s of SIDES) this.w[s] = ease((this.t - MEET + .13) / .12); }
    else if (this.hk && !this.held && this.phase !== 'gone') { // the take off the ground, moment by moment
      const t = this.t / this.T, was = t - dt / this.T, K = this.keys; let i = 0; const a = t + .07; while (i < K.length - 2 && a > K[i + 1][0]) i++; P = mixed(K[i][1], K[i + 1][1], ease((a - K[i][0]) / (K[i + 1][0] - K[i][0]))); soft = 1.15; for (const [at, n] of this.marks) if (was < at && t >= at) { this.events.push(n); if (n === 'caught') { this.dip.v = -1.1 * B; this.kick({ headPitch: 160, bend: 120, Lelbow: 160, Relbow: 160 }); } if (n === 'grab') this.kick({ headPitch: 60 }); }
      const u = clamp((t - .2) / .06, 0, 1), under = this.o.how === 'under'; for (const s of SIDES) this.w[s] = under ? ease((t - .02) / .2) : ease((t - .06) / .16) * (1 - .7 * ease((t - .57) / .07) * (1 - ease((t - .72) / .09))); void u; const tr = clamp((t - .28) / .2, 0, 1) * (1 - clamp((t - .9) / .5, 0, 1)); give.bend += 2.2 * tr * Math.sin(T * 33); give.headRoll = 1.6 * tr * Math.sin(T * 29);
      if (t >= this.end) { this.C = V.add(this.p, Q.rot(this.q, this.mid)); this.phase = 'hold'; this.t = 0; this.rel = [...this.q]; this.events.push('held'); }
    } else if (this.held && !this.fresh2) this.carry(dt, e);
    if (this.held) {
      const v = this.Cv, c = Math.cos(this.th), s = Math.sin(this.th), f = v[0] * s + v[2] * c, l = v[0] * c - v[2] * s, af = this.acc[0] * s + this.acc[2] * c, al = this.acc[0] * c - this.acc[2] * s, air = 1 - this.on, go = clamp(f / 34, -.3, 1); this.fast += (clamp(f / 30, 0, 1) * air - this.fast) * (1 - Math.exp(-3 * dt));
      lean = air * (46 * go + clamp(af * .35, -14, 12)) + this.on * clamp(af * .5, -5, 5); bank = air * clamp(l * 1.1 + al * .4, -24, 24); pitch = clamp(-af * .28 * B - v[1] * .35 * air + 5 * go * air, -12, 14) + air * 1.5 * (.5 + .5 * B) * wave(T + 3, .7, 1.3, 2.2); roll = clamp(-al * .45 * B - l * .35 * air, -20, 20) + (1.6 + 1.6 * air) * B * wave(T, .8, 1.5, 2.6); P = mixed(mixed(L_HANG, L_TRAIL, this.fast), L_STAND, this.on);
      const a = air; give.Lhip = a * 4 * wave(T, 1.1, 2.3, 3.7); give.Rhip = a * 4 * wave(T + 5, 1.3, 2.1, 3.9); give.Lknee = a * 5 * wave(T + 2, 1.2, 2.6, 4.1); give.Rknee = a * 6 * wave(T + 7, 1, 2.4, 3.5); give.bend += this.on * 1.5 * wave(T, 1.3, 2.9, 4.3);
      if (this.A > .001) { const A = this.A * this.on, d = this.side, y = Math.cos(this.g * 2 * Math.PI); give.pelvisYaw = -7 * A * y; give.twist = 7 * A * y; give.pelvisRoll = 3.6 * A * d; give.side = -4.6 * A * d; give.bend += 3 * A; lean += 3.5 * A; roll += 1.5 * A * B * d; pitch += .9 * A * B * Math.cos((this.g - .12) * 4 * Math.PI); }
      if (this.phase === 'cock') { const u = this.t / (.3 + .12 * this.big); P = mixed(P, L_COCK, ease(u * 1.6) * (this.on > .5 ? .8 : 1)); soft = .95; ext = .84; lean = -12 + 10 * go; push = -.3 * k; up = -.02; pitch = -9; let d = wrap(this.aim.yaw - this.th); if (u >= 1 && Math.abs(d) < .25) { this.phase = 'hurl'; this.t = 0; this.events.push('hurl'); this.kick({ bend: 380, pelvisPitch: 160, Lshrug: 80, Rshrug: 80, Rhip: -200 }); if (this.on > .5) this.stepTo(0, .42 * k, .15); } }
      if (this.phase === 'hurl') { P = L_HURL; soft = 1.3; ext = .985; lean = 20; push = (this.on > .5 ? .4 : .62) * k; up = .1; pitch = 6; if (this.t >= .15) this.release(); }
    }
    if (this.phase === 'gone') { const u = this.t; for (const s of SIDES) this.w[s] = 0; P = u < .16 ? L_HURL : u < .55 ? L_AFTER : this.on > .5 ? POSES.stand : POSES.hover; soft = u < .16 ? 1.1 : u < .55 ? .6 : .4; lean = u < .2 ? 26 : u < .6 ? 10 : 2; ext = .98; }
    const hz = this.phase === 'hurl' ? 5 : 1.7; this.lean.to(lean, this.phase === 'hurl' || this.phase === 'gone' && this.t < .2 ? 3 : 1.5, .85, dt); this.bank.to(bank, 1.3, .8, dt); this.ext.to(ext, this.phase === 'hurl' ? 5 : 2.2, .6, dt); this.pitch.to(pitch, .95 * (.55 + .45 * B), .5, dt); this.roll.to(roll, .8 * (.55 + .45 * B), .5, dt); this.push.to(push, hz, .9, dt); this.up.to(up, hz, .9, dt); this.dip.to(0, 2.2, .5, dt);
    this.joints(dt, P, soft, give);
    if (this.phase === 'air' && this.t >= MEET) { // palms on: it bumps up, his arms give and push back
      this.w = { L: 1, R: 1 }; this.phase = 'hold'; this.fresh2 = 1; this.t = 0; this.events.push('caught', 'held'); const f = Q.rot(this.q, [0, 0, 1]); this.th = Math.atan2(f[0], f[2]); this.rel = Q.mul(turnY(-this.th), this.q); this.C = V.add(this.p, Q.rot(this.q, this.mid)); this.Cv = V.add(this.sp, [0, 2.4 * B, 0]); this.ext.v = -1.6; this.pitch.v = -26 * B; this.roll.v = 18 * B; this.kick({ bend: 200, headPitch: 200, Lshrug: -140, Rshrug: -140, Lhip: 260, Rhip: 200, Lknee: 160, Rknee: 220 }); }
  }
  // It is his: where it goes, and whether he stands under it.
  carry(dt, e) {
    const k = this.k, B = this.B, was = [...this.Cv], stand = e.floor === undefined || e.floor === null ? null : e.floor + (this.reach || this.tall() - .912 * k) + .912 * k, d = e.drive || [0, 0, 0], flat = Math.hypot(d[0], d[2]); let want = [...d]; const near = stand !== null && this.C[1] < stand + .25 && !this.lifted;
    if (near && d[1] < .5) { const m = Math.min(1, 1.95 * k / (flat || 1)) * (.12 + .88 * Math.max(0, Math.cos((e.face ?? this.th) - this.th))); want = [d[0] * m, 0, d[2] * m]; } else if (stand !== null && this.C[1] > stand + .7) this.lifted = false; if (near && d[1] >= .5) this.lifted = true; if (stand === null) this.lifted = false;
    if (!near) want[1] += .34 * (.4 + .6 * B) * wave(this.time, 1.1, 1.9, 3.1); // it never hangs quite still
    const r = 1 - Math.exp(-(near ? 5 : 1.9 * (.5 + .5 * B)) * dt); for (const i of [0, 2]) this.Cv[i] += (want[i] - this.Cv[i]) * r; if (stand !== null && !this.lifted && want[1] < 0) want[1] = Math.max(want[1], -.7 - Math.max(0, this.C[1] - stand) * 1.6); this.Cv[1] += (want[1] - this.Cv[1]) * (1 - Math.exp(-3 * dt)); // coming down, the lower the slower
    if (stand !== null && !this.lifted && (near || this.C[1] < stand)) { const w = 1.5 * 6.2832; this.Cv[1] += (w * w * (stand - this.C[1]) - 1.3 * w * this.Cv[1]) * dt; } // his legs take it
    this.C = V.add(this.C, V.mul(this.Cv, dt)); const a = V.mul(sub(this.Cv, was), 1 / dt), l = 1 - Math.exp(-dt / .06); this.acc = this.acc.map((v, i) => v + (clamp(a[i], -60, 60) - v) * l); const on = stand !== null && !this.lifted ? ease(1 - (this.C[1] - stand - .02) / .42) : 0; this.on += (on - this.on) * (1 - Math.exp(-14 * dt));
    let turn = wrap((this.phase === 'cock' || this.phase === 'hurl' ? this.aim.yaw : e.face ?? this.th) - this.th); const most = (this.phase === 'cock' ? 5.5 : near ? 1.8 : 2.4) * (.45 + .55 * B); this.om = (this.om || 0) + (clamp(turn * 4, -most, most) - (this.om || 0)) * (1 - Math.exp(-8 * dt)); this.th += this.om * dt; this.rel = nlerp(this.rel, turnY(this.yaw0 ??= Math.atan2(Q.rot(this.rel, [0, 0, 1])[0], Q.rot(this.rel, [0, 0, 1])[2])), 1 - Math.exp(-2.6 * dt));
  }
  lies() { return Q.mul(turnY(this.th), Q.mul(Q.mul(Q.axis([1, 0, 0], this.pitch.x), Q.axis([0, 0, 1], this.roll.x)), this.rel)); }
  release() { this.phase = 'gone'; this.t = 0; this.events.push('thrown'); this.gave = this.bones; const f = this.Cv; this.slip = [f[0], Math.max(0, f[1]), f[2]]; this.kick({ Lelbow: -120, Relbow: -120, bend: 90 }); }
  stepTo(i, ahead, long) { const f = this.feet[i], c = Math.cos(this.th), s = Math.sin(this.th); f.a = [...f.p]; f.ya = f.yaw; f.b = [f.p[0] + s * ahead, f.p[1] + c * ahead]; f.yb = this.th + (i ? -13 : 13) * D; f.u = 0; f.long = long; }
  // where his feet are: planted, or on the way to the next spot
  // One foot after the other, both on the ground in between: the heel comes down first, the sole rolls over, the heel comes up
  // behind him and pushes. g: where in the two steps he is, 0 to 1 (his left heel comes down at 0). A: how much of a walk it is.
  walk(dt) {
    const k = this.k, c = Math.cos(this.th), s = Math.sin(this.th), h = this.hips, F = this.feet, gone = this.phase === 'gone', v = gone ? this.slip : this.Cv, go = Math.hypot(v[0], v[2]), calm = a => { this.A += (a - this.A) * (1 - Math.exp(-7 * dt)); };
    if (this.on < .4) { for (const f of F) { f.w += (0 - f.w) * (1 - Math.exp(-16 * dt)); f.heel *= Math.exp(-12 * dt); if (f.w < .02) f.new = 1; f.u = 1; f.lift = 0; } this.going = 0; calm(0); return; }
    const yawOf = i => this.th + (i ? -13 : 13) * D, spot = (i, lead) => { const x = (i ? -.145 : .145) * k, z = (i ? -.05 : .04) * k * (1 - this.A); return [h[0] + c * x + s * z + v[0] * lead, h[2] - s * x + c * z + v[2] * lead]; };
    F.forEach((f, i) => { if (f.new) { f.p = spot(i, 0); f.yaw = yawOf(i); f.new = 0; f.u = 1; f.heel = 0; } f.w += (1 - f.w) * (1 - Math.exp(-14 * dt)); });
    if (F[0].u < 1 || F[1].u < 1) { for (const f of F) if (f.u < 1) { f.u = Math.min(1, f.u + dt / f.long); const u = ease(f.u); f.p = [mix(f.a[0], f.b[0], u), mix(f.a[1], f.b[1], u)]; f.yaw = f.ya + wrap(f.yb - f.ya) * u; f.lift = f.u < 1 ? Math.sin(Math.PI * f.u) * .075 * k : 0; f.heel = 16 * Math.sin(Math.PI * f.u); } this.going = 0; calm(0); return; } // the one step into a throw
    const off = F.map((f, i) => { const g = spot(i, 0); return Math.hypot(g[0] - f.p[0], g[1] - f.p[1]) + Math.abs(wrap(yawOf(i) - f.yaw)) * .35; }), want = !(gone && this.t < .1) && (go > .15 || Math.max(...off) > (this.going ? .05 : .13) * k), behind = i => go > .15 ? -((F[i].p[0] - h[0]) * v[0] + (F[i].p[1] - h[2]) * v[2]) / go : off[i];
    if (!this.going && want) { this.going = 1; this.g = behind(0) >= behind(1) ? DUTY : DUTY - .5; for (const f of F) f.st = 1; }
    if (!this.going) { for (const f of F) { f.heel *= Math.exp(-14 * dt); f.lift = 0; } calm(0); return; }
    const hz = Math.max(1.05 - .5 * go / k, .74 + .24 * go / k) + .22 * Math.abs(this.om || 0); calm(clamp(go / (1.25 * k), .12, 1)); this.g += hz * dt; if (this.g >= 1) this.g -= 1; const A = this.A;
    for (const i of [0, 1]) {
      const f = F[i], ph = (this.g + i * .5) % 1;
      if (ph < DUTY) { if (!f.st) { f.st = 1; f.p = [...f.b]; f.yaw = f.yb; f.lift = 0; this.trod = 1; this.ext.v -= .5 * A; this.kick({ bend: 34 * A, headPitch: 40 * A }); } const u = ph / DUTY; f.heel = A * (-17 * (1 - smooth(0, .2, u)) + 34 * smooth(.58, 1, u)); continue; }
      if (f.st) { if (!want) { this.going = 0; return; } f.st = 0; f.a = [...f.p]; f.ya = f.yaw; f.h0 = f.heel; }
      const u = (ph - DUTY) / (1 - DUTY), e = u * u * (3 - 2 * u), top = 14 + 38 * A; f.b = spot(i, (1 - ph) / hz + DUTY / (2 * hz)); f.yb = yawOf(i); f.p = [mix(f.a[0], f.b[0], e), mix(f.a[1], f.b[1], e)]; f.yaw = f.ya + wrap(f.yb - f.ya) * e;
      f.lift = Math.sin(Math.PI * u) * (.05 + .035 * A) * k; f.heel = u < .3 ? mix(f.h0, top, smooth(0, .3, u)) : mix(top, -17 * A, smooth(.3, .96, u));
    }
  }
  // 1: his weight is on the left foot, -1: on the right one
  get side() { return Math.cos((this.g - DUTY / 2) * 2 * Math.PI); }
  // how the walk carries what he holds: over the foot he stands on, and down as the next one comes
  sway() { const k = this.k, A = this.A, x = .036 * k * A * this.side; return [Math.cos(this.th) * x, -k * A * (.024 + .012 * (1 - Math.cos((this.g - DUTY / 2) * 4 * Math.PI))), -Math.sin(this.th) * x]; }
  plans(t) { // the take's own steps
    this.feet.forEach((f, i) => { const P = this.plan[i]; let n = 0; while (n < P.length - 1 && t > P[n + 1][0] - .2) n++; const [at, x, z, yaw] = P[n]; if (this.o.wet) { f.w = 0; f.new = 1; return; } f.heel = 0; if (!n) { f.w = ease((t - at + .1) / .1); f.p = [x, z]; f.yaw = yaw * D; f.lift = 0; return; } const a = P[n - 1], u = ease((t - at + .2) / .2); f.w = 1; f.p = [mix(a[1], x, u), mix(a[2], z, u)]; f.yaw = mix(a[3], yaw, u) * D; f.lift = Math.sin(Math.PI * clamp((t - at + .2) / .2, 0, 1)) * .1 * this.k; f.heel = f.lift > 1e-3 ? 16 : 0; f.u = 1; });
  }
  // the body for this moment. Call it once a frame, after step().
  build(dt, e = {}) {
    const k = this.k, R = this.rig, L = R.arm + R.fore, t = this.t / this.T, taking = this.hk && !this.held && this.phase !== 'gone'; this.gap = this.trod = 0; let grips = {}, floor = e.floor ?? 0;
    if (taking) { const y = this.mk, ts = y.map(m => m[0]), at = i => curve(ts, y.map(m => m[i]), t), M = [0, at(1), at(2)]; this.q = Q.mul(Q.axis([1, 0, 0], at(3)), this.q0); const base = [this.o.at.top.o[0], this.o.at.under, this.o.at.top.o[2]]; if (this.o.how === 'car') { base[0] = (this.o.at.top.L.p[0] + this.o.at.top.R.p[0]) / 2; } this.p = t < ts[0] ? [...this.p0] : sub(V.add(M, [0, 0, 0]), Q.rot(this.q, base)); if (t >= ts[0]) { const m0 = sub([0, y[0][1], y[0][2]], Q.rot(this.q0, base)), w = 1 - ease((t - ts[0]) / .5); this.p = V.add(this.p, V.mul(sub(this.p0, m0), w)); } }
    else if (this.held) { this.q = this.lies(); const c = Math.cos(this.th), s = Math.sin(this.th), z = this.push.x; const G = V.add(V.add(this.C, this.sway()), [s * z, this.up.x + this.dip.x * .2, c * z]); this.p = sub(G, Q.rot(this.q, this.mid)); }
    const G = V.add(this.p, Q.rot(this.q, this.mid)); if (this.phase !== 'gone') for (const s of SIDES) { let g = this.grip('top', s); if (taking && this.o.how === 'car') { const u = ease((t - .56) / .25); if (u < 1) { const a = this.grip('low', s); g = { ...g, p: V.add(mixv(a.p, g.p, u), [0, -.1 * k * Math.sin(Math.PI * u), 0]), q: nlerp(a.q, g.q, u), curl: a.curl.map((v, i) => mix(v, g.curl[i], u)), thumb: a.thumb.map((v, i) => mix(v, g.thumb[i], u)), under: mix(a.under, g.under, u), pole: mixv([.7, -.8, .1], g.pole, u) }; } } if (taking && this.w[s] < 1) g = { ...g, p: V.add(g.p, V.mul(this.o.how === 'car' ? [0, -.06 * k, -.24 * k] : [0, -.2 * k, -.05 * k], 1 - this.w[s])) }; grips[s] = this.wrist(s, this.along(s, g)); }
    const up = heading(this.th, this.lean.x, this.bank.x), k0 = this.phase === 'air' ? ease(this.t / MEET * 1.05) : taking ? ease(t / .16) : 1; this.root = k0 < 1 ? nlerp(this.root0, up, k0) : up; const b = this.pose(), was = this.hips;
    if (taking) { const ts = this.hk.map(h => h[0]), i = t < ts[1] ? 1 : 0; let y = curve(ts, this.hk.map(h => h[1]), t), z = curve(ts, this.hk.map(h => h[2]), t); this.hips = [0, y + this.dip.x * .12, z]; if (t < ts[1]) { const h = ts[1] * this.T, u = clamp(this.t / h, 0, 1), u2 = u * u, u3 = u2 * u, to = [0, this.hk[1][1], this.hk[1][2]]; this.hips = [0, 1, 2].map(i => (2 * u3 - 3 * u2 + 1) * this.from.p[i] + (u3 - 2 * u2 + u) * h * this.from.v[i] + (3 * u2 - 2 * u3) * to[i]); } void i; this.plans(t);
      for (let n = 0; n < 4; n++) { let by = 0, d0 = null; for (const s of SIDES) { if (this.w[s] < .5) continue; const d = sub(grips[s].p, V.add(this.hips, this.shoulder(s, b))), l = len(d); if (l - .985 * L > by) { by = l - .985 * L; d0 = V.mul(d, 1 / l); } } if (by < 1e-4) break; this.hips = V.add(this.hips, V.mul(d0, by)); } }
    else if (this.phase === 'gone') { const e1 = Math.exp(-2.4 * dt); this.slip = this.slip.map(v => v * e1); if (this.on < .5) this.hips = V.add(this.hips, V.mul(this.slip, dt)); else { this.hips = V.add(this.hips, V.mul(this.slip, dt)); this.hips[1] += (floor + .93 * k - this.hips[1]) * (1 - Math.exp(-6 * dt)); } this.walk(dt); }
    else { // under it, the arms as long as they should be
      const U = Q.rot(this.root, [0, 1, 0]), sh = V.mul(V.add(this.shoulder('L', b), this.shoulder('R', b)), .5), far = SIDES.map(s => sub(sub(grips[s].p, G), sub(this.shoulder(s, b), sh))), want = L * clamp(this.ext.x, .55, .985); let z = want;
      for (let i = 0; i < 6; i++) { let f = 0, g = 0; for (const d of far) { const v = V.add(d, V.mul(U, z)), l = len(v); f += l / 2; g += V.dot(v, U) / l / 2; } z += clamp((want - f) / Math.max(.3, g), -.1, .1); } for (let i = 0; i < 5; i++) { let by = 0; for (const d of far) { const v = V.add(d, V.mul(U, z)), l = len(v); by = Math.max(by, (l - .985 * L) / Math.max(.3, V.dot(v, U) / l)); } if (by < 1e-4) break; z -= by; }
      const to = sub(sub(G, V.mul(U, z)), sh); if (this.phase === 'air') { const h = MEET, u = clamp(this.t / h, 0, 1), u2 = u * u, u3 = u2 * u; this.hips = [0, 1, 2].map(i => (2 * u3 - 3 * u2 + 1) * (this.from.p[i] + this.p[i]) + (u3 - 2 * u2 + u) * h * this.from.v[i] + (3 * u2 - 2 * u3) * to[i] + (u3 - u2) * h * (i === 1 ? 2.6 * k : 0)); }
      else { if (this.fresh) { this.slack = sub(this.hips, to); this.fresh = 0; } if (this.slack) { this.slack = V.mul(this.slack, Math.exp(-6 * dt)); if (len(this.slack) < 1e-4) this.slack = null; } this.hips = this.slack ? V.add(to, this.slack) : to; const rc = this.C[1] + this.sway()[1] - to[1]; this.reach = this.reach ? this.reach + (rc - this.reach) * (1 - Math.exp(-5 * dt)) : rc; this.walk(dt); } }
    if (dt > 0 && this.phase !== 'gone') this.slip = V.add(V.mul(this.slip, .7), V.mul(sub(this.hips, was), .3 / dt)); if (taking) this.fresh = 1;
    // legs that stand
    if (this.phase !== 'air') { const F = SIDES.map((s, i) => { const f = this.feet[i]; if (!(f.w > .001)) return null; const on = [f.p[0], floor + f.lift + R.ankle + R.ball[1], f.p[1]], flat = turnY(f.yaw), back = [0, -R.ankle, -.05 * k], hp = V.add(this.hips, this.hip(s, b)); let heel = f.heel, p; // up on the ball of the foot, or toes up on the heel
      for (let n = 0; ; n++) { const q = Q.mul(flat, Q.axis([1, 0, 0], heel)); p = heel >= 0 ? sub(on, Q.rot(q, R.ball)) : sub(V.add(sub(on, Q.rot(flat, R.ball)), Q.rot(flat, back)), Q.rot(q, back)); if (n >= 24 || heel < 0 || f.lift > 0 || taking || len(sub(p, hp)) <= (R.thigh + R.calf) * .985) break; heel += 1.5; } // out of reach: the heel comes up
      return { w: ease(f.w), yaw: f.yaw, heel, p }; });
      let room = this.held ? .02 : this.phase === 'gone' ? Math.max(0, this.hips[1] - floor - .76 * k) : 1; for (let i = 0; i < 3; i++) { let drop = 0; SIDES.forEach((s, j) => { const f = F[j]; if (!f || f.w < .98 || this.feet[j].lift > 0) return; const h = V.add(this.hips, this.hip(s, b)), d = len(sub(f.p, h)) - (R.thigh + R.calf) * .985; drop = Math.max(drop, d); }); if (drop < .001) break; const by = Math.min(drop * 1.1, .08, room); room -= by; this.hips[1] -= by; } SIDES.forEach((s, i) => { const f = F[i]; if (f) { if (len(sub(f.p, V.add(this.hips, this.hip(s, b)))) > (R.thigh + R.calf) * .985) { const h = V.add(this.hips, this.hip(s, b)), d = sub(f.p, h); f.p = V.add(h, V.mul(unit(d), (R.thigh + R.calf) * .985)); } this.leg(s, b, f, f.w, dt); } }); }
    if (this.phase !== 'gone') for (const s of SIDES) this.arm(s, b, grips[s], this.w[s], dt); else { for (const s of SIDES) { this.bow[s] = this.fore[s] = this.turned[s] = null; } if (this.gave && this.t < .2) this.loose(b, this.gave, ease(this.t / .2)); }
    this.bones = b; this.trail(dt); return b;
  }
}
