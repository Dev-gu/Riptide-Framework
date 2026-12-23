// Riptide Motion: hanging on to a plane. No renderer and no game in here (motion.js has the joints, fight.js the fists).
//
// Everything happens in the frame of the spot he hangs on, which goes wherever the plane goes: the hull is ahead of him
// (+z), +y is up along it, +x is his left hand and the nose of the plane. On the plane's other side it is all mirrored.
//
//  - What holds him are places on the hull, found by rays (holds()), so any shape of plane will do: hands and feet are
//    brought onto them and stay there to the millimetre. The body between them hangs on springs: it swings when the plane
//    turns, is dragged back by the wind and thrown about by a blow, and arms and legs give along with it.
//  - A move is moments in time, like in fight.js, on top of that. The fist that hits lands exactly on the skin.
import { NAMES, POSES, solve, Q, V } from './motion.js';
import { Fighter, SPRING, RIG } from './fight.js';
import { stance, plant, follow, legBones, ankled, elbow, sheet } from './body.js';
const D = Math.PI / 180, N = NAMES.length, IX = Object.fromEntries(NAMES.map((n, i) => [n, i])), SIDES = ['L', 'R'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = u => { u = clamp(u, 0, 1); return u * u * u * (u * (6 * u - 15) + 10); };
const len = v => Math.hypot(v[0], v[1], v[2]), unit = v => V.mul(v, 1 / (len(v) || 1)), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => mix(v, b[i] * s, t)), l = Math.hypot(...q); return q.map(v => v / l); };
const both = o => { const r = {}; for (const k in o) r['L' + k] = r['R' + k] = o[k]; return r; };
const arm = (s, raise, swing, elbow, elbowOut, palm, more = {}) => { const o = { raise, swing, elbow, elbowOut, palm, spread: 0, wrist: 0, fist: 1, shrug: 0, reach: 0, ...more }, r = {}; for (const k in o) r[s + k] = o[k]; return r; };
const frame = (x, p) => Q.cols(x, p, V.cross(x, p));

// ---- where to hold on ----
// ray(from, to): where that line meets the plane, { p, n } in the plane's own axes (x left, y up, z the nose), or null.
// eye: the pilot's head. side: 1 the plane's left, -1 its right. Gives the frame he hangs in and what hands, feet and
// fists touch, or null when there is nothing to hold on to there.
export function holds(ray, eye, side, k = 1, top = false) {
  if (top) return onTop(ray, eye, k);
  const skin = (y, z) => ray([side * 9, y, z], [0, y, z]); // from outside, straight in at that height
  // Small planes and jets: behind the cockpit, with the little side window before the big one right in front of him. Big ones
  // (an airliner): further forward, on the nose next to the windshield.
  const wide = skin(eye[1] - .4, eye[2] - 1.2), big = !!wide && Math.abs(wide.p[0]) > 1.3, z0 = eye[2] + (big ? .55 : -.27), y0 = eye[1] - .42 * k; let best = null;
  for (const dz of [0, -.2, .2, -.45, .45, -.75, .75, -1.1, -1.5]) for (const dy of [0, -.15, .12, -.3, -.5, -.65, -.8]) {
    const y = y0 + dy, z = z0 + dz, up = skin(y + .34 * k, z), at = skin(y, z), low = skin(y - .34 * k, z), fore = skin(y, z + .3 * k), aft = skin(y, z - .3 * k), hits = [up, at, low, fore, aft].filter(Boolean);
    if (!at || hits.length < 3 || Math.abs(at.n[1]) > .8) continue;
    // a wing or an engine in the way sticks out, a gap goes in: smooth skin close to the window wins
    const rough = [up, at, fore, aft].filter(Boolean).reduce((s, h) => s + Math.max(0, Math.abs(h.p[0] - at.p[0]) - .15), 0) + (5 - hits.length) * .4 + Math.max(0, .5 - side * at.n[0]), plain = rough * 2 + Math.abs(dz) + Math.abs(dy) * .8; if (best && plain >= best.cost) continue;
    // room for his head under a wing, and nothing like a strut where his back would be
    const s = side, a = Math.abs(at.p[0]); let roof = 9; for (const d of [.3, .6]) { const h = ray([s * (a + d * k), y, z], [s * (a + d * k), y + 1.3 * k, z]); if (h) roof = Math.min(roof, (h.p[1] - y) / k); }
    let bars = 0; for (const h of [-.1, .25, .6]) if (ray([s * (a + .12), y + h * k, z], [s * (a + 1.05 * k), y + h * k, z])) bars++;
    const cost = plain + Math.max(0, 1.02 - roof) * 9 + bars * .7;
    if (!best || cost < best.cost) best = { cost, roof, at, hits: [up, at, fore, aft].filter(Boolean) };
  }
  if (!best) return null;
  let n = unit(best.hits.reduce((s, h) => V.add(s, h.n), [0, 0, 0])); if (n[0] * side < .2) n = [side, 0, 0];
  n = unit([n[0], clamp(n[1], -.35, .4), clamp(n[2], -.75, .75)]); // he may lean with the hull, not lie on it
  const z = V.mul(n, -1), x = unit(sub([0, 0, 1], V.mul(z, z[2]))), y = V.mul(V.cross(z, x), side), o = best.at.p;
  const out = p => V.add(o, V.add(V.mul(x, p[0]), V.add(V.mul(y, p[1]), V.mul(z, p[2])))), into = v => [V.dot(v, x), V.dot(v, y), V.dot(v, z)];
  const cast = (a, b) => { const h = ray(out(V.mul(a, k)), out(V.mul(b, k))); return h && { p: into(sub(h.p, o)), n: unit(into(h.n)) }; };
  const flat = (px, py) => ({ p: [px * k, py * k, 0], n: [0, 0, -1] });
  const wall = (px, py, most = .42) => { // the skin ahead of there, or as near to it as there is any
    for (const [ex, ey] of [[0, 0], [0, -.08], [0, -.16], [-.08, 0], [.08, 0], [0, -.24], [0, .08], [0, -.32], [0, .18]]) { const h = cast([px + ex, py + ey, -.6], [px + ex, py + ey, most]); if (h && h.n[2] < -.12) return h; } return flat(px, py); };
  const clear = sheet((px, py) => cast([px / k, py / k, -1.1], [px / k, py / k, 1.3])?.p[2] ?? null, k), down = (px, pz) => { const h = cast([px, -.12, pz], [px, -1.05, pz]); if (!h || h.n[1] < .6) return null; for (const [ex, ez] of [[.13, 0], [-.13, 0], [0, -.12]]) { const e = cast([px + ex, -.12, pz + ez], [px + ex, -1.05, pz + ez]); if (!e || Math.abs(e.p[1] - h.p[1]) > .1) return null; } return { ...h, floor: 1 }; }; // not on an edge
  // his feet against the hull, his hips well off it, so his legs have room; on the wing when there is one under him
  const spots = m => { const l = []; for (const px of [.1, .2, .3]) { for (const py of [-.32, -.44, -.56]) { const h = cast([px * m, py, -.6], [px * m, py, .42]); if (h && h.n[2] < -.12) l.push({ ...h, base: [m * .3, 1, 0], like: Math.abs(px - .22) * 7 + Math.abs(py - (m > 0 ? -.34 : -.5)) * 3 }); } for (const pz of [-.2, -.34, -.5]) { const h = down(px * m, pz); if (h) l.push({ ...h, base: [m * .3, 0, 1], like: Math.abs(px - .2) * 2 + Math.abs(pz - (m > 0 ? -.2 : -.5)) * 2 }); } } return l; };
  const rests = []; for (const pz of [-.7, -.62, -.78]) for (const py of [-.1, 0, .1, .2]) if (py < 0 || py + .9 < best.roof) rests.push([-.02, py, pz, Math.abs(pz + .7) * 4 + Math.abs(py + .08) * 3]);
  const { rest, foot } = footed(rests, Q.mul(Q.axis([0, 0, 1], -8), Q.axis([1, 0, 0], 4)), spots, clear, k);
  return { side, big, roof: best.roof, o, x, y, z, rest, clear, hand: { L: palm(wall, .33, .68, rest, k), R: palm(wall, -.33, .54, rest, k) }, foot,
    hit: { cross: wall(-.1, .43), hammer: wall(-.04, .5), swing: wall(-.07, .4), both: wall(.02, .46) }, eye: wall(.05, .42) };
}

