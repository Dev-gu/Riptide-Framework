// Flight animation core. No renderer and no game in here: numbers in, bone turns out.
// The same maths is meant to run inside Riptide (flightpose.cpp takes one world turn per bone, from a T-pose).
//
// Space: Y up, the body faces +Z, its left hand is +X. All angles are degrees.
// A pose is joint angles a real body has (raise, swing, elbow bend...), never raw bone rotations, so any mix of two
// poses is still a body that could exist. Every angle is then followed by its own spring: chest and head lead, hands
// and feet arrive late.

const D = Math.PI / 180;
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
};
export const Q = {
  axis(v, deg) { const h = deg * D / 2, s = Math.sin(h); return [v[0] * s, v[1] * s, v[2] * s, Math.cos(h)]; },
  mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  rot(q, v) { const u = [q[0], q[1], q[2]], t = V.mul(V.cross(u, v), 2); return V.add(V.add(v, V.mul(t, q[3])), V.cross(u, t)); },
  // the turn whose columns are three right-angled unit vectors
  cols(x, y, z) {
    const tr = x[0] + y[1] + z[2]; let q, s;
    if (tr > 0) { s = Math.sqrt(tr + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
    else if (x[0] > y[1] && x[0] > z[2]) { s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
    else if (y[1] > z[2]) { s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
    else { s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
    return q;
  },
  conj: a => [-a[0], -a[1], -a[2], a[3]],
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// ---- the joints ---------------------------------------------------------------------------------------------------
// [spring speed in Hz, damping (1 = no overshoot)]
const TRUNK = [1.9, 0.95], HEAD = [2.3, 1], SHOULDER = [1.55, 0.82], ELBOW = [1.3, 0.78], WRIST = [1.15, 0.7], HIP = [1.25, 0.85], KNEE = [1.05, 0.8], ANKLE = [1.0, 0.85];
const JOINTS = {
  pelvisPitch: TRUNK, pelvisRoll: TRUNK, pelvisYaw: TRUNK, bend: TRUNK, side: TRUNK, twist: TRUNK, headPitch: HEAD, headYaw: HEAD, headRoll: HEAD,
};
const ARM = { raise: SHOULDER, swing: SHOULDER, elbowOut: SHOULDER, shrug: SHOULDER, reach: SHOULDER, elbow: ELBOW, palm: WRIST, wrist: WRIST, fist: ELBOW };
const LEG = { hip: HIP, out: HIP, kneeOut: HIP, knee: KNEE, point: ANKLE, flat: ANKLE };
for (const s of ['L', 'R']) {
  for (const k in ARM) JOINTS[s + k] = ARM[k];
  for (const k in LEG) JOINTS[s + k] = LEG[k];
}
export const NAMES = Object.keys(JOINTS);
const N = NAMES.length, IX = Object.fromEntries(NAMES.map((n, i) => [n, i]));

// ---- the poses ----------------------------------------------------------------------------------------------------
// raise: 0 arm hangs, 90 level, 180 overhead. swing: 0 to the front, 90 to the side, negative raise swings the arm behind the body, past the hip.
// hip: + thigh forward. knee: + bent. point: + toes pointed. bend / headPitch: + forward, - back. fist: 0 open, 1 closed.
const both = o => { const r = {}; for (const k in o) r['L' + k] = r['R' + k] = o[k]; return r; };
export const POSES = {
  stand: { ...both({ raise: 9, swing: 78, elbow: 14, elbowOut: 8, palm: 12, fist: .32, out: 4, knee: 4, hip: 2, flat: 1, kneeOut: 6 }), bend: -1, headPitch: 1 },
  hover: { pelvisPitch: 2, bend: -5, headPitch: 6,
    Lraise: 21, Lswing: 78, Lelbow: 26, LelbowOut: 14, Lpalm: 22, Lwrist: 6, Lfist: .28, Rraise: 18, Rswing: 70, Relbow: 34, RelbowOut: 14, Rpalm: 24, Rwrist: 8, Rfist: .34,
    Lhip: 3, Lout: 4, LkneeOut: 6, Lknee: 13, Lpoint: 34, Rhip: 27, Rout: 5, RkneeOut: 8, Rknee: 54, Rpoint: 38 },
  cruise: { pelvisPitch: 3, bend: -9, headPitch: -2,
    Lraise: -25, Lswing: -34, Lelbow: 20, LelbowOut: 10, Lpalm: 34, Lwrist: 6, Lfist: .4, Rraise: -21, Rswing: -38, Relbow: 26, RelbowOut: 10, Rpalm: 34, Rwrist: 8, Rfist: .45,
    Lhip: -11, Lout: 3, LkneeOut: 4, Lknee: 7, Lpoint: 50, Rhip: 4, Rout: 4, RkneeOut: 6, Rknee: 34, Rpoint: 48 },
  back: { pelvisPitch: -2, bend: 7, headPitch: 6,
    Lraise: 34, Lswing: 42, Lelbow: 30, LelbowOut: 22, Lpalm: 40, Lfist: .2, Rraise: 30, Rswing: 38, Relbow: 36, RelbowOut: 22, Rpalm: 40, Rfist: .25,
    Lhip: 18, Lout: 5, LkneeOut: 6, Lknee: 20, Lpoint: 28, Rhip: 36, Rout: 6, RkneeOut: 8, Rknee: 50, Rpoint: 30 },
  rise: { bend: -9, headPitch: -20,
    Lraise: 13, Lswing: 72, Lelbow: 14, LelbowOut: 8, Lpalm: 30, Lfist: .55, Rraise: 12, Rswing: 68, Relbow: 18, RelbowOut: 8, Rpalm: 30, Rfist: .6,
    Lhip: -4, Lout: 2, LkneeOut: 3, Lknee: 6, Lpoint: 58, Rhip: 14, Rout: 3, RkneeOut: 4, Rknee: 34, Rpoint: 54 },
  sink: { pelvisPitch: 3, bend: 3, headPitch: 20,
    Lraise: 44, Lswing: 84, Lelbow: 28, LelbowOut: 24, Lpalm: 40, Lwrist: -14, Lfist: .15, Rraise: 38, Rswing: 78, Relbow: 34, RelbowOut: 24, Rpalm: 40, Rwrist: -14, Rfist: .18,
    Lhip: 10, Lout: 6, LkneeOut: 8, Lknee: 24, Lpoint: 18, Rhip: 27, Rout: 7, RkneeOut: 9, Rknee: 48, Rpoint: 22 },
  fist: { bend: -9, side: 7, twist: 5, headPitch: -52, headRoll: 3,
    Rraise: 168, Rswing: 24, Relbow: 8, RelbowOut: 16, Rpalm: 62, Rshrug: 9, Rreach: 5, Rfist: 1, Lraise: -15, Lswing: -38, Lelbow: 20, LelbowOut: 10, Lpalm: 40, Lwrist: 8, Lfist: .8, Lshrug: -5,
    Lhip: -3, Lout: 2, LkneeOut: 3, Lknee: 3, Lpoint: 62, Rhip: 8, Rout: 2, RkneeOut: 4, Rknee: 25, Rpoint: 60 },
  fists: { bend: -8, headPitch: -50,
    ...both({ raise: 169, swing: 16, elbow: 7, elbowOut: 14, palm: 58, shrug: 8, reach: 6, fist: 1, out: 1, kneeOut: 2, point: 64 }), Lhip: -3, Lknee: 2, Rhip: 1, Rknee: 8 },
  dive: { bend: -11, headPitch: -36,
    ...both({ raise: -21, swing: -28, elbow: 9, elbowOut: 6, palm: 62, wrist: -6, shrug: -6, reach: -8, fist: .5, out: 1, kneeOut: 2, point: 64 }), Lhip: -6, Lknee: 4, Rhip: -1, Rknee: 15 },
  brake: { pelvisPitch: -6, bend: 10, headPitch: 10,
    Lraise: 66, Lswing: 66, Lelbow: 32, LelbowOut: 30, Lpalm: 62, Lwrist: -28, Lfist: .1, Rraise: 58, Rswing: 58, Relbow: 40, RelbowOut: 30, Rpalm: 62, Rwrist: -28, Rfist: .12,
    Lhip: 22, Lout: 7, LkneeOut: 8, Lknee: 26, Lpoint: 14, Rhip: 46, Rout: 8, RkneeOut: 10, Rknee: 62, Rpoint: 18 },
  coil: { pelvisPitch: 8, bend: 16, headPitch: -4,
    Rraise: -42, Rswing: -30, Relbow: 92, RelbowOut: 14, Rpalm: 30, Rfist: 1, Lraise: 34, Lswing: 40, Lelbow: 62, LelbowOut: 20, Lpalm: 40, Lfist: .8,
    Lhip: 34, Lout: 4, LkneeOut: 6, Lknee: 62, Lpoint: 24, Rhip: 50, Rout: 5, RkneeOut: 6, Rknee: 84, Rpoint: 28 },
  crouch: { pelvisPitch: 34, bend: 24, headPitch: -34,
    Rraise: -46, Rswing: -22, Relbow: 34, RelbowOut: 10, Rpalm: 20, Rfist: 1, Lraise: -42, Lswing: -28, Lelbow: 30, LelbowOut: 10, Lpalm: 20, Lfist: .9,
    ...{ Lhip: 98, Lout: 10, LkneeOut: 10, Lknee: 104, Lflat: 1, Rhip: 86, Rout: 9, RkneeOut: 10, Rknee: 108, Rflat: 1 } },
  launch: { bend: -14, side: 5, headPitch: -26,
    Rraise: 170, Rswing: 26, Relbow: 7, RelbowOut: 12, Rpalm: 40, Rshrug: 9, Rfist: 1, Lraise: -16, Lswing: -52, Lelbow: 22, LelbowOut: 8, Lpalm: 30, Lfist: .9,
    Lhip: 58, Lout: 3, LkneeOut: 5, Lknee: 92, Lpoint: 44, Rhip: -7, Rout: 2, RkneeOut: 3, Rknee: 3, Rpoint: 62 },
  reachDown: { pelvisPitch: 2, bend: 4, headPitch: 24,
    ...both({ raise: 40, swing: 92, elbow: 30, elbowOut: 22, palm: 36, wrist: -12, fist: .2, out: 5, kneeOut: 7, point: 22 }), Lhip: 14, Lknee: 20, Rhip: 20, Rknee: 30 },
  touch: { pelvisPitch: 14, bend: 13, headPitch: 4,
    ...both({ raise: 32, swing: 84, elbow: 34, elbowOut: 22, palm: 34, fist: .3, out: 6, kneeOut: 9, flat: 1 }), Lhip: 52, Lknee: 62, Rhip: 44, Rknee: 66 },
  hero: { pelvisPitch: 40, bend: 42, side: -14, twist: 10, headPitch: 0,
    Rraise: 78, Rswing: 14, Relbow: 5, RelbowOut: 14, Rpalm: 60, Rfist: 1, Rreach: 12, Rshrug: -8, Lraise: 78, Lswing: 138, Lelbow: 18, LelbowOut: 10, Lpalm: 50, Lfist: .35,
    Lhip: 138, Lout: 12, LkneeOut: 14, Lknee: 110, Lflat: 1, Rhip: 78, Rout: 16, RkneeOut: 16, Rknee: 128, Rpoint: -30 },
};
POSES.heroLook = { ...POSES.hero, bend: 38, headPitch: -46 };
// the mirror image of a pose: left and right swap, turns to the side flip
const mirror = p => { const o = {}; for (const k in p) { const m = /^([LR])([a-z]\w*)$/.exec(k); if (m) o[(m[1] === 'L' ? 'R' : 'L') + m[2]] = p[k]; else o[k] = ['side', 'twist', 'headRoll', 'headYaw', 'pelvisRoll', 'pelvisYaw'].includes(k) ? -p[k] : p[k]; } return o; };
POSES.fistLeft = mirror(POSES.fist);
// what can be tuned without touching a pose: 1 = as designed
export const TUNE = { snap: 1, loose: 1, hover: 1, wind: 1, lean: 1, boost: 'right' };
const BOOSTS = { right: 'fist', left: 'fistLeft', both: 'fists', back: 'dive' };
const table = {};
for (const k in POSES) { const v = table[k] = new Float64Array(N); for (const j in POSES[k]) { if (!(j in IX)) throw Error(k + '.' + j); v[IX[j]] = POSES[k][j]; } }

// ---- moves that play once (take-off, landings, the wind-up before a boost) -------------------------------------------
// [until second, pose, how much of it, how much quicker the springs are]
export const ACTS = {
  takeoff: [[.36, 'crouch', 1, 2.1], [.95, 'launch', 1, 1.45], [1.7, null, 0, .75]],
  burst: [[.17, 'coil', .85, 2.8], [.5, null, 0, 1.7]],
  soft: [[.26, 'touch', 1, 2.2], [.95, 'stand', 1, 1]],
  hero: [[.62, 'hero', 1, 3.8], [1.4, 'heroLook', 1, 1.1], [2.9, 'stand', 1, .5]],
};

const BONES = ['Pelvis', 'Spine0', 'Spine1', 'Spine2', 'Neck0', 'Head'];
for (const s of ['L', 'R']) BONES.push(s + '_Clavicle', s + '_UpperArm', s + '_Forearm', s + '_Hand', s + '_Thigh', s + '_Calf', s + '_Foot', s + '_Toe0');
export { BONES };

// one arm or leg segment: the turn from its T-pose direction (x0, bending away from p0) to direction x, away from p
const frame = (x, p) => Q.cols(x, p, V.cross(x, p));

// joint angles -> one world turn per bone (body upright; the lean of the whole body is separate)
export function solve(j, out = {}) {
  const g = k => j[IX[k]];
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], NZ = [0, 0, -1];
  const eul = (pitch, yaw, side) => Q.mul(Q.axis(Y, yaw), Q.mul(Q.axis(NZ, side), Q.axis(X, pitch)));
  const pelvis = out.Pelvis = eul(g('pelvisPitch'), g('pelvisYaw'), g('pelvisRoll'));
  const part = f => eul(g('bend') * f, g('twist') * f, g('side') * f);
  out.Spine0 = Q.mul(pelvis, part(.28)); out.Spine1 = Q.mul(out.Spine0, part(.36)); const chest = out.Spine2 = Q.mul(out.Spine1, part(.36));
  out.Neck0 = Q.mul(chest, eul(g('headPitch') * .42, g('headYaw') * .4, g('headRoll') * .4));
  out.Head = Q.mul(chest, eul(g('headPitch'), g('headYaw'), g('headRoll')));
  for (const s of ['L', 'R']) {
    const m = s === 'L' ? 1 : -1, a = k => g(s + k), mir = v => [v[0] * m, v[1], v[2]];
    // arm
    const raise = a('raise'), e = raise * D, w = a('swing') * D;
    const h = [Math.sin(w), 0, Math.cos(w)], up = [Math.sin(e) * h[0], -Math.cos(e), Math.sin(e) * h[2]];
    const ax = V.cross([0, -1, 0], h);
    let pole = Q.rot(Q.axis(ax, raise), NZ);
    // near overhead the elbow is steered from the top instead, so an arm swinging up never spins about itself
    const top = smooth(70, 145, raise);
    if (top > 0) {
      const t0 = 35 * D, a0 = V.cross([0, -1, 0], [Math.sin(t0), 0, Math.cos(t0)]), pt = Q.rot(Q.axis(a0, 180), NZ);
      const c = V.cross(Y, up), l = Math.hypot(...c), p2 = l > 1e-5 ? Q.rot(Q.axis(V.mul(c, 1 / l), 180 - raise), pt) : pt;
      pole = V.add(V.mul(pole, 1 - top), V.mul(p2, top)); pole = V.add(pole, V.mul(up, -V.dot(pole, up))); pole = V.mul(pole, 1 / (Math.hypot(...pole) || 1));
    }
    pole = Q.rot(Q.axis(up, a('elbowOut')), pole);
    const b = Math.max(a('elbow'), 2) * D, fore = V.add(V.mul(up, Math.cos(b)), V.mul(pole, -Math.sin(b))), pole2 = V.add(V.mul(pole, Math.cos(b)), V.mul(up, Math.sin(b)));
    const rest = Q.conj(frame([m, 0, 0], NZ));
    const shrug = a('shrug') + Math.max(0, raise - 55) * .2;       // the shoulder blade follows a raised arm
    out[s + '_Clavicle'] = Q.mul(chest, Q.mul(Q.axis(Z, m * shrug), Q.axis(Y, -m * a('reach'))));
    out[s + '_UpperArm'] = Q.mul(chest, Q.mul(frame(mir(up), mir(pole)), rest));
    const F = mir(fore), P = mir(pole2), palm = a('palm');
    const tw = k => Q.mul(chest, Q.mul(Q.axis(F, m * palm * k), Q.mul(frame(F, P), rest)));
    out[s + '_Forearm'] = tw(.5);
    const hand = out[s + '_Hand'] = Q.mul(tw(1), Q.axis(NZ, m * a('wrist')));
    const c = clamp(a('fist'), 0, 1), fold = [mix(10, 78, c), mix(22, 170, c), mix(30, 225, c)];
    const thumb = [mix(4, 26, c), mix(8, 52, c), mix(12, 84, c)];
    out[s + '_Fingers'] = fold.map(d => Q.mul(hand, Q.axis(NZ, m * d)));
    out[s + '_Thumb'] = thumb.map(d => Q.mul(hand, Q.mul(Q.axis([m, 0, 0], m * d * .5), Q.axis([0, 1, 0], m * d))));
    // leg
    const hip = a('hip'), o = a('out') * D, hh = hip * D;
    const thigh = [Math.sin(o), -Math.cos(o) * Math.cos(hh), Math.cos(o) * Math.sin(hh)];
    let kp = Q.rot(Q.axis(thigh, -a('kneeOut')), [0, Math.sin(hh), Math.cos(hh)]);
    const k = Math.max(a('knee'), 1), kr = k * D;
    const calf = V.add(V.mul(thigh, Math.cos(kr)), V.mul(kp, -Math.sin(kr))), kp2 = V.add(V.mul(kp, Math.cos(kr)), V.mul(thigh, Math.sin(kr)));
    const lrest = Q.conj(frame([0, -1, 0], Z));
    out[s + '_Thigh'] = Q.mul(pelvis, Q.mul(frame(mir(thigh), mir(kp)), lrest));
    const cq = out[s + '_Calf'] = Q.mul(pelvis, Q.mul(frame(mir(calf), mir(kp2)), lrest));
    const flat = a('flat'), level = -(k - hip + g('pelvisPitch'));  // standing: the sole stays level with the ground
    const pt = mix(a('point'), level, flat);
    out[s + '_Foot'] = Q.mul(cq, Q.axis(X, pt));
    out[s + '_Toe0'] = Q.mul(cq, Q.axis(X, pt * (1 - flat) + level * flat + (1 - flat) * (pt > 0 ? pt * .2 : pt * 1.6)));
  }
  return out;
}

const wave = (t, a, b, c) => Math.sin(t * a) * .5 + Math.sin(t * b + 1.7) * .3 + Math.sin(t * c + 4.1) * .2;  // never quite repeats

export class Flyer {
  constructor() {
    this.x = Float64Array.from(table.stand); this.v = new Float64Array(N); this.want = new Float64Array(N); this.goal = Float64Array.from(table.stand);
    this.lean = { tilt: 0, bank: 0, tv: 0, bv: 0 }; this.act = null; this.actT = 0; this.t = 0; this.tune = { ...TUNE }; this.quick = 1; this.brake = 0; this.fast = 0; this.sway = 0;
  }
  play(name) { this.act = ACTS[name]; this.actT = 0; }
  // s: { ground, near: 0..1 how close the ground is under a falling body, vel: [left, up, forward] in m/s, acc: same in m/s2, turn: deg/s (+ left), boost: 0..4 }
  step(dt, s) {
    for (let n = Math.max(1, Math.ceil(dt * 240 - 1e-6)), i = 0; i < n; i++) this.sub(dt / n, s);
    return this;
  }
  sub(dt, s) {
    const t = this.t += dt, [vx, vy, vz] = s.vel, [ax, ay, az] = s.acc, w = this.want, speed = Math.hypot(vx, vy, vz);
    const ease = (k, to, r) => this[k] += (to - this[k]) * (1 - Math.exp(-r * dt));
    const add = (name, k) => { if (k > 1e-4 || k < -1e-4) { const p = table[name]; for (let i = 0; i < N; i++) w[i] += p[i] * k; } };
    // --- which poses, and how much of each: only from how the body really moves
    const fast = ease('fast', s.ground || !s.boost ? 0 : smooth(14, 34, speed) * (1 - (s.near || 0)), 7);
    const climb = Math.atan2(vy, Math.hypot(vx, vz)) / D;
    const dive = fast * smooth(-24, -52, climb), two = smooth(1.5, 2.6, s.boost) * (1 - smooth(-24, -52, climb));
    const brake = ease('brake', s.ground ? 0 : (1 - fast * .6) * smooth(9, 34, -(az * Math.sign(vz || 1)) * (Math.abs(vz) > 2 ? 1 : 0)), 8);
    const slow = 1 - fast, f = clamp(vz / 13, -1, 1), u = clamp(vy / 9, -1, 1);
    const fw = Math.max(0, f), bw = Math.max(0, -f), ri = Math.max(0, u) * (1 - fw * .6), si = Math.max(0, -u) * (1 - fw * .6);
    w.fill(0);
    if (s.ground) add('stand', 1);
    else {
      const used = Math.max(1, fw + bw + ri + si), h = Math.max(0, 1 - fw - bw - ri - si), k = slow * (1 - brake);
      add('hover', k * h); add('cruise', k * fw / used); add('back', k * bw / used); add('rise', k * ri / used); add('sink', k * si / used);
      add('brake', slow * brake);
      add('dive', dive); add('fists', (fast - dive) * two); add(BOOSTS[this.tune.boost] || 'fist', (fast - dive) * (1 - two));
    }
    if (!s.ground && s.near) { const p = table.reachDown; for (let i = 0; i < N; i++) w[i] = mix(w[i], p[i], s.near); }
    // --- a move that plays once takes over, then hands back
    let quick = 1;
    if (this.act) {
      this.actT += dt;
      const st = this.act.find(k => this.actT < k[0]);
      if (st) { if (st[1]) { const p = table[st[1]]; for (let i = 0; i < N; i++) w[i] = mix(w[i], p[i], st[2]); } quick = st[3]; }
      else this.act = null;
    }
    this.quick += (quick - this.quick) * (1 - Math.exp(-(quick > this.quick ? 60 : this.act ? 25 : 5) * dt));
    const soften = 1 - Math.exp(-20 * this.quick * dt);
    // --- the whole body's lean
    const L = this.lean, still = this.act && s.ground ? 0 : 1;
    const slowTilt = (f * 13 * this.tune.lean + clamp(az * .75, -26, 16)) * (1 - Math.abs(u) * .3), fastTilt = 90 - climb - 4;
    const tiltTo = s.ground ? 0 : mix(slowTilt, fastTilt, fast) * still;
    const bankTo = s.ground ? 0 : mix(clamp(vx * .9 + ax * .5 + s.turn * .1, -20, 20), clamp(s.turn * .75, -62, 62), fast);
    const pull = (x, v, to, hz, z) => { const o = hz * 6.2832 * Math.sqrt(this.quick), a = o * o * (L[x] * -1 + to) - 2 * z * o * L[v]; L[v] += a * dt; L[x] += L[v] * dt; };
    pull('tilt', 'tv', tiltTo, s.ground ? 2 : mix(.72, .95, fast), .92); pull('bank', 'bv', bankTo, .8, .88);
    // --- life: nothing on a body is ever still
    const T = (n, d) => { w[IX[n]] += d; }, air = s.ground ? 0 : 1, hov = air * slow, lively = hov * this.tune.hover, wind = this.tune.wind * fast * (.6 + Math.min(1.2, speed / 90));
    const br = Math.sin(t * 1.65);
    T('bend', -br * 1.3); T('Lshrug', br * 1.4); T('Rshrug', br * 1.4); T('headPitch', br * .8 + wave(t, .7, 1.13, 1.9) * 2 * slow); T('headYaw', wave(t, .43, .81, 1.37) * 5 * slow + clamp(s.turn * .22, -24, 24));
    T('Lraise', lively * (3.2 * Math.sin(t * 1.25 - .5) + wave(t, .9, 1.7, 2.6) * 2)); T('Rraise', lively * (3.2 * Math.sin(t * 1.25 - .8) + wave(t + 9, .8, 1.6, 2.7) * 2));
    T('Lelbow', lively * 4 * wave(t + 3, .8, 1.4, 2.1)); T('Relbow', lively * 4 * wave(t + 6, .7, 1.5, 2.3)); T('Lwrist', lively * 7 * Math.sin(t * 1.25 - 1.3)); T('Rwrist', lively * 7 * Math.sin(t * 1.25 - 1.6));
    T('Lhip', lively * 3 * Math.sin(t * 1.25 - 1.1)); T('Rhip', lively * 3.4 * Math.sin(t * 1.25 - .7)); T('Lknee', lively * 4 * Math.sin(t * 1.25 - 1.7)); T('Rknee', lively * 6 * Math.sin(t * 1.25 - 1.4)); T('Lpoint', lively * 4 * Math.sin(t * 1.25 - 2.2)); T('Rpoint', lively * 4 * Math.sin(t * 1.25 - 2));
    T('twist', lively * 2.2 * wave(t, .5, .9, 1.3)); T('pelvisRoll', lively * 1.6 * wave(t + 5, .6, 1, 1.5));
    // fast: legs ride the air, small quick shivers in feet and trailing hand
    T('Lknee', wind * (3 + 3 * wave(t, 3.1, 5.3, 8.7))); T('Rknee', wind * (2 + 5 * wave(t + 2, 2.7, 4.9, 8.1))); T('Lhip', wind * 2 * wave(t + 4, 2.2, 3.7, 6.1)); T('Rhip', wind * 2 * wave(t + 8, 2.4, 3.9, 6.6));
    T('Lpoint', wind * 3 * wave(t, 6.3, 9.7, 14)); T('Rpoint', wind * 3 * wave(t + 1, 5.9, 9.1, 13)); T('Lelbow', wind * 3 * wave(t + 1, 3.3, 5.9, 9)); T('pelvisRoll', wind * 1.5 * wave(t, 1.3, 2.3, 3.9));
    // turning: the chest goes in first, the hips and legs swing wide
    const tu = clamp(s.turn / 70, -1, 1) * air; T('side', tu * mix(5, 16, fast)); T('twist', tu * mix(9, 6, fast)); T('pelvisYaw', -tu * 5); T('Lout', Math.max(0, -tu) * 7 * fast); T('Rout', Math.max(0, tu) * 7 * fast);
    // sideways: hips lead a little, legs trail the other way
    const sd = clamp(vx / 10, -1, 1) * hov; T('side', sd * 5); T('pelvisRoll', -sd * 5); T('Lout', sd < 0 ? -sd * 9 : 0); T('Rout', sd > 0 ? sd * 9 : 0); T('headYaw', sd * 16); T('headRoll', -sd * 5);
    // speeding up or slowing down drags the limbs
    const g = clamp(az, -45, 45) * hov * (1 - brake); T('Lhip', -g * .32); T('Rhip', -g * .4); T('Lknee', Math.abs(g) * .25); T('Rknee', Math.abs(g) * .3); T('bend', -g * .12);
    const gy = clamp(ay, -40, 40) * hov; T('Lknee', gy * -.15); T('Rknee', gy * -.25); T('Lraise', -gy * .35); T('Rraise', -gy * .35); T('headPitch', -gy * .1);
    // --- every joint follows on its own spring
    for (let i = 0; i < N; i++) {
      const [hz, z0] = JOINTS[NAMES[i]], o = hz * 6.2832 * this.quick * this.tune.snap, z = clamp(1 - (1 - z0) * this.tune.loose, .35, 1.2);
      this.goal[i] += (w[i] - this.goal[i]) * soften;
      this.v[i] += (o * o * (this.goal[i] - this.x[i]) - 2 * z * o * this.v[i]) * dt; this.x[i] += this.v[i] * dt;
    }
    this.bob = lively * (.05 * Math.sin(t * 1.25) + .025 * wave(t, .6, 1.1, 1.9));
  }
}
