// The desk intro (DeskScene.astro): a laptop on a desk mat with a gaming mouse, a game controller and
// an earbuds case. Scrolling opens the lid, the camera swings round to face the screen and dives into
// it; the screen shows the real hero, so the hand-off to the page underneath is a cross-fade.
//
// The laptop and most props are glTF models (credits in src/assets/desk/SOURCE.txt); the desk and mat
// use Poly Haven photo textures. This module is loaded on demand, only when the intro actually runs.
import {
  ACESFilmicToneMapping,
  Box3,
  CanvasTexture,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  WebGLRenderer,
  type Material,
  type Texture,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import woodDiff from '../assets/desk/wood-diff.webp?url';
import woodNor from '../assets/desk/wood-nor.webp?url';
import woodRough from '../assets/desk/wood-rough.webp?url';
import matDiff from '../assets/desk/mat-diff.webp?url';
import matNor from '../assets/desk/mat-nor.webp?url';
import matRough from '../assets/desk/mat-rough.webp?url';
import screenDark from '../assets/desk/screen-dark.webp?url';
import screenLight from '../assets/desk/screen-light.webp?url';
import macbookUrl from '../assets/desk/models/macbook.glb?url';
import { furnish } from './desk-props';
import { bake } from './desk-bake';

export type Icon = { name: string; path: string; hex: string };
export type DeskOptions = {
  section: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  hint: HTMLElement | null;
  icons: Icon[];
  onReady: () => void;
  onProgress?: (share: number) => void;
  onEnd: () => void;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const span = (a: number, b: number, v: number) => ease(clamp((v - a) / (b - a)));

export function startDesk(o: DeskOptions) {
  const root = document.documentElement;
  const narrow = matchMedia('(max-width: 767px)').matches;
  // render-loop state, declared first: texture callbacks and resize can mark the frame dirty early
  let goal = 0, s = 0, last = performance.now(), raf = 0, visible = true, dirty = true, ended = false;
  let total = 0, done = 0;

  // ---------- renderer ----------
  // Retina screens are dense enough without MSAA, which would multiply the fill cost
  const dense = (devicePixelRatio || 1) >= 1.5;
  const renderer = new WebGLRenderer({ canvas: o.canvas, antialias: !dense, powerPreference: 'high-performance' });
  // pixel ratio starts high and steps down if frames run slow (see `adapt` in the render loop)
  let dpr = Math.min(devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !narrow;
  renderer.shadowMap.type = PCFShadowMap;
  // the shadows only change while something moves (the lid, or a prop arriving): re-render them only then
  renderer.shadowMap.autoUpdate = false;
  let shadowAngle = NaN;

  const scene = new Scene();
  scene.background = new Color('#050b1a');
  scene.fog = new Fog('#050b1a', 2.2, 5);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new PerspectiveCamera(32, 1, 0.01, 10);

  // ---------- lights ----------
  scene.add(new HemisphereLight('#c9d8ff', '#0a1430', 0.45));
  const sun = new DirectionalLight('#fff4e6', 2.2);
  sun.position.set(-0.6, 1.4, 0.5);
  sun.castShadow = !narrow;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -0.8, right: 0.8, top: 0.55, bottom: -0.55, near: 0.3, far: 3 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  scene.add(sun);
  const rim = new DirectionalLight('#5b8cff', 0.8);
  rim.position.set(0.8, 0.5, -0.9);
  scene.add(rim);

  // ---------- textures ----------
  let pending = 0;
  const loader = new TextureLoader();
  const tex = (url: string, repeat: [number, number], color = false) => {
    pending++;
    const t = loader.load(url, () => { pending--; check(); }, undefined, () => { pending--; check(); });
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...repeat);
    t.anisotropy = 8;
    if (color) t.colorSpace = SRGBColorSpace;
    return t;
  };
  let readyFired = false;
  const check = () => {
    if (!readyFired && pending === 0) {
      readyFired = true;
      o.onReady();
      dirty = true;
    }
  };

  // ---------- desk + mat ----------
  const desk = new Mesh(
    new PlaneGeometry(6, 6),
    new MeshStandardMaterial({ map: tex(woodDiff, [4.5, 4.5], true), normalMap: tex(woodNor, [4.5, 4.5]), roughnessMap: tex(woodRough, [4.5, 4.5]), color: '#9aa3b8' }),
  );
  desk.rotation.x = -Math.PI / 2;
  desk.receiveShadow = true;
  scene.add(desk);

  const MAT_T = 0.003;
  const mat = new Mesh(
    new RoundedBoxGeometry(0.86, MAT_T, 0.44, 2, 0.0015),
    new MeshStandardMaterial({ map: tex(matDiff, [2.6, 1.35], true), normalMap: tex(matNor, [2.6, 1.35]), roughnessMap: tex(matRough, [2.6, 1.35]), color: '#7d93e0' }),
  );
  mat.position.y = MAT_T / 2;
  mat.receiveShadow = true;
  scene.add(mat);

  // ---------- laptop: MacBook Pro 14" model; the lid gets a hinge pivot so it can close ----------
  const laptop = new Group();
  laptop.position.set(0, MAT_T, -0.01);
  scene.add(laptop);
  const lid = new Group(); // pivot on the hinge line; rotation.x = CLOSED shuts it
  const CLOSED = 1.92; // the model ships open at about 110 degrees
  const SHELL = new Set(['zNRfbdNyoCOxSDD', 'HdeQgqDhVRltuvQ', 'XvtJEVWVvyDeJRR', 'WiyOPYJEeiHNVjF', 'xEcnbqMzoZoLkIZ']);
  let screen: Mesh | null = null;
  let SW = 0.3, SH = 0.196;
  const screenMat = new MeshBasicMaterial({ toneMapped: false });
  const screens: Record<string, Texture> = {};
  const pickScreen = () => {
    const theme = root.dataset.theme === 'light' ? 'light' : 'dark';
    screens[theme] ??= (() => {
      pending++;
      const t = loader.load(theme === 'light' ? screenLight : screenDark, () => { pending--; check(); dirty = true; }, undefined, () => { pending--; check(); });
      t.colorSpace = SRGBColorSpace;
      t.flipY = false; // glTF UVs
      t.anisotropy = 8;
      return t;
    })();
    screenMat.map = screens[theme];
    screenMat.needsUpdate = true;
    dirty = true;
  };
  pickScreen();
  new MutationObserver(pickScreen).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  // ---------- everything else on the desk (src/scripts/desk-props.ts) ----------
  const track = <T,>(p: Promise<T>) => {
    pending++;
    total++;
    return p.finally(() => { pending--; done++; o.onProgress?.(done / total); check(); dirty = true; shadowAngle = NaN; });
  };

  track(new GLTFLoader().loadAsync(macbookUrl)).then((g) => {
    const m = g.scene;
    m.position.y = 0.0094; // the model's feet sit 9.4 mm below its origin
    laptop.add(m);
    m.updateMatrixWorld(true);
    const lidPart = m.getObjectByName('RcexTyyhpuJYATQ_61');
    const glow = m.getObjectByName('Object_107') as Mesh | undefined;
    if (!lidPart || !glow) throw new Error('macbook: lid or screen not found');
    // hinge: just behind the base's back edge, level with its top
    lid.position.set(0, 0.001 + 0.0094, -0.11);
    laptop.add(lid);
    lid.rotation.x = 0; // the render loop may already have turned the empty pivot
    lid.updateMatrixWorld(true);
    lid.attach(lidPart);
    m.traverse((x) => {
      const mesh = x as Mesh;
      if (!mesh.isMesh) return;
      const mats = ([] as Material[]).concat(mesh.material);
      mesh.castShadow = !mats.some((q) => q.transparent);
      mesh.receiveShadow = true;
      mats.forEach((q) => {
        // the tinted glass over the panel would dim the page screenshot
        if (q.name === 'KtCwfhzYtafEPLg') q.visible = false;
        // anodised shell: its roughness map is near-mirror, so the room light's straight edge reflected as a
        // diagonal "crease" across the closed lid. A uniform satin finish reads flat, like the real thing.
        if (SHELL.has(q.name)) {
          const a = q as MeshStandardMaterial;
          a.roughnessMap = a.metalnessMap = null;
          a.roughness = 0.5;
          a.metalness = 0.85;
          a.needsUpdate = true;
        }
      });
    });
    lidPart.traverse((x) => { (x as Mesh).isMesh && ((x as Mesh).castShadow = true); });
    // the polished logo on the lid: on its own it mirrors the dark room and reads black
    const logo = lid.getObjectByName('Object_100') as Mesh | undefined;
    if (logo) logo.material = new MeshStandardMaterial({ color: '#d4d7dd', metalness: 1, roughness: 0.22, envMapIntensity: 1.6 });
    // the panel shows the real hero instead of the wallpaper
    glow.material = screenMat;
    screen = glow;
    const sb = new Box3().setFromObject(glow, true).getSize(new Vector3());
    SW = sb.x;
    SH = Math.hypot(sb.y, sb.z);
    // merge the base and the lid into a handful of meshes each (src/scripts/desk-bake.ts)
    bake(m);
    bake(lid);
    screen = lid.children.find((c) => (c as Mesh).material === screenMat) as Mesh;

    // stickers on the back of the lid, laid out while it is shut
    lid.rotation.x = CLOSED;
    lid.updateMatrixWorld(true);
    const lb = new Box3().setFromObject(lid, true);
    const lw = lb.max.x - lb.min.x, ld = lb.max.z - lb.min.z;
    const stickerCanvas = document.createElement('canvas');
    stickerCanvas.width = 1024;
    stickerCanvas.height = Math.round((1024 * ld) / lw);
    drawStickers(stickerCanvas, o.icons);
    const stickerTex = new CanvasTexture(stickerCanvas);
    stickerTex.colorSpace = SRGBColorSpace;
    stickerTex.anisotropy = 8;
    const stickers = new Mesh(new PlaneGeometry(lw * 0.94, ld * 0.92), new MeshStandardMaterial({ map: stickerTex, transparent: true, alphaTest: 0.02, roughness: 0.45, metalness: 0 }));
    stickers.rotation.x = -Math.PI / 2;
    stickers.position.set((lb.min.x + lb.max.x) / 2, lb.max.y + 0.0004, (lb.min.z + lb.max.z) / 2);
    scene.add(stickers);
    lid.attach(stickers);
    frame();
  }).catch((err) => console.error(err));

  furnish(scene, MAT_T, track).catch((err) => console.error(err));

  // ---------- camera path ----------
  const fov = (camera.fov * Math.PI) / 180;
  const screenCentre = new Vector3();
  const screenNormal = new Vector3();
  const topPos = new Vector3();
  const topTarget = new Vector3(0, 0, 0.005);
  const frontPos = new Vector3();
  const fillPos = new Vector3();

  const frame = () => {
    const aspect = o.canvas.clientWidth / Math.max(1, o.canvas.clientHeight);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    // overhead: the whole mat (desktop) or the laptop and its neighbours (phones)
    // the mat plus the plant and pencil cup on the wood either side
    const fitW = narrow ? 0.9 : 1.14;
    const fitH = narrow ? 0.46 : 0.56;
    const h = Math.max(fitW / aspect, fitH);
    const dist = h / 2 / Math.tan(fov / 2);
    topPos.set(0, dist, dist * 0.16);
    // fog hides the edge of the desk, never the desk itself: start it beyond the farthest camera
    const fog = scene.fog as Fog;
    fog.near = Math.max(2.2, dist * 1.3);
    fog.far = fog.near + 2.8;
    // where the screen ends up once the lid is open
    if (!screen) return;
    const keep = lid.rotation.x;
    lid.rotation.x = 0;
    lid.updateMatrixWorld(true);
    new Box3().setFromObject(screen, true).getCenter(screenCentre);
    screenNormal.set(0, 0.343, 0.94).normalize(); // measured from the panel's vertex normals
    lid.rotation.x = keep;
    lid.updateMatrixWorld(true);
    // in front of the open screen, far enough back that the whole lid fits the window (portrait phones too)
    const frontDist = Math.max(0.5, (Math.max(SH * 1.35, (SW * 1.16) / aspect) / 2) / Math.tan(fov / 2));
    frontPos.copy(screenCentre).addScaledVector(screenNormal, frontDist).add(new Vector3(0, 0.03, 0));
    // close enough that the screen covers the whole window
    const visH = aspect >= SW / SH ? SW / aspect : SH;
    fillPos.copy(screenCentre).addScaledVector(screenNormal, (visH / 2 / Math.tan(fov / 2)) * 0.992);
    dirty = true;
  };

  const resize = () => {
    renderer.setSize(o.canvas.clientWidth, o.canvas.clientHeight, false);
    frame();
  };
  new ResizeObserver(resize).observe(o.canvas);
  resize();

  // ---------- scroll timeline ----------
  const measure = () => {
    const r = o.section.getBoundingClientRect();
    goal = clamp(-r.top / Math.max(1, r.height - innerHeight));
  };
  addEventListener('scroll', () => { if (visible) { measure(); } }, { passive: true });
  const target = new Vector3();
  const pos = new Vector3();
  // the page's fixed nav: hidden while the camera dives, so it doesn't double up with the one on screen
  const nav = document.querySelector<HTMLElement>('body > header');

  // Slow GPU: after a sustained run of long frames, drop the pixel ratio a step (never below 1).
  let slow = 0, samples = 0;
  const adapt = (dt: number) => {
    samples++;
    if (dt > 22) slow++;
    if (samples < 24) return;
    if (slow > 12 && dpr > 1) {
      dpr = Math.max(1, dpr - 0.25);
      renderer.setPixelRatio(dpr);
      renderer.setSize(o.canvas.clientWidth, o.canvas.clientHeight, false);
    }
    slow = samples = 0;
  };

  const draw = (now: number) => {
    raf = visible ? requestAnimationFrame(draw) : 0;
    const dt = Math.min(64, now - last);
    last = now;
    const moving = Math.abs(goal - s) > 1e-4;
    s = moving ? s + (goal - s) * (1 - Math.exp(-dt / 110)) : goal;
    if (!moving && !dirty) return;
    dirty = false;

    // 0–8%: overhead, closed. 8–50%: lid opens while the camera swings round to the front.
    // 50–84%: dive into the screen (desktop). 84–100%: hold and hand over to the page.
    const open = span(0.08, 0.5, s);
    lid.rotation.x = CLOSED * (1 - open);
    if (lid.rotation.x !== shadowAngle) { shadowAngle = lid.rotation.x; renderer.shadowMap.needsUpdate = true; }
    const swing = span(0.1, 0.5, s);
    const dive = narrow ? 0 : span(0.52, 0.84, s);
    pos.lerpVectors(topPos, frontPos, swing).lerp(fillPos, dive);
    target.lerpVectors(topTarget, screenCentre, swing);
    camera.position.copy(pos);
    camera.lookAt(target);
    renderer.render(scene, camera);
   
    if (moving) adapt(dt);

    const fade = narrow ? span(0.62, 0.86, s) : span(0.86, 0.98, s);
    o.stage.style.opacity = (1 - fade).toFixed(3);
    o.stage.style.pointerEvents = fade > 0.9 ? 'none' : '';
    if (o.hint) o.hint.style.opacity = (1 - span(0.01, 0.07, s)).toFixed(3);
    if (nav) {
      const navOp = 1 - span(0.48, 0.58, s) * (1 - span(0.9, 0.97, s));
      nav.style.opacity = navOp.toFixed(3);
      nav.style.pointerEvents = navOp < 0.3 ? 'none' : '';
    }
    if (fade > 0.97 && !ended) { ended = true; o.onEnd(); }
    if (fade < 0.5) ended = false;
  };

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { measure(); dirty = true; last = performance.now(); raf = requestAnimationFrame(draw); }
  }).observe(o.section);
  measure();
  raf = requestAnimationFrame(draw);
  check();
}

