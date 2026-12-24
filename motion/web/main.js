import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { World, TIMES, CELL, hash } from './world.js';
import { loadBody, PEOPLE } from './body.js';
import { Input } from './input.js';
import { Sound } from './sound.js';
import { PlaneView } from './plane.js';
import { Things } from './things.js';
import { Maker } from './maker.js';
import { listen } from './agent.js';

const $ = id => document.getElementById(id), canvas = $('c'), D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const keep = (() => { let o = {}; try { o = JSON.parse(localStorage.riptide || '{}'); } catch {} return { get: (k, d) => o[k] ?? d, set: (k, v) => { o[k] = v; try { localStorage.riptide = JSON.stringify(o); } catch {} } }; })();

// ---- picture ----
const gl = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .15, 7000), world = new World(scene, gl);
const comp = new EffectComposer(gl, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
const ao = new GTAOPass(scene, cam, 4, 4); ao.updateGtaoMaterial({ radius: .55, distanceExponent: 1.4, thickness: .6, scale: 1.15 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .2, .6, 1.0), grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float t;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);c=mix(c,c*c*(3.-2.*c),.28);vec2 v=u-.5;c*=1.-dot(v,v)*.42;c+=(fract(sin(dot(u+fract(t),vec2(12.9,78.2)))*43758.5)-.5)*.014;gl_FragColor=vec4(c,1.);}' });
// one pixel that is not a number or too bright to be kept would be spread over the picture by the bloom, as a black block
const clean = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;gl_FragColor=vec4(c.r>=0.&&c.r<=40.?c.r:c.r>40.?40.:0.,c.g>=0.&&c.g<=40.?c.g:c.g>40.?40.:0.,c.b>=0.&&c.b<=40.?c.b:c.b>40.?40.:0.,1.);}' });
for (const p of [new RenderPass(scene, cam), ao, clean, bloom, new OutputPass(), grade]) comp.addPass(p);
let quality = keep.get('qual', 'high');
function size() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(quality === 'high' ? Math.min(devicePixelRatio, 1.5) : 1); gl.setSize(w, h, false); comp.setPixelRatio(gl.getPixelRatio()); comp.setSize(w, h); ao.enabled = quality === 'high'; cam.aspect = w / h; place(); }
// keep the character in the middle of the free space between the panels
function place() { const w = innerWidth, h = innerHeight, on = !document.body.matches('.flying,.clean'), f = on ? $('bar').offsetHeight : 0; cam.setViewOffset(w, h, on ? 36 : 0, f / 2, w, h); cam.updateProjectionMatrix(); }

