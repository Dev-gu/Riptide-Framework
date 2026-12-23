// Riptide Motion: on foot. Idle, walking up to sprinting, strafing, crouching, jumping, falling, rolling, vaulting, climbing
// and aiming. No renderer and no game in here: numbers in, bone turns out, like fight.js, whose body it uses.
//
// What makes it a walk and not a loop:
//  - There is no cycle that plays. Speed sets how often a step comes and how long a foot stays down; each foot then stands on
//    one spot in the world until the body has passed over it, and swings to where the body is going to be.
//  - The hips are a weight on springs: they rise and sink with each step, give way when he lands and lean into a start or stop.
//  - Hips, chest and arms turn against each other from the same clock as the feet, so they can't drift apart.
// Because it is the same body as in fight.js, a punch can start in the middle of a run and hands back to it.
import { Fighter, RIG, SPRING } from './fight.js';
import { NAMES, POSES, Q, V } from './motion.js';
export { RIG };
const D = Math.PI / 180, N = NAMES.length, IX = Object.fromEntries(NAMES.map((n, i) => [n, i])), SIDES = ['L', 'R'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const both = o => { const r = {}; for (const k in o) r['L' + k] = r['R' + k] = o[k]; return r; };
const arr = p => Float64Array.from(NAMES, n => p[n] || 0);

export const SPEED = { walk: 1.45, jog: 3.1, run: 5, sprint: 7.6, crouch: 1.3, aim: 1.5, back: 2.2 }; // m/s
// Everything a pace has, by speed. steps: per second. duty: how much of its cycle a foot is down. h: hip height (1 = standing). bob: how far
// the hips go up and down (+ highest over the foot, as in walking; - lowest there, as in running). ahead: how much of its way over the ground
// lies in front of the hips. lift / kick: how high the ball of the foot goes, and the most the foot is pitched. off: heel at push-off. toe: toes up at landing.
const GAIT = [
  { v: 0,   steps: 1.45, duty: .70, h: .988, bob: .006, ahead: .52, lift: .035, kick: 22, off: 16, toe: 5,  lean: 0,  arm: 4,  armAt: 4,  elbow: 20, pump: 3,  yaw: 2,  twist: 2,  roll: 1.5, sway: .02 },
  { v: 1.45, steps: 1.86, duty: .62, h: .968, bob: .017, ahead: .53, lift: .055, kick: 50, off: 38, toe: 17, lean: 2,  arm: 21, armAt: 3,  elbow: 21, pump: 9,  yaw: 6,  twist: 6,  roll: 3.5, sway: .024 },
  { v: 3.1, steps: 2.62, duty: .39, h: .935, bob: -.034, ahead: .42, lift: .21, kick: 74, off: 50, toe: 7,  lean: 6,  arm: 27, armAt: 0,  elbow: 78, pump: 12, yaw: 8,  twist: 9,  roll: 4, sway: .012 },
  { v: 5,   steps: 2.88, duty: .29, h: .925, bob: -.042, ahead: .39, lift: .33, kick: 98, off: 56, toe: 5,  lean: 9,  arm: 38, armAt: -2, elbow: 86, pump: 15, yaw: 10, twist: 12, roll: 4, sway: .008 },
  { v: 7.6, steps: 3.75, duty: .235, h: .925, bob: -.034, ahead: .36, lift: .42, kick: 112, off: 60, toe: -6, lean: 14, arm: 54, armAt: -4, elbow: 92, pump: 18, yaw: 12, twist: 14, roll: 4, sway: .004 },
];
const gaitAt = v => { let i = 0; while (i < GAIT.length - 2 && v > GAIT[i + 1].v) i++; const a = GAIT[i], b = GAIT[i + 1], t = clamp((v - a.v) / (b.v - a.v), 0, 1), o = {}; for (const k in a) o[k] = mix(a[k], b[k], t); return o; };

// what the legs and arms do off the ground, and the shapes the whole body takes for a while
const P = {
  jump: { pelvisPitch: 2, bend: -4, headPitch: -2, Lraise: 46, Lswing: 66, Lspread: 12, Lelbow: 48, Rraise: 38, Rswing: 74, Rspread: 14, Relbow: 56, ...both({ elbowOut: 18, palm: 30, fist: .3 }), Lhip: 46, Lknee: 72, Lout: 4, Lpoint: 22, Rhip: -2, Rknee: 26, Rout: 4, Rpoint: 44 },
  leap: { pelvisPitch: 8, bend: 6, headPitch: -8, Lraise: -26, Lswing: 16, Lspread: 14, Lelbow: 62, Rraise: 62, Rswing: 24, Rspread: 8, Relbow: 78, ...both({ elbowOut: 16, palm: 36, fist: .45 }), Lhip: 68, Lknee: 66, Lout: 4, Lpoint: 10, Rhip: -24, Rknee: 46, Rout: 4, Rpoint: 46 },
  fall: { pelvisPitch: 6, bend: 6, headPitch: 14, Lraise: 74, Lswing: 84, Lspread: 8, Lelbow: 34, Rraise: 64, Rswing: 92, Rspread: 10, Relbow: 42, ...both({ elbowOut: 24, palm: 40, wrist: -14, fist: .15, kneeOut: 8 }), Lhip: 34, Lknee: 48, Lout: 9, Lpoint: 18, Rhip: 14, Rknee: 40, Rout: 10, Rpoint: 26 },
  land: { pelvisPitch: 22, bend: 20, headPitch: -24, ...both({ raise: 30, swing: 62, spread: 14, elbow: 42, elbowOut: 22, palm: 30, fist: .3 }) },
  hard: { pelvisPitch: 30, bend: 34, headPitch: -8, Lraise: 56, Lswing: 30, Lspread: 8, Lelbow: 14, Lpalm: 60, Lfist: .1, Rraise: 14, Rswing: 80, Rspread: 26, Relbow: 44, ...both({ elbowOut: 22 }) },
  ball: { pelvisPitch: 26, bend: 62, headPitch: 48, ...both({ raise: 62, swing: 22, spread: 2, elbow: 92, elbowOut: 24, palm: 50, fist: .4, hip: 112, knee: 124, out: 7, kneeOut: 6, point: 18 }), Rhip: 96, Rknee: 132 },
  crouch: { pelvisPitch: 24, bend: 25, headPitch: -2, ...both({ raise: 26, swing: 30, spread: 7, elbow: 62, elbowOut: 18, palm: 34, fist: .5 }) },
  vault: { pelvisPitch: 14, bend: 22, side: 14, twist: 8, headPitch: -20, Lraise: 52, Lswing: 40, Lspread: 8, Lelbow: 16, Lpalm: 70, Lfist: .05, Rraise: 40, Rswing: 82, Rspread: 16, Relbow: 48, RelbowOut: 20, Rpalm: 30, Rfist: .3, Lhip: 116, Lknee: 136, Lout: 12, Lpoint: 6, Rhip: 122, Rknee: 128, Rout: 5, Rpoint: 6 },
  hang: { pelvisPitch: 4, bend: 4, headPitch: -20, ...both({ raise: 158, swing: 24, spread: 6, elbow: 18, elbowOut: 26, palm: 58, shrug: 12, fist: .55, point: 34, out: 5, kneeOut: 6 }), Lhip: 24, Lknee: 48, Rhip: 8, Rknee: 26 },
  over: { pelvisPitch: 38, bend: 26, headPitch: -34, ...both({ raise: 34, swing: 34, spread: 14, elbow: 58, elbowOut: 30, palm: 64, fist: .1, out: 8, kneeOut: 10 }), Lhip: 104, Lknee: 116, Lpoint: 8, Rhip: 22, Rknee: 44, Rpoint: 30 },
};
const POSE = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, arr(p)])), STAND = arr(POSES.stand);
const LIMBS = ['L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm', 'L_Hand', 'R_Hand', 'L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'L_Foot', 'R_Foot'], AFTER = { L_Hand: ['L_Fingers', 'L_Thumb'], R_Hand: ['R_Fingers', 'R_Thumb'], L_Foot: ['L_Toe0'], R_Foot: ['R_Toe0'] };
const LEG = /^[LR](hip|out|kneeOut|knee|point|flat)$/;
const hermite = (p0, m0, p1, m1, u) => { const a = u * u, b = a * u; return (2 * b - 3 * a + 1) * p0 + (b - 2 * a + u) * m0 + (-2 * b + 3 * a) * p1 + (b - a) * m1; };

export class Walker extends Fighter {
  constructor(rig = RIG) { super(rig); this.stand(); }
  // back to standing still at a place. pos: on the ground
  stand(pos = [0, 0, 0], yaw = 0) {
    const h = this.rig.h; this.base = pos[1]; this.reset({ yaw, hips: [pos[0], h, pos[2]] }); // base: how high the ground is he is on; everything else counts from there
    this.k = h / .95; this.vel = [0, 0]; this.speed = 0; this.phase = 0; this.going = false; this.y = h; this.yv = 0; this.how = 'foot'; this.since = 0; this.air = false; this.stance = 0; this.aiming = 0; this.kickback = 0; this.off = 0; this.was_ = this.left_ = null; this.turned_ = 0; this.push = [0, 0]; this.tilt = 0; this.hang_ = null; this.events = []; this.pace = gaitAt(0); this.age = 0; this.wait = 0; this.lead = 1; this.shape = null; this.shapeW = 0; this.cool = 0; this.bank = 0; this.pitchAt = 0;
    for (const f of SIDES) Object.assign(this.feet[f], { down: true, u: 0, rel: null, step: null }); return this;
  }
  get pos() { return [this.hips[0], this.base, this.hips[2]]; }
  get grounded() { return this.how !== 'air' && this.how !== 'vault' && this.how !== 'climb'; }
  get busy() { return this.how !== 'foot' || !!this.move; }
  // the ground is somewhere else now (a roof's edge, a kerb): same place in the world, counted from the new ground
  ground(y) {
    const d = this.base - y; if (Math.abs(d) < 1e-4) return; this.base = y; this.hips[1] += d; this.y += d; for (const f of SIDES) this.feet[f].p[1] += d;
    if (d > .45 && this.how === 'foot') { this.move = null; this.how = 'air'; this.since = 0; this.yv = 0; this.lead = this.phase < .5 ? 1 : -1; this.dropped = true; this.ran = this.speed > 2; } else if (this.how === 'foot') for (const f of SIDES) this.feet[f].p[1] = Math.max(0, this.feet[f].p[1] - d); // a step: the springs take it
  }
  // something is in the way: he is that much further over, and a foot that is in the air with him
  shove(dx, dz) { this.hips[0] += dx; this.hips[2] += dz; if (this.was_) this.was_.ok = true; }
  // from a run he goes off the foot that is under him next; from standing he sinks first
  jump(up = 4.3) { if (this.how !== 'foot' || this.cool > 0) return false; this.move = null; this.up = up; this.since = 0; if (this.speed > 2 && this.going) this.off = .34; else this.how = 'coil'; return true; }
  leave() { this.how = 'air'; this.since = 0; this.off = 0; this.yv = this.up; this.ran = this.speed > 2; this.dropped = false; this.events.push('jump'); }
  roll() { if (this.how !== 'foot') return false; this.move = null; this.how = 'roll'; this.since = 0; this.spin = 0; if (this.speed < 1) this.vel = [Math.sin(this.yaw) * 2.5, Math.cos(this.yaw) * 2.5]; return true; }
  // wall: { at: [x, z] the point of its near face in front of him, n: [x, z] pointing away from it towards him, h: height above his ground, deep }
  vault(wall) { if (this.how !== 'foot') return false; this.move = null; this.how = 'vault'; this.since = 0; this.wall = wall; this.from = [...this.hips]; this.faceTo = Math.atan2(-wall.n[0], -wall.n[1]); this.goes = Math.max(3.4, Math.min(5.5, this.speed)); return true; }
  climb(wall) { if (this.how !== 'foot') return false; this.move = null; this.how = 'climb'; this.since = 0; this.wall = wall; this.from = [...this.hips]; this.faceTo = Math.atan2(-wall.n[0], -wall.n[1]); return true; }
  shoot() { if (this.aiming < .8 || this.kickback > .5) return false; this.kickback = 1; this.v[IX.bend] -= 60; this.v[IX.headPitch] -= 50; for (const s of SIDES) { this.v[IX[s + 'shrug']] += 130; } this.events.push('shot'); return true; }
  // a punch or kick out of any pace; the body keeps where it is and how fast it goes
  strike(name, target, high) { if (this.how !== 'foot') return false; const yaw = target ? Math.atan2(target[0] - this.hips[0], target[2] - this.hips[2]) : this.yaw; this.hips[1] = this.y; this.begin(name, target, yaw, high); this.going = false; this.stance = 0; return true; }

  // one picture. i: { move: [x, z] the speed wanted in the world (m/s), face: heading to turn to, crouch, aim, pitch: aim up (deg) }
  tick(dt, i = {}) { this.in = i; this.events = []; return this.step(dt); }
  sub(dt) {
    const k = this.k, inp = this.in || {}; this.age += dt; this.since += dt; this.cool -= dt;
    if (this.move) { // fight.js has the body
      super.sub(dt); this.vel = [this.hv[0], this.hv[2]]; this.y = this.hips[1]; this.yv = this.hv[1]; this.speed = Math.hypot(...this.vel);
      if (!this.move) this.rest(); return;
    }
    const foot = this.how === 'foot' || this.how === 'coil', h = this.rig.h, want = inp.move || [0, 0];
    // ---- where to, how fast ----
    this.stance += ((inp.crouch && foot ? 1 : 0) - this.stance) * (1 - Math.exp(-7 * dt)); this.aiming += ((inp.aim && foot ? 1 : 0) - this.aiming) * (1 - Math.exp(-11 * dt)); this.kickback *= Math.exp(-9 * dt);
    const was = [...this.vel]; let rate = this.how === 'air' ? 1.2 : this.how === 'land' ? 5 : Math.hypot(...want) > this.speed ? 8.5 : 10.5; // m/s2
    if (this.how === 'roll') { const l = Math.hypot(...this.vel) || 1, s = this.since < .55 ? Math.max(3.4, Math.min(5, l)) : l; this.vel = this.vel.map(v => v / l * s); } else if (this.how === 'foot' || this.how === 'coil' || this.how === 'air' || this.how === 'land') {
      const w = this.how === 'land' && this.heavy ? [0, 0] : want, d = [w[0] - this.vel[0], w[1] - this.vel[1]], l = Math.hypot(...d), m = Math.min(l, rate * dt * (.35 + Math.min(1, l))); if (l > 1e-6) this.vel = this.vel.map((v, j) => v + d[j] / l * m); }
    this.speed = Math.hypot(...this.vel); const acc = this.vel.map((v, j) => (v - was[j]) / dt); this.push = this.push.map((a, j) => a + (clamp(acc[j], -14, 14) - a) * (1 - Math.exp(-9 * dt)));
    if (inp.face !== undefined && this.how !== 'roll' || this.faceTo !== undefined) { const off = wrap((this.faceTo ?? inp.face) - this.yaw), most = (this.aiming > .5 ? 540 : mix(420, 230, smooth(2, 7, this.speed))) * D; const to = clamp(off * 9, -most, most); this.turned_ += (to - this.turned_) * (1 - Math.exp(-16 * dt)); } else this.turned_ *= Math.exp(-12 * dt);
    if (this.how === 'roll') this.turned_ = 0; const dy = this.turned_ * dt; this.yaw = wrap(this.yaw + dy);
    if (this.how !== 'vault' && this.how !== 'climb') { this.hips[0] += this.vel[0] * dt; this.hips[2] += this.vel[1] * dt; }
    const F = [Math.sin(this.yaw), Math.cos(this.yaw)], Lf = [F[1], -F[0]], fw = this.vel[0] * F[0] + this.vel[1] * F[1], sd = this.vel[0] * Lf[0] + this.vel[1] * Lf[1]; // how much of it is forwards, and to his left
    const g = this.pace = gaitAt(this.speed / k), pf = this.push[0] * F[0] + this.push[1] * F[1], ps = this.push[0] * Lf[0] + this.push[1] * Lf[1];
    const lateral = this.speed > .1 ? Math.abs(sd) / this.speed : 0; g.steps *= 1 + .35 * lateral; if (fw < 0) { g.toe *= .2; g.kick *= .5; g.off *= .5; } g.lift *= 1 - .6 * this.stance; if (lateral) { g.kick *= 1 - .5 * lateral; g.off *= 1 - .4 * lateral; g.toe *= 1 - .8 * lateral; }
    this.modes(dt, F, Lf);
    // ---- the hips: a weight on a spring ----
    if (this.how === 'foot' || this.how === 'coil' || this.how === 'land') {
      const beat = Math.cos(4 * Math.PI * (this.phase - g.duty / 2)), low = this.how === 'coil' ? .8 : this.how === 'land' ? (this.heavy ? mix(.54, .97, smooth(.2, .85, this.since)) : .95) : 1;
      const lively = this.going ? 1 : 0; this.bobW = (this.bobW || 0) + (lively - (this.bobW || 0)) * (1 - Math.exp(-8 * dt)); let to = h * (g.h * low - .285 * this.stance - .02 * this.aiming) - Math.abs(pf) * .0035 * k; if (!this.going) to += Math.sin(this.age * 1.7) * .0022;
      const hz = this.how === 'coil' ? 4.2 : this.how === 'land' ? 2.5 : 3.1, w = hz * 6.2832; this.yv += (w * w * (to - this.y) - 2 * .82 * w * this.yv) * dt; this.y += this.yv * dt; this.y = Math.max(this.y, h * .4); this.hips[1] = this.y + g.bob * k * beat * this.bobW * (1 - .5 * this.stance);
    }
    // ---- the clock, and the feet ----
    if (this.how === 'foot') { this.stepping(dt, g, F, Lf);
      if (this.off > 0) { this.off -= dt; for (const f of SIDES) { const o = this.feet[f], at = (o.p[0] - this.hips[0]) * F[0] + (o.p[2] - this.hips[2]) * F[1]; if (o.down && at < -.04 * k && at > -.4 * k || this.off <= 0 && f === 'R') { this.lead = f === 'L' ? -1 : 1; this.y = this.hips[1]; this.leave(); break; } } } } else if (this.how !== 'coil' && this.how !== 'land') this.phase = (this.phase + dt * .2) % 1;
    // ---- chest, head and arms: springs, after the clock ----
    this.upper(dt, g, fw, sd, pf, ps);
    this.time += dt; this.soft = 1; this.hv = [this.vel[0], this.yv, this.vel[1]];
  }
  rest() { // out of a punch, back on his feet
    this.phase = 0; this.going = false; this.y = this.hips[1]; for (const f of SIDES) Object.assign(this.feet[f], { down: true, step: null, free: 0, on: 1, p: [this.feet[f].p[0], 0, this.feet[f].p[2]] });
  }
  // everything that is not standing or going somewhere
  modes(dt, F, Lf) {
    const h = this.rig.h, k = this.k, t = this.since;
    if (this.how === 'coil') { if (t > .16) { this.y = this.hips[1]; this.lead = 1; this.leave(); } }
    else if (this.how === 'air') {
      this.yv -= 9.81 * dt; this.y += this.yv * dt; this.hips[1] = this.y; const legs = h * .93, left = this.yv > 0 || this.y > legs ? (this.yv + Math.sqrt(Math.max(0, this.yv * this.yv + 2 * 9.81 * (this.y - legs)))) / 9.81 + (this.yv > 0 ? .2 : 0) : 0;
      for (const f of SIDES) this.dangle(f, left, F, Lf); 
      if (this.yv < 0 && this.y <= legs) { const v = -this.yv; this.fell = v; this.events.push(v > 9 ? 'heavy' : 'land'); this.since = 0; this.cool = .12; this.heavy = v > 7.5; this.yv = -Math.min(v, 9.5) * .8;
        for (const f of SIDES) Object.assign(this.feet[f], { down: true, step: null, free: 0, on: 1, heel: 0 }), this.feet[f].p[1] = 0;
        if (v > 7.5 && this.speed > 2.5) { this.how = 'roll'; this.spin = 0; } else if (this.speed > 1.6 && !this.heavy) { this.how = 'foot'; this.begun(this.speed); } else this.how = 'land'; }
    } else if (this.how === 'land') { if (t > (this.heavy ? .75 : .2)) { this.how = 'foot'; this.going = false; } }
    else if (this.how === 'roll') { // over one shoulder: the whole body goes round once, staying on the ground
      const T = .72, u = clamp(t / T, 0, 1); this.spin = 360 * (u < .5 ? 2 * u * u * .9 + .1 * u : 1 - (2 * (1 - u) ** 2 * .9 + .1 * (1 - u))); this.yv = 0; this.y = h * mix(.62, .36, Math.sin(Math.PI * Math.min(1, u * 1.1))); this.hips[1] = this.y; const out = smooth(.74, 1, u);
      for (const f of SIDES) { const o = this.feet[f], m = f === 'L' ? 1 : -1; o.free = 1 - out; o.on = 0; o.p = [this.hips[0] + Lf[0] * m * .13 * k + F[0] * (.1 + m * .08) * k, 0, this.hips[2] + Lf[1] * m * .13 * k + F[1] * (.1 + m * .08) * k]; o.yaw = this.yaw + m * 8 * D; o.heel = 0; }
      if (u >= 1) { this.how = 'foot'; this.spin = 0; this.yv = .2; this.cool = .15; for (const f of SIDES) Object.assign(this.feet[f], { down: true, step: null, free: 0, on: 1 }); this.begun(this.speed); this.events.push('up'); }
    } else if (this.how === 'vault') { // a hand on top, both legs through beside it
      const w = this.wall, gap = (this.from[0] - w.at[0]) * w.n[0] + (this.from[2] - w.at[1]) * w.n[1], T = this.lasts = (gap + (w.deep || .3) + .75 * k) / (this.goes * .92), u = clamp(t / T, 0, 1), start = this.from, end = [w.at[0] - w.n[0] * ((w.deep || .3) + .75 * k), 0, w.at[1] - w.n[1] * ((w.deep || .3) + .75 * k)], up = w.h + .36 * k; this.hips = [mix(start[0], end[0], u), 0, mix(start[2], end[2], u)];
      const y0 = start[1], peak = Math.max(up, y0 + .05), whole = Math.hypot(end[0] - start[0], end[2] - start[2]), over = whole - (w.deep || .3) - .75 * k, u1 = clamp((over - .3 * k) / whole, .16, .5), u2 = clamp((over + (w.deep || .3) + .12 * k) / whole, u1 + .05, .86), a = u < u1 ? mix(y0, peak, Math.sin(u / u1 * Math.PI / 2)) : u < u2 ? peak : mix(h * .9, peak, Math.cos((u - u2) / (1 - u2) * Math.PI / 2)); this.y = this.hips[1] = a; const hx = V.mul([w.n[0], 0, w.n[1]], -.1 * k), side = [Lf[0] * .26 * k, 0, Lf[1] * .26 * k], l = Math.min(1, .14 / .14);
      this.hold2 = { L: { p: [w.at[0] + hx[0] + side[0], w.h + .03, w.at[1] + hx[2] + side[2]], w: smooth(u1 * .5, u1, u) * (1 - smooth(u2 - .04, u2 + .1, u)) * l } }; for (const f of SIDES) this.dangle(f, (1 - u) * T, F, Lf);
      this.vel = [-w.n[0] * this.goes * .92, -w.n[1] * this.goes * .92]; if (u >= 1) { this.hold2 = null; this.how = 'foot'; this.yv = -2.2; this.faceTo = undefined; for (const f of SIDES) Object.assign(this.feet[f], { down: true, step: null, free: 0, on: 1, heel: 0 }), this.feet[f].p[1] = 0; this.begun(this.speed); this.events.push('land'); }
    } else if (this.how === 'climb') { // up to the edge, a pull, a knee, and up
      const w = this.wall, n = [w.n[0], 0, w.n[1]], face = [w.at[0], 0, w.at[1]], edge = w.h, off = (d, y) => [face[0] + n[0] * d, y, face[2] + n[2] * d], reachY = Math.max(h, edge - .52 * k), grab = .34 + Math.max(0, edge - 1.7) * .1;
      const path = [[0, [...this.from]], [grab * .45, off(.42 * k, h * .84)], [grab, off(.34 * k, reachY)], [grab + .16, off(.33 * k, reachY - .05 * k)], [grab + .52, off(.27 * k, edge + .12 * k)], [grab + .82, off(-.12 * k, edge + .42 * k)], [grab + 1.22, off(-.42 * k, edge + h * .97)]], T = path[path.length - 1][0];
      let j = 0; while (j < path.length - 2 && t > path[j + 1][0]) j++; const A = path[Math.max(0, j - 1)], B = path[j], C = path[j + 1], E = path[Math.min(path.length - 1, j + 2)], dtt = C[0] - B[0], u = clamp((t - B[0]) / dtt, 0, 1);
      this.hips = [0, 1, 2].map(c => { const m0 = j ? (C[1][c] - A[1][c]) / (C[0] - A[0]) * dtt : 0, m1 = E === C ? 0 : (E[1][c] - B[1][c]) / (E[0] - B[0]) * dtt; return hermite(B[1][c], m0, C[1][c], m1, u); }); this.y = this.hips[1]; this.pull = smooth(grab + .12, grab + .6, t);
      const hw = smooth(grab - .12, grab, t) * (1 - smooth(grab + .72, grab + .95, t)); this.hold2 = Object.fromEntries(SIDES.map(s => { const m = s === 'L' ? 1 : -1; return [s, { p: [face[0] - n[0] * .06 * k + Lf[0] * m * .24 * k, edge + .025, face[2] - n[2] * .06 * k + Lf[1] * m * .24 * k], w: hw }]; }));
      for (const s of SIDES) { const o = this.feet[s], m = s === 'L' ? 1 : -1; if (t < grab * .45) { o.on = 1; o.free = 0; continue; } const on = s === 'L' ? smooth(grab + .5, grab + .74, t) : smooth(grab + .84, grab + 1.08, t); o.on = 0; o.free = 1 - on; o.heel = 0; o.yaw = this.yaw + m * 7 * D; if (on > 0) { o.p = [face[0] - n[0] * (.34 + (s === 'R' ? .1 : 0)) * k + Lf[0] * m * .12 * k, edge + (1 - on) * .1, face[2] - n[2] * (.34 + (s === 'R' ? .1 : 0)) * k + Lf[1] * m * .12 * k]; } }
      this.vel = [0, 0]; if (t >= T) { this.hold2 = null; this.how = 'foot'; this.faceTo = undefined; this.yv = 0; this.ground(this.base + edge); this.y = this.hips[1]; for (const f of SIDES) Object.assign(this.feet[f], { down: true, step: null, free: 0, on: 1 }), this.feet[f].p[1] = 0; this.going = false; this.events.push('up'); }
    }
  }
  // a foot in the air: it hangs from the leg's own pose, and reaches for the ground when that is near
  dangle(f, left, F, Lf) {
    const o = this.feet[f], m = f === 'L' ? 1 : -1, k = this.k, near = 1 - smooth(.02, .2, left), fore = this.ran ? (m === this.lead ? .26 : -.12) : m * .06; o.down = false; o.on = 0; o.step = null;
    o.free = 1 - near; const v = this.vel; o.p = [this.hips[0] + v[0] * left + Lf[0] * m * .13 * k + F[0] * fore * k, Math.max(0, this.hips[1] - this.rig.h * .95), this.hips[2] + v[1] * left + Lf[1] * m * .13 * k + F[1] * fore * k]; o.heel = this.ran && m === this.lead ? -8 : 14 * (1 - near); o.yaw = this.yaw + m * 7 * D;
  }
  // he starts going: the foot that is further back swings first
  begun(v) {
    const d = [this.vel[0] || Math.sin(this.yaw), this.vel[1] || Math.cos(this.yaw)], al = f => (this.feet[f].p[0] - this.hips[0]) * d[0] + (this.feet[f].p[2] - this.hips[2]) * d[1], first = al('L') < al('R') ? 'L' : 'R', g = gaitAt(v / this.k); this.going = true; this.phase = first === 'L' ? g.duty : (g.duty + .5) % 1; for (const f of SIDES) this.feet[f].step = null;
  }
  stepping(dt, g, F, Lf) {
    const k = this.k, on = this.speed > .22 || (this.in?.move && Math.hypot(...this.in.move) > .3 && this.speed > .05); if (on && !this.going) this.begun(Math.max(this.speed, .8)); if (!on && this.going && SIDES.every(f => this.feet[f].down)) { this.going = false; this.wait = .05; }
    if (!this.going) { this.fidget(dt, F, Lf); return; }
    let clock = Math.max(g.steps / 2, .7); { const top = (this.rig.thigh + this.rig.calf) * .985 + .07 * k, y = this.hips[1] - this.rig.ankle - .04 * k, most = Math.sqrt(Math.max(.02, top * top - y * y)); let past = 0; for (const f of SIDES) { const o = this.feet[f]; o.far = o.down ? Math.hypot(o.p[0] - this.hips[0], o.p[2] - this.hips[2]) - most : 0; if (o.far > 0 && (o.p[0] - this.hips[0]) * this.vel[0] + (o.p[2] - this.hips[2]) * this.vel[1] > 0) o.far = 0; past = Math.max(past, o.far); } if (past > 0) clock *= 1 + Math.min(1.8, past * 22 / k); } // a leg that runs out of length hurries the next step
    this.phase = (this.phase + clock * dt) % 1; const dir = this.speed > .05 ? this.vel.map(v => v / this.speed) : F, over = g.duty * this.speed / clock, lat = Math.abs(dir[0] * Lf[0] + dir[1] * Lf[1]);
    for (const f of SIDES) {
      const o = this.feet[f], m = f === 'L' ? 1 : -1, ph = (this.phase + (f === 'L' ? 0 : .5)) % 1, wide = mix(.085, .05, smooth(1.4, 5, this.speed)) + .05 * this.stance + .03 * this.aiming; o.free = 0;
      if (o.down ? (ph < g.duty || ph > .97) && !(o.far > .015 * k && ph > .12) : o.step && (o.step.u >= 1 || ph < o.step.ph)) {
        if (!o.down) { o.down = true; o.step = null; o.on = 1; o.p[1] = 0; this.events.push('step'); }
        const u = Math.min(1, ph / g.duty); let heel = u < .22 ? -Math.max(0, g.toe) * (1 - smooth(0, .22, u)) + Math.max(0, -g.toe) * 2 : g.toe < 0 ? 12 : 0; heel += g.off * smooth(this.speed > 2.4 ? .42 : .58, 1.02, u); o.heel += (heel - o.heel) * (1 - Math.exp(-60 * dt)); o.p[1] = Math.sin(Math.max(0, -o.heel) * D) * .2 * k; o.on = 1;
      } else {
        const T = (1 - g.duty) / clock; if (!o.step || !o.step.rel) { o.down = false; o.step = { u: 0, rel: [o.p[0] - this.hips[0], o.p[2] - this.hips[2]], y: o.p[1], heel: this.legs?.[f]?.heel ?? o.heel, yaw: o.yaw }; }
        const s = o.step; s.ph = ph; s.u = ph >= .999 ? 1 : Math.min(1, s.u + (1 - s.u) * clock * dt / Math.max(1e-3, 1 - ph)); const u = s.u, A = over * g.ahead + this.stance * .02, cross = lat * -m * .10 * k, to = [0, 1].map(c => dir[c] * A + Lf[c] * m * wide * k + F[c] * (cross + .03 * k) - this.push[c] * .022 * k), tl = Math.hypot(...to) / (.46 * k); if (tl > 1) { to[0] /= tl; to[1] /= tl; } const pull = -this.speed * T * mix(.55, .32, smooth(1.4, 5, this.speed)), rel = [0, 1].map(c => hermite(s.rel[c], dir[c] * pull, to[c], dir[c] * pull, u));
        const lift = g.lift * k * (u < .36 ? Math.sin(Math.PI / 2 * u / .36) : Math.cos(Math.PI / 2 * (u - .36) / .64) ** 1.25); o.p = [this.hips[0] + rel[0], s.y * (1 - u) + lift, this.hips[2] + rel[1]]; o.on = 0;
        const heel = u < .3 ? mix(s.heel, g.kick, smooth(0, .3, u)) : mix(g.kick, -g.toe, smooth(.3, .93, u)); o.heel = heel; o.yaw = s.yaw + wrap(this.yaw + m * 6 * D - s.yaw) * smooth(0, .8, u); o.p[1] += Math.sin(Math.max(0, -o.heel) * D) * .2 * k;
      }
      if (o.on) { const off = wrap(this.yaw + m * 6 * D - o.yaw); if (Math.abs(off) > 40 * D) o.yaw += off * (1 - Math.exp(-8 * dt)); } // turned too far for the hip: it pivots
    }
  }
  // standing: a foot that ended up in the wrong place, or that the body has turned away from, is put right, one at a time
  fidget(dt, F, Lf) {
    const k = this.k, wide = .115 + .05 * this.stance + .03 * this.aiming, stagger = .05 + .12 * this.stance + .13 * this.aiming; this.wait -= dt; let busy = null, worst = 0, who = null;
    for (const f of SIDES) {
      const o = this.feet[f], m = f === 'L' ? 1 : -1, home = [0, 1].map(c => [this.hips[0], this.hips[2]][c] + Lf[c] * m * wide * k + F[c] * (m * stagger / 2 + .03) * k), off = Math.hypot(home[0] - o.p[0], home[1] - o.p[2]), tw = wrap(this.yaw + m * (8 + 14 * this.aiming * (m < 0 ? 1 : 0)) * D - o.yaw); o.home = home; o.free = 0; o.want = this.yaw + m * (8 + 14 * this.aiming * (m < 0 ? 1 : 0)) * D;
      if (!o.down && !o.step) { o.step = { p: [...o.p], yaw: o.yaw, heel: o.heel, u: 0 }; } if (o.step && o.step.rel) o.step = { p: [...o.p], yaw: o.yaw, heel: o.heel, u: 0 }; if (o.step) busy = f; else { o.on = 1; o.p[1] = 0; o.heel *= Math.exp(-14 * dt); const bad = off / .1 / k + Math.abs(tw) / (24 * D); if (bad > 1 && bad > worst) { worst = bad; who = f; } }
    }
    if (!busy && who && this.wait <= 0) { const o = this.feet[who]; o.step = { p: [...o.p], yaw: o.yaw, heel: this.legs?.[who]?.heel ?? o.heel, u: 0 }; o.down = false; busy = who; }
    for (const f of SIDES) { const o = this.feet[f], s = o.step; if (!s) continue; const far = Math.hypot(o.home[0] - s.p[0], o.home[1] - s.p[2]); s.u += dt / (.26 + Math.min(.12, far * .3)); const u = Math.min(1, s.u), e = smooth(0, 1, u); o.p = [mix(s.p[0], o.home[0], e), mix(s.p[1], 0, e) + (.03 + Math.min(.05, far * .15)) * k * Math.sin(Math.PI * u), mix(s.p[2], o.home[1], e)]; o.yaw = s.yaw + wrap(o.want - s.yaw) * e; o.heel = mix(s.heel, 0, e) + 24 * Math.sin(Math.PI * u) * (1 - u); o.on = 0; if (u >= 1) { o.step = null; o.down = true; o.on = 1; o.p[1] = 0; o.heel = 0; this.wait = .04; } }
  }
  upper(dt, g, fw, sd, pf, ps) {
    const S = this.x, U = this.v, w = this.want_ ||= new Float64Array(N), c = Math.cos(2 * Math.PI * (this.phase + .02)), s2 = Math.sin(2 * Math.PI * this.phase), on = this.bobW || 0, dir = this.speed > .1 ? clamp(fw / this.speed, -1, 1) : 1, t = this.age, foot = this.how === 'foot' || this.how === 'coil' || this.how === 'land';
    w.set(STAND); const T = (n, d) => { w[IX[n]] += d; }, B = (p, a, only) => { if (a > .001) for (let i = 0; i < N; i++) if (!only || only(NAMES[i])) w[i] = mix(w[i], p[i], a); };
    // the clock: the left foot lands at 0. The hip on that side is in front then, and that arm behind.
    const sw = on * (.35 + .65 * Math.abs(dir)) * (dir < 0 ? -.6 : 1), run = smooth(1.8, 3.2, this.speed);
    for (const s of SIDES) { const m = s === 'L' ? 1 : -1, a = -c * m; const set = (n, v) => { w[IX[s + n]] = mix(w[IX[s + n]], v, on); }; set('raise', g.armAt + g.arm * a * (sw < 0 ? -1 : 1) * Math.abs(sw)); set('swing', mix(24, 16, run)); set('spread', mix(9, 11, run)); set('elbow', g.elbow + g.pump * a * sw); set('elbowOut', mix(14, 20, run)); set('palm', mix(14, 34, run)); set('fist', mix(.32, .62, run)); set('reach', 5 * a * sw * run); set('wrist', mix(3, 0, run)); }
    T('pelvisYaw', -g.yaw * c * sw); T('twist', (g.yaw + g.twist) * c * sw); T('pelvisRoll', -g.roll * s2 * on); T('side', g.roll * s2 * on * .9);
    T('pelvisPitch', on * g.lean * .5 * dir + clamp(pf * 1.1, -11, 12)); T('bend', on * g.lean * .55 * dir + clamp(pf * .7, -8, 7)); T('side', clamp(ps * 1.3, -12, 12)); T('pelvisRoll', clamp(ps * .9, -8, 8));
    // standing about: he breathes, shifts his weight and looks around a little
    const idle = 1 - on, br = Math.sin(t * 1.75); T('bend', -br * 1.1); T('Lshrug', br * 1.3); T('Rshrug', br * 1.3); const wander = (a, b, o) => Math.sin(t * a + o) * .6 + Math.sin(t * b + o * 2.3) * .4;
    T('headYaw', idle * 9 * wander(.31, .73, 1)); T('headPitch', idle * 2.5 * wander(.43, .91, 4)); T('pelvisRoll', idle * 2.2 * wander(.27, .5, 2)); T('side', -idle * 2.2 * wander(.27, .5, 2)); T('Lelbow', idle * 3 * wander(.5, 1.1, 0)); T('Relbow', idle * 3 * wander(.46, 1.2, 3)); T('twist', idle * 1.8 * wander(.36, .8, 5));
    if (this.stance > .001) { const cr = POSE.crouch; for (let i = 0; i < N; i++) if (!LEG.test(NAMES[i])) w[i] = mix(w[i], cr[i] + (w[i] - STAND[i]) * .4, this.stance); }
    if (this.how === 'coil') { B(POSE.land, .8, n => !LEG.test(n)); T('Lraise', -44); T('Rraise', -44); }
    if (this.how === 'land') B(this.heavy ? POSE.hard : POSE.land, (this.heavy ? 1 : .5) * (1 - smooth(this.heavy ? .3 : .05, this.heavy ? .75 : .2, this.since)), n => !LEG.test(n));
    const flip = p => this.lead > 0 ? p : NAMES.reduce((o, n, i) => { const m = /^([LR])([a-z]\w*)$/.exec(n); o[i] = m ? p[IX[(m[1] === 'L' ? 'R' : 'L') + m[2]]] : ['side', 'twist', 'headRoll', 'headYaw', 'pelvisRoll', 'pelvisYaw'].includes(n) ? -p[i] : p[i]; return o; }, new Float64Array(N));
    if (this.how === 'air') { const late = smooth(.45, 1.1, this.since) * smooth(-2, -6, this.yv); B(flip(this.ran ? POSE.leap : POSE.jump), 1); B(POSE.fall, Math.max(late, this.dropped ? 1 : 0)); if (late) for (const s of SIDES) { const m = s === 'L' ? 0 : 2; T(s + 'raise', 14 * late * Math.sin(t * 7 + m)); T(s + 'swing', 16 * late * Math.cos(t * 7 + m)); T(s + 'knee', 10 * late * Math.sin(t * 6 + m)); } }
    if (this.how === 'roll') B(POSE.ball, 1 - smooth(.52, .72, this.since)); if (this.how === 'vault') { B(POSE.vault, 1); const e = smooth(.62, .9, this.since / this.lasts); if (e) for (const s of SIDES) { T(s + 'hip', (s === 'L' ? -84 : -96) * e); T(s + 'knee', (s === 'L' ? -96 : -92) * e); } }
    if (this.how === 'climb') { B(POSE.hang, 1 - this.pull); { const e = 1 - smooth(.06, .3, this.since); T('Lelbow', 112 * e); T('Relbow', 112 * e); } B(POSE.over, this.pull * (1 - smooth(1.15, 1.6, this.since))); }
    if (this.aiming > .001) { const a = this.aiming; T('pelvisYaw', -14 * a); T('twist', 4 * a); for (const [n, v] of [['Rraise', 84], ['Rswing', 6], ['Relbow', 22], ['RelbowOut', 34], ['Rpalm', 82], ['Rfist', .8], ['Rspread', -4], ['Rreach', 12], ['Rshrug', 5], ['Rwrist', 0], ['Lraise', 80], ['Lswing', -16], ['Lelbow', 46], ['LelbowOut', 44], ['Lpalm', 66], ['Lfist', .72], ['Lspread', 0], ['Lreach', 14], ['Lshrug', 5], ['Lwrist', 0]]) w[IX[n]] = mix(w[IX[n]], v, a); w[IX.bend] = mix(w[IX.bend], 8 - (this.in?.pitch || 0) * .35, a); }
    // the eyes stay level, and lead a turn
    const lv = this.how === 'roll' ? 0 : .85; w[IX.headYaw] += clamp(-(S[IX.pelvisYaw] + S[IX.twist]) * lv + this.turned_ / D * .07, -60, 60); w[IX.headPitch] += clamp(-(S[IX.pelvisPitch] + S[IX.bend]) * lv * (this.how === 'climb' ? .3 : 1), -56, 34) - (this.aiming * (this.in?.pitch || 0)); w[IX.headRoll] += clamp(S[IX.side] * -.6, -12, 12);
    for (let i = 0; i < N; i++) { const [hz, z] = SPRING[i], n = NAMES[i], q = (foot ? .62 + .3 * run : this.how === 'roll' ? .8 : this.how === 'vault' ? 1.25 : .5) * (LEG.test(n) ? .9 : 1), o = hz * 6.2832 * q; if (LEG.test(n) && !(this.feet[n[0]].free > .02)) continue; U[i] += (o * o * (w[i] - S[i]) - 2 * Math.max(z, .8) * o * U[i]) * dt; S[i] += U[i] * dt; }
  }
  // where a hand is wanted: on a wall, or both on the grip of a pistol in front of the eyes
  aim(s) {
    if (this.move) return super.aim(s); if (this.hold2?.[s]) return this.hold2[s].w > .001 ? this.hold2[s] : null; if (!(this.aiming > .02)) return null;
    const k = this.k, p = (this.in?.pitch || 0) * D, y = this.yaw, r = .6 - .05 * this.kickback, up = .56 + .035 * this.kickback, m = s === 'L' ? .035 : -.03, f = Math.cos(p) * r, h = Math.sin(p) * r; return { p: [this.hips[0] + (Math.sin(y) * f + Math.cos(y) * (m - .02)) * k, this.hips[1] + (up + h - (s === 'L' ? .035 : 0)) * k, this.hips[2] + (Math.cos(y) * f - Math.sin(y) * (m - .02)) * k], w: this.aiming * .97 };
  }
  // knees far over the toes: the heel comes up before the ankle folds further than an ankle can
  leg(f, x) {
    let g = super.leg(f, x); const o = this.feet[f]; if (this.move || this.how === undefined || (o.free || 0) > .5) return g; const was = o.heel; let h = g.heel;
    for (let i = 0; i < 8; i++) { const need = g.knee - g.hip + x[IX.pelvisPitch] - 38 - h; if (need < .4 || h > (o.on ? 70 : 118)) break; h = Math.min(o.on ? 71 : 120, h + need * .7); o.heel = h; g = super.leg(f, x); } o.heel = was; return g;
  }
  // One picture on. Where one thing hands over to another a limb can be asked to be somewhere else at once: what is left
  // between the two is kept and let go over a moment, so nothing ever jumps.
  step(dt) {
    super.step(dt); const b = this.bones, P = this.was_, spin = this.spin || 0, O = this.left_ ||= {}, now = { base: this.base }; if (!(dt > 0)) return this; const turn = Q.axis([0, 1, 0], this.yaw / D), back = Q.conj(turn);
    if (P) { let y = this.hips[1] + this.base; O.yt = (O.yt || 0) - dt; const go = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }; if (O.yt > 0) y += O.y * go(O.yt / O.yT); const v = (y - P.y) / dt; if (Math.abs(v - P.v) > 4 && P.ok && this.how === 'foot' && P.how === 'foot' && !this.move && !spin && !(O.yt > 0) && Math.abs(v - P.v) * dt < .16) { O.y = P.y + P.v * dt * .8 - (this.hips[1] + this.base); O.yt = O.yT = .16; y = this.hips[1] + this.base + O.y; } if (!this.move) this.hips[1] = y - this.base; }
    now.y = this.hips[1] + this.base; now.v = P ? (now.y - P.y) / dt : 0; now.ok = !!P; now.how = this.how;
    for (const j of LIMBS) {
      let q = Q.mul(back, b[j]); const o = O[j]; if (o && (o.t -= dt) > 0) { const u = o.t / .15; q = Q.mul(Q.axis(o.ax, o.a * u * u * (3 - 2 * u)), q); }
      let a = 0; if (P?.[j]) { let d = Q.mul(P[j].q, Q.conj(q)); if (d[3] < 0) d = d.map(v => -v); const l = Math.hypot(d[0], d[1], d[2]); a = 2 * Math.atan2(l, d[3]) / D; if (!this.move && !spin && a > Math.max(30, P[j].a * 1.6 + 22) * dt * 60 && l > 1e-6) { const raw = Q.mul(back, b[j]); let e = Q.mul(P[j].q, Q.conj(raw)); if (e[3] < 0) e = e.map(v => -v); const m = Math.hypot(e[0], e[1], e[2]); O[j] = { t: .15, a: 2 * Math.atan2(m, e[3]) / D, ax: [e[0] / m, e[1] / m, e[2] / m] }; const u = .9; q = Q.mul(Q.axis(O[j].ax, O[j].a * u * u * (3 - 2 * u)), raw); a = Math.min(a, 12); } }
      now[j] = { q, a }; if (!this.move) { const w = Q.mul(turn, q), over = Q.mul(w, Q.conj(b[j])); b[j] = w; for (const h of AFTER[j] || []) if (b[h]) b[h] = typeof b[h][0] === 'number' ? Q.mul(over, b[h]) : b[h].map(v => Q.mul(over, v)); }
    }
    this.was_ = now; return this;
  }
  settle() {
    const b = super.settle(); this.keep(); if (!this.spin) return b;
    // the roll: everything goes round the hips, and what is lowest touches the ground
    const ax = [Math.cos(this.yaw), 0, -Math.sin(this.yaw)], q = Q.mul(Q.axis([0, 1, 0], 0), Q.axis(ax, this.spin)); for (const k in b) b[k] = typeof b[k][0] === 'number' ? Q.mul(q, b[k]) : b[k].map(v => Q.mul(q, v)); let low = 9; for (const p of this.points(b)) low = Math.min(low, p[1]); this.hips[1] = Math.max(.12, .085 - low); return b;
  }
  // a leg that stands is worked out from its foot; the springs take over from there when it leaves the ground
  keep() {
    if (!this.legs || !this.solved || this.move || this.how === undefined) return; for (const f of SIDES) { const o = this.feet[f]; if ((o.free || 0) > .02) { o.was = null; continue; } const g = this.legs[f], now = { hip: g.hip, out: g.out, knee: g.knee, kneeOut: g.kneeOut, point: g.heel - (g.knee - g.hip + this.x[IX.pelvisPitch]), flat: 0 };
      for (const n in now) { const i = IX[f + n]; this.v[i] = o.was ? clamp((now[n] - o.was[n]) * 60, -500, 500) * .6 : 0; this.x[i] = now[n]; } o.was = now; }
  }
  // the joints, seen from the hips
  points(b = this.bones) {
    const R = this.rig, o = [[0, 0, 0]], chest = V.add(Q.rot(b.Pelvis, R.spine0), V.add(Q.rot(b.Spine0, R.spine1), Q.rot(b.Spine1, R.spine2))); o.push(chest, V.add(chest, Q.rot(b.Head, [0, .42, .02])), V.add(chest, Q.rot(b.Spine2, [0, .1, -.06])));
    for (const s of SIDES) { const m = s === 'L' ? 1 : -1, M = v => [v[0] * m, v[1], v[2]], knee = V.add(Q.rot(b.Pelvis, M(R.hip)), Q.rot(b[s + '_Thigh'], [0, -R.thigh, 0])), an = V.add(knee, Q.rot(b[s + '_Calf'], [0, -R.calf, 0])), sh = V.add(V.add(chest, Q.rot(b.Spine2, M(R.clav))), Q.rot(b[s + '_Clavicle'], M(R.upper))), el = V.add(sh, Q.rot(b[s + '_UpperArm'], [m * R.arm, 0, 0])); o.push(knee, an, sh, el, V.add(el, Q.rot(b[s + '_Forearm'], [m * (R.fore + .08), 0, 0]))); }
    return o;
  }
}
