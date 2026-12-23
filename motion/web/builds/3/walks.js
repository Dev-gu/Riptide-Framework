// The on-foot moves in the app: what the player does, second by second. No renderer in here.
import { Walker, RIG, SPEED as S } from './walk.js';
const D = Math.PI / 180;
// script: [until second, { go: [ahead, left] m/s from where he faces, face: deg, crouch, aim, pitch, do: what happens once at its start }]
export class Walk {
  constructor(move, rig = RIG) { this.move = move; this.f = new Walker(rig); this.foes = []; this.props = move.props || []; this.t = 0; this.n = -1; this.events = []; this.over = 0; }
  step(dt = 1 / 60) {
    const f = this.f, s = this.move.script; this.events = []; let n = 0; while (n < s.length - 1 && this.t >= s[n][0]) n++; const i = s[n][1]; this.t += dt;
    if (n !== this.n) { this.n = n; const d = i.do; if (d) typeof d === 'string' ? f[d]?.() : f[d[0]](...d.slice(1)); }
    if (i.fire && Math.floor(this.t / i.fire) !== Math.floor((this.t - dt) / i.fire)) f.shoot();
    const face = i.face === undefined ? undefined : i.face * D, y = i.world ?? (face ?? f.yaw), g = i.go || [0, 0], mv = [Math.sin(y) * g[0] + Math.cos(y) * g[1], Math.cos(y) * g[0] - Math.sin(y) * g[1]];
    f.tick(dt, { move: mv, face, crouch: i.crouch, aim: i.aim, pitch: i.pitch }); this.events = f.events;
    if (this.t >= s[s.length - 1][0] && !this.over) this.over = this.t; return this;
  }
}
const wall = (z, h, deep) => ({ at: [0, z], n: [0, -1], h, deep }), block = (z, h, deep, w = 2.6) => ({ x: 0, z: z + deep / 2, w, h, d: deep });
const W = (id, name, note, shot, script, more = {}) => ({ id, name, note, shot, walk: 1, script, ...more });
export const WALKS = [
  W('foot', 'On foot, all of it', 'From standing to a sprint and back, with a turn, a jump and a crouch. Every step is placed on the ground, nothing is a loop.', 'side', [[1.4, {}], [4, { go: [S.walk, 0], face: 0 }], [6.4, { go: [S.jog, 0], face: 0 }], [8.8, { go: [S.run, 0], face: 0 }], [11.4, { go: [S.sprint, 0], face: 0 }], [13.4, { go: [S.run, 0], face: 90 }], [13.5, { go: [S.run, 0], face: 90, do: 'jump' }], [15.4, { go: [S.run, 0], face: 90 }], [17, { face: 90 }], [20, { go: [S.crouch, 0], face: 90, crouch: 1 }], [21.4, { face: 90, crouch: 1 }], [23, { face: 90 }]]),
  W('idle', 'Standing', 'Breathing, shifting his weight, looking around.', 'three', [[10, {}]]),
  W('walk', 'Walk', 'Heel first, over the foot, off the toes. Arms and chest go against the hips.', 'side', [[.8, {}], [6, { go: [S.walk, 0], face: 0 }], [7.6, {}]]),
  W('jog', 'Jog', 'Lands under the body, elbows come up.', 'side', [[.8, {}], [5.4, { go: [S.jog, 0], face: 0 }], [7, {}]]),
  W('run', 'Run', 'Longer steps, heels up behind, a lean into it.', 'side', [[.8, {}], [5.4, { go: [S.run, 0], face: 0 }], [7.2, {}]]),
  W('sprint', 'Sprint', 'On the balls of the feet, arms driving, and a hard stop after.', 'side', [[.8, {}], [6, { go: [S.sprint, 0], face: 0 }], [8, {}]]),
  W('turns', 'Turning', 'On the spot in small steps, then round corners at a run.', 'three', [[.8, {}], [2.4, { face: 90 }], [4.2, { face: -60 }], [5.4, { go: [S.run, 0], face: -60 }], [6.6, { go: [S.run, 0], face: 30 }], [7.8, { go: [S.run, 0], face: 120 }], [9, { go: [S.run, 0], face: 210 }], [10.4, { face: 210 }]]),
  W('strafe', 'Sideways and backwards', 'Facing one way, going another.', 'front', [[.8, {}], [3, { go: [0, S.aim], face: 0 }], [5.4, { go: [0, -S.aim], face: 0 }], [6.4, { face: 0 }], [9, { go: [-S.aim, 0], face: 0 }], [10.2, { face: 0 }]]),
  W('sneak', 'Crouch and sneak', 'Down into the knees, then creeping on.', 'side', [[1, {}], [2.4, { crouch: 1 }], [6.4, { go: [S.crouch, 0], face: 0, crouch: 1 }], [7.6, { crouch: 1 }], [9, {}]]),
  W('jump', 'Jump', 'From standing: down, up, and the knees take the landing.', 'three', [[1, {}], [1.05, { do: 'jump' }], [3.4, {}]]),
  W('leap', 'Running jump', 'One leg leads, the arms go against it, and he runs on.', 'side', [[.6, {}], [2.4, { go: [S.run, 0], face: 0 }], [2.45, { go: [S.run, 0], face: 0, do: ['jump', 4.6] }], [4.8, { go: [S.run, 0], face: 0 }], [6.2, {}]]),
  W('drop', 'Falling and rolling', 'Off something high at a run: the arms look for balance, and he rolls out of the landing.', 'side', [[.4, {}], [1.6, { go: [S.run, 0], face: 0 }], [1.65, { go: [S.run, 0], face: 0, do: ['jump', 9.5] }], [5, { go: [S.run, 0], face: 0 }], [6.6, {}]]),
  W('thud', 'Hard landing', 'Straight down: deep into the knees, arms out, then up.', 'three', [[.8, {}], [.85, { do: ['jump', 9.6] }], [5.4, {}]]),
  W('roll', 'Dodge roll', 'Over the shoulder and straight back into the run.', 'side', [[.6, {}], [2, { go: [S.run, 0], face: 0 }], [2.05, { go: [S.run, 0], face: 0, do: 'roll' }], [4.4, { go: [S.run, 0], face: 0 }], [5.6, {}]]),
  W('vault', 'Vault', 'A hand on top, legs tucked over it, and on.', 'side', [[.5, {}], [1.6, { go: [S.run, 0], face: 0 }], [1.65, { go: [S.run, 0], face: 0, do: ['vault', wall(5.3, .95, .35)] }], [4.2, { go: [S.run, 0], face: 0 }], [5.6, {}]], { props: [block(5.3, .95, .35, 4)] }),
  W('climb', 'Climbing up', 'Jumps for the edge, pulls, a foot up, and stands.', 'side', [[.5, {}], [1.6, { go: [S.walk, 0], face: 0 }], [2, { face: 0 }], [2.05, { do: ['climb', wall(1.95, 2.15, 6)] }], [5.4, {}]], { props: [block(1.95, 2.15, 6, 5)] }),
  W('aim', 'Aiming and shooting', 'A pistol in both hands. The feet go their own way under it.', 'front', [[.8, {}], [2, { aim: 1, face: 0 }], [3.6, { aim: 1, face: 0, fire: .38 }], [5.8, { aim: 1, face: 0, go: [0, S.aim], fire: .5 }], [8, { aim: 1, face: 0, go: [S.aim, 0] }], [9, { aim: 1, face: 0, pitch: 25 }], [10.4, {}]]),
];
