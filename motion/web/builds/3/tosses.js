// Grabbing a vehicle by its tail in the app: something to fly up to, swing round and throw at something else. No renderer in here.
import { Flyer, Q, V } from './motion.js';
import { Swing, tailOf, heading } from './toss.js';
import { steer } from './ride.js';
import { PLANES, rayOf } from './planes.js';
const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = v => Math.hypot(...v), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => mix(v, b[i] * s, t)), l = Math.hypot(...q); return q.map(v => v / l); };
const KEPT = {}, boxOf = m => { const lo = [99, 99, 99], hi = [-99, -99, -99]; m.pos.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); return [lo, hi]; };
export const tails = (key, rig) => KEPT[key + rig.h] ||= tailOf(rayOf(PLANES[key].mesh), boxOf(PLANES[key].mesh), rig);
const twist = (q, w, dt) => { const l = len(w); return l < 1e-6 ? q : Q.mul(Q.axis(V.mul(w, 1 / l), l * dt / D), q); };

// Something in the air that nobody holds: it flies along, or it was thrown, or it is hit and comes down. PlaneView draws it.
export class Flown {
  constructor(key, pos, vel, yaw = 0) { this.key = key; this.model = PLANES[key]; this.plane = { pos: [...pos], vel: [...vel], v: len(vel), yaw, pitch: 0, roll: 0 }; this.q = heading(yaw * D, 0, 0); this.t = 0; this.dead = -1; this.wreck = 0; this.dents = []; this.events = []; this.side = 1; this.ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; this.hold = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }; this.rider = { burning: false, burn: 0 }; this.phase = 'fly'; this.w = [0, 0, 0]; this.free = false; this.life = 1; }
  blow() { if (this.dead >= 0) return; this.dead = this.t; this.events.push('blast'); this.free = true; }
  step(dt) {
    this.t += dt; const p = this.plane; if (this.wreck) return;
    if (!this.free) { const s = this.life; p.roll = s * (5 * Math.sin(this.t * .7) + 1.4 * Math.sin(this.t * 2.2)); p.pitch = s * 1.3 * Math.sin(this.t * .9 + 1); this.q = heading(p.yaw * D, p.pitch, p.roll); } else { p.vel[1] -= 9.8 * dt; if (this.dead >= 0) p.vel = p.vel.map((v, i) => i === 1 ? v : v * Math.exp(-.35 * dt)); this.q = twist(this.q, this.w, dt); const l = Math.hypot(...this.q); this.q = this.q.map(v => v / l); }
    p.pos = V.add(p.pos, V.mul(p.vel, dt)); if (p.pos[1] < 1.1 + (this.ground || 0) && p.vel[1] <= 0) { p.pos[1] = 1.1 + (this.ground || 0); p.vel = [0, 0, 0]; this.w = [0, 0, 0]; if (this.dead < 0) this.blow(); this.wreck = this.t; this.events.push('crash'); }
  }
}

