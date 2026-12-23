// A small stand-in for the game: it flies a body around and tells motion.js how it moves. Metres and seconds.
import { Flyer } from './motion.js';
const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const BOOST = [0, 48, 80, 120, 165];

export class Sim {
  constructor(tune) { this.tune = tune; this.reset(); }
  reset(o = {}) {
    Object.assign(this, { pos: [0, 0, 0], yaw: 0, vel: [0, 0, 0], acc: [0, 0, 0], ground: true, turn: 0, pitch: 0, lift: 0, near: 0, impact: 0, boostWas: 0, roof: null }, o);
    this.fl = new Flyer(); if (this.tune) Object.assign(this.fl.tune, this.tune);
    if (!this.ground) for (let i = 0; i < 240; i++) this.fl.step(1 / 60, this.sense(o.boost0 || 0));
  }
  dir() { return [[Math.cos(this.yaw), 0, -Math.sin(this.yaw)], [Math.sin(this.yaw), 0, Math.cos(this.yaw)]]; }
  sense(boost) {
    const [l, f] = this.dir(), dot = (a, b) => a[0] * b[0] + a[2] * b[2];
    return { ground: this.ground, near: this.near, vel: [dot(this.vel, l), this.vel[1], dot(this.vel, f)], acc: [dot(this.acc, l), this.acc[1], dot(this.acc, f)], turn: this.turn, boost };
  }
  // i: { f, s, u: -1..1 (forward, left, up), boost: 0..4, turn: deg/s, pitch: deg, jump, dive }
  step(dt, i) {
    const ease = (a, b, r) => a + (b - a) * (1 - Math.exp(-r * dt));
    this.impact = 0;
    if (i.face !== undefined) { // steer towards a heading (flying it yourself)
      const off = Math.atan2(Math.sin(i.face - this.yaw), Math.cos(i.face - this.yaw)) / D, most = i.boost ? 95 : 260;
      this.turn = ease(this.turn, clamp(off * 2.6, -most, most), 7);
    } else this.turn = ease(this.turn, i.turn || 0, 3.2);
     this.pitch = ease(this.pitch, i.pitch || 0, 2.4); this.yaw += this.turn * D * dt;
    if (this.ground) {
      if (i.jump && !this.lift) { this.lift = 1e-6; this.fl.play('takeoff'); }
      if (this.lift) { this.lift += dt; if (this.lift > .36) { this.ground = false; this.vel = [0, 9, 0]; } }
      if (this.ground) { this.vel = [0, 0, 0]; this.acc = [0, 0, 0]; }
    } else {
      const [l, f] = this.dir(), boost = i.boost || 0;
      if (boost && !this.boostWas && Math.hypot(...this.vel) < 25) this.fl.play('burst');
      this.boostWas = boost;
      let want, rate;
      if (this.lift) { this.lift += dt; want = [0, 17, 0]; rate = 6; if (this.lift > .8) this.lift = 0; }
      else if (i.drop) { want = [f[0] * 6, -38, f[2] * 6]; rate = 1.6; }
      else if (boost) { const c = Math.cos(this.pitch * D), v = BOOST[boost]; want = [f[0] * c * v, Math.sin(this.pitch * D) * v, f[2] * c * v]; rate = 1.7; }
      else {
        const v = (i.f || 0) * (i.f < 0 ? 9 : 13), s = (i.s || 0) * 10; rate = Math.hypot(...this.vel) > 20 ? 2 : 2.3;
        want = [f[0] * v + l[0] * s, (i.u || 0) * 9, f[2] * v + l[2] * s];
        if (want[1] < 0) want[1] = Math.max(want[1], -1.4 - Math.max(0, this.pos[1] - (this.roof ? this.roof(this.pos[0], this.pos[2]) : 0)) * 1.7);
      }
      const was = [...this.pos];
      for (let k = 0; k < 3; k++) { this.acc[k] = ease(this.acc[k], (want[k] - this.vel[k]) * rate, 10); this.vel[k] += this.acc[k] * dt; this.pos[k] += this.vel[k] * dt; }
      // buildings, when flying freely: stopped by walls, landing on roofs
      let floor = this.roof ? this.roof(this.pos[0], this.pos[2]) : 0;
      if (this.pos[1] < floor - 2.5) { for (const k of [0, 2]) { this.pos[k] = was[k]; this.vel[k] = this.acc[k] = 0; } floor = this.roof(was[0], was[2]); if (this.pos[1] < floor - 2.5) floor = 0; }
      const fall = -this.vel[1]; this.near = fall > .5 && !(boost && this.pitch > -5) ? clamp(1.15 - (this.pos[1] - floor) / Math.max(fall * .42, 1.2), 0, 1) : ease(this.near, 0, 6);
      if (this.pos[1] <= floor && fall > 0) { this.pos[1] = floor; this.ground = true; this.near = 0; this.lift = 0; this.impact = fall; this.vel = [0, 0, 0]; this.fl.play(fall > 16 ? 'hero' : 'soft'); }
    }
    this.fl.step(dt, this.sense(i.boost || 0));
  }
}

