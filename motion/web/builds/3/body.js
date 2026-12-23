// What a body can do: how far hips, knees, ankles and elbows go, and where a knee or elbow has to be for a hand or foot to
// be on its spot. No renderer and no game in here. ride.js uses it, so no leg can come out crooked, whatever the plane.
import { Q, V } from './motion.js';
const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = v => Math.hypot(v[0], v[1], v[2]), unit = v => V.mul(v, 1 / (len(v) || 1)), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const frame = (x, p) => Q.cols(x, p, V.cross(x, p)), LREST = Q.conj(frame([0, -1, 0], [0, 0, 1]));
// [comfortable from, to, at the very most from, to], degrees
export const LIMITS = { flex: [2, 104, -18, 122], out: [2, 38, -12, 56], twist: [-16, 26, -36, 46], ankle: [-16, 36, -28, 50], tilt: [0, 10, 0, 24], lift: [0, 38, 0, 68] };
const over = (v, [a, b, c, d]) => { const s = v < a ? a - v : v > b ? v - b : 0, h = v < c ? c - v : v > d ? v - d : 0; return (s / 14) ** 2 + (h / 3) ** 2; };
// two bones from a to b, the joint between them on the side of `bow`: the directions of both, where the joint is, and which way it points
export function two(a, b, A, B, bow) {
  const d = sub(b, a), l0 = len(d), l = clamp(l0, Math.abs(A - B) + .03, (A + B) * .997), u = V.mul(d, 1 / (l0 || 1)), p = unit(sub(bow, V.mul(u, V.dot(bow, u)))), c = clamp((A * A + l * l - B * B) / (2 * A * l), -1, 1), s = Math.sqrt(1 - c * c);
  const x = V.add(V.mul(u, c), V.mul(p, s)), y = unit(sub(V.mul(u, l), V.mul(x, A))); return { x, y, u, p, mid: V.add(a, V.mul(x, A)), bend: Math.acos(clamp(V.dot(x, y), -1, 1)) / D, short: Math.max(0, l0 - (A + B) * .997), l: l0 };
}
export const legBones = o => { const k = unit(sub(o.p, V.mul(o.x, V.dot(o.p, o.x)))), c = V.dot(o.x, o.y), h = Math.sqrt(Math.max(0, 1 - c * c)); return { thigh: Q.mul(frame(o.x, k), LREST), calf: Q.mul(frame(o.y, V.add(V.mul(k, c), V.mul(o.x, h))), LREST) }; };
// the joints of a leg in degrees, m: 1 left, -1 right
export function legAngles(pel, o, calf, foot, m) {
  const inP = v => { const r = Q.rot(Q.conj(pel), v); return [r[0] * m, r[1], r[2]]; }, th = inP(o.x), kp = inP(unit(sub(o.p, V.mul(o.x, V.dot(o.p, o.x))))), flex = Math.atan2(th[2], -th[1]), k0 = [0, Math.sin(flex), Math.cos(flex)], r = { flex: flex / D, out: Math.asin(clamp(th[0], -1, 1)) / D, twist: -Math.atan2(V.dot(V.cross(k0, kp), th), V.dot(k0, kp)) / D };
  if (r.flex < -150) r.flex += 360; if (foot) { const f = Q.mul(Q.conj(calf), foot), z = Q.rot(f, [0, 0, 1]), x = Q.rot(f, [1, 0, 0]); r.ankle = Math.atan2(-z[1], z[2]) / D; r.tilt = Math.acos(clamp(x[0], -1, 1)) / D; } return r;
}
export function legCost(pel, o, foot, m, much, clear, lift = 0) {
  const calf = legBones(o).calf, a = legAngles(pel, o, calf, much > 0 ? foot : null, m); let c = over(a.flex, LIMITS.flex) + over(a.out, LIMITS.out) + over(a.twist, LIMITS.twist) + ((a.out - 16) / 60) ** 2 + ((a.twist - 6) / 60) ** 2;
  if (much > 0) c += much * (over(a.ankle, LIMITS.ankle) + over(a.tilt, LIMITS.tilt) + (a.ankle / 80) ** 2 + (lift / 90) ** 2 + over(lift, LIMITS.lift)); if (clear) { const g = .075 - clear(o.mid); if (g > 0) c += (g / .02) ** 2; } return c;
}
// a foot on the hull: ball on p, toes along t, heel lifted by `lift`: where that puts the ankle
export function plant(rig, p, n, t, lift) { const b = rig.ball, x = unit(V.cross(n, t)), z0 = V.cross(x, n), a = lift * D, z = V.add(V.mul(z0, Math.cos(a)), V.mul(n, -Math.sin(a))), q = Q.cols(x, V.cross(z, x), z), toe = Q.cols(x, n, z0); return { p: sub(V.add(p, V.mul(n, rig.ankle + b[1])), Q.rot(q, b)), q, toe }; }
const turned = (v, ax, a) => { const c = Math.cos(a), s = Math.sin(a), k = V.cross(ax, v), d = V.dot(ax, v) * (1 - c); return [v[0] * c + k[0] * s + ax[0] * d, v[1] * c + k[1] * s + ax[1] * d, v[2] * c + k[2] * s + ax[2] * d]; };
// The best way to stand on a spot: which way the toes point, how high the heel is and where the knee goes. base: the way
// the toes would like to point.
export function stance(rig, hip, pel, p, n, base, m, clear, rough) {
  const on = v => unit(sub(v, V.mul(n, V.dot(v, n)))), b0 = on(base); let best = null;
  const tryIt = (yaw, lift, spin) => { const t = turned(b0, n, yaw * D), w = plant(rig, p, n, t, lift), u = unit(sub(w.p, hip)), z = Q.rot(pel, [0, .3, 1]), p0 = unit(sub(z, V.mul(u, V.dot(z, u)))), o = two(hip, w.p, rig.thigh, rig.calf, turned(p0, u, spin * D)), c = legCost(pel, o, w.q, m, 1, clear, lift) + (yaw / 50) ** 2 + Math.max(0, o.l / (rig.thigh + rig.calf) - .93) ** 2 * 900 + Math.max(0, o.bend - 118) ** 2 / 200; if (!best || c < best.cost) best = { cost: c, t, lift, bow: o.p, yaw, spin }; };
  const e = rough ? 2 : 1; for (let y = -60; y <= 60; y += 15 * e) for (let l = 0; l <= 66; l += 11 * e) for (let s = -60; s <= 60; s += 15 * e) tryIt(y, l, s);
  for (const d of rough ? [9] : [7, 3, 1]) { const { yaw, lift, spin } = best; for (const a of [-d, 0, d]) for (const b of [-d, 0, d]) for (const c of [-d, 0, d]) tryIt(yaw + a, clamp(lift + b, 0, 68), spin + c); }
  return best;
}
// The same leg a moment later: knee and heel give a little, never more than a step at a time, so nothing flips.
// st: { bow, lift }. at(lift): the ankle and foot. Returns the leg.
export function follow(rig, hip, pel, st, m, much, clear, at, dt) {
  let best = null; const own = st.bow, u0 = unit(sub(at(st.lift).p, hip)), bow0 = unit(sub(own, V.mul(u0, V.dot(own, u0))));
  const tryIt = (s, l) => { const w = at(l), bow = turned(bow0, u0, s * D), o = two(hip, w.p, rig.thigh, rig.calf, bow), c = legCost(pel, o, w.q, m, much, clear, l) + (o.short / .008) ** 2 + (s / 40) ** 2 + ((l - st.lift) / 60) ** 2; if (!best || c < best.c) best = { c, s, l, o, w }; };
  tryIt(0, st.lift); for (const d of [6, 2, .6, .2]) { const { s, l } = best; for (const a of [-d, 0, d]) for (const b of much > 0 ? [-d, 0, d] : [0]) if (a || b) tryIt(clamp(s + a, -14, 14), clamp(l + b, 0, 68)); }
  const g = 1 - Math.exp(-(dt || 0) / .03); if (dt > 0) { const l = st.lift + (best.l - st.lift) * g, w = at(l); best.o = two(hip, w.p, rig.thigh, rig.calf, turned(bow0, u0, best.s * D * g)); best.w = w; best.l = l; }
  st.bow = best.o.p; st.lift = best.l; return best;
}
// a foot turned no further on its ankle than it goes
export function ankled(rel) {
  let z = Q.rot(rel, [0, 0, 1]), x = Q.rot(rel, [1, 0, 0]); const p = Math.atan2(-z[1], z[2]) / D, q = clamp(p, LIMITS.ankle[2], LIMITS.ankle[3]), flat = Q.axis([1, 0, 0], q), side = Q.mul(Q.conj(Q.axis([1, 0, 0], p)), rel), w = side[3] < 0 ? side.map(v => -v) : side, a = 2 * Math.acos(clamp(w[3], -1, 1)) / D, most = LIMITS.tilt[3]; void x; if (a <= most) return Q.mul(flat, w);
  const ax = unit([w[0], w[1], w[2]]); return Q.mul(flat, Q.axis(ax, most));
}
// an elbow: down and out, and never through the hull. st: { bow }
export function elbow(A, B, sh, to, pole, st, clear, dt, w = 1) {
  const u = unit(sub(to, sh)), flat = v => unit(sub(v, V.mul(u, V.dot(v, u)))), want = flat(pole), was = flat(st.bow || pole); let best = null;
  const tryIt = s => { const bow = turned(was, u, s * D), o = two(sh, to, A, B, bow), a = Math.acos(clamp(V.dot(bow, want), -1, 1)) / D, g = .06 - clear(o.mid), c = (a / 40) ** 2 + (g > 0 ? w * (g / .015) ** 2 : 0) + (s / 60) ** 2; if (!best || c < best.c) best = { c, s, o }; };
  const wide = st.bow ? 24 : 180; for (let s = -wide; s <= wide; s += wide / 6) tryIt(s); for (const d of [wide / 12, 1, .3]) { const s = best.s; tryIt(s - d); tryIt(s + d); }
  if (dt > 0 && st.bow) best.o = two(sh, to, A, B, turned(was, u, best.s * D * (1 - Math.exp(-dt / .025)))); st.bow = best.o.p; return best.o;
}
// the hull around the spot as a sheet: how far a point is off it
export function sheet(cast, k) { // cast(x, y): z of the skin there, or null
  const X = 13, Y = 17, x0 = -1.05 * k, y0 = -1.25 * k, dx = 2.1 * k / (X - 1), dy = 2.45 * k / (Y - 1), z = []; for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) z.push(cast(x0 + i * dx, y0 + j * dy));
  const at = (x, y) => { const u = clamp((x - x0) / dx, 0, X - 1.001), v = clamp((y - y0) / dy, 0, Y - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = (p, q) => z[(j + q) * X + i + p] ?? 9; return (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b; };
  return p => { const s = at(p[0], p[1]); if (s > 2) return 1; const h = .04, gx = clamp((at(p[0] + h, p[1]) - s) / h, -2, 2), gy = clamp((at(p[0], p[1] + h) - s) / h, -2, 2); return (s - p[2]) / Math.hypot(1, gx, gy); };
}
