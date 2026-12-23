// Riptide Motion: the fighting moves. No renderer and no game in here: numbers in, bone turns out (motion.js has the joints).
//
// What makes it a body and not a row of poses:
//  - Feet are places in the world. A planted foot's ball never moves; it can only turn and lift its heel. To get somewhere
//    else it takes a step. The legs are worked out from where the hips and feet are.
//  - The hips are carried along a path (that is the weight), and everything above them is a chain of springs with its own
//    lateness: hips, chest, shoulder, elbow, fist. Nothing snaps to a pose, and a new move takes over with the speed the
//    last one left behind.
//  - The fist or foot that hits is brought exactly onto the spot it is meant for, stays on it while the body drives on, and
//    the blow shakes the arm and chest it came from.
//
// Moves are written in the target's frame: z = 0 is the surface that gets hit, -z is towards you, +x your left. Metres for
// a body whose hips stand 0.95 m high (scaled to the real one), degrees, seconds.
import { NAMES, POSES, solve, Q, V } from './motion.js';
const D = Math.PI / 180, N = NAMES.length, IX = Object.fromEntries(NAMES.map((n, i) => [n, i])), SIDES = ['L', 'R'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = u => { u = clamp(u, 0, 1); return u * u * u * (u * (6 * u - 15) + 10); }; // starts and stops without a jolt
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const both = o => { const r = {}; for (const k in o) r['L' + k] = r['R' + k] = o[k]; return r; };
const FLIP = ['side', 'twist', 'headRoll', 'headYaw', 'pelvisRoll', 'pelvisYaw'];
const mirrorPose = p => { const o = {}; for (const k in p) { const m = /^([LR])([a-z]\w*)$/.exec(k); if (m) o[(m[1] === 'L' ? 'R' : 'L') + m[2]] = p[k]; else o[k] = FLIP.includes(k) ? -p[k] : p[k]; } return o; };
const other = s => s === 'L' ? 'R' : 'L';

// ---- arms ----
const arm = (s, raise, swing, elbow, elbowOut, palm, more = {}) => { const o = { raise, swing, elbow, elbowOut, palm, spread: 0, wrist: 0, fist: 1, shrug: 0, reach: 0, ...more }, r = {}; for (const k in o) r[s + k] = o[k]; return r; };
const guard = (s, k = 0) => arm(s, 46 - k * 10, 24, 112 - k * 14, 16, 42, { spread: 5, shrug: 5, reach: 5, fist: .95 });  // up by the chin
const loaded = s => arm(s, -42, -20, 108, 14, 6, { spread: 13, shrug: 7, reach: -16 });                                       // drawn back past the ribs
const tucked = s => arm(s, 30, 30, 126, 12, 40, { spread: 7, shrug: 5, reach: -4, fist: .9 });                                // the other hand comes home to the chin, elbow by the ribs
const punch = (s, chest = 60) => arm(s, 110, chest, 6, 74, 84, { shrug: 10, reach: 24, wrist: -4 });  // straight ahead, however far the chest has turned past it
const STAND = { ...POSES.stand };

// ---- the moves ----
// keys: chest and arms [t, pose]; hips: [t, x, height (1 = standing), z]; feet: steps {f, t: [from, to], x, z, yaw, lift},
// turns {f, t, yaw, heel} on the ball of a planted foot, or a path {f, path: [[t, x, y, z, toes up]]} for a kick.
// hit: when it lands. on: who hits. at: height of the spot. push: how far it is driven in. soft: when it lets go of its
// tension. free: when the next one may start. len: when he stands again.
const cross = {
  hit: .24, soft: .4, free: .42, len: 1.15, on: ['R_Hand'], at: 1.5, push: .16, kick: 1, stretch: .993,
  keys: [
    [.12, { pelvisYaw: -34, twist: -36, pelvisPitch: 6, bend: 12, side: 7, ...loaded('R'), ...arm('L', 66, 18, 84, 20, 60, { reach: 8, shrug: 5, wrist: -4 }) }],
    [.24, { pelvisYaw: 30, twist: 34, pelvisPitch: 14, bend: 13, side: -9, ...punch('R'), ...tucked('L') }],
    [.33, { pelvisYaw: 40, twist: 46, pelvisPitch: 17, bend: 18, side: -11, ...punch('R', 58), Rraise: 106, Relbow: 18, ...tucked('L'), Lreach: -9 }],
    [.52, { pelvisYaw: 16, twist: 14, pelvisPitch: 9, bend: 13, side: -3, ...guard('R', 1), ...guard('L', 1) }],
    [.74, { pelvisYaw: 4, twist: 2, pelvisPitch: 4, bend: 5, ...arm('R', 26, 40, 66, 14, 26, { spread: 7, fist: .7 }), ...arm('L', 24, 40, 62, 14, 26, { spread: 7, fist: .7 }) }],
    [1.05, STAND]],
  hips: [[.1, -.06, .91, null], [.24, .02, .92, -.83], [.33, .03, .905, -.68], [.52, .02, .925, -.68], [.78, .01, .975, -.68], [1.05, 0, 1, -.68]],
  feet: [{ f: 'L', t: [.04, .2], x: .15, z: -.46, yaw: 6, lift: .09 }, { f: 'R', t: [.1, .21], x: -.17, z: -1.2, yaw: -40, lift: .06 },
    { f: 'R', t: [.2, .3], yaw: -2, heel: 46 }, { f: 'R', t: [.42, .6], yaw: -14, heel: 26 }, { f: 'R', t: [.66, .96], x: -.13, z: -.74, yaw: -9, lift: .07 }, { f: 'L', t: [.98, 1.1], yaw: 8, heel: 0 }],
};
const hook = {
  hit: .27, soft: .43, free: .45, len: 1.2, on: ['L_Hand'], at: 1.53, from: [.34, -.02, -.1], push: .1, across: -1.2, kick: 1,
  keys: [
    [.14, { pelvisYaw: 34, twist: 40, pelvisPitch: 8, bend: 14, side: 13, ...guard('R'), ...arm('L', 42, 96, 70, 20, 16, { shrug: 6, reach: -14 }) }],
    [.27, { pelvisYaw: -28, twist: -26, pelvisPitch: 8, bend: 8, side: 8, ...guard('R'), ...arm('L', 104, 92, 84, 44, 26, { shrug: 12, reach: 10 }) }],
    [.38, { pelvisYaw: -52, twist: -52, pelvisPitch: 11, bend: 13, side: 1, ...guard('R'), Rraise: 38, ...arm('L', 100, 74, 92, 46, 26, { shrug: 9, reach: 14 }) }],
    [.58, { pelvisYaw: -20, twist: -18, pelvisPitch: 8, bend: 12, ...guard('L', 1), ...guard('R', 1) }],
    [.8, { pelvisYaw: -4, twist: -2, pelvisPitch: 4, bend: 5, ...arm('L', 26, 40, 66, 14, 26, { spread: 7, fist: .7 }), ...arm('R', 24, 40, 62, 14, 26, { spread: 7, fist: .7 }) }],
    [1.1, STAND]],
  hips: [[.13, .1, .87, null], [.27, .01, .92, -.37], [.38, -.06, .9, -.3], [.58, -.03, .93, -.36], [.84, 0, .98, -.38], [1.1, 0, 1, -.38]],
  feet: [{ f: 'L', t: [.04, .18], x: .22, z: -.16, yaw: 14, lift: .08 }, { f: 'R', t: [.1, .21], x: -.16, z: -.68, yaw: -34, lift: .06 },
    { f: 'L', t: [.17, .32], yaw: -48, heel: 40 }, { f: 'L', t: [.46, .68], yaw: -8, heel: 6 }, { f: 'R', t: [.72, 1], x: -.12, z: -.4, yaw: -9, lift: .07 }, { f: 'L', t: [.72, .9], yaw: 6, heel: 0 }],
};
const uppercut = {
  hit: .3, soft: .5, free: .54, len: 1.3, on: ['R_Hand'], at: 1.46, push: .05, up: .42, kick: .8,
  keys: [
    [.16, { pelvisYaw: -32, twist: -34, pelvisPitch: 20, bend: 28, side: -17, ...guard('L'), Lraise: 60, ...arm('R', -16, 0, 74, 18, -20, { spread: 14, shrug: -7, reach: -10 }) }],
    [.3, { pelvisYaw: 26, twist: 26, pelvisPitch: -4, bend: -6, side: -8, ...tucked('L'), ...arm('R', 74, 8, 96, 2, -30, { shrug: 10, reach: 16, wrist: -2 }) }],
    [.42, { pelvisYaw: 38, twist: 36, pelvisPitch: -10, bend: -20, side: -14, ...tucked('L'), Lspread: 13, Lreach: -9, ...arm('R', 142, 12, 58, 4, -24, { shrug: 18, reach: 14 }) }],
    [.66, { pelvisYaw: 14, twist: 12, pelvisPitch: 7, bend: 9, side: -3, ...guard('R', 1), Rraise: 58, ...arm('L', 26, 46, 70, 16, 30, { spread: 9, fist: .8 }) }],
    [.9, { pelvisPitch: 5, bend: 6, ...arm('R', 24, 44, 54, 14, 26, { spread: 8, fist: .7 }), ...arm('L', 20, 50, 48, 14, 26, { spread: 8, fist: .7 }) }],
    [1.2, STAND]],
  hips: [[.16, -.08, .72, null], [.3, .0, .98, -.46], [.42, .02, 1.07, -.4], [.58, .01, .93, -.42], [.72, .01, .9, -.42], [.95, 0, .98, -.42], [1.2, 0, 1, -.42]],
  feet: [{ f: 'L', t: [.03, .16], x: .16, z: -.22, yaw: 8, lift: .07 }, { f: 'R', t: [.07, .19], x: -.18, z: -.72, yaw: -32, lift: .05 },
    { f: 'R', t: [.2, .36], yaw: 4, heel: 58 }, { f: 'L', t: [.27, .4], yaw: 12, heel: 34 }, { f: 'L', t: [.46, .62], yaw: 8, heel: 0 }, { f: 'R', t: [.5, .7], yaw: -12, heel: 22 }, { f: 'R', t: [.8, 1.08], x: -.12, z: -.46, yaw: -9, lift: .07 }],
};
const kick = {
  hit: .29, soft: .46, free: .54, len: 1.3, on: ['R_Foot'], at: 1.12, push: .2, kick: 1.3,
  keys: [
    [.15, { pelvisYaw: 10, twist: -14, pelvisPitch: 2, bend: 20, ...guard('L'), ...arm('R', 20, 50, 84, 16, 30, { spread: 10 }) }],
    [.29, { pelvisYaw: 26, twist: -22, pelvisPitch: -24, bend: 0, side: 4, ...arm('L', 46, 50, 70, 22, 30, { spread: 6, shrug: 4 }), ...arm('R', -34, 20, 46, 16, 20, { spread: 24, reach: -10 }) }],
    [.38, { pelvisYaw: 30, twist: -26, pelvisPitch: -22, bend: 4, side: 4, ...arm('L', 50, 46, 74, 22, 30, { spread: 6, shrug: 4 }), ...arm('R', -38, 20, 40, 16, 20, { spread: 26, reach: -10 }) }],
    [.58, { pelvisYaw: -14, twist: 4, pelvisPitch: 8, bend: 16, ...guard('R', 1), ...arm('L', 14, 60, 62, 16, 30, { spread: 10 }) }],
    [.85, { pelvisYaw: -6, pelvisPitch: 5, bend: 7, ...arm('R', 26, 42, 62, 14, 26, { spread: 7, fist: .7 }), ...arm('L', 22, 46, 56, 14, 26, { spread: 8, fist: .7 }) }],
    [1.2, STAND]],
  hips: [[.15, .07, .94, null], [.29, .09, .95, -.9], [.38, .09, .93, -.8], [.58, .02, .87, -.56], [.88, 0, .97, -.46], [1.2, 0, 1, -.46]],
  feet: [{ f: 'L', t: [.02, .14], x: .1, z: -.92, yaw: 24, lift: .06 }, { f: 'L', t: [.16, .3], yaw: 58, heel: 12 }, { f: 'L', t: [.42, .62], yaw: 26, heel: 34 },
    { f: 'R', path: [[.03, null], [.17, -.1, .74, -.62, 18], [.29, 0, 1.12, 0, 88], [.355, 0, 1.12, .1, 88], [.46, -.08, .6, -.34, 30], [.56, -.13, 0, -.24, 0]], yaw: -4 },
    { f: 'L', t: [.74, 1.04], x: .12, z: -.52, yaw: 9, lift: .07 }],
};
const smash = {
  hit: .74, soft: 1.12, free: 1.2, len: 2.1, on: ['L_Hand', 'R_Hand'], ground: true, kick: 2.2,
  keys: [
    [.2, { pelvisPitch: 30, bend: 30, ...both({ raise: -34, swing: 0, spread: 16, elbow: 34, elbowOut: 14, fist: .9, palm: 20 }) }],
    [.4, { pelvisPitch: -4, bend: -14, ...both({ raise: 150, swing: 14, spread: -2, elbow: 40, elbowOut: 8, fist: 1, shrug: 10, reach: 4, palm: 20 }), ...both({ hip: 24, knee: 74, out: 7, kneeOut: 10, point: 36 }) }],
    [.58, { pelvisPitch: -8, bend: -30, ...both({ raise: 172, swing: 10, spread: -4, elbow: 78, elbowOut: 8, fist: 1, shrug: 14, reach: 6, palm: 20 }), ...both({ hip: 34, knee: 96, out: 8, kneeOut: 12, point: 34 }) }],
    [.74, { pelvisPitch: 52, bend: 56, ...both({ raise: 52, swing: 6, spread: -2, elbow: 8, elbowOut: 12, fist: 1, shrug: -6, reach: 16, palm: 30 }), ...both({ hip: 92, knee: 96, out: 14, kneeOut: 14, point: 0 }) }],
    [1.02, { pelvisPitch: 50, bend: 52, ...both({ raise: 50, swing: 8, spread: -2, elbow: 14, elbowOut: 14, fist: 1, shrug: -4, reach: 12, palm: 30 }) }],
    [1.45, { pelvisPitch: 14, bend: 20, ...both({ raise: 16, swing: 50, elbow: 34, spread: 12, fist: .85, elbowOut: 14, palm: 20 }) }],
    [1.95, STAND]],
  hips: [[.2, 0, .6, 0], [.31, 0, 1.03, .1], [.5, 0, 1.92, .42], [.6, 0, 1.78, .56], [.74, 0, .56, .74], [.82, 0, .48, .76], [1.02, 0, .52, .75], [1.45, 0, .86, .72], [1.95, 0, 1, .7]], own: true,
  feet: [{ f: 'L', t: [.2, .3], yaw: 8, heel: 62 }, { f: 'R', t: [.2, .3], yaw: -8, heel: 62 }, { f: 'L', air: [.31, .72], x: .24, z: .86, yaw: 16 }, { f: 'R', air: [.31, .73], x: -.24, z: .62, yaw: -18 },
    { f: 'R', t: [.72, .8], yaw: -14, heel: 30 }, { f: 'R', t: [1.5, 1.85], x: -.12, z: .72, yaw: -9, lift: .06 }, { f: 'L', t: [1.7, 2], x: .12, z: .74, yaw: 8, lift: .05 }],
};
const clap = {
  hit: .42, soft: .74, free: .86, len: 1.6, on: ['L_Hand', 'R_Hand'], palms: true, kick: 1.8,
  keys: [
    [.27, { pelvisPitch: -8, bend: -24, headPitch: 4, ...both({ raise: 88, swing: 122, elbow: 24, elbowOut: 26, spread: 0, palm: 66, fist: .08, reach: -24, shrug: 8, wrist: -18 }) }],
    [.42, { pelvisPitch: 14, bend: 18, ...both({ raise: 86, swing: 8, elbow: 24, elbowOut: 40, spread: 0, palm: 84, fist: .04, reach: 20, shrug: 3, wrist: -2 }) }],
    [.52, { pelvisPitch: 18, bend: 24, ...both({ raise: 82, swing: 6, elbow: 28, elbowOut: 42, spread: 0, palm: 84, fist: .04, reach: 20, shrug: 0, wrist: 4 }) }],
    [.74, { pelvisPitch: 14, bend: 18, ...both({ raise: 74, swing: 26, elbow: 30, elbowOut: 36, spread: 4, palm: 74, fist: .12, reach: 14, shrug: 2, wrist: -6 }) }],
    [1.05, { pelvisPitch: 6, bend: 8, ...both({ raise: 32, swing: 54, elbow: 40, elbowOut: 20, spread: 9, palm: 40, fist: .3 }) }],
    [1.5, STAND]],
  hips: [[.24, 0, .93, -.1], [.42, 0, .84, .3], [.54, 0, .8, .34], [.76, 0, .86, .26], [1.1, 0, .96, .2], [1.5, 0, 1, .18]], own: true,
  feet: [{ f: 'L', t: [.2, .39], x: .17, z: .62, yaw: 10, lift: .16 }, { f: 'R', t: [.16, .36], yaw: -30, heel: 40 }, { f: 'R', t: [.7, .9], yaw: -22, heel: 24 }, { f: 'R', t: [1, 1.34], x: -.13, z: .12, yaw: -9, lift: .07 }, { f: 'L', t: [1.12, 1.42], x: .12, z: .22, yaw: 8, lift: .05 }],
};
const dash = {
  hit: .42, soft: .62, free: .8, len: 1.5, on: ['R_Hand'], at: 1.34, push: .55, kick: 1.4, far: 5.5, stretch: .993,
  keys: [
    [.17, { pelvisYaw: -26, twist: -30, pelvisPitch: 26, bend: 26, side: 3, ...loaded('R'), ...arm('L', 60, 26, 70, 18, 46, { reach: 8 }), Lhip: 60, Lknee: 80, Rhip: 0, Rknee: 40 }],
    [.29, { pelvisYaw: 4, twist: 6, pelvisPitch: 66, bend: -4, headPitch: -6, ...punch('R'), RelbowOut: 34, Rraise: 128, Rswing: 20, Relbow: 20, ...arm('L', -26, -20, 34, 16, 34, { spread: 14 }), Lhip: 52, Lknee: 84, Lpoint: 44, Rhip: -8, Rknee: 14, Rpoint: 54 }],
    [.42, { pelvisYaw: 14, twist: 18, pelvisPitch: 70, bend: -10, headPitch: -8, ...punch('R'), RelbowOut: 34, Rraise: 152, Rswing: 24, Rreach: 24, Rshrug: 12, Relbow: 6, ...arm('L', -24, -24, 28, 16, 34, { spread: 15 }), Lhip: 38, Lknee: 68, Lpoint: 48, Rhip: -10, Rknee: 10, Rpoint: 58 }],
    [.52, { pelvisYaw: 14, twist: 18, pelvisPitch: 60, bend: -8, ...punch('R'), RelbowOut: 34, Rraise: 146, Rswing: 24, Rreach: 22, Rshrug: 10, Relbow: 10, ...arm('L', -18, 0, 34, 16, 34, { spread: 22 }), Lhip: 80, Lknee: 74, Lpoint: 0, Rhip: 0, Rknee: 30, Rpoint: 40 }],
    [.72, { pelvisYaw: 18, twist: 22, pelvisPitch: 20, bend: 20, side: -4, ...arm('R', 62, 10, 44, 20, 50, { reach: 8 }), ...arm('L', -30, 40, 34, 14, 24, { spread: 28, fist: .8 }) }],
    [1.05, { pelvisYaw: 5, twist: 4, pelvisPitch: 7, bend: 9, ...arm('R', 28, 42, 56, 14, 26, { spread: 7, fist: .7 }), ...arm('L', 18, 60, 42, 14, 24, { spread: 11, fist: .6 }) }],
    [1.42, STAND]],
  hips: [[.17, -.03, .74, null], [.27, 0, 1, -3.4], [.42, 0, 1.14, -1.12], [.54, 0, .97, .5], [.7, 0, .8, 1.45], [.84, 0, .74, 1.78], [1.1, 0, .93, 1.84], [1.42, 0, 1, 1.82]],
  feet: [{ f: 'L', t: [.03, .15], ahead: .42, x: .13, yaw: 6, lift: .05 }, { f: 'R', t: [.1, .22], yaw: -8, heel: 62 },
    { f: 'L', air: [.21, .57], x: .15, z: 1.02, yaw: 8 }, { f: 'R', air: [.25, .74], x: -.16, z: 2.06, yaw: -14 }, { f: 'L', t: [.66, .76], yaw: 14, heel: 52 }, { f: 'L', t: [.8, 1.12], x: .14, z: 1.72, yaw: 16, lift: .08 }, { f: 'R', t: [1.12, 1.36], x: -.12, z: 1.86, yaw: -9, lift: .05 }],
};
const flipped = m => ({ ...m, on: m.on.map(n => other(n[0]) + n.slice(1)), across: -(m.across || 0), from: m.from && [-m.from[0], m.from[1], m.from[2]], keys: m.keys.map(([t, p]) => [t, p === STAND ? STAND : mirrorPose(p)]),
  hips: m.hips.map(([t, x, y, z]) => [t, -x, y, z]), feet: m.feet.map(s => ({ ...s, f: other(s.f), x: s.x === undefined ? s.x : -s.x, yaw: -s.yaw, path: s.path?.map(p => p[1] === null ? p : [p[0], -p[1], ...p.slice(2)]) })) });
export const MOVES = { crossR: cross, crossL: flipped(cross), hookL: hook, hookR: flipped(hook), uppercut, kick, smash, clap, dash };

// ---- curves ----
// Through its moments, starting at speed v0, stopping at the last. Never past what was asked where it turns round.
function curve(ts, vs, t, v0 = 0) {
  const n = ts.length; if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1];
  let i = 0; while (t > ts[i + 1]) i++;
  const slope = k => { if (k === 0) return v0; if (k === n - 1) return 0; const ha = ts[k] - ts[k - 1], hb = ts[k + 1] - ts[k], a = (vs[k] - vs[k - 1]) / ha, b = (vs[k + 1] - vs[k]) / hb; if (a * b <= 0) return 0;
    const w1 = 2 * hb + ha, w2 = hb + 2 * ha; return (w1 + w2) / (w1 / a + w2 / b); };
  const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h * slope(i) + (-2 * u3 + 3 * u2) * vs[i + 1] + (u3 - u2) * h * slope(i + 1);
}
// each joint: how quick its spring is (Hz), how much it swings past (1 = not at all), and how late it runs (s)
const KIND = k => /^pelvis/.test(k) ? [8, .9, 0] : /^(bend|side|twist)$/.test(k) ? [7.2, .8, .012] : /^head/.test(k) ? [5, .85, .0] : /(shrug|reach)$/.test(k) ? [7, .75, .016] : /(raise|swing|spread|elbowOut)$/.test(k) ? [7, .72, .022]
  : /elbow$/.test(k) ? [7.4, .7, .03] : /palm$/.test(k) ? [6.5, .75, .034] : /(wrist|fist)$/.test(k) ? [6, .62, .036] : [6, .85, .01];