// The hips and the two feet that suit a body best, out of the places there are (body.js says what suits it).
function footed(rests, pel, spots, clear, k) {
  const rig = { ...RIG }; for (const n of ['ankle', 'thigh', 'calf']) rig[n] = RIG[n] * k; for (const n of ['hip', 'ball']) rig[n] = V.mul(RIG[n], k);
  const L = spots(1), R = spots(-1), hip = (r, m) => V.add(V.mul(r, k), Q.rot(pel, [rig.hip[0] * m, rig.hip[1], rig.hip[2]])), most = (rig.thigh + rig.calf) * .96; let best = null;
  for (const r of rests) { let sum = r[3], foot = {}; for (const [f, m, l] of [['L', 1, L], ['R', -1, R]]) { let b = null; const h = hip(r, m); for (const q of l) { if (len(sub(q.p, h)) > most) continue; const w = stance(rig, h, pel, q.p, q.n, q.base, m, clear, 1), c = w.cost + q.like; if (!b || c < b.c) b = { c, q }; } if (!b) { sum = 1e9; break; } sum += b.c; foot[f] = b.q; } if (sum < 1e9 && (!best || sum < best.sum)) best = { sum, r, foot }; }
  if (!best) best = { r: rests[0], foot: { L: { p: V.mul([.2, -.35, 0], k), n: [0, 0, -1], base: [.3, 1, 0] }, R: { p: V.mul([-.2, -.5, 0], k), n: [0, 0, -1], base: [-.3, 1, 0] } } };
  const foot = {}; for (const [f, m] of [['L', 1], ['R', -1]]) { const q = best.foot[f]; foot[f] = { ...q, ...stance(rig, hip(best.r, m), pel, q.p, q.n, q.base, m, clear) }; } return { rest: best.r.slice(0, 3), foot };
}
// a place for a palm that an arm which is still a little bent gets to
function palm(wall, px, py, rest, k) { // high enough for the forearm to come in at a slant, near enough for the arm to stay a little bent
  const a = V.mul([rest[0] + Math.sign(px) * .17, rest[1] + .5, rest[2] + .19], k); let best = null;
  for (const sx of [1, .85, 1.15, .7]) for (let y = py + .2; y > py - .45; y -= .05) { const h = wall(px * sx, y), d = sub(h.p, a), l = len(d), n = V.dot(d, h.n) / l, c = Math.max(0, l - .52 * k) * 30 + Math.max(0, .4 * k - l) * 12 + Math.max(0, -n - .72) * 9 + Math.abs(y - py) * .8 + Math.abs(sx - 1) * .6 + Math.max(0, d[1] < 0 ? -d[1] * 2 : 0); if (!best || c < best.c) best = { c, h }; } return best.h;
}
// A fighter: on top of it, crouched behind the canopy and leaning into the wind over it, one foot ahead and one knee down.
// Where the canopy is long and low there is nothing to lean over: then further back, down on hands and feet.
function onTop(ray, eye, k) {
  const high = (x, z) => ray([x, eye[1] + 2.5, z], [x, eye[1] - 2.5, z]);
  let z0 = eye[2] - .8; for (; z0 > eye[2] - 3.2; z0 -= .1) { const a = high(0, z0), b = high(0, z0 - .5); if (a && b && a.p[1] - b.p[1] < .07) break; } // where the canopy has come down to the back
  let at = high(0, z0 + .22), h = at && over(ray, high, at.p, 44, k); if (h && h.holds && h.hit.cross.p[2] < .38 * k) return h; // (on a flat roof nothing rises in front of him: down on hands and feet as well)
  if (h) h.holds = false; // further back until his palms have something that isn't too steep to lie on (a low windshield, seen over a hood)
  for (const d of [1.5, 2, 2.5]) { const low = high(0, eye[2] - d), fore = high(0, eye[2] - d + .6); if (low) for (const T of [16, 22, 10]) { const l = over(ray, high, low.p, T + (fore ? clamp(Math.atan2(fore.p[1] - low.p[1], .6) / D, -8, 30) : 0), k, 1); if (l.holds && Math.min(l.hand.L.n[1], l.hand.R.n[1]) > -.1) return l; if (!h || l.holds && !h.holds) h = l; } }
  return h || null;
}
// on top of it at o, leaning on it at that angle
function over(ray, high, o, tilt, k, down = 0) {
  const T = tilt * D, c = Math.cos(T), s = Math.sin(T), x = [1, 0, 0], y = [0, s, c], z = [0, -c, s], out = p => V.add(o, V.add(V.mul(x, p[0]), V.add(V.mul(y, p[1]), V.mul(z, p[2])))), into = v => [V.dot(v, x), V.dot(v, y), V.dot(v, z)];
  const spot = h => h && { p: into(sub(h.p, o)), n: unit(into(h.n)) }, flat = [0, -s, -c].map((_, i) => into([0, 1, 0])[i]), H = down ? { py: -.03, pz: -.54 } : { py: .12, pz: -.75 };
  const wall = (px, py) => { for (const [ex, ey] of [[0, 0], [0, .1], [0, -.1], [-.08 * Math.sign(px), 0], [-.16 * Math.sign(px), .05], [0, -.2], [-.2 * Math.sign(px), -.1]]) { const h = spot(ray(out([(px + ex) * k, (py + ey) * k, -.7 * k]), out([(px + ex) * k, (py + ey) * k, .75 * k]))); if (h && h.n[2] < -.12) return h; } return { p: [px * k, py * k, .1], n: flat, none: 1 }; };
  const cast = (a, b) => spot(ray(out(a), out(b))), clear = sheet((px, py) => cast([px, py, -1.3 * k], [px, py, 1.5 * k])?.p[2] ?? null, k);
  const spots = m => { const l = []; for (const px of [.12, .2, .28]) for (const dz of down ? m > 0 ? [-.24, -.14, -.04, .06] : [-.86, -.76, -.66, -.56] : m > 0 ? [-.4, -.3, -.2, -.1] : [-1, -.9, -.8, -.7]) { const h = spot(high(px * m * k, o[2] + dz * k)); if (h && V.dot(h.n, into([0, 1, 0])) > .75) l.push({ ...h, floor: 1, base: V.add(into([0, 0, 1]), [m * .2, 0, 0]), like: Math.abs(px - .2) * 2 + Math.abs(dz - (down ? m > 0 ? -.09 : -.71 : m > 0 ? -.25 : -.85)) * 2 }); } return l; };
  const rests = []; for (const dz of [0, .06, -.05]) for (const dy of [0, -.06, .06]) rests.push([0, H.py + dy, H.pz + dz, Math.abs(H.pz + dz - (H.pz + .01)) * 4 + Math.abs(H.py + dy - (H.py - .01)) * 4]);
  const { rest, foot } = footed(rests, Q.axis([1, 0, 0], 6), spots, clear, k), hand = { L: palm(wall, .25, .7, rest, k), R: palm(wall, -.28, .62, rest, k) }, hit = { cross: wall(-.08, .54), hammer: wall(-.03, .54), swing: wall(.01, .5), both: wall(.02, .47) };
  const near = (h, m) => !h.none && len(sub(h.p, V.mul([rest[0] + m * .17, rest[1] + .5, rest[2] + .19], k))) < .62 * k;
  return { side: 1, big: false, top: 1, o, x, y, z, rest, clear, hand, foot, hit, eye: wall(.04, .72), holds: !hit.cross.none && !hit.both.none && (down ? near(hand.L, 1) && near(hand.R, -1) : !hand.L.none && !hand.R.none) };
}

