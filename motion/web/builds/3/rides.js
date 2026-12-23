// The plane rides in the app: a plane to fly up to, hold on to and take apart. No renderer in here.
import { Flyer, NAMES, solve, Q, V } from './motion.js';
import { Rider, holds, steer, arrive, mirrorBones, mirrorJoints, REACH, CATCH, LEAP } from './ride.js';
import { PLANES, rayOf } from './planes.js';
const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = v => Math.hypot(...v), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => mix(v, b[i] * s, t)), l = Math.hypot(...q); return q.map(v => v / l); };
const RAYS = {}, rays = k => RAYS[k] ||= rayOf(PLANES[k].mesh);
const heading = (yaw, tilt, bank) => Q.mul(Q.axis([0, 1, 0], yaw / D), Q.mul(Q.axis([0, 0, 1], -bank), Q.axis([1, 0, 0], tilt)));
export class Ride {
  // move.ride: which plane, side, from (where he starts, seen from the plane), do: [[when, what]] counted from holding on
  constructor(move, rig) {
    const r = this.ride = move.ride, P = this.model = PLANES[r.plane]; this.k = rig.h / .95; this.side = r.side || 1; this.hold = holds(rays(r.plane), P.eye, this.side, this.k, P.top); this.rider = new Rider(rig); this.fl = new Flyer();
    this.t = 0; this.caught = -1; this.n = 0; this.events = []; this.hits = 0; this.over = 0; this.dead = -1; this.wreck = 0; this.beam = null; this.burnt = 0; this.dents = []; this.w = 1;
    this.plane = { pos: [0, r.high || 210, 0], yaw: 0, pitch: 0, roll: 0, rollV: 0, v: P.speed, vel: [0, 0, P.speed], fall: 0, down: 0 }; this.frame(); this.acc = [0, 0, 0]; this.wasV = null;
    const a = r.from || [13, -4, -46]; this.phase = 'fly'; if (r.hang) { this.start(P.top ? [0, -.5 * this.k, -1.7 * this.k] : REACHED(this.k), [0, 0, 0]); while (this.rider.phase === 'catch') { this.rider.step(1 / 60, {}); } for (let i = 0; i < 90; i++) this.rider.step(1 / 60, { wind: P.speed }); this.phase = 'ride'; this.caught = 0; }
    else {
      const w = V.add(this.plane.pos, this.plane.vel.map(() => 0)); this.pos = V.add(w, [a[0] * this.side, a[1], a[2]]); this.vel = [0, 0, P.speed + 4]; this.yaw = 0; this.turn = 0; this.goal = null; this.lock = r.lock ?? .9; this.fast = [0, 0, 0];
      for (let i = 0; i < 240; i++) this.fl.step(1 / 60, this.sense(0));
    }
    this.show();
  }
  sense(turn) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), f = v => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c]; return { ground: false, near: 0, light: false, vel: f(this.vel), acc: f(this.fast || [0, 0, 0]), turn, boost: this.after ? 0 : 2 }; }
  // where the plane is now, and the spot on it he holds on to
  frame() {
    const p = this.plane, h = this.hold, q = this.q = Q.mul(Q.axis([0, 1, 0], p.yaw), Q.mul(Q.axis([1, 0, 0], -p.pitch), Q.axis([0, 0, 1], -p.roll)));
    const X = Q.rot(q, h.x), Y = Q.rot(q, h.y), Z = Q.rot(q, h.z); this.o = V.add(p.pos, Q.rot(q, h.o)); this.ax = [X, Y, Z]; this.F = Q.cols(V.mul(X, this.side), Y, Z);
  }
  into(v) { return this.ax.map(a => V.dot(a, v)); }
  dirOut(p) { return V.add(V.mul(this.ax[0], p[0]), V.add(V.mul(this.ax[1], p[1]), V.mul(this.ax[2], p[2]))); }
  out(p) { return V.add(this.free ? this.free.o : this.o, this.dirOut(p)); }
  start(hips, speed, x, v, root) {
    const m = this.side < 0, f = q => m ? [q[0], -q[1], -q[2], q[3]] : q; this.rider.grab(this.hold, { hips, speed, root: root ? f(root) : [0, 0, 0, 1], x: x ? m ? mirrorJoints(x) : x : this.rider.x, v: v && (m ? mirrorJoints(v) : v) });
  }
  fly(dt) { // up to the plane
    this.pos = V.add(this.pos, V.mul(this.vel, dt));
    if (this.t < this.lock) { const to = [0, 0, this.plane.vel[2]]; this.fast = V.mul(sub(to, this.vel), 1.5); }
    else {
      if (!this.goal) { this.goal = arrive(this.k, this.hold); const r = this.into(sub(this.pos, this.o)); this.left = clamp(len(sub(r, this.goal.to)) / 42 + .35, .7, 2.4); this.events.push('lock'); }
      const r = this.into(sub(this.pos, this.o)), v = this.into(sub(this.vel, this.plane.vel)); this.left -= dt;
      if (this.left <= .5 / 60) { const F = Q.conj(this.F); this.start(r, v, this.armed(), this.fl.v, Q.mul(F, heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank))); this.phase = 'ride'; this.events.push('reach'); return; }
      this.fast = this.dirOut(steer(r, v, this.goal.to, this.goal.speed, this.left)); const c = len(this.fast); if (c > 420) this.fast = V.mul(this.fast, 420 / c);
    }
    this.vel = V.add(this.vel, V.mul(this.fast, dt)); const to = Math.atan2(this.vel[0], this.vel[2]), was = this.yaw; this.yaw += (to - this.yaw) * (1 - Math.exp(-7 * dt)); this.turn += ((this.yaw - was) / dt / D - this.turn) * (1 - Math.exp(-9 * dt)); this.fl.step(dt, this.sense(this.turn));
  }
  armed() { // the arms come forward for the plane before he is there
    const w = this.goal && this.phase === 'fly' ? ease(1 - (this.left - .08) / .5) : 0; if (!w) return this.fl.x; const m = this.side < 0;
    return Float64Array.from(this.fl.x, (v, i) => { const n = NAMES[i]; if (!/^[LR](raise|swing|spread|elbow|elbowOut|palm|wrist|fist|shrug|reach)$/.test(n)) return v; return mix(v, REACH[(m ? (n[0] === 'L' ? 'R' : 'L') : n[0]) + n.slice(1)] || 0, w); });
  }
  drift(dt) { // the plane: level, with a little weather; once it is blown up it goes down
    const p = this.plane, t = this.t, was = p.vel; if (this.dead < 0) { const s = this.ride.sway ?? 1; p.roll = s * (7 * Math.sin(t * .62) + 1.6 * Math.sin(t * 2.3)); p.pitch = s * (1.4 * Math.sin(t * .9 + 1) + .5 * Math.sin(t * 3.1)); p.yaw += p.roll * .1 * dt; for (const h of [this.kick || 0]) { this.kick = h * Math.exp(-6 * dt); p.roll += h * 3.2 * this.side * Math.sin(t * 24); } }
    else { const d = t - this.dead; p.fall = Math.min(1, d / 3.2); p.rollV += (this.side * -34 * p.fall - p.rollV) * dt * 1.4; p.roll += p.rollV * dt; p.pitch += (-34 - p.pitch) * dt * .42; p.v = Math.max(p.v - 9 * dt, 38); p.yaw += this.side * 4 * p.fall * dt; }
    if (this.wreck) return; const y = p.yaw * D, x = (this.dead >= 0 ? p.pitch : p.pitch * .2) * D; p.vel = [Math.sin(y) * Math.cos(x) * p.v, Math.sin(x) * p.v, Math.cos(y) * Math.cos(x) * p.v]; p.pos = V.add(p.pos, V.mul(p.vel, dt));
    if (p.pos[1] < 1.2) { this.wreck = this.t; p.pos[1] = 1.2; p.vel = [0, 0, 0]; this.events.push('crash'); } this.acc = this.acc.map((a, i) => a + ((p.vel[i] - was[i]) / dt - a) * (1 - Math.exp(-12 * dt)));
  }
  step(dt = 1 / 60) {
    this.events = []; this.t += dt; this.drift(dt); this.frame(); const R = this.rider;
    if (this.phase === 'fly') { this.fly(dt); }
    if (this.phase === 'ride') {
      const c = this.caught < 0 ? -1 : this.t - this.caught;
      if (c >= 0) while (this.n < this.ride.do.length && c >= this.ride.do[this.n][0]) { const w = this.ride.do[this.n++][1]; if (w === 'beams') R.lasers(true); else if (w === 'stop') R.lasers(false); else if (w === 'blast') this.blow(); else if (w === 'leap') R.leap(); else R.strike(w); }
      const g = V.add(this.acc, [0, 0, 0]); if (!this.free) this.pull = this.into(g); const at = this.rider.at_.eye.p, s = Math.sin(this.t * 2.6), spot = this.spot = V.add(at, [.16 * s + .1, .05 * Math.cos(this.t * 3.4), 0]);
      R.step(dt, { acc: this.free ? [0, 0, 0] : this.pull, wind: this.free ? 0 : this.plane.v, aim: sub(spot, V.add(R.hips, [0, .68 * this.k, .05])) });
      if (R.burn > .6) { this.burnt += dt; if (this.ride.burst && this.burnt > this.ride.burst && this.dead < 0) this.blow(); }
      for (const e of R.events) { this.events.push(e); if (e === 'caught') { this.caught = this.t; this.kick = 1; } if (e === 'hit') { this.hits++; const w = R.at_.hit[R.move.spot]; this.dents.push(w); this.last = w; this.kick = .5 * R.move.kick; if (R.move.on.length > 1 || this.ride.last === this.hits) this.blow(.42); } if (e === 'off') this.free = { o: [...this.o], v: [...this.plane.vel] }; }
      if (this.fuse > 0 && (this.fuse -= dt) <= 0) this.blow();
      if (this.free) { this.free.v = V.mul(this.free.v, Math.exp(-1.15 * dt)); this.free.o = V.add(this.free.o, V.mul(this.free.v, dt)); }
      if (R.phase === 'leap' && R.t > LEAP - .42) { const p = this.out(R.hips); if (!this.after) { this.after = 1e-6; this.fl = new Flyer(); this.yaw = Math.atan2(this.ax[2][0], this.ax[2][2]); this.vel = V.add(this.free.v, this.dirOut(R.hv)); this.pos = p; this.fast = [0, 0, 0]; this.fl.x.set(this.side < 0 ? mirrorJoints(R.x) : R.x); }
        this.after += dt; this.w = 1 - ease(this.after / .5); const to = [0, 0, 0]; this.fast = V.mul(sub(to, this.vel), 1.5); this.vel = V.add(this.vel, V.mul(this.fast, dt)); this.pos = V.add(this.pos, V.mul(this.vel, dt)); this.fl.step(dt, this.sense(0)); if (this.after > .55) this.phase = 'end'; }
    } else if (this.phase === 'end') { this.after += dt; this.fast = V.mul(this.vel, -1.5); this.vel = V.add(this.vel, V.mul(this.fast, dt)); this.pos = V.add(this.pos, V.mul(this.vel, dt)); this.fl.step(dt, this.sense(0)); }
    if (!this.over && (this.phase === 'end' && this.after > 1.6 && (this.dead < 0 || this.wreck && this.t - this.wreck > 1.4) || this.n >= this.ride.do.length && this.ride.hang && !R.move && this.t > (this.ride.len || 6))) this.over = this.t;
    this.show(); return this;
  }
  blow(wait) { if (wait) { this.fuse = wait; return; } if (this.dead >= 0) return; this.dead = this.t; this.events.push('blast'); this.rider.explode(); }
  show() { // his bones and hips in the world
    const world = q0 => { const b = solve(this.armed()), o = {}; for (const n in b) o[n] = typeof b[n][0] === 'number' ? Q.mul(q0, b[n]) : b[n].map(q => Q.mul(q0, q)); return o; };
    if (this.phase === 'fly' || this.phase === 'end') { this.bones = world(heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank)); this.hips = V.add(this.pos, [0, this.fl.bob || 0, 0]); return; }
    const b = this.side < 0 ? mirrorBones(this.rider.bones) : this.rider.bones, o = {}; for (const n in b) o[n] = typeof b[n][0] === 'number' ? Q.mul(this.F, b[n]) : b[n].map(q => Q.mul(this.F, q)); this.hips = this.out(this.rider.hips);
    if (this.after) { const c = world(heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank)), k = 1 - this.w; for (const n in o) o[n] = typeof o[n][0] === 'number' ? nlerp(o[n], c[n], k) : o[n].map((q, i) => nlerp(q, c[n][i], k)); this.hips = this.hips.map((v, i) => mix(v, this.pos[i], k)); } this.bones = o;
  }
}
const REACHED = k => [-.4 * k, -.2 * k, -1.4 * k];
export const RIDE_LIST = [
  { id: 'plane', name: 'The whole ride', note: 'One press locks on and he flies in, holds on behind the cockpit and punches the little side window. It blows up, he rides it down and jumps off.', shot: 'ride', ride: { plane: 'jet', last: 4, do: [[1.1, 'cross'], [1.7, 'hammer'], [2.4, 'swing'], [3.3, 'double'], [7.9, 'leap']] } },
  { id: 'catch', name: 'Grabbing on', note: 'Flies in level, hands first, then the feet. The hull stops him and the body swings after.', shot: 'ride', ride: { plane: 'prop', do: [[3, 'leap']] } },
  { id: 'hang', name: 'Holding on', note: 'What the wind and the turns of the plane do to him while he just hangs there.', shot: 'near', ride: { plane: 'prop', hang: 1, sway: 2.2, len: 9, do: [] } },
  { id: 'window', name: 'Punches', note: 'One per press, never the same twice: straight through the window, a hammer fist, and swinging out like a door on one hand. The last one is both fists.', shot: 'near', ride: { plane: 'jet', hang: 1, len: 7.6, do: [[.8, 'cross'], [2.1, 'hammer'], [3.4, 'swing'], [5, 'cross'], [5.4, 'hammer'], [5.9, 'swing']] } },
  { id: 'beams', name: 'Laser eyes', note: 'Holding the button: he burns through the little side window and it blows up.', shot: 'near', ride: { plane: 'jet', hang: 1, burst: 1.1, high: 260, do: [[.8, 'beams'], [6, 'leap']] } },
  { id: 'fighter', name: 'Fighter jet', note: 'On top of it, crouched right behind the canopy, punching down into the glass.', shot: 'top', ride: { plane: 'fighter', high: 280, from: [6, 9, -50], do: [[1.1, 'cross'], [1.8, 'hammer'], [2.7, 'double'], [7.6, 'leap']] } },
  { id: 'fighterbeams', name: 'Fighter jet, laser eyes', note: 'Holding the button on top of the jet: he burns down through the canopy and it blows up under him.', shot: 'top', ride: { plane: 'fighter', hang: 1, burst: 1.1, high: 280, do: [[.9, 'beams'], [6.2, 'leap']] } },
  { id: 'liner', name: 'Airliner', note: 'On the big ones he holds on to the nose, next to the windshield. From the other side this time.', shot: 'ride', ride: { plane: 'liner', side: -1, high: 260, do: [[1, 'swing'], [1.8, 'cross'], [2.3, 'double'], [7.4, 'leap']] } },
  { id: 'crop', name: 'Small plane', note: 'Standing on the wing with one foot, hanging on behind the window.', shot: 'ride', ride: { plane: 'prop', side: -1, do: [[.9, 'hammer'], [1.4, 'double'], [5.6, 'leap']] } },
];