// Stickers: the stack's real marks on white die-cut circles, plus a monogram.
function drawStickers(c: HTMLCanvasElement, icons: Icon[]) {
  const g = c.getContext('2d')!;
  const Wc = c.width, Hc = c.height;
  g.clearRect(0, 0, Wc, Hc);
  // [x, y, radius, rotation] as fractions of the canvas
  // the middle stays clear: that's where the lid's logo is
  const spots: [number, number, number, number][] = [
    [0.15, 0.2, 0.075, -0.2], [0.36, 0.13, 0.062, 0.15], [0.84, 0.17, 0.07, 0.1], [0.88, 0.48, 0.06, -0.25],
    [0.12, 0.52, 0.066, 0.3], [0.2, 0.82, 0.07, -0.1], [0.62, 0.86, 0.06, 0.2], [0.87, 0.8, 0.06, -0.15],
  ];
  const sticker = (x: number, y: number, r: number, rot: number, fill: string, drawInside: () => void) => {
    g.save();
    g.translate(x * Wc, y * Hc);
    g.rotate(rot);
    g.shadowColor = 'rgba(0,0,0,0.35)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 3;
    g.beginPath();
    g.arc(0, 0, r * Wc, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    g.shadowColor = 'transparent';
    drawInside();
    g.restore();
  };
  icons.slice(0, spots.length).forEach((icon, i) => {
    const [x, y, r, rot] = spots[i];
    sticker(x, y, r, rot, '#ffffff', () => {
      const size = r * Wc * 1.15;
      g.save();
      g.translate(-size / 2, -size / 2);
      g.scale(size / 24, size / 24);
      g.fillStyle = `#${icon.hex}`;
      g.fill(new Path2D(icon.path));
      g.restore();
    });
  });
  // monogram, top right
  sticker(0.66, 0.16, 0.08, -0.05, '#0b1631', () => {
    g.fillStyle = '#e8eefb';
    g.font = `700 ${Math.round(0.058 * Wc)}px ui-monospace, Menlo, monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('CH', 0, 0);
    g.strokeStyle = '#2dd4f0';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(0, 0, 0.072 * Wc, 0, Math.PI * 2);
    g.stroke();
  });
}
