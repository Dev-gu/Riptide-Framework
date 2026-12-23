// The fights in the app: people and a car to hit, thrown roughly the way the game throws them. No renderer in here.
import { Fighter, MOVES, RIG } from './fight.js';
import { NAMES, POSES, solve, Q, V } from './motion.js';
const N = NAMES.length, D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), arr = p => Float64Array.from(NAMES, n => p[n] || 0);
const both = o => { const r = {}; for (const k in o) r['L' + k] = r['R' + k] = o[k]; return r; };
const LIMP = { stand: arr(POSES.stand),
  folded: arr({ bend: 48, pelvisPitch: -14, headPitch: 34, ...both({ raise: 72, swing: 16, elbow: 22, spread: 6, fist: .3, hip: 62, knee: 34, out: 6, point: 20 }) }),
  snapped: arr({ bend: -22, headPitch: -34, twist: 14, ...both({ raise: 48, swing: 50, elbow: 34, spread: 18, fist: .2, hip: 10, knee: 26, out: 8, point: 24 }) }),
  loose: arr({ bend: 8, headPitch: 10, Lraise: 96, Lswing: 70, Lelbow: 34, Rraise: 70, Rswing: 88, Relbow: 48, ...both({ spread: 10, fist: .2, out: 9, point: 28 }), Lhip: 44, Lknee: 58, Rhip: 16, Rknee: 34 }),
  lying: arr({ headPitch: 6, headYaw: 24, Lraise: 62, Lswing: 92, Lelbow: 40, Rraise: 38, Rswing: 84, Relbow: 22, ...both({ spread: 4, fist: .25, out: 10, kneeOut: 14, point: 30 }), Lhip: 26, Lknee: 48, Rhip: 4, Rknee: 10 }) };
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const spin = (q, w, dt) => { const l = Math.hypot(...w); return l < 1e-6 ? q : unit(Q.mul(Q.axis(w.map(v => v / l), l * dt / D), q)); };

