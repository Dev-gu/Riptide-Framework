// Does cpp/rclip.h play an exported move the way the app does? Exports two moves, compiles them with g++ (or CXX), and compares.
//   node tests/rclip_test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Clip, bake, toCpp } from '../web/builds/3/sim.js';
import { BONES } from '../web/builds/3/clip.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rclip-'));
const read = id => JSON.parse(fs.readFileSync(path.join(root, 'web/clips', id + '.json'), 'utf8'));
const loop = { id: 'sway', name: 'Sway \\ "test"', length: 1.37, loop: true, keys: [{ t: 0, pose: { twist: -20, Rraise: 10 }, hips: [0, 0.97, 0] }, { t: 0.7, pose: { twist: 20, Rraise: 80 }, hips: [0.03, 0.95, 0] }, { t: 1.37, pose: { twist: -20, Rraise: 10 }, hips: [0, 0.97, 0] }] };
const times = [0, 0.011, 0.4, 0.77, 1.3, 1.36, 2.5, 4.2];
let worst = 0;
try {
  for (const clip of [read('wave'), loop]) {
    fs.writeFileSync(path.join(dir, 'clip.h'), toCpp(clip.id, clip.name, bake(new Clip(clip), clip.length, 60, clip.loop), clip.loop));
    fs.writeFileSync(path.join(dir, 'main.cpp'), `#include "clip.h"\n#include <cstdio>\n#include <initializer_list>\nint main() { for (float t : {${times.map(t => t.toFixed(3) + 'f').join(',')}}) { const rclip::Pose p = rclip::sample(clip_${clip.id}, t); std::printf("%d %f %f %f", p.done, p.hips.x, p.hips.y, p.hips.z); for (auto& q : p.bone) std::printf(" %f %f %f %f", q.x, q.y, q.z, q.w); std::puts(""); } std::printf("%f\\n", rclip::length(clip_${clip.id})); }\n`);
    execFileSync(process.env.CXX || 'g++', ['-std=c++17', '-Wall', '-Wextra', '-Werror', '-I', dir, '-I', path.join(root, 'cpp'), path.join(dir, 'main.cpp'), '-o', path.join(dir, 'main')], { stdio: 'inherit' });
    const lines = execFileSync(path.join(dir, 'main')).toString().trim().split('\n').map(l => l.split(' ').map(Number));
    times.forEach((t, i) => {
      const c = new Clip(clip), [done, ...n] = lines[i];
      c.pose(t);
      c.hips.forEach((v, k) => { worst = Math.max(worst, Math.abs(v - n[k])); });
      BONES.forEach((b, k) => { const q = c.bones[b], r = n.slice(3 + k * 4, 7 + k * 4), dot = Math.abs(q.reduce((s, v, j) => s + v * r[j], 0)); worst = Math.max(worst, 2 * Math.acos(Math.min(1, dot))); });
      if (!!done !== (!clip.loop && t >= clip.length)) throw Error(`${clip.id} at ${t}: done is ${done}`);
    });
    if (Math.abs(lines.at(-1)[0] - clip.length) > 0.001) throw Error(`${clip.id}: length ${lines.at(-1)[0]}, not ${clip.length}`);
  }
} finally { fs.rmSync(dir, { recursive: true }); }
if (worst > 0.012) { console.error(`worst difference ${worst}`); process.exit(1); }
console.log(`rclip.h plays the same as the app (worst difference ${worst.toFixed(4)} metres or radians)`);