// ---- the moves ----
// hips: [t, x, y, z, roll, turn]: how far the body is from where it hangs, and how far it is turned (degrees: roll swings the
// feet back towards the tail, turn opens the chest to the tail). off: which hand or foot lets go, and when.
const guardR = arm('R', 58, 26, 104, 18, 50, { fist: .3, reach: 6 });
export const HANG = { pelvisPitch: 3, bend: 17, twist: -5, side: 4, headPitch: -10, headYaw: 12, ...arm('L', 104, 30, 74, 24, 50, { fist: .55 }), ...arm('R', 96, 30, 82, 24, 50, { fist: .55 }), ...both({ hip: 78, knee: 92, out: 26, kneeOut: 20, point: 8 }) };
export const TRAIL = both({ hip: -8, knee: 22, out: 6, kneeOut: 6, point: 52 });
const cross = { hit: .32, free: .52, len: 1.15, on: 'R', spot: 'cross', kick: 1.15, off: { R_Hand: [0, .74] },
  keys: [[.09, { ...HANG, twist: -22, side: 4, bend: 10, headYaw: 26, ...arm('R', 20, 6, 118, 16, 20, { spread: 12, shrug: 6, reach: -8, fist: .9 }) }],
    [.21, { ...HANG, twist: -50, side: 6, bend: 4, pelvisYaw: -4, headYaw: 48, ...arm('R', -48, -16, 116, 14, 8, { spread: 16, shrug: 10, reach: -22 }) }],
    [.32, { ...HANG, twist: 8, side: -3, bend: 17, pelvisYaw: 4, headYaw: -16, headPitch: 2, ...arm('R', 108, 40, 6, 66, 84, { shrug: 11, reach: 26, wrist: -4 }) }],
    [.42, { ...HANG, twist: 13, side: -4, bend: 20, pelvisYaw: 6, headYaw: -18, headPitch: 6, ...arm('R', 104, 40, 14, 60, 84, { shrug: 9, reach: 22 }) }],
    [.58, { ...HANG, twist: -12, side: 3, bend: 8, headYaw: 10, ...arm('R', 44, 14, 112, 20, 40, { spread: 8, shrug: 4, reach: -10, fist: .8 }) }],
    [.78, { ...HANG, ...guardR, twist: -2, bend: 14 }], [1.15, HANG]],
  hips: [[.09, .0, -.03, -.02, 2, -6], [.21, -.03, -.05, -.07, 4, -14], [.32, .02, .03, .02, -2, 5], [.42, .03, .02, .04, -3, 7], [.58, -.01, -.02, -.05, 2, -6], [.78, 0, .0, -.01, 0, 1], [1.15, 0, 0, 0, 0, 0]] };
const hammer = { hit: .36, free: .56, len: 1.2, on: 'R', spot: 'hammer', kick: 1.35, off: { R_Hand: [0, .8] }, up: .5,
  keys: [[.1, { ...HANG, twist: -12, side: -3, bend: 14, headYaw: 18, ...arm('R', 70, 60, 96, 10, 20, { spread: 14, shrug: 6, reach: -4, fist: .9 }) }],
    [.23, { ...HANG, twist: -32, side: -14, bend: -20, headPitch: -8, headYaw: 26, ...arm('R', 168, 44, 92, 10, 10, { spread: 10, shrug: 18, reach: -10 }) }],
    [.36, { ...HANG, twist: 6, side: -2, bend: 22, headPitch: 6, headYaw: -12, ...arm('R', 98, 26, 32, 30, 6, { shrug: 2, reach: 21 }) }],
    [.46, { ...HANG, twist: 11, side: 0, bend: 27, headPitch: 9, headYaw: -14, ...arm('R', 82, 24, 38, 30, 6, { shrug: -5, reach: 18 }) }],
    [.63, { ...HANG, twist: -4, side: -2, bend: 6, headYaw: 8, ...arm('R', 62, 20, 108, 18, 40, { spread: 8, shrug: 5, reach: -4, fist: .7 }) }],
    [.84, { ...HANG, ...guardR, bend: 14 }], [1.2, HANG]],
  hips: [[.1, 0, -.07, -.05, 1, -3], [.23, .02, .14, -.05, 3, -12], [.36, .02, -.02, .02, 0, 4], [.46, .02, -.05, .03, 0, 6], [.63, 0, .02, -.05, 1, -2], [.84, 0, 0, -.01, 0, 0], [1.2, 0, 0, 0, 0, 0]] };
// swings out like a door on his front hand and foot, and back in with everything he has
const swing = { lead: .16, hit: .5, free: .74, len: 1.5, on: 'R', spot: 'swing', kick: 1.75, off: { R_Hand: [0, 1], R_Foot: [.05, 1.02] },
  keys: [[.12, { ...HANG, twist: -8, bend: 20, headYaw: 14, ...arm('R', 56, 66, 96, 12, 24, { shrug: 4, reach: -6, fist: .8 }) }],
    [.31, { ...HANG, twist: -44, side: 7, bend: -10, pelvisYaw: 0, headYaw: 58, headPitch: -2, ...arm('R', 66, 112, 82, 6, 20, { shrug: 8, reach: -24 }) }],
    [.42, { ...HANG, twist: -16, side: 0, bend: 8, pelvisYaw: 0, headYaw: 20, ...arm('R', 82, 84, 60, 40, 50, { shrug: 11, reach: 0 }) }],
    [.5, { ...HANG, twist: 9, side: -4, bend: 17, pelvisYaw: 5, headYaw: -18, headPitch: 4, ...arm('R', 104, 52, 14, 60, 70, { shrug: 12, reach: 26 }) }],
    [.61, { ...HANG, twist: 15, side: -5, bend: 21, pelvisYaw: 7, headYaw: -20, headPitch: 6, ...arm('R', 98, 48, 26, 56, 70, { shrug: 8, reach: 20 }) }],
    [.82, { ...HANG, twist: -6, bend: 8, headYaw: 10, ...arm('R', 48, 18, 108, 20, 40, { spread: 9, shrug: 4, reach: -8, fist: .7 }) }],
    [1.05, { ...HANG, ...guardR, bend: 14 }], [1.5, HANG]],
  hips: [[.12, 0, -.05, .04, 0, 4], [.31, .08, .04, -.04, 8, -32], [.42, .05, .04, -.05, 4, -14], [.5, .02, .04, .02, -2, 5], [.61, .02, .01, .05, -4, 8], [.82, 0, -.01, -.05, 2, -6], [1.05, 0, -.01, -.02, 0, 0], [1.5, 0, 0, 0, 0, 0]] };
