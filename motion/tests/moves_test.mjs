// Plays every move on foot and every sample clip without the app, and looks them over: joints a body can't do, feet that
// slide, limbs that jump. Then plays the free play for two minutes and looks for numbers that went wrong.
//   node tests/moves_test.mjs [id,id]
import fs from 'node:fs';
import { Clip, Play, Sim, check, problems } from '../web/builds/3/sim.js';
import { Walk, WALKS } from '../web/builds/3/walks.js';

const only = process.argv[2]?.split(','), dir = new URL('../web/clips/', import.meta.url);
let bad = 0;
const say = (id, r) => { if (!r.ok) bad++; console.log(`${r.ok ? 'ok  ' : 'BAD '} ${id}`); for (const p of r.problems) console.log(`       ${p.what}: ${p.worst} at ${p.at} s`); };
for (const m of WALKS) {
  if (only && !only.includes(m.id)) continue;
  const w = new Walk(m);
  while (w.t < 40 && !w.over) w.step();
  say(m.id, check(new Walk(m), w.t));
}
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const c = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')), wrong = problems(c);
  if (only && !only.includes(c.id)) continue;
  say(c.id, wrong.length ? { ok: false, problems: wrong.map(w => ({ what: w, worst: '', at: 0 })) } : check(new Clip(c), c.length * (c.loop ? 2 : 1)));
}
if (!only) {
  const p = new Play(undefined, { Sim }), seen = new Set();
  const run = (seconds, each) => {
    for (let i = 0; i < seconds * 60; i++) {
      each(i);
      p.events = [];
      seen.add(p.mode === 'foot' ? p.f.how : p.mode);
      if ([...p.f.hips, ...p.people.flatMap(q => q.body?.pos || q.man.hips)].some(v => !isFinite(v))) { console.log(`BAD  free play: not a number at ${p.t.toFixed(2)} s`); process.exit(1); }
    }
  };
  const go = (x, z, face = 0) => p.step(1 / 60, { move: [x, z], face });
  run(5, () => p.step());
  run(1.75, () => go(0, 5));
  p.leap();
  run(2, () => go(0, 5));                                   // over the low wall
  run(9, i => { if (i % 45 === 0) p.hit(); p.step(); });    // punches
  p.f.stand([8.5, 0, 2], 0);
  run(0.6, () => go(0, 2));
  p.leap();
  run(3, () => p.step());                                   // up the block
  run(1.6, () => go(0, -5, Math.PI));                       // and off it
  p.f.stand([-10, 0, -4], Math.PI);
  run(4, () => go(0, -1.5, Math.PI));                       // stairs
  p.fly();
  run(3, () => { p.sim.step(1 / 60, { jump: p.jump ? 1 : 0 }); p.jump = 0; p.flown(1 / 60); p.step(); });
  run(60, () => { if (p.mode === 'fly') { p.sim.step(1 / 60, { land: 1 }); p.flown(1 / 60); } p.step(); });
  if (p.mode !== 'foot') { bad++; console.log('BAD  free play: never landed'); } else console.log(`ok   free play (${[...seen].join(', ')})`);
}
process.exit(bad ? 1 : 0);
