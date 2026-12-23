// Riptide Motion: what he does to somebody from the air. No renderer and no game in here.
//
//  - Swat:  down in front of them, a hand on their shoulder, straight back up with them, and the head comes off.
//  - Feet:  down in front of them, both ankles, up with them; from there on it is a Swing (toss.js).
//  - Ram:    straight through a vehicle, and round to look at what is left of it.
//  - Hammer: above it, both fists together, and down it goes.
//
// A move is moments in time: the joints, where the hips go, how the whole body lies. Hands that hold or hit something and
// feet that stand are brought onto their spots after that, to the millimetre.
import { NAMES, POSES, Q, V } from './motion.js';
import { SPRING } from './fight.js';
import { Air, CARRY, heading } from './toss.js';
const D = Math.PI / 180, N = NAMES.length, SIDES = ['L', 'R'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = u => { u = clamp(u, 0, 1); return u * u * u * (u * (6 * u - 15) + 10); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = v => Math.hypot(v[0], v[1], v[2]), unit = v => V.mul(v, 1 / (len(v) || 1));
const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => mix(v, b[i] * s, t)), l = Math.hypot(...q); return q.map(v => v / l); };
const both = o => { const r = {}; for (const k in o) r['L' + k] = r['R' + k] = o[k]; return r; };
const arm = (s, raise, swing, elbow, elbowOut, palm, more = {}) => { const o = { raise, swing, elbow, elbowOut, palm, spread: 0, wrist: 0, fist: 1, shrug: 0, reach: 0, ...more }, r = {}; for (const k in o) r[s + k] = o[k]; return r; };
const legs = (Lh, Lk, Rh, Rk, more = {}) => ({ Lhip: Lh, Lknee: Lk, Rhip: Rh, Rknee: Rk, ...both({ out: 6, kneeOut: 7, point: 34 }), ...more });
// through its moments, starting at speed v0, stopping at the last (fight.js has the same)
export function curve(ts, vs, t, v0 = 0) {
  const n = ts.length; if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1]; let i = 0; while (t > ts[i + 1]) i++;
  const slope = k => { if (k === 0) return v0; if (k === n - 1) return 0; const ha = ts[k] - ts[k - 1], hb = ts[k + 1] - ts[k], a = (vs[k] - vs[k - 1]) / ha, b = (vs[k + 1] - vs[k]) / hb; if (a * b <= 0) return 0; const w1 = 2 * hb + ha, w2 = hb + 2 * ha; return (w1 + w2) / (w1 / a + w2 / b); };
  const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h * slope(i) + (-2 * u3 + 3 * u2) * vs[i + 1] + (u3 - u2) * h * slope(i + 1);
}

