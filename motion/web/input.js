// Keyboard, mouse and controller. On foot:
//   controller: left stick walks to jogs, hold A sprints, Y jumps, vaults and climbs, X hits, B crouches (at a run: rolls), LT aims, RT shoots
//   keyboard:   W A S D, hold Shift sprints, Z walks, Space jumps, vaults and climbs, left mouse button or J hits, C crouches or rolls, right button aims
// Flying uses Riptide's buttons:
//   controller: d-pad left takes off / lands, RT climbs, LT sinks, left stick click boosts, double-tap A as you fly boosts, and again goes faster,
//               right stick looks
//   keyboard:   F takes off / lands, Space climbs, Ctrl or C sinks, Shift boosts, E boosts and goes faster, mouse looks
export class Input {
  constructor(canvas) {
    this.keys = new Set(); this.hit = new Set(); this.look = [0, 0]; this.last = {}; this.pad = null; this.was = []; this.using = 'keys'; this.wheel = 0; this.drag = false; this.fly = false; this.mouse = 0; canvas.addEventListener('contextmenu', e => e.preventDefault());
    const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    addEventListener('keydown', e => {
      if (typing()) { if (e.code === 'Escape') document.activeElement.blur(); return; }
      if (e.code === 'F11' || e.code === 'F5') return;
      if (this.fly || /^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); this.using = 'keys';
      if (!e.repeat) { this.hit.add(e.code); this.tap(e.code); } this.keys.add(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('pointerdown', e => { document.activeElement?.blur?.(); const held = document.pointerLockElement === canvas || !this.fly; if (held) { this.mouse = e.buttons; if (e.button === 0) this.hit.add('click'); this.using = 'keys'; } if (this.fly) canvas.requestPointerLock?.()?.catch?.(() => {}); this.drag = true; canvas.setPointerCapture(e.pointerId); });
    addEventListener('mousedown', e => { if (document.pointerLockElement === canvas) { this.mouse = e.buttons; if (e.button === 0) this.hit.add('click'); } }); addEventListener('mouseup', e => { this.mouse = e.buttons; });
    canvas.addEventListener('pointermove', e => { if (this.drag || document.pointerLockElement === canvas) { this.look[0] += e.movementX; this.look[1] += e.movementY; } });
    canvas.addEventListener('pointerup', e => { this.drag = false; this.mouse = e.buttons; }); canvas.addEventListener('pointercancel', () => { this.drag = false; });
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.wheel += e.deltaY; }, { passive: false });
  }
  tap(id) { const n = performance.now(); if (n - (this.last[id] || -1e4) < 320) { this.hit.add('2x' + id); this.last[id] = -1e4; } else this.last[id] = n; }
  // once a frame
  read(dt) {
    const k = c => this.keys.has(c) ? 1 : 0, h = c => this.hit.has(c), o = {}; let P = null;
    for (const g of navigator.getGamepads?.() || []) if (g?.connected && g.axes.length >= 2) { if (!P || g.mapping === 'standard') P = g; }
    this.pad = P; const b = i => P?.buttons[i]?.value || 0, down = i => b(i) > .5, dead = (x, y) => { const l = Math.hypot(x, y); return l < .14 ? [0, 0] : [x / l * Math.min(1, (l - .14) / .82), y / l * Math.min(1, (l - .14) / .82)]; };
    if (P) for (let i = 0; i < 17; i++) { const d = down(i); if (d && !this.was[i]) { this.hit.add('p' + i); this.tap('p' + i); this.using = 'pad'; } this.was[i] = d; }
    const L = P ? dead(P.axes[0], P.axes[1]) : [0, 0], R = P && P.axes.length > 3 ? dead(P.axes[2], P.axes[3]) : [0, 0]; if (Math.hypot(...L, ...R) > .3) this.using = 'pad';
    o.x = Math.max(-1, Math.min(1, k('KeyD') - k('KeyA') + L[0])); o.y = Math.max(-1, Math.min(1, k('KeyW') - k('KeyS') - L[1]));
    o.up = Math.max(k('Space'), b(7)); o.down = Math.max(k('ControlLeft'), k('ControlRight'), k('KeyC'), b(6)); o.boost = !!(k('ShiftLeft') || k('ShiftRight') || down(10));
    const s = this.using === 'pad' ? 1 : 1; o.lookX = this.look[0] * .16 * s + (R[0] * Math.abs(R[0]) * 190 + (k('ArrowRight') - k('ArrowLeft')) * 110) * dt; o.lookY = this.look[1] * .13 + (R[1] * Math.abs(R[1]) * 130 + (k('ArrowDown') - k('ArrowUp')) * 80) * dt;
    o.faster = h('KeyE') || h('2xp0') || h('2xSpace'); o.toggle = h('KeyF') || h('p14');
    o.sprint = !!(k('ShiftLeft') || k('ShiftRight') || down(0)); o.slow = !!k('KeyZ'); o.jump = h('Space') || h('p3'); o.hits = h('click') || h('KeyJ') || h('p2'); o.holdHit = !!(this.mouse & 1 || k('KeyJ') || down(2)); o.duck = h('KeyC') || h('ControlLeft') || h('p1'); o.aim = !!(this.mouse & 2 || k('KeyQ') || b(6) > .4); o.fire = !!(this.mouse & 1 || k('KeyJ') || b(7) > .5); o.plane = h('KeyG') || (h('p3') && this.fly);
    o.hit = h; o.zoom = this.wheel * .001 + (this.fly ? 0 : (b(6) - b(7)) * dt * 1.4); o.dragging = this.drag; this.look = [0, 0]; this.wheel = 0; o.done = () => this.hit.clear(); return o;
  }
  buzz(strong, weak, ms) { this.using === 'pad' && this.pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); }
}