export const SPRING = NAMES.map(KIND);

// A stand-in body: where every joint sits from its parent in a T-pose, 0.95 m hips. body.js measures the real ones.
export const RIG = { h: .95, ankle: .09, ball: [0, -.07, .14], hip: [.095, -.05, 0], thigh: .42, calf: .4, spine0: [0, .09, 0], spine1: [0, .11, 0], spine2: [0, .12, 0], clav: [.03, .13, .02], upper: [.14, 0, 0], arm: .28, fore: .26, fist: .09 };

const own = s => ({ ...s, t: s.t && [...s.t], air: s.air && [...s.air] });
export class Fighter {
  constructor(rig = RIG) { this.rig = rig; this.reset(); }
  reset(o = {}) {
    Object.assign(this, { x: Float64Array.from(NAMES, n => STAND[n] || 0), v: new Float64Array(N), yaw: 0, hips: [0, this.rig.h, 0], hv: [0, 0, 0], move: null, t: 0, time: 0, stop: 0, landed: false, soft: 1, hold: [0, 0, 0], shake: 0, bones: {}, done: true }, o);
    this.feet = {}; const s = this.rig.h / .95;
    for (const f of SIDES) { const m = f === 'L' ? 1 : -1, q = this.world([m * .115 * s, 0, .05 * s]); this.feet[f] = { p: q, yaw: this.yaw + m * 8 * D, heel: 0, on: 1, g: 0 }; }
    this.acc = [0, 0, 0]; this.lags = [0, 1, 2, 3].map(() => ({ q: null, r: [0, 0, 0], v: [0, 0, 0] })); this.settle();
  }
  // the move's frame <-> the world (yaw turns +z towards +x)
  world(p, o = this.at || this.hips, yaw = this.yaw) { const c = Math.cos(yaw), s = Math.sin(yaw); return [o[0] + p[0] * c + p[2] * s, p[1], o[2] - p[0] * s + p[2] * c]; }
  local(p, o = this.at, yaw = this.yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), x = p[0] - o[0], z = p[2] - o[2]; return [x * c - z * s, p[1], x * s + z * c]; }
  // high: how high the spot is that gets hit (0: where the move has it)
  // target: the spot on the ground right under the surface that is hit (null: nobody, swing at the air ahead)
  begin(name, target, yaw = this.yaw, high = 0) {
    const m = MOVES[name], k = this.k = this.rig.h / .95, from = [this.hips[0], 0, this.hips[2]];
    if (target && !m.own) { const dx = target[0] - from[0], dz = target[2] - from[2]; if (Math.hypot(dx, dz) > .2) yaw = Math.atan2(dx, dz); }
    // turning to face it: the body keeps where it points now and is pulled round by its springs
    this.x[IX.pelvisYaw] += wrap(this.yaw - yaw) / D; this.yaw = yaw;
    const ahead = m.own ? 0 : (m.far || 1.12) * k; this.air = !target && !m.own; this.high = high || (m.at || 0) * k; // how high the spot is
    this.at = target && !m.own ? [target[0], 0, target[2]] : [from[0] + Math.sin(yaw) * ahead, 0, from[2] + Math.cos(yaw) * ahead];
    this.move = m; this.name = name; this.t = 0; this.landed = false; this.done = false; this.stop = 0;
    this.nearer = [0, 0, 0]; this.lower = 0; this.lay();
    this.ts = [0, ...m.keys.map(q => q[0])]; this.ks = NAMES.map((n, i) => [this.x[i], ...m.keys.map(q => q[1][n] || 0)]);
    this.plan = {}; for (const f of SIDES) this.plan[f] = m.feet.filter(s => s.f === f).map(own); this.fit(); return this;
  }
  // the way the hips go, from where they are
  lay() {
    const m = this.move, k = this.k, h = this.local(this.hips), hv = this.local(this.hv, [0, 0, 0]);
    this.path = { ts: [0], v: [[h[0]], [h[1]], [h[2]]], v0: hv };
    for (const [t, x, y, z] of m.hips) { this.path.ts.push(t); this.path.v[0].push(x * k); this.path.v[1].push(y * this.rig.h);
      // loading: a little back and down first when it's close, already on the way when it's far
      this.path.v[2].push(z === null ? h[2] + (m.hips[1][3] * k - h[2]) * .24 : z * k); }
    const i = this.path.ts.indexOf(m.hit); if (this.lower) for (const j of [i, i + 1]) this.path.v[1][j] = Math.max(this.rig.h * .42, this.path.v[1][j] + this.lower);
  }
  // Every body has its own arms: the move is played through once unseen, to see how far short of the spot this one stays
  // while the blow is on it. Then all of it, steps too, goes that much nearer (off the ground, and for a low spot, also up or down).
  fit() {
    const m = this.move; if (!m.on[0].endsWith('Hand') || m.palms || m.ground) return;
    for (let n = 0; n < 5; n++) {
      const c = Object.assign(Object.create(Fighter.prototype), this, { x: this.x.slice(), v: this.v.slice(), hips: [...this.hips], feet: { L: { ...this.feet.L }, R: { ...this.feet.R } }, acc: [...this.acc], plan: { L: this.plan.L.map(own), R: this.plan.R.map(own) } });
      let most = 0, o = null; const look = () => { c.settle(); const l = Math.hypot(...c.over); if (l > most) { most = l; o = c.over; } };
      const k = Math.ceil(m.hit * 240); for (let j = 0; j < k; j++) c.sub(m.hit / k); look();
      if (m.stretch && c.line) { const l = Math.hypot(...c.line); most = l - m.stretch * c.full; o = V.mul(c.line, 1 / l); o = V.mul(o, most); } // nearly straight as it lands: nearer, or further off
      for (let j = 0; j < 3; j++) { for (let q = 0; q < 4; q++) { c.stop = 0; c.sub(.015 / 4); } look(); }
      if (Math.abs(most) < .004) break;
      this.nearer = V.add(this.nearer, [o[0], 0, o[2]]); this.at = V.add(this.at, [o[0], 0, o[2]]); if (m.far || o[1] < 0) this.lower += o[1]; this.lay();
    }
  }
  // whoever it is for has moved (before the blow), or something is in the way: the whole move goes along
  follow(target, high = 0) { if (!this.move || this.move.own || this.air || this.t >= this.move.hit) return; this.shift(target[0] - this.at[0] + this.nearer[0], target[2] - this.at[2] + this.nearer[2]); if (high) this.high = high; }
  shift(dx, dz) { this.at = [this.at[0] + dx, 0, this.at[2] + dz]; for (const f of SIDES) for (const s of this.plan[f]) if (s.to && !s.over) { s.to[0] += dx; s.to[2] += dz; } }
  step(dt) { const n = Math.max(1, Math.ceil(dt * 240 - 1e-6)); for (let i = 0; i < n; i++) this.sub(dt / n); this.settle(); this.trail(dt); return this; }
  sub(dt0) {
    let dt = dt0; this.time += dt0;
    if (this.stop > 0) { this.stop -= dt0; dt *= .1; } // the blow lands: for a blink everything hangs on it
    const m = this.move; this.t += dt; const t = this.t, S = this.x, U = this.v, k = this.k || 1;
    this.soft += ((m && t < m.soft ? 1 : .42) - this.soft) * (1 - Math.exp(-(m && t < .1 ? 40 : 9) * dt));
    // the hips: along their path
    const was = [...this.hips];
    if (m) { const p = [0, 1, 2].map(i => curve(this.path.ts, this.path.v[i], t, this.path.v0[i])); this.hips = this.world(p); }
    if (dt > 0) { // how hard the hips are being stopped, thrown or dropped: chest, shoulders and head feel it a moment later
      const v = this.hips.map((p, i) => (p - was[i]) / dt), l = 1 - Math.exp(-dt / .03); this.acc = this.acc.map((a, i) => a + (clamp((v[i] - this.hv[i]) / dt, -120, 120) - a) * l); this.hv = v;
    }
    const up = this.acc[1], on = this.acc[0] * Math.sin(this.yaw) + this.acc[2] * Math.cos(this.yaw), give = { bend: clamp(up * .16, -5, 8) + clamp(on * -.1, -6, 8), headPitch: clamp(up * .2, -5, 9) + clamp(on * -.08, -5, 6), Lshrug: clamp(up * -.16, -7, 5), Rshrug: clamp(up * -.16, -7, 5), twist: 0 };
    // chest, head and arms: springs after the moves' moments
    const br = Math.sin(this.time * 1.9);
    for (let i = 0; i < N; i++) {
      const [hz, z, late] = SPRING[i], w = hz * 6.2832 * this.soft, n = NAMES[i]; let to = m ? curve(this.ts, this.ks[i], t + 2 * z / w - late) : STAND[n] || 0;
      if (n === 'headYaw') to += clamp(-(S[IX.pelvisYaw] + S[IX.twist]) * .92, -78, 78); // eyes on whoever it is for
      else if (n === 'headPitch') to += clamp(-(S[IX.pelvisPitch] + S[IX.bend]) * (m?.ground ? .5 : .82), -62, 40) + br * .7;
      else if (n === 'headRoll') to += clamp(S[IX.side] * -.6, -14, 14);
      else if (n === 'bend') to -= br * 1.1; else if (n === 'Lshrug' || n === 'Rshrug') to += br * 1.2;
      if (give[n]) to += give[n];
      U[i] += (w * w * (to - S[i]) - 2 * z * w * U[i]) * dt; S[i] += U[i] * dt;
    }
    for (const f of SIDES) this.foot(f, t, dt, m, k);
    if (m && !this.landed && t >= m.hit) { this.landed = true; this.blow(m); }
    if (m && t > m.len) { this.move = null; this.done = true; }
  }
  // the shock running back up the arm (or leg) and into the chest
  blow(m) {
    const U = this.v, a = m.kick, hitSomething = !this.air;
    if (!hitSomething) return;
    this.stop = .045 * Math.min(a, 1.6);
    const kick = (n, d) => { U[IX[n]] += d * a; };
    if (m.ground) { kick('bend', 160); kick('headPitch', 260); for (const s of SIDES) { kick(s + 'elbow', 420); kick(s + 'shrug', 200); } return; }
    if (m.palms) { kick('bend', -120); for (const s of SIDES) { kick(s + 'swing', 260); kick(s + 'wrist', -300); kick(s + 'shrug', 120); } return; }
    const s = m.on[0][0], q = s === 'R' ? 1 : -1;
    if (m.on[0].endsWith('Foot')) { kick('bend', 170); kick('headPitch', 120); kick('Lraise', 120); kick('Rraise', -90); return; }
    kick(s + 'elbow', 380); { const o = other(s); kick(o + 'elbow', 170); kick(o + 'shrug', 90); kick(o + 'spread', 60); } kick(s + 'shrug', 220); kick(s + 'reach', -160); kick('twist', -110 * q); kick('bend', 90); kick('headPitch', 110); kick(s + 'wrist', 40);
  }
  foot(f, t, dt, m, k) {
    const o = this.feet[f], plan = m ? this.plan[f] : [], side = f === 'L' ? 1 : -1; o.on = 1; o.free = 0;
    // pulled along faster than the plan: the foot leaves the ground when the hips are too far ahead of it, not later
    const next = plan.find(s => !s.over), lag = Math.hypot(this.hips[0] - o.p[0], this.hips[2] - o.p[2]); if (lag > .62 * k && m) { const s = plan.find(q => !q.over && q.t && q.z !== undefined && !q.from); if (s && s.t[0] > t && s.t[0] < t + .2) { if (next !== s) next.over = true; s.t[0] = t; } }
    if (m && lag > .74 * k) { const s = plan.find(q => !q.over && q.air && !q.from); if (s && s.air[0] > t && s.air[0] < t + .2) { for (const q of plan) if (q !== s && !q.over && plan.indexOf(q) < plan.indexOf(s)) q.over = true; s.air[0] = t; } } // off it goes
    for (const s of plan) {
      const a = s.path ? s.path[0][0] : (s.t || s.air)[0], b = s.path ? s.path[s.path.length - 1][0] : (s.t || s.air)[1];
      if (t < a || s.over) continue;
      if (!s.from) {
        s.from = { p: [...o.p], yaw: o.yaw, heel: o.heel }; const yw = this.yaw + s.yaw * D; s.turn = wrap(yw - o.yaw);
        if (s.z !== undefined || s.ahead !== undefined) { const h = this.local(this.hips); s.to = this.world([s.x * k, 0, s.ahead !== undefined ? h[2] + s.ahead * k : s.z * k]); s.far = Math.hypot(s.to[0] - o.p[0], s.to[2] - o.p[2]); if (s.t && s.far < .1 && Math.abs(s.turn) < .35) s.to = null; } // near enough: it stays where it is
      }
      const u = clamp((t - a) / (b - a), 0, 1), e = ease(u); o.yaw = s.from.yaw + s.turn * (s.path ? ease(u * 2.2) : e);
      if (s.path) { // a kick: the foot goes where it is told
        const l = this.local(s.from.p), ts = s.path.map(p => p[0]), vs = j => s.path.map(p => p[1] === null ? [l[0], 0, l[2], 0][j - 1] : j === 4 ? p[4] : p[j] * k);
        const q = [1, 2, 3].map(j => curve(ts, vs(j), t)); q[2] += this.behind(t) * ease((t - a) / (ts[1] - ts[0])); q[1] += (this.high - m.at * k) * ease((t - ts[1]) / (m.hit - ts[1])) * (1 - ease((t - m.hit - .06) / .12)); o.p = this.world(q); o.heel = -curve(ts, vs(4), t) + s.from.heel * (1 - ease(u * 5)); o.on = u >= 1 ? 1 : 0; o.kick = o.on ? 0 : 1; if (u >= 1) { o.p[1] = 0; o.heel = 0; }
      } else if (s.air) { // off the ground: the leg hangs from the hips, and reaches for where it lands
        o.free = ease(u / .16) * (1 - ease((u - .55) / .45)); o.p = s.from.p.map((v, i) => i === 1 ? 0 : mix(v, s.to[i], ease(u * 1.25)));
        const hang = this.hips[1] - this.rig.h * .8; o.p[1] = Math.max(0, hang) * (u < 1 ? Math.min(1, ease(u * 6)) * (1 - ease((u - .72) / .28)) : 0); o.heel = mix(s.from.heel, 24, ease(u * 4)) * (1 - ease((u - .75) / .25)); o.on = u >= 1 ? 1 : 0;
      } else if (s.to) { // a step: heel up, over, down heel first
        // carried along by the hips, so it swings under the body instead of running ahead of it
        if (!s.rel) { const h = this.world([0, 1, 2].map(i => curve(this.path.ts, this.path.v[i], b, this.path.v0[i]))), d = [s.to[0] - h[0], s.to[2] - h[2]], c = Math.min(1, .58 * k / Math.hypot(...d)); s.rel = [s.from.p[0] - this.hips[0], s.from.p[2] - this.hips[2], d[0] * c, d[1] * c]; }
        const far = Math.min(1, s.far / .5), g = clamp(u * 1.06, 0, 1), eg = ease(g), down = ease((u - .55) / .45), xz = [0, 2].map((c, n) => mix(this.hips[c] + mix(s.rel[n], s.rel[n + 2], eg), s.to[c], down)); o.p = [xz[0], s.lift * k * (.35 + .65 * far) * Math.sin(Math.PI * Math.min(1, g)) ** 1.2 * (1.25 - .5 * g), xz[1]];
        o.heel = u < 1 ? mix(s.from.heel, 0, ease(u * 1.6)) + 38 * far * Math.sin(Math.PI * clamp(u * 1.7, 0, 1)) - 17 * far * Math.sin(Math.PI * clamp((u - .55) / .45, 0, 1)) : 0; o.on = u >= 1 ? 1 : 0;
      } else o.heel = mix(s.from.heel, s.heel ?? 0, e);
      let wait = false;
      if (s.to && !s.air || s.path) { // it can't run ahead of the body: until the hips are near enough it stays in the air
        const dx = o.p[0] - this.hips[0], dz = o.p[2] - this.hips[2], l = Math.hypot(dx, dz), most = (s.path ? .86 : .6) * k, past = l - most;
        if (past > 0) { o.p[0] = this.hips[0] + dx / l * most; o.p[2] = this.hips[2] + dz / l * most; o.p[1] = Math.max(o.p[1], Math.min(.16 * k, past * .5)); o.on = 0; wait = u >= 1; }
      }
      if (u >= 1 && !wait) s.over = true;
    }
    if (!m) o.heel += (0 - o.heel) * (1 - Math.exp(-10 * dt)); void side;
  }
  // how much further back the hips still are than in the same move done from close by
  behind(t) { const p = this.path, z = p.v[2].slice(); if (t >= this.move.hit) return 0; z[0] = -1.12 * this.k; z[1] = z[0] + (z[2] - z[0]) * .24; return Math.min(0, curve(p.ts, p.v[2], t, p.v0[2]) - curve(p.ts, z, t)); }
  // ---- from hips, feet and joints to the whole body ----
  ankle(o, heel = o.heel) { // the ball is what stands; the heel lifts and the foot turns about it
    const b = this.rig.ball, q = Q.mul(Q.axis([0, 1, 0], o.yaw / D), Q.axis([1, 0, 0], heel)), r = Q.rot(q, b); return { p: [o.p[0] - r[0], o.p[1] + o.g + (this.rig.ankle + b[1]) - r[1], o.p[2] - r[2]], q };
  }
  leg(f, x) {
    const o = this.feet[f], R = this.rig, m = f === 'L' ? 1 : -1, base = Q.axis([0, 1, 0], this.yaw / D), pel = Q.mul(base, solvePelvis(x)), hip = V.add(this.hips, Q.rot(pel, [R.hip[0] * m, R.hip[1], R.hip[2]]));
    const max = (R.thigh + R.calf) * .992; let heel = o.heel, a = this.ankle(o, heel), d = V.add(a.p, V.mul(hip, -1)), l = Math.hypot(...d);
    for (let i = 0; i < 14 && l > max && o.on && heel < 72; i++) { heel += 5; a = this.ankle(o, heel); d = V.add(a.p, V.mul(hip, -1)); l = Math.hypot(...d); } // out of reach: the heel comes up
    const short = Math.max(0, l - max); l = clamp(l, this.how ? .24 : .2, max);
    const u = Q.rot(Q.conj(pel), V.mul(d, 1 / Math.hypot(...d))), toe = Q.rot(Q.conj(pel), Q.rot(Q.axis([0, 1, 0], o.yaw / D), [0, 0, 1])); u[0] *= m; toe[0] *= m;
    // the knee points ahead of the leg, wherever that swings, turned out as far as the foot is
    const hu = Math.atan2(u[2], -u[1]), out = clamp(Math.atan2(toe[0], Math.max(.2, toe[2])) / D * .75 + 4, -45, 60); let p = Q.rot(Q.axis(u, -out), [0, Math.sin(hu), Math.cos(hu)]); p = V.add(p, V.mul(u, -V.dot(p, u))); p = V.mul(p, 1 / (Math.hypot(...p) || 1));
    const A = Math.acos(clamp((R.thigh ** 2 + l * l - R.calf ** 2) / (2 * R.thigh * l), -1, 1)), K = Math.PI - Math.acos(clamp((R.thigh ** 2 + R.calf ** 2 - l * l) / (2 * R.thigh * R.calf), -1, 1));
    const th = V.add(V.mul(u, Math.cos(A)), V.mul(p, Math.sin(A))), kp = V.add(V.mul(p, Math.cos(A)), V.mul(u, -Math.sin(A))), hp = Math.atan2(th[2], -th[1]), k0 = [0, Math.sin(hp), Math.cos(hp)];
    return { hip: hp / D, out: Math.asin(clamp(th[0], -1, 1)) / D, knee: K / D, kneeOut: -Math.atan2(V.dot(V.cross(k0, kp), th), V.dot(k0, kp)) / D, foot: a.q, short, heel };
  }
  // where a fist's knuckles are
  hand(s, b) {
    const R = this.rig, m = s === 'L' ? 1 : -1, M = v => [v[0] * m, v[1], v[2]]; let p = [...this.hips];
    p = V.add(p, Q.rot(b.Pelvis, R.spine0)); p = V.add(p, Q.rot(b.Spine0, R.spine1)); p = V.add(p, Q.rot(b.Spine1, R.spine2)); p = V.add(p, Q.rot(b.Spine2, M(R.clav))); p = V.add(p, Q.rot(b[s + '_Clavicle'], M(R.upper)));
    p = V.add(p, Q.rot(b[s + '_UpperArm'], [m * R.arm, 0, 0])); p = V.add(p, Q.rot(b[s + '_Forearm'], [m * R.fore, 0, 0])); return V.add(p, Q.rot(b[s + '_Hand'], [m * R.fist, 0, 0]));
  }
  turned(b) { const y = Q.axis([0, 1, 0], this.yaw / D); for (const k in b) b[k] = typeof b[k][0] === 'number' ? Q.mul(y, b[k]) : b[k].map(q => Q.mul(y, q)); return b; }
  // the spot this fist is for right now, and how firmly it is held there (0..1)
  aim(s) {
    const m = this.move, k = this.k; if (!m || !m.on.includes(s + '_Hand')) return null; const t = this.t, q = s === 'L' ? 1 : -1;
    if (m.palms) { const w = ease((t - m.hit + .09) / .09) * (1 - ease((t - m.hit - .06) / .16)); return w > 0 ? { p: this.world([q * .012, 1.32 * k, (t < m.hit ? .84 : .86) * k]), w } : null; }
    if (m.ground) { const w = ease((t - m.hit + .07) / .07) * (1 - ease((t - m.hit - .3) / .22)); return w > 0 ? { p: this.world([q * .085, .055 * k, 1.27 * k]), w } : null; }
    const in_ = m.far ? .06 : .075, d = clamp((t - m.hit) / .1, 0, 1), go = d * (2 - d), w = ease((t - m.hit + in_) / in_) * (1 - ease((t - m.hit - .045) / .13)); if (w <= 0) return null;
    const back = Math.max(0, 1 - (t - m.hit + in_) / in_), f = m.from || [0, 0, 0]; // comes in along its own line, and drives on through
    return { p: V.add(this.world([(f[0] * back + (m.across || 0) * go * .16) * k, this.high + (m.up || 0) * (t < m.hit ? -back * .6 : go) * k, (m.push * go) * k]), V.mul(this.nearer, -1)), w };
  }
  // the fist that hits is brought exactly onto its spot: the elbow opens or closes, then the whole arm turns at the shoulder
  reach(s, b, a) {
    const R = this.rig, m = s === 'L' ? 1 : -1, sub = (p, q) => V.add(p, V.mul(q, -1)), len = v => Math.hypot(...v), fist = this.hand(s, b);
    const fh = V.add(Q.rot(b[s + '_Forearm'], [m * R.fore, 0, 0]), Q.rot(b[s + '_Hand'], [m * R.fist, 0, 0])), up = Q.rot(b[s + '_UpperArm'], [m * R.arm, 0, 0]), sh = sub(sub(fist, fh), up);
    const goal = fist.map((v, i) => mix(v, a.p[i], a.w)), to = sub(goal, sh), A = R.arm, B = len(fh), past = Math.max(0, len(to) - (A + B) * .994), want = clamp(len(to), Math.abs(A - B) + .02, (A + B) * .996);
    const turn = (names, q) => { for (const n of names) { const k = s + n; b[k] = typeof b[k][0] === 'number' ? Q.mul(q, b[k]) : b[k].map(v => Q.mul(q, v)); } };
    if (a.w > .98) { this.line = to; this.full = A + B; }
    if (a.w > .98) this.over = V.add(this.over, V.mul(to, past / len(to) / (this.move?.on.length || 1)));
    const ang = Math.acos(clamp(V.dot(up, fh) / (A * B), -1, 1)), need = Math.acos(clamp((want * want - A * A - B * B) / (2 * A * B), -1, 1)); let ax = V.cross(up, fh);
    if (len(ax) < 1e-5) ax = Q.rot(b[s + '_UpperArm'], [0, m, 0]);
    turn(['_Forearm', '_Hand', '_Fingers', '_Thumb'], Q.axis(V.mul(ax, 1 / len(ax)), (need - ang) / D));
    const now = sub(this.hand(s, b), sh), c = V.cross(now, to), l = len(c); if (l > 1e-7) turn(['_UpperArm', '_Forearm', '_Hand', '_Fingers', '_Thumb'], Q.axis(V.mul(c, 1 / l), Math.atan2(l, V.dot(now, to)) / D));
    this.pulled = Math.max(this.pulled, len(sub(a.p, fist)) * a.w); if (a.w > .98) this.miss = Math.max(this.miss, len(sub(this.hand(s, b), a.p)));
  }
  // What hangs loose comes after: a forearm behind the upper arm that swings it, a hand and its fingers behind the forearm,
  // both on springs, so they overshoot and settle. Not the fist that is on its spot.
  trail(dt) {
    if (!(dt > 0)) return; const b = this.bones, n = Math.max(1, Math.ceil(dt * 240 - 1e-6)), h = dt / n;
    SIDES.forEach((s, i) => {
      const m = i ? -1 : 1, a = this.aim(s), free = 1 - (a ? a.w : 0);
      for (const [j, by, moved, late, hz, z, most] of [[i, '_UpperArm', ['_Forearm', '_Hand', '_Fingers', '_Thumb'], .014, 7, .5, .16], [i + 2, '_Forearm', ['_Hand', '_Fingers', '_Thumb'], .026, 6, .42, .38]]) {
        const l = this.lags[j], q = b[s + by]; let to = [0, 0, 0];
        if (l.q) { let d = Q.mul(q, Q.conj(l.q)); if (d[3] < 0) d = d.map(v => -v); const x = Math.hypot(d[0], d[1], d[2]); if (x > 1e-9) to = [0, 1, 2].map(c => -d[c] / x * 2 * Math.atan2(x, d[3]) / dt * late); }
        l.q = [...q]; const c = Math.hypot(...to); if (c > most) to = V.mul(to, most / c); const w = hz * 6.2832;
        for (let k = 0; k < n; k++) for (const c of [0, 1, 2]) { l.v[c] += (w * w * (to[c] - l.r[c]) - 2 * z * w * l.v[c]) * h; l.r[c] += l.v[c] * h; }
        const along = Q.rot(b[s + moved[0]], [m, 0, 0]), r = V.add(l.r, V.mul(along, -V.dot(l.r, along))), x = Math.hypot(...r) * free; if (x < 1e-6) continue; // it bends, it doesn't roll
        const ax = V.mul(r, free / x);
        for (const k of moved) { const f = (e, u) => Q.mul(Q.axis(ax, x * u / D), e), e = b[s + k]; b[s + k] = typeof e[0] === 'number' ? f(e, 1) : e.map((v, g) => f(v, k === '_Fingers' && j > 1 ? 1 + .3 * (g + 1) : 1)); }
      }
    });
  }
  settle() {
    const x = Float64Array.from(this.x), R = this.rig; let legs;
    for (let i = 0; i < 3; i++) { legs = { L: this.leg('L', x), R: this.leg('R', x) }; let drop = 0; for (const f of SIDES) if (this.feet[f].on) drop = Math.max(drop, legs[f].short); if (drop < .001) break; this.hips[1] -= Math.min(drop * 1.15, .1 * R.h); }
    for (const f of SIDES) { const w = 1 - (this.feet[f].free || 0), g = legs[f]; for (const n of ['hip', 'out', 'knee', 'kneeOut']) x[IX[f + n]] = mix(this.x[IX[f + n]], g[n], w); x[IX[f + 'flat']] = 0; }
    const b = this.bones = this.turned(solve(x));
    for (const f of SIDES) { const o = this.feet[f], w = 1 - (o.free || 0); if (w > 0) { b[f + '_Foot'] = nlerp(b[f + '_Foot'], legs[f].foot, w); const bend = o.on ? Q.axis([0, 1, 0], o.yaw / D) : Q.mul(legs[f].foot, Q.axis([1, 0, 0], o.kick ? -8 : -Math.max(0, o.heel) * .5)); b[f + '_Toe0'] = nlerp(b[f + '_Toe0'], bend, w); } }
    this.miss = 0; this.pulled = 0; this.over = [0, 0, 0];
    for (const s of SIDES) { const a = this.aim(s); if (a) this.reach(s, b, a); }
    this.legs = legs; this.solved = x; void R; return b;
  }
}
const solvePelvis = x => { const X = [1, 0, 0], Y = [0, 1, 0], NZ = [0, 0, -1]; return Q.mul(Q.axis(Y, x[IX.pelvisYaw]), Q.mul(Q.axis(NZ, x[IX.pelvisRoll]), Q.axis(X, x[IX.pelvisPitch]))); };
const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => mix(v, b[i] * s, t)), l = Math.hypot(...q); return q.map(v => v / l); };
