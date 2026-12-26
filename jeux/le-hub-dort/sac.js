// Le sac à dos : une toile dépliée au sol, avec les vrais objets posés dessus. Scène à part, dessinée à la place de la pièce.
import * as THREE from 'three';
import { ITEMS } from './items.js';
// Place de chaque chose sur la toile : x, z (en mètres), taille du plus grand côté, angle. Le matériel identique fait un tas.
const PLACES = {
  scie: [-.665, -.235, .285, 1], marteau: [-.565, -.235, .25, 1], cle_plate: [-.475, -.235, .24, 1], cle_molette: [-.39, -.235, .21, 1], tournevis: [-.312, -.235, .19, 1], pinces: [-.238, -.235, .16, 1],
  burette: [-.63, .02, .135, 0], rabot: [-.44, .02, .18, 0], ruban: [-.27, .02, .085, 0],
  multimetre: [-.09, -.245, .2, 1], thermos: [.035, -.245, .23, 1], lampe: [.165, -.245, .18, 1], carnet: [.30, -.245, .19, 1], carte: [.46, -.245, .19, 0], baladeur: [.635, -.245, .15, 1],
  metre: [-.10, .008, .09, 0], ampoule: [.015, .008, .10, 1], montre: [.12, .008, .08, 1], briquet: [.225, .008, .085, 1],
  note: [.36, -.005, .13, .15], note2: [.405, .02, .13, -.12], note3: [.45, -.008, .13, .2], note4: [.495, .02, .13, -.08], note5: [.54, -.005, .13, .1], note6: [.585, .018, .13, -.14], note7: [.63, -.008, .13, .12], note8: [.675, .02, .13, -.06],
  pied: [-.565, -.235, .27, 1], pince: [-.665, -.235, .285, 1], // à la place du marteau et de la scie : il faut les avoir rangés pour les fabriquer
  bois: [-.505, .255, .38, 0], metal: [-.17, .255, .19, 0], verre: [.045, .255, .155, 0], platre: [.24, .255, .20, 0], peinture: [.415, .255, .13, 0], cable: [.60, .255, .19, 0],
};
const EPAIS = { bois: .016, metal: .02, verre: .008, cable: .03 }, GROUPE = (id) => ITEMS[id][2] === 'mat' ? ITEMS[id][3] : id;
export class Sac {
  constructor() {
    this.sc = new THREE.Scene(); this.sc.background = new THREE.Color(.004, .005, .005); this.cam = new THREE.PerspectiveCamera(36, 1, .05, 12); this.objets = []; this.t = 0; this.vise = null; this.souris = new THREE.Vector2(9, 9); this.ray = new THREE.Raycaster();
    const L = this.sun = new THREE.DirectionalLight(new THREE.Color(1, .95, .86), 3.1); L.position.set(-1.1, 1.9, -1.0); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -1.4, right: 1.4, top: 1.2, bottom: -1.2, near: .3, far: 4.5 }); L.shadow.bias = -.0004; L.shadow.normalBias = .003; L.shadow.radius = 2.2; this.sc.add(L, L.target, new THREE.HemisphereLight(0xdfeaf0, 0x6d6f62, .85));
    this.contour = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.75, 1.6), side: THREE.BackSide }); this.contour.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * uE;').replace('#include <common>', '#include <common>\nuniform float uE;'); s.uniforms.uE = this.uE = { value: .004 }; };
  }
  // toile : { geo, C, N } chargée une fois ; sol : image du sol de la pièce ; env : reflets de la pièce
  toile(geo, C, N) { this.mt = new THREE.MeshStandardMaterial({ map: C, normalMap: N, roughness: .9, color: new THREE.Color(.62, .66, .62) }); this.drap = new THREE.Mesh(geo, this.mt); this.drap.castShadow = this.drap.receiveShadow = true; this.sc.add(this.drap); }
  sol(C, N) { this.fond?.removeFromParent(); this.fond?.geometry.dispose(); this.fond?.material.dispose(); const g = new THREE.PlaneGeometry(4.2, 3.2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .04 + u.getX(i) * .88, .05 + u.getY(i) * .70); this.fond = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: C, roughness: .92, color: new THREE.Color(.42, .44, .43) })); this.fond.rotation.x = -Math.PI / 2; this.fond.position.y = -.002; this.fond.receiveShadow = true; this.sc.add(this.fond); }
  vide() { for (const o of this.objets) { o.g.removeFromParent(); o.g.traverse((m) => { if (m.isMesh && m.material !== this.contour) m.material.dispose(); }); } this.objets = []; this.vise = null; }
  // items : objets chargés de la pièce ; ids : ce qui est dans le sac
  remplit(items, ids, env) {
    this.vide(); this.mt.envMap = env; this.mt.envMapIntensity = .12; const tas = new Map(); for (const id of ids) { const g = GROUPE(id); tas.set(g, [...(tas.get(g) || []), id]); }
    for (const [cle, l] of tas) {
      const it = items.find((x) => x.id === l[0]) || items.find((x) => GROUPE(x.id) === cle) || (ITEMS[l[0]][2] === 'note' ? items.find((x) => ITEMS[x.id][2] === 'note') : null), pl = PLACES[cle]; if (!it || !pl) continue; const g = new THREE.Group(), corps = new THREE.Group(), q = this.pose(it), n = l.length, vus = Math.min(n, cle === 'peinture' || cle === 'platre' ? 1 : 5);
      const mats = it.g.children.map((m) => { const a = m.material, verre = !a.map; const M = new THREE.MeshStandardMaterial(verre ? { color: 0xa9c6ba, roughness: .1, transparent: true, opacity: .42 } : { map: a.map, normalMap: a.normalMap, roughnessMap: a.roughnessMap, metalnessMap: a.metalnessMap, metalness: 1, roughness: 1 }); M.envMap = env; M.envMapIntensity = verre ? .25 : .55; return M; });
      const box = new THREE.Box3(), m4 = new THREE.Matrix4().makeRotationFromQuaternion(q); for (const m of it.g.children) for (let i = 0, p = m.geometry.attributes.position, v = new THREE.Vector3(); i < p.count; i += Math.max(1, p.count / 900 | 0)) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m4)); const s = box.getSize(new THREE.Vector3()), k = pl[2] / Math.max(s.x, s.z), c = box.getCenter(new THREE.Vector3());
      const tour = pl[3] === 1 && s.x > s.z || pl[3] === 0 && s.z > s.x * 1.1 ? Math.PI / 2 : 0, libre = pl[3] !== 0 && pl[3] !== 1 ? pl[3] : 0;
      for (let i = 0; i < vus; i++) { const e = new THREE.Group(); it.g.children.forEach((m, j) => { const a = new THREE.Mesh(m.geometry, mats[j]), h = new THREE.Mesh(m.geometry, this.contour); a.castShadow = !!m.material.map; a.receiveShadow = true; h.visible = false; h.userData.contour = 1; e.add(a, h); }); e.quaternion.copy(q); const o = new THREE.Group(); e.position.set(-c.x, -box.min.y, -c.z); o.add(e); o.position.set(i * .012 * (i % 2 ? 1 : -1), i * (EPAIS[cle] || .02), i * (cle === 'bois' ? .055 : .016) - (vus - 1) * (cle === 'bois' ? .0275 : .008)); o.rotation.y = i * .05 * (i % 2 ? 1 : -1); o.scale.setScalar(k); corps.add(o); }
      corps.rotation.y = tour + libre; g.add(corps); g.y0 = ITEMS[l[0]][2] === 'note' ? .017 + ['note', 'note2', 'note3', 'note4', 'note5', 'note6', 'note7', 'note8'].indexOf(cle) * .0035 : .011; g.position.set(pl[0], g.y0, pl[1]); g.updateMatrixWorld(true); const b = new THREE.Box3(); corps.traverse((m) => { if (m.isMesh && !m.userData.contour) b.expandByObject(m); }); this.sc.add(g); this.objets.push({ cle, id: l[0], ids: l, n, g, corps, k, b: b.expandByScalar(.008), leve: 0 });
    }
  }
  // Couche l'objet : le côté le plus mince vers le haut, la bonne face visible.
  pose(it) { const s = it.bb.getSize(new THREE.Vector3()), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1); if (it.id.startsWith('verre')) return q.setFromAxisAngle(X, -Math.PI / 2 - .22); if (['burette', 'rabot', 'peinture', 'platre', 'lampe'].includes(it.id)) return q; if (it.but?.p.x > 2 && !it.but.dr && it.sorte === 'outil') return q.setFromAxisAngle(Z, -Math.PI / 2); if (s.y > s.x && s.y > s.z) q.setFromAxisAngle(X, -Math.PI / 2); return q; }
  taille(w, h) { this.cam.aspect = w / h; const d = Math.max(1.86, 3.06 / this.cam.aspect * 1.06); this.d = d; this.cam.updateProjectionMatrix(); }
  avance(dt) {
    this.t = Math.min(1, this.t + dt * 1.9); const e = 1 - (1 - this.t) ** 3; this.drap.scale.set(1, 1, 1); this.cam.position.set(0, this.d * (.80 + .20 * e), .10 + .30 * e); this.cam.lookAt(0, 0, -.07); this.cam.updateMatrixWorld();
    this.ray.setFromCamera(this.souris, this.cam); let v = null, best = 9; const p = new THREE.Vector3(); for (const o of this.objets) if (this.ray.ray.intersectBox(o.b, p)) { const c = o.b.getCenter(new THREE.Vector3()), r = this.ray.ray.at((c.y - this.ray.ray.origin.y) / this.ray.ray.direction.y, new THREE.Vector3()).distanceTo(c); if (r < best) { best = r; v = o; } }
    let bouge = this.t < 1; if (v !== this.vise) { this.vise = v; bouge = true; }
    this.objets.forEach((o, i) => { const but = o === v ? 1 : 0, a = o.leve; o.leve += (but - o.leve) * (1 - Math.exp(-dt * 14)); if (Math.abs(a - o.leve) > 1e-4) bouge = true; const s = Math.max(0, Math.min(1, this.t * 2.2 - .35 - i * .022)), ap = 1 - (1 - s) ** 3; o.g.position.y = o.g.y0 + o.leve * .035 + (1 - ap) * .10; o.g.scale.setScalar(Math.max(.001, ap)); o.corps.traverse((m) => { if (m.userData.contour) m.visible = o === v; }); }); if (v && this.uE) this.uE.value = .0021 / v.k;
    return bouge;
  }
  ecran(o, w, h) { const p = new THREE.Vector3(o.b.max.x - .01, .03, o.b.max.z - .01).project(this.cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; }
}
