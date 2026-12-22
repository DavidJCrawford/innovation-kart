import * as THREE from 'three';
import { SITE, seeded } from '../game/site';
import { boxAt, circleBox } from '../game/collision';
import type { Kart } from '../game/physics';
import { KART_RADIUS } from '../game/physics';
import type { Track } from '../game/track';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

type P = [number, number];
/** An everyday car as one geometry. White vertices take the instance colour; the rest keep their own. */
function carGeometry(kind: 'hatch' | 'suv' | 'ute' | 'van') {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], c = new THREE.Color();
  const add = (g: THREE.BufferGeometry, color: number, paint = false, crease = 0.6) => {
    const n = toCreasedNormals(g.index ? g.toNonIndexed() : g, crease); c.set(color);
    const p = n.getAttribute('position'), q = n.getAttribute('normal');
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(q.getX(i), q.getY(i), q.getZ(i)); if (paint) col.push(1, 1, 1); else col.push(c.r, c.g, c.b); }
  };
  const ext = (pts: P[], w: number, top = 1, y0 = 0.95) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(a => new THREE.Vector2(...a))), { depth: w, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelOffset: -0.05, bevelSegments: 2 }); g.translate(0, 0, -w / 2); const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > y0) p.setZ(i, p.getZ(i) * (1 - (y - y0) * (1 - top))); } return g; };
  const box = (x: number, y: number, z: number, a: number, b: number, d: number) => new THREE.BoxGeometry(a, b, d).translate(x, y, z);
  const S = { hatch: { L: 2.02, h: 1.46, hood: 0.92 }, suv: { L: 2.25, h: 1.72, hood: 1.08 }, ute: { L: 2.6, h: 1.78, hood: 1.12 }, van: { L: 2.4, h: 2.05, hood: 1.1 } }[kind], L = S.L, H = S.hood;
  const body: P[] = [[L, 0.3], [L, H - 0.24], [L - 0.15, H - 0.08], [0.95, H], [-L + 0.05, H + 0.02], [-L, H - 0.2], [-L, 0.3]];
  add(ext(body, 1.76), 0xffffff, true);
  const cab: Record<string, P[]> = { hatch: [[1.0, H - 0.04], [0.3, S.h], [-1.25, S.h - 0.04], [-1.9, H - 0.02]], suv: [[1.0, H - 0.04], [0.35, S.h], [-1.8, S.h - 0.03], [-2.12, H - 0.02]], ute: [[1.05, H - 0.04], [0.45, S.h], [-0.75, S.h - 0.02], [-0.92, H - 0.02]], van: [[1.75, H - 0.04], [1.05, S.h], [-2.25, S.h], [-2.34, H - 0.02]] };
  add(ext(cab[kind], 1.62, 0.74, H), 0x18222c);
  const roof = cab[kind]; add(ext([[roof[1][0] - 0.02, S.h - 0.07], [roof[1][0] - 0.05, S.h + 0.02], [roof[2][0] + 0.06, S.h + 0.0], [roof[2][0] + 0.02, S.h - 0.09]], 1.56, 0.74, H), 0xffffff, true);
  for (const s of [1, -1]) {
    if (kind !== 'van') add(box((roof[1][0] + roof[2][0]) / 2 - 0.1, (H + S.h) / 2, s * (0.80 - (S.h - H) * 0.1), 0.08, S.h - H, 0.06), 0xffffff, true);
    else add(box(-1.0, (H + S.h) / 2 - 0.05, s * 0.75, 2.3, S.h - H - 0.12, 0.12), 0xffffff, true);
    add(box(L - 0.04, H - 0.22, s * 0.64, 0.1, 0.15, 0.36), 0xf5f7fa); add(box(-L + 0.03, H - 0.2, s * 0.68, 0.08, 0.26, 0.24), 0xc2201c);
    add(box(0.85, H + 0.08, s * 0.96, 0.14, 0.13, 0.2), 0xffffff, true);
  }
  if (kind === 'ute') add(box(-1.75, H + 0.02, 0, 1.55, 0.06, 1.55), 0x22252a);
  add(box(L + 0.0, 0.42, 0, 0.06, 0.24, 1.3), 0x1b1e22); add(box(-L, 0.4, 0, 0.06, 0.2, 1.4), 0x1b1e22); add(box(-L - 0.02, H - 0.34, 0, 0.04, 0.12, 0.42), 0xf3f3ee); add(box(L + 0.03, 0.44, 0, 0.03, 0.12, 0.42), 0xf3f3ee);
  add(box(0, 0.27, 0, L * 1.9, 0.12, 1.5), 0x14161a);
  const R = kind === 'hatch' ? 0.32 : 0.37;
  for (const x of [L - 0.72, -L + 0.72]) for (const z of [0.8, -0.8]) { add(new THREE.CylinderGeometry(R, R, 0.24, 16).rotateX(Math.PI / 2).translate(x, R, z), 0x17181b); add(new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.26, 10).rotateX(Math.PI / 2).translate(x, R, z), 0xb4bac1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** glass, lights and tyres must not take the paint colour: only pure white vertices are tinted */
function paintMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.12 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `vColor = vec4(1.0); { vec3 q = color; float paint = step(2.98, q.r + q.g + q.b); vColor.rgb = q;
      #ifdef USE_INSTANCING_COLOR
        vColor.rgb = mix(q, instanceColor.rgb, paint);
      #endif
    }`);
  };
  return m;
}
const PAINTS = [0xf4f5f5, 0xf4f5f5, 0xe9ebec, 0xb9bec3, 0x9aa1a8, 0x5d646b, 0x2b2f34, 0x1d2024, 0x23262b, 0x9c1f24, 0xc4302b, 0x24507f, 0x3d7ab0, 0x1f3a5c, 0x7d8f86, 0xb98d3e, 0x2f5f4a];
const KINDS = ['hatch', 'suv', 'ute', 'van'] as const;