// ---- a move ----
// keys: [t, pose]. hips: [t, x, y, z] from the spot it is done from (metres for 0.95 m hips; +z is where he faces).
// tilt: [t, how far the whole body leans on, to its left]. feet: [from, to, x, z, yaw, heel].
export class Act extends Air {
  // from: { hips, speed, x, v, root } in the move's own frame
  begin(m, from) {
    this.m = m; this.t = 0; this.stop = 0; this.events = []; this.x = Float64Array.from(from.x); this.v = Float64Array.from(from.v); this.root0 = from.root; this.hips = [...from.hips]; this.hv = [...from.speed]; this.acc = [0, 0, 0]; this.done = 0; this.w = { L: 0, R: 0 }; this.landed = false; this.w0 = {};
    this.ts = [m.start || 0, ...m.keys.map(k => k[0])]; this.ks = NAMES.map((n, i) => [this.x[i], ...m.keys.map(k => k[1][n] || 0)]); this.t = this.ts[0]; const k = this.k; this.hs = [this.ts[0], ...m.hips.map(h => h[0])]; this.hp = [0, 1, 2].map(i => [from.hips[i], ...m.hips.map(h => h[i + 1] * k)]); this.v0 = from.speed; this.ls = [this.ts[0], ...m.tilt.map(l => l[0])]; this.lv = [1, 2].map(i => [0, ...m.tilt.map(l => l[i])]); return this;
  }
  step(dt) { this.events = []; const n = Math.max(1, Math.ceil(dt * 240 - 1e-6)); for (let i = 0; i < n; i++) this.sub(dt / n); return this; }
  sub(dt0) {
    let dt = dt0; if (this.stop > 0) { this.stop -= dt0; dt *= .1; } const m = this.m, was = this.t; this.t += dt; this.time += dt; const t = this.t, S = this.x, U = this.v; this.soft = t < (m.free || 9) ? 1 : Math.max(.45, this.soft - dt * 1.4);
    const h = [...this.hips]; this.hips = [0, 1, 2].map(i => curve(this.hs, this.hp[i], t, this.v0[i])); if (dt > 0) { const v = V.mul(sub(this.hips, h), 1 / dt), l = 1 - Math.exp(-dt / .03); this.acc = this.acc.map((a, i) => a + (clamp((v[i] - this.hv[i]) / dt, -160, 160) - a) * l); this.hv = v; }
    const up = this.acc[1], on = this.acc[2], br = Math.sin(this.time * 1.9), give = { bend: clamp(up * .09, -7, 9) + clamp(on * -.08, -6, 7) - br, headPitch: clamp(up * .13, -6, 10), Lshrug: clamp(up * -.1, -8, 6) + br, Rshrug: clamp(up * -.1, -8, 6) + br, Lelbow: clamp(Math.abs(up) * .05, 0, 6), Relbow: clamp(Math.abs(up) * .06, 0, 7) };
    for (let i = 0; i < N; i++) { const [hz, z, late] = SPRING[i], w = hz * 6.2832 * this.soft, n = NAMES[i]; let to = curve(this.ts, this.ks[i], t + 2 * z / w - late); if (give[n]) to += give[n]; U[i] += (w * w * (to - S[i]) - 2 * z * w * U[i]) * dt; S[i] += U[i] * dt; }
    for (const [at, name] of m.events || []) if (was < at && t >= at) { this.events.push(name); if (name === 'hit') { this.stop = m.stop || .05; if (m.shock) this.kick(m.shock); } if (name === 'land') this.kick({ bend: 120, headPitch: 180, Lshrug: -120, Rshrug: -120 }); }
    if (t >= m.len) this.done = 1;
  }
  tilt(t = this.t) { return [curve(this.ls, this.lv[0], t), curve(this.ls, this.lv[1], t)]; }
  // how the whole body lies right now, turned about if the move turns
  lie() { const m = this.m, t = this.t, [a, b] = this.tilt(), y = m.turn ? curve(m.turn.map(k => k[0]), m.turn.map(k => k[1]), t) * D : 0, up = heading(y, a, b), u = ease((t - this.ts[0]) / (m.turnIn || .3)); this.yaw = y; return this.root = u < 1 ? nlerp(this.root0, up, u) : up; }
  // hands: { L, R }: { p, q, curl, thumb, w } in the move's frame, or nothing
  build(hands, dt) {
    const m = this.m, t = this.t; this.lie(); const b = this.pose(), R = this.rig; this.gap = 0;
    const far = SIDES.map(s => { const f = (m.feet || {})[s]; if (!f) return null; const w = ease((t - f[0] + .1) / .1) * (1 - ease((t - f[1]) / .12)); return w > 0 ? { w, yaw: f[4] * D, heel: f[5] ? f[5] * ease((t - f[1] + .14) / .14) : 0, x: f[2] * this.k, z: f[3] * this.k } : null; });
    SIDES.forEach((s, i) => { const f = far[i]; if (!f) return; const q = Q.mul(Q.axis([0, 1, 0], f.yaw / D), Q.axis([1, 0, 0], f.heel)), ball = R.ball, r = Q.rot(q, ball), foot = [f.x, 0, f.z]; f.p = [foot[0] - r[0], R.ankle + ball[1] - r[1], foot[2] - r[2]]; });
    for (let i = 0; i < 3; i++) { let drop = 0; SIDES.forEach((s, j) => { const f = far[j]; if (!f || f.w < .98) return; const h = V.add(this.hips, this.hip(s, b)), d = len(sub(f.p, h)) - (R.thigh + R.calf) * .985; drop = Math.max(drop, d); }); if (drop < .001) break; this.hips[1] -= Math.min(drop * 1.1, .08); }
    SIDES.forEach((s, i) => { if (far[i]) this.leg(s, b, far[i], far[i].w, dt); });
    for (const s of SIDES) { const g = hands && hands[s]; this.w[s] = g ? g.w : 0; if (g && g.w > 0) this.arm(s, b, g.firm ? g : this.along(s, g), g.w, dt); else { this.bow[s] = null; this.fore[s] = null; this.turned[s] = null; } } this.bones = b; this.trail(dt); return b;
  }
}

