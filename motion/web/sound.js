// The flight's sounds, by the same rules as in the game (flightsound.cpp): wind that grows with the speed, the roar of a
// boost, and the take-off, whoosh and landings. The recordings are the game's too (sounds/, where they come from: SOURCES.txt).
const ramp = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const TAKES = { wind: 0, rush: 0, takeoff: 0, whoosh: 3, land: 3, step: 2, punch: 4, wall: 2, car: 3, crash: 2, clap: 2, glass: 3, blast: 2 }; // 0: only one
const NAMES = Object.entries(TAKES).flatMap(([n, k]) => k ? Array.from({ length: k }, (_, i) => n + (i + 1)) : [n]);
export class Sound {
  constructor() { this.volume = 1; this.vol = [0, 0]; this.rate = [1, 1]; this.last = null; this.took = {}; const go = () => this.start(); for (const e of ['pointerdown', 'keydown', 'gamepadconnected']) addEventListener(e, go); }
  async start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const c = this.ctx = new AudioContext(); this.out = c.createGain(); this.out.connect(c.destination); this.clips = {}; this.back = 0; this.playing = 0;
      await Promise.all(NAMES.map(async n => { this.clips[n] = await c.decodeAudioData(await (await fetch(`sounds/${n}.wav`)).arrayBuffer()); }));
      this.loops = ['wind', 'rush'].map(n => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.clips[n]; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.out); s.start(); return { s, g }; });
    } catch (e) { console.warn('No sound: ' + e.message); }
  }
  // one of a sound's takes, never the same twice in a row
  take(n) { const k = TAKES[n]; if (!k) return n; let i = 1 + Math.floor(Math.random() * k); if (i === this.took[n]) i = i % k + 1; this.took[n] = i; return n + i; }
  play(name, volume, rate = 1) { if (!this.loops || volume <= .01 || !this.volume) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.clips[this.take(name)]; s.playbackRate.value = rate; if (this.playing >= 8) return; g.gain.value = Math.min(volume, 1) / (1 + .6 * this.playing); this.playing++; s.onended = () => this.playing--; this.back = 1; s.connect(g).connect(this.out); s.start(); }
  shot() { // no recording: a short crack of noise with a low thump under it
    if (!this.ctx || !this.volume || !this.loops) return; const c = this.ctx, t = c.currentTime; if (!this.noise) { const b = this.noise = c.createBuffer(1, c.sampleRate * .25, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / c.sampleRate * 26); }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.playbackRate.value = .9 + Math.random() * .15; f.type = 'lowpass'; f.frequency.setValueAtTime(7000, t); f.frequency.exponentialRampToValueAtTime(500, t + .18); g.gain.value = .55; s.connect(f).connect(g).connect(this.out); s.start();
  }
  // every picture. still: paused, or the clip is being dragged
  frame(dt, sim, still, slow, burst) {
    const f = sim.fl, was = this.last; this.last = { sim, act: f.act, hard: f.hard };
    if (was && was.sim === sim && !still) {
      if (burst && f.act === burst && was.act !== burst) this.play('whoosh', 1, .95 * slow);
      if (f.hard > .35 && was.hard <= .35) this.play('whoosh', .6, .8 * slow);
    }
    if (!this.loops) return;
    this.back *= Math.exp(-1.8 * dt); const V = this.volume; // room so that everything at once never crackles (flightsound.cpp has the same)
    this.out.gain.setTargetAtTime(.62 * (V <= 1 ? V : 1 + (V - 1) * .4), this.ctx.currentTime, .02);
    const v = Math.hypot(...sim.vel), air = sim.ground || still ? 0 : 1, tight = Math.min(1, Math.abs(sim.turn) / 135), k = 1 - Math.exp(-(still ? 25 : 6) * dt);
    const vol = [air * (.10 + .60 * ramp(3, 45, v)) * (1 - .35 * ramp(60, 160, v)), air * (.85 * ramp(26, 130, v) + .2 * tight * ramp(26, 60, v))];
    const rate = [.75 + .6 * ramp(5, 120, v) + .1 * tight, .85 + .45 * ramp(40, 165, v) + .08 * tight];
    this.loops.forEach((l, i) => { this.vol[i] += (vol[i] - this.vol[i]) * k; this.rate[i] += (rate[i] - this.rate[i]) * k; l.g.gain.setTargetAtTime(this.vol[i] * (1 - .45 * this.back), this.ctx.currentTime, .03); l.s.playbackRate.setTargetAtTime(this.rate[i] * slow, this.ctx.currentTime, .03); });
  }
  blow(m, car) { // what it hits, never twice quite the same (strike.cpp has the same)
    const rate = .95 + Math.random() * .1;
    if (m === 'smash') this.play('land', 1, rate + .02); else if (m === 'clap') this.play('clap', 1); else if (car) this.play('car', .95, rate); else this.play('punch', 1, rate);
  }
  ride(e, r) { // on a plane
    const rate = .95 + Math.random() * .1; if (e === 'lock') this.play('whoosh', 1, .95); else if (e === 'caught') this.play('car', .8, .8); else if (e === 'hit') { this.play('car', .8, rate); this.play('glass', .9, rate); } else if (e === 'blast') this.play('blast', 1, 1); else if (e === 'crash') { this.play('crash', 1); this.play('blast', .8, .8); } else if (e === 'off') this.play('whoosh', .8, 1.1);
  }
  air(e, r) { // grabbing, throwing, bursting through (tosses.js, nabs.js, blows.js)
    const rate = .95 + Math.random() * .1; if (e === 'lock') this.play('whoosh', 1, .95); else if (e === 'caught') this.play('car', .9, .75); else if (e === 'swing') this.play('whoosh', .7, .7); else if (e === 'thrown') this.play('whoosh', 1, .8); else if (e === 'land') { this.play('land', .75, 1.1); } else if (e === 'grab') this.play('step', .8, .8); else if (e === 'step') this.play('step', .5, .7); else if (e === 'off') this.play('takeoff', .9);
    else if (e === 'hit') { if (r.nab) { this.play('punch', 1, .85); this.play('glass', .25, .5); } else { this.play('car', 1, r.blow.how === 'ram' ? rate : .7); this.play(r.blow.how === 'ram' ? 'glass' : 'land', 1, rate); } }
  }
  hit(sim) { const k = Math.min(1, sim.impact / 34); if (sim.push) this.play('takeoff', .6); else if (sim.slam ?? sim.impact > 16) this.play('land', .55 + .45 * k, 1.12 - .15 * k); else this.play('step', .1 + .5 * k); }
}
