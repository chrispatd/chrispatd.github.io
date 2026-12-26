// Everything on the desk except the laptop. Real models (GLB) for the gadgets, the cappuccino and the
// stationery, plus paper made here: sticky notes and a "tools" note in a handwriting font.
// Units are metres; the mat's top is at y = matTop.
import {
  BufferAttribute,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
  Box3,
  type Material,
  type Object3D,
  type Scene,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { bake } from './desk-bake';
import mouseUrl from '../assets/desk/models/mouse.glb?url';
import padUrl from '../assets/desk/models/dualsense.glb?url';
import budsUrl from '../assets/desk/models/airpods.glb?url';
import plantUrl from '../assets/desk/models/plant.glb?url';
import stationeryUrl from '../assets/desk/models/stationery.glb?url';
import notebookUrl from '../assets/desk/models/notebook.glb?url';
import handFont from '@fontsource/caveat/files/caveat-latin-600-normal.woff2?url';
import phoneUrl from '../assets/desk/models/iphone.glb?url';
import cupUrl from '../assets/desk/models/cappuccino.glb?url';

type Track = <T>(p: Promise<T>) => Promise<T>;

// Transparent decals (labels, grilles) must not cast: shadow maps ignore alpha, so they'd drop solid black shapes.
const shadows = (o: Object3D, cast = true) =>
  o.traverse((m) => {
    const mesh = m as Mesh;
    if (!mesh.isMesh) return;
    const see = ([] as Material[]).concat(mesh.material).some((x) => x.transparent);
    mesh.castShadow = cast && !see;
    mesh.receiveShadow = true;
  });

/** Scale so the largest horizontal side is `size` metres, then rest it on y = floor at (x, z). */
function seat(o: Object3D, size: number, x: number, z: number, floor: number, yaw = 0) {
  o.updateMatrixWorld(true);
  let b = new Box3().setFromObject(o);
  const s = b.getSize(new Vector3());
  o.scale.multiplyScalar(size / Math.max(s.x, s.z));
  const pivot = new Group();
  pivot.add(o);
  o.updateMatrixWorld(true);
  b = new Box3().setFromObject(o);
  const c = b.getCenter(new Vector3());
  o.position.sub(new Vector3(c.x, b.min.y, c.z));
  pivot.position.set(x, floor, z);
  pivot.rotation.y = yaw;
  return pivot;
}

export async function furnish(scene: Scene, matTop: number, track: Track) {
  const gltf = new GLTFLoader();
  const load = (url: string) => track(gltf.loadAsync(url)).then((g) => g.scene);
  const font = track(new FontFace('Desk Hand', `url(${handFont})`).load().then((f) => { document.fonts.add(f); return f; }).catch(() => null));
  const floor = 0; // desk surface (wood)

  // ---- gaming mouse: lies diagonally in its file; point its nose away from the viewer
  load(mouseUrl).then((m) => {
    m.rotation.y = -1.71;
    m.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      for (const mat of [].concat(mesh.material as never) as MeshStandardMaterial[]) {
        // the circuit boards inside lost their textures: make them read as PCB through the holes
        if (/board|znak/i.test(mat.name)) { mat.color = new Color('#0b3d2a'); mat.map = null; mat.needsUpdate = true; }
      }
    });
    const p = seat(m, 0.125, 0.265, 0.035, matTop, -0.14);
    shadows(p);
    scene.add(bake(p));
  });

  // ---- controller: modelled Z-up, face towards +Z; lay it on its back
  load(padUrl).then((m) => {
    m.rotation.x = -Math.PI / 2;
    const p = seat(m, 0.16, -0.29, 0.09, matTop, 0.32);
    shadows(p);
    scene.add(bake(p));
  });

  // ---- earbuds: case stands open; the buds come out of their display pose and lie next to it
  load(budsUrl).then((m) => {
    const budGroup = m.getObjectByName('lVrInKZTaqFTEIY');
    const left = m.getObjectByName('DprZyuuKYVGeqRc');
    const right = m.getObjectByName('RTZiZFLcZlxaClC');
    budGroup?.removeFromParent();
    // two black metallic inserts inside the lid read as a dark blob from above
    ['ovvBCJtLtXvnMKD', 'uuCwujPXJMVJOOM'].forEach((n) => m.getObjectByName(n)?.removeFromParent());
    // the USD export's alpha decals come through as opaque black patches here: drop them
    m.traverse((o) => {
      const mesh = o as Mesh;
      if (mesh.isMesh && ([] as Material[]).concat(mesh.material).some((x) => x.transparent)) mesh.visible = false;
    });
    const caseP = seat(m, 0.061, 0.215, -0.135, matTop, 0.5);
    shadows(caseP);
    scene.add(bake(caseP));
    [left, right].forEach((bud, i) => {
      if (!bud) return;
      const holder = new Group();
      holder.add(bud);
      bud.position.set(0, 0, 0);
      bud.rotation.set(Math.PI / 2, 0, i ? 0.4 : -0.3);
      const p = seat(holder, 0.03, 0.255 + i * 0.03, -0.185 + i * 0.01, matTop, 0.6 + i * 1.7);
      shadows(p);
      scene.add(bake(p));
    });
  });

  // ---- a small succulent in a terracotta pot, on the wood past the top-left corner of the mat
  load(plantUrl).then((m) => {
    const p = seat(m, 0.1, -0.485, -0.175, floor, 0.4);
    shadows(p);
    scene.add(bake(p));
  });

  // ---- open leather binder, top left
  load(notebookUrl).then((m) => {
    m.getObjectByName('binder_notebook_closed')?.removeFromParent();
    const p = seat(m, 0.25, -0.295, -0.11, matTop, -0.18);
    shadows(p);
    scene.add(bake(p));
  });

  // ---- phone lying face down: the model stands upright with its back towards +Z
  load(phoneUrl).then((m) => {
    m.rotation.x = -Math.PI / 2;
    const p = seat(m, 0.147, 0.222, 0.155, matTop, 0.14);
    shadows(p);
    scene.add(bake(p));
  });

  // ---- cappuccino on its saucer, top right
  load(cupUrl).then((m) => {
    const p = seat(m, 0.13, 0.36, -0.115, matTop, -0.6);
    shadows(p);
    scene.add(bake(p));
  });

  // ---- stationery: pencil cup on the wood, top right; a pen and a pencil loose on the mat
  load(stationeryUrl).then((m) => {
    const take = (name: string) => {
      const o = m.getObjectByName(name);
      if (!o) return null;
      o.removeFromParent();
      const g = new Group();
      g.add(o);
      o.position.set(0, 0, 0);
      return g;
    };
    const parts: [string, number, number, number, number, number][] = [
      // name, size, x, z, floor, yaw
      ['stationery_supplies_pencilcup', 0.075, 0.49, -0.16, floor, 0],
      ['stationery_supplies_pen_fancy', 0.13, -0.18, -0.145, matTop + 0.006, 1.2],
      ['stationery_supplies_pencil_new_a', 0.17, -0.1, 0.165, matTop, -0.25],
      ['stationery_supplies_eraser', 0.045, 0.37, 0.04, matTop, 0.6],
    ];
    for (const [name, size, x, z, f, yaw] of parts) {
      const g = take(name);
      if (!g) continue;
      const p = seat(g, size, x, z, f, yaw);
      shadows(p);
      scene.add(bake(p));
    }
  });

  // ---- procedural props (wait for the handwriting font so the notes render in it)
  await font;
  scene.add(note('#ffe27a', ['ship it ✓', 'then make', 'it fast'], 0.33, 0.15, matTop, -0.18));
  scene.add(note('#8be3f0', ['EXPLAIN', 'ANALYZE', 'first.'], -0.02, -0.175, matTop + 0.0001, 0.12));
  scene.add(note('#ffb3c7', ['coffee →', 'code →', 'deploy'], -0.39, 0.0, matTop, 0.2));
  scene.add(toolsNote(-0.3, -0.115, matTop + 0.0125, -0.18));
}

