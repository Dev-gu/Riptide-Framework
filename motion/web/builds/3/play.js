// Free play: one place where everything he can do meets. On foot (walk.js), fighting (fight.js), flying (sim.js' Sim), holding on
// to a plane (rides.js), and people who mind their own business until something happens. No renderer in here: the app asks
// where everybody is and draws them.
import { Walker, RIG, SPEED as S } from './walk.js';
import { MOVES } from './fight.js';
import { Person, Car, THROW } from './fights.js';
import { Ride } from './rides.js';
import { V, Q } from './motion.js';
const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len2 = (x, z) => Math.hypot(x, z), kindOf = n => n.replace(/[LR]$/, '');
// boxes to run at: x, z the middle, w wide, d deep, h high. Low and thin: over it. Higher: up on it.
export const YARD = [
  { x: 0, z: 9, w: 5, d: .35, h: .95 }, { x: 8.5, z: 6, w: 3.4, d: 3.4, h: 2.15 }, { x: 11.9, z: 6, w: 3.4, d: 3.4, h: 4.2 }, { x: -8, z: 10, w: .35, d: 6, h: 1.05 },
  { x: -10, z: -7, w: 3, d: 1, h: .3 }, { x: -10, z: -8, w: 3, d: 1, h: .6 }, { x: -10, z: -9, w: 3, d: 1, h: .9 }, { x: -10, z: -11.5, w: 5, d: 4, h: 1.2 }];
const CARS = [[6.2, -6.5, .3], [-6, 3.4, 1.8]], REACH = 2.5;

