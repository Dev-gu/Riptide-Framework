// Somebody on the ground, seen from the air: grabbed by the shoulder or by the feet. No renderer in here.
import { Flyer, NAMES, solve, Q, V } from './motion.js';
import { Swing, heading } from './toss.js';
import { Act, SWAT_, FEET_, COMING, armedFor } from './acts.js';
import { Flown } from './tosses.js';
import { Person } from './fights.js';
import { Rag, P } from './rag.js';
import { steer } from './ride.js';
const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = v => Math.hypot(...v), unit = v => V.mul(v, 1 / (len(v) || 1)), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => mix(v, b[i] * s, t)), l = Math.hypot(...q); return q.map(v => v / l); };
export const DANGLE = () => { const x = Float64Array.from(NAMES, n => ({ bend: 6, headPitch: 14, Lraise: 58, Lswing: 40, Lelbow: 60, Rraise: 50, Rswing: 70, Relbow: 70, Lhip: 22, Lknee: 34, Rhip: 8, Rknee: 22, Lpoint: 36, Rpoint: 40, Lout: 6, Rout: 8, Lspread: 10, Rspread: 12, Lfist: .4, Rfist: .4 })[n] || 0); return x; };
export const BYFEET = () => Float64Array.from(NAMES, n => ({ bend: -4, headPitch: -8, Lraise: 142, Lswing: 30, Lelbow: 26, Rraise: 128, Rswing: 46, Relbow: 40, Lhip: 4, Lknee: 8, Rhip: 10, Rknee: 18, Lfist: .3, Rfist: .3 })[n] || 0);
const hand = (palm, n, dir, m, k, fist) => { const d = unit(sub(dir, V.mul(n, V.dot(dir, n)))); return { p: V.add(palm, V.add(V.mul(d, -.75 * fist), V.mul(n, .03 * k))), q: Q.cols(V.mul(d, m), n, V.cross(V.mul(d, m), n)) }; };
const via = (rows, t) => { let i = 0; while (i < rows.length - 2 && t > rows[i + 1][0]) i++; const u = ease((t - rows[i][0]) / (rows[i + 1][0] - rows[i][0])); return [1, 2, 3].map(c => mix(rows[i][c], rows[i + 1][c], u)); };
// how a fist closes round an ankle: a, the way the leg goes on from the hand; y, the way the forearm comes in
export function ankleGrip(at, a, y, out, m, k, fist, way) { const n = unit(sub(out, V.mul(y, V.dot(out, y)))), side = V.cross(n, y), sgn = way || (V.dot(side, a) > 0 ? 1 : -1), up = V.mul(side, sgn), d = unit(V.add(V.mul(y, .93), V.mul(up, -.36))); return { p: V.add(at, V.add(V.mul(d, -.085 * k), V.mul(n, .078 * k))), q: Q.cols(V.mul(d, m), n, V.cross(V.mul(d, m), n)), curl: [36, 82, 118], thumb: [16, 34, 52], under: 40, firm: 1, tight: 1, way: sgn }; }

