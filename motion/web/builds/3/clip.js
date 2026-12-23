// Animations made as data: a list of moments, each with the angles of the joints that matter. What the app's animation maker
// and any agent writes, and what gets exported for a mod. No renderer in here.
import { Fighter, RIG } from './fight.js';
import { NAMES, POSES, Q, V } from './motion.js';
const D = Math.PI / 180, N = NAMES.length, IX = Object.fromEntries(NAMES.map((n, i) => [n, i])), SIDES = ['L', 'R'], STAND = POSES.stand;
export { STAND };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

// what a real joint can do, in degrees (fist: 0 open to 1 closed, flat: 0 or 1)
export const LIMITS = {
  pelvisPitch: [-60, 100], pelvisRoll: [-40, 40], pelvisYaw: [-180, 180], bend: [-35, 80], side: [-40, 40], twist: [-60, 60], headPitch: [-65, 55], headYaw: [-80, 80], headRoll: [-40, 40],
  raise: [-50, 180], swing: [-60, 140], elbowOut: [-60, 90], shrug: [-15, 30], reach: [-25, 30], spread: [-20, 60], elbow: [0, 150], palm: [-90, 95], wrist: [-70, 75], fist: [0, 1],
  hip: [-35, 130], out: [-25, 60], kneeOut: [-45, 60], knee: [0, 150], point: [-35, 95], flat: [0, 1] };
export const MEANS = {
  pelvisPitch: 'hips tip forward +', pelvisRoll: 'hips tip to his right +', pelvisYaw: 'hips turn to his left +', bend: 'spine forward +, back -', side: 'spine to his right +', twist: 'chest turns to his left +', headPitch: 'looks down +, up -', headYaw: 'looks to his left +', headRoll: 'head to his right +',
  raise: '0 arm hangs, 90 level, 180 overhead', swing: 'which way it is raised: 0 to the front, 90 to the side', elbowOut: 'elbow turned out +', shrug: 'shoulder up +', reach: 'shoulder forward +', spread: 'whole arm away from the body +', elbow: 'bent +', palm: 'forearm turned +', wrist: 'hand bent +', fist: '0 open, 1 closed',
  hip: 'thigh forward +', out: 'leg out to its side +', kneeOut: 'knee turned out +', knee: 'bent +', point: 'toes pointed +', flat: '1 keeps the sole level' };
const kind = n => /^[LR][a-z]/.test(n) ? n.slice(1) : n;
export const limitOf = n => LIMITS[kind(n)];

// is it a clip, and if not, what is wrong with it? Returns a list of problems in words.
export function problems(c) {
  const p = [], num = v => typeof v === 'number' && isFinite(v); if (!c || typeof c !== 'object') return ['not an object'];
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(c.id || '')) p.push('id: 1 to 40 small letters, digits and dashes'); if (typeof c.name !== 'string' || !c.name.trim() || c.name.length > 60) p.push('name: 1 to 60 characters');
  if (!num(c.length) || c.length < .1 || c.length > 60) p.push('length: 0.1 to 60 seconds'); if (!Array.isArray(c.keys) || !c.keys.length || c.keys.length > 200) return [...p, 'keys: 1 to 200 moments'];
  let last = -1; c.keys.forEach((k, i) => {
    if (!num(k?.t) || k.t < 0 || k.t > c.length + 1e-6) p.push(`keys[${i}].t: from 0 to length`); else if (k.t <= last) p.push(`keys[${i}].t: later than the one before`); last = k?.t;
    if (!k?.pose || typeof k.pose !== 'object') { p.push(`keys[${i}].pose is missing`); return; } for (const n in k.pose) { const l = limitOf(n); if (!(n in IX)) p.push(`keys[${i}].pose.${n}: no such joint`); else if (!num(k.pose[n])) p.push(`keys[${i}].pose.${n}: not a number`); else if (k.pose[n] < l[0] || k.pose[n] > l[1]) p.push(`keys[${i}].pose.${n}: ${k.pose[n]} is more than a body can do (${l[0]} to ${l[1]})`); }
    if (k.hips && (!Array.isArray(k.hips) || k.hips.length !== 3 || !k.hips.every(num) || Math.hypot(...k.hips) > 60)) p.push(`keys[${i}].hips: [left, height, forward], height 1 = standing`);
  });
  if (c.feet && !Array.isArray(c.feet)) p.push('feet: a list'); else (c.feet || []).forEach((s, i) => { if (!/^[LR]$/.test(s?.f) || !Array.isArray(s.t) || !(s.t[1] > s.t[0])) p.push(`feet[${i}]: f is L or R, t is [from, to]`); for (const n of ['x', 'z', 'yaw', 'lift', 'heel']) if (s?.[n] !== undefined && !num(s[n])) p.push(`feet[${i}].${n}: not a number`); });
  return p;
}

