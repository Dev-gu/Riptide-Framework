// Riptide Motion: taking hold of something by its end, swinging it round and letting it go. No renderer and no game in here.
//
// The load is what everything is built on: where its end is, which way it points, how fast it goes round. The hands are on
// it to the millimetre, the arms pull the shoulders after them, and the body hangs between that and its own springs.
//
//  - Air: a body in the air with something for its hands to hold (and, if asked, ground for its feet).
//  - tailOf(): where two hands hold a vehicle's end, found by rays, so any shape will do.
//  - Swing: up to it, hands on, stopped in the air, wound up, round and round, and thrown.
import { NAMES, POSES, solve, Q, V } from './motion.js';
import { SPRING, RIG } from './fight.js';
import { two, legBones, ankled } from './body.js';
const D = Math.PI / 180, N = NAMES.length, IX = Object.fromEntries(NAMES.map((n, i) => [n, i])), SIDES = ['L', 'R'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = u => { u = clamp(u, 0, 1); return u * u * u * (u * (6 * u - 15) + 10); };
const len = v => Math.hypot(v[0], v[1], v[2]), unit = v => V.mul(v, 1 / (len(v) || 1)), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => mix(v, b[i] * s, t)), l = Math.hypot(...q); return q.map(v => v / l); };
const both = o => { const r = {}; for (const k in o) r['L' + k] = r['R' + k] = o[k]; return r; };
const arm = (s, raise, swing, elbow, elbowOut, palm, more = {}) => { const o = { raise, swing, elbow, elbowOut, palm, spread: 0, wrist: 0, fist: 1, shrug: 0, reach: 0, ...more }, r = {}; for (const k in o) r[s + k] = o[k]; return r; };
const frame = (x, p) => Q.cols(x, p, V.cross(x, p)), wave = (t, a, b, c) => Math.sin(t * a) * .5 + Math.sin(t * b + 1.7) * .3 + Math.sin(t * c + 4.1) * .2;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), turnY = a => Q.axis([0, 1, 0], a / D);
export const heading = (yaw, tilt, bank) => Q.mul(turnY(yaw), Q.mul(Q.axis([0, 0, 1], -bank), Q.axis([1, 0, 0], tilt)));
// one number on a spring
export class Spring { constructor(x = 0) { this.x = x; this.v = 0; } to(to, hz, z, dt) { const w = hz * 6.2832; this.v += (w * w * (to - this.x) - 2 * z * w * this.v) * dt; this.x += this.v * dt; return this.x; } }

