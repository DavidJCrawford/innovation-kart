import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { VEHICLES, type VehicleId } from './vehicles';
import { brakeGlow, carMaterial } from '../cars/material';
import { Mesher } from '../cars/shape';
import type { Skin } from '../cars/skin';
import { wheel, type WheelSpec } from '../cars/wheels';
import { f1 } from '../cars/racer';
import { MODEL3, modelThree } from '../cars/electric';
import { pickup } from '../cars/truck';
export { brakeGlow };
export { VEHICLES, vehicleById, type Vehicle, type VehicleId } from './vehicles';

export interface KartStyle { id: string; name: string; body: number; accent: number; helmet: number; number: number }

export const KARTS: KartStyle[] = [
  { id: 'rocket', name: 'Rocket', body: 0xe23b2e, accent: 0xffffff, helmet: 0xffd23f, number: 1 },
  { id: 'sunny', name: 'Sunny', body: 0xffcc1f, accent: 0x1d2a4d, helmet: 0xe23b2e, number: 7 },
  { id: 'splash', name: 'Splash', body: 0x2f7fe0, accent: 0xffffff, helmet: 0x7be0ff, number: 3 },
  { id: 'pickle', name: 'Pickle', body: 0x3fbf5a, accent: 0x14361f, helmet: 0xffffff, number: 8 },
  { id: 'tangerine', name: 'Tangerine', body: 0xff8a1f, accent: 0x1d2a4d, helmet: 0x2f7fe0, number: 5 },
  { id: 'bubblegum', name: 'Bubblegum', body: 0xff6fb5, accent: 0xffffff, helmet: 0x8a5cff, number: 9 },
];

export const kartById = (id: string) => KARTS.find(k => k.id === id) ?? KARTS[0];

export interface KartView {
  root: THREE.Group;
  body: THREE.Group;
  frontWheels: THREE.Object3D[];
  wheels: THREE.Object3D[];
  setOpacity(o: number): void;
  dispose(): void;
}

/** How see-through the ghost is (0 = invisible). Kept low so it never distracts. */
export const GHOST_OPACITY = 0.2;

/** A vehicle facing +X, at real size. The body and each wheel are one draw call. `px` is the skin's resolution. */
export function makeKart(style: KartStyle, vehicle: VehicleId = 'racer', ghost = false, px = ghost ? 1024 : 2048, plainSky = false): KartView {
  const o = { ghost: ghost ? GHOST_OPACITY : undefined, coat: !ghost, plainSky }, root = new THREE.Group(), body = new THREE.Group(), trash: { dispose(): void }[] = [];
  let mesh: Mesher, skin: Skin;
  const axles: { x: number; z: number; spec: WheelSpec; front: boolean }[] = [];
  if (vehicle === 'electric') {
    ({ m: mesh, k: skin } = modelThree(px));
    const spec: WheelSpec = { r: MODEL3.r, w: 0.235, rim: 0.24, style: 'turbine' };
    axles.push({ x: MODEL3.fx, z: 0.79, spec, front: true }, { x: MODEL3.rx, z: 0.79, spec, front: false });
  } else if (vehicle === 'truck') {
    const t = pickup(px, style.accent); mesh = t.m; skin = t.k;
    const spec: WheelSpec = { r: t.r, w: t.w, rim: t.rim, style: 'billet' };
    axles.push({ x: t.fx, z: t.z, spec, front: true }, { x: t.rx, z: t.z, spec, front: false });
  } else {
    const t = f1(px, style); mesh = t.m; skin = t.k;
    axles.push({ x: t.fx, z: t.front.z, spec: { r: t.r, w: t.front.w, rim: t.rim, style: 'f1', ...t.tyres }, front: true }, { x: t.rx, z: t.rear.z, spec: { r: t.r, w: t.rear.w, rim: t.rim, style: 'f1', ...t.tyres }, front: false });
  }
  const bodyMat = carMaterial({ ...o, skin: skin.textures(), paint: style.body, brake: ghost ? undefined : brakeGlow }), wheelMat = carMaterial({ ...o, coat: false, skin: null });
  const geo = mesh.build(), bodyMesh = new THREE.Mesh(geo, bodyMat);
  trash.push(geo, bodyMat, wheelMat);
  root.add(body); body.add(bodyMesh);
  if (ghost) {
    // Depth-only pre-pass so the faint ghost draws as one clean layer, without its inner parts showing through.
    const pre = new THREE.MeshBasicMaterial({ colorWrite: false }), pm = new THREE.Mesh(geo, pre);
    trash.push(pre); pm.renderOrder = 3; body.add(pm); bodyMesh.renderOrder = 4;
  } else bodyMesh.castShadow = bodyMesh.receiveShadow = true;

  const wheels: THREE.Object3D[] = [], frontWheels: THREE.Object3D[] = [];
  for (const a of axles) {
    const right = wheel(a.spec), left = new Mesher().merge(right, [0, 0, 0], true);
    for (const [m, s] of [[right, 1], [left, -1]] as const) {
      const g = m.build(), w = new THREE.Mesh(g, wheelMat);
      trash.push(g); w.castShadow = !ghost; w.receiveShadow = !ghost; w.position.set(a.x, a.spec.r, a.z * s);
      root.add(w); wheels.push(w); if (a.front) frontWheels.push(w);
    }
  }
  return {
    root, body, wheels, frontWheels,
    setOpacity(v: number) { bodyMat.opacity = wheelMat.opacity = v; },
    dispose() { trash.forEach(t => t.dispose()); },
  };
}

/** Renders a small three-quarter picture of each vehicle (for the picker). */
export function vehicleThumbs(style: KartStyle, w = 560, h = 340): Record<VehicleId, string> {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(w, h, false);
  r.setPixelRatio(1);
  const scene = new THREE.Scene();
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.95; scene.environmentIntensity = 0.3;
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; pm.dispose();
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
  sun.position.set(-3, 8, 5);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(23.5, w / h, 0.1, 50);
  cam.position.set(5.6, 2.3, 6.6);
  cam.lookAt(0, 0.6, 0);
  const out = {} as Record<VehicleId, string>;
  for (const v of VEHICLES) {
    const view = makeKart(style, v.id, false, 1024, true);
    view.root.rotation.y = -0.05; // front three-quarter view
    scene.add(view.root);
    r.render(scene, cam);
    out[v.id] = r.domElement.toDataURL('image/png');
    scene.remove(view.root);
    view.dispose();
  }
  r.dispose();
  r.forceContextLoss();
  return out;
}