// the last one: both hands off, both fists
const double = { hit: .52, free: .9, len: 1.65, on: 'LR', spot: 'both', kick: 2.1, off: { R_Hand: [.02, 1.06], L_Hand: [.08, .84] }, up: .55,
  keys: [[.12, { ...HANG, bend: 24, pelvisPitch: 14, headPitch: 2, headYaw: 4, ...both({ raise: 74, swing: 20, elbow: 92, elbowOut: 14, palm: 20, fist: .9, shrug: 2, reach: 4 }) }],
    [.32, { ...HANG, bend: -32, pelvisPitch: -8, headPitch: 2, headYaw: 0, ...both({ raise: 172, swing: 12, spread: -4, elbow: 86, elbowOut: 8, palm: 20, fist: 1, shrug: 18, reach: 2, wrist: 0 }) }],
    [.52, { ...HANG, bend: 34, pelvisPitch: 14, headPitch: -4, headYaw: 0, ...both({ raise: 92, swing: 8, spread: -3, elbow: 20, elbowOut: 14, palm: 20, fist: 1, shrug: 0, reach: 22, wrist: 0 }) }],
    [.65, { ...HANG, bend: 42, pelvisPitch: 19, headPitch: -4, headYaw: 0, ...both({ raise: 78, swing: 8, spread: -3, elbow: 28, elbowOut: 14, palm: 20, fist: 1, shrug: -6, reach: 18, wrist: 0 }) }],
    [.86, { ...HANG, bend: 8, headYaw: 4, ...both({ raise: 78, swing: 22, spread: 4, elbow: 84, elbowOut: 18, palm: 40, fist: .5, shrug: 4, reach: 4 }) }],
    [1.08, { ...HANG, bend: 15 }], [1.65, HANG]],
  hips: [[.12, 0, -.09, -.02, 0, 0], [.32, 0, .17, -.07, 0, 0], [.52, 0, -.02, .03, 0, 0], [.65, 0, -.07, .05, 0, 0], [.86, 0, -.01, -.05, 0, 0], [1.08, 0, 0, -.01, 0, 0], [1.65, 0, 0, 0, 0, 0]] };
export const RIDES = { cross, hammer, swing, double };

// through its moments, starting at speed v0, stopping at the last (fight.js has the same)
function curve(ts, vs, t, v0 = 0) {
  const n = ts.length; if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1]; let i = 0; while (t > ts[i + 1]) i++;
  const slope = k => { if (k === 0) return v0; if (k === n - 1) return 0; const ha = ts[k] - ts[k - 1], hb = ts[k + 1] - ts[k], a = (vs[k] - vs[k - 1]) / ha, b = (vs[k + 1] - vs[k]) / hb; if (a * b <= 0) return 0; const w1 = 2 * hb + ha, w2 = hb + 2 * ha; return (w1 + w2) / (w1 / a + w2 / b); };
  const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h * slope(i) + (-2 * u3 + 3 * u2) * vs[i + 1] + (u3 - u2) * h * slope(i + 1);
}
const wave = (t, a, b, c) => Math.sin(t * a) * .5 + Math.sin(t * b + 1.7) * .3 + Math.sin(t * c + 4.1) * .2;
export const CATCH = .46; // s from the outstretched hands to holding on
export const LEAP = 1.15; // s of jumping off, until he flies again
export const TOP = { headPitch: -8, bend: 3, pelvisPitch: 2, headYaw: -10 };
const FLAT = [5, 8, 6], THUMB = [6, 2, -4]; // fingers that lie on the hull
const REST = [-.02, -.08, -.7], IN = [.9, .5, 3.4], IN_TOP = [0, 1.3, 2.9]; // where the hips hang (for 0.95 m hips), and how fast they come in