export class Play {
  // o: { roof: (x, z) => height of a building there, Sim: the flight, tune, people: how many, yard: boxes }
  constructor(rig = RIG, o = {}) {
    this.rig = rig; this.o = o; this.k = rig.h / .95; this.yard = o.yard || YARD; this.f = new Walker(rig); this.mode = 'foot'; this.sim = null; this.ride = null; this.t = 0; this.events = []; this.seed = 7; this.count = 0; this.last = ''; this.target = null; this.rested = 0;
    this.people = [...Array(o.people ?? 6)].map((_, i) => { const a = i * 2.4 + .6, r = 4.5 + i * 1.3, w = new Walker(rig); w.stand([Math.sin(a) * r, 0, Math.cos(a) * r], a + 2); w.age = i * 3.7; return { man: w, body: null, goal: null, wait: 1 + i * .7, fear: 0, from: [0, 0], pace: .85 + this.roll() * .4 }; });
    this.cars = CARS.map(([x, z, y]) => new Car(x, z, y));
  }
  roll() { this.seed = (this.seed * 1103515245 + 12345) % 2147483648; return this.seed / 2147483648; }
  // how high the ground is at a spot, for somebody standing at height y (what is far above him is a wall, not a floor)
  floor(x, z) { let h = this.o.roof ? this.o.roof(x, z) : 0; for (const b of this.yard) if (Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2) h = Math.max(h, b.h); return h; }
  blocked(x, z, base) {
    const r = .24 * this.k; for (const b of this.yard) if (b.h > base + .45 && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r) return true; for (const c of this.cars) if (c.t < 0 && base < 1) { const p = Q.rot(Q.conj(c.rot), [x - c.pos[0], 0, z - c.pos[2]]); if (Math.abs(p[0]) < 2.3 + r && Math.abs(p[2]) < .9 + r) return true; }
    return this.o.roof ? this.o.roof(x, z) > base + .45 : false;
  }
  // somebody on foot, one picture on, among the walls
  walk(w, dt, i) {
    const was = [w.hips[0], w.hips[2]], how = w.how; w.tick(dt, i); if (w.how === 'vault' || w.how === 'climb' || how === 'climb') return;
    let [x, , z] = w.hips; if (this.blocked(x, z, w.base)) { const ox = this.blocked(x, was[1], w.base), oz = this.blocked(was[0], z, w.base), stay = this.blocked(...was, w.base); if (!stay) { const nx = ox ? was[0] : x, nz = ox ? z : was[1]; const free = !(ox && oz) && !this.blocked(nx, nz, w.base), X = free ? nx : was[0], Z = free ? nz : was[1]; w.shove?.(X - x, Z - z); if (!free || ox) w.vel[0] = 0; if (!free || !ox) w.vel[1] = 0; x = X; z = Z; } }
    const g = this.floor(x, z); if (Math.abs(g - w.base) > 1e-3 && (g <= w.base + .46 || w.how === 'air' && w.base + w.hips[1] - .75 * this.rig.h > g)) w.ground(g);
  }
  // what is right in front of him: something to go over, or up on?
  wallAhead(far = 1.35) {
    const f = this.f, d = [Math.sin(f.yaw), Math.cos(f.yaw)], p = [f.hips[0], f.hips[2]]; let best = null;
    for (const b of this.yard) {
      const h = b.h - f.base; if (h < .6 || h > 2.7) continue; const ax = Math.abs(d[0]) > Math.abs(d[1]) ? 0 : 1, c = [b.x, b.z], s = [b.w, b.d], sg = Math.sign(d[ax]) || 1, face = c[ax] - sg * s[ax] / 2, gap = (face - p[ax]) * sg, across = p[1 - ax] + d[1 - ax] / Math.abs(d[ax]) * gap; if (gap < .1 || gap > far + f.speed * .16 || Math.abs(across - c[1 - ax]) > s[1 - ax] / 2 - .2) continue;
      if (!best || gap < best.gap) { const at = [0, 0], n = [0, 0]; at[ax] = face; at[1 - ax] = across; n[ax] = -sg; best = { gap, at, n, h, deep: s[ax] }; }
    }
    return best;
  }
  leap() { // the jump button: over it, up on it, or just a jump
    const w = this.wallAhead(), f = this.f; if (w && w.h <= 1.3 && w.deep <= 1) return f.vault(w); if (w && w.h > 1.3) return f.climb(w); return f.jump(f.speed > 2 ? 4.5 : 4.2);
  }
  // the punch button: the same choice as in the game, nearest first, out of reach means a dash
  hit(toward) {
    const f = this.f, h = f.hips, face = toward ?? f.yaw; if (f.how !== 'foot' || f.move && f.t < f.move.free) return false; const list = [];
    for (const p of [...this.people.filter(p => !p.body), ...this.cars.filter(c => c.t < 0)]) { const q = p.man ? p.man.hips : p.pos, d = len2(q[0] - h[0], q[2] - h[2]), base = p.man ? p.man.base : 0; if (Math.abs(base - f.base) > .6 || d > 7) continue; const off = Math.abs(Math.atan2(Math.sin(Math.atan2(q[0] - h[0], q[2] - h[2]) - face), Math.cos(Math.atan2(q[0] - h[0], q[2] - h[2]) - face))) / D; if (off < (d < REACH ? 110 : 28)) list.push({ p, d, s: d + off / 60 }); }
    list.sort((a, b) => a.s - b.s); const near = list.filter(o => o.d < 5).length, o = list[0]; let m; const r = this.roll(); this.count++;
    if (o && o.d > REACH + (o.p.man ? 0 : 1)) m = 'dash'; else if (near >= 3 && this.count > 3 && r < .3) m = r < .15 ? 'smash' : 'clap'; else do m = ['crossR', 'crossL', 'hookL', 'hookR', 'uppercut', 'kick'][Math.floor(this.roll() * 6)]; while (m === this.last || o && !o.p.man && /hook|upper/.test(m));
    if (/smash|clap/.test(m)) this.count = 0; this.last = m; this.target = o?.p || null; f.strike(m, MOVES[m].own ? null : this.spot(m), this.target && !this.target?.man ? (m === 'kick' ? .78 : .86) * this.k : 0); if (!o) f.yaw = f.yaw; return true;
  }
  spot(m) { const p = this.target, h = this.f.hips; if (!p) return null; if (!p.man) return p.spot(h); const q = p.man.hips, l = len2(q[0] - h[0], q[2] - h[2]) || 1, deep = m === 'kick' || m === 'dash' ? .13 : .1; return [q[0] - (q[0] - h[0]) / l * deep, 0, q[2] - (q[2] - h[2]) / l * deep]; }
  // somebody is knocked over: from here on he only falls
  knock(p, v, turn, how) { const w = p.man, b = p.body = new Person(w.hips[0], w.hips[2], w.yaw, this.rig); b.pos[1] = w.hips[1]; b.x.set(w.solved || w.x); b.hit(v, turn, how); b.base = w.base; p.fear = 9; p.from = [this.f.hips[0], this.f.hips[2]]; }
  scare(x, z, r) { for (const p of this.people) if (!p.body && len2(p.man.hips[0] - x, p.man.hips[2] - z) < r) { p.fear = 5 + this.roll() * 3; p.from = [x, z]; p.goal = null; } }
  blow(m) { // his fist or foot has arrived
    const f = this.f, h = f.hips, d = [Math.sin(f.yaw), 0, Math.cos(f.yaw)]; this.events.push(['blow', m, this.target && !this.target?.man]); this.scare(h[0], h[2], 14);
    if (m === 'smash' || m === 'clap') { this.burst(h[0], h[2], m === 'clap' ? 13 : 8, m === 'clap' ? d : null, 1); return; }
    const p = this.target; if (!p) return; const q = p.man ? p.man.hips : p.pos; if (p.body || len2(q[0] - h[0], q[2] - h[2]) > (p.man ? 2.1 : 3.6)) return; const [fw, up, over, how] = THROW[kindOf(m)], side = m === 'hookL' ? -.55 : m === 'hookR' ? .55 : 0, u = [d[0] + d[2] * side, 0, d[2] - d[0] * side], l = Math.hypot(...u), dir = u.map(v => v / l);
    if (p.man) this.knock(p, [dir[0] * fw, up, dir[2] * fw], V.add(V.cross([0, 1, 0], dir).map(v => v * over), [0, -side * 9, 0]), how); else p.hit([dir[0] * 13, 4.2, dir[2] * 13], V.cross([0, 1, 0], d).map((v, i) => v * 3.2 + (i === 1 ? .7 : 0)));
  }
  burst(x, z, r, d, k) { for (const p of this.people) { const q = p.man.hips, o = [q[0] - x, 0, q[2] - z], l = Math.hypot(...o) || 1, u = o.map(v => v / l); if (p.body || l > r || d && V.dot(u, d) < .5) continue; const s = clamp(1.25 - l / r * .85, .35, 1) * k, ax = V.cross([0, 1, 0], u); this.knock(p, [u[0] * 13 * s, 5.5 * s, u[2] * 13 * s], ax.map(v => v * 4.5 * s), 'folded'); } }
  shoot(pitch = 0) { // straight ahead of him
    const f = this.f; if (!f.shoot()) return false; const c = Math.cos(pitch * D), d = [Math.sin(f.yaw) * c, Math.sin(pitch * D), Math.cos(f.yaw) * c], from = [f.hips[0], f.hips[1] + f.base + .56 * this.k, f.hips[2]]; let best = null, at = 60; this.scare(from[0], from[2], 30);
    for (const p of this.people) if (!p.body) { const q = [p.man.hips[0] - from[0], p.man.hips[1] + p.man.base + .25 - from[1], p.man.hips[2] - from[2]], a = V.dot(q, d); if (a < .4 || a > at) continue; const m = V.add(q, V.mul(d, -a)); if (len2(m[0], m[2]) < .3 && Math.abs(m[1]) < .95) { best = p; at = a; } }
    if (best) this.knock(best, [d[0] * 2.6, 1.1, d[2] * 2.6], V.cross([0, 1, 0], d).map(v => v * 1.6), 'folded'); this.events.push(['shot', at, !!best]); return true;
  }