// ---- landing: dust, a ring and cracks in the ground ----
const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 30; i++) { const x = 64 + (hash(i, 1, 1) - .5) * 60, y = 64 + (hash(i, 2, 1) - .5) * 60, r = 14 + hash(i, 3, 1) * 22, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); })();
const crackTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.lineCap = 'round'; const go = (x, y, a, l, w, d) => { for (let i = 0; i < l; i++) { const n = Math.sin(i * 7.3 + a * 91) * .55; const X = x + Math.cos(a + n) * 13, Y = y + Math.sin(a + n) * 13; g.strokeStyle = `rgba(12,11,10,${.95 - i / l * .5})`; g.lineWidth = w * (1 - i / l) + .6; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); x = X; y = Y; if (d && i % 4 === 2) go(x, y, a + (i % 8 < 4 ? .8 : -.8), l * .4, w * .5, 0); } }; for (let i = 0; i < 11; i++) go(256, 256, i / 11 * 6.283 + hash(i, 4, 4) * .4, 9 + hash(i, 5, 4) * 9, 6, 1); const q = g.createRadialGradient(256, 256, 0, 256, 256, 70); q.addColorStop(0, 'rgba(20,18,16,.8)'); q.addColorStop(1, 'rgba(20,18,16,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); return new THREE.CanvasTexture(c); })();
const crack = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); scene.add(crack);
const puffs = [...Array(44)].map((_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, opacity: 0, depthWrite: false, rotation: i })); s.material.onBeforeCompile = h => { // it thins out towards the ground instead of being cut off by it
  h.vertexShader = h.vertexShader.replace('void main() {', 'varying float high;void main() {').replace('gl_Position = projectionMatrix * mvPosition;', 'gl_Position = projectionMatrix * mvPosition;high=(inverse(viewMatrix)*mvPosition).y;');
  h.fragmentShader = h.fragmentShader.replace('void main() {', 'varying float high;void main() {').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a*=smoothstep(.0,.55,high);'); }; s.userData = { a: i / 44 * 6.283 + hash(i, 1, 2) * .4, r: .55 + hash(i, 2, 2) * .8, y: hash(i, 3, 2) }; s.visible = false; scene.add(s); return s; });
// pieces of the ground pushed up along the cracks
const rubble = [...Array(14)].map((_, n) => { const g = new THREE.DodecahedronGeometry(.06 + hash(n, 12, 4) * .07, 0); g.scale(1.3, .6, .9); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#77716a', roughness: 1, flatShading: true })); m.castShadow = m.receiveShadow = true; m.visible = false; m.rotation.set((hash(n, 9, 4) - .5) * .6, hash(n, 11, 4) * 6.283, (hash(n, 10, 4) - .5) * .6); g.computeBoundingBox(); m.userData = { a: n / 14 * 6.283 + hash(n, 6, 4) * .4, r: .75 + hash(n, 7, 4) * 1.35, up: .03 + hash(n, 8, 4) * .06, high: g.boundingBox.max.y }; scene.add(m); return m; });
const planes = new PlaneView(scene, world, puffTex), others = new PlaneView(scene, world, puffTex), // others: a second vehicle in the same scene
  things = new Things(scene);
const hit = { t: 9, k: 0, at: new THREE.Vector3(), shake: 0 }, split = { t: 99, k: 0, at: new THREE.Vector3() }; // split: the newest cracks, which a take-off's dust leaves lying there
ao.overrideVisibility = function () { this._hid = []; for (const o of [world.skyMesh, world.water, crack, ...puffs, ...planes.hidden(), ...others.hidden()]) if (o.visible) { o.visible = false; this._hid.push(o); } }; ao.restoreVisibility = function () { for (const o of this._hid) o.visible = true; };
function effects(dt) {
  hit.t += dt; split.t += dt; hit.shake *= Math.exp(-5 * dt); crack.material.opacity = split.t < 12 ? clamp((12 - split.t) / 4, 0, 1) * .9 : 0; crack.visible = crack.material.opacity > .01; crack.material.color.setScalar(world.time === 'night' ? .12 : 1); crack.position.copy(split.at).setY(split.at.y + .02);
  const out = clamp(split.t / .12, 0, 1) * (1 - clamp((split.t - 10) / 2, 0, 1));
  for (const m of rubble) { const p = m.userData, r = p.r * (.6 + .5 * split.k); m.visible = split.t < 12; m.position.set(split.at.x + Math.cos(p.a) * r, split.at.y + p.up * (.5 + split.k) * out - (1 - out) * .15 - p.high, split.at.z + Math.sin(p.a) * r); }
  const u = Math.min(hit.t / 1.9, 1), e = 1 - (1 - u) ** 3; const tint = new THREE.Color('#cbb295').lerp(world.sun.color, .3).multiplyScalar(world.time === 'night' ? .16 : .85);
  for (const s of puffs) { const p = s.userData; s.visible = u < 1; const up = hit.push ? p.y * p.y : 0, r = e * 4.6 * p.r * (.25 + hit.k) * (1 - up * .6), z = (.6 + e * 2.3) * (.35 + hit.k); s.position.set(hit.at.x + Math.cos(p.a) * r, hit.at.y + .12 + e * (hit.push ? up * 7 : p.y * 1.4 * hit.k), // a take-off drags some of it up after him
      hit.at.z + Math.sin(p.a) * r); s.scale.set(z, z * .75, 1); s.material.opacity = (1 - u) ** 1.4 * .75 * hit.k; s.material.color.copy(tint); }
}

// ---- notes: saved to notes.json in the app's folder, so they can be read back ----
const notes = { moves: {}, tune: {} }; let saveT = 0;
const noteOf = (id, make) => { const k = build.id + '/' + id; return notes.moves[k] || (make ? notes.moves[k] = { verdict: '', text: '', stamps: [] } : { verdict: '', text: '', stamps: [] }); };
function save() { clearTimeout(saveT); $('saved').textContent = 'Saving'; saveT = setTimeout(async () => { try { const r = await fetch('api/notes', { method: 'PUT', body: JSON.stringify({ ...notes, saved: new Date().toISOString() }, null, 1) }); if (!r.ok) throw 0; $('saved').textContent = 'Saved'; } catch { $('saved').textContent = 'Could not save. Use Copy all notes to keep them.'; } }, 400); }
const allNotes = () => { const out = []; for (const m of moves()) { const n = noteOf(m.id); if (!n.verdict && !n.text && !n.stamps.length) continue; out.push(`${m.name}: ${n.verdict === 'good' ? 'looks good' : n.verdict === 'fix' ? 'needs work' : 'no verdict'}${n.text ? '. ' + n.text : ''}`, ...n.stamps.map(s => `  at ${s.t.toFixed(2)} s: ${s.text}`)); } const t = Object.entries(tune()).filter(([k, v]) => v !== build.TUNE[k]).map(([k, v]) => k + ' ' + v); if (t.length) out.push('Tuning: ' + t.join(', ')); return out.length ? `Riptide Motion notes (${build.name})\n` + out.join('\n') : ''; };
const tune = () => ({ ...build.TUNE, ...(notes.tune[build.id] || {}) });

// ---- what is playing ----
let build, sim, body, move, clips = [], play = null, mode = 'watch', T = 0, total = 1, ends = [], rate = 1, paused = false, view = keep.get('view', 'auto'), shot = 'three', fly = null; const sticky = { u: 0 };
const input = new Input(canvas);
const moves = () => build.Clip ? [...clips, ...build.MOVES] : build.MOVES; // what the maker or an agent made comes first
const made = c => ({ id: 'clip:' + c.id, name: c.name, note: c.note || '', clip: c, shot: c.shot || 'three' });
const acted = m => m.fight || m.walk || m.clip, perform = m => m.clip ? new build.Clip(m.clip, body.rig) : m.walk ? new build.Walk(m, body.rig) : new build.Fight(m, body.rig, seed);
const CAMS = { three: [38, 7, 4.3], side: [90, 3, 4.5], front: [158, 2, 4.1], back: [8, 14, 5.2], above: [30, 62, 5.2], fight: [112, 8, 4.7], wide: [58, 13, 6.4], ride: [-48, 15, 5.2], near: [-46, 13, 3.3], top: [-42, 19, 4.1], far: [-104, 12, 8.6], fall: [-114, 16, 8.4], bigfall: [-146, 14, 10.5], swing: [-60, 8, 8], swingfar: [-58, 10, 14], swinghuge: [-58, 12, 40], swingaim: [-16, 13, 11], goneclose: [-15, 3, 9.5], swingfaraim: [-15, 13, 21], swinghugeaim: [-14, 12, 48], swinghold: [-64, 7, 8.5], goneaim: [-14, 2, 12], nab: [-74, 5, 5.2], nabhit: [-62, 6, 3.5], nabhold: [-50, 10, 5.8], nabaim: [-14, 13, 8.5], ram: [50, 9, 8.5], ramend: [160, 9, 6.4], hammer: [72, 7, 6.8], hammerend: [24, 50, 9], hoist: [-52, 7, 7.5], hoistfar: [-58, 5, 15] }, now = { az: 38, el: 7, d: 4.3 };
// a fight: people and cars to hit. The same bodies are used for every fight, and stay out of sight otherwise.
let trip = null, fight = null, seed = 1; const crowd = [], cars = [], spotAt = new THREE.Vector3();
const airOf = m => m.toss ? build.Toss : m.nab ? build.Nab : m.blow ? build.Blow : m.lift ? build.Hoist : m.ride ? build.Ride : null; // what goes on in the air, with something or somebody
const crowdOf = m => m.foes.filter(f => !f[2]).length;
async function gather(n) { while (crowd.length < n) { const others = PEOPLE.filter(p => p.id !== $('who').value), b = await loadBody(others[crowd.length % others.length]); b.root.visible = false; crowd.push(b); scene.add(b.root); } }
function carModel() { const g = world.car.geometry, c = new THREE.InstancedMesh(g, world.car.material, 1); c.setMatrixAt(0, new THREE.Matrix4()); c.setColorAt(0, new THREE.Color(cars.length ? '#1e4b78' : '#b3282a')); c.frustumCulled = false; c.castShadow = true; scene.add(c); cars.push(c); return c; }
const still = () => ({ pos: [0, 0, 0], yaw: 0, vel: [0, 0, 0], turn: 0, ground: true, impact: 0, fl: { x: [], lean: { tilt: 0, bank: 0 }, fast: 0, hard: 0, act: null, tune: {} } });
const lift = f => [f.hips[0], f.hips[1] + (f.base || 0), f.hips[2]];
function stage() { // everybody where the fight has them
  let i = 0, c = 0; things.lay(play ? play.yard : fight?.props); things.hold(body, fight?.f); if (fight) { body.place(fight.f.bones, lift(fight.f)); things.hold(body, fight.f); for (const f of fight.foes) { if (f.bones) { const b = crowd[i++]; if (b) { b.root.visible = true; b.place(f.bones, f.pos); } } else { const m = cars[c] || carModel(); c++; m.visible = true; m.position.set(...f.pos); m.quaternion.set(...f.rot); } } }
  if (trip?.men && !play) for (const f of trip.men) { const b = crowd[i++]; if (b) { b.root.visible = true; b.place(f.bones, f.pos); b.bone.Head.scale.setScalar(f.headless ? .001 : 1); } } for (; i < crowd.length; i++) { crowd[i].root.visible = false; crowd[i].bone.Head.scale.setScalar(1); } for (; c < cars.length; c++) cars[c].visible = false;
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// grabbed, thrown, burst through or hammered down (tosses.js, nabs.js, blows.js): two vehicles, or somebody
const flock = (dt, head) => { if (trip instanceof build.Ride) { planes.update(trip, dt, move.ride.plane, head); others.update(null); } else { planes.update(trip.it || null, dt, trip.it?.key); others.update(trip.foe || null, dt, trip.foe?.key); } };
function aired(dt) {
  const w = trip.sw, gone = w?.phase === 'gone', aim = trip.go || gone, end = !!trip.after && !gone; let to = trip.phase === 'fly' ? trip.nab ? 0 : trip.blow ? trip.side : trip.yaw : aim && w ? w.face || 0 : trip.side && trip.blow ? trip.side : trip.cy; trip.cy = trip.cy === undefined ? to : trip.cy + wrap(to - trip.cy) * (1 - Math.exp(-2.2 * dt));
  const A = trip.C && w && !gone && w.phase !== 'catch' ? 'C' : 'hips', at = new THREE.Vector3(...trip[A]); if (trip.on && trip.on !== A) trip.off = trip.eye.clone().sub(trip.was); trip.on = A; trip.was = at.clone(); trip.off = (trip.off || new THREE.Vector3()).multiplyScalar(Math.exp(-4 * dt)); trip.eye = at.add(trip.off);
  sim = { ...still(), pos: trip.hips, yaw: trip.cy, vel: trip.phase === 'fly' || end ? trip.vel : w ? trip.Cv || [0, 0, 0] : trip.phase === 'act' ? trip.act.hv : [0, 0, 0], ground: false, fl: { x: [], lean: { tilt: 0, bank: 0 }, fast: trip.phase === 'fly' && trip.t > .7 ? 1 : 0, hard: 0, act: null, tune: {} } };
  shot = trip.lift ? move.shot : trip.nab ? aim ? 'nabaim' : w ? 'nabhold' : trip.nab.how === 'swat' && trip.act.t > 1 ? 'nabhit' : 'nab' : trip.blow ? move.shot + (trip.hit !== undefined && trip.t > trip.hit + (trip.blow.how === 'ram' ? .45 : .5) ? 'end' : '') : gone ? move.shot === 'swinghuge' ? 'goneaim' : 'goneclose' : trip.go ? move.shot + 'aim' : move.shot !== 'swing' && w && ['catch', 'dig', 'hold'].includes(w.phase) ? 'swinghold' : move.shot; // close on him, and far enough back once it goes round
  const loud = (n, v, r) => { if (!seeking) sound.play(n, v, r); }, down = (p, k) => { hit.t = 0; hit.k = k; hit.push = false; hit.at.set(p[0], 0, p[2]); split.t = 0; split.k = k; split.at.copy(hit.at); };
  for (const e of trip.events) { if (!seeking) sound.air(e, trip); hit.shake = Math.max(hit.shake, { caught: .5, land: .45, grab: .15, step: .07, off: .4, thrown: .35, hit: trip.nab ? .45 : .9 }[e] || 0); if (e === 'land') down(trip.hips, .32); if (e === 'off') { hit.t = 0; hit.k = .5; hit.push = true; hit.at.set(trip.hips[0], 0, trip.hips[2]); } if (e === 'hit' && trip.nab) planes.gore(new THREE.Vector3(...trip.burst)); }
  if (w && !gone && w.phase === 'round') { const n = Math.floor(w.th / 6.2832 + .3); if (trip.round !== undefined && n > trip.round) loud('whoosh', .75, clamp(.55 + .1 * w.om, .6, 1.25)); trip.round = n; }
  for (const f of [trip.it, trip.foe]) if (f) for (const e of f.events) { if (e === 'blast') loud('blast', 1, 1); if (e === 'crash') { loud('crash', 1, 1); loud('blast', .7, .8); down(f.plane.pos, 1); } hit.shake = Math.max(hit.shake, e === 'blast' ? 1 : e === 'crash' ? .8 : 0); }
  flock(dt, null);
}
const seenFrom = () => ({ ...still(), pos: trip.hips, yaw: trip.plane.yaw * D, vel: trip.phase === 'end' || trip.free ? trip.vel || trip.plane.vel : trip.plane.vel, ground: false, fl: { x: [], lean: { tilt: 0, bank: 0 }, fast: trip.phase === 'end' ? 0 : 1, hard: 0, act: null, tune: {} } });
function rode() { // what happened on the plane, for the picture and the sound
  if (!(trip instanceof build.Ride)) return aired(1 / 60);
  sim = seenFrom(); shot = trip.phase === 'end' ? 'three' : trip.phase === 'fly' ? 'far' : trip.dead >= 0 && move.shot !== 'near' ? move.ride.plane === 'liner' ? 'bigfall' : 'fall' : move.shot; if (trip.side < 0) shot = shot + 'R';
  for (const e of trip.events) { if (!seeking) sound.ride(e, trip); hit.shake = Math.max(hit.shake, { caught: .35, hit: .3, blast: 1.1, crash: 1 }[e] || 0); if (e === 'crash') { hit.t = 0; hit.k = 1; hit.push = false; hit.at.set(...trip.plane.pos).setY(0); split.t = 0; split.k = 1; split.at.copy(hit.at); } } planes.update(trip, 1 / 60, move.ride.plane, eyes());
}
const eyesOf = r => { body.place(r.bones, r.hips); return body.eyes(body.bone.Head); }, eyes = () => eyesOf(trip);
function landedBlow(m) { // what a blow does to the picture and the sound
  const h = fight.f.hips, big = m === 'smash', q = big ? .42 : m === 'clap' ? .16 : 0; const foe = fight.foes[fight.target]; if (!seeking) sound.blow(m, !!foe && !foe.bones); hit.shake = Math.max(hit.shake, big ? 1 : m === 'clap' ? .8 : .28);
  if (q) { hit.t = 0; hit.k = q; hit.push = false; hit.at.set(h[0] + Math.sin(fight.f.yaw) * .5, 0, h[2] + Math.cos(fight.f.yaw) * .5); if (big) { split.t = 0; split.k = .8; split.at.copy(hit.at); } }
}
function stepped(e, f) { // feet, landings and shots
  if (e === 'shot') { things.shot(); if (!seeking) sound.shot(); hit.shake = Math.max(hit.shake, .12); return; } const fell = f.fell || 0;
  if (!seeking) { if (e === 'step') sound.play('step', .05 + .035 * Math.min(6, f.speed || 1), .9 + Math.random() * .2); else if (e === 'land' || e === 'up') sound.play('step', .4, .85); else if (e === 'heavy') sound.play('step', .9, .6); }
  if (e === 'heavy') { hit.shake = Math.max(hit.shake, .3); hit.t = 0; hit.k = Math.min(.3, .03 * fell); hit.push = false; hit.at.set(f.hips[0], f.base || 0, f.hips[2]); }
}
const fresh = m => { const a = m.air || 0; return { pos: [0, a, 0], ground: !a, boost0: m.b, vel: m.b ? [0, 0, 48] : [0, 0, 0] }; };
function open(m) {
  move = m; mode = 'watch'; play = null; input.fly = false; document.exitPointerLock?.(); document.body.classList.remove('flying'); world.plazas = [[0, 0]]; fight = null; trip = null;
  if (acted(m)) { if (m.fight) gather(crowdOf(m)).then(() => { if (move === m) stage(); }); if (m.mix) seed++; const g = perform(m); while (g.t < 62 && !(g.over && g.t > g.over + (m.fight ? 1.4 : 0))) g.step(); total = g.t; ends = [total]; seek(0); place(); show(); return; }
  if (airOf(m)) { if (m.nab) gather(1).then(() => { if (move === m) stage(); }); stage(); const g = new (airOf(m))(m, body.rig); while (g.t < 30 && !g.over) g.step(); total = g.t; ends = [total]; seek(0); place(); show(); return; }
  const g = new build.Sim(tune()); g.reset(fresh(m)); ends = []; let t = 0; // fly it once unseen: how long each part takes, and where he lands
  for (const s of m.steps) { let k = 0; while (k < s[0] && !(s[3] && g.ground && k > .1)) { g.step(1 / 60, s[1]); k += 1 / 60; } t += k; ends.push(t); }
  total = t; if (g.ground) world.plazas.push([Math.round(g.pos[0] / CELL), Math.round(g.pos[2] / CELL)]);
  seek(0); place(); show();
}
const stepAt = t => { let i = 0; while (i < ends.length - 1 && t >= ends[i]) i++; return move.steps[i]; };
let owed = 0;
function watch(dt) {
  if (trip) { owed += dt; T += dt; while (owed >= 1 / 60 - 1e-6) { owed -= 1 / 60; trip.step(1 / 60); rode(); } return; }
  if (fight) { owed += dt; T += dt; while (owed >= 1 / 60 - 1e-6) { owed -= 1 / 60; fight.step(1 / 60); for (const m of fight.events) move.fight ? landedBlow(m) : stepped(m, fight.f); } shot = move.shot || 'fight'; return; } while (dt > 1e-6) { const h = Math.min(dt, 1 / 60), s = stepAt(T); sim.step(h, s[1]); T += h; dt -= h; shot = s[2]; landed(); } }
let seeking = false; const sound = new Sound();
function seek(t) { seeking = true; owed = 0; if (acted(move)) { fight = perform(move); sim = still(); } else if (airOf(move)) { planes.clear(); planes.update(null); others.update(null); trip = new (airOf(move))(move, body.rig); if (move.ride) { shot = trip.side < 0 ? move.shot + 'R' : move.shot; sim = seenFrom(); } else aired(0); } else { sim = new build.Sim(tune()); sim.reset(fresh(move)); } body.gw = move.air ? 0 : 1; hit.t = split.t = 99; hit.k = 0; hit.shake = 0; T = 0; const n = Math.round(clamp(t, 0, total) * 60); for (let i = 0; i < n; i++) { hit.t += 1 / 60; split.t += 1 / 60; watch(1 / 60); } hit.shake = 0; hit.t = Math.min(hit.t, 99); split.t = Math.min(split.t, 99); if (trip) { body.place(trip.bones, trip.hips); flock(0, move.ride ? eyes() : null); } stage(); if (fight) { shot = move.shot || 'fight'; spotAt.set(...eyeline()); } else if (!trip) { body.pose(build.solve, sim, 1); shot = stepAt(T)[2]; } seeking = false; }
function landed() { if (!sim.impact) return; if (!seeking) sound.hit(sim); if (sim.push || !(sim.slam ?? true)) return; /* a take-off and a light landing leave nothing behind */ hit.t = 0; hit.k = clamp(sim.impact / 34, 0, 1); hit.at.set(...sim.pos); hit.push = false; const hard = hit.k > .4; hit.shake = hard ? 1 : 0; if (hard) { split.t = 0; split.k = hit.k; split.at.copy(hit.at); } input.buzz(hit.k, hit.k * .6, 120 + 300 * hit.k); }

function startFly() {
  fight = null; trip = null; planes.update(null); others.update(null); mode = 'fly'; paused = false; input.fly = true; document.body.classList.add('flying'); world.plazas = [[0, 0]]; body.gw = 1; hit.t = split.t = 99; play = null;
  fly = { yaw: 0, look: 8, gear: 1, land: false, wantUp: 0, fov: 42 };
  if (build.Play) { play = new build.Play(body.rig, { Sim: build.Sim, tune: tune(), roof: (x, z) => world.roof(x, z) }); play.snap = null; owed = 0; sim = afoot(); const p = play; gather(play.people.length).then(() => { if (play === p) stagePlay(0); }); stagePlay(0); }
  else { stage(); sim = new build.Sim(tune()); sim.reset({}); sim.roof = (x, z) => world.roof(x, z); }
  place(); keysHint(true);
}
// ---- free play: on foot, fighting, flying and on a plane, all in one place (builds/3/play.js) ----
const afoot = () => { const f = play.f; return { ...still(), pos: [f.hips[0], f.base + f.hips[1] - body.rig.h, f.hips[2]], yaw: f.yaw, vel: [f.vel[0], f.how === 'air' ? f.yv : 0, f.vel[1]], ground: true }; };
function stagePlay(dt) { // everybody where they are now, and nobody jumps from one way of moving to the next
  things.lay(play.yard); if (play.mode === 'foot') body.place(play.f.bones, lift(play.f)); else if (play.mode === 'ride') body.place(play.ride.bones, play.ride.hips); else body.pose(build.solve, sim, dt || 1e-3);
  if (play.snap) { play.snap.t += dt; if (play.snap.t < .3) body.blend(play.snap, play.snap.t / .3); else play.snap = null; } things.hold(body, play.mode === 'foot' ? play.f : null, dt);
  play.people.forEach((p, i) => { const b = crowd[i]; if (!b) return; b.root.visible = true; if (p.body) b.place(p.body.bones, [p.body.pos[0], p.body.pos[1] + p.body.base, p.body.pos[2]]); else b.place(p.man.bones, lift(p.man)); if (p.raised !== b.raised) { b.raised = p.raised; b.up = p.raised ? { ...b.last, t: 0 } : null; } if (b.up) { b.up.t += dt; if (b.up.t < .45) b.blend(b.up, b.up.t / .45); else b.up = null; } if (p.body) b.last = b.snap(); });
  for (let i = play.people.length; i < crowd.length; i++) crowd[i].root.visible = false;
  play.cars.forEach((f, i) => { const m = cars[i] || carModel(); m.visible = true; m.position.set(...f.pos); m.quaternion.set(...f.rot); }); for (let i = play.cars.length; i < cars.length; i++) cars[i].visible = false;
}
function playStep(dt, o) {
  const p = play, f = fly, how = p.mode; if (o.face !== undefined) f.yaw = o.face; const turned = () => { if (p.mode !== how) p.snap = { ...body.snap(), t: 0 }; }; o.y = Math.max(-1, Math.min(1, o.y)); let i = {};
  if (o.toggle && p.mode === 'foot') { const up = p.f.how === 'air'; if (p.fly()) { sim = p.sim; f.yaw = p.f.yaw; f.land = false; f.rush = false; f.gear = 1; turned(); if (up) { o.toggle = false; sound.play('whoosh', .7, 1); } } }
  if (p.mode === 'fly') {
    if (o.plane && !p.call(['jet', 'fighter', 'liner', 'prop'][Math.floor(Math.random() * 4)])) f.say = 'Fly above 60 m first, then a plane comes along.';
    else if (p.mode === 'fly') { flyStep(dt, o); if (world.water_(sim.pos[0]) && sim.pos[1] < 1.6) { sim.pos[1] = 1.6; sim.vel[1] = Math.max(0, sim.vel[1]); if (sim.ground || f.land) { sim.ground = false; f.land = false; sim.fl.act = null; f.say = 'That is the sea. Land on the beach.'; } } if (sim.slam) hit.at.set(...sim.pos); p.flown(dt, Math.hypot(o.x, o.y) > .3); if (p.mode === 'foot') { p.f.yaw = sim.yaw; sim = afoot(); } }
  } else if (p.mode === 'ride') {
    f.yaw -= o.lookX * D; f.look = clamp(f.look + o.lookY, -80, 85); const r = p.ride; f.held = o.holdHit ? (f.held || 0) + dt : 0; if (r.phase === 'ride' && r.caught >= 0) { if (o.hits) f.punch = 1; if (f.punch && !o.holdHit && !r.rider.burning) { r.rider.strike(['cross', 'hammer', 'swing'][Math.floor(Math.random() * 3)]); f.punch = 0; } r.rider.lasers(f.held > .28); if (f.held > .28) { f.punch = 0; if (r.burnt > 1.6 && r.dead < 0) r.blow(); } if (o.toggle || o.jump) p.letGo(); }
  } else {
    const w = p.f; f.yaw -= o.lookX * D; f.look = clamp(f.look + o.lookY, -70, 70); const l = Math.min(1, Math.hypot(o.x, o.y)), a = f.yaw + Math.atan2(-o.x, o.y), S = build.SPEED; i.aim = o.aim; if (o.duck) { if (w.speed > 3.6) w.roll(); else f.low = !f.low; } if (o.sprint && l > .3) f.low = false;
    const v = l < .12 ? 0 : i.aim ? S.aim * l : f.low ? S.crouch * l : o.sprint ? S.sprint : o.slow ? S.walk : input.using === 'pad' ? (l < .55 ? S.walk : l < .92 ? S.jog : S.run) : S.run * .82; i.crouch = f.low; i.move = [Math.sin(a) * v, Math.cos(a) * v]; if (i.aim) { i.face = f.yaw; i.pitch = clamp(-f.look + 5, -60, 60); } else if (v) i.face = a;
    if (o.agent) { i = { ...o.agent }; if (i.face !== undefined) f.yaw = i.face; } if (o.jump) p.leap(); if (i.aim) { f.gun = (f.gun || 0) - dt; if (o.fire && f.gun <= 0 && p.shoot(i.pitch)) f.gun = .22; } else if (o.hits) f.want = .35; if (f.want > 0) { f.want -= dt; if (p.hit(l > .3 ? a : f.yaw)) f.want = 0; }
  }
  owed += dt; while (owed >= 1 / 60 - 1e-6) { owed -= 1 / 60; p.step(1 / 60, i);
    for (const e of p.events) { if (e[0] === 'foot') stepped(e[1], p.f); else if (e[0] === 'blow') { const h = p.f.hips, m = e[1], big = m === 'smash', q = big ? .42 : m === 'clap' ? .16 : 0; if (p.target || q) { sound.blow(m, e[2]); hit.shake = Math.max(hit.shake, big ? 1 : m === 'clap' ? .8 : .28); } if (q) { hit.t = 0; hit.k = q; hit.push = false; hit.at.set(h[0] + Math.sin(p.f.yaw) * .5, p.f.base, h[2] + Math.cos(p.f.yaw) * .5); if (big) { split.t = 0; split.k = .8; split.at.copy(hit.at); } } }
      else if (e[0] === 'ride') { sound.ride(e[1], p.ride); hit.shake = Math.max(hit.shake, { caught: .35, hit: .3, blast: 1.1, crash: 1 }[e[1]] || 0); if (e[1] === 'crash') { hit.t = 0; hit.k = 1; hit.push = false; hit.at.set(...p.ride.plane.pos).setY(0); } } }
    if (p.ride) planes.update(p.ride, 1 / 60, p.ride.ride.plane, p.mode === 'ride' ? eyesOf(p.ride) : null); p.events = []; }
  if (!p.ride) planes.update(null); if (p.mode !== how && !p.snap) turned(); trip = p.mode === 'ride' ? p.ride : null; sim = p.mode === 'foot' ? afoot() : p.mode === 'fly' ? p.sim : seenFrom();
}
function flyStep(dt, o) {
  const f = fly; let jump = 0;
  f.yaw -= o.lookX * D; f.look = clamp(f.look + o.lookY, -80, 85);
  if (o.toggle) { if (sim.ground) jump = 1; else f.land = !f.land; }
  if (sim.ground) f.land = false; if (o.up > .3 && f.land && !o.toggle) f.land = false;
  // double-tap A while moving: boost, for as long as you keep moving; again: faster (rfly.cpp has the same)
  const already = o.boost || f.rush; if (o.faster && !already && o.y > .3 && !sim.ground && !f.land) f.rush = true;
  if (Math.hypot(o.x, o.y) <= .3 || sim.ground || f.land) f.rush = false; const fast = o.boost || f.rush;
  if (!fast) f.gear = 1; else if (already && o.faster && !sim.ground) { const top = (build.BOOST || [0, 0, 0, 0, 0]).length - 1; if (f.gear < top) sound.play('whoosh', .75, 1.1 + .1 * Math.min(4, f.gear)); f.gear = Math.min(top, f.gear + 1); input.buzz(.3, .5, 120); }
  const moving = Math.hypot(o.x, o.y) > .1, boost = fast && !sim.ground && !f.land, aim = clamp(-f.look + 8, -88, 88), i = {};
  f.hold = boost && Math.abs(o.x) > .9 ? (f.hold || 0) + dt : 0; // holding a turn tightens it into a hard turn
  if (boost) { f.yaw -= o.x * (62 + ((build.HARD || 62) - 62) * clamp((f.hold - .2) / .35, 0, 1)) * D * dt; i.boost = f.gear; i.pitch = clamp(aim + (o.up - o.down) * 45, -88, 88); i.face = f.yaw; }
  else if (f.land) { if (sim.slam !== undefined) i.land = 1; else if (sim.pos[1] - world.roof(sim.pos[0], sim.pos[2]) > (sim.vel[1] < -14 ? 0 : 20)) i.drop = 1; else i.u = -1; } // version 1 only knows how to drop
  else { i.f = o.y; i.s = -o.x; i.u = clamp(o.up - o.down + (Math.abs(aim) > 14 ? o.y * Math.sin(aim * D) * 1.5 : 0), -1, 1); if (moving) i.face = f.yaw; }
  let left = dt; while (left > 1e-6) { const h = Math.min(left, 1 / 60); sim.step(h, { ...i, jump }); jump = 0; left -= h; landed(); }
}

const eyeline = () => { const h = lift(fight.f); return move.fight ? [h[0], .95 + Math.max(0, h[1] - 1.05) * .6, h[2] + (move.lead || 0)] : [h[0], Math.max(.55, .3 + Math.min(1.05, h[1]) * .65 + Math.max(0, h[1] - 1.05)), h[2]]; };
const V3a = new THREE.Vector3(), V3b = new THREE.Vector3(), look = new THREE.Vector3(), dir = new THREE.Vector3();
const camOf = n => { if (CAMS[n]) return CAMS[n]; const c = CAMS[n?.replace(/R$/, '')]; return c && [-c[0], c[1], c[2]]; };
function camera(dt) {
  look.copy(body.root.position); look.y -= sim.ground ? .12 : .08; if (fight) { const tight = move.fight ? .9 : .22; look.set(...eyeline()); spotAt.lerp(look, dt ? 1 - Math.exp(-7 * dt) : 1); if (spotAt.distanceTo(look) > tight) spotAt.sub(look).setLength(tight).add(look); look.copy(spotAt); } if (trip?.eye) look.copy(trip.eye).setY(trip.eye.y + .2); else if (trip) { const rel = V3a.set(...trip.hips).sub(V3b.set(...trip.plane.pos)); if (!trip.free && !trip.wreck) { if (!dt || !trip.seen) trip.seen = rel.clone(); trip.seen.lerp(rel, 1 - Math.exp(-9 * dt)); look.copy(trip.seen).add(V3b); } look.y += .3; } const spd = trip ? 20 : Math.hypot(...sim.vel); let fov = 42;
  if (mode === 'fly') {
    const f = fly, a = f.yaw, e = f.look * D, fast = sim.fl.fast, foot = play?.mode === 'foot', w = foot ? play.f.aiming : 0; let dist = foot ? 3.7 - 2 * w : 4.4 + fast * .5 + Math.min(1, spd / 160); fov = foot ? 50 - 6 * w + Math.min(4, spd * .4) : 50 + fast * Math.min(22, spd * .16);
    if (foot) { const h = play.f.hips; look.set(h[0], play.f.base + Math.max(.6, h[1]) + .42, h[2]); f.at = f.at && dt && f.at.distanceTo(look) < 3 ? f.at.lerp(look, 1 - Math.exp(-14 * dt)) : look.clone(); look.copy(f.at); look.x -= Math.cos(a) * .46 * w; look.z += Math.sin(a) * .46 * w; } else f.at = null;
    look.y += foot ? .05 + .12 * w : .35 + fast * .35; if (foot) for (let q = .3; q < dist; q += .15) { const x = look.x - Math.sin(a) * Math.cos(e) * q, y = look.y + Math.sin(e) * q, z = look.z - Math.cos(a) * Math.cos(e) * q; if (play.floor(x, z) > y - .15) { dist = Math.max(.6, q - .2); break; } } dir.set(Math.sin(a) * Math.cos(e), -Math.sin(e), Math.cos(a) * Math.cos(e)); cam.position.copy(look).addScaledVector(dir, -dist);
  } else {
    const [az, el, d] = camOf(view === 'auto' ? shot : view) || [now.az, now.el, now.d], k = dt ? 1 - Math.exp(-3 * dt) : 1; if (view !== 'mine') { now.az += (az - now.az) * k; now.el += (el - now.el) * k; now.d += (d - now.d) * k; }
    const a = sim.yaw + Math.PI + now.az * D, e = now.el * D; cam.position.set(look.x + Math.sin(a) * Math.cos(e) * now.d, look.y + Math.sin(e) * now.d, look.z + Math.cos(a) * Math.cos(e) * now.d); fov = 42 + sim.fl.fast * Math.min(10, spd * .08);
  }
  cam.position.y = Math.max(cam.position.y, .25, world.roof(cam.position.x, cam.position.z) < sim.pos[1] + 1 ? world.roof(cam.position.x, cam.position.z) + .25 : 0);
  cam.position.y += Math.sin(hit.shake * 38) * hit.shake * .09; cam.position.x += Math.sin(hit.shake * 53) * hit.shake * .05; cam.up.set(0, 1, 0); cam.lookAt(look);
  if (mode === 'fly' && !trip) cam.rotateZ(-sim.fl.lean.bank * D * .16);
  sticky.fov = sticky.fov ? sticky.fov + (fov - sticky.fov) * (dt ? 1 - Math.exp(-4 * dt) : 1) : fov; if (Math.abs(cam.fov - sticky.fov) > .01) { cam.fov = sticky.fov; cam.updateProjectionMatrix(); }
}
function frame(dt, render = true) {
  const o = input.read(dt), h = o.hit;
  if (h('KeyH') || h('p1') && mode !== 'fly') { document.body.classList.toggle('clean'); place(); }
  if (h('KeyT') || h(play ? 'p8' : 'p2')) setRate(rate === 1 ? .2 : 1);
  if (mode === 'fly') { if (h('Tab') || h(play ? 'p9' : 'p3')) open(move); }
  else {
    if (h('KeyF') || h('p3')) startFly(); else {
      if (h('Space') || h('p0')) setPause(!paused); const all = moves(), i = all.indexOf(move), n = all.length; if (h('ArrowDown') || h('p5')) open(all[(i + 1) % n]); if (h('ArrowUp') || h('p4')) open(all[(i + n - 1) % n]);
      if (h('ArrowLeft') || h('p14')) nudge(-1); if (h('ArrowRight') || h('p15')) nudge(1);
      const by = input.using === 'pad' || o.dragging; if (by && Math.abs(o.lookX) + Math.abs(o.lookY) > .02) { setView('mine'); now.az -= o.lookX * 1.8; now.el = clamp(now.el + o.lookY * 1.6, -40, 86); }
      if (Math.abs(o.zoom) > .001) { setView('mine'); now.d = clamp(now.d * Math.exp(o.zoom), 1.2, 18); }
    }
  }
  const g = paused && mode === 'watch' ? 0 : dt * rate;
  if (mode === 'fly') play ? playStep(g, o) : flyStep(g, o); else if (g) { if (T + g >= total) { T = 0; open(move); } watch(g); }
  o.done(); if (g) { if (mode === 'fly' && play) stagePlay(g); else if (fight) { stage(); things.hold(body, fight.f, g); } else if (trip) { body.place(trip.bones, trip.hips); if (trip.men) stage(); } else body.pose(build.solve, sim, g); } effects(g); sound.volume = tune().sound ?? 1; if (dt) sound.frame(dt, sim, !g, rate, build.ACTS?.burst); world.update(g, body.root.position); camera(dt); grade.uniforms.t.value = world.t; readout(); if (render) comp.render(dt);
}
let shown = '';
function readout() {
  const kmh = Math.round(Math.hypot(...sim.vel) * 3.6), up = Math.round(sim.pos[1]);
  $('dot').hidden = !(play?.mode === 'foot' && play.f.aiming > .6); if (mode === 'fly') { const s = kmh + '|' + up + (fly.say || ''); if (s !== shown) { shown = s; $('speed').innerHTML = `${kmh} <small>km/h</small>\n<small>${fly.say || (play?.mode === 'foot' ? 'On foot' : up + ' m up')}</small>`; if (fly.say) setTimeout(() => { if (fly) fly.say = ''; }, 3500); } keysHint(); }
  else { if (document.activeElement !== $('scrub') || !paused) $('scrub').value = T / total * 1000; $('clock').textContent = `${Math.min(T, total).toFixed(2)} / ${total.toFixed(1)} s`; }
}
let hinted = '';
function keysHint(force) { const now = input.using + sim.ground + (play?.mode || ''); if (!force && hinted === now) return; hinted = now; const p = input.using === 'pad', put = L => { $('keys').innerHTML = L.map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join(''); }, back = [p ? 'View' : 'T', 'slow motion'], out = [p ? 'Menu' : 'Tab', 'back to the moves'];
  if (play?.mode === 'foot') return put([[p ? 'Left stick' : 'W A S D', 'move'], [p ? 'Hold A' : 'Hold Shift', 'sprint'], ...(p ? [] : [['Hold Z', 'walk']]), [p ? 'Y' : 'Space', 'jump, vault, climb'], [p ? 'X' : 'Click', 'punch and kick'], [p ? 'B' : 'C', 'crouch, or roll at a run'], [p ? 'LT and RT' : 'Right button and click', 'aim and shoot'], [p ? 'D-pad left' : 'F', 'fly'], back, out]);
  if (play?.mode === 'ride') return put([[p ? 'X' : 'Click', 'punch the window'], [p ? 'Hold X' : 'Hold click', 'laser eyes'], [p ? 'Y' : 'Space', 'jump off'], back, out]);
  const L = sim.ground ? [[p ? 'D-pad left' : 'F', 'take off']] : [[p ? 'Left stick' : 'W A S D', 'move'], [p ? 'RT / LT' : 'Space / Ctrl', 'up and down'], [p ? 'Double-tap A' : 'E', 'boost, and again: faster'], [p ? 'Hold left stick in' : 'Hold Shift', 'boost too'], [p ? 'Full left / right' : 'Hold A / D', 'hard turn while boosting'], [p ? 'D-pad left' : 'F', 'land'], ...(play ? [[p ? 'Y' : 'G', 'grab a plane']] : [])];
  L.push([p ? 'Right stick' : 'Mouse (click first)', 'look and steer'], play ? back : [p ? 'X' : 'T', 'slow motion'], play ? out : [p ? 'Y' : 'Tab', 'back to the moves']); $('keys').innerHTML = L.map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join(''); }

// ---- panels ----
const press = (box, val) => { for (const b of $(box).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === String(val))); };
const setRate = r => { rate = r; press('rate', r); }, setView = v => { if (v !== view) { view = v; press('view', v); keep.set('view', v === 'mine' ? 'auto' : v); } }, setPause = p => { paused = p; $('play').textContent = p ? 'Play' : 'Pause'; }, nudge = n => { setPause(true); seek(T + n / 60 * (n < 0 ? 1 : 1)); };
$('rate').innerHTML = [[1, 'Normal'], [.5, 'Half speed'], [.2, 'Slow'], [.05, 'Very slow']].map(([v, l]) => `<button data-v="${v}">${l}</button>`).join(''); $('view').innerHTML = [['auto', 'Auto camera'], ['side', 'Side'], ['front', 'Front'], ['back', 'Behind'], ['above', 'Above']].map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('');
$('rate').onclick = e => { const v = e.target.dataset.v; if (v) setRate(+v); }; $('view').onclick = e => { const v = e.target.dataset.v; if (v) setView(v); };
$('ui').addEventListener('click', e => { if (e.target.tagName === 'BUTTON') e.target.blur(); });
$('play').onclick = () => setPause(!paused); $('back1').onclick = () => nudge(-1); $('fwd1').onclick = () => nudge(1); $('scrub').oninput = e => { setPause(true); seek(e.target.value / 1000 * total); }; $('scrub').onchange = e => e.target.blur(); $('fly').onclick = startFly;
$('moves').onclick = e => { const b = e.target.closest('button'); if (b) open(moves().find(m => m.id === b.dataset.id)); };
const plain = t => String(t).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
function list() { let part = ''; $('moves').innerHTML = moves().map(m => { const now = build.Fight ? m.clip ? 'Made here' : m.walk ? 'On foot' : m.ride ? 'On a plane' : m.lift ? 'Over his head' : m.toss || m.nab || m.blow ? 'Grab, spin and throw' : m.fight ? 'Fighting' : 'Flying' : '', head = now !== part ? `<h3>${part = now}</h3>` : ''; const v = noteOf(m.id).verdict; return head + `<button data-id="${m.id}" aria-pressed="${m === move}">${plain(m.name)}<small class="${v}">${v === 'good' ? 'Good' : v === 'fix' ? 'Needs work' : ''}</small></button>`; }).join(''); }
function show() { const n = noteOf(move.id); $('ttl').textContent = move.name; $('note').textContent = move.note; $('text').value = n.text; press('verdict', n.verdict); list(); stamps(); maker.show(move.clip, T); }
function stamps() {
  $('stamps').replaceChildren(...noteOf(move.id).stamps.map((s, i) => { const li = document.createElement('li'), a = document.createElement('button'), b = document.createElement('input'), c = document.createElement('button'); a.textContent = s.t.toFixed(2) + ' s'; a.title = 'Go to this moment'; a.onclick = () => { setPause(true); seek(s.t); }; b.value = s.text; b.placeholder = 'What is wrong here?'; b.setAttribute('aria-label', 'Note at ' + s.t.toFixed(2) + ' seconds'); b.oninput = () => { s.text = b.value; save(); }; c.textContent = 'Remove'; c.onclick = () => { noteOf(move.id).stamps.splice(i, 1); stamps(); save(); }; li.append(a, b, c); return li; }));
}
$('verdict').onclick = e => { const v = e.target.dataset.v; if (!v) return; const n = noteOf(move.id, 1); n.verdict = n.verdict === v ? '' : v; press('verdict', n.verdict); list(); save(); };
$('text').oninput = e => { noteOf(move.id, 1).text = e.target.value; save(); };
$('stamp').onclick = () => { setPause(true); noteOf(move.id, 1).stamps.push({ t: Math.min(T, total), text: '' }); stamps(); $('stamps').lastChild.querySelector('input').focus(); save(); };
$('copy').onclick = async () => { const t = allNotes(); if (!t) { $('saved').textContent = 'No notes yet'; return; } try { await navigator.clipboard.writeText(t); $('saved').textContent = 'Copied. Paste them to Claude.'; } catch { $('saved').textContent = 'Could not copy'; } };
const KNOBS = [['hold', 'Boost arms', [['sides', 'Arms by the sides'], ['right', 'Right fist forward'], ['left', 'Left fist forward'], ['both', 'Both fists forward']]], ['snap', 'Quickness', .5, 1.8], ['loose', 'Looseness', 0, 2], ['hover', 'Hover movement', 0, 2.5], ['lean', 'Lean when cruising', 0, 2.5], ['wind', 'Wind on the legs', 0, 3], ['arms', 'Arms out', 0, 2.5], ['sound', 'Sounds', 0, 2]];
function knobs() {
  const t = tune(); $('tune').innerHTML = KNOBS.filter(([k]) => k in t).map(([k, l, a, b]) => Array.isArray(a) ? `<label>${l}<select data-k="${k}">${a.map(([v, n]) => `<option value="${v}"${t[k] === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : `<label>${l}<span>${Math.round(t[k] * 100)}%</span><input type="range" data-k="${k}" min="${a}" max="${b}" step=".05" value="${t[k]}"></label>`).join('');
}
$('tune').oninput = e => { const k = e.target.dataset.k, v = e.target.tagName === 'SELECT' ? e.target.value : +e.target.value; (notes.tune[build.id] ||= {})[k] = v; if (e.target.previousElementSibling) e.target.previousElementSibling.textContent = Math.round(v * 100) + '%'; Object.assign(sim.fl.tune, tune()); save(); };
$('untune').onclick = () => { delete notes.tune[build.id]; Object.assign(sim.fl.tune, tune()); knobs(); save(); };
// linked to the game: Riptide's Tuning page writes the same notes.json, so what is changed there shows up here
let heard = '';
async function hear() { if ($('saved').textContent === 'Saving' || document.activeElement?.matches('#tune input,#tune select')) return; try { const n = await (await fetch('api/notes')).json(), j = JSON.stringify(n.tune || {}); if (heard && j !== heard && $('saved').textContent !== 'Saving' && j !== JSON.stringify(notes.tune)) { notes.tune = n.tune || {}; Object.assign(sim.fl.tune, tune()); knobs(); } heard = j; } catch {} }
$('who').innerHTML = PEOPLE.map(p => `<option value="${p.id}">${p.name}</option>`).join(''); $('time').innerHTML = Object.keys(TIMES).map(k => `<option value="${k}">${TIMES[k].name}</option>`).join('');
$('time').onchange = e => { world.setTime(e.target.value); keep.set('time', e.target.value); bloom.strength = e.target.value === 'night' ? .42 : .2; e.target.blur(); }; $('qual').onchange = e => { quality = e.target.value; keep.set('qual', quality); size(); e.target.blur(); };
async function wear(id) { const b = await loadBody(PEOPLE.find(p => p.id === id) || PEOPLE[0]); if (body) body.free(); body = b; scene.add(b.root); if (sim) { body.gw = sim.ground ? 1 : 0; for (const c of crowd.splice(0)) c.free(); if (move && (acted(move) || airOf(move))) open(move); else body.pose(build.solve, sim, 1); } }
$('who').onchange = async e => { e.target.blur(); await wear(e.target.value); keep.set('who', e.target.value); };
async function useBuild(b) { const u = `builds/${b.id}/`, [m, s] = await Promise.all([import(`./${u}motion.js`), import(`./${u}sim.js`)]); build = { ...b, solve: m.solve, TUNE: m.TUNE, ACTS: m.ACTS, Sim: s.Sim, Fight: s.Fight, Ride: s.Ride, Toss: s.Toss, Nab: s.Nab, Blow: s.Blow, Hoist: s.Hoist, Walk: s.Walk, Clip: s.Clip, Play: s.Play, SPEED: s.SPEED, kit: s, HARD: s.HARD, MOVES: s.MOVES }; }
$('build').onchange = async e => { const id = move.id; await useBuild(builds.find(b => b.id === e.target.value)); e.target.blur(); knobs(); open(moves().find(m => m.id === id) || moves()[0]); };

// ---- animations made here, by hand or by an agent: files in the app's clips folder ----
async function readClips() { try { clips = (await (await fetch('api/clips')).json()).filter(c => !build.kit.problems?.(c).length).map(made); } catch {} if (move?.clip && !maker.dirty) { const m = clips.find(m => m.id === move.id); if (m) move = m; else open(moves()[0]); } }
const maker = new Maker($('maker'), {
  kit: () => build.kit, now: () => T, seek: t => { setPause(true); seek(t); }, changed: c => { if (!clips.includes(move)) clips.unshift(move); move.clip = c; move.name = c.name; move.note = c.note || ''; $('ttl').textContent = c.name; total = Math.max(c.length, .1) * (c.loop ? 2 : 1) + (c.loop ? 0 : .4); ends = [total]; seek(Math.min(T, total)); },
  save: async c => { const r = await fetch('api/clips/' + c.id, { method: 'PUT', body: JSON.stringify(c) }); if (!r.ok) throw Error(await r.text()); const was = move; await readClips(); move = clips.find(m => m.clip.id === c.id) || was; list(); },
  remove: async c => { await fetch('api/clips/' + c.id, { method: 'DELETE' }); await readClips(); open(moves()[0]); }, check: c => build.kit.check(new build.Clip(c, body.rig), c.length * (c.loop ? 2 : 1)), cpp: c => build.kit.toCpp(c.id, c.name, build.kit.bake(new build.Clip(c, body.rig), c.length, 30, c.loop), c.loop) });
$('new').onclick = () => { if (!build.Clip) return; let n = 1; while (clips.some(c => c.clip.id === 'my-move-' + n)) n++; const c = { id: 'my-move-' + n, name: 'My move ' + n, note: '', length: 1.2, loop: false, plant: true, keys: [{ t: 0, pose: { ...build.kit.STAND } }, { t: .6, pose: { ...build.kit.STAND } }, { t: 1.2, pose: { ...build.kit.STAND } }] }; const m = made(c); clips.unshift(m); setPause(true); open(m); };

let builds = [];
try {
  builds = await (await fetch('api/builds')).json(); try { const n = await (await fetch('api/notes')).json(); notes.moves = n.moves || {}; notes.tune = n.tune || {}; } catch {}
  for (const b of builds) $('build').add(new Option(b.name, b.id)); const newest = builds[builds.length - 1]; $('build').value = newest.id;
  $('who').value = keep.get('who', PEOPLE[0].id); $('time').value = keep.get('time', 'sunset'); $('qual').value = quality; world.setTime($('time').value); bloom.strength = $('time').value === 'night' ? .42 : .2; press('rate', 1); press('view', view);
  await Promise.all([useBuild(newest), wear($('who').value)]); await readClips(); knobs(); size(); open(build.MOVES[0]); $('load').hidden = true; addEventListener('resize', size); setInterval(hear, 2000);
  let last = performance.now(); window.app = { three: { scene, cam, gl, comp, clean, THREE }, frame, open: id => open(moves().find(m => m.id === id)), get play() { return play; }, get move() { return move; }, get total() { return total; }, setPause, agentStep: (dt, o, i) => { if (play) playStep(dt, { x: 0, y: 0, lookX: 0, lookY: 0, up: 0, down: 0, ...o, agent: i }); stagePlay(dt); effects(dt); world.update(dt, body.root.position); camera(dt); sound.frame(dt, sim, false, 1, build.ACTS?.burst); }, step: (dt, i) => { if (play) playStep(dt, { x: 0, y: 0, lookX: 0, lookY: 0, up: 0, down: 0, ...i }); }, seek, setView, startFly, world, wear, size, input, get sim() { return sim; }, get T() { return T; }, get trip() { return trip; }, setQual: q => { quality = q; size(); }, manual: false };
  listen({ gl, comp, cam, canvas, open: id => open(moves().find(m => m.id === id)), seek, setPause, setView, startFly, size, frame, readClips, world, wear, moves, now, kit: () => build.kit, rig: () => body.rig, state: () => ({ move, T, total, paused, playing: !!play, mode: play?.mode, build, view, time: world.time, who: $('who').value }), viewAt: (az, el, d) => { setView('mine'); Object.assign(now, { az, el, d }); }, play: () => play });
  gl.setAnimationLoop(t => { const dt = clamp((t - last) / 1000, 0, .06); last = t; if (!window.app.manual) frame(dt); });
} catch (e) { console.error(e); $('load').textContent = 'Something went wrong while loading: ' + e.message; }