export class Rider extends Fighter {
  constructor(rig = RIG) { super(rig); }
  // holds: from holds(). from: hips, speed, whole-body turn, joints and their speeds, all in the hold's frame, as he flies in
  grab(h, from) {
    this.k = this.rig.h / .95; this.at_ = h; this.x = Float64Array.from(from.x); this.v = Float64Array.from(from.v || new Float64Array(N)); this.root0 = from.root; this.root = [...from.root];
    this.hips = [...from.hips]; this.hv = [...from.speed]; this.from = { p: [...from.hips], v: [...from.speed] }; this.rest = V.mul(h.rest || REST, this.k); this.in = h.top ? IN_TOP : IN;
    Object.assign(this, { phase: 'catch', t: 0, time: 0, move: null, landed: false, stop: 0, soft: .5, burn: 0, burning: false, loose: 0, looseV: 0, blast: -9, events: [], off: [0, 0, 0], offV: [0, 0, 0], turn: [0, 0], turnV: [0, 0], push: [0, 0, 0], pushV: [0, 0, 0], next: null, last: '', high: 0, nearer: [0, 0, 0], bones: {} });
    this.grip = { L_Hand: 0, R_Hand: 0, L_Foot: 0, R_Foot: 0 }; this.legs_ = { L: null, R: null }; this.bows = { L: {}, R: {} }; this.swiv = { L: 0, R: 0 }; this.pel = null; this.dt = 0; this.slack = null; this.fore = { L: null, R: null }; this.ank = { L: [0, 0, 0], R: [0, 0, 0] }; this.hipAt = { L: [0, 0, 0], R: [0, 0, 0] }; this.ft = { L: { how: 'fk', t: 0, p: [0, 0, 0], v: [0, 0, 0], q: 0 }, R: { how: 'fk', t: 0, p: [0, 0, 0], v: [0, 0, 0], q: 0 } }; this.lags = [0, 1, 2, 3].map(() => ({ q: null, r: [0, 0, 0], v: [0, 0, 0] })); this.build(); return this;
  }
  // a blow. True if it starts (or is next)
  strike(name) {
    if (this.phase !== 'hold' || this.burning || this.loose > .25) return false;
    if (this.move && this.t < this.move.free) { this.next = name; return true; }
    const m = this.move = RIDES[name]; this.name = name; this.t = 0; this.landed = false; this.next = null;
    this.ts = [0, ...m.keys.map(q => q[0])]; this.ks = NAMES.map((n, i) => [this.x[i], ...m.keys.map(q => q[1][n] || 0)]);
    this.hs = { ts: [0, ...m.hips.map(q => q[0])], v: [0, 1, 2, 3, 4].map(i => [i < 3 ? this.off[i] : this.turn[i - 3], ...m.hips.map(q => q[i + 1] * (i < 3 ? this.k * (this.at_.top ? [1, .35, .5][i] : 1) : 1))]) };
    return true;
  }
  // a tap turned into a hold: whatever was winding up is dropped
  lasers(on) { this.burning = on && this.phase === 'hold'; if (this.burning && this.move && !this.landed) this.move = null; }
  // the plane goes up: he is thrown off his feet and hangs on by his hands
  explode() { if (this.phase !== 'hold') return; this.blast = 0; this.looseTo = 1; this.pushV = V.add(this.pushV, this.at_.top ? [.4, -.9, -2.4] : [-1.1, .9, -2.6]); this.burning = false; const U = this.v; U[IX.bend] -= 260; U[IX.headPitch] += 420; U[IX.side] += 150; for (const s of SIDES) U[IX[s + 'shrug']] += 260; this.letGo('R', this.at_.top ? [-.5, -2, -2.6] : [-2.6, .9, -2.2]); }
  leap() { if (this.phase !== 'hold') return; this.phase = 'leap'; this.t = 0; this.landed = false; this.move = null; this.burning = false; this.root1 = [...this.root]; this.p1 = [...this.hips]; this.v1 = [...this.hv]; }
  // ---- the feet ----
  // Each is on its place on the hull, or loose: then it is a weight at the end of a leg, dragged back by the wind and thrown
  // about by whatever throws the hips, until it steps back on: off the hull a little, over, and down on the ball.
  letGo(f, kick) { const o = this.ft[f]; if (o.how === 'off') return; o.how = 'off'; o.t = 0; o.p = [...this.ank[f]]; o.v = V.add(this.hv, kick); }
  stepOn(f, len) { const o = this.ft[f]; if (o.how === 'on' || o.how === 'back') return; o.p = o.how === 'fk' ? [...this.ank[f]] : o.p; o.how = 'back'; o.t = 0; o.len = len; o.from = [...o.p]; o.v0 = [...o.v]; }
  swung(f, u) { // a leg swings no further than a hip lets it
    if (!this.pel) return u; const m = f === 'L' ? 1 : -1, r = Q.rot(Q.conj(this.pel), u), out = clamp(Math.asin(clamp(r[0] * m, -1, 1)), -4 * D, 30 * D); let hp = Math.atan2(r[2], -r[1]) / D; if (hp < -110) hp += 360; hp = clamp(hp, -12, 78) * D; return Q.rot(this.pel, [Math.sin(out) * m, -Math.cos(out) * Math.cos(hp), Math.cos(out) * Math.sin(hp)]);
  }
  footing(dt, wind) {
    for (const f of SIDES) {
      const o = this.ft[f], m = f === 'L' ? 1 : -1, R = this.rig, L = R.thigh + R.calf, k = this.k; o.t += dt;
      if (o.how === 'fk') { o.v = V.mul(sub(this.ank[f], o.p), 1 / Math.max(dt, 1 / 60)); o.p = [...this.ank[f]]; o.q = 0; continue; }
      if (o.how === 'off') {
        const T = this.time + (f === 'L' ? 0 : 3.7), hip = this.hipAt[f], own = this.blast < 0 || this.blast > 3 ? 1 : 0, w = 6.2832 * ((f === 'L' ? 1.75 : 1.5) + own * .9);
        const to = V.add(hip, V.mul(this.swung(f, this.at_.top ? unit([m * .14, -1, -.05 - .42 * wind]) : unit([-.95 * (.35 + .65 * wind) + m * .1, f === 'L' ? -.52 : -.78, -.14 + m * .05])), L * (f === 'L' ? .8 : .9))), g = 26 * wind;
        const a = [w * w * (to[0] - o.p[0]) + g * wave(T, 5.1, 9.3, 14.9), w * w * (to[1] - o.p[1]) + g * 1.2 * wave(T + 1.3, 4.3, 8.7, 13.1), w * w * (to[2] - o.p[2]) + g * .7 * wave(T + 2.9, 6.1, 10.3, 16.7)];
        for (let i = 0; i < 3; i++) { o.v[i] += (a[i] - 2 * (.3 + .2 * own) * w * (o.v[i] - this.hv[i] * .6)) * dt; o.p[i] += o.v[i] * dt; }
        const d = sub(o.p, hip), l = len(d), c = clamp(l, .56 * L, .975 * L); if (c !== l) { const u = V.mul(d, 1 / l), n = V.dot(sub(o.v, this.hv), u); o.p = V.add(hip, V.mul(u, c)); if ((l > c) === (n > 0)) o.v = V.add(o.v, V.mul(u, -n)); }
        const u1 = sub(o.p, hip), l1 = len(u1); o.p = V.add(hip, V.mul(this.swung(f, V.mul(u1, 1 / l1)), l1)); const w0 = this.at_.foot[f], deep = V.dot(sub(o.p, w0.p), w0.n) - .13 * k; if (deep < 0) { const vn = V.dot(o.v, w0.n); o.p = V.add(o.p, V.mul(w0.n, -deep)); if (vn < 0) o.v = V.add(o.v, V.mul(w0.n, -1.25 * vn)); } o.q += (0 - o.q) * (1 - Math.exp(-14 * dt));
      } else if (o.how === 'back') {
        const u = clamp(o.t / o.len, 0, 1), to = this.sole(f).p, u2 = u * u, u3 = u2 * u, was = o.p, n = this.at_.foot[f].n, land = V.mul(n, -.95 * k), up = .085 * k * Math.sin(Math.PI * u) ** 2;
        o.p = [0, 1, 2].map(i => (2 * u3 - 3 * u2 + 1) * o.from[i] + (u3 - 2 * u2 + u) * o.len * clamp(o.v0[i], -2.5, 2.5) + (3 * u2 - 2 * u3) * to[i] + (u3 - u2) * o.len * land[i]); o.p = V.add(o.p, V.mul(n, up)); if (!this.at_.top) o.p[1] += up * .5;
        if (dt > 0) o.v = V.mul(sub(o.p, was), 1 / dt); o.q = ease((u - .35) / .65); if (u >= 1) { o.how = 'on'; o.t = 0; o.q = 1; this.pushV = V.add(this.pushV, V.mul(n, .26 * k)); this.v[IX.bend] += 40; this.v[IX.headPitch] += 50; this.events.push('step'); }
      } else { o.q = 1; o.v = [0, 0, 0]; o.p = this.sole(f).p; }
    }
  }
  // e: { acc: how hard the plane is being pushed about here (m/s2), wind: m/s, aim: a direction to look, all in the hold's frame }
  step(dt, e = {}) { this.events = []; this.dt = dt; const n = Math.max(1, Math.ceil(dt * 240 - 1e-6)); for (let i = 0; i < n; i++) this.sub(dt / n, e); this.build(); this.trail(dt); return this; }
  spotOf(s) { const m = this.move, h = this.at_.hit[m.spot]; return V.add(h.p, [m.on.length > 1 ? (s === 'L' ? .065 : -.065) * this.k : 0, 0, 0]); }
  aim(s) {
    const m = this.move, g = this.grip ? this.grip[s + '_Hand'] : 0; if (!m || !m.on.includes(s)) return g > 0 ? { p: null, w: g } : null;
    const t = this.t, lead = m.lead || .1, d = clamp((t - m.hit) / .09, 0, 1), w = ease((t - m.hit + lead) / lead) * (1 - ease((t - m.hit - .08) / .2)); if (w <= 0) return g > 0 ? { p: null, w: g } : null;
    const h = this.at_.hit[m.spot], back = Math.max(0, 1 - (t - m.hit + lead) / lead), q = m.on.length > 1 ? (s === 'L' ? .065 : -.065) * this.k : 0;
    return { p: V.add(h.p, V.add(V.mul(h.n, (.012 - .055 * d * (2 - d)) * this.k), [q, (m.up || 0) * back * .5 * this.k, -.22 * back * this.k])), w, spot: 1 }; // through the skin: it dents
  }
  sub(dt0, e) {
    let dt = dt0; this.time += dt0; if (this.stop > 0) { this.stop -= dt0; dt *= .1; }
    const S = this.x, U = this.v, k = this.k, T = this.time, wind = clamp((e.wind || 0) / 90, 0, 1.3), acc = e.acc || [0, 0, 0]; this.t += dt; if (this.blast >= 0) this.blast += dt;
    if (this.phase === 'hold' && this.next && (!this.move || this.t >= this.move.free)) this.strike(this.next);
    let m = this.move; const t = this.t;
    // --- how much his legs are off the hull and out in the wind
    if (this.looseTo) { if (this.blast > .1 && this.blast < .3) this.letGo('L', this.at_.top ? [.6, -1.6, -2.2] : [-1.9, .5, -1.7]); if (this.blast > .82) this.stepOn('L', .34); if (this.blast > 1.02) { this.stepOn('R', .36); this.looseTo = 0; } }
    const want = this.looseTo ? (this.blast > .62 ? .35 : 1) : 0; this.looseV += ((want - this.loose) * 62 - this.looseV * 11) * dt; this.loose = clamp(this.loose + this.looseV * dt, -.05, 1.15);
    this.burn += ((this.burning ? 1 : 0) - this.burn) * (1 - Math.exp(-(this.burning ? 13 : 8) * dt));
    // --- pushed about: by the plane's turns, by gusts, by blows; hands and feet hold him, like a spring
    const gust = wind * (wave(T, 3.1, 7.3, 12.7) * .5 + .5), top = this.at_.top ? 1 : 0, drag = -.035 * wind - .03 * gust, sway = .008 * wave(T, 2.3, 5.1, 9.7) * (.4 + wind);
    const pull = [clamp(-acc[0] * .006, -.09, .09) + (top ? sway * 2 : drag), clamp(-acc[1] * .006, -.1, .08) + (top ? drag : sway), clamp(-acc[2] * .006, -.12, .07) - .018 * gust];
    for (let i = 0; i < 3; i++) { const w = 6.2832 * (i === 2 ? 3.1 : 2.5), z = i === 2 ? .5 : .46; this.pushV[i] += (w * w * (pull[i] * k - this.push[i]) - 2 * z * w * this.pushV[i]) * dt; this.push[i] += this.pushV[i] * dt; }
    const was = [...this.hips]; let gripTo = { L_Hand: 1, R_Hand: 1, L_Foot: 1, R_Foot: 1 }, rate = 16, look = 1;
    if (this.phase === 'catch') {
      const u = clamp(t / CATCH, 0, 1), h = CATCH, u2 = u * u, u3 = u2 * u, to = this.rest; // in along a curve that ends at the hull
      this.hips = [0, 1, 2].map(i => (2 * u3 - 3 * u2 + 1) * this.from.p[i] + (u3 - 2 * u2 + u) * h * this.from.v[i] + (-2 * u3 + 3 * u2) * to[i] + (u3 - u2) * h * this.in[i]);
      this.root = nlerp(this.root0, [0, 0, 0, 1], ease(u * 1.05));
      gripTo = { L_Hand: ease((t - CATCH + .1) / .1), R_Hand: ease((t - CATCH + .06) / .1), L_Foot: ease((t - CATCH + .3) / .16), R_Foot: ease((t - CATCH + .22) / .16) }; rate = 0; if (t > CATCH - .3) this.stepOn('L', .3); if (t > CATCH - .22) this.stepOn('R', .34);
      for (const g in gripTo) this.grip[g] = gripTo[g];
      if (u >= 1) { this.phase = 'hold'; this.t = 0; this.events.push('caught'); this.pushV = [...this.in]; this.push = [0, 0, 0]; const K = (n, d) => { U[IX[n]] += d; }; K('bend', 190); K('headPitch', 240); for (const s of SIDES) { K(s + 'elbow', 220); K(s + 'shrug', -180); K(s + 'knee', 260); } }
    } else if (this.phase === 'leap') {
      // crouches into the hull, kicks off it and goes over backwards
      const coil = this.at_.top ? [0, -.03, .07] : [0, -.07, .09], c = .2, a = clamp(t / c, 0, 1), f = Math.max(0, t - c), g = ease(a);
      if (f <= 0) this.hips = V.add(this.p1, V.add(V.mul(this.v1, t * (1 - a) * (1 - a)), V.mul(coil, g * k)));
      else { const o = V.add(this.p1, V.mul(coil, k)), s = (1 - Math.exp(-2.1 * f)) / 2.1; this.hips = V.add(o, [-1.2 * s, 7.2 * s, -9.5 * s]); }
      const over = -360 * ease(f / .8), lean = -16 * g * (1 - ease(f / .4)); this.root = Q.mul(Q.axis([1, 0, 0], over + lean), nlerp(this.root1, [0, 0, 0, 1], g));
      const L = 1 - ease((t - .13) / .07); for (const g in this.grip) this.grip[g] = Math.min(this.grip[g], g.endsWith('Foot') ? 1 - ease((t - c + .02) / .16) : L); rate = 0; if (f > 0 && !this.landed) { this.landed = true; this.events.push('off'); }
    } else {
      const o = m ? [0, 1, 2, 3, 4].map(i => curve(this.hs.ts, this.hs.v[i], t)) : null;
      for (let i = 0; i < 5; i++) { const a = i < 3 ? this.off : this.turn, v = i < 3 ? this.offV : this.turnV, j = i < 3 ? i : i - 3; if (o) { v[j] = dt > 0 ? (o[i] - a[j]) / dt : 0; a[j] = o[i]; } else { v[j] = 0; a[j] += -a[j] * (1 - Math.exp(-7 * dt)); } }
      // hanging by the hands alone he streams out behind them; burning, he leans away from the hull to see
      const l = this.loose, b = this.burn; this.hips = V.add(this.rest, V.add(this.push, V.add(this.off, V.mul(top ? [0, -.2 * l + .02 * b, -.16 * l - .05 * b] : [-.3 * l + .02 * b, .13 * l + .03 * b, -.09 * l - .07 * b], k))));
      this.root = top ? Q.mul(Q.axis([0, 1, 0], this.turn[1] * .5), Q.mul(Q.axis([1, 0, 0], 30 * l + this.push[1] * -30), Q.axis([0, 0, 1], -(this.turn[0] * .5 + this.push[0] * -40 + 5 * l * wave(T, 3.9, 7.7, 12.1)))))
        : Q.mul(Q.axis([0, 1, 0], this.turn[1] + 10 * l), Q.axis([0, 0, 1], -(this.turn[0] + 44 * l + 5 + 4 * wind + this.push[0] * -34)));
      if (m) for (const g in m.off) { const [a, z] = m.off[g]; if (g.endsWith('Foot')) { if (t >= a && t < z - .3) this.letGo(g[0], [-.9, .2, -.7]); else if (t >= z - .3 && !this.looseTo) this.stepOn(g[0], .3); } else if (t >= a && t < z) gripTo[g] = 0; }
      for (const g in this.grip) { const r = gripTo[g] ? 13 : 34; this.grip[g] = clamp(this.grip[g] + (gripTo[g] ? 1 : -1) * r * .55 * dt, 0, 1); }
    }
    if (dt > 0) { const v = V.mul(sub(this.hips, was), 1 / dt), l = 1 - Math.exp(-dt / .03); this.acc = this.acc.map((a, i) => a + (clamp((v[i] - this.hv[i]) / dt, -140, 140) - a) * l); this.hv = v; }
    this.footing(dt, wind);
    // --- chest, head, arms and legs: springs after the pose
    this.soft += ((this.phase === 'catch' ? .72 : this.phase === 'leap' ? .85 : m && t < m.free ? 1 : .5) - this.soft) * (1 - Math.exp(-(m && t < .1 ? 40 : 10) * dt));
    let P = HANG; if (this.phase === 'catch') P = t < CATCH - .1 ? REACH : HANG; if (this.phase === 'leap') P = t < .2 ? COIL : t < .62 ? TUCK : t < .84 ? OPEN : POSES.hover;
    const a = [acc[0] - this.acc[0], acc[1] - this.acc[1], acc[2] - this.acc[2]], l = this.loose, br = Math.sin(T * 2.2);
    const give = { bend: clamp(-a[2] * .1, -8, 9) + clamp(-a[1] * .1, -5, 6) + 1.6 * gust, side: clamp(-a[0] * .16, -10, 10) - 5 * wind * (1 - top) + 2.6 * wind * wave(T, 4.3, 9.1, 15.7), headPitch: clamp(-a[1] * .22, -9, 10) + 2 * wind * wave(T, 5.7, 11.3, 19.1), headRoll: clamp(-a[0] * .2, -9, 9) - 5 * wind * (1 - top) + 3 * wind * wave(T, 6.1, 10.9, 17.3), twist: 2 * wind * wave(T, 3.7, 8.3, 13.9),
      Lshrug: br * 1.4 + clamp(-a[1] * .14, -6, 6), Rshrug: br * 1.4 + clamp(-a[1] * .14, -6, 6) };
    let hy = 0, hp = 0; if (this.burn > .02 && e.aim) { const d = Q.rot(Q.conj(this.root), e.aim); hy = clamp(Math.atan2(d[0], Math.max(.05, d[2])) / D, -72, 72); hp = clamp(-Math.asin(clamp(d[1] / len(d), -1, 1)) / D, -48, 44); }
    for (let i = 0; i < N; i++) {
      const [hz, z, late] = SPRING[i], w = hz * 6.2832 * this.soft, n = NAMES[i]; let to = m ? curve(this.ts, this.ks[i], t + 2 * z / w - late) : P[n] || 0;
      if (l > .01 && this.phase === 'hold') to = mix(to, TRAIL[n] ?? to, Math.min(1, l * 1.3));
      if (this.burn > .02) { const b = this.burn; if (n === 'headYaw') to = mix(to, hy - S[IX.twist], b); else if (n === 'headPitch') to = mix(to, hp - S[IX.bend] * .9, b); else if (n === 'twist') to = mix(to, hy * .22, b); else if (n === 'bend') to = mix(to, 2, b); }
      if (top && this.phase === 'hold') to += TOP[n] || 0; if (give[n] && this.phase !== 'catch') to += give[n]; U[i] += (w * w * (to - S[i]) - 2 * z * w * U[i]) * dt; S[i] += U[i] * dt;
    }
    if (m && !this.landed && t >= m.hit) {
      this.landed = true; const q = m.kick; this.stop = .042 * Math.min(q, 1.7); this.events.push('hit'); this.pushV = V.add(this.pushV, V.mul([-.25, .35, -1.35], q));
      const K = (n, d) => { U[IX[n]] += d * q; }; K('bend', -70); K('headPitch', 120); K('Lshrug', 90); K('Lelbow', 80); for (const s of m.on) { K(s + 'elbow', 300); K(s + 'shrug', 180); K(s + 'reach', -130); K(s + 'wrist', 40); }
    }
    if (m && t > m.len) this.move = null;
  }
  // ---- the whole body: joints first, then hands and feet onto what they hold ----
  shoulder(s, b) { const R = this.rig, m = s === 'L' ? 1 : -1, M = v => [v[0] * m, v[1], v[2]]; let p = this.hips; for (const [q, v] of [[b.Pelvis, R.spine0], [b.Spine0, R.spine1], [b.Spine1, R.spine2], [b.Spine2, M(R.clav)], [b[s + '_Clavicle'], M(R.upper)]]) p = V.add(p, Q.rot(q, v)); return p; }
  hip(f, b) { const R = this.rig; return V.add(this.hips, Q.rot(b.Pelvis, [R.hip[0] * (f === 'L' ? 1 : -1), R.hip[1], R.hip[2]])); }
  wrist(s) { // the palm flat on the hull, the fingers the way the forearm comes in
    const h = this.at_.hand[s], k = this.k, n = h.n, m = s === 'L' ? 1 : -1, on = v => sub(v, V.mul(n, V.dot(v, n))), y = this.fore[s], l = y ? on(y) : [0, 0, 0], a = clamp((len(l) - .15) / .3, 0, 1), up = unit(V.add(V.mul(unit(on([m * .3, 1, 0])), (1 - a) + .15), V.mul(l, 2.4 * a)));
    return { p: V.add(h.p, V.add(V.mul(up, -.75 * this.rig.fist), V.mul(n, .03 * k))), q: Q.cols(V.mul(up, m), n, V.cross(V.mul(up, m), n)) };
  }
  // the ankle over a foot that stands on the hull: on the ball of it, the heel as high as its leg wants it
  sole(f, lift) { const h = this.at_.foot[f]; return plant(this.rig, h.p, h.n, h.t, lift ?? this.legs_[f]?.lift ?? h.lift); }
  build() {
    const R = this.rig, G = this.grip, r = this.root, A = this.at_; let b;
    const make = () => { b = solve(this.x); for (const n in b) b[n] = typeof b[n][0] === 'number' ? Q.mul(r, b[n]) : b[n].map(q => Q.mul(r, q)); };
    make(); this.pel = b.Pelvis; const h0 = [...this.hips];
    const far = {}; for (let i = 0; i < 20 && this.phase !== 'leap'; i++) { // no arm or leg gets longer than it is: the body comes along, as firmly as that hand or foot holds
      let most = .0005, by = null; const keep = (n, from, to, L, g, sign = 1) => { const d = sub(to, from), l = len(d), over = Math.max(0, (l - L) * sign), f = far[n] ??= over, o = over - f * (1 - g); if (g > 0 && o > most) { most = o; by = V.mul(d, sign * o / l); } };
      for (const s of SIDES) {
        keep(s + 'h', this.shoulder(s, b), this.wrist(s).p, (R.arm + R.fore) * .985, G[s + '_Hand']);
        if (this.move && this.move.on.includes(s)) { const m = this.move, w = ease((this.t - m.hit + .2) / .18) * (1 - ease((this.t - m.hit - .06) / .2)), p = this.spotOf(s), sh = this.shoulder(s, b), T = R.arm + R.fore + R.fist; keep(s + 'p', sh, p, T * .97, w); if (i < 7) keep(s + 'n', sh, p, T * .7, w, -1); }
        if (this.ft[s].how === 'on') keep(s + 'f', this.hip(s, b), this.sole(s).p, (R.thigh + R.calf) * .97, ease(G[s + '_Foot']) * ease(this.ft[s].t / .12));
      }
      if (!by) break; this.hips = V.add(this.hips, by);
    }
    { // what pulled him in lets go of him slowly
      const d = sub(this.hips, h0), s0 = this.slack || d, a = Math.exp(-9 * (this.dt || 0)); this.slack = V.dot(d, d) >= V.dot(s0, s0) || this.phase !== 'hold' ? d : V.add(d, V.mul(sub(s0, d), a)); if (this.phase === 'hold') this.hips = V.add(h0, this.slack);
    }
    this.miss = 0; this.pulled = 0; this.over = [0, 0, 0]; this.gap = 0; const mv = this.move;
    for (const s of SIDES) {
      const m = s === 'L' ? 1 : -1, g = ease(G[s + '_Hand']), h = ease(G[s + '_Foot']), chest = b.Spine2;
      if (!(g > 0)) this.bows[s] = {}; if (!(h > 0)) this.legs_[s] = null;
      if (g > 0) {
        const w = this.wrist(s), sh = this.shoulder(s, b), pole = Q.rot(chest, [m * .62, -1, -.12]), { x, y, short: o } = elbow(R.arm, R.fore, sh, w.p, pole, this.bows[s], A.clear, this.dt), rest = Q.conj(frame([m, 0, 0], [0, 0, -1])), P = d => { const u = sub(pole, V.mul(d, V.dot(pole, d))); return unit(u); };
        const c = V.cross(x, y), pa = len(c) > 1e-3 ? unit(V.cross(c, x)) : V.mul(P(x), -1), pb = len(c) > 1e-3 ? unit(V.cross(c, y)) : pa; // away from the way the elbow closes
        const ua = Q.mul(frame(x, V.mul(pa, -1)), rest), fa0 = Q.mul(frame(y, V.mul(pb, -1)), rest);
        let tw = Q.mul(Q.conj(fa0), w.q), a = 2 * Math.atan2(tw[0], tw[3]); a = Math.atan2(Math.sin(a), Math.cos(a)); const fa = Q.mul(fa0, Q.axis([1, 0, 0], a * .55 / D)); // the forearm turns with the hand
        const was = [b[s + '_UpperArm'], b[s + '_Forearm'], b[s + '_Hand']];         b[s + '_UpperArm'] = nlerp(was[0], ua, g); b[s + '_Forearm'] = nlerp(was[1], fa, g); b[s + '_Hand'] = Q.mul(b[s + '_Forearm'], nlerp(Q.mul(Q.conj(was[1]), was[2]), Q.mul(Q.conj(fa), w.q), g)); const f = Q.mul(b[s + '_Hand'], Q.conj(was[2])); for (const n of ['_Fingers', '_Thumb']) b[s + n] = b[s + n].map(q => Q.mul(f, q)); this.fore[s] = this.fore[s] ? unit(V.add(this.fore[s], V.mul(sub(y, this.fore[s]), 1 - Math.exp(-(this.dt || 0) / .06)))) : y; const lie = (q, a) => nlerp(q, Q.mul(b[s + '_Hand'], a), g); b[s + '_Fingers'] = b[s + '_Fingers'].map((q, i) => lie(q, Q.axis([0, 0, -1], m * FLAT[i]))); b[s + '_Thumb'] = b[s + '_Thumb'].map((q, i) => lie(q, Q.mul(Q.axis([1, 0, 0], m * 4), Q.axis([0, 1, 0], m * THUMB[i])))); if (g > .999) this.gap = Math.max(this.gap, o);
      }
      const hp = this.hipAt[s] = this.hip(s, b);
      if (h > 0) {
        const o = this.ft[s], much = o.how === 'on' ? 1 : o.how === 'back' ? o.q * o.q : 0, st = this.legs_[s] ||= { own: Q.rot(Q.conj(b.Pelvis), Q.rot(b[s + '_Thigh'], [0, 0, 1])), lift: A.foot[s].lift }, on = o.how === 'on';
        st.bow = Q.rot(b.Pelvis, st.own); const leg = follow(R, hp, b.Pelvis, st, m, much, A.clear, l => { const w = this.sole(s, l); return on ? w : { ...w, p: o.p }; }, this.dt); st.own = Q.rot(Q.conj(b.Pelvis), st.bow); const w = leg.w, { thigh, calf } = legBones(leg.o), own = Q.conj(calf), foot = Q.mul(Q.conj(b[s + '_Calf']), b[s + '_Foot']), toe = Q.mul(Q.conj(b[s + '_Calf']), b[s + '_Toe0']);
        const hang = 26 + 8 * wave(this.time + m, 7.1, 11.9, 17.3), k1 = on ? 1 : o.q, late = on ? clamp(o.t / .12, 0, 1) : 0, near = (was, to) => nlerp(was || foot, to, Math.max(late, 1 - Math.exp(-(on ? 42 : 22) * (this.dt || 0))));
        const f1 = o.fq = near(o.fq, ankled(nlerp(Q.axis([1, 0, 0], hang), Q.mul(own, w.q), k1))), t1 = o.tq = near(o.tq, nlerp(Q.axis([1, 0, 0], hang * 1.25), Q.mul(own, w.toe), k1));
        b[s + '_Thigh'] = nlerp(b[s + '_Thigh'], thigh, h); const c2 = b[s + '_Calf'] = nlerp(b[s + '_Calf'], calf, h); b[s + '_Foot'] = Q.mul(c2, nlerp(foot, f1, h)); b[s + '_Toe0'] = Q.mul(c2, nlerp(toe, t1, h)); if (h > .999 && on) this.gap = Math.max(this.gap, leg.o.short);
      }
      this.ank[s] = V.add(hp, V.add(Q.rot(b[s + '_Thigh'], [0, -R.thigh, 0]), Q.rot(b[s + '_Calf'], [0, -R.calf, 0])));
      const a = this.aim(s); if (a && a.spot) { this.move = mv; this.reach(s, b, a); }
      if (g < 1) { // an arm in the air: its fist stays out of the hull, and so does its elbow, by turning about the line from shoulder to fist
        const f0 = this.hand(s, b), free = (1 - g) * (a && a.spot ? 1 - a.w : 1), in_ = (.05 * this.k - A.clear(f0)) * free; if (in_ > 0) { const w = this.at_.hand[s].n, mm = this.miss, l = this.line, fu = this.full, ov = this.over; this.reach(s, b, { p: V.add(f0, V.mul(w, in_)), w: .97 }); this.miss = mm; this.line = l; this.full = fu; this.over = ov; }
        const sh = this.shoulder(s, b), f1 = this.hand(s, b), ax = unit(sub(f1, sh)), el = Q.rot(b[s + '_UpperArm'], [m * R.arm, 0, 0]); let best = null; for (let i = -10; i <= 10; i++) { const d = i * 9, e = V.add(sh, Q.rot(Q.axis(ax, d), el)), c = .05 * this.k - A.clear(e), v = (c > 0 ? (c / .02) ** 2 : 0) + (d / 50) ** 2; if (!best || v < best.v) best = { v, d }; }
        const to = best.d * (1 - g); this.swiv[s] += (to - this.swiv[s]) * (1 - Math.exp(-(this.dt || 0) / .03)); const q = Q.axis(ax, this.swiv[s]); if (Math.abs(this.swiv[s]) > .05) for (const n of ['_UpperArm', '_Forearm', '_Hand', '_Fingers', '_Thumb']) { const e = b[s + n]; b[s + n] = typeof e[0] === 'number' ? Q.mul(q, e) : e.map(v => Q.mul(q, v)); }
      } else this.swiv[s] = 0;
    }
    this.bones = b; return b;
  }
}
export const REACH = { ...HANG, bend: -12, pelvisPitch: 0, headPitch: -8, headYaw: 4, ...arm('L', 104, 26, 26, 30, 60, { fist: .05, reach: 14, shrug: 6, wrist: -26 }), ...arm('R', 92, 30, 36, 30, 60, { fist: .05, reach: 12, shrug: 5, wrist: -26 }), Lhip: 62, Lknee: 84, Lout: 18, LkneeOut: 14, Lpoint: 4, Rhip: 34, Rknee: 70, Rout: 16, RkneeOut: 14, Rpoint: 20 };
export const COIL = { ...HANG, bend: 26, pelvisPitch: 12, headPitch: -18, ...both({ hip: 100, knee: 118, out: 26, kneeOut: 20, point: -6 }) };
export const TUCK = { bend: 30, pelvisPitch: 10, headPitch: 16, ...both({ raise: 34, swing: 40, spread: 10, elbow: 92, elbowOut: 18, palm: 40, fist: .7, hip: 96, knee: 112, out: 8, kneeOut: 8, point: 40 }) };
export const OPEN = { bend: -12, headPitch: 4, ...both({ raise: 40, swing: 88, spread: 14, elbow: 26, elbowOut: 20, palm: 40, wrist: -10, fist: .2, point: 40 }), Lhip: 6, Lknee: 14, Rhip: 34, Rknee: 62 };

