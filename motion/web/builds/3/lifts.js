// Something over his head, in the app: a vehicle to fly up to, lift, carry and throw. No renderer in here.
import { Flyer, Q, V } from './motion.js';
import { heading } from './toss.js';
import { Lift, liftOf } from './lift.js';
import { Flown } from './tosses.js';
import { steer } from './ride.js';
import { PLANES, rayOf } from './planes.js';
const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = v => Math.hypot(...v), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => mix(v, b[i] * s, t)), l = Math.hypot(...q); return q.map(v => v / l); };
const boxOf = m => { const lo = [99, 99, 99], hi = [-99, -99, -99]; m.pos.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); return [lo, hi]; };
export class Hoist {
  // move.lift: { plane, how: 'car' | 'under' | 'air', base: how high its underside stands, from, do: [[when, what, more]] } counted from when he has it up
  constructor(move, rig) {
    const r = this.lift = move.lift, P = PLANES[r.plane], air = r.how === 'air'; this.ride = { plane: r.plane }; this.rig = rig; this.k = rig.h / .95; this.side = air ? 0 : r.how === 'car' ? 1 : 0; this.at = liftOf(rayOf(P.mesh), boxOf(P.mesh), this.side, rig); this.lf = new Lift(rig); this.fl = new Flyer(); this.t = 0; this.n = 0; this.held = -1; this.over = 0; this.phase = 'fly'; this.events = []; this.drive = [0, 0, 0]; this.face = 0;
    this.base = air ? 0 : r.base ?? .22; this.floor = air ? null : 0; const c = this.at.top.o, q = this.side ? Q.axis([0, 1, 0], 90) : [0, 0, 0, 1], y = air ? r.high || 160 : this.base - this.at.under, m = Q.rot(q, [c[0], 0, c[2]]); this.it = new Flown(r.plane, [-m[0], y, -m[2]], [0, 0, air ? P.speed * .6 : 0]); this.it.q = q; if (!air) { this.it.life = 0; this.rest = [...this.it.plane.pos]; this.q0 = q; this.ground = 0; }
    this.pos = V.add(this.it.plane.pos, r.from || (air ? [4, -5, -40] : [-3, 9, -30])); this.vel = [0, 0, this.it.plane.vel[2] + 6]; this.yaw = 0; this.turn = 0; this.fast = [0, 0, 0]; this.left = null; for (let i = 0; i < 240; i++) this.fl.step(1 / 60, this.sense(0)); this.show(0);
  }
  get plane() { return this.it.plane; } get model() { return this.it.model; } get q() { return this.it.q; } get sw() { return this.lf; }
  sense(turn, boost = 2) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), f = v => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c]; return { ground: false, near: 0, light: false, vel: f(this.vel), acc: f(this.fast), turn, boost: this.after ? 0 : boost }; }
  // where he has to be when it starts, and how fast
  goal() { const k = this.k, W = this.at.wide, how = this.lift.how; if (how === 'car') return [[0, 1.25 * k, -(W + .95 * k)], [0, -4.6, 3.4]]; if (how === 'under') return [[0, Math.max(.7 * k, this.base - .75 * k), -1.5 * k], [0, -1, 7]]; return [V.add(this.at.top.o, [0, -2.1 * k, -1.1 * k]), [0, 3.4, 3]]; }
  fly(dt) {
    this.pos = V.add(this.pos, V.mul(this.vel, dt)); const P = this.it.plane, air = this.floor === null, O = air ? P.pos : [0, 0, 0], [to, sp] = this.goal(), r = sub(this.pos, O), v = sub(this.vel, P.vel); if (this.left === null) { this.left = clamp(len(sub(r, to)) / 38 + .4, .7, 2.2); this.events.push('lock'); } this.left -= dt;
    if (this.left <= .5 / 60) { this.lf.take({ how: this.lift.how, at: this.at, base: this.base }, P.pos, this.it.q, { x: this.fl.x, v: this.fl.v, root: heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank), hips: r, speed: v }); this.phase = 'lift'; this.events.push('reach'); return; }
    this.fast = steer(r, v, to, sp, this.left); const c = len(this.fast); if (c > 420) this.fast = V.mul(this.fast, 420 / c); this.vel = V.add(this.vel, V.mul(this.fast, dt)); const h = Math.hypot(this.vel[0], this.vel[2]) > 3 && this.left > .2 ? Math.atan2(this.vel[0], this.vel[2]) : 0, was = this.yaw; this.yaw += (h - this.yaw) * (1 - Math.exp(-(this.left < .3 ? 12 : 7) * dt)); this.turn += ((this.yaw - was) / dt / D - this.turn) * (1 - Math.exp(-9 * dt)); this.fl.step(dt, this.sense(this.turn));
  }
  step(dt = 1 / 60) {
    this.events = []; this.t += dt; const it = this.it, w = this.lf; it.events = []; if (this.phase === 'fly') { if (this.floor === null) it.step(dt); else it.t += dt; this.fly(dt); this.show(dt); return this; }
    if (w.phase === 'air') it.step(dt); const d = this.lift.do || []; if (this.held >= 0) while (this.n < d.length && this.t - this.held >= d[this.n][0]) { const [, what, more] = d[this.n++]; if (what === 'drive') this.drive = more; if (what === 'face') this.face = more * D; if (what === 'throw') { this.goAt = [Math.sin(more[0] * D) * 70, Math.sin(more[1] * D) * 70 + 6, Math.cos(more[0] * D) * 70]; w.toss(more[0] * D, more[1] * D); } }
    // the frame stays where it began; the thing in it moves (in the air it flies on until he has it)
    const air = w.phase === 'air'; if (air) w.step(dt, { at: it.plane.pos, turn: it.q, speed: it.plane.vel }); else w.step(dt, { drive: this.drive, floor: this.floor, face: this.face });
    for (const e of w.events) { this.events.push(e); if (e === 'held') this.held = this.t; if (e === 'thrown') { it.free = true; it.life = 0; it.plane.vel = [...this.goAt]; it.w = [1.1, .1, .25]; this.flew = 0; } } if (w.phase === 'gone') { it.step(dt); this.flew += dt; if (w.t > 1.1 && !this.after) { this.after = 1e-6; this.fl = new Flyer(); this.fl.x.set(w.x); this.fl.v.set(w.v); this.fl.lean.tilt = w.lean.x; this.yaw = w.th; this.vel = [...w.slip]; this.fast = [0, 0, 0]; } if (!this.over && w.t > 2.6) this.over = this.t; }
    this.show(dt); if (w.phase !== 'gone' && !(w.phase === 'air')) { it.plane.pos = [...w.p]; it.q = w.q; it.plane.vel = [...w.Cv]; } return this;
  }
  show(dt) {
    const w = this.lf; if (this.phase === 'fly') { const x = w.x; w.x = this.fl.x; w.root = heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank); this.bones = w.pose(); w.x = x; this.hips = V.add(this.pos, [0, this.fl.bob || 0, 0]); return; }
    this.bones = w.build(dt, { floor: this.floor }); this.hips = w.hips; if (w.trod) this.events.push('step'); void nlerp; void ease;
  }
}
export const LIFT_LIST = [
  { id: 'liftcar', name: 'Car over his head', note: 'Hold Y at a car on the ground: down beside it, torn up by the sill, thrown up and caught overhead. He walks with it, then throws it.', shot: 'hoist', lift: { plane: 'car', how: 'car', base: .2, do: [[.8, 'drive', [0, 0, 2]], [3.2, 'face', 80], [3.2, 'drive', [1.97, 0, .35]], [6, 'drive', [0, 0, 0]], [6.9, 'throw', [80, 14]]] } },
  { id: 'liftfly', name: 'Up with the car', note: 'The same, and up into the air with it.', shot: 'hoist', lift: { plane: 'car', how: 'car', base: .2, do: [[.6, 'drive', [0, 6, 0]], [2, 'drive', [0, 3, 30]], [4.6, 'drive', [0, -9, 0]], [9.5, 'throw', [40, 10]]] } },
  { id: 'liftjet', name: 'Fighter from below', note: 'On the ground, with room under it: in under the belly, and pressed up.', shot: 'hoistfar', lift: { plane: 'fighter', how: 'under', base: 1.35, do: [[1, 'drive', [0, 6, 0]], [2.6, 'drive', [0, 2, 34]], [5.4, 'throw', [0, 10]]] } },
  { id: 'liftheli', name: 'Helicopter in the air', note: 'Hold Y at something in the air: under it, both palms on its belly, and it is his.', shot: 'hoistfar', lift: { plane: 'heli', how: 'air', do: [[1.6, 'drive', [0, 0, 32]], [4.4, 'throw', [-50, 5]]] } },
  { id: 'liftair', name: 'Fighter in the air', note: 'The same at full speed.', shot: 'hoistfar', lift: { plane: 'fighter', how: 'air', do: [[1.6, 'drive', [0, 0, 40]], [3.4, 'drive', [30, 0, 30]], [5, 'throw', [30, 0]]] } },
];