  // ---- one thing handing over to another ----
  fly() { // from his feet, or out of a fall
    const f = this.f, up = f.how === 'air', p = [f.hips[0], f.base + (up ? Math.max(0, f.hips[1] - this.rig.h) : 0), f.hips[2]], s = this.sim = new this.o.Sim(this.o.tune || {}); if (f.how === 'climb' || f.how === 'vault') { this.sim = null; return false; }
    s.reset({ pos: p, yaw: f.yaw, ground: !up, vel: up ? [f.vel[0], f.yv, f.vel[1]] : [0, 0, 0] }); s.roof = (x, z) => this.floor(x, z); this.mode = 'fly'; this.rested = 0; this.jump = !up; this.events.push(['mode', 'fly']); return true;
  }
  land() { const s = this.sim; this.f.stand([...s.pos], s.yaw); this.f.base = this.floor(s.pos[0], s.pos[2]); this.mode = 'foot'; this.sim = null; this.events.push(['mode', 'foot']); }
  // after sim.step: has he come down? going: the stick is pushed
  flown(dt, going) {
    const s = this.sim; if (s.impact && s.slam) { this.burst(s.pos[0], s.pos[2], 9, null, 1); this.scare(s.pos[0], s.pos[2], 40); } if (!s.ground || s.lift) { this.rested = 0; return; } this.rested += dt; if (this.rested > (s.fl.act ? 9 : going ? .15 : .6)) this.land();
  }
  // a plane comes along: he flies up to it and holds on
  call(kind = 'jet') {
    const s = this.sim; if (this.mode !== 'fly' || this.ride || s.pos[1] < 60) return false; const r = this.ride = new Ride({ ride: { plane: kind, side: this.roll() < .5 ? -1 : 1, lock: 0, last: 4, do: [] } }, this.rig), p = r.plane, d = [Math.sin(s.yaw), 0, Math.cos(s.yaw)], l = [d[2], 0, -d[0]];
    p.yaw = s.yaw / D; p.pos = V.add(s.pos, V.add(V.mul(d, 130), V.add(V.mul(l, -14 * r.side), [0, 9, 0]))); p.vel = V.mul(d, p.v); r.pos = [...s.pos]; r.vel = [...s.vel]; r.yaw = s.yaw; r.fl = s.fl; r.frame(); r.show(); this.mode = 'ride'; this.events.push(['mode', 'ride']); return true;
  }
  letGo() { const r = this.ride; if (r?.phase === 'ride' && r.caught >= 0 && r.rider.phase === 'hold') r.rider.leap(); }