// Through its moments without swinging past them; round and round when it loops.
function curve(ts, vs, t, loop) {
  const n = ts.length; if (n === 1) return vs[0]; const L = loop || 0; if (!L) { if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1]; }
  const T = i => ts[((i % n) + n) % n] + Math.floor(i / n) * L, X = i => vs[((i % n) + n) % n]; let i = 0; if (L) { while (i < n && t >= ts[i]) i++; i--; } else while (i < n - 2 && t > ts[i + 1]) i++;
  const slope = j => { if (!L && (j <= 0 || j >= n - 1)) return 0; const a = T(j) - T(j - 1), b = T(j + 1) - T(j), p = (X(j) - X(j - 1)) / a, q = (X(j + 1) - X(j)) / b; if (p * q <= 0) return 0; const w1 = 2 * b + a, w2 = b + 2 * a; return (w1 + w2) / (w1 / p + w2 / q); };
  const a = T(i), h = T(i + 1) - a, u = (t - a) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * X(i) + (u3 - 2 * u2 + u) * h * slope(i) + (-2 * u3 + 3 * u2) * X(i + 1) + (u3 - u2) * h * slope(i + 1);
}

export class Clip extends Fighter {
  // clip.plant (true unless it says false): the feet stand where they are and the legs are worked out from the hips; false: the legs follow the pose
  constructor(clip, rig = RIG) { super(rig); this.clip = clip; this.at0 = 0; this.t = 0; this.over = 0; this.events = []; this.foes = []; this.props = []; this.f = this; this.base = 0;
    const last = clip.keys[clip.keys.length - 1], K = clip.loop && clip.keys.length > 1 && last.t > clip.length - 1e-6 ? clip.keys.slice(0, -1) : clip.keys; // round and round: its end is its start
    this.ts = K.map(k => k.t); this.rows = NAMES.map(n => K.map(k => k.pose[n] ?? STAND[n] ?? 0)); this.hipRows = [0, 1, 2].map(i => K.map(k => k.hips ? k.hips[i] : i === 1 ? 1 : 0)); this.anyHips = K.some(k => k.hips); this.k = rig.h / .95; this.home = structuredClone(this.feet); this.pose(0); this.over = this.ended = 0; }
  pose(t) {
    const c = this.clip, L = c.loop ? c.length : 0, u = L ? t % L : Math.min(t, c.length), plant = c.plant !== false; NAMES.forEach((n, i) => { this.x[i] = curve(this.ts, this.rows[i], u, L); });
    const h = [0, 1, 2].map(i => curve(this.ts, this.hipRows[i], u, L)); this.hips = [h[0] * this.k, h[1] * this.rig.h, h[2] * this.k];
    for (const f of SIDES) { const o = this.feet[f], a = this.home[f]; Object.assign(o, { p: [...a.p], yaw: a.yaw, heel: 0, on: 1, free: plant ? 0 : 1 }); for (const s of c.feet || []) { if (s.f !== f || u < s.t[0]) continue; const e = clamp((u - s.t[0]) / (s.t[1] - s.t[0]), 0, 1), w = ease(e), was = [...o.p]; if (s.x !== undefined) o.p[0] = mix(was[0], s.x * this.k, w); if (s.z !== undefined) o.p[2] = mix(was[2], s.z * this.k, w); if (s.x !== undefined || s.z !== undefined) { o.p[1] = (s.lift ?? .07) * this.k * Math.sin(Math.PI * e); o.on = e < 1 ? 0 : 1; } if (s.yaw !== undefined) o.yaw = mix(o.yaw, s.yaw * D, w); if (s.heel !== undefined) o.heel = mix(o.heel, s.heel, w); } }
    this.settle();
    if (!plant && !c.air) { let low = 9; for (const p of this.low()) low = Math.min(low, p); this.hips[1] = this.anyHips ? Math.max(this.hips[1], -low) : -low; } // whatever is lowest touches the ground
  }
  raw(t, i) { return curve(this.ts, this.rows[i], t, this.clip.loop ? this.clip.length : 0); }
  rawHips(t, i) { return curve(this.ts, this.hipRows[i], t, this.clip.loop ? this.clip.length : 0); }
  low() { const R = this.rig, b = this.bones, o = [-.1]; for (const s of SIDES) { const m = s === 'L' ? 1 : -1, knee = V.add(Q.rot(b.Pelvis, [R.hip[0] * m, R.hip[1], R.hip[2]]), Q.rot(b[s + '_Thigh'], [0, -R.thigh, 0])), an = V.add(knee, Q.rot(b[s + '_Calf'], [0, -R.calf, 0])), ball = V.add(an, Q.rot(b[s + '_Foot'], R.ball)); o.push(knee[1] - .06, an[1] - R.ankle * .95, ball[1] - (R.ankle + R.ball[1])); } return o; }
  step(dt = 1 / 60) { this.t += dt; this.pose(this.t); if (this.clip.loop ? this.t >= Math.max(this.clip.length * 2, 4) : this.t >= this.clip.length + .4) this.ended ||= this.t; this.over = this.ended || 0; return this; } // (fight.js keeps something else in over while it works)
}

