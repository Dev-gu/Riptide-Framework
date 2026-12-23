// Looks a move over the way a careful eye would: joints a body can't do, feet that slide, limbs that jump, parts under the
// ground. Numbers only, so it runs in the app, for an agent, and in Node.
import { Q, V } from './motion.js';
const D = Math.PI / 180, len = v => Math.hypot(...v), sub = (a, b) => a.map((v, i) => v - b[i]);
// hinge and swing of each joint, worked out from the bones as they really are, after the feet and fists were placed
const LIM = { knee: [0, 152], kneeSideways: [-1, 1], elbow: [0, 154], thighBack: [-50, 135], neck: [0, 80], spine: [0, 85], ankle: [-62, 84] };
// play: has step() and .f { bones, hips, feet, rig }. seconds: how long. Returns { ok, seconds, problems: [{ what, from, to, worst, at }] }
export function check(play, seconds, { air = false } = {}) {
  const found = {}, put = (what, t, by, value) => { if (!(by > 0) && by === by) return; const b = found[what] ||= { what, from: t, to: t, by: 0, times: 0 }; b.to = t; b.times++; if (by > b.by || by !== by) { b.by = by; b.worst = value; b.at = t; } };
  let last = null, before = null, feet = {}, t = 0; const n = Math.round(seconds * 60), R = play.f.rig;
  for (let i = 0; i < n; i++) {
    play.step(1 / 60); t = +((i + 1) / 60).toFixed(3); const f = play.f, b = f.bones; if (f.hips.some(v => !isFinite(v))) { put('not a number', t, NaN, 0); break; }
    const y = p => p[1] + f.hips[1];
    for (const s of ['L', 'R']) {
      const m = s === 'L' ? 1 : -1, N = s === 'L' ? 'left ' : 'right ', down = q => Q.rot(q, [0, -1, 0]), along = q => Q.rot(q, [m, 0, 0]), ang = (a, c) => Math.acos(Math.max(-1, Math.min(1, V.dot(a, c)))) / D, lim = (k, v, w) => put(N + w, t, Math.max(LIM[k][0] - v, v - LIM[k][1]), Math.round(v));
      const th = down(b[s + '_Thigh']), ca = down(b[s + '_Calf']), kn = ang(th, ca), fwd = V.dot(ca, Q.rot(b[s + '_Thigh'], [0, 0, 1])); lim('knee', kn, 'knee bent too far'); if (kn > 8 && fwd > .12) put(N + 'knee bends the wrong way', t, kn, Math.round(kn));
      lim('elbow', ang(along(b[s + '_UpperArm']), along(b[s + '_Forearm'])), 'elbow bent too far'); const foot = Q.mul(Q.conj(b[s + '_Calf']), b[s + '_Foot']), z = Q.rot(foot, [0, 0, 1]); lim('ankle', Math.atan2(-z[1], z[2]) / D, 'ankle bent too far');
      const M = v => [v[0] * m, v[1], v[2]], knee = V.add(Q.rot(b.Pelvis, M(R.hip)), V.mul(th, R.thigh)), an = V.add(knee, V.mul(ca, R.calf)); put(N + 'knee under the ground', t, -(y(knee) - .02) * 100, Math.round(y(knee) * 100)); put(N + 'foot under the ground', t, -(y(an) - .015) * 100, Math.round(y(an) * 100));
      const o = f.feet?.[s]; if (o && o.on && !o.free) { if (feet[s]) { const d = Math.hypot(o.p[0] - feet[s][0], o.p[2] - feet[s][2]) * 100; put(N + 'foot slides', t, d - .4, +d.toFixed(1)); } feet[s] = [...o.p]; const miss = len(sub(V.add(an, f.hips), f.ankle ? f.ankle(o, f.legs?.[s]?.heel ?? o.heel).p : V.add(an, f.hips))) * 100; put(N + 'leg too short for its foot', t, miss - 6, Math.round(miss)); } else feet[s] = null;
    }
    const upv = q => Q.rot(q, [0, 1, 0]), a2 = (p, q) => Math.acos(Math.max(-1, Math.min(1, V.dot(upv(p), upv(q))))) / D; put('neck bent too far', t, a2(b.Spine2, b.Head) - LIM.neck[1], Math.round(a2(b.Spine2, b.Head))); put('spine bent too far', t, a2(b.Pelvis, b.Spine2) - LIM.spine[1], Math.round(a2(b.Pelvis, b.Spine2)));
    if (last) { // a jump: far more turn in one picture than in the ones next to it
      const now = {}; for (const k of KEYS) { const p = b[k], q = last[k], c = Math.min(1, Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3])); now[k] = 2 * Math.acos(c) / D; if (before) put(k.replace('_', ' ') + ' jumps', t, now[k] - 40 - before[k] * 1.6, Math.round(now[k])); } before = now;
      const hips = [f.hips[0], f.hips[1] + (f.base || 0), f.hips[2]], v = sub(hips, last.hips).map(x => x * 60); if (last.v) put('body jumps', t, len(sub(v, last.v)) - 8, +len(sub(v, last.v)).toFixed(1)); last.v2 = v;
    }
    const v = last?.v2; last = { hips: [f.hips[0], f.hips[1] + (f.base || 0), f.hips[2]], v }; for (const k of KEYS) last[k] = [...b[k]];
  }
  void air; const list = Object.values(found).map(({ what, from, to, worst, at, times }) => ({ what, from, to, worst, at, pictures: times })); return { ok: !list.length, seconds: +t.toFixed(2), problems: list };
}
const KEYS = ['Pelvis', 'Spine2', 'Head', 'L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm', 'L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'L_Foot', 'R_Foot'];