export class Toss {
  // move.toss: { plane, high, from, foe: { plane, at, vel }, do: [[when, what]] } counted from the moment he has stopped it: 'spin', 'throw'
  constructor(move, rig) {
    const r = this.toss = move.toss; this.ride = { plane: r.plane }; this.rig = rig; this.k = rig.h / .95; this.sw = new Swing(rig); this.fl = new Flyer(); this.tail = tails(r.plane, rig); this.t = 0; this.n = 0; this.held = -1; this.over = 0; this.phase = 'fly'; this.events = []; this.side = 1;
    const v = r.street ? 0 : PLANES[r.plane].speed, at = [0, r.high || 170, 0]; this.floor = at[1] + (PLANES[r.plane].low ?? -.7); this.it = new Flown(r.plane, at, [0, 0, v]); this.foe = r.foe ? new Flown(r.foe.plane, V.add([0, at[1], 0], r.foe.at), r.foe.vel || [0, 0, 0], r.foe.yaw || 0) : null; this.foeAt = r.foe?.at;
    const a = r.from || [5, 5, -44]; this.pos = V.add(at, a); this.vel = [0, 0, v + 6]; this.yaw = 0; this.turn = 0; this.fast = [0, 0, 0]; this.goal = null; this.lock = r.lock ?? .7; for (let i = 0; i < 240; i++) this.fl.step(1 / 60, this.sense(0)); this.show(0);
  }
  get plane() { return this.it.plane; } get model() { return this.it.model; } get q() { return this.it.q; }
  sense(turn, boost = 2) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), f = v => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c]; return { ground: false, near: 0, light: false, vel: f(this.vel), acc: f(this.fast), turn, boost: this.after ? 0 : boost }; }
  // the grips in the world, and the middle of them
  grips(q = this.it.q, at = this.it.plane.pos) { const o = {}; for (const s of ['L', 'R']) { const g = this.tail[s]; o[s] = { ...g, p: V.add(at, Q.rot(q, g.p)), q: Q.mul(q, g.q) }; } return o; }
  middle(q = this.it.q, at = this.it.plane.pos) { return V.add(at, Q.rot(q, this.tail.o)); }
  fly(dt) {
    this.pos = V.add(this.pos, V.mul(this.vel, dt)); const G = this.middle(), k = this.k, P = this.it.plane;
    if (this.t < this.lock) this.fast = V.mul(sub([0, 0, P.vel[2]], this.vel), 1.5);
    else {
      const to = this.toss.street ? [0, .3 * k, -2 * k] : [0, .1 * k, -1.42 * k], sp = [0, -.2, 4.6]; const r = sub(this.pos, G), v = sub(this.vel, P.vel); if (!this.goal) { this.goal = 1; this.left = clamp(len(sub(r, to)) / 40 + .4, .7, 2.2); this.events.push('lock'); } this.left -= dt;
      if (this.left <= .5 / 60) { this.sw.take({ long: this.tail.long, near: this.tail.near, room: this.tail.room, apart: this.tail.apart, drop: this.tail.how === 'under' ? .26 : .12 }, { x: this.armed(), v: this.fl.v, root: heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank), hips: r, speed: v }); if (this.toss.street) this.sw.flat = 1; this.phase = 'swing'; this.events.push('reach'); return; }
      this.fast = steer(r, v, to, sp, this.left); const c = len(this.fast); if (c > 420) this.fast = V.mul(this.fast, 420 / c);
    }
    this.vel = V.add(this.vel, V.mul(this.fast, dt)); const h = Math.hypot(this.vel[0], this.vel[2]) > 3 ? Math.atan2(this.vel[0], this.vel[2]) : this.yaw, was = this.yaw; this.yaw += (h - this.yaw) * (1 - Math.exp(-7 * dt)); this.turn += ((this.yaw - was) / dt / D - this.turn) * (1 - Math.exp(-9 * dt)); this.fl.step(dt, this.sense(this.turn));
  }
  armed() { const w = this.goal && this.phase === 'fly' ? ease(1 - (this.left - .05) / .45) : 0; return w ? Swing.armed(this.fl.x, w) : this.fl.x; }
  // where to let it go for it to meet the other one
  aim() {
    const f = this.foe, from = this.C, s = this.speed = this.toss.speed || 74; if (!f) { this.T = 9; this.goAt = [Math.sin(this.toss.yaw || 0) * s, 8, Math.cos(this.toss.yaw || 0) * s]; return { yaw: this.toss.yaw || 0, up: 6 * D }; }
    const it = V.add(f.plane.pos, [0, .4, 0]); let T = 1; for (let i = 0; i < 4; i++) T = len(sub(V.add(it, V.mul(f.plane.vel, T)), from)) / s; const d = sub(V.add(it, V.mul(f.plane.vel, T)), from); this.T = T; this.goAt = V.add(V.mul(d, 1 / T), [0, 4.9 * T, 0]); return { yaw: Math.atan2(d[0], d[2]), up: Math.atan2(d[1], Math.hypot(d[0], d[2])) };
  }
  step(dt = 1 / 60) {
    this.events = []; this.t += dt; const it = this.it, w = this.sw; it.events = []; if (this.foe) { this.foe.events = []; if (this.phase === 'fly' || w.phase === 'catch') this.foe.plane.pos = V.add(it.plane.pos, this.foeAt); else this.foe.step(dt); if (this.phase === 'fly') this.foe.t += dt; }
    if (this.phase === 'fly') { it.step(dt); this.fly(dt); }
    else {
      if (w.phase === 'catch') it.step(dt); else if (this.C) { // he carries it from here on
        const stop = w.phase === 'dig' ? 2.6 : 3.4, was = this.Cv; this.Cv = this.Cv.map((v, i) => v * Math.exp(-stop * dt * (w.phase === 'dig' ? ease(w.t / .35) + .25 : 1))); if (this.toss.street) { const e = Math.exp(-stop * dt * (w.phase === 'dig' ? ease(w.t / .35) + .25 : 1)), up = this.up = this.C[1] < this.floor + 5.5 ? 5 + 6 * (1 - (this.C[1] - this.floor) / 5.5) : 0; this.Cv[1] += up * (1 - e); w.flat = Math.max(0, w.flat - dt / .7); } this.C = V.add(this.C, V.mul(this.Cv, dt)); this.acc = V.mul(sub(this.Cv, was), 1 / dt);
      }
      const d = this.toss.do; if (this.held >= 0) while (this.n < d.length && this.t - this.held >= d[this.n][0]) { const what = d[this.n++][1]; if (what === 'spin') w.spin(); if (what === 'throw') this.go = true; }
      if (this.go && this.C && w.phase !== 'gone') { const a = this.aim(); w.face = a.yaw; w.toss(a.yaw, a.up); } else if (this.C && w.phase !== 'gone' && this.foe) w.face = this.aim().yaw;
      w.step(dt, { acc: this.acc || [0, 0, 0] });
      for (const e of w.events) { this.events.push(e); if (e === 'caught') { const f = Q.rot(it.q, [0, 0, 1]); w.th = Math.atan2(f[0], f[2]); w.sag.x = Math.asin(clamp(-f[1], -1, 1)) / D; w.roll.x = Math.atan2(Q.rot(it.q, [1, 0, 0])[1], Q.rot(it.q, [0, 1, 0])[1]) / D; /* as it lies in the air */ const R = this.rho = .5 * this.k; this.C = sub(this.middle(), V.mul(w.dir(), R)); this.Cv = [...it.plane.vel]; } if (e === 'held') this.held = this.t;
        if (e === 'thrown') { it.free = true; it.plane.vel = [...this.goAt]; it.w = V.mul(w.spun, .55); this.flew = 0; } }
      if (this.C && w.phase !== 'gone') { const q = it.q = w.load(), G = V.add(this.C, V.mul(w.dir(), this.rho)); it.plane.vel = this.Cv; it.plane.pos = sub(G, Q.rot(q, this.tail.o)); }
      if (w.phase === 'gone') { it.t += 0; it.step(dt); this.flew += dt; if (this.foe && this.flew >= this.T && it.dead < 0) { it.blow(); this.foe.blow(); it.plane.vel = V.mul(it.plane.vel, .35); this.foe.plane.vel = V.add(V.mul(it.plane.vel, .8), [0, 4, 0]); this.foe.w = [1.3, .6, -.9]; } if (this.foe && it.dead < 0) { this.foe.plane.pos = this.foe.plane.pos; } }
      if (w.phase === 'gone' && w.t > 1.1 && !this.after) { this.after = 1e-6; this.fl = new Flyer(); this.fl.x.set(w.x); this.fl.v.set(w.v); this.fl.lean.tilt = w.lean.x; this.yaw = w.th; this.pos = [...w.hips]; this.vel = [...w.slip]; this.fast = [0, 0, 0]; }
    }
    if (this.after) { this.after += dt; this.fast = V.mul(this.vel, -1.5); this.vel = V.add(this.vel, V.mul(this.fast, dt)); this.pos = V.add(this.pos, V.mul(this.vel, dt)); this.fl.step(dt, this.sense(0)); if (!this.over && it.wreck && this.t - it.wreck > 0 && this.after > 2.2) this.over = this.t; if (!this.over && this.after > 5.5) this.over = this.t; }
    this.show(dt); return this;
  }
  show(dt) {
    if (this.phase === 'fly') { const s = this.sw, x = s.x; s.x = this.armed(); s.root = heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank); this.bones = s.pose(); s.x = x; this.hips = V.add(this.pos, [0, this.fl.bob || 0, 0]); return; }
    const w = this.sw, g = w.phase === 'gone' ? this.last : this.last = this.grips(); this.bones = w.build(w.phase === 'gone' ? [0, 0, 0] : this.middle(), g, dt); this.hips = w.hips;
    if (this.after) { const s = w.x, r = w.root; w.x = this.fl.x; w.root = heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank); const c = w.pose(), k = ease(this.after / .5), o = {}; w.x = s; w.root = r; for (const n in c) o[n] = typeof c[n][0] === 'number' ? nlerp(this.bones[n], c[n], k) : c[n].map((q, i) => nlerp(this.bones[n][i], q, k)); this.bones = o; this.hips = this.hips.map((v, i) => mix(v, this.pos[i] + (i === 1 ? this.fl.bob || 0 : 0), k)); }
  }
}
export const TOSS_LIST = [
  { id: 'tosscar', name: 'Car by the bumper', note: 'Y: up behind it, hands under the bumper, stopped in the air. Y again: wound up, round, and thrown at the helicopter.', shot: 'swing', toss: { plane: 'car', foe: { plane: 'heli', at: [26, 9, 74], vel: [-3, 0, 5], yaw: -30 }, do: [[.9, 'spin'], [1.6, 'throw']] } },
  { id: 'tossstreet', name: 'Car off the street', note: 'Y at a parked car: he comes in flat behind it, takes it by the bumper and up they go.', shot: 'swing', toss: { plane: 'car', street: 1, high: 1.2, from: [4, 6, -26], foe: { plane: 'heli', at: [26, 14, 74], vel: [-3, 0, 5], yaw: -30 }, do: [[1.1, 'spin'], [1.9, 'throw']] } },
  { id: 'tossheli', name: 'Helicopter by the tail', note: 'A hand on either side of the tail boom.', shot: 'swing', toss: { plane: 'heli', foe: { plane: 'heli', at: [-30, 6, 90], vel: [4, 0, 3], yaw: 40 }, do: [[1, 'spin'], [2, 'throw']] } },
  { id: 'tossfighter', name: 'Fighter jet by the engine', note: 'Hanging on to the nozzle, then the whole jet goes round him.', shot: 'swingfar', toss: { plane: 'fighter', foe: { plane: 'jet', at: [40, 20, 130], vel: [6, 0, 0], yaw: 0 }, do: [[1, 'spin'], [2.2, 'throw']] } },
  { id: 'tossliner', name: 'Airliner by the tail', note: 'The big one: slower, and he leans into it with everything.', shot: 'swinghuge', toss: { plane: 'liner', high: 260, foe: { plane: 'liner', at: [-70, 25, 260], vel: [0, 0, 20], yaw: 90 }, speed: 105, do: [[1.2, 'spin'], [3, 'throw']] } },
];