// ---- a body in the air ----
export class Air {
  constructor(rig = RIG) { this.rig = rig; this.k = rig.h / .95; this.x = Float64Array.from(NAMES, n => POSES.hover[n] || 0); this.v = new Float64Array(N); this.root = [0, 0, 0, 1]; this.hips = [0, 0, 0]; this.time = 0; this.soft = .5; this.w = { L: 0, R: 0 }; this.bow = { L: null, R: null }; this.fore = { L: null, R: null }; this.kne = { L: null, R: null }; this.turned = { L: null, R: null }; this.lags = [0, 1, 2, 3].map(() => ({ q: null, r: [0, 0, 0], v: [0, 0, 0] })); this.bones = {}; this.gap = 0; }
  kick(o) { for (const n in o) this.v[IX[n]] += o[n]; }
  // the joints after a pose. give: what is added to it right now
  joints(dt, P, soft, give = {}) {
    this.time += dt; this.soft += (soft - this.soft) * (1 - Math.exp(-(soft > this.soft ? 30 : 9) * dt)); const S = this.x, U = this.v;
    for (let i = 0; i < N; i++) { const [hz, z] = SPRING[i], w = hz * 6.2832 * this.soft, n = NAMES[i]; U[i] += (w * w * ((P[n] || 0) + (give[n] || 0) - S[i]) - 2 * z * w * U[i]) * dt; S[i] += U[i] * dt; }
  }
  pose() { const b = solve(this.x), r = this.root; for (const n in b) b[n] = typeof b[n][0] === 'number' ? Q.mul(r, b[n]) : b[n].map(q => Q.mul(r, q)); return b; }
  // where a shoulder and a hip are, from the hips
  shoulder(s, b) { const R = this.rig, m = s === 'L' ? 1 : -1, M = v => [v[0] * m, v[1], v[2]]; let p = [0, 0, 0]; for (const [q, v] of [[b.Pelvis, R.spine0], [b.Spine0, R.spine1], [b.Spine1, R.spine2], [b.Spine2, M(R.clav)], [b[s + '_Clavicle'], M(R.upper)]]) p = V.add(p, Q.rot(q, v)); return p; }
  hip(s, b) { const h = this.rig.hip; return Q.rot(b.Pelvis, [h[0] * (s === 'L' ? 1 : -1), h[1], h[2]]); }
  hand(s, b) { const R = this.rig, m = s === 'L' ? 1 : -1; let p = V.add(this.hips, this.shoulder(s, b)); for (const [n, l] of [['_UpperArm', R.arm], ['_Forearm', R.fore], ['_Hand', R.fist]]) p = V.add(p, Q.rot(b[s + n], [m * l, 0, 0])); return p; }
  // a hand turns on what it lies on, palm where it was, as far as its wrist needs it to
  along(s, g) {
    const y = this.fore[s]; if (!y || g.tight) return g; const m = s === 'L' ? 1 : -1, n = Q.rot(g.q, [0, 1, 0]), x = Q.rot(g.q, [m, 0, 0]), f = sub(y, V.mul(n, V.dot(y, n))); if (len(f) < .15) return g; const u = unit(f), a = Math.atan2(V.dot(V.cross(x, u), n), V.dot(x, u)) / D, d = Math.sign(a) * clamp(Math.abs(a) - 22, 0, 60) * clamp((len(f) - .15) / .3, 0, 1); if (!d) return g;
    const r = Q.axis(n, d), c = .75 * this.rig.fist, palm = V.add(g.p, V.mul(x, c)); return { ...g, p: sub(palm, V.mul(Q.rot(r, x), c)), q: Q.mul(r, g.q) };
  }
  // the way round a forearm is turned stays the way it was, also past half a turn
  twist(s, a, dt) { const o = this.turned[s]; if (o !== null) { a = o + wrap(a - o); if (Math.abs(a) > 5) a = wrap(a); const most = 40 * dt; if (dt > 0) a = o + clamp(a - o, -most, most); } return this.turned[s] = a; }
  // An arm onto what its hand holds. g: { p: where the wrist is, q: how the hand is turned, curl, thumb }, w: how firmly
  arm(s, b, g, w, dt) {
    if (!(w > 0)) { this.bow[s] = null; this.fore[s] = null; this.turned[s] = null; return; }
    const R = this.rig, m = s === 'L' ? 1 : -1, sh = V.add(this.hips, this.shoulder(s, b)), chest = b.Spine2, pole = Q.rot(chest, g.pole ? [g.pole[0] * m, g.pole[1], g.pole[2]] : [m * .55, -1, -.25]), own = this.bow[s], bow = own ? V.add(own, V.mul(sub(pole, own), 1 - Math.exp(-dt / .05))) : pole, o = two(sh, g.p, R.arm, R.fore, bow); this.bow[s] = o.p;
    const rest = Q.conj(frame([m, 0, 0], [0, 0, -1])), c = V.cross(o.x, o.y), pa = len(c) > 1e-3 ? unit(V.cross(c, o.x)) : V.mul(o.p, -1), pb = len(c) > 1e-3 ? unit(V.cross(c, o.y)) : pa;
    const ua = Q.mul(frame(o.x, V.mul(pa, -1)), rest), f0 = Q.mul(frame(o.y, V.mul(pb, -1)), rest), tw = Q.mul(Q.conj(f0), g.q), a = this.twist(s, wrap(2 * Math.atan2(tw[0], tw[3])), dt), fa = Q.mul(f0, Q.axis([1, 0, 0], a * .6 / D));
    const was = [b[s + '_UpperArm'], b[s + '_Forearm'], b[s + '_Hand']]; b[s + '_UpperArm'] = nlerp(was[0], ua, w); b[s + '_Forearm'] = nlerp(was[1], fa, w); b[s + '_Hand'] = Q.mul(b[s + '_Forearm'], nlerp(Q.mul(Q.conj(was[1]), was[2]), Q.mul(Q.conj(fa), g.q), w));
    const h = b[s + '_Hand'], turn = Q.mul(h, Q.conj(was[2])); b[s + '_Fingers'] = b[s + '_Fingers'].map((q, i) => nlerp(Q.mul(turn, q), Q.mul(h, Q.axis([0, 0, -1], m * g.curl[i])), w)); b[s + '_Thumb'] = b[s + '_Thumb'].map((q, i) => nlerp(Q.mul(turn, q), Q.mul(h, Q.mul(Q.axis([1, 0, 0], m * (g.under || 4)), Q.axis([0, 1, 0], m * g.thumb[i]))), w));
    this.fore[s] = this.fore[s] ? unit(V.add(this.fore[s], V.mul(sub(o.y, this.fore[s]), 1 - Math.exp(-dt / .05)))) : o.y; if (w > .999) this.gap = Math.max(this.gap, o.short);
  }
  // A leg onto the ground. f: { p: the ankle, yaw, heel }, w
  leg(s, b, f, w, dt) {
    if (!(w > 0)) { this.kne[s] = null; return; } const R = this.rig, m = s === 'L' ? 1 : -1, hp = V.add(this.hips, this.hip(s, b)), toe = Q.rot(turnY(f.yaw), [m * .12, 0, 1]), o = two(hp, f.p, R.thigh, R.calf, V.add(toe, Q.rot(b.Pelvis, [m * .1, .1, .6]))), { thigh, calf } = legBones(o), foot = Q.mul(turnY(f.yaw), Q.axis([1, 0, 0], f.heel || 0));
    const c0 = b[s + '_Calf'], rel = Q.mul(Q.conj(c0), b[s + '_Foot']), tor = Q.mul(Q.conj(c0), b[s + '_Toe0']); b[s + '_Thigh'] = nlerp(b[s + '_Thigh'], thigh, w); const c = b[s + '_Calf'] = nlerp(c0, calf, w); b[s + '_Foot'] = Q.mul(c, nlerp(rel, ankled(Q.mul(Q.conj(calf), foot)), w)); b[s + '_Toe0'] = Q.mul(c, nlerp(tor, Q.mul(Q.conj(calf), f.heel < 0 ? foot : turnY(f.yaw)), w)); void dt;
  }
  // hands and forearms that hold nothing come after what swings them (fight.js has the same)
  trail(dt) {
    if (!(dt > 0)) return; const b = this.bones, n = Math.max(1, Math.ceil(dt * 240 - 1e-6)), h = dt / n;
    SIDES.forEach((s, i) => { const m = i ? -1 : 1, free = 1 - this.w[s];
      for (const [j, by, moved, late, hz, z, most] of [[i, '_UpperArm', ['_Forearm', '_Hand', '_Fingers', '_Thumb'], .014, 7, .5, .16], [i + 2, '_Forearm', ['_Hand', '_Fingers', '_Thumb'], .026, 6, .42, .38]]) {
        const l = this.lags[j], q = b[s + by]; let to = [0, 0, 0]; if (l.q) { let d = Q.mul(q, Q.conj(l.q)); if (d[3] < 0) d = d.map(v => -v); const x = Math.hypot(d[0], d[1], d[2]); if (x > 1e-9) to = [0, 1, 2].map(c => -d[c] / x * 2 * Math.atan2(x, d[3]) / dt * late); }
        l.q = [...q]; const c = Math.hypot(...to); if (c > most) to = V.mul(to, most / c); const w = hz * 6.2832; for (let k = 0; k < n; k++) for (const c of [0, 1, 2]) { l.v[c] += (w * w * (to[c] - l.r[c]) - 2 * z * w * l.v[c]) * h; l.r[c] += l.v[c] * h; }
        const along = Q.rot(b[s + moved[0]], [m, 0, 0]), r = V.add(l.r, V.mul(along, -V.dot(l.r, along))), x = Math.hypot(...r) * free; if (x < 1e-6) continue; const ax = V.mul(r, free / x); for (const k of moved) { const f = e => Q.mul(Q.axis(ax, x / D), e), e = b[s + k]; b[s + k] = typeof e[0] === 'number' ? f(e) : e.map(f); }
      } });
  }
}

