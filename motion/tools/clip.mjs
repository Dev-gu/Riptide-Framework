#!/usr/bin/env node
// Checks and exports moves without opening the app. Needs Node 18 or newer, nothing else.
//   node clip.mjs check  wave.json [more.json ...]
//   node clip.mjs cpp    wave.json [fps] > clip_wave.h
//   node clip.mjs json   wave.json [fps] > wave-baked.json
//   node clip.mjs poses  wave.json 0.5        every bone at that moment
import fs from 'node:fs';
import { Clip, problems, bake, toCpp, check } from '../web/builds/3/sim.js';

const [what, ...rest] = process.argv.slice(2);
if (!['check', 'cpp', 'json', 'poses'].includes(what) || !rest.length) {
  console.error('check <clip.json ...> | cpp <clip.json> [fps] | json <clip.json> [fps] | poses <clip.json> <seconds>');
  process.exit(2);
}
function read(file) {
  let clip, wrong;
  try { clip = JSON.parse(fs.readFileSync(file, 'utf8')); wrong = problems(clip); } catch (e) { wrong = [e.message]; }
  if (wrong.length) { console.error(`${file}: not a clip\n  ${wrong.join('\n  ')}`); return null; }
  return clip;
}
if (what === 'check') {
  let bad = 0;
  for (const file of rest) {
    const clip = read(file);
    if (!clip) { bad++; continue; }
    const found = check(new Clip(clip), clip.length * (clip.loop ? 2 : 1));
    const list = Array.isArray(found) ? found : found.problems || [];
    console.log(`${file}: ${list.length ? '\n  ' + list.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join('\n  ') : 'ok'}`);
    if (list.length) bad++;
  }
  process.exit(bad ? 1 : 0);
}
const clip = read(rest[0]);
if (!clip) process.exit(1);
if (what === 'poses') {
  const c = new Clip(clip), t = Number(rest[1] || 0);
  c.pose(t);
  console.log(JSON.stringify({ t, hips: c.hips, bones: c.bones }, null, 1));
} else {
  const fps = [20, 30, 60].includes(+rest[1]) ? +rest[1] : 30, baked = bake(new Clip(clip), clip.length, fps, !!clip.loop);
  console.log(what === 'cpp' ? toCpp(clip.id, clip.name, baked, !!clip.loop) : JSON.stringify({ id: clip.id, name: clip.name, loop: !!clip.loop, ...baked }));
}
