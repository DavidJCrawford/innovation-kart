import * as THREE from 'three';
import { SITE, seeded } from '../game/site';
import { boxAt, circleBox } from '../game/collision';
import type { Kart } from '../game/physics';
import { KART_RADIUS } from '../game/physics';
import type { Track } from '../game/track';
import { everyday, HALF_LENGTH, KINDS, whole, type Kind } from '../cars/everyday';
import { carMaterial } from '../cars/material';

const PAINTS = [0xf4f5f5, 0xf4f5f5, 0xe9ebec, 0xb9bec3, 0x9aa1a8, 0x5d646b, 0x2b2f34, 0x1d2024, 0x23262b, 0x9c1f24, 0xc4302b, 0x24507f, 0x3d7ab0, 0x1f3a5c, 0x7d8f86, 0xb98d3e, 0x2f5f4a];
/** which kind of car a parking space gets, by share */
const MIX: [Kind, number][] = [['hatch', 0.3], ['suv', 0.3], ['sedan', 0.14], ['ute', 0.14], ['electric', 0.06], ['van', 0.06]];
const pick = (u: number) => { for (const [k, w] of MIX) { if (u < w) return k; u -= w; } return 'hatch' as Kind; };

/** parked cars throw shadows out to here, metres */
const SHADOWS = 95;

/**
 * The full car parks. Cars near the camera use the detailed model, the rest a light one with the same skin;
 * anything well behind is left out.
 */
export class Parked {
  readonly group = new THREE.Group();
  private sets: { list: { m: THREE.Matrix4; c: THREE.Color; x: number; z: number }[]; near: THREE.InstancedMesh; mid: THREE.InstancedMesh; far: THREE.InstancedMesh }[] = [];
  private lx = 1e9; private lz = 1e9; private la = 0; private sight: number;
  constructor(private nearDist: number, small: boolean) {
    this.sight = small ? 300 : 420;
    const r = seeded(31), up = new THREE.Vector3(0, 1, 0), by = new Map<Kind, { m: THREE.Matrix4; c: THREE.Color; x: number; z: number }[]>();
    for (const [x, z, rot] of SITE.cars) {
      const k = pick(r()), m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(up, -rot + (r() < 0.5 ? Math.PI : 0) + (r() - 0.5) * 0.05), new THREE.Vector3(1, 1, 1));
      if (!by.has(k)) by.set(k, []);
      by.get(k)!.push({ m, c: new THREE.Color(k === 'van' && r() < 0.7 ? 0xf4f5f5 : PAINTS[Math.floor(r() * PAINTS.length)]), x, z });
    }
    for (const [kind, list] of by) {
      const hi = everyday(kind, small ? 512 : 1024, 1), mat = carMaterial({ skin: hi.skin.textures() });
      const mk = (g: THREE.BufferGeometry, shadow = true) => { const m = new THREE.InstancedMesh(g, mat, list.length); m.setColorAt(0, list[0].c); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.group.add(m); return m; };
      const lo = whole(everyday(kind, 64, 0)).build(), speck = whole(everyday(kind, 64, 0), true).build();
      this.sets.push({ list, near: mk(whole(hi).build()), mid: mk(lo), far: mk(speck, false) });
    }
  }
  update(x: number, z: number, dx: number, dz: number, force = false) {
    const a = Math.atan2(dz, dx);
    if (!force && Math.hypot(x - this.lx, z - this.lz) < 3 && Math.abs(Math.sin(a - this.la)) < 0.12) return;
    this.lx = x; this.lz = z; this.la = a;
    for (const s of this.sets) {
      const put = [s.near, s.mid, s.far], n = [0, 0, 0];
      for (const t of s.list) {
        const ox = t.x - x, oz = t.z - z, d = Math.hypot(ox, oz);
        if (d > this.sight || (d > 28 && ox * dx + oz * dz < d * 0.3 - 12)) continue;
        const i = d < this.nearDist ? 0 : d < SHADOWS ? 1 : 2; // too far off to see its shadow
        put[i].setMatrixAt(n[i], t.m); put[i].setColorAt(n[i]++, t.c);
      }
      put.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; });
    }
  }
}

interface Mover { d: number; v: number; cruise: number; stall: number; blocked: number; kind: number; slot: number; roll: number; x: number; z: number; h: number; hl: number }
/** A handful of slow cars doing the same lap, keeping left, so Ruakura Lane has traffic both ways. */
export class Traffic {
  readonly group = new THREE.Group();
  private cars: Mover[] = [];
  private fleet: { body: THREE.InstancedMesh; wheels: THREE.InstancedMesh; hubs: [number, number, number][]; r: number }[] = [];
  constructor(private track: Track, private n = 11, small = false) {
    const r = seeded(8), used = KINDS.map(() => 0), tint: THREE.Color[][] = KINDS.map(() => []);
    for (let i = 0; i < n; i++) {
      const k = i % KINDS.length;
      tint[k].push(new THREE.Color([0x2f7fb8, 0xb9bec3, 0xe0862c, 0xf0f0ea, 0xa3262a, 0x24507f, 0xe0a52c, 0x3c4a3e, 0x6d757d, 0xf2f3f3, 0x23262b][i % 11]));
      this.cars.push({ d: 0, v: 0, cruise: 8.5 + r() * 3.5, stall: 0, blocked: 0, kind: k, slot: used[k]++, roll: 0, x: 0, z: 0, h: 0, hl: HALF_LENGTH[KINDS[k]] });
    }
    KINDS.forEach((kind, k) => {
      const e = everyday(kind, small ? 512 : 1024, 1), mk = (g: THREE.BufferGeometry, m: THREE.Material, c: number) => { const q = new THREE.InstancedMesh(g, m, c); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; this.group.add(q); return q; };
      const body = mk(e.body.build(), carMaterial({ skin: e.skin.textures() }), used[k]), wheels = mk(e.wheel.build(), carMaterial({ skin: null }), used[k] * 4);
      tint[k].forEach((c, i) => body.setColorAt(i, c));
      this.fleet.push({ body, wheels, hubs: e.hubs, r: e.hubs[0][1] });
    });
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
      c.roll += c.v * dt;
      c.d += c.v * dt; if (c.d >= this.track.length) c.d = 0;
      this.place(c);
    }
  }
  private m = new THREE.Matrix4(); private w = new THREE.Matrix4(); private e = new THREE.Euler();
  pose() {
    for (const c of this.cars) {
      const f = this.fleet[c.kind];
      this.m.makeRotationY(-c.h).setPosition(c.x, 0, c.z); f.body.setMatrixAt(c.slot, this.m);
      f.hubs.forEach((h, i) => {
        // the left-hand wheels are turned round, so they roll the other way about their own axle
        const left = h[2] < 0, spin = (-c.roll / f.r) * (left ? -1 : 1);
        this.w.makeRotationFromEuler(this.e.set(0, left ? Math.PI : 0, spin, 'YXZ')).setPosition(h[0], h[1], h[2]).premultiply(this.m); f.wheels.setMatrixAt(c.slot * 4 + i, this.w);
      });
    }
    for (const f of this.fleet) f.body.instanceMatrix.needsUpdate = f.wheels.instanceMatrix.needsUpdate = true;
  }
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