// ---- where to hold a vehicle's end ----
// ray(from, to): { p, n } in the vehicle's own axes (x left, y up, z the nose), or null. box: [[least], [most]].
// Gives both wrists and how the hands are turned, or null. how: 'sides' (a tail boom, a tail cone, a jet pipe: a palm on
// either side) or 'under' (a bumper, a stern: fingers hooked under its edge).
const flatHand = (p, n, dir, m, rig, k) => { const d = unit(sub(dir, V.mul(n, V.dot(dir, n)))); return { p: V.add(p, V.add(V.mul(d, -.75 * rig.fist), V.mul(n, .03 * k))), q: Q.cols(V.mul(d, m), n, V.cross(V.mul(d, m), n)) }; };
export function tailOf(ray, box, rig = RIG) {
  const k = rig.h / .95, [lo, hi] = box, L = hi[2] - lo[2], X = Math.max(hi[0], -lo[0]) + .4; let best = null;
  const at = (y, z) => { const l = ray([X, y, z], [0, y, z]), r = ray([-X, y, z], [0, y, z]); return l && r && { l, r, w: l.p[0] - r.p[0], c: (l.p[0] + r.p[0]) / 2 }; };
  for (let z = lo[2] + .07; z < lo[2] + Math.min(.3 * L, 3.4); z += .11) for (let y = lo[1] + .06; y < hi[1]; y += .09) {
    const s = at(y, z); if (!s || s.w < .11 || s.w > .92 * k || s.l.n[0] < .5 || s.r.n[0] > -.5) continue; const up = at(y + .07, z), low = at(y - .07, z), on = at(y, z + .1); if (!on || !up && !low) continue;
    // nothing where his body will be, behind and below
    let shut = 0; for (const x of [0, .2, -.2]) for (const b of [.35, .62]) if (ray([x, y + .45, z - b * k], [x, y - 1.25 * k, z - b * k])) shut++;
    const cost = Math.abs(s.w - .4) * 1.4 + Math.max(0, .24 - s.w) * 3 + (z - lo[2]) * .4 + (up ? Math.abs(up.w - s.w) : .5) + (low ? Math.abs(low.w - s.w) : .5) + Math.abs(on.w - s.w) + (1 - s.l.n[0]) + (1 + s.r.n[0]) + shut * .9 + Math.abs(s.c) * 3; if (!best || cost < best.cost) best = { cost, z, y, ...s };
  }
  // what else is there: how far something above or below sticks out towards him, and how much room his legs have in front of him
  const got = (L_, R_, how) => { const o = V.mul(V.add(L_.p, R_.p), .5); let near = 0, room = .75; for (const x of [0, .12, -.12]) { for (const y of [.3, .5, .7, -.3, -.6, -.9]) { const h = ray([x, o[1] + y * k, lo[2] - 1.5], [x, o[1] + y * k, o[2] + .3]); if (h) near = Math.max(near, o[2] - h.p[2]); } for (const y of [-.42, -.6, -.85, -1.1, -1.35]) { const h = ray([x * 1.4, o[1] + y * k, lo[2] - 1.5], [x * 1.4, o[1] + y * k, o[2] + 1]); if (h) room = Math.min(room, Math.max(0, h.p[2] - o[2])); } } return { near, room: room / .75, apart: len(sub(L_.p, R_.p)), how, L: L_, R: R_, o, long: L, wide: hi[0] - lo[0], high: hi[1] - lo[1] }; };
  if (best && best.cost < 2.2) { const curl = best.w < .3 ? [24, 52, 40] : [12, 20, 16]; return got({ ...flatHand(best.l.p, best.l.n, [0, -.18, 1], 1, rig, k), curl, thumb: [14, 10, 4] }, { ...flatHand(best.r.p, best.r.n, [0, -.18, 1], -1, rig, k), curl, thumb: [14, 10, 4] }, 'sides'); }
  // the lower edge of the back
  const edge = x => { for (let y = lo[1] + .02; y < lo[1] + .75 * (hi[1] - lo[1]); y += .03) { const h = ray([x, y, lo[2] - .5], [x, y, lo[2] + .22 * L]); if (h && h.p[2] < lo[2] + .16 * L) { let e = h; for (let d = .03; d < .3; d += .03) { const u = ray([x, y + d, lo[2] - .5], [x, y + d, lo[2] + .22 * L]); if (u && u.p[2] < e.p[2] - .012) e = { p: [x, y, u.p[2]] }; } return [x, y, e.p[2]]; } } return null; };
  for (const x of [.27, .2, .34, .13]) { const l = edge(x * k), r = edge(-x * k); if (!l || !r || Math.abs(l[1] - r[1]) > .12) continue; const g = (p, m) => ({ ...flatHand([p[0], p[1], p[2] + .05], [0, -1, 0], [m * -.12, 0, 1], m, rig, k), curl: [28, 62, 44], thumb: [30, 8, 0], under: -20 }); return got(g(l, 1), g(r, -1), 'under'); }
  return null;
}