// ---- going out ----
// Every bone of a move at so many pictures a second, as a mod needs it: world turns from a T-pose (y up, faces +z, left is +x)
// and where the hips are. play: anything with step(), .f.bones and .f.hips.
export const BONES = ['Pelvis', 'Spine0', 'Spine1', 'Spine2', 'Neck0', 'Head', ...SIDES.flatMap(s => ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'Toe0'].map(b => s + '_' + b))];
// loop: the last picture would be the first one again, so it is left out. fps comes out a little different when the length isn't a whole number of pictures.
export function bake(play, seconds, fps = 30, loop = false) {
  const n = Math.max(1, Math.round(seconds * fps)), k = Math.max(1, Math.round(60 / fps)), dt = seconds / n / k, out = { fps: n / seconds, bones: BONES, frames: [] };
  const take = () => out.frames.push({ hips: play.f.hips.map((v, i) => +(v + (i === 1 ? play.f.base || 0 : 0)).toFixed(4)), q: BONES.map(b => play.f.bones[b].map(v => +v.toFixed(5))) }); take();
  for (let i = 1; i < (loop ? n : n + 1); i++) { for (let j = 0; j < k; j++) play.step(dt); take(); } return out;
}
export function toCpp(id, name, baked, loop) {
  const v = 'clip_' + id.replace(/[^a-z0-9]/g, '_'), f = x => { const s = String(+x.toFixed(4)); return (/[.e]/.test(s) ? s : s + '.') + 'f'; };
  return `// ${name.replace(/[^\x20-\x7e]/g, '')}: made with Riptide Motion. Play it with rclip.h.\n// One row a picture: hips x y z, then x y z w for each of the ${BONES.length} bones in rclip::BONES.\n#pragma once\n#include "rclip.h"\nstatic const float ${v}_rows[${baked.frames.length}][${3 + BONES.length * 4}] = {\n${baked.frames.map(r => '  {' + [...r.hips, ...r.q.flat()].map(f).join(',') + '}').join(',\n')}\n};\nstatic const rclip::Clip ${v} = {&${v}_rows[0][0], ${baked.frames.length}, ${f(baked.fps)}, ${loop ? 'true' : 'false'}};\n`;
}
