// Puts motion.js's turns onto a character's skeleton, the way Riptide does it in the game: every bone gets a turn
// from a T-pose, and bones whose rest pose isn't a T-pose (arms hanging at an angle) are lined up with it first.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const PEOPLE = [
  { id: 'Male_Adult_09', name: 'Street clothes', tex: 'm017', hair: true }, { id: 'Male_Adult_18', name: 'Grey hoodie', tex: 'm023' },
  { id: 'Female_Adult_05', name: 'Pink vest', tex: 'f005', hair: true }, { id: 'Female_Adult_01', name: 'Pink shirt', tex: 'f001', hair: true },
];
const SEG = [['Pelvis', 'Hips', 'Pelvis'], ['Spine0', 'Spine', 'Spine'], ['Spine1', 'Spine1', 'Spine1'], ['Spine2', 'Spine2', 'Spine2'], ['Neck0', 'Neck', 'Neck'], ['Head', 'Head', 'Head']];
for (const [s, n] of [['L', 'Left'], ['R', 'Right']]) for (const [k, m, b] of [['Clavicle', 'Shoulder', 'Clavicle'], ['UpperArm', 'Arm', 'UpperArm'], ['Forearm', 'ForeArm', 'Forearm'], ['Hand', 'Hand', 'Hand'], ['Thigh', 'UpLeg', 'Thigh'], ['Calf', 'Leg', 'Calf'], ['Foot', 'Foot', 'Foot'], ['Toe0', 'ToeBase', 'Toe0']]) SEG.push([s + '_' + k, n + m, s + '_' + b]);
const v = new THREE.Vector3(), q1 = new THREE.Quaternion(), D = Math.PI / 180;