// ---- the poses ----
// coming down feet first, one leg reaching, the left arm already out for the shoulder
export const COMING = { pelvisPitch: -4, bend: 8, headPitch: 16, ...arm('L', 102, 4, 18, 26, 64, { fist: .1, reach: 14, wrist: -20 }), ...arm('R', 44, 100, 34, 18, 34, { spread: 14, fist: .4 }), ...legs(34, 30, 58, 84, both({ point: 8, out: 8 })) };
const LANDED = { pelvisPitch: 13, bend: 10, twist: 12, headPitch: -24, headYaw: -10, ...arm('L', 114, 0, 14, 26, 66, { fist: .3, reach: 18 }), ...arm('R', -22, 60, 46, 16, 30, { spread: 26, fist: .6 }), ...legs(58, 64, 42, 74) };
const GOT = { pelvisPitch: 6, bend: 5, twist: 12, headPitch: -8, headYaw: -12, ...arm('L', 94, 0, 14, 26, 66, { fist: .55, reach: 14 }), ...arm('R', -14, 60, 52, 16, 30, { spread: 20, fist: .8 }), ...legs(36, 42, 24, 48) };
const LOADED = { pelvisPitch: 17, bend: 10, twist: 14, headPitch: -28, headYaw: -10, ...arm('L', 92, 0, 26, 26, 66, { fist: .6, reach: 8 }), ...arm('R', -34, 30, 40, 16, 30, { spread: 18, fist: .9 }), ...legs(70, 80, 54, 90) };
const SHOOT = { pelvisPitch: -4, bend: -10, twist: 10, headPitch: -26, headYaw: -4, ...arm('L', 74, 8, 8, 26, 66, { fist: .6, reach: 6, shrug: -6 }), ...arm('R', -18, -30, 20, 14, 34, { spread: 12, fist: .9 }), ...legs(-8, 6, 34, 72, both({ point: 60, out: 3 })) };
const SLOW = { pelvisPitch: 2, bend: 4, twist: -8, headPitch: 4, headYaw: 6, ...arm('L', 90, 4, 26, 28, 66, { fist: .6, reach: 6 }), ...arm('R', 58, 112, 54, 10, 60, { fist: .1, shrug: 6, reach: -10 }), ...legs(24, 34, 44, 72, both({ point: 26 })) };
const COCKED = { pelvisPitch: 0, pelvisYaw: -14, bend: -5, side: 5, twist: -36, headPitch: 6, headYaw: 40, ...arm('L', 92, 14, 16, 30, 66, { fist: .6, reach: 14 }), ...arm('R', 92, 122, 58, 6, 76, { fist: .02, shrug: 12, reach: -24, wrist: -22 }), ...legs(36, 44, 6, 50, both({ point: 32, out: 8 })) };
const SWAT = { pelvisPitch: 0, pelvisYaw: 10, bend: 6, side: -5, twist: 20, headPitch: 3, headYaw: -22, ...arm('L', 88, 20, 34, 34, 66, { fist: .5, reach: 0 }), ...arm('R', 96, 24, 10, 10, 84, { fist: .02, shrug: 9, reach: 22, wrist: 6 }), ...legs(8, 28, 40, 58, both({ point: 38, out: 8 })) };
const THROUGH = { pelvisPitch: 3, pelvisYaw: 22, bend: 9, side: -8, twist: 38, headPitch: 6, headYaw: -40, ...arm('L', 52, 76, 44, 26, 40, { fist: .3, reach: -8 }), ...arm('R', 76, -42, 24, 16, 88, { fist: .1, shrug: 7, reach: 30, wrist: 12 }), ...legs(2, 34, 48, 50, both({ point: 40, out: 9 })) };
const AFTER = { pelvisPitch: 2, pelvisYaw: 6, bend: 2, twist: 8, headPitch: 20, headYaw: -4, ...arm('L', 26, 74, 32, 20, 26, { spread: 13, fist: .4 }), ...arm('R', 34, 40, 46, 20, 36, { spread: 8, fist: .5 }), ...legs(6, 18, 30, 56, both({ point: 36 })) };
const HI = 17;
export const SWAT_ = { start: -.3, len: 2.5, free: 1.75, hit: 1.5, stop: .05, turnIn: .28, reach: .69, events: [[0, 'land'], [.07, 'grab'], [.44, 'off'], [1.5, 'hit'], [1.56, 'drop']],
  keys: [[-.06, COMING], [.09, LANDED], [.24, GOT], [.38, LOADED], [.5, SHOOT], [.92, { ...SHOOT, Lraise: 80 }], [1.12, SLOW], [1.34, COCKED], [1.5, SWAT], [1.62, THROUGH], [1.95, AFTER], [2.5, POSES.hover]],
  hips: [[0, 0, .86, -.06], [.1, 0, .7, -.04], [.24, 0, .83, 0], [.37, 0, .66, -.06], [.45, 0, .98, 0], [.62, 0, 7.4, -.1], [.8, 0, 13, -.2], [1.0, 0, HI - .9, -.3], [1.25, 0, HI, -.34], [1.5, .02, HI - .04, -.26], [1.62, .03, HI - .08, -.2], [2.5, 0, HI, -.34]],
  tilt: [[0, -6, 0], [.24, 0, 0], [.45, 4, 0], [.62, 9, 0], [1.0, -8, 0], [1.34, -5, -6], [1.52, 5, 5], [1.66, 6, 8], [2.1, 2, 0], [2.5, 2, 0]], shock: { Relbow: -160, twist: -60, headPitch: 90 },
  feet: { L: [-.02, .43, .13, .16, 8, 50], R: [0, .45, -.14, -.16, -14, 56] } };