/** The full car parks: every parked car is an instance. */
export function buildParked() {
  const g = new THREE.Group(), mat = paintMaterial(), r = seeded(31), by: { m: THREE.Matrix4; c: THREE.Color }[][] = [[], [], [], []];
  const up = new THREE.Vector3(0, 1, 0);
  for (const [x, z, rot] of SITE.cars) { const u = r(), k = u < 0.5 ? 0 : u < 0.82 ? 1 : u < 0.96 ? 2 : 3; by[k].push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(up, -rot + (r() < 0.5 ? Math.PI : 0) + (r() - 0.5) * 0.05), new THREE.Vector3(1, 1, 1)), c: new THREE.Color(PAINTS[Math.floor(r() * PAINTS.length)]) }); }
  const cell = 250; // split so off-screen car parks are skipped
  by.forEach((list, k) => {
    const geo = carGeometry(KINDS[k]), cells = new Map<string, typeof list>(), v = new THREE.Vector3();
    for (const t of list) { v.setFromMatrixPosition(t.m); const key = `${Math.floor(v.x / cell)},${Math.floor(v.z / cell)}`; if (!cells.has(key)) cells.set(key, []); cells.get(key)!.push(t); }
    for (const l of cells.values()) { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((t, i) => { m.setMatrixAt(i, t.m); m.setColorAt(i, t.c); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); }
  });
  return g;
}