export async function loadBody(who) {
  const g = await new GLTFLoader().loadAsync('chars/' + who.id + '.glb'), obj = g.scene, by = {}, tl = new THREE.TextureLoader();
  obj.traverse(o => {
    by[o.name.replace(/^mixamorig:?/, '').replace(/^Bip01_/, '')] ??= o;
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
      if (who.tex) o.material = [].concat(o.material).map(m => {
        const part = m.name.split('_')[1], t = (f, srgb) => { const x = tl.load(`chars/${who.tex}_${f}`); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x; };
        if (part === 'opacity') return new THREE.MeshStandardMaterial({ map: t('opacity.webp', 1), alphaTest: .35, side: THREE.DoubleSide, roughness: .7 });
        return new THREE.MeshPhysicalMaterial({ map: t(part + '_color.jpg', 1), normalMap: t(part + '_normal.jpg'), roughnessMap: t(part + '_rough.jpg'), roughness: 1, sheen: .25, sheenRoughness: .6, sheenColor: new THREE.Color('#ffd9c4') });
      })[0];
    }
  });
  const root = new THREE.Group(), hold = new THREE.Group(); root.add(hold); hold.add(obj); obj.updateMatrixWorld(true);
  const bone = {}; for (const [k, m, b] of SEG) bone[k] = by[m] || by[b];
  const P = o => o.getWorldPosition(new THREE.Vector3());
  const size = P(bone.Head).distanceTo(P(bone.L_Foot)); if (size > 20) hold.scale.setScalar(.01); hold.updateMatrixWorld(true);
  const l = P(bone.L_UpperArm).sub(P(bone.R_UpperArm)); hold.rotation.y = Math.atan2(l.z, l.x); hold.updateMatrixWorld(true);
  const order = [], walk = o => { order.push(o); o.children.forEach(c => c.isBone && walk(c)); }; walk(bone.Pelvis);
  const drive = new Map(), fixOf = new Map(), W = o => o.getWorldQuaternion(new THREE.Quaternion());
  const set = (o, get, fix) => { if (o) { drive.set(o, { get, rest: (fix || new THREE.Quaternion()).clone().multiply(W(o)) }); fixOf.set(o, fix || new THREE.Quaternion()); } };
  const line = (o, c, d) => new THREE.Quaternion().setFromUnitVectors(P(c).sub(P(o)).normalize(), d.clone().normalize());
  for (const k of ['Pelvis', 'Spine0', 'Spine1', 'Spine2', 'Neck0', 'Head']) set(bone[k], j => j[k]);
  for (const s of ['L', 'R']) {
    const x = new THREE.Vector3(s === 'L' ? 1 : -1, 0, 0), dn = new THREE.Vector3(0, -1, 0), B = k => bone[s + '_' + k];
    set(B('Clavicle'), j => j[s + '_Clavicle']); set(B('UpperArm'), j => j[s + '_UpperArm'], line(B('UpperArm'), B('Forearm'), x));
    const ff = line(B('Forearm'), B('Hand'), x); set(B('Forearm'), j => j[s + '_Forearm'], ff); { const kn = by[(s === 'L' ? 'Left' : 'Right') + 'HandMiddle1'] || by[s + '_Finger2']; set(B('Hand'), j => j[s + '_Hand'], kn ? line(B('Hand'), kn, x) : ff); } // the hand itself is in line with the forearm, not only its joint
    set(B('Thigh'), j => j[s + '_Thigh'], line(B('Thigh'), B('Calf'), dn)); set(B('Calf'), j => j[s + '_Calf'], line(B('Calf'), B('Foot'), dn)); set(B('Foot'), j => j[s + '_Foot']); set(B('Toe0'), j => j[s + '_Toe0']);
    const N = s === 'L' ? 'Left' : 'Right';
    ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].forEach((f, i) => {
      const seg = [0, 1, 2].map(k => by[N + 'Hand' + f + (k + 1)] || by[s + '_Finger' + i + (k || '')]); if (seg.some(b => !b)) return;
      const d = i ? x : new THREE.Vector3(x.x * .7, 0, .7); let last = ff;
      seg.forEach((o, k) => { if (k < 2) last = line(o, seg[k + 1], d); set(o, i ? j => j[s + '_Fingers'][k] : j => j[s + '_Thumb'][k], last); });
    });
  }
  let floor = 1e9; const box = new THREE.Box3().setFromObject(obj, true); floor = box.min.y;
  const pts = []; for (const s of ['L', 'R']) { pts.push([bone[s + '_Foot'], P(bone[s + '_Foot']).y - floor], [bone[s + '_Toe0'], P(bone[s + '_Toe0']).y - floor], [bone[s + '_Calf'], .065]); }
  const hp = P(bone.Pelvis), h = hp.y - floor; hold.position.sub(hp); hold.updateMatrixWorld(true);
  const top = bone.Pelvis.parent.getWorldQuaternion(new THREE.Quaternion()), wq = new Map(order.map(o => [o, new THREE.Quaternion()]));
  const body = { root, h, bone, gw: 1, name: who.id };
  // where the joints sit, for moves that plant feet and land fists (fight.js), as if he stood in a T-pose
  const rel = (a, b, fix) => { const d = P(bone[b]).sub(P(bone[a])); return (fix ? d.applyQuaternion(fixOf.get(bone[fix])) : d).toArray(); }, hipL = rel('Pelvis', 'L_Thigh'), ball = rel('L_Foot', 'L_Toe0'), knuckle = by.LeftHandMiddle1 || by.L_Finger2;
  body.rig = { h, ankle: P(bone.L_Foot).y + h, ball, hip: hipL, thigh: P(bone.L_Thigh).distanceTo(P(bone.L_Calf)), calf: P(bone.L_Calf).distanceTo(P(bone.L_Foot)), spine0: rel('Pelvis', 'Spine0'), spine1: rel('Spine0', 'Spine1'), spine2: rel('Spine1', 'Spine2'),
    clav: rel('Spine2', 'L_Clavicle'), upper: rel('L_Clavicle', 'L_UpperArm'), arm: P(bone.L_UpperArm).distanceTo(P(bone.L_Forearm)), fore: P(bone.L_Forearm).distanceTo(P(bone.L_Hand)), fist: knuckle ? P(bone.L_Hand).distanceTo(P(knuckle)) + .015 : .1 };
  // bones as they are in the world, and where the hips are
  body.place = (j, hips) => {
    root.position.set(...hips); root.quaternion.identity(); root.updateMatrixWorld(true); const t0 = bone.Pelvis.parent.getWorldQuaternion(new THREE.Quaternion());
    for (const o of order) { const pw = wq.get(o.parent) || t0, d = drive.get(o), w = wq.get(o); if (d) { const t = d.get(j); w.set(t[0], t[1], t[2], t[3]).multiply(d.rest); o.quaternion.copy(q1.copy(pw).invert().multiply(w)); } else w.copy(pw).multiply(o.quaternion); }
    root.updateMatrixWorld(true);
  };
  body.pose = (solve, sim, dt) => {
    const j = solve(sim.fl.x);
    for (const o of order) {
      const pw = wq.get(o.parent) || top, d = drive.get(o), w = wq.get(o);
      if (d) { const t = d.get(j); w.set(t[0], t[1], t[2], t[3]).multiply(d.rest); o.quaternion.copy(q1.copy(pw).invert().multiply(w)); } else w.copy(pw).multiply(o.quaternion);
    }
    const L = sim.fl.lean;
    root.quaternion.setFromAxisAngle(v.set(0, 1, 0), sim.yaw).multiply(q1.setFromAxisAngle(v.set(0, 0, 1), -L.bank * D)).multiply(q1.setFromAxisAngle(v.set(1, 0, 0), L.tilt * D));
    root.position.set(0, 0, 0); root.updateMatrixWorld(true);
    let low = 9; for (const [o, c] of pts) low = Math.min(low, o.getWorldPosition(v).y - c);
    body.gw += ((sim.ground ? 1 : 0) - body.gw) * (1 - Math.exp(-(sim.ground ? 30 : 7) * dt));
    const up = h * (1 - body.gw) - low * body.gw;
    root.position.set(sim.pos[0], Math.max(sim.pos[1] + up + (sim.fl.bob || 0) * (1 - body.gw), sim.ground ? -9 : -low), sim.pos[2]); root.updateMatrixWorld(true);
  };
  // One way of moving hands over to another: keep how he looks now, and let go of it over a moment.
  body.snap = () => ({ p: root.position.clone(), q: root.quaternion.clone(), b: order.map(o => o.quaternion.clone()) });
  body.blend = (was, u) => { const k = 1 - u * u * (3 - 2 * u); if (!was.d) was.d = was.p.clone().sub(root.position); root.position.addScaledVector(was.d, k); root.quaternion.slerp(was.q, k); order.forEach((o, i) => o.quaternion.slerp(was.b[i], k)); root.updateMatrixWorld(true); };
  // where the eyes are, by the head as it is now (about 7 cm up and 9 ahead of the joint)
  const headFix = fixOf.get(bone.Head).clone().multiply(new THREE.Quaternion()), restHead = drive.get(bone.Head).rest.clone().invert(), eyeL = by.LeftEye || by.Eye_L, eyeR = by.RightEye || by.Eye_R; void headFix;
  body.eyes = o => { const q = o.getWorldQuaternion(new THREE.Quaternion()).multiply(restHead), p = P(o); return [.031, -.031].map((x, i) => { const e = [eyeL, eyeR][i]; return e ? P(e).add(new THREE.Vector3(0, 0, .012).applyQuaternion(q)) : new THREE.Vector3(x, .075, .1).applyQuaternion(q).add(p); }); };
  body.free = () => { root.removeFromParent(); obj.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { for (const k of ['map', 'normalMap', 'roughnessMap']) m[k]?.dispose(); m.dispose(); } } }); };
  return body;
}