export class Person {
  constructor(x, z, yaw, rig) { this.rig = rig; this.pos = [x, rig.h, z]; this.rot = Q.axis([0, 1, 0], yaw / D); this.yaw = yaw; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.x = Float64Array.from(LIMP.stand); this.u = new Float64Array(N); this.t = -1; this.on = true; this.age = x * 3 + z; this.bones = {}; this.pose(); }
  spot(from, deep) { const d = unit([this.pos[0] - from[0], 0, this.pos[2] - from[2]]); return [this.pos[0] - d[0] * deep, 0, this.pos[2] - d[2] * deep]; }
  hit(v, turn, how) { this.t = 0; this.v = v; this.w = turn; this.how = how; this.on = false; }
  points() { // what can touch the ground
    const R = this.rig, b = this.bones, o = [[0, 0, 0]], chest = V.add(Q.rot(b.Pelvis, R.spine0), V.add(Q.rot(b.Spine0, R.spine1), Q.rot(b.Spine1, R.spine2))); o.push(chest, V.add(chest, Q.rot(b.Head, [0, .42, .02])));
    for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, M = v => [v[0] * m, v[1], v[2]], knee = V.add(Q.rot(b.Pelvis, M(R.hip)), Q.rot(b[s + '_Thigh'], [0, -R.thigh, 0])), foot = V.add(knee, Q.rot(b[s + '_Calf'], [0, -R.calf, 0]));
      const sh = V.add(V.add(chest, Q.rot(b.Spine2, M(R.clav))), Q.rot(b[s + '_Clavicle'], M(R.upper))), el = V.add(sh, Q.rot(b[s + '_UpperArm'], [m * R.arm, 0, 0])); o.push(knee, foot, sh, el, V.add(el, Q.rot(b[s + '_Forearm'], [m * (R.fore + .08), 0, 0]))); }
    return o;
  }
  pose() { const b = solve(this.x); for (const k in b) b[k] = typeof b[k][0] === 'number' ? Q.mul(this.rot, b[k]) : b[k].map(q => Q.mul(this.rot, q)); this.bones = b; }
  step(dt) {
    this.age += dt; const down = this.down || 0, to = this.t < 0 ? LIMP.stand : this.t < .16 ? LIMP[this.how] : down ? LIMP.lying : LIMP.loose, w = 6.2832 * (this.t < 0 ? 2 : this.t < .16 ? 6 : 2.1), z = this.t < .16 ? .8 : .55;
    for (let i = 0; i < N; i++) { this.u[i] += (w * w * (to[i] - this.x[i]) - 2 * z * w * this.u[i]) * dt; this.x[i] += this.u[i] * dt; }
    if (this.t < 0) { this.x[NAMES.indexOf('bend')] += Math.sin(this.age * 1.8) * .03; return this.pose(); }
    this.t += dt; this.v[1] -= 9.8 * dt; this.pos = this.pos.map((p, i) => p + this.v[i] * dt); this.rot = spin(this.rot, this.w, dt); this.pose();
    let low = 9; for (const p of this.points()) low = Math.min(low, this.pos[1] + p[1] - .085);
    if (low < 0) {
      this.down = 1; this.pos[1] -= low; if (this.v[1] < 0) this.v[1] *= this.v[1] < -2.5 ? -.28 : 0; const f = Math.exp(-6.5 * dt); this.v[0] *= f; this.v[2] *= f;
      // it ends up flat on the ground, whichever way it came down
      const up = Q.rot(this.rot, [0, 1, 0]), flat = unit([up[0] + this.v[0] * .02, 0, up[2] + this.v[2] * .02 + 1e-4]), ax = V.cross(up, flat), k = Math.exp(-9 * dt); this.w = this.w.map((v, i) => v * k + ax[i] * 150 * dt);
      const front = Q.rot(this.rot, [0, 0, 1]), g = V.cross(front, [0, front[1] >= 0 ? 1 : -1, 0]); this.w = this.w.map((v, i) => v + g[i] * 45 * dt);
    }
  }
}
export class Car {
  constructor(x, z, yaw) { this.pos = [x, 0, z]; this.rot = Q.axis([0, 1, 0], yaw / D); this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.on = true; this.t = -1; }
  spot(from) { const n = Q.rot(this.rot, [0, 0, 1]), d = V.dot(n, [from[0] - this.pos[0], 0, from[2] - this.pos[2]]), s = Math.sign(d); return [from[0] - n[0] * (d - s * .89), 0, from[2] - n[2] * (d - s * .89)]; }
  hit(v, w) { this.t = 0; this.v = v; this.w = w; this.on = false; }
  step(dt) {
    if (this.t < 0) return; this.t += dt; this.v[1] -= 9.8 * dt; this.pos = this.pos.map((p, i) => p + this.v[i] * dt); const c = V.add(this.pos, Q.rot(this.rot, [0, .7, 0])); this.rot = spin(this.rot, this.w, dt); this.pos = V.add(c, V.mul(Q.rot(this.rot, [0, .7, 0]), -1));
    let low = 9, at = 0; for (const x of [-2.2, 2.2]) for (const z of [-.85, .85]) for (const y of [0, 1.4]) { const p = Q.rot(this.rot, [x, y, z]), h = this.pos[1] + p[1]; if (h < low) { low = h; at = p; } }
    if (low < 0) { this.pos[1] -= low; const f = Math.exp(-2.6 * dt); if (this.v[1] < 0) this.v[1] *= this.v[1] < -2 ? -.25 : 0; this.v[0] *= f; this.v[2] *= f; const s = V.cross([at[0], 0, at[2]], [0, 1, 0]); this.w = this.w.map((v, i) => v * Math.exp(-3 * dt) + s[i] * 1.6 * dt * (Math.hypot(...this.v) > .4 ? 1 : Math.abs(Q.rot(this.rot, [0, 1, 0])[1]) > .97 ? 0 : 1)); }
  }
}
// what each move does to a person: forward and up (m/s), how they turn over (rad/s), and how the blow bends them
export const THROW = { cross: [13, 3.6, 5, 'snapped'], hook: [11, 3.2, 4, 'snapped'], uppercut: [4.5, 9.5, 6.5, 'snapped'], kick: [16, 3.4, -2.5, 'folded'], dash: [19, 4.6, 5, 'folded'] };
const kindOf = n => n.replace(/[LR]$/, '');