// [seconds, what the pilot does, camera]
const F = { f: 1 };
export const MOVES = [
  { id: 'flight', name: 'Whole flight', note: 'Everything in one go, from standing to landing.', steps: [
    [1.3, {}, 'three'], [2.4, { jump: 1 }, 'three'], [2.8, {}, 'front'], [3.4, { f: 1, u: .3 }, 'side'], [2.2, { s: 1, f: .3 }, 'back'], [3.6, { boost: 1, pitch: 17 }, 'side'], [2.6, { boost: 1, turn: 62 }, 'back'], [2.8, { boost: 1, turn: -62 }, 'back'],
    [3.4, { boost: 3 }, 'three'], [2.8, { boost: 1, pitch: 78 }, 'side'], [3, { boost: 1, pitch: -62 }, 'side'], [1.6, { boost: 1 }, 'side'], [2.6, {}, 'side'], [1.6, {}, 'front'], [30, { drop: 1 }, 'three', 'ground'], [3.2, {}, 'three']] },
  { id: 'hover', name: 'Hover', note: 'Floating in place, from the stance you liked.', air: 60, steps: [[12, {}, 'three']] },
  { id: 'cruise', name: 'Cruise', note: 'Flying without boost. He stays upright and leans into it.', air: 60, steps: [[1.4, {}, 'side'], [5, F, 'side'], [2.6, {}, 'side']] },
  { id: 'drift', name: 'Sideways and back', note: 'Left, right, then backwards, without turning round.', air: 60, steps: [[1, {}, 'back'], [2.6, { s: 1 }, 'back'], [3, { s: -1 }, 'back'], [1.2, {}, 'back'], [2.8, { f: -1 }, 'side'], [1.4, {}, 'side']] },
  { id: 'updown', name: 'Up and down', note: 'Climbing and sinking slowly.', air: 60, steps: [[1, {}, 'three'], [3, { u: 1 }, 'three'], [1.4, {}, 'three'], [3, { u: -1 }, 'three'], [1.2, {}, 'three']] },
  { id: 'boost', name: 'Boost', note: 'Coils up, then one fist out in front.', air: 60, steps: [[1.4, {}, 'side'], [6, { boost: 1 }, 'side'], [2.6, {}, 'side']] },
  { id: 'max', name: 'Top speed', note: 'Speeding up while boosting brings both fists forward.', air: 60, steps: [[3, { boost: 1 }, 'three'], [6, { boost: 4 }, 'three']], b: 1 },
  { id: 'turn', name: 'Banked turns', note: 'The shoulders go in first, the legs swing wide.', air: 60, steps: [[1.5, { boost: 1 }, 'back'], [2.8, { boost: 1, turn: 65 }, 'back'], [3, { boost: 1, turn: -65 }, 'back'], [1.5, { boost: 1 }, 'back']], b: 1 },
  { id: 'climb', name: 'Straight up', note: 'The whole body points at the sky.', air: 60, steps: [[1.6, { boost: 1 }, 'side'], [3.6, { boost: 1, pitch: 86 }, 'side'], [2, { boost: 1 }, 'side']], b: 1 },
  { id: 'dive', name: 'Dive', note: 'Head first, arms swept back.', air: 320, steps: [[1.6, { boost: 1 }, 'side'], [4, { boost: 2, pitch: -68 }, 'side'], [2, { boost: 1 }, 'side']], b: 1 },
  { id: 'stop', name: 'Hard stop', note: 'Legs swing through, arms open, then back to hovering.', air: 60, steps: [[2, { boost: 2 }, 'side'], [4, {}, 'side']], b: 1 },
  { id: 'takeoff', name: 'Take-off', note: 'Crouch, push, launch.', steps: [[1.1, {}, 'three'], [3.4, { jump: 1 }, 'three']] },
  { id: 'soft', name: 'Soft landing', note: 'Feet reach for the ground and the knees take it.', air: 7, steps: [[.8, {}, 'three'], [20, { u: -1 }, 'three', 'ground'], [2.4, {}, 'three']] },
  { id: 'hero', name: 'Hero landing', note: 'For fast drops. Fist down, hold, look up, stand.', air: 45, steps: [[.8, {}, 'three'], [20, { drop: 1 }, 'three', 'ground'], [3.6, {}, 'three']] },
];
