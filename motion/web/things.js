// The plain things a move needs around it: boxes to go over, and a simple pistol made of blocks.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const D = Math.PI / 180;
export class Things {
  constructor(scene) {
    this.scene = scene; this.boxes = []; this.mat = ['#b9ab94', '#8f9a9c', '#a88b72', '#9aa38c'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .92 })); this.unit = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); this.lines = new THREE.EdgesGeometry(this.unit); this.line = new THREE.LineBasicMaterial({ color: '#4b4a45', transparent: true, opacity: .55 });
    const b = (w, h, d, x, y, z, a = 0) => new THREE.BoxGeometry(w, h, d).rotateX(a).translate(x, y, z); // points along +z, held at the grip
    this.gun = new THREE.Mesh(mergeGeometries([b(.026, .032, .19, 0, .062, .062), b(.022, .02, .15, 0, .04, .05), b(.026, .1, .042, 0, -.005, -.012, .22), b(.006, .012, .03, 0, .018, .035), b(.004, .012, .006, 0, .083, .145)]), new THREE.MeshStandardMaterial({ color: '#1c1e21', roughness: .42, metalness: .65 })); this.gun.castShadow = true; this.gun.visible = false;
    this.flash = new THREE.PointLight('#ffc070', 0, 7); scene.add(this.gun, this.flash);
  }
  // list: [{ x, z, w, d, h }]
  lay(list = []) {
    list.forEach((p, i) => { let m = this.boxes[i]; if (!m) { m = this.boxes[i] = new THREE.Mesh(this.unit, this.mat[i % 4]); m.castShadow = m.receiveShadow = true; m.add(new THREE.LineSegments(this.lines, this.line)); this.scene.add(m); } m.visible = true; m.position.set(p.x, 0, p.z); m.scale.set(p.w, p.h, p.d); });
    for (let i = list.length; i < this.boxes.length; i++) this.boxes[i].visible = false;
  }
  // in his right hand while he aims. body: on the skeleton, f: the Walker
  hold(body, f, dt = 0) {
    this.flash.intensity *= Math.exp(-40 * dt); const w = f?.aiming || 0; this.gun.visible = w > .25; if (!this.gun.visible) { this.flash.intensity = 0; return; }
    const h = body.bone.R_Hand.getWorldPosition(new THREE.Vector3()), k = f.kickback || 0, pitch = -(f.in?.pitch || 0) * D - k * .16, t = new THREE.Euler(pitch + (1 - w) * 1.1, f.yaw, 0, 'YXZ'); this.gun.rotation.copy(t); this.gun.scale.setScalar(Math.min(1, w * 1.6)); this.gun.position.copy(h).add(new THREE.Vector3(0, .012, .085).applyEuler(t));
  }
  shot() { this.flash.position.copy(this.gun.position).add(new THREE.Vector3(0, .06, .3).applyEuler(this.gun.rotation)); this.flash.intensity = 26; }
}
