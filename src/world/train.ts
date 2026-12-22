import * as THREE from 'three';
import { CROSSING, CROSSING_D, RAIL } from '../game/site';
import { boxAt, circleBox, type Hit } from '../game/collision';
import { Builder, PAT } from './materials';

/** Race seconds at which each train's nose reaches the crossing. Tuned so a clean run is a photo finish. */
export const TRAINS = [47.5, 108];
const SPEED = 19, WARN = 7.5, ARM = 2.6;
const CARS = [{ l: 17, k: 'loco' }, { l: 14, k: 'milk' }, { l: 14, k: 'box' }, { l: 14, k: 'milk' }, { l: 14, k: 'box' }, { l: 14, k: 'box' }, { l: 14, k: 'milk' }, { l: 14, k: 'box' }] as const;
const GAP = 1.1;
const TOTAL = CARS.reduce((a, c) => a + c.l + GAP, 0);
/** where Ruakura Lane's direction runs through the crossing */
const ROAD = { x: 0.13, z: 0.99 };

/** A freight train on a fixed timetable, with bells, flashing lights and half barriers at the crossing. */
export class Train {
  readonly group = new THREE.Group();
  private cars: THREE.Group[] = [];
  private arms: THREE.Group[] = [];
  private lamps: THREE.MeshStandardMaterial[] = [];
  private armAngle = 1;
  /** seconds on the race clock (negative before GO) */
  t = -3;

