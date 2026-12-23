// What an agent can ask of the open app. The program holds the agent's request, this page answers it. Everything an agent does
// here can also be seen on the screen, and nothing in here touches the game or any file outside the app's folder.
const D = Math.PI / 180, sleep = ms => new Promise(r => setTimeout(r, ms));
const VIEWS = { side: [90, 4, 3.6], otherside: [-90, 4, 3.6], front: [180, 4, 3.6], back: [0, 8, 3.6], three: [140, 9, 3.6], above: [30, 68, 4.2] };
export function listen(app) {
  const find = id => { const m = app.moves().find(m => m.id === id || m.id === 'clip:' + id); if (!m) throw Error(`There is no move "${id}". list_moves has them all.`); return m; };
  const group = m => m.clip ? 'made here' : m.walk ? 'on foot' : m.ride ? 'on a plane' : m.fight ? 'fighting' : 'flying';
  // a second copy that nobody sees, so that measuring never disturbs the picture
  const copy = m => { const K = app.kit(), r = app.rig(); if (m.clip) return new K.Clip(m.clip, r); if (m.walk) return new K.Walk(m, r); if (m.fight) return new K.Fight(m, r); if (m.ride) { const g = new K.Ride(m, r); g.f = g; return g; } return null; };
  const lengthOf = m => { const g = copy(m); if (!g) return null; while (!g.over && g.t < 62) g.step(1 / 60); return +g.t.toFixed(2); };
  const checked = id => { const m = find(id), g = copy(m); if (!g || m.ride) throw Error('The checks are for moves on the ground: on foot, fighting, and moves made here. Look at flying and plane moves with look.'); return app.kit().check(g, m.clip ? m.clip.length * (m.clip.loop ? 2 : 1) : lengthOf(m)); };
  // when nobody says when: the start, the end, and the four moments furthest from standing, kept apart from each other
  const telling = (m, total) => {
    const g = copy(m), even = [0, .2, .4, .6, .8, 1].map(x => x * total * .98); if (!g || m.ride) return even; const far = [], first = structuredClone(g.f.bones);
    while (g.t < total * .98) { g.step(1 / 60); let d = 0; for (const n in first) { const q = g.f.bones[n]; if (q && !/Fingers|Thumb/.test(n)) d += 1 - Math.abs(q.reduce((a, v, i) => a + v * first[n][i], 0)); } far.push([g.t, d]); }
    const out = [0, total * .98], gap = total / 14; for (const [t, d] of far.sort((a, b) => b[1] - a[1])) { if (out.length === 6) break; if (d > .01 && out.every(o => Math.abs(o - t) > gap)) out.push(t); } return out.length === 6 ? out.sort((a, b) => a - b) : even;
  };
  async function picture({ id, times, views, who, width = 360 }) {
    const s = app.state(), was = { id: s.move.id, T: s.T, paused: s.paused, now: { ...app.now } }; if (s.playing && id) throw Error('Somebody is playing right now. Leave id out to see what is on the screen, or stop free play first.');
    const dpr = app.gl.getPixelRatio(), W = Math.max(160, Math.min(640, width)), H = Math.round(W * 1.12), out = document.createElement('canvas'), g = out.getContext('2d'); window.app.manual = true;
    try {
      if (!id) { out.width = 960; out.height = Math.round(960 * innerHeight / innerWidth); app.frame(0); g.drawImage(app.canvas, 0, 0, out.width, out.height); return out.toDataURL('image/jpeg', .82); }
      find(id); app.open(find(id).id); const total = app.state().total; views = (views?.length ? views : ['side', 'front']).slice(0, 4); times = (times?.length ? times : telling(find(id), total)).slice(0, 12).map(t => Math.max(0, Math.min(total, +t)));
      if (times.length * views.length > 24) throw Error('At most 24 pictures at once: fewer times or fewer views.'); out.width = W * times.length; out.height = H * views.length; if (out.width > 4320) throw Error('That sheet is too wide: a smaller width or fewer times.');
      document.body.classList.add('clean', 'sheet'); app.gl.setPixelRatio(1); app.gl.setSize(W, H, false); app.comp.setPixelRatio(1); app.comp.setSize(W, H); app.cam.aspect = W / H; app.cam.clearViewOffset(); app.cam.updateProjectionMatrix();
      for (let x = 0; x < times.length; x++) { app.setPause(true); app.seek(times[x]); for (let y = 0; y < views.length; y++) { const v = VIEWS[views[y]]; if (!v) throw Error('views: ' + Object.keys(VIEWS).join(', ')); app.viewAt(v[0] - 0, v[1], v[2]); app.frame(0); g.drawImage(app.canvas, x * W, y * H); g.font = '500 15px Outfit,sans-serif'; g.fillStyle = '#000a'; g.fillRect(x * W, y * H, 132, 24); g.fillStyle = '#fff'; g.fillText(`${times[x].toFixed(2)} s  ${views[y]}`, x * W + 8, y * H + 17); } }
      return out.toDataURL('image/jpeg', .84);
    } finally { document.body.classList.remove('clean', 'sheet'); app.gl.setPixelRatio(dpr); app.size(); if (id) { app.open(was.id); app.seek(was.T); app.setPause(was.paused); app.setView(s.view === 'mine' ? 'mine' : s.view); Object.assign(app.now, was.now); } window.app.manual = false; }
  }
  const DO = {
    motion_status() { const s = app.state(), p = app.play(); return { app: 'Riptide Motion', move: s.move.id, name: s.move.name, seconds: +s.T.toFixed(2), of: +s.total.toFixed(2), paused: s.paused, playing_by_hand: s.playing, ...(p ? { mode: p.mode, at: p.f.hips.map(v => +v.toFixed(2)) } : {}), character: s.who, time_of_day: s.time, version: s.build.name }; },
    list_moves() { return app.moves().map(m => ({ id: m.id, name: m.name, group: group(m), note: m.note })); },
    play_move({ id, at = 0, pause = false, view, speed }) { const m = find(id); app.open(m.id); if (at) app.seek(at); app.setPause(!!pause); if (view) app.setView(view); if (speed) document.querySelector(`#rate [data-v="${speed}"]`)?.click(); return { playing: m.id, seconds: +app.state().total.toFixed(2) }; },
    async look(a) { return { image: await picture(a) }; },
    body_at({ id, time = 0 }) {
      const m = find(id), g = copy(m); if (!g) throw Error('Flying moves are drawn by the game rules, not placed on the ground: use look for them.'); for (let i = 0; i < Math.round(time * 60); i++) g.step(1 / 60); const f = g.f, b = f.bones, R = app.rig(), base = f.base || 0, K = app.kit(), at = {}, put = (n, p) => { at[n] = p.map((v, i) => +((v + f.hips[i] + (i === 1 ? base : 0)).toFixed(3))); }, { Q, V } = K;
      const chest = V.add(Q.rot(b.Pelvis, R.spine0), V.add(Q.rot(b.Spine0, R.spine1), Q.rot(b.Spine1, R.spine2))); put('hips', [0, 0, 0]); put('chest', chest); put('head', V.add(chest, Q.rot(b.Head, [0, .35, .03])));
      for (const s of ['L', 'R']) { const n = s === 'L' ? 'left ' : 'right ', x = s === 'L' ? 1 : -1, M = v => [v[0] * x, v[1], v[2]], knee = V.add(Q.rot(b.Pelvis, M(R.hip)), Q.rot(b[s + '_Thigh'], [0, -R.thigh, 0])), an = V.add(knee, Q.rot(b[s + '_Calf'], [0, -R.calf, 0])), sh = V.add(V.add(chest, Q.rot(b.Spine2, M(R.clav))), Q.rot(b[s + '_Clavicle'], M(R.upper))), el = V.add(sh, Q.rot(b[s + '_UpperArm'], [x * R.arm, 0, 0])), wr = V.add(el, Q.rot(b[s + '_Forearm'], [x * R.fore, 0, 0])); put(n + 'shoulder', sh); put(n + 'elbow', el); put(n + 'wrist', wr); put(n + 'knuckles', V.add(wr, Q.rot(b[s + '_Hand'], [x * R.fist, 0, 0]))); put(n + 'knee', knee); put(n + 'ankle', an); put(n + 'ball', V.add(an, Q.rot(b[s + '_Foot'], M(R.ball)))); }
      return { id: m.id, time, axes: 'metres: x to his left at the start, y up from the ground, z forward', at };
    },
    check_move({ id }) { return checked(id); },
    async clips_changed({ id }) { await app.readClips(); if (id) { app.open('clip:' + id); app.setPause(false); } return { ok: true }; },
    preview_check({ clip }) { const K = app.kit(), p = K.problems(clip); return { problems: p, ...(p.length ? {} : { check: K.check(new K.Clip(clip, app.rig()), clip.length * (clip.loop ? 2 : 1)) }) }; },
    export_clip({ id, fps = 30, format = 'cpp' }) { const m = find(id), K = app.kit(), g = copy(m); if (!g) throw Error('Flying moves are not exported.'); const b = K.bake(g, m.clip ? m.clip.length : Math.min(12, lengthOf(m)), [20, 30, 60].includes(+fps) ? +fps : 30, !!m.clip?.loop), name = m.id.replace(/^clip:/, ''); return format === 'json' ? { id: name, name: m.name, loop: !!m.clip?.loop, ...b } : { file: 'clip_' + name.replace(/[^a-z0-9]/g, '_') + '.h', text: K.toCpp(name, m.name, b, !!m.clip?.loop) }; },
    async free_play({ steps }) { // a list of things to do, one after the other, while it is on the screen
      if (!app.state().playing) app.startFly(); const p = app.play(); if (!p) throw Error('This animation version has no free play.'); const S = app.kit().SPEED, log = [];
      for (const s of (steps || []).slice(0, 40)) {
        const secs = Math.max(0, Math.min(20, +s.seconds || .5)), a = (+s.heading || 0) * D, v = S[s.pace] || 0; let once = s.do; const n = Math.round(secs * 60); window.app.manual = true;
        for (let i = 0; i < n; i++) { const o = { x: 0, y: 0 }; if (i % 2 === 0) app.frame(0); if (once) { if (once === 'jump') p.leap(); if (once === 'hit') p.hit(a); if (once === 'roll') p.f.roll(); if (once === 'shoot') p.shoot(0); if (once === 'fly' || once === 'land') o.toggle = true; if (once === 'plane') o.plane = true; if (once === 'letgo') p.letGo(); if (once !== 'shoot' || p.f.aiming < .8) once = once === 'shoot' ? once : null; else once = null; }
          if (p.mode === 'fly') { o.y = v ? 1 : 0; o.boost = s.pace === 'sprint'; o.up = s.up || 0; o.face = a; } window.app.agentStep(1 / 60, o, { move: [Math.sin(a) * v, Math.cos(a) * v], face: v || s.heading !== undefined ? a : undefined, crouch: !!s.crouch, aim: !!s.aim }); await sleep(12); }
        window.app.manual = false; log.push({ did: s, now: { mode: p.mode, how: p.f.how, at: (p.mode === 'foot' ? [p.f.hips[0], p.f.base + p.f.hips[1], p.f.hips[2]] : p.sim?.pos || p.f.hips).map(v => +v.toFixed(2)) } }); }
      return { log };
    },
    stop_play() { if (app.state().playing) app.open(app.state().move.id); return DO.motion_status(); },
    async set_scene({ time, character }) { if (time) { const t = document.getElementById('time'); if (![...t.options].some(o => o.value === time)) throw Error('time: ' + [...t.options].map(o => o.value).join(', ')); t.value = time; t.dispatchEvent(new Event('change')); } if (character) { const w = document.getElementById('who'); if (![...w.options].some(o => o.value === character)) throw Error('character: ' + [...w.options].map(o => o.value).join(', ')); await app.wear(character); w.value = character; } return DO.motion_status(); },
  };
  (async () => { for (;;) {
    let job; try { const r = await fetch('api/agent/next'); if (r.status === 204) continue; if (!r.ok) throw 0; job = await r.json(); } catch { await sleep(1500); continue; }
    let answer; try { if (!Object.hasOwn(DO, job.name)) throw Error('The app does not know ' + job.name); answer = { ok: true, value: await DO[job.name](job.arguments || {}) }; } catch (e) { answer = { ok: false, error: String(e?.message || e) }; }
    try { await fetch('api/agent/done?id=' + job.id, { method: 'POST', body: JSON.stringify(answer) }); } catch {}
  } })();
}