// ---- the swing ----
const legs = (Lh, Lk, Rh, Rk, more = {}) => ({ Lhip: Lh, Lknee: Lk, Rhip: Rh, Rknee: Rk, ...both({ out: 6, kneeOut: 7, point: 34 }), ...more });
const hold2 = both({ raise: 88, swing: 10, elbow: 24, elbowOut: 26, palm: 60, fist: .5, reach: 10, shrug: 2 });
export const REACHING = { bend: -14, headPitch: -34, ...both({ raise: 158, swing: 14, spread: -3, elbow: 16, elbowOut: 26, palm: 66, wrist: -16, fist: .06, reach: 16, shrug: 6 }), ...legs(-6, 12, 10, 40, both({ point: 56, out: 3 })) };
export const HANGING = { ...REACHING, headPitch: -14, bend: -4, Lraise: 100, Rraise: 100 };
// hands on: he digs in against it, sitting back, soles towards it
export const DIG = { pelvisPitch: -8, bend: 20, headPitch: -8, headYaw: 4, ...hold2, ...legs(66, 62, 44, 74, both({ out: 11, kneeOut: 12, point: 2 })) };
export const CARRY = { pelvisPitch: -2, bend: 7, headPitch: 2, headYaw: 5, ...hold2, ...legs(8, 18, 30, 60, both({ point: 36 })) };
export const WOUND = { pelvisPitch: 4, pelvisYaw: 12, bend: 16, twist: -20, side: 7, headPitch: -2, headYaw: 20, ...hold2, ...legs(38, 58, 22, 40, both({ out: 9, point: 20 })) };
export const ROUND = { pelvisPitch: -9, pelvisYaw: -4, bend: 5, twist: 5, side: -3, headPitch: 7, headYaw: -10, ...hold2, ...legs(30, 36, 6, 58, { Lout: 2, Rout: 13, ...both({ kneeOut: 6, point: 44 }) }) };
export const HEAVE = { pelvisPitch: -14, pelvisYaw: 12, bend: -12, twist: 22, side: -9, headPitch: 4, headYaw: 30, ...hold2, ...legs(20, 22, -10, 44, { Lout: 4, Rout: 12, ...both({ point: 52 }) }) };
export const LETGO = { pelvisPitch: 4, pelvisYaw: 14, bend: -4, twist: 34, side: -10, headPitch: -2, headYaw: -14, ...arm('L', 104, 88, 16, 20, 40, { fist: .1, shrug: 8, wrist: -12 }), ...arm('R', 100, -34, 22, 24, 56, { fist: .1, shrug: 8, reach: 26, wrist: -10 }), ...legs(24, 30, -12, 38, both({ point: 50, out: 8 })) };
export const BRACE = { pelvisPitch: 3, bend: 9, twist: -9, headPitch: -2, headYaw: 7, ...arm('L', 30, 66, 46, 22, 34, { spread: 14, fist: .5 }), ...arm('R', 42, 30, 58, 22, 40, { spread: 10, fist: .6 }), ...legs(14, 24, 38, 66, both({ out: 8, point: 30 })) };
export const HANDS_ON = .36; // s from the outstretched hands to holding it

