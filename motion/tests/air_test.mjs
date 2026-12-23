// Plays every move with a vehicle or a person in his hands, on two bodies of different size, and looks it over: joints a
// body can't do, arms too short for what they hold, limbs and hips that jump.
//   node tests/air_test.mjs [id,id]
import { Toss, Nab, Blow, MOVES, Q, V } from '../web/builds/3/sim.js';
import { RIG } from '../web/builds/3/fight.js';

const D = Math.PI / 180, only = process.argv[2]?.split(',');
const tall = { ...RIG, h: 1.01, ankle: .097, thigh: .447, calf: .431, arm: .291, fore: .262, fist: .104, hip: [.09, -.03, .01], ball: [.01, -.075, .15] };
const acos = x => Math.acos(Math.max(-1, Math.min(1, x))) / D;
const between = (p, q) => 2 * Math.acos(Math.min(1, Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3]))) / D;
// least, most, and for how many pictures it may be a little over
const LIMITS = { hip: [-34, 130], legOut: [-24, 64], knee: [0, 152], elbow: [0, 154], wristBend: [-90, 84], wristSide: [-50, 50], head: [0, 88], spine: [0, 74] };
const PARTS = ['Pelvis', 'Spine2', 'Head', 'L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm', 'L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf'];
let bad = 0;
for (const m of MOVES) {
  const Kind = m.toss ? Toss : m.nab ? Nab : m.blow ? Blow : null;
  if (!Kind || only && !only.includes(m.id)) continue;
  for (const [name, rig] of [['', RIG], [' (tall)', tall]]) {
    const g = new Kind(m, rig), found = {}, put = (what, v, lo, hi, room = 0) => { if (v >= lo && v <= hi) return; const o = v !== v ? 1e9 : Math.max(lo - v, v - hi), f = found[what] ||= { o: 0, n: 0, room }; f.n++; if (o > f.o) Object.assign(f, { o, v, t: g.t }); };
    let last = null, turn = null, vel = null, held = false;
    while (g.t < 20 && !g.over) {
      g.step(1 / 60); const b = g.bones;
      if (g.hips.some(v => v !== v)) { put('not a number', NaN, 0, 0); break; }
      for (const s of ['L', 'R']) {
        const q = s === 'L' ? 1 : -1, pel = Q.conj(b.Pelvis), own = v => { const r = Q.rot(pel, v); return [r[0] * q, r[1], r[2]]; }, th = own(Q.rot(b[s + '_Thigh'], [0, -1, 0])), ca = own(Q.rot(b[s + '_Calf'], [0, -1, 0])), front = own(Q.rot(b[s + '_Thigh'], [0, 0, 1])), knee = acos(V.dot(th, ca));
        put(s + ' hip', Math.atan2(th[2], -th[1]) / D, ...LIMITS.hip); put(s + ' leg out', Math.asin(th[0]) / D, ...LIMITS.legOut); put(s + ' knee', knee, ...LIMITS.knee); if (knee > 8 && V.dot(ca, front) > .1) put(s + ' knee bends the wrong way', knee, 0, 0);
        const a = [q, 0, 0], h = Q.rot(Q.mul(Q.conj(b[s + '_Forearm']), b[s + '_Hand']), a); put(s + ' elbow', acos(V.dot(Q.rot(b[s + '_UpperArm'], a), Q.rot(b[s + '_Forearm'], a))), ...LIMITS.elbow); put(s + ' wrist', Math.atan2(-h[1], h[0] * q) / D, ...LIMITS.wristBend, 3); put(s + ' wrist sideways', Math.asin(h[2]) / D, ...LIMITS.wristSide, 8);
      }
      put('neck', between(b.Spine2, b.Head), ...LIMITS.head); put('spine', between(b.Pelvis, b.Spine2), ...LIMITS.spine);
      const gap = (g.sw && g.sw.phase !== 'gone' ? g.sw.gap : g.phase === 'act' ? g.act.gap : 0) || 0; put('arm too short (cm)', gap * 100, 0, 4.5, 2);
      if (last) {
        const now = {}; for (const p of PARTS) { now[p] = between(b[p], last.b[p]); if (turn) put(p.replace('_', ' ') + ' jumps', now[p], 0, 42 + turn[p] * 1.7); } turn = now;
        const v = V.mul(V.add(g.hips, V.mul(last.h, -1)), 60); if (vel && !(g.act?.stop > 0)) put('body jumps (m/s)', Math.hypot(v[0] - vel[0], v[1] - vel[1], v[2] - vel[2]), 0, g.phase === 'act' ? 28 : 9); vel = g.act?.stop > 0 || held ? null : v; held = g.act?.stop > 0; // a blow holds the picture for a moment
      }
      last = { h: [...g.hips], b: Object.fromEntries(PARTS.map(p => [p, [...b[p]]])) };
    }
    const list = Object.entries(found).filter(([, f]) => f.n > f.room || f.o > 1e8); if (list.length || !g.over) bad++;
    console.log(`${list.length || !g.over ? 'BAD ' : 'ok  '} ${m.id}${name}${g.over ? '' : ': never ended'}`); for (const [what, f] of list) console.log(`       ${what}: ${f.v.toFixed(1)} at ${f.t.toFixed(2)} s (${f.n} pictures)`);
  }
}
process.exit(bad ? 1 : 0);