interface Mover { d: number; v: number; cruise: number; stall: number; blocked: number; mesh: THREE.Mesh; x: number; z: number; h: number; hl: number }
/** A handful of slow cars doing the same lap, keeping left, so Ruakura Lane has traffic both ways. */
export class Traffic {
  readonly group = new THREE.Group();
  private cars: Mover[] = [];
  constructor(private track: Track, private n = 11) {
    const mat = paintMaterial(), r = seeded(8), geos = KINDS.map(carGeometry);
    for (let i = 0; i < n; i++) {
      const k = i % 4, geo = geos[k].clone(), c = new THREE.Color([0x2f7fb8, 0xf2f3f3, 0xc4302b, 0xf0f0ea, 0xe0a52c, 0x6d757d][i % 6]), a = geo.getAttribute('color');
      for (let q = 0; q < a.count; q++) if (a.getX(q) + a.getY(q) + a.getZ(q) > 2.98) a.setXYZ(q, c.r * 0.999, c.g * 0.999, c.b * 0.999);
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; this.group.add(mesh);
      this.cars.push({ d: 0, v: 0, cruise: 8.5 + r() * 3.5, stall: 0, blocked: 0, mesh, x: 0, z: 0, h: 0, hl: [2.02, 2.25, 2.6, 2.4][k] });
    }
    this.reset();
  }
  reset() { this.cars.forEach((c, i) => { c.d = 150 + (i * (this.track.length - 260)) / this.n; c.v = c.cruise; c.stall = c.blocked = 0; this.place(c); }); this.pose(); }
  private place(c: Mover) {
    const s = this.track.samples, i = Math.floor(c.d), t = c.d - i, a = s[this.track.clamp(i)], b = s[this.track.clamp(i + 1)];
    const hw = Math.min(a.halfWidth, 4.4), off = Math.min(2.1, hw * 0.5), tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t;
    c.x = a.x + (b.x - a.x) * t + tz * off; c.z = a.z + (b.z - a.z) * t - tx * off; c.h = Math.atan2(tz, tx);
  }
  step(dt: number, kart: Kart, trainStops: boolean) {
    for (const c of this.cars) {
      if (c.stall > 0) c.stall -= dt;
      const k = Math.abs(this.track.samples[this.track.clamp(c.d + 8)].curv);
      let want = c.stall > 0 ? 0 : Math.min(c.cruise, k > 0.05 ? 5 : k > 0.025 ? 7 : 99);
      const cx = Math.cos(c.h), cz = Math.sin(c.h);
      const near = (x: number, z: number) => { const ox = x - c.x, oz = z - c.z, f = ox * cx + oz * cz; return f > 0 && f < 10 && Math.abs(-ox * cz + oz * cx) < 1.8; };
      let stop = near(kart.x, kart.z);
      for (const o of this.cars) if (o !== c && near(o.x, o.z)) stop = true;
      if (trainStops) for (const at of [1306, 3162]) if (c.d < at + 1 && c.d > at - 14) stop = true;
      if (stop && c.blocked < 5) { want = 0; c.blocked += trainStops ? 0 : dt; } else if (!stop) c.blocked = Math.max(0, c.blocked - dt);
      c.v += Math.max(-9 * dt, Math.min(3 * dt, want - c.v));
      c.d += c.v * dt; if (c.d >= this.track.length) c.d = 0;
      this.place(c);
    }
  }
  pose() { for (const c of this.cars) { c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = -c.h; } }
  /** bump the player off a traffic car; returns impact speed */
  collide(kart: Kart) {
    let hard = 0;
    for (const c of this.cars) {
      if (Math.abs(c.x - kart.x) > 6 || Math.abs(c.z - kart.z) > 6) continue;
      const h = circleBox(kart, KART_RADIUS, boxAt(c.x, c.z, c.hl, 0.9, c.h)); if (!h) continue;
      kart.x += h.nx * h.depth; kart.z += h.nz * h.depth;
      const rvx = kart.vx - Math.cos(c.h) * c.v, rvz = kart.vz - Math.sin(c.h) * c.v, vn = rvx * h.nx + rvz * h.nz;
      if (vn < 0) { kart.vx -= vn * 1.25 * h.nx; kart.vz -= vn * 1.25 * h.nz; hard = Math.max(hard, -vn); if (-vn > 2) { c.stall = 2; c.v *= 0.3; } }
    }
    return hard;
  }
}