// ---- to and from the plane ----
// flying in: steers so he arrives at the spot at the speed asked for, however the plane moves. r, v: where he is and how
// fast, seen from the spot. left: seconds to go.
export const steer = (r, v, to, vf, left) => { const T = Math.max(left, .08); return [0, 1, 2].map(i => 6 * (to[i] - r[i]) / (T * T) - (4 * v[i] + 2 * vf[i]) / T); };
export const arrive = (k, h = {}) => { const I = h.top ? IN_TOP : IN, r = h.rest || REST; return { to: V.mul([-I[0] * CATCH * 1.05, h.top ? r[1] - I[1] * CATCH * 1.1 : r[1] - .33, r[2] - I[2] * CATCH * 1.02], k), speed: [I[0] * 1.1, I[1] * 1.4, I[2] * 1.25] }; }; // where the catch starts
// the other side of the plane is this side in a mirror
export const mirrorBones = b => { const f = q => [q[0], -q[1], -q[2], q[3]], o = {}; for (const n in b) { const t = n[1] === '_' ? (n[0] === 'L' ? 'R' : 'L') + n.slice(1) : n; o[t] = typeof b[n][0] === 'number' ? f(b[n]) : b[n].map(f); } return o; };
const FLIP = ['side', 'twist', 'headRoll', 'headYaw', 'pelvisRoll', 'pelvisYaw'];
export const mirrorJoints = x => Float64Array.from(NAMES, n => { const m = /^([LR])([a-z]\w*)$/.exec(n); return m ? x[IX[(m[1] === 'L' ? 'R' : 'L') + m[2]]] : FLIP.includes(n) ? -x[IX[n]] : x[IX[n]]; });
