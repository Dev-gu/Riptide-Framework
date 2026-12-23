// Into a vehicle in the air at full speed: straight through it, or down on it from above. No renderer in here.
import { Flyer, Q, V } from './motion.js';
import { heading } from './toss.js';
import { Act, RAM_, HAMMER_ } from './acts.js';
import { Flown } from './tosses.js';
import { steer } from './ride.js';
import { PLANES, rayOf } from './planes.js';
const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = v => Math.hypot(...v), unit = v => V.mul(v, 1 / (len(v) || 1)), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => mix(v, b[i] * s, t)), l = Math.hypot(...q); return q.map(v => v / l); };
// both fists in one: they stay together all the way over and down
export function together(a, w, spot, on) {
  if (!(w > 0)) return {}; a.lie(); const b = a.pose(), k = a.k, f = a.rig.fist, wr = s => sub(a.hand(s, b), Q.rot(b[s + '_Hand'], [(s === 'L' ? 1 : -1) * f, 0, 0])), x = Q.rot(b.Spine2, [1, 0, 0]), fore = unit(V.add(Q.rot(b.L_Forearm, [1, 0, 0]), Q.rot(b.R_Forearm, [-1, 0, 0]))), d = unit(sub(fore, V.mul(x, V.dot(fore, x)))); let mid = V.mul(V.add(wr('L'), wr('R')), .5); const c = V.add(a.hips, V.mul(V.add(a.shoulder('L', b), a.shoulder('R', b)), .5)), off = V.dot(sub(mid, c), x); mid = sub(mid, V.mul(x, off));
  if (on > 0) mid = V.add(mid, V.mul(sub(V.add(spot, V.add(V.mul(d, -.7 * f), [0, .045 * k, 0])), mid), on)); const o = {}; for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, own = Q.rot(b[s + '_Forearm'], [m, 0, 0]), e = unit(V.add(d, V.mul(sub(own, d), .4))), n = unit(sub(V.mul(x, m), V.mul(e, V.dot(x, e) * m))); o[s] = { p: V.add(mid, V.mul(n, (s === 'L' ? .02 : .052) * k)), q: Q.cols(V.mul(e, m), n, V.cross(V.mul(e, m), n)), curl: s === 'L' ? [76, 162, 224] : [58, 122, 168], thumb: [18, 40, 62], under: 40, firm: 1, w }; } return o;
}
export class Blow {
  // move.blow: { how: 'ram' | 'hammer', plane, from, high }
  constructor(move, rig) {
    const r = this.blow = move.blow; this.ride = { plane: r.plane }; this.rig = rig; this.k = rig.h / .95; this.t = 0; this.over = 0; this.events = []; this.phase = 'fly'; this.def = r.how === 'ram' ? RAM_ : HAMMER_; this.act = new Act(rig); this.fl = new Flyer();
    this.it = new Flown(r.plane, [0, r.high || 120, 0], [0, 0, PLANES[r.plane].speed], 0); const box = PLANES[r.plane].mesh.pos; let top = 0; for (let i = 1; i < box.length; i += 3) top = Math.max(top, box[i]); const ray = rayOf(PLANES[r.plane].mesh), h = ray([0, top + 1, 0], [0, -1, 0]); this.roof = r.how === 'hammer' ? (h ? h.p : [0, top, 0]) : [0, h ? h.p[1] * .35 : 0, 0]; // the spot it lands on, in its own axes
    this.side = r.how === 'ram' ? (r.side ?? 70) * D : 0; this.pos = V.add(this.it.plane.pos, r.from || [-60, 6, -22]); this.vel = [0, 0, this.it.plane.vel[2]]; this.yaw = r.how === 'ram' ? this.side : 0; this.turn = 0; this.fast = [0, 0, 0]; this.left = null; for (let i = 0; i < 240; i++) this.fl.step(1 / 60, this.sense(0, 0)); this.show(0);
  }
  get plane() { return this.it.plane; } get model() { return this.it.model; } get q() { return this.it.q; }
  sense(turn, boost) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), f = v => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c]; return { ground: false, near: 0, light: false, vel: f(sub(this.vel, this.after ? [0, 0, 0] : V.mul(this.it.plane.vel, .6))), acc: f(this.fast), turn, boost }; }
  spot() { return V.add(this.it.plane.pos, Q.rot(this.it.q, this.roof)); }
  // the move's own frame: at the spot, turned the way he comes in
  put(p) { return V.add(this.at, Q.rot(this.face, p)); }
  fly(dt) {
    this.pos = V.add(this.pos, V.mul(this.vel, dt)); let boost = 0; const P = this.it.plane, k = this.k; if (this.t < .7) this.fast = V.mul(sub([0, 0, P.vel[2]], this.vel), 1.5);
    else { const F = Q.axis([0, 1, 0], this.side / D), S = this.spot(), ram = this.blow.how === 'ram', to = Q.rot(F, ram ? [0, -.8, -34] : V.mul([0, 1.7, -2.6], k)), sp = Q.rot(F, ram ? [0, 1, 62] : [0, 3.4, 5]), r = sub(this.pos, S), v = sub(this.vel, P.vel); if (this.left === null) { this.left = clamp(len(sub(r, to)) / 42 + .4, .7, 1.7); this.events.push('lock'); } this.left -= dt; boost = 2;
      if (this.left <= .5 / 60) { this.face = F; this.at = S; const back = Q.conj(F), u = p => Q.rot(back, p); this.act.begin(this.def, { x: this.fl.x, v: this.fl.v, root: Q.mul(back, heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank)), hips: u(r), speed: u(v) }); this.phase = 'act'; return; }
      this.fast = steer(r, v, to, sp, this.left); const c = len(this.fast); if (c > 420) this.fast = V.mul(this.fast, 420 / c); }
    this.vel = V.add(this.vel, V.mul(this.fast, dt)); const go = this.blow.how === 'ram' && this.left !== null ? sub(this.vel, V.mul(P.vel, .5)) : this.vel, h = Math.hypot(go[0], go[2]) > 3 && (this.left === null || this.left > .15) ? Math.atan2(go[0], go[2]) : this.left === null ? this.yaw : this.side, was = this.yaw; let d = h - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * (1 - Math.exp(-7 * dt)); this.turn += ((this.yaw - was) / dt / D - this.turn) * (1 - Math.exp(-9 * dt)); this.fl.step(dt, this.sense(this.turn, boost));
  }
  step(dt = 1 / 60) {
    this.events = []; this.t += dt; const it = this.it; it.events = []; it.step(dt);
    if (this.phase === 'fly') this.fly(dt);
    else if (this.phase === 'act') {
      const a = this.act; if (this.hit === undefined) { this.at = this.spot(); this.av = [...it.plane.vel]; } else { this.av = V.mul(this.av, Math.exp(-2.2 * dt)); this.at = V.add(this.at, V.mul(this.av, dt)); }
      a.step(dt); for (const e of a.events) { this.events.push(e); if (e === 'hit') { this.hit = this.t; if (this.blow.how === 'ram') { it.blow(); it.plane.vel = V.add(V.mul(it.plane.vel, .6), Q.rot(this.face, [0, 3, 16])); it.w = [.9, .7, 2.2]; } else { it.free = true; it.dents.push({ p: V.add(this.spot(), [0, 0, 0]) }); it.plane.vel = [it.plane.vel[0], -64, it.plane.vel[2] * .8]; it.w = [.5, .25, -.3]; } } }
      if (a.done) { this.phase = 'end'; this.after = 1e-6; this.pos = this.put(a.hips); this.vel = V.add(this.av, Q.rot(this.face, a.hv)); this.yaw = this.side + a.yaw; this.fast = [0, 0, 0]; this.fl = new Flyer(); this.fl.x.set(a.x); this.fl.v.set(a.v); this.fl.lean.tilt = a.tilt()[0]; this.last = this.bones; }
    }
    if (this.after) { this.after += dt; this.fast = V.mul(this.vel, -1.5); this.vel = V.add(this.vel, V.mul(this.fast, dt)); this.pos = V.add(this.pos, V.mul(this.vel, dt)); this.fl.step(dt, this.sense(0, 0)); if (!this.over && this.after > (it.wreck ? 1.6 : 4)) this.over = this.t; }
    this.show(dt); return this;
  }
  show(dt) {
    const a = this.act; if (this.phase === 'fly') { const x = a.x; a.x = this.fl.x; a.root = heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank); this.bones = a.pose(); a.x = x; this.hips = V.add(this.pos, [0, this.fl.bob || 0, 0]); return; }
    if (this.phase === 'act') { const c = this.def.clasp, t = a.t, w = c ? ease((t - c[0]) / .2) * (1 - ease((t - c[1]) / .16)) : 0, b = a.build(together(a, w, [0, -.03 * a.k, .04 * a.k], ease((t + .032) / .03) * (1 - ease((t - .002) / .02))), dt), o = {}; for (const n in b) o[n] = typeof b[n][0] === 'number' ? Q.mul(this.face, b[n]) : b[n].map(q => Q.mul(this.face, q)); this.bones = o; this.hips = this.put(a.hips); return; }
    const x = a.x; a.x = this.fl.x; a.root = heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank); const c = a.pose(), k = ease(this.after / .5), o = {}; a.x = x; for (const n in c) o[n] = typeof c[n][0] === 'number' ? nlerp(this.last[n], c[n], k) : c[n].map((q, i) => nlerp(this.last[n][i], q, k)); this.bones = o; this.hips = V.add(this.pos, [0, (this.fl.bob || 0) * k, 0]);
  }
}
export const BLOW_LIST = [
  { id: 'ram', name: 'Straight through', note: 'A: forearms crossed, right through the helicopter, out on the other side, and round to look at it.', shot: 'ram', blow: { how: 'ram', plane: 'heli' } },
  { id: 'ramcar', name: 'Straight through a car', note: 'The same with a car in the air.', shot: 'ram', blow: { how: 'ram', plane: 'car', side: 100 } },
  { id: 'hammer', name: 'Hammer down', note: 'B: above it, both fists together, and it goes straight down into the ground.', shot: 'hammer', blow: { how: 'hammer', plane: 'heli', from: [3, 2, -40], high: 90 } },
  { id: 'hammerjet', name: 'Hammer down a jet', note: 'The same on a jet.', shot: 'hammer', blow: { how: 'hammer', plane: 'jet', from: [4, 3, -48], high: 130 } },
];