export class Swing extends Air {
  // o: what the load is like. long: its length (m), drop: how far below his shoulders he holds it, sag: how far it hangs down (deg), feet: a person
  take(o, from) {
    this.o = { long: 5, drop: .12, sag: 13, near: 0, room: 1, apart: .3, ...o }; this.free = Math.min(.4 + .6 * this.o.room, clamp(1.25 - this.o.apart / this.k, .25, 1)) * (1 - .45 * Math.min(1, clamp((this.o.long - 12) / 20, 0, 1))); this.least = clamp((this.o.near + .17 * this.k) / (this.rig.arm + this.rig.fore), .5, .95); const s = clamp((this.o.long - 3) / 14, 0, 1.6); this.big = s; this.top = 6.2832 * 1.25 * Math.sqrt(4.5 / Math.max(2.4, this.o.long)); // free: how far he can turn against it
    this.x = Float64Array.from(from.x); this.v = Float64Array.from(from.v); this.root0 = from.root; this.root = [...from.root]; this.from = { p: from.hips, v: from.speed }; this.th = 0; this.om = 0; this.P = [0, 0, 0, 1];
    Object.assign(this, { phase: 'catch', t: 0, turns: 0, lean: new Spring(4), lead: new Spring(0), ext: new Spring(Math.max(.72, this.least)), bank: new Spring(0), sag: new Spring(0), yaw: new Spring(0), roll: new Spring(0), low: new Spring(this.o.drop), rise: new Spring(0), events: [], aim: null, want: false, heave: 0, wound: 0, flat: 0 /* 0 to 1: it stands on the ground, so he comes in flying flat behind it, his legs clear of the road */, moved: [0, 0, 0], slip: [0, 0, 0] }); return this;
  }
  // from a move that already has it in its hands: it hangs there, and he is where he is
  adopt(o, a, yaw = 0) {
    this.take(o, { x: a.x, v: a.v, root: a.root, hips: a.hips, speed: a.hv }); this.phase = 'hold'; this.th = yaw; this.w = { L: 1, R: 1 }; this.bow = { ...a.bow }; this.fore = { ...a.fore }; this.turned = { ...a.turned }; this.lags = a.lags; this.time = a.time; this.soft = a.soft; this.lean.x = o.lean || 0; this.ext.x = .9; this.sag.x = this.o.sag; this.slack = null; this.hips0 = [...a.hips]; return this;
  }
  static armed(x, w) { return Float64Array.from(x, (v, i) => /^[LR](raise|swing|spread|elbow|elbowOut|palm|wrist|fist|shrug|reach)$/.test(NAMES[i]) ? mix(v, REACHING[NAMES[i]] || 0, w) : v); } // the arms come forward for it before he is there
  spin() { if (this.phase !== 'hold') return false; this.phase = 'wind'; this.t = 0; this.wound = 0; this.th0 = this.th; return true; }
  // let go of it in that direction (yaw and how far up, both in the frame everything here is in), at the next right moment
  toss(yaw, up = 0) { if (this.phase === 'hold') this.spin(); this.aim = { yaw, up: clamp(up, -.7, .7) }; this.want = true; }
  // which way it points and how it lies: from its own axes to this frame
  load() { const w = this.phase === 'gone' ? this.last : null; return w || Q.mul(this.P, Q.mul(turnY(this.th + this.yaw.x * D), Q.mul(Q.axis([1, 0, 0], this.sag.x), Q.axis([0, 0, 1], this.roll.x)))); }
  dir() { return Q.rot(this.P, [Math.sin(this.th), 0, Math.cos(this.th)]); }
  step(dt, e = {}) { this.events = []; const n = Math.max(1, Math.ceil(dt * 240 - 1e-6)); for (let i = 0; i < n; i++) this.sub(dt / n, e); return this; }
  sub(dt, e) {
    this.t += dt; const t = this.t, T = this.time, B = 1 / (1 + .55 * this.big), acc = e.acc || [0, 0, 0], q = clamp(Math.abs(this.om) / this.top, 0, 1.4), heavy = this.big; let P = CARRY, soft = .5, lean = -7, lead = 0, ext = .86, bank = 0, sag = this.o.sag, roll = 0, low = this.o.drop, give = {};
    const br = Math.sin(T * 1.9); give = { bend: -br * 1.2, Lshrug: br * 1.3, Rshrug: br * 1.3, Lhip: 3 * wave(T, 1.1, 2.3, 3.7), Rhip: 3 * wave(T + 5, 1.3, 2.1, 3.9), Lknee: 4 * wave(T + 2, 1.2, 2.6, 4.1), Rknee: 5 * wave(T + 7, 1, 2.4, 3.5), headYaw: 5 * wave(T, .5, .9, 1.7) };
    if (this.phase === 'catch') { P = mixed(REACHING, HANGING, ease(t / HANDS_ON * 1.3) * (1 - .7 * this.flat)); soft = .8; lean = 4 + 62 * this.flat; ext = .7; sag = 0; }
    else if (this.phase === 'dig') { // it still wants to go: he is dragged after it, then it is dragged to a stop
      const u = clamp(t / 1.5, 0, 1); P = this.flat ? mixed(DIG, REACHING, .7 * this.flat) : DIG; soft = .62; lean = mix(-30, -16, u) + 92 * this.flat; ext = mix(.985, .9, ease(u)); sag = this.o.sag * ease(u); const f = 1 - u; give.bend += 5 * f * Math.sin(T * 31); give.Lknee += 7 * f * Math.sin(T * 27); give.Rknee += 6 * f * Math.sin(T * 29 + 1); give.headRoll = 3 * f * Math.sin(T * 25); if (t > (e.dig || 1.5)) { this.phase = 'hold'; this.t = 0; this.events.push('held'); }
    } else if (this.phase === 'hold') { lean += clamp(-acc[2] * .5, -14, 14); bank = clamp(acc[0] * .5, -14, 14); roll = 4 * wave(T, .9, 1.7, 2.9); low += .02 * wave(T, .8, 1.5, 2.6); }
    else if (this.phase === 'wind') { // away from where it will go, down into the hips
      const w = .4 + .12 * heavy, A = 40 * D * B, u = clamp(t / w, 0, 1); this.om = -A * Math.PI / 2 / w * Math.sin(Math.PI * u); P = WOUND; soft = .8; lean = -12; lead = -16; ext = .84; low += .1; bank = 5; roll = 9 * u; sag = this.o.sag * 1.15; if (u >= 1) { this.phase = 'round'; this.t = 0; this.events.push('swing'); this.kick({ twist: 60, headYaw: -120 }); }
    } else if (this.phase === 'round') {
      const go = this.top * (1 + .3 * this.heave), a = this.top / (.62 + .35 * heavy); this.om += clamp(go - this.om, -a, a * (.35 + .65 * ease(t / .3))) * dt * (go - this.om < 1 ? 5 : 1); soft = .72;
      // round after round: it pulls hardest at the low side; there he sits deeper into it
      const c = Math.sin(this.th - (this.high || 0)), k = Math.min(1, q); const h = this.heave * this.free; P = mixed(ROUND, HEAVE, ease(h)); lean = -13 - 25 * k + 8 * h + 3 * c * k; lead = mix(26, 15, k) * (.4 + .6 * this.free) + 9 * h; ext = mix(.93, .985, k); bank = -5 * k; low = mix(low, .05, k); roll = 16 * k * (this.o.feet ? 0 : 1); sag = this.o.sag / (1 + 9 * k * k);
      give.bend += 4 * c * k; give.Lknee += 7 * c * k; give.Rknee += 9 * Math.sin(this.th - 1) * k; give.Rhip += 5 * c * k; give.headPitch = 3 * c * k; give.side = 3 * Math.cos(this.th) * k;
      if (this.want) { const at = this.aim.yaw - Math.PI / 2, left = this.left(at); if (this.turns + (this.th - this.th0) / 6.2832 > .95 && q > .8 || this.heave > 0) { if (!this.heave && left < 1.35 * Math.PI && left > .75 * Math.PI) this.heave = 1e-3; if (this.heave) { this.heave = Math.min(1, this.heave + dt * this.top / 2.6); if (left < this.om * dt * 1.01 + 1e-4 || left > 1.8 * Math.PI) this.release(); } } }
    }
    if (this.phase === 'gone') { // he goes round after it, and stops facing where it went
      const d = this.after, u = this.t; this.th = this.end - d * Math.exp(-this.om0 * u / d); P = u < .3 ? LETGO : u < .85 ? BRACE : POSES.hover; soft = u < .3 ? .85 : u < .85 ? .5 : .36; lean = u < .3 ? -12 : u < .9 ? 7 : 2; lead = 0; bank = 14 * Math.exp(-u * 5); for (const s of SIDES) this.w[s] = 0; this.rise.to(0, .5, .8, dt);
      this.P = nlerp(this.P, [0, 0, 0, 1], 1 - Math.exp(-4 * dt));
    } else {
      this.th += this.om * (1 + .1 * Math.min(1, q) * Math.sin(this.th - (this.high || 0) + 1.2)) * dt; // the plane it goes round in: tilted, so that it is rising where it is let go
      const y = this.aim ? this.aim.yaw : this.face || 0, d = y - Math.PI / 2, up = this.phase === 'round' || this.phase === 'wind' ? (this.aim ? this.aim.up : 0) + 11 * D : 0; this.high = d; this.P = nlerp(this.P, Q.axis([Math.sin(d), 0, Math.cos(d)], up / D), 1 - Math.exp(-(this.phase === 'round' ? 2.6 : 1.5) * dt));
      const s = this.phase === 'dig' ? 1.15 : .75; this.sag.to(sag, s * (.6 + .4 * B) * (1 + q), .42, dt); this.yaw.to(this.phase === 'hold' || this.phase === 'dig' ? 3.4 * wave(T, 1.1, 2.3, 3.9) : 0, 1.1 * (.6 + .4 * B), .4, dt); this.roll.to(roll, .9, .55, dt);
    }
    if (this.phase !== 'gone' && this.phase !== 'catch') { const r = this.o.room; lean *= .55 + .45 * r; if (r < 1) { P = { ...P }; for (const s of SIDES) if (P[s + 'hip'] > 0) { P[s + 'hip'] *= .35 + .65 * r; P[s + 'knee'] *= .7 + .3 * r; } } } ext = Math.max(ext, this.least); // no room for his legs under it: he stays straighter
    this.low.to(low, 1.6, .85, dt); const f = this.phase === 'gone' ? 1.6 : 2.1; this.lean.to(lean, f, .78, dt); this.lead.to(lead, f, .8, dt); this.bank.to(bank, 1.5, .8, dt); this.ext.to(ext, this.phase === 'dig' ? 2.4 : 2, this.phase === 'dig' ? .5 : .8, dt); if (this.phase === 'catch') for (const s of SIDES) this.w[s] = ease((t - HANDS_ON + .13) / .12);
    this.joints(dt, P, soft, give); if (this.phase === 'catch' && t >= HANDS_ON) { this.phase = 'dig'; this.t = 0; this.w = { L: 1, R: 1 }; this.events.push('caught'); this.ext.v = -2.2 * clamp((this.ext.x - this.least) / .15, 0, 1); this.sag.v = -34 * B; this.yaw.v = 26 * B; this.roll.v = -30 * B; this.kick({ bend: 260, headPitch: 260, Lshrug: -160, Rshrug: -160, Lhip: 420, Rhip: 300, Lknee: 160, Rknee: 200 }); }
  }
  left(at) { let l = wrap(at - this.th); if (l < 0) l += 6.2832; return l; }
  release() {
    this.last = this.load(); this.outAt = this.dir(); const up = Q.rot(this.P, [0, 1, 0]); this.spun = V.mul(up, this.om); this.phase = 'gone'; this.t = 0; this.om0 = this.om; const face = this.aim.yaw; let d = wrap(face - this.th); while (d < .9) d += 6.2832; this.after = d; this.end = this.th + d; this.lead0 = this.lead.x; this.events.push('thrown'); this.want = false; this.kick({ Lraise: 160, Rraise: 200, Lelbow: -120, Relbow: -120, twist: 90, bend: -60, Rhip: -160 });
  }
  // The arms open out of the way they held it: what each joint is off its pose by, wears off.
  unfold(b) {
    const e = 1 - ease(this.t / .3), quick = 1 - ease(this.t / .13), up = { _UpperArm: () => 'Spine2', _Forearm: s => s + '_UpperArm', _Hand: s => s + '_Forearm' }, parts = SIDES.flatMap(s => Object.keys(up).map(n => [s + n, up[n](s)])), rel = o => parts.map(([n, p]) => Q.mul(Q.conj(o[p]), o[n])), bare = rel(b);
    if (!this.off) { const was = rel(this.held); this.off = bare.map((q, i) => { const d = Q.mul(Q.conj(q), was[i]); return d[3] < 0 ? d.map(v => -v) : d; }); } if (e <= 0) return;
    const hands = SIDES.map(s => Q.conj(b[s + '_Hand'])); parts.forEach(([n, p], i) => { const d = this.off[i], l = Math.hypot(d[0], d[1], d[2]), a = 2 * Math.atan2(l, d[3]) / D * (n.endsWith('_Hand') ? quick : e); b[n] = Q.mul(Q.mul(b[p], bare[i]), l < 1e-6 ? [0, 0, 0, 1] : Q.axis([d[0] / l, d[1] / l, d[2] / l], a)); });
    SIDES.forEach((s, i) => { const t = Q.mul(b[s + '_Hand'], hands[i]); for (const n of ['_Fingers', '_Thumb']) b[s + n] = b[s + n].map(q => Q.mul(t, q)); });
  }
  // G: where the middle of both wrists is. grips: { L, R } (wrists and hands), all in this frame. Puts the body behind them.
  build(G, grips, dt) {
    const yaw = this.th + this.lead.x * D; this.gap = 0; const up = Q.mul(this.P, heading(yaw, this.lean.x, this.bank.x)), R = this.rig, L = R.arm + R.fore, F = Q.mul(this.P, turnY(this.th)), Z = Q.rot(F, [0, 0, 1]), Y = Q.rot(F, [0, 1, 0]);
    const k0 = this.phase === 'catch' ? ease(this.t / HANDS_ON * 1.04) : 1; this.root = k0 < 1 ? nlerp(this.root0, up, k0) : up; const b = this.pose();
    if (this.phase === 'gone') { // carried on by what is left of the swing
      const e = Math.exp(-2.6 * dt); this.slip = this.slip.map(v => v * e); this.hips = V.add(this.hips, V.mul(this.slip, dt));
      this.unfold(b); }
    else {
      const sh = V.mul(V.add(this.shoulder('L', b), this.shoulder('R', b)), .5), spread = SIDES.map(s => { const d = sub(sub(grips[s].p, G), sub(this.shoulder(s, b), sh)); return d; }), low = this.low.x * this.k; let z = L * this.ext.x; // the shoulders so far behind the hands that the arms are as long as they should be
      for (let i = 0; i < 6; i++) { let f = 0, g = 0; for (const d of spread) { const v = V.add(d, V.add(V.mul(Z, z), V.mul(Y, -low))), l = len(v); f += l / 2; g += V.dot(v, Z) / l / 2; } z += clamp((L * clamp(this.ext.x, .4, .992) - f) / Math.max(.3, g), -.1, .1); }
      for (let i = 0; i < 5; i++) { let by = 0; for (const d of spread) { const v = V.add(d, V.add(V.mul(Z, z), V.mul(Y, -low))), l = len(v); by = Math.max(by, (l - .985 * L) / Math.max(.3, V.dot(v, Z) / l)); } if (by < 1e-4) break; z -= by; } // neither of them longer than it is
      const to = sub(V.add(G, V.add(V.mul(Z, -z), V.mul(Y, low))), sh); const was = this.hips; if (this.phase === 'catch') { const u = clamp(this.t / HANDS_ON, 0, 1), h = HANDS_ON, u2 = u * u, u3 = u2 * u, v1 = V.mul(Z, 1.7 * this.k), p0 = V.add(this.from.p, G); this.hips = [0, 1, 2].map(i => (2 * u3 - 3 * u2 + 1) * p0[i] + (u3 - 2 * u2 + u) * h * this.from.v[i] + (3 * u2 - 2 * u3) * to[i] + (u3 - u2) * h * v1[i]); } else { if (this.hips0) { this.slack = sub(this.hips0, to); this.hips0 = null; } if (this.slack) { this.slack = V.mul(this.slack, Math.exp(-7 * dt)); if (len(this.slack) < 1e-4) this.slack = null; } this.hips = this.slack ? V.add(to, this.slack) : to; }
      if (dt > 0) this.slip = V.add(V.mul(this.slip, .7), V.mul(sub(this.hips, was), .3 / dt));
    }
    if (this.phase !== 'gone') { for (const s of SIDES) this.arm(s, b, this.along(s, grips[s]), ease(this.w[s]), dt); this.held = b; this.off = null; } this.bones = b; this.trail(dt); return b;
  }
}
export const mixed = (a, b, t) => { if (t <= 0) return a; if (t >= 1) return b; const o = {}; for (const n of NAMES) { const v = mix(a[n] || 0, b[n] || 0, t); if (v) o[n] = v; } return o; };
