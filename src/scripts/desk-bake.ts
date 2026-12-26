// Draw-call reduction for the desk: a loaded model is dozens of small meshes, and each one costs a draw
// call in the main pass and another in the shadow pass. Static parts never move relative to each other,
// so bake() merges every visible mesh under `root` that shares a material (and the same set of vertex
// attributes) into one mesh in root's space. Hidden meshes and meshes with hidden materials are dropped.
import { BufferAttribute, Matrix4, Mesh, type BufferGeometry, type Material, type Object3D } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Quantized glTF attributes (int16, normalized) can't hold transformed values: expand them to float32.
function toFloat(g: BufferGeometry) {
  for (const name of Object.keys(g.attributes)) {
    const a = g.getAttribute(name);
    const plain = a instanceof BufferAttribute && a.array instanceof Float32Array && !a.normalized;
    if (plain) continue;
    const n = a.itemSize;
    const out = new Float32Array(a.count * n);
    const get = [a.getX, a.getY, a.getZ, a.getW];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out[i * n + k] = get[k].call(a, i);
    g.setAttribute(name, new BufferAttribute(out, n));
  }
}

const shown = (o: Object3D, root: Object3D) => {
  for (let p: Object3D | null = o; p && p !== root; p = p.parent) if (!p.visible) return false;
  return true;
};

export function bake<T extends Object3D>(root: T): T {
  root.updateMatrixWorld(true);
  const toRoot = new Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map<string, { material: Material; cast: boolean; parts: BufferGeometry[]; meshes: Mesh[] }>();
  const meshes: Mesh[] = [];
  root.traverse((o) => { if ((o as Mesh).isMesh) meshes.push(o as Mesh); });
  for (const mesh of meshes) {
    if (Array.isArray(mesh.material) || (mesh as any).isInstancedMesh || (mesh as any).isSkinnedMesh) continue;
    const material = mesh.material as Material;
    if (!shown(mesh, root) || !material.visible) { mesh.removeFromParent(); continue; }
    const m = new Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld);
    if (m.determinant() < 0) continue; // mirrored: winding would flip, leave it alone
    const g = mesh.geometry.clone();
    toFloat(g);
    g.applyMatrix4(m);
    for (const k of Object.keys(g.morphAttributes)) delete g.morphAttributes[k];
    const key = [material.uuid, mesh.castShadow, g.index ? 'i' : 'n', ...Object.keys(g.attributes).sort()].join('|');
    let grp = groups.get(key);
    if (!grp) groups.set(key, (grp = { material, cast: mesh.castShadow, parts: [], meshes: [] }));
    grp.parts.push(g);
    grp.meshes.push(mesh);
  }
  for (const { material, cast, parts, meshes: from } of groups.values()) {
    const merged = parts.length > 1 ? mergeGeometries(parts) : parts[0];
    if (!merged) continue; // incompatible attributes: keep the originals
    from.forEach((m) => m.removeFromParent());
    const out = new Mesh(merged, material);
    out.castShadow = cast;
    out.receiveShadow = true;
    root.add(out);
  }
  return root;
}