  constructor() {
    CARS.forEach((c, i) => { const g = car(c.k, c.l, i); this.cars.push(g); this.group.add(g); });
    for (let i = 0; i < 2; i++) this.lamps.push(new THREE.MeshStandardMaterial({ color: 0x400c0a, emissive: 0xff2a18, emissiveIntensity: 0, roughness: 0.3 }));
    const lampGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.08, 16).rotateZ(Math.PI / 2);
    // one signal and arm on the left of each approach
    for (const s of [1, -1]) {
      const along = 8.4 * s, side = 6.1 * s; // approaching drivers keep left
      const x = CROSSING.x + ROAD.x * along - ROAD.z * side, z = CROSSING.z + ROAD.z * along + ROAD.x * side;
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -Math.atan2(ROAD.z * s, ROAD.x * s); // local +x faces the driver
      const b = new Builder(); b.cyl(0, 0, 0, 0.09, 0.09, 3.6, 10, 0xe8e8e4); b.box(0, 0, 0, 0.35, 0.9, 0.35, 0, 0xc9cdd0, PAT.gloss);
      b.box(0, 2.3, 0, 0.05, 0.5, 0.62, 0, 0x16181b);
      for (const a of [0.7, -0.7]) for (let k = -2; k < 2; k++) b.bar([0.08, 3.3 + Math.sin(a) * k * 0.34, Math.cos(a) * k * 0.34], [0.08, 3.3 + Math.sin(a) * (k + 1) * 0.34, Math.cos(a) * (k + 1) * 0.34], 0.15, k % 2 ? 0xf4f4f0 : 0xd2281e);
      g.add(b.build());
      for (const f of [1, -1]) for (const k of [0, 1]) { const l = new THREE.Mesh(lampGeo, this.lamps[k]); l.position.set(0.08 * f, 2.55, k ? 0.38 : -0.38); g.add(l); }
      const arm = new THREE.Group(); arm.position.set(0, 1.05, 0);
      const ab = new Builder(); for (let k = 0; k < 9; k++) ab.box(0, -0.06, -(0.35 + k * 0.6), 0.05, 0.14, 0.3, 0, k % 2 ? 0xf6f5f0 : 0xd2281e); ab.box(0, -0.18, 0.55, 0.12, 0.4, 0.3, 0, 0x5a5f66);
      arm.add(ab.build()); g.add(arm); this.arms.push(arm); this.group.add(g);
    }
    this.reset();
  }

  reset() { this.t = -3; this.armAngle = 1; this.pose(); }

  /** nose position along the rail for the train that matters right now */
  private get nose() {
    let best = -1e9;
    for (const at of TRAINS) { const n = CROSSING_D + (this.t - at) * SPEED; if (best === -1e9 || (best - TOTAL > RAIL.len)) best = n; }
    return best;
  }
  /** seconds until the next train reaches the crossing, or null when none is close */
  private get eta() { for (const at of TRAINS) { const e = at - this.t; if (e > -(TOTAL / SPEED) - 0.8 && e < WARN) return e; } return null; }
  get ringing() { return this.eta !== null; }
  /** ringing and the train has not got here yet: the moment for a daring crossing */
  get dash() { const e = this.eta; return e !== null && e > 0; }
  /** where the front of the train is, for the map (null when it is out of sight) */
  get front() { const n = this.nose; return n > 0 && n - TOTAL < RAIL.len ? RAIL.at(Math.min(n, RAIL.len)) : null; }

  step(dt: number) {
    this.t += dt;
    const e = this.eta, to = e !== null && e < WARN - 1.6 ? 0 : 1;
    this.armAngle += Math.sign(to - this.armAngle) * Math.min(Math.abs(to - this.armAngle), dt / ARM);
  }

  pose() {
    const n = this.nose; let d = n;
    CARS.forEach((c, i) => {
      const a = d - 2.4, b = d - c.l + 2.4, g = this.cars[i]; d -= c.l + GAP;
      g.visible = b > 0 && a < RAIL.len; if (!g.visible) return;
      const p = RAIL.at(a), q = RAIL.at(b);
      g.position.set((p.x + q.x) / 2, 0, (p.z + q.z) / 2); g.rotation.y = -Math.atan2(p.z - q.z, p.x - q.x);
    });
    this.arms.forEach(a => (a.rotation.x = this.armAngle * 1.38));
    const f = this.ringing ? Math.sin(this.t * 9) : 0;
    this.lamps[0].emissiveIntensity = f > 0 ? 5 : 0; this.lamps[1].emissiveIntensity = f < 0 ? 5 : 0;
  }

  /** true on the tick the car runs into a lowered barrier arm */
  armHit(k: { px: number; pz: number; x: number; z: number }) {
    if (this.armAngle > 0.35 || Math.abs(k.x - CROSSING.x) > 9) return false;
    for (const s of [1, -1]) { // each arm covers the left half of the road for traffic coming towards the rails
      const f = (x: number, z: number) => (x - CROSSING.x) * ROAD.x + (z - CROSSING.z) * ROAD.z - 8.4 * s, u = ((x: number, z: number) => -(x - CROSSING.x) * ROAD.z + (z - CROSSING.z) * ROAD.x)(k.x, k.z) * s;
      if (f(k.px, k.pz) * f(k.x, k.z) < 0 && u > 0.2 && u < 6.5) return true;
    }
    return false;
  }

  /** solid train; pushes the car out and reports how hard */
  collide(pos: { x: number; z: number }, r: number): Hit | null {
    if (Math.abs(pos.z - CROSSING.z) > 60 && !this.front) return null;
    let d = this.nose;
    for (const c of CARS) {
      const a = d, b = d - c.l; d -= c.l + GAP;
      if (b < 0 || a > RAIL.len) continue;
      const p = RAIL.at(a), q = RAIL.at(b), h = circleBox(pos, r, boxAt((p.x + q.x) / 2, (p.z + q.z) / 2, c.l / 2 + 0.6, 1.5, Math.atan2(p.z - q.z, p.x - q.x)));
      if (h) return h;
    }
    return null;
  }
}

