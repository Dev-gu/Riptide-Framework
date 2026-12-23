// The animation maker: moments in time, each with the turns of the joints. What it saves is the same small JSON file an agent
// writes (docs/clips.md), so both can work on one move.
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const k in o) k.startsWith('on') ? e.addEventListener(k.slice(2), o[k]) : k in e ? e[k] = o[k] : e.setAttribute(k, o[k]); e.append(...kids); return e; };
const ARM = { raise: 'Raise', swing: 'To the side', spread: 'Away from the body', elbow: 'Elbow', elbowOut: 'Elbow out', palm: 'Turn the forearm', wrist: 'Wrist', fist: 'Fist', shrug: 'Shoulder up', reach: 'Shoulder forward' }, LEG = { hip: 'Thigh', out: 'Out to the side', knee: 'Knee', kneeOut: 'Knee out', point: 'Point the toes', flat: 'Keep the sole level' };
const side = (s, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [s + k, v]));
const PARTS = { 'Where the hips are': null, 'Hips and chest': { pelvisPitch: 'Hips tip forward', pelvisYaw: 'Hips turn', pelvisRoll: 'Hips tip sideways', bend: 'Bend forward', side: 'Bend sideways', twist: 'Twist the chest' }, 'Head': { headPitch: 'Nod', headYaw: 'Turn', headRoll: 'Tilt' }, 'Left arm': side('L', ARM), 'Right arm': side('R', ARM), 'Left leg': side('L', LEG), 'Right leg': side('R', LEG) };
export class Maker {
  constructor(box, app) { this.box = box; this.app = app; this.part = 'Right arm'; this.clip = null; }
  show(clip) { if (this.clip === clip && clip) return; this.clip = clip || null; this.box.hidden = !clip; if (clip) { this.at = 0; this.found = ''; this.dirty = false; this.draw(); } }
  key() { return this.clip.keys[this.at]; }
  change(soft) { this.dirty = true; this.app.changed(this.clip); if (soft) { this.save.textContent = 'Save'; return; } this.draw(); }
  go(i) { this.at = i; this.app.seek(this.key().t); this.draw(); }
  value(n) { const c = this.clip, k = this.key(); return k.pose[n] ?? this.app.kit().STAND[n] ?? 0; }
  draw() {
    const c = this.clip, k = this.key(), kit = this.app.kit(), say = (t, bad) => { this.found = t; this.bad = bad; this.draw(); };
    const text = (label, get, set, more = {}) => el('label', {}, label, el('input', { value: get, oninput: e => set(e.target.value), ...more }));
    const tick = (label, on, set) => el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: on, onchange: e => { set(e.target.checked); this.change(); } }), label);
    const slide = (label, min, max, step, v, set, help) => { const out = el('output', {}, String(+(+v).toFixed(2))); return el('label', {}, label, out, el('input', { type: 'range', min, max, step, value: v, oninput: e => { out.textContent = e.target.value; set(+e.target.value); this.change(true); this.app.seek(k.t); } }), ...(help ? [el('small', {}, help)] : [])); };
    const joints = this.part === 'Where the hips are' ? [['Left and right', 0, -3, 3], ['Height, 1 is standing', 1, .1, 3], ['Forward', 2, -6, 6]].map(([l, i, a, b]) => slide(l, a, b, .01, k.hips?.[i] ?? (i === 1 ? 1 : 0), v => { for (const q of c.keys) q.hips ||= [0, 1, 0]; k.hips[i] = v; })) : Object.entries(PARTS[this.part]).map(([n, l]) => { const [a, b] = kit.limitOf(n); return slide(l, a, b, b <= 1 ? .05 : 1, this.value(n), v => { k.pose[n] = v; }); });
    this.save = el('button', { className: this.dirty ? 'main' : '', onclick: async () => { const p = kit.problems(c); if (p.length) return say(p.slice(0, 4).join('. '), 1); try { await this.app.save(c); this.dirty = false; say('Saved.'); } catch (e) { say('Not saved: ' + e.message, 1); } } }, this.dirty ? 'Save' : 'Saved'); this.save.style.marginTop = 0; this.save.style.minHeight = '36px';
    this.box.replaceChildren(
      text('Name', c.name, v => { c.name = v; this.change(true); }, { maxLength: 60 }),
      slide('Length in seconds', .2, 12, .05, c.length, v => { c.length = Math.max(v, c.keys[c.keys.length - 1].t); }), tick('Goes round and round', !!c.loop, v => c.loop = v), tick('Feet stay on their spots', c.plant !== false, v => c.plant = v),
      el('h3', {}, 'Moments'), el('div', { className: 'moments' }, ...c.keys.map((q, i) => el('button', { 'aria-pressed': String(i === this.at), onclick: () => this.go(i) }, q.t.toFixed(2) + ' s'))),
      el('div', { className: 'two' }, el('button', { title: 'At the place where the slider below the picture is', onclick: () => this.add() }, 'Add one here'), el('button', { disabled: c.keys.length < 2, onclick: () => { c.keys.splice(this.at, 1); this.at = Math.max(0, this.at - 1); this.change(); this.go(this.at); } }, 'Remove')),
      el('label', {}, 'Body part ', el('select', { onchange: e => { this.part = e.target.value; this.draw(); } }, ...Object.keys(PARTS).map(p => el('option', { value: p, selected: p === this.part }, p)))), el('div', { className: 'joints' }, ...joints),
      el('div', { className: 'two' }, this.save, el('button', { onclick: () => { const r = this.app.check(c); say(r.ok ? 'Nothing wrong found.' : r.problems.slice(0, 5).map(p => `${p.what} (${p.worst}) at ${p.at} s`).join('. '), !r.ok); } }, 'Check it')),
      el('div', { className: 'two' }, el('button', { onclick: async () => { try { await navigator.clipboard.writeText(this.app.cpp(c)); say('Copied as C++. See rclip.h in the framework for playing it in a mod.'); } catch { say('Could not copy', 1); } } }, 'Copy for a mod'), el('button', { onclick: () => { if (this.sure) return this.app.remove(c); this.sure = 1; setTimeout(() => { this.sure = 0; }, 3000); say('Press Delete again to delete it.', 1); } }, 'Delete')),
      el('p', { className: this.bad ? 'found' : '', role: 'status' }, this.found || ''));
  }
  add() { // a moment where the slider is, with the pose he has there
    const c = this.clip, t = Math.min(c.length, +(this.app.now() % (c.loop ? c.length : 1e9)).toFixed(2)); if (c.keys.some(k => Math.abs(k.t - t) < .02)) { this.found = 'There is already a moment here. Drag the slider below the picture first.'; return this.draw(); }
    const kit = this.app.kit(), play = new kit.Clip(c); play.pose(t); const names = new Set(c.keys.flatMap(k => Object.keys(k.pose))), pose = {}; kit.NAMES.forEach((n, i) => { if (names.has(n)) pose[n] = +play.raw(t, i).toFixed(2); }); const k = { t, pose }; if (c.keys.some(q => q.hips)) k.hips = [0, 1, 2].map(i => +play.rawHips(t, i).toFixed(3)); c.keys.push(k); c.keys.sort((a, b) => a.t - b.t); this.at = c.keys.indexOf(k); this.change(); this.go(this.at);
  }
}