export class Nab {
  // move.nab: { how: 'swat' | 'feet', from, do: [[when, 'spin' | 'throw']], foe }
  constructor(move, rig) {
    const r = this.nab = move.nab; this.ride = { plane: r.foe?.plane }; this.rig = rig; this.k = rig.h / .95; this.t = 0; this.events = []; this.phase = 'fly'; this.over = 0; this.ground = 0; this.def = r.how === 'swat' ? SWAT_ : FEET_; this.act = new Act(rig); this.fl = new Flyer(); this.n = 0; this.held = -1;
    this.man = new Person(0, 0, Math.PI, rig); this.men = [this.man]; this.origin = [0, 0, -this.def.reach * this.k]; this.foe = r.foe ? new Flown(r.foe.plane, r.foe.at, r.foe.vel || [0, 0, 0], r.foe.yaw || 0) : null;
    this.pos = V.add(this.origin, r.from || [3, 21, -26]); this.vel = [0, 0, 8]; this.yaw = 0; this.turn = 0; this.fast = [0, 0, 0]; this.left = null; for (let i = 0; i < 240; i++) this.fl.step(1 / 60, this.sense(0, 0)); this.show(0);
  }
  sense(turn, boost) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), f = v => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c]; return { ground: false, near: 0, light: false, vel: f(this.vel), acc: f(this.fast), turn, boost }; }
  fly(dt) {
    const k = this.k; this.pos = V.add(this.pos, V.mul(this.vel, dt)); let boost = 0; if (this.t < .7) this.fast = V.mul(sub([0, 0, 0], this.vel), 1.2);
    else { const to = V.add(this.origin, V.mul([0, 4.6, -2.9], k)), sp = [0, -14, 9]; if (this.left === null) { this.left = clamp(len(sub(this.pos, to)) / 34 + .3, .55, 1.6); this.events.push('lock'); } this.left -= dt; boost = 1;
      if (this.left <= .5 / 60) { this.act.begin(this.def, { x: this.armed(), v: this.fl.v, root: heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank), hips: sub(this.pos, this.origin), speed: this.vel }); this.phase = 'act'; return; }
      this.fast = steer(this.pos, this.vel, to, sp, this.left); const c = len(this.fast); if (c > 260) this.fast = V.mul(this.fast, 260 / c); }
    this.vel = V.add(this.vel, V.mul(this.fast, dt)); const h = Math.hypot(this.vel[0], this.vel[2]) > 3 && this.left > .12 ? Math.atan2(this.vel[0], this.vel[2]) : this.left === null ? this.yaw : 0, was = this.yaw; this.yaw += (h - this.yaw) * (1 - Math.exp(-7 * dt)); this.turn += ((this.yaw - was) / dt / D - this.turn) * (1 - Math.exp(-9 * dt)); this.fl.step(dt, this.sense(this.turn, boost));
  }
  armed() { const w = this.left !== null && this.phase === 'fly' ? ease(1 - (this.left - .02) / .3) * .8 : 0; return w ? armedFor(this.fl.x, w, COMING) : this.fl.x; }
  limp(v) { const m = this.man; if (m instanceof Rag) return; this.man = this.men[0] = new Rag(this.rig, m.bones, m.pos, v); }
  // where his palm meets the shoulder, and the shoulder itself, once it goes where he wants it
  shoulderAt() { const a = this.act, t = a.t, k = this.k, own = V.add(this.origin, V.add(a.hips, V.mul(via([[.44, .13, .36, .56], [.66, .12, .1, .55], [.8, .12, .2, .5], [.95, .12, .3, .46], [1.25, .1, .42, .53], [1.42, .1, .46, .52], [1.6, .16, .44, .54]], t), k))); if (t < .44 || !this.grabbed) { const m = this.man, R = this.rig; if (m instanceof Rag) return own; let c = m.pos; for (const [q, v] of [[m.bones.Pelvis, R.spine0], [m.bones.Spine0, R.spine1], [m.bones.Spine1, R.spine2], [m.bones.Spine2, [-R.clav[0], R.clav[1], R.clav[2]]], [m.bones.R_Clavicle, [-R.upper[0], R.upper[1], R.upper[2]]]]) c = V.add(c, Q.rot(q, v)); return this.sh0 = c; } const u = ease((t - .44) / .12); return this.sh0.map((v, i) => mix(v + a.hips[i] - this.off0[i], own[i], u)); }
  hands(dt) {
    const a = this.act, t = a.t, k = this.k, f = this.rig.fist, o = {}, local = p => sub(p, this.origin);
    if (this.nab.how === 'swat') {
      const S = this.shoulderAt(), w = ease((t + .02) / .09) * (1 - ease((t - 1.55) / .07)), n = unit([.12, .72, -.68]); if (this.man instanceof Rag && this.grabbed) { const r = this.man, vS = this.S0 && dt > 0 ? V.mul(sub(S, this.S0), 1 / dt) : [0, 0, 0]; this.S0 = S; this.shape ||= Rag.shape(this.rig, solve(DANGLE())); if (t < 1.56) { r.pins = { [P.Rsh]: S }; const kick = 7 * Math.sin(t * 15); r.alive(t < 1.5 ? this.shape : null, P.Rsh, Q.mul(Q.axis([1, 0, 0], -17 + kick), Q.axis([0, 1, 0], 176 + 8 * Math.sin(t * 7))), S, vS, t < .6 ? .6 + .4 * ease((t - .44) / .16) : 1); } else { r.pins = {}; r.alive(null); } }
      if (w > 0) o.L = { ...hand(local(V.add(S, V.mul(n, .075 * k))), n, [-.1, .55, .8], 1, k, f), curl: [34, 58, 40], thumb: [30, 26, 16], under: 40, w, firm: 1 };
      const wr = ease((t - 1.41) / .08) * (1 - ease((t - 1.515) / .06)); if (wr > 0) { if (t < 1.505 || !this.headAt) this.headAt = this.man.p ? [...this.man.p[P.head]] : null; const h = this.headAt, d2 = unit(V.add(a.fore.R || [-.3, .1, .95], [0, .1, .25])), n1 = [-.94, .1, -.3], n2 = unit(sub(n1, V.mul(d2, V.dot(n1, d2) * .85))); if (h) o.R = { ...hand(local(V.add(h, [(-.105 + clamp((t - 1.5) * 9, -.55, .9)) * k, .02 * k, -.02 * k])), n2, d2, -1, k, f), curl: [10, 16, 12], thumb: [10, 8, 4], w: wr, pole: [.8, -.5, -.3] }; }
    } else {
      const w = ease((t - .04) / .1), own = V.add(this.origin, V.add(a.hips, V.mul(via([[.2, 0, -.3, .5], [.46, 0, 0, .46], [.7, 0, .06, .4], [1.1, 0, .16, .4], [1.5, 0, .12, .44]], t), k))); if (!this.ank0) { const m = this.man; this.ank0 = ['L', 'R'].map(s => { const q = s === 'L' ? 1 : -1, R = this.rig; return V.add(V.add(V.add(m.pos, Q.rot(m.bones.Pelvis, [q * R.hip[0], R.hip[1], R.hip[2]])), Q.rot(m.bones[s + '_Thigh'], [0, -R.thigh, 0])), Q.rot(m.bones[s + '_Calf'], [0, -R.calf, 0])); }); }
      const u = ease((t - .17) / .16); this.at = [1, 0].map((j, i) => this.ank0[j].map((v, c) => mix(v, own[c] + (c === 0 ? (i ? -.1 : .1) * k : 0), u))); if (this.man instanceof Rag) { const g = V.mul(V.add(this.at[0], this.at[1]), .5), v = this.g0 && dt > 0 ? V.mul(sub(g, this.g0), 1 / dt) : [0, 0, 0]; this.g0 = g; this.man.pins = { [P.Ran]: this.at[0], [P.Lan]: this.at[1] }; this.man.flow = { at: g, v, om: [0, 0, 0], k: 14 * ease((t - .4) / .25) }; this.hang(g, v, .6 * ease((t - .46) / .2)); }
      ['L', 'R'].forEach((s, i) => { const m = i ? -1 : 1, y = a.fore[s] || unit([0, -.6, .8]); o[s] = { ...ankleGrip(local(this.at[i]), this.legDir(i), y, [m, 0, 0], m, k, f, this.grabbed && this.way?.[s]), w }; (this.way ||= {})[s] = o[s].way; });
    } void dt; return o;
  }
  // hanging by the feet he isn't quite limp: he comes to hang straight down, head away from the other's knees
  hang(g, v, hard) { this.shape ||= Rag.shape(this.rig, solve(BYFEET())); if (hard < .02) { this.man.alive(null); return; } const s = this.shape, m = V.mul(V.add(s[P.Lan], s[P.Ran]), .5), q = Q.mul(Q.axis([1, 0, 0], -11 + 3 * Math.sin(this.t * 3.1)), Q.mul(Q.axis([0, 0, 1], 180 + 3 * Math.sin(this.t * 2.3)), Q.axis([0, 1, 0], 6 * Math.sin(this.t * 1.7)))); this.man.alive(s, P.Ran, q, V.add(g, Q.rot(q, sub(s[P.Ran], m))), v, hard); }
  // which way the leg goes on from his hand
  legDir(i) { const m = this.man; if (!(m instanceof Rag)) return [0, 1, 0]; return unit(sub(m.p[i ? P.Lkn : P.Rkn], m.p[i ? P.Lan : P.Ran])); }
  step(dt = 1 / 60) {
    this.events = []; this.t += dt; const m = this.man; if (this.foe) { this.foe.events = []; this.foe.step(dt); }
    if (this.phase === 'fly') { this.fly(dt); m.step(dt); }
    else if (this.phase === 'act') {
      const a = this.act; a.step(dt); for (const e of a.events) { this.events.push(e);
        if (e === 'grab') { this.grabbed = true; if (this.nab.how === 'feet') this.limp([0, 0, .6]); else { const i = n => NAMES.indexOf(n); m.u[i('bend')] -= 190; m.u[i('headPitch')] += 160; m.u[i('twist')] += 120; m.u[i('Lraise')] += 260; m.u[i('Rraise')] += 220; m.u[i('Lelbow')] += 260; m.u[i('Relbow')] += 300; } }
        if (e === 'off') { this.off0 = [...a.hips]; this.limp([0, 6, 0]); }
        if (e === 'hit') { const r = this.man; r.headless = true; this.burst = [...r.p[P.head]]; r.v.forEach((v, i) => { const q = [3, 5, 5.5, 8, 8, 12, 2, 2, 1, 1, 9, 9, 10, 10][i]; v[0] += q; v[1] += q * .12; }); } }
      if (!(this.man instanceof Rag)) this.man.step(dt); this.hipsAt = V.add(this.origin, a.hips);
      if (this.man instanceof Rag && this.nab.how === 'swat' && a.t > .44) void 0;
      if (a.done) { if (this.nab.how === 'feet') { const s = this.sw = new Swing(this.rig); s.adopt({ long: 2.5, drop: .34, sag: 62, feet: 1, room: 1, apart: .2, lean: a.tilt()[0] }, { ...a, hips: V.add(this.origin, a.hips), root: a.root, x: a.x, v: a.v, bow: a.bow, fore: a.fore, turned: a.turned, lags: a.lags, time: a.time, soft: a.soft, hv: a.hv }); this.phase = 'swing'; this.X = [1, 0, 0]; this.rho = .5 * this.k; this.C = sub(V.mul(V.add(this.at[0], this.at[1]), .5), [0, 0, this.rho]); this.held = this.t; this.events.push('held'); }
        else { this.phase = 'end'; this.after = 1e-6; this.pos = [...this.hipsAt]; this.vel = [...a.hv]; this.yaw = 0; this.fast = [0, 0, 0]; this.fl = new Flyer(); this.fl.x.set(a.x); this.fl.v.set(a.v); this.fl.lean.tilt = a.tilt()[0]; this.last = a.bones; } }
    } else if (this.phase === 'swing') {
      const w = this.sw, d = this.nab.do || []; while (this.n < d.length && this.t - this.held >= d[this.n][0]) { const what = d[this.n++][1]; if (what === 'spin') w.spin(); if (what === 'throw') this.go = true; } const aim = this.aim(); w.face = aim.yaw; if (this.go && w.phase !== 'gone') w.toss(aim.yaw, aim.up);
      w.step(dt); for (const e of w.events) { this.events.push(e); if (e === 'thrown') { const r = this.man; r.pins = {}; r.flow = null; const c = r.v[P.mid]; r.v = r.v.map(v => V.add(this.goAt, V.mul(sub(v, c), .55))); this.flew = 0; } }
      if (w.phase !== 'gone') { const Z = w.dir(), X = unit(V.cross([0, 1, 0], Z)), G = V.add(this.C, V.mul(Z, this.rho)); this.at = [.1, -.1].map(x => V.add(G, V.mul(X, x * this.k))); this.man.pins = { [P.Ran]: this.at[0], [P.Lan]: this.at[1] }; this.G = G; this.X = X; this.man.flow = { at: this.C, v: [0, 0, 0], om: V.mul(Q.rot(w.P, [0, 1, 0]), w.om), k: w.phase === 'hold' ? 1.8 + 10 * Math.exp(-(this.t - this.held) * 5) : 3.5 }; { const v = this.g0 && dt > 0 ? V.mul(sub(G, this.g0), 1 / dt) : [0, 0, 0]; this.g0 = G; this.hang(G, v, w.phase === 'hold' ? .15 + .45 * Math.exp(-(this.t - this.held) * 2.5) : 0); } }
      else { this.flew += dt; if (this.foe && this.flew >= this.T && this.foe.dead < 0) { this.foe.blow(); this.man.v = this.man.v.map((v, i) => V.add(V.mul(v, .15), [3 * Math.sin(i * 7), 5 + 3 * Math.sin(i * 3), 3 * Math.cos(i * 5)])); } if (w.t > 1.1 && !this.after) { this.after = 1e-6; this.fl = new Flyer(); this.fl.x.set(w.x); this.fl.v.set(w.v); this.fl.lean.tilt = w.lean.x; this.yaw = w.th; this.pos = [...w.hips]; this.vel = [...w.slip]; this.fast = [0, 0, 0]; } }
    }
    if (this.after) { this.after += dt; this.fast = V.mul(this.vel, -1.5); this.vel = V.add(this.vel, V.mul(this.fast, dt)); this.pos = V.add(this.pos, V.mul(this.vel, dt)); this.fl.step(dt, this.sense(0, 0)); if (!this.over && this.after > 2.6) this.over = this.t; }
    this.show(dt); if (this.man instanceof Rag) { this.keepOff(); this.man.step(dt); } return this;
  }
  keepOff() { // hanging in front of him, not through him
    const w = this.sw, r = this.man; if (this.phase === 'swing' ? w.phase === 'gone' : !(this.phase === 'act' && this.act.t > .5 && this.act.t < 1.52)) return; const Z = this.phase === 'swing' ? w.dir() : [0, 0, 1], h = this.hips, least = (this.nab.how === 'feet' ? .24 : .2) * this.k; r.p.forEach((p, i) => { if (r.pins[i]) return; const d = V.dot(sub(p, h), Z), side = sub(sub(p, h), V.mul(Z, d)), low = p[1] - h[1]; if (d < least && len([side[0], 0, side[2]]) < .5 && low > -1.1) r.p[i] = V.add(p, V.mul(Z, (least - d) * .3)); });
  }
  aim() {
    const f = this.foe, from = this.C, s = this.nab.speed || 52, d0 = f ? null : this.nab.dir || [.25, -.35, 1]; if (!f) { const u = unit(d0); this.T = 9; this.goAt = V.mul(u, s); return { yaw: Math.atan2(u[0], u[2]), up: Math.asin(u[1]) }; } const it = V.add(f.plane.pos, [0, .4, 0]); let T = 1; for (let i = 0; i < 4; i++) T = len(sub(V.add(it, V.mul(f.plane.vel, T)), from)) / s; const d = sub(V.add(it, V.mul(f.plane.vel, T)), from); this.T = T; this.goAt = V.add(V.mul(d, 1 / T), [0, 4.9 * T, 0]); return { yaw: Math.atan2(d[0], d[2]), up: Math.atan2(d[1], Math.hypot(d[0], d[2])) };
  }
  show(dt) {
    if (this.phase === 'fly') { const a = this.act, x = a.x; a.x = this.armed(); a.root = heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank); this.bones = a.pose(); a.x = x; this.hips = V.add(this.pos, [0, this.fl.bob || 0, 0]); return; }
    if (this.phase === 'act') { const a = this.act; this.bones = a.build(this.hands(dt), dt); this.hips = V.add(this.origin, a.hips); }
    if (this.phase === 'swing') { const w = this.sw; if (w.phase !== 'gone') { this.grips = {}; ['L', 'R'].forEach((s, i) => { const m = i ? -1 : 1; this.grips[s] = ankleGrip(this.at[i], this.legDir(i), w.fore[s] || w.dir(), V.mul(this.X, m), m, this.k, this.rig.fist, this.way[s]); }); const mid = V.mul(V.add(this.grips.L.p, this.grips.R.p), .5); this.bones = w.build(mid, this.grips, dt); } else this.bones = w.build([0, 0, 0], this.grips, dt); this.hips = w.hips; }
    if (this.after) { const w = this.sw || this.act, x = w.x, r = w.root; w.x = this.fl.x; w.root = heading(this.yaw, this.fl.lean.tilt, this.fl.lean.bank); const c = w.pose(), k = ease(this.after / .5), from = this.sw ? this.bones : this.last, o = {}; w.x = x; w.root = r; for (const n in c) o[n] = typeof c[n][0] === 'number' ? nlerp(from[n], c[n], k) : c[n].map((q, i) => nlerp(from[n][i], q, k)); this.bones = o; this.hips = this.hips.map((v, i) => mix(v, this.pos[i] + (i === 1 ? this.fl.bob || 0 : 0), k)); }
  }
}
export const NAB_LIST = [
  { id: 'swat', name: 'Shoulder grab and swat', note: 'X: down in front of them, a hand on their shoulder, straight back up, and the right arm takes the head off.', shot: 'nab', nab: { how: 'swat' } },
  { id: 'feet', name: 'By the feet', note: 'Y: both ankles, up into the air, then swung round and thrown like a vehicle.', shot: 'nab', nab: { how: 'feet', do: [[1.2, 'spin'], [2.1, 'throw']], foe: { plane: 'heli', at: [-14, 22, 60], vel: [2, 0, 0], yaw: 70 } } },
  { id: 'feetground', name: 'By the feet, into the ground', note: 'The same, thrown down at the street.', shot: 'nab', nab: { how: 'feet', do: [[.6, 'spin'], [1.2, 'throw']], dir: [.35, -.55, 1] } },
];