function car(k: 'loco' | 'milk' | 'box', l: number, i: number) {
  const b = new Builder(), h = l / 2, dark = 0x24272b;
  // bogies and wheels
  for (const s of [1, -1]) { const x = s * (h - 2.4); b.box(x, 0.35, 0, 1.5, 0.5, 1.0, 0, dark); for (const a of [-0.9, 0.9]) for (const z of [-0.72, 0.72]) { for (let q = 0; q < 10; q++) { const u = (q / 10) * 6.283, v = ((q + 1) / 10) * 6.283; b.tri([x + a, 0.62, z * 1.12], [x + a + Math.cos(u) * 0.46, 0.62 + Math.sin(u) * 0.46, z * 1.12], [x + a + Math.cos(v) * 0.46, 0.62 + Math.sin(v) * 0.46, z * 1.12], [0, 0, Math.sign(z)], 0x4a4e54); } } }
  if (k === 'loco') {
    const Y = 0xf2b21c, G = 0x1f5c4d;
    b.box(0, 0.95, 0, h, 0.35, 1.35, 0, dark); b.box(-1.6, 1.3, 0, h - 2.2, 2.2, 1.05, 0, G, PAT.panels, 0x2a6b5b); b.box(h - 2.6, 1.3, 0, 1.7, 2.65, 1.35, 0, Y, PAT.gloss, 0x2a6b5b);
    b.box(h - 0.55, 1.3, 0, 0.5, 1.2, 1.3, 0, Y, PAT.gloss); for (const z of [-0.62, 0.62]) b.box(h - 0.92, 2.65, z, 0.03, 0.85, 0.5, 0, 0x1c2a36, PAT.glass);
    for (const z of [-1.37, 1.37]) b.box(h - 2.5, 2.6, z, 0.7, 0.8, 0.02, 0, 0x1c2a36, PAT.glass);
    for (let q = -4; q < 5; q++) b.bar([h + 0.02, 0.5, q * 0.28 - 0.1], [h + 0.02, 0.95, q * 0.28 + 0.1], 0.13, q % 2 ? 0x1b1d20 : Y);
    for (const z of [-0.55, 0.55]) b.box(h + 0.0, 1.9, z, 0.06, 0.24, 0.16, 0, 0xfff6d8, PAT.gloss);
    for (let q = 0; q < 5; q++) b.box(-h + 2.5 + q * 2, 3.5, 0, 0.6, 0.22, 0.6, 0, 0x33383d); b.box(-1.6, 2.0, 0, h - 2.25, 0.3, 1.07, 0, Y, PAT.gloss);
  } else {
    b.box(0, 0.95, 0, h, 0.25, 1.25, 0, dark);
    if (k === 'milk') { // stainless tank on a container frame
      const S = 14, r = 1.18, y = 2.5, L = h - 0.5;
      for (let q = 0; q < S; q++) { const u = (q / S) * 6.283, v = ((q + 1) / S) * 6.283, m = (u + v) / 2, P = (x: number, a: number): [number, number, number] => [x, y + Math.sin(a) * r, Math.cos(a) * r]; b.quad(P(-L, u), P(L, u), P(L, v), P(-L, v), [0, Math.sin(m), Math.cos(m)], q === 1 || q === 5 ? 0x2f6fb5 : 0xe3e8ea, PAT.gloss); for (const s of [1, -1]) b.tri([s * L, y, 0], P(s * L, u), P(s * L, v), [s, 0, 0], 0xcfd6d9, PAT.gloss); }
      for (const x of [-L, 0, L]) for (const z of [-1.2, 1.2]) b.bar([x, 1.2, z], [x, 3.75, z], 0.14, 0x2f6fb5); for (const z of [-1.2, 1.2]) for (const yy of [1.25, 3.75]) b.bar([-L, yy, z], [L, yy, z], 0.14, 0x2f6fb5);
    } else { const cs = [0xb5442e, 0x2f6fa5, 0x3c8a5a, 0xd98a2b, 0x7d5a94, 0xd9d6cc]; for (const s of [1, -1]) { const c = cs[(i * 2 + (s > 0 ? 1 : 0)) % cs.length]; b.box(s * (h / 2 - 0.02), 1.2, 0, h / 2 - 0.12, 2.6, 1.22, 0, c, PAT.corrugated, c); } }
  }
  return b.build();
}