export class Fight {
  // move.foes: [x, z] or [x, z, 'car', the way it faces]. move.script: [move, foe's number, wait before it (s)]; or move.mix: a random fight
  constructor(move, rig = RIG, seed = 1) {
    this.move = move; this.rig = rig; this.f = new Fighter(rig); this.seed = seed * 7919 + 13; this.t = 0; this.n = 0; this.events = []; this.over = 0; this.next = move.mix ? .7 : (move.script[0][2] ?? .6); this.last = ''; this.since = 0;
    this.foes = move.foes.map(([x, z, c, yaw]) => c ? new Car(x, z, yaw || 0) : new Person(x, z, Math.atan2(-x, -z), rig));
  }
  roll() { this.seed = (this.seed * 1103515245 + 12345) % 2147483648; return this.seed / 2147483648; }
  // the same choice as in the game (strikes_pick.h)
  choose() {
    const h = this.f.hips, up = this.foes.map((p, i) => ({ i, d: Math.hypot(p.pos[0] - h[0], p.pos[2] - h[2]) })).filter(o => this.foes[o.i].on).sort((a, b) => a.d - b.d); if (!up.length) return null;
    const [o] = up, close = up.filter(p => p.d < 5).length, r = this.roll(); let m;
    if (o.d > 4) m = 'dash'; else if (this.since >= 2 && r < (close >= 3 ? .26 : .12)) m = 'smash'; else if (this.since >= 2 && r < (close >= 3 ? .5 : .23)) m = 'clap';
    else do m = ['crossR', 'crossL', 'hookL', 'hookR', 'uppercut', 'kick'][Math.floor(this.roll() * 6)]; while (m === this.last);
    this.since = /smash|clap|dash/.test(m) ? 0 : this.since + 1; this.last = m; return [m, o.i];
  }
  begin([m, i]) {
    const p = this.foes[i], M = MOVES[m], h = this.f.hips; this.target = i; if (!p) { this.f.begin(m, null, this.f.yaw); return; }
    const yaw = Math.atan2(p.pos[0] - h[0], p.pos[2] - h[2]), car = p instanceof Car; this.f.begin(m, M.own ? null : p.spot(h, m === 'kick' || m === 'dash' ? .13 : .1), yaw, car ? (m === 'kick' ? .78 : .86) * this.rig.h / .95 : 0);
  }
  hit(m) {
    const f = this.f, d = [Math.sin(f.yaw), 0, Math.cos(f.yaw)], over = V.cross([0, 1, 0], d); this.events.push(m);
    if (m === 'smash' || m === 'clap') {
      for (const p of this.foes) { const o = [p.pos[0] - f.hips[0], 0, p.pos[2] - f.hips[2]], l = Math.hypot(...o), u = unit(o); if (!p.on || l > (m === 'clap' ? 14 : 8) || m === 'clap' && V.dot(u, d) < .5) continue; const k = clamp(1.25 - l / 14, .4, 1), ax = V.cross([0, 1, 0], u); p.hit([u[0] * 13 * k, 5.5 * k, u[2] * 13 * k], ax.map(v => v * 4.5 * k), 'folded'); }
      return;
    }
    const p = this.foes[this.target]; if (!p) return; const [fw, up, over_, how] = THROW[kindOf(m)], side = m === 'hookL' ? -.55 : m === 'hookR' ? .55 : 0, dir = unit([d[0] + d[2] * side, 0, d[2] - d[0] * side]);
    if (p instanceof Car) p.hit([dir[0] * 13, 4.2, dir[2] * 13], over.map((v, i) => v * 3.2 + (i === 1 ? .7 : 0))); else p.hit([dir[0] * fw, up, dir[2] * fw], V.add(V.cross([0, 1, 0], dir).map(v => v * over_), [0, -side * 9, 0]), how);
  }
  // one picture of 1/60 s; events: what landed in it
  step(dt = 1 / 60) {
    this.events = []; const f = this.f; this.t += dt; const was = f.landed;
    if (this.t >= this.next && (f.done || f.t >= f.move.free)) {
      const e = this.move.mix ? this.choose() : this.move.script[this.n]; if (e && (this.move.mix || this.t >= this.next)) { this.n++; this.begin(e); const m = MOVES[e[0]], q = this.move.mix ? null : this.move.script[this.n]; this.next = this.t + (q ? Math.max(q[2] ?? 0, m.free) : m.free); }
      else if (!e && f.done && !this.over) this.over = this.t;
    }
    const w = f.landed; f.step(dt); if (f.landed && (!was || !w)) this.hit(f.name);
    const slow = f.stop > 0 ? .25 : 1; for (const p of this.foes) p.step(dt * slow); return this;
  }
}
const one = (id, name, note, a, b) => ({ id, name, note, fight: 1, foes: [[0, 1.25], [2.6, 2.4]], script: [[a, 0, .6], [b, 1, 1.9]] });
export const FIGHTS = [
  { id: 'fight', name: 'Whole fight', note: 'Six people, one button. The moves come at random, like in the game, and each one starts from wherever the last one left the feet.', fight: 1, shot: 'wide', mix: 1, foes: [[0, 1.3], [1.6, 1.9], [-1.9, 1.2], [.4, 4.2], [-2.8, -1.6], [2.2, -5.6]] },
  one('cross', 'Straight punch', 'Up close, then on someone further away. The back foot drives it, the hips turn first and the fist comes last.', 'crossR', 'crossL'),
  one('hook', 'Hook', 'Left, then right. The front foot turns on its ball and the whole body goes round with it.', 'hookL', 'hookR'),
  one('uppercut', 'Uppercut', 'Drops into the knees and comes up through the legs.', 'uppercut', 'uppercut'),
  one('kick', 'Kick', 'Knee up, sole into the chest, then he steps down out of it.', 'kick', 'kick'),
  { id: 'car', name: 'Hitting a car', note: 'The same moves on something heavy.', fight: 1, shot: 'wide', foes: [[0, 2.05, 'car'], [3.7, .5, 'car', -1.4]], script: [['kick', 0, .6], ['crossR', 1, 2.2]] },
  { id: 'smash', name: 'Ground smash', note: 'Jumps, both fists into the ground, and everyone near is thrown.', fight: 1, shot: 'wide', foes: [[0, 2.6], [2.4, .8], [-2.2, 1.6], [-.8, -2.6]], script: [['smash', 0, .6]] },
  { id: 'clap', name: 'Thunderclap', note: 'Steps into it. Everyone in front is blown away.', fight: 1, shot: 'wide', lead: 1, foes: [[0, 3.2], [1.5, 3.8], [-1.6, 4.4]], script: [['clap', 0, .6]] },
  { id: 'dash', name: 'Dash punch', note: 'For someone out of reach: off the back foot, level with the ground, and runs it out after.', fight: 1, foes: [[0, 6.4]], script: [['dash', 0, .6]] },
];