  // one picture. i: { move: [x, z] m/s in the world, face, crouch, aim, pitch }. Flying is stepped by whoever steers it; flown() after it.
  step(dt = 1 / 60, i = {}) {
    this.t += dt; const f = this.f;
    if (this.mode === 'foot') {
      const was = f.landed, m = f.move, name = f.name; if (m && this.target?.man && !this.target.body && !m.own) f.follow(this.spot(name)); this.walk(f, dt, i); if (m && f.landed && !was) this.blow(name); for (const e of f.events) this.events.push(['foot', e]);
      for (const p of this.people) if (!p.body && p.man.base === f.base && !f.move) { const x = f.hips[0] - p.man.hips[0], z = f.hips[2] - p.man.hips[2], l = len2(x, z), r = .46 * this.k; if (l < r && l > 1e-3) p.man.shove((x / l) * (l - r), (z / l) * (l - r)); }
    }
    if (this.ride) { const r = this.ride; r.step(dt); for (const e of r.events) this.events.push(['ride', e]);
      if (this.mode === 'ride' && r.phase === 'end') { const s = this.sim; Object.assign(s, { pos: [...r.pos], vel: [...r.vel], acc: [0, 0, 0], yaw: r.yaw, turn: 0, pitch: 0, ground: false, boostWas: 0 }); s.fl = r.fl; r.fl = new r.fl.constructor(); this.mode = 'fly'; this.events.push(['mode', 'fly']); }
      if (r.over && this.mode !== 'ride') { this.ride = null; this.events.push(['rideover']); } }
    for (const p of this.people) this.live(p, dt); for (const c of this.cars) c.step(dt); return this;
  }
  live(p, dt) {
    const w = p.man; if (p.body) { const b = p.body; b.step(dt); const g = this.floor(b.pos[0], b.pos[2]); if (g < b.base) { b.pos[1] += b.base - g; b.base = g; } if (b.t > 4.2 + p.pace && Math.hypot(...b.v) < .4) { w.stand([b.pos[0], b.base, b.pos[2]], b.yaw); w.how = 'land'; w.heavy = true; w.since = 0; w.y = w.hips[1] = this.rig.h * .62; p.body = null; p.fear = 7; p.raised = this.t; } return; }
    p.fear -= dt; p.wait -= dt; const h = w.hips; let move = [0, 0], face;
    if (p.fear > 0) { const a = [h[0] - p.from[0], h[2] - p.from[1]], l = len2(...a) || 1, v = 5.4 * p.pace; if (l < 46) { move = a.map(x => x / l * v); face = Math.atan2(...a); } }
    else { if (!p.goal && p.wait <= 0) { const a = this.roll() * 6.283, r = 3 + this.roll() * 13; p.goal = [Math.sin(a) * r, Math.cos(a) * r]; p.since = 0; } if (p.goal) { const a = [p.goal[0] - h[0], p.goal[1] - h[2]], l = len2(...a), v = Math.min(l * 1.2, S.walk * p.pace); p.since += dt; if (l < .5 || p.since > 25) { p.goal = null; p.wait = 1 + this.roll() * 5; } else { move = a.map(x => x / l * v); face = Math.atan2(...a); } } }
    const x = h[0], z = h[2]; this.walk(w, dt, { move, face }); if (move[0] || move[1]) { const went = len2(w.hips[0] - x, w.hips[2] - z) / dt; p.stuck = went < .2 && w.speed < .4 ? (p.stuck || 0) + dt : 0; if (p.stuck > .8) { p.goal = null; p.wait = 0; p.stuck = 0; if (p.fear > 0) p.from = [h[0] + this.roll() * 8 - 4, h[2] + this.roll() * 8 - 4]; } }
  }
}