// both hands for the ankles
const STOOP = { pelvisPitch: 46, bend: 34, headPitch: -40, ...both({ raise: 104, swing: 12, elbow: 14, elbowOut: 24, palm: 50, fist: .15, reach: 18 }), ...legs(104, 96, 92, 104, both({ out: 14, kneeOut: 14 })) };
const YANK = { pelvisPitch: 20, bend: 12, headPitch: -20, ...both({ raise: 70, swing: 12, elbow: 20, elbowOut: 28, palm: 60, fist: .9, reach: 4, shrug: 4 }), ...legs(66, 78, 56, 82, both({ out: 12, kneeOut: 12 })) };
const HAUL = { pelvisPitch: -6, bend: -12, headPitch: -20, ...both({ raise: 66, swing: 12, elbow: 14, elbowOut: 26, palm: 60, fist: .9, shrug: -8 }), ...legs(-6, 8, 30, 66, both({ point: 58, out: 4 })) };
export const FEET_ = { start: -.3, len: 1.5, turnIn: .28, reach: .84, events: [[0, 'land'], [.15, 'grab'], [.46, 'off']],
  keys: [[-.06, { ...COMING, ...arm('L', 72, 10, 24, 24, 60, { fist: .1, reach: 8 }), ...arm('R', 72, 10, 24, 24, 60, { fist: .1, reach: 8 }) }], [.13, STOOP], [.2, STOOP], [.36, YANK], [.54, HAUL], [.95, HAUL], [1.5, { ...CARRY, ...both({ raise: 60, swing: 10, elbow: 24, elbowOut: 26, palm: 60, fist: .9 }) }]],
  hips: [[0, 0, .84, -.02], [.13, 0, .46, .0], [.2, 0, .46, -.02], [.36, 0, .72, -.14], [.46, 0, .97, -.14], [.62, 0, 3.9, -.2], [.82, 0, 7.6, -.2], [1.15, 0, 10.9, -.2], [1.5, 0, 12, -.2]], tilt: [[0, -6, 0], [.2, 4, 0], [.36, -10, 0], [.55, 5, 0], [1.1, -9, 0], [1.5, -7, 0]], feet: { L: [-.02, .45, .17, .1, 14, 50], R: [0, .47, -.17, -.12, -16, 56] } };