// ---------- paper: sticky notes and the tools note ----------
function paperCanvas(w: number, h: number, colour: string) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const k = c.getContext('2d')!;
  k.fillStyle = colour;
  k.fillRect(0, 0, w, h);
  // paper grain
  const img = k.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 14;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  k.putImageData(img, 0, 0);
  // the sticky strip is a touch darker
  k.fillStyle = 'rgba(0,0,0,0.05)';
  k.fillRect(0, 0, w, h * 0.16);
  return { c, k };
}

function note(colour: string, lines: string[], x: number, z: number, floor: number, yaw: number) {
  const { c, k } = paperCanvas(512, 512, colour);
  k.fillStyle = '#1c2742';
  k.font = '600 92px "Desk Hand", cursive';
  k.textBaseline = 'middle';
  lines.forEach((l, i) => k.fillText(l, 48, 170 + i * 110));
  const size = 0.076;
  const geo = new PlaneGeometry(size, size, 8, 8);
  // a slight curl at the free edge
  const pos = geo.attributes.position as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const v = pos.getY(i); // -size/2 (bottom) .. size/2 (top, sticky)
    const t = Math.max(0, (-v / size) + 0.1);
    pos.setZ(i, t * t * 0.006);
  }
  geo.computeVertexNormals();
  const m = new Mesh(geo, new MeshStandardMaterial({ map: tex(c), roughness: 0.85, side: DoubleSide }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, floor + 0.0004, z);
  m.rotation.z = yaw;
  m.receiveShadow = true;
  m.castShadow = true;
  return m;
}

function toolsNote(x: number, z: number, floor: number, yaw: number) {
  const W = 0.105, H = 0.14;
  const { c, k } = paperCanvas(560, 750, '#f4efe3');
  k.fillStyle = 'rgba(0,0,0,0)';
  k.strokeStyle = 'rgba(80,120,200,0.25)';
  for (let y = 130; y < 750; y += 52) { k.beginPath(); k.moveTo(0, y); k.lineTo(560, y); k.stroke(); }
  k.fillStyle = '#18233d';
  k.font = '600 78px "Desk Hand", cursive';
  k.fillText('stack', 36, 96);
  k.font = '600 44px "Desk Hand", cursive';
  const rows = ['backend — PHP, Laravel', 'frontend — TS, React, Vue', 'data — PostgreSQL, Redis', 'ops — Docker, Nginx, AWS S3', 'security — OWASP, WAF', '', 'today: ship ✓  test ✓'];
  rows.forEach((r, i) => k.fillText(r, 36, 176 + i * 52));
  const m = new Mesh(new PlaneGeometry(W, H), new MeshStandardMaterial({ map: tex(c), roughness: 0.9 }));
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = yaw + 0.05;
  m.position.set(x + 0.06, floor, z + 0.005);
  m.receiveShadow = true;
  return m;
}

// ---------- helpers ----------
function tex(c: HTMLCanvasElement) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