export const armedFor = (x, w, P = COMING) => Float64Array.from(x, (v, i) => mix(v, P[NAMES[i]] || 0, w));
// Straight through: forearms crossed in front of the head, everything drawn in, and out on the other side it all flies open;
// he brakes, turning, and looks at what is left of it
const cross = (raise, elbow, more = {}) => ({ ...arm('L', raise, -34, elbow, 30, 40, { fist: 1, shrug: 10, reach: 14, wrist: 4, ...more }), ...arm('R', raise - 7, -40, elbow - 5, 34, 40, { fist: 1, shrug: 10, reach: 20, wrist: 4, ...more }) });
const DART = { bend: -8, headPitch: -44, ...both({ raise: 4, swing: 60, elbow: 6, elbowOut: 20, palm: 60, fist: .9, shrug: -8 }), ...legs(-6, 6, -2, 12, both({ point: 68, out: 1, kneeOut: 1 })) };
const GUARD = { pelvisPitch: 6, bend: 16, headPitch: -18, ...cross(118, 112), ...legs(20, 40, 44, 78, both({ point: 60, out: 3, kneeOut: 3 })) };
const BALL = { pelvisPitch: 12, bend: 30, headPitch: 6, ...cross(112, 124), ...legs(50, 72, 70, 104, both({ point: 50, out: 5 })) };
const BURST = { pelvisPitch: -12, bend: -26, headPitch: -22, ...arm('L', 92, 112, 14, 14, 30, { fist: .1, shrug: 4, reach: -24, wrist: -16 }), ...arm('R', 78, 118, 22, 14, 34, { fist: .1, shrug: 4, reach: -24, wrist: -16 }), ...legs(-18, 26, 6, 44, both({ point: 62, out: 13 })) };
const SKID = { pelvisPitch: 4, pelvisYaw: 14, bend: 10, twist: 26, side: 6, headPitch: 2, headYaw: 44, ...arm('L', 62, 96, 30, 16, 40, { spread: 10, fist: .15, wrist: -14 }), ...arm('R', 58, 44, 36, 20, 50, { fist: .2, wrist: -14 }), ...legs(52, 40, 30, 62, both({ point: 14, out: 14 })) };
const LOOK = { pelvisPitch: 1, bend: 4, twist: 4, headPitch: 10, headYaw: 4, ...arm('L', 20, 70, 30, 20, 26, { spread: 12, fist: .7 }), ...arm('R', 24, 60, 36, 20, 30, { spread: 12, fist: .8 }), ...legs(8, 18, 26, 52, both({ point: 36 })) };
export const RAM_ = { start: -.5, len: 1.9, hit: 0, stop: .045, turnIn: .4, shock: { Lraise: 200, Rraise: 240, Lelbow: -300, Relbow: -300, bend: -200, headPitch: 120 }, events: [[0, 'hit']],
  keys: [[-.3, DART], [-.11, GUARD], [.02, BALL], [.15, BURST], [.3, { ...BURST, headPitch: -8, bend: -14 }], [.56, SKID], [.98, { ...LOOK, headYaw: 16, twist: 14 }], [1.4, LOOK], [1.9, POSES.hover]],
  hips: [[-.1, 0, -.1, -8.2], [0, 0, 0, 0], [.1, 0, .1, 7.6], [.3, 0, .5, 17], [.6, 0, 1.1, 23], [1, 0, 1.5, 25], [1.9, 0, 1.4, 25.2]],
  tilt: [[-.3, 84, 0], [0, 80, 0], [.16, 66, 0], [.34, 30, 4], [.56, -26, 14], [.8, -16, 9], [1.15, 3, 0], [1.9, 2, 0]], turn: [[.34, 0], [.62, 60], [1.02, 178], [1.3, 180]] };
// Hammer: over it, both fists together behind his head, and down
const clasp = (raise, elbow, more = {}) => both({ raise, swing: -4, elbow, elbowOut: 22, palm: 88, fist: 1, reach: 10, shrug: 8, ...more });
const OVER = { pelvisPitch: -10, bend: -10, headPitch: 26, ...clasp(120, 60), ...legs(10, 50, 28, 76, both({ point: 50 })) };
const HIGH = { pelvisPitch: -20, bend: -34, headPitch: 34, ...clasp(176, 74, { reach: 0, shrug: 16 }), ...legs(-22, 66, -10, 92, both({ point: 58, out: 9, kneeOut: 9 })) };
const HAMMER = { pelvisPitch: 26, bend: 40, headPitch: -14, ...clasp(92, 6, { reach: 26, shrug: -4 }), ...legs(46, 40, 26, 58, both({ point: 44, out: 9 })) };
const DOWN = { pelvisPitch: 30, bend: 46, headPitch: -10, ...clasp(58, 10, { reach: 18, shrug: -6 }), ...legs(30, 46, 8, 60, both({ point: 50, out: 9 })) };
const WATCH = { pelvisPitch: 4, bend: 12, headPitch: 32, ...arm('L', 30, 62, 34, 20, 30, { spread: 14, fist: .7 }), ...arm('R', 34, 54, 40, 20, 34, { spread: 13, fist: .8 }), ...legs(10, 22, 30, 58, both({ point: 36 })) };
export const HAMMER_ = { start: -.62, len: 1.7, hit: 0, stop: .07, turnIn: .34, shock: { bend: 90, headPitch: 260, Lshrug: 160, Rshrug: 160, Lknee: 260, Rknee: 220 }, events: [[0, 'hit']], clasp: [-.5, .22],
  keys: [[-.4, OVER], [-.16, HIGH], [-.1, HIGH], [0, HAMMER], [.12, DOWN], [.32, DOWN], [.72, WATCH], [1.2, WATCH], [1.7, POSES.hover]],
  hips: [[-.4, 0, 2.1, -1.0], [-.16, 0, 2.7, -.86], [0, 0, .46, -.56], [.14, 0, -.25, -.6], [.34, 0, -.05, -.75], [.8, 0, 1.1, -1], [1.7, 0, 1.2, -1]],
  tilt: [[-.4, 0, 0], [-.16, -14, 0], [0, 22, 0], [.12, 30, 0], [.4, 12, 0], [.8, -2, 0], [1.7, 2, 0]] };
