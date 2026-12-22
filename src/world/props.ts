import * as THREE from 'three';
import { COWS, FENCES, GOALS, LAMPS, SIGN_POSTS, SPOTS } from '../game/layout';
import { CROSSING, RAIL, SITE, pairs, seeded } from '../game/site';
import type { Track } from '../game/track';
import { sdf, zoneAt, type Masks } from '../game/masks';
import { Builder, PAT } from './materials';
import type { Signs } from './signs';

const WHITE = 0xe9e8e2;

/** Painted lines, speed bumps, zebra crossings and arrows. */
export function buildMarkings(b: Builder, s: Signs, track: Track, masks: Masks) {
  const strip = (x: number, z: number, h: number, l: number, w: number, col: number, y = 0.018) => {
    const c = Math.cos(h) * l / 2, d = Math.sin(h) * l / 2, nx = -Math.sin(h) * w / 2, nz = Math.cos(h) * w / 2;
    b.quad([x - c - nx, y, z - d - nz], [x + c - nx, y, z + d - nz], [x + c + nx, y, z + d + nz], [x - c + nx, y, z - d + nz], [0, 1, 0], col);
  };
  // centre lines: long dashes, following the real painted centrelines
  for (const c of SITE.centre) {
    const p = pairs(c); let acc = 0;
    for (let i = 0; i < p.length - 1; i++) {
      const l = Math.hypot(p[i + 1].x - p[i].x, p[i + 1].z - p[i].z), h = Math.atan2(p[i + 1].z - p[i].z, p[i + 1].x - p[i].x);
      for (let t = 0; t < l; t += 0.5) { if ((acc + t) % 8 < 3) { const q = t / l, x = p[i].x + (p[i + 1].x - p[i].x) * q, z = p[i].z + (p[i + 1].z - p[i].z) * q; if (sdf(masks.ground, 0, x, z) > 1) strip(x, z, h, 0.56, 0.12, WHITE); } }
      acc += l;
    }
  }
  // the avenue and the back loop have their own dashes and edge lines
  const S = track.samples;
  for (const [a, z, edge] of [[30, 285, true], [1330, 1450, true], [2330, 3060, false]] as [number, number, boolean][]) for (let i = a; i < z; i++) {
    const q = S[i], h = Math.atan2(q.tz, q.tx);
    if (i % 8 < 3) strip(q.x, q.z, h, 1.02, 0.12, WHITE);
    if (edge) for (const k of [-1, 1]) {
      const n = S[i + 1], w = q.halfWidth - 0.45, v = n.halfWidth - 0.45, x = q.x - q.tz * w * k, y = q.z + q.tx * w * k, x2 = n.x - n.tz * v * k, y2 = n.z + n.tx * v * k, e = sdf(masks.ground, 0, x, y);
      if (e > 0.2 && e < 1.4) strip((x + x2) / 2, (y + y2) / 2, Math.atan2(y2 - y, x2 - x), Math.hypot(x2 - x, y2 - y) + 0.03, 0.1, WHITE);
    }
  }
  // speed bumps: black and yellow rubber
  for (const [x, z, h, hw] of SITE.bumps) {
    const n = Math.round(hw * 2 / 0.5);
    for (let i = 0; i < n; i++) { const t = -hw + (i + 0.5) * (hw * 2 / n); b.box(x - Math.sin(h) * t, 0, z + Math.cos(h) * t, 0.19, 0.055, hw / n * 0.98, h, i % 2 ? 0xe8b51f : 0x222326); }
  }
  // zebra crossings
  for (const [x, z] of SITE.zebra) {
    const q = S.reduce((m, p) => ((p.x - x) ** 2 + (p.z - z) ** 2 < (m.x - x) ** 2 + (m.z - z) ** 2 ? p : m)), h = Math.atan2(q.tz, q.tx);
    for (let t = -q.halfWidth + 0.5; t < q.halfWidth; t += 1.1) strip(q.x - q.tz * t, q.z + q.tx * t, h, 3, 0.55, WHITE, 0.02);
  }
  // red patches with lettering before the bumps
  for (const d of [120, 236, 1090]) { const q = S[d], h = Math.atan2(q.tz, q.tx); s.floor({ bg: '#a5392c', fg: '#f4efe4', text: 'JUDDER\nBAR' }, q.x + q.tz * 1.6, q.z - q.tx * 1.6, h, 2.6, 6, 0.022); }
  for (const d of [60, 3230]) { const q = S[d], h = Math.atan2(q.tz, q.tx); s.floor({ bg: '#a5392c', fg: '#ffffff', text: '30' }, q.x + q.tz * 1.6, q.z - q.tx * 1.6, h, 2.2, 5, 0.022); }
}

export function buildRailway(b: Builder) {
  const g = new THREE.Group(), r = seeded(2);
  // rails
  const p = RAIL.pts;
  for (let i = 0; i < p.length - 1; i++) {
    if (p[i].x < -505 || p[i + 1].x < -505) continue;
    const dx = p[i + 1].x - p[i].x, dz = p[i + 1].z - p[i].z, l = Math.hypot(dx, dz), h = Math.atan2(dz, dx);
    for (const k of [-0.533, 0.533]) b.box((p[i].x + p[i + 1].x) / 2 - (dz / l) * k, 0.03, (p[i].z + p[i + 1].z) / 2 + (dx / l) * k, l / 2 + 0.02, 0.17, 0.04, h, 0x8d8078, PAT.gloss, 0xc9ccd0);
  }
  // concrete sleepers
  const sl = new THREE.BoxGeometry(0.24, 0.12, 2.1), m = new THREE.InstancedMesh(sl, new THREE.MeshStandardMaterial({ color: 0xa49e93, roughness: 0.95 }), 1500), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  let n = 0;
  for (let d = 90; d < RAIL.len && n < 1500; d += 0.68) { const a = RAIL.at(d); if (Math.abs(a.x - CROSSING.x) < 6.5) continue; q.setFromAxisAngle(up, -a.heading); M.compose(new THREE.Vector3(a.x, 0.02, a.z), q, new THREE.Vector3(1, 1, 0.98 + r() * 0.04)); m.setMatrixAt(n++, M); }
  m.count = n; m.receiveShadow = true; g.add(m);
  // rubber crossing panels
  for (const [k, w] of [[-1.35, 0.75], [0, 0.46], [1.35, 0.75]]) { const a = RAIL.at(0), h = -0.13; void a; b.box(CROSSING.x - Math.sin(h) * k, 0, CROSSING.z + Math.cos(h) * k, 6.2, 0.085, w, h, 0x2c2d30, PAT.panels); }
  return g;
}

function buildFences(b: Builder) {
  for (const f of FENCES) for (let i = 0; i < f.pts.length - 1; i++) {
    const p = f.pts[i], q = f.pts[i + 1], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), h = Math.atan2(dz, dx), mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2;
    if (f.kind === 'hedge') continue; // leafy: see trees.ts
    const step = f.kind === 'post' ? 4 : f.kind === 'security' ? 2.4 : 3, n = Math.max(1, Math.round(l / step));
    for (let k = 0; k <= n; k++) { const t = k / n, wood = f.kind === 'post'; if (wood) b.cyl(p.x + dx * t, 0, p.z + dz * t, 0.075, 0.07, f.h + (k % 5 === 0 ? 0.15 : 0), 6, k % 5 === 0 ? 0x7d6b52 : 0x978469, 0, true, 0xb5a283); else b.box(p.x + dx * t, 0, p.z + dz * t, 0.035, f.h, 0.035, h, f.kind === 'security' ? 0x22252a : 0x59615c); }
    if (f.kind === 'post') { for (let w = 0; w < 5; w++) { const y = 0.2 + w * (f.h - 0.25) / 4; b.bar([p.x, y, p.z], [q.x, y, q.z], w === 4 ? 0.05 : 0.022, w === 4 ? 0x8f7d63 : 0x9da3a6); } }
    else if (f.kind === 'security') { for (let k = 0; k < l / 0.18; k++) { const t = (k * 0.18) / l; b.box(p.x + dx * t, 0.1, p.z + dz * t, 0.018, f.h - 0.15, 0.018, h, 0x22252a); } for (const y of [0.3, f.h - 0.2]) b.bar([p.x, y, p.z], [q.x, y, q.z], 0.05, 0x22252a); }
    else if (f.kind === 'shade') { b.box(mx, 0.1, mz, l / 2, f.h - 0.1, 0.02, h, 0x2f6a4a, PAT.panels); }
    else { for (const y of [0.05, f.h]) b.bar([p.x, y, p.z], [q.x, y, q.z], 0.05, 0x59615c); for (let k = 0; k < l / 0.5; k++) { const t = (k * 0.5) / l; b.bar([p.x + dx * t, 0, p.z + dz * t], [p.x + dx * t, f.h, p.z + dz * t], 0.012, 0x6d7671); } for (let y = 0.3; y < f.h; y += 0.4) b.bar([p.x, y, p.z], [q.x, y, q.z], 0.012, 0x6d7671); }
  }
}

function lamp(b: Builder, x: number, z: number, k: string, track: Track) {
  const q = track.samples.reduce((m, p) => ((p.x - x) ** 2 + (p.z - z) ** 2 < (m.x - x) ** 2 + (m.z - z) ** 2 ? p : m)), dx = q.x - x, dz = q.z - z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  if (k === 'tall') { b.cyl(x, 0, z, 0.11, 0.07, 7.6, 10, 0xb9bfc3, PAT.gloss); let a: [number, number, number] = [x, 7.5, z]; for (let i = 1; i <= 5; i++) { const t = i / 5, c: [number, number, number] = [x + ux * 2.2 * t, 7.5 + 0.9 * Math.sin(t * 1.57), z + uz * 2.2 * t]; b.bar(a, c, 0.09, 0xb9bfc3, PAT.gloss); a = c; } b.box(a[0] + ux * 0.3, a[1] - 0.1, a[2] + uz * 0.3, 0.42, 0.12, 0.17, Math.atan2(uz, ux), 0xdfe3e5, PAT.gloss); }
  else if (k === 'globe') { b.cyl(x, 0, z, 0.075, 0.05, 3.5, 8, 0x2f5a45, PAT.gloss); b.cyl(x, 3.5, z, 0.12, 0.26, 0.3, 10, 0xf6f3e6, PAT.gloss); b.cyl(x, 3.8, z, 0.34, 0.05, 0.16, 10, 0x2f5a45, PAT.gloss); }
  else { b.cyl(x, 0, z, 0.06, 0.06, 4.4, 8, 0x3a3f45, PAT.gloss); b.box(x + ux * 0.35, 4.35, z + uz * 0.35, 0.45, 0.07, 0.14, Math.atan2(uz, ux), 0x2b2f34, PAT.gloss); }
}

/** lattice pylons marching over the park, and their wires */
function pylons(b: Builder) {
  for (const [x, z] of SITE.towers) {
    if (Math.hypot(x, z) > 640) continue;
    const H = 30, w = 2.6, col = 0x9aa3a8, at = (y: number) => w * Math.max(0.16, 1 - (y / H) * 1.05);
    const lv = [0, 5, 9.5, 13.5, 17, 20, 23, 26, 30];
    for (let i = 0; i < lv.length - 1; i++) { const a = at(lv[i]), c = at(lv[i + 1]); const q: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; q.forEach(([p, r], k) => { const [s, t] = q[(k + 1) % 4]; b.bar([x + p * a, lv[i], z + r * a], [x + p * c, lv[i + 1], z + r * c], 0.17, col); b.bar([x + p * a, lv[i], z + r * a], [x + s * c, lv[i + 1], z + t * c], 0.08, col); b.bar([x + s * a, lv[i], z + t * a], [x + p * c, lv[i + 1], z + r * c], 0.08, col); }); }
    for (const [y, l] of [[20, 5.5], [24, 4.4], [27.5, 3.4]]) for (const s of [1, -1]) { b.bar([x, y + 0.9, z], [x, y, z + s * l], 0.1, col); b.bar([x, y, z], [x, y, z + s * l], 0.1, col); b.bar([x, y, z + s * l], [x, y - 1.3, z + s * l], 0.12, 0x6d7f77); }
  }
  for (const l of SITE.powerLines) { const p = pairs(l); for (let i = 0; i < p.length - 1; i++) { if (Math.hypot(p[i].x, p[i].z) > 640 && Math.hypot(p[i + 1].x, p[i + 1].z) > 640) continue; for (const [y, w] of [[18.7, 5.5], [22.7, 4.4], [26.2, 3.4]]) for (const s of [1, -1]) { let a: [number, number, number] | null = null; for (let k = 0; k <= 10; k++) { const t = k / 10, c: [number, number, number] = [p[i].x + (p[i + 1].x - p[i].x) * t, y - 5 * 4 * t * (1 - t), p[i].z + (p[i + 1].z - p[i].z) * t + w * s]; if (a) b.bar(a, c, 0.055, 0x3b4044); a = c; } } } }
}

function gabion(b: Builder, x: number, z: number, hl: number, hw: number, h: number, rot: number) { b.box(x, 0, z, hl, h, hw, rot, 0x9b9184, PAT.stone, 0xa89e90); }

function cow(b: Builder, x: number, z: number, h: number, r: () => number) {
  const base = r() < 0.6 ? 0x1d1c1c : 0x8a5a36, patch = base === 0x1d1c1c ? 0xf2efe8 : 0xe9dcc6, c = Math.cos(h), s = Math.sin(h), P = (a: number, d: number): [number, number] => [x + a * c - d * s, z + a * s + d * c];
  const box = (a: number, y: number, d: number, hx: number, hh: number, hz: number, col: number) => { const [u, v] = P(a, d); b.box(u, y, v, hx, hh, hz, h, col); };
  box(0, 0.72, 0, 0.85, 0.72, 0.36, base); box(0.1, 0.8, 0, 0.3, 0.66, 0.37, patch); box(-0.7, 0.9, 0, 0.17, 0.45, 0.37, patch);
  for (const a of [-0.65, 0.65]) for (const d of [-0.24, 0.24]) box(a, 0, d, 0.09, 0.75, 0.09, r() < 0.5 ? patch : base);
  const graze = r() < 0.7; box(1.0, graze ? 0.55 : 1.15, 0, 0.26, 0.38, 0.17, base); box(graze ? 1.25 : 1.4, graze ? 0.1 : 1.2, 0, 0.18, 0.4, 0.16, base); box(graze ? 1.38 : 1.58, graze ? 0.06 : 1.2, 0, 0.09, 0.2, 0.15, 0xd9a79a); box(-0.88, 0.5, 0, 0.03, 0.8, 0.03, base);
}

function bench(b: Builder, x: number, z: number, h: number) { const c = Math.cos(h), s = Math.sin(h); for (const k of [-0.7, 0.7]) b.box(x + c * k, 0, z + s * k, 0.05, 0.45, 0.22, h, 0x3a3f45); b.box(x, 0.43, z, 0.95, 0.06, 0.24, h, 0xa87c4f, PAT.boards); b.box(x + s * 0.26, 0.6, z - c * 0.26, 0.95, 0.32, 0.03, h, 0xa87c4f, PAT.boards); }
function picnic(b: Builder, x: number, z: number, h: number) { const s = Math.sin(h), c = Math.cos(h); b.box(x, 0.72, z, 0.9, 0.06, 0.4, h, 0xa87c4f, PAT.boards); for (const k of [-0.68, 0.68]) b.box(x - s * k, 0.42, z + c * k, 0.9, 0.05, 0.14, h, 0xa87c4f, PAT.boards); for (const k of [-0.6, 0.6]) { b.bar([x + c * k - s * 0.75, 0, z + s * k + c * 0.75], [x + c * k + s * 0.2, 0.72, z + s * k - c * 0.2], 0.08, 0x8a6540); b.bar([x + c * k + s * 0.75, 0, z + s * k - c * 0.75], [x + c * k - s * 0.2, 0.72, z + s * k + c * 0.2], 0.08, 0x8a6540); } }
function umbrella(b: Builder, x: number, z: number, col: number) { b.cyl(x, 0, z, 0.03, 0.03, 2.4, 6, 0xeeeeea); b.cyl(x, 2.15, z, 1.4, 0.05, 0.5, 8, col, 0, false); b.cyl(x, 0.68, z, 0.4, 0.4, 0.05, 12, 0xe6e3da); for (let i = 0; i < 3; i++) { const a = i * 2.1; b.cyl(x + Math.cos(a) * 0.8, 0, z + Math.sin(a) * 0.8, 0.18, 0.18, 0.45, 8, 0x33383d); } }
function flax(b: Builder, x: number, z: number, r: () => number, k = 1) { const col = [0x5b7d3a, 0x6f8f45, 0x4d6b3a, 0x8a5a4a][Math.floor(r() * 4)]; for (let i = 0; i < 18; i++) { const a = r() * 6.283, o = (0.3 + r() * 0.65) * k, h = (0.7 + r() * 0.8) * k, n: [number, number, number] = [-Math.sin(a), 0.3, Math.cos(a)], w = 0.05 * k, px = -Math.sin(a) * w, pz = Math.cos(a) * w; for (const s of [1, -1]) b.tri([x - px, 0, z - pz], [x + px, 0, z + pz], [x + Math.cos(a) * o, h, z + Math.sin(a) * o], [n[0] * s, 0.4, n[2] * s], col); } }

/** street-name blade on a pole */
function streetSign(b: Builder, s: Signs, x: number, z: number, face: number, text: string) { b.cyl(x, 0, z, 0.04, 0.04, 2.9, 8, 0xc9cdd0, PAT.gloss); const nx = Math.cos(face), nz = Math.sin(face); for (const k of [0, Math.PI]) s.add({ bg: '#1d4f9c', fg: '#ffffff', text, weight: 700, border: '#ffffff' }, x + nx * 0.05 * (k ? -1 : 1), 2.65, z + nz * 0.05 * (k ? -1 : 1), face + k, 1.9, 0.36); }
function roadSign(b: Builder, s: Signs, x: number, z: number, face: number, limit: string) { b.cyl(x - Math.cos(face) * 0.05, 0, z - Math.sin(face) * 0.05, 0.035, 0.035, 2.6, 8, 0xc9cdd0, PAT.gloss); s.add({ bg: '#ffffff', fg: '#111111', text: limit, draw: (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d2281e'; g.lineWidth = w * 0.13; g.beginPath(); g.arc(w / 2, h / 2, w * 0.4, 0, 7); g.stroke(); g.fillStyle = '#111'; g.font = `800 ${h * 0.44}px 'Figtree Variable', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(limit, w / 2, h * 0.53); } }, x, 2.2, z, face, 0.75, 0.75); }

/** The start and finish arch across the avenue. */
export function buildArch(track: Track, b: Builder, s: Signs) {
  const q = track.samples[track.start], h = Math.atan2(q.tz, q.tx), rx = -q.tz, rz = q.tx, W = q.halfWidth + 0.9;
  for (const k of [-1, 1]) { const x = q.x + rx * W * k, z = q.z + rz * W * k; b.box(x, 0, z, 0.32, 6.3, 0.32, h, 0x1d2547, PAT.gloss); b.box(x, 0, z, 0.55, 0.5, 0.55, h, 0xe9e6dc, PAT.concrete); }
  b.box(q.x, 5.1, q.z, 0.26, 1.45, W + 0.3, h, 0x1d2547, PAT.gloss);
  const cols = ['#e0402f', '#1d2547'];
  void cols;
  s.add({ bg: '#e0402f', fg: '#ffffff', text: 'INNOVATION KART', border: '#ffffff' }, q.x - q.tx * 0.3, 5.82, q.z - q.tz * 0.3, h + Math.PI, W * 1.75, 1.25);
  s.add({ bg: '#1d2547', fg: '#fbd94a', text: 'FINISH', draw: (g, w, hh) => { const n = 26, c = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < Math.ceil(hh / c); j++) { g.fillStyle = (i + j) % 2 ? '#1d2547' : '#ffffff'; g.fillRect(i * c, j * c, c + 1, c + 1); } g.fillStyle = '#1d2547'; g.fillRect(w * 0.3, 0, w * 0.4, hh); g.fillStyle = '#fbd94a'; g.font = `800 ${hh * 0.72}px 'Bricolage Grotesque Variable', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FINISH', w / 2, hh * 0.54); } }, q.x + q.tx * 0.3, 5.82, q.z + q.tz * 0.3, h, W * 1.75, 1.25);
  // chequered line
  for (let i = 0; i < 2; i++) for (let k = 0; k < Math.round(q.halfWidth * 2 / 0.6); k++) { const t = -q.halfWidth + 0.3 + k * 0.6, a = (i - 0.5) * 0.6; b.box(q.x + q.tx * a + rx * t, 0, q.z + q.tz * a + rz * t, 0.3, 0.02, 0.3, h, (i + k) % 2 ? 0x17181c : 0xf4f3ee); }
  const lamps: THREE.MeshStandardMaterial[] = [], g = new THREE.Group(), geo = new THREE.SphereGeometry(0.34, 20, 12);
  for (let i = 0; i < 3; i++) { const m = new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.25, emissive: 0x000000, emissiveIntensity: 3 }), l = new THREE.Mesh(geo, m), t = (i - 1) * 1.15; l.position.set(q.x + rx * t - q.tx * 0.2, 4.72, q.z + rz * t - q.tz * 0.2); g.add(l); lamps.push(m); }
  b.box(q.x, 4.3, q.z, 0.12, 0.85, 1.9, h, 0x15181d, PAT.gloss);
  return { group: g, lamps };
}

export function buildProps(b: Builder, s: Signs, track: Track, masks: Masks) {
  const r = seeded(17);
  for (const [x, z] of SITE.trees) if (sdf(masks.ground, 0, x, z) > 0.4) { b.cyl(x, 0, z, 1.25, 1.25, 0.14, 14, 0xbdb9b0, 0, false); b.cyl(x, 0.14, z, 1.25, 1.1, 0.02, 14, 0xc4c0b8); b.cyl(x, 0.15, z, 1.08, 1.0, 0.05, 14, 0x5a4a38, PAT.aggregate, true, 0x5a4a38); }
  buildFences(b); pylons(b);
  for (const [x, z, k] of LAMPS) lamp(b, x, z, k, track);
  gabion(b, 58.2, 53.5, 2.0, 0.45, 1.05, -1.3); gabion(b, 90.2, 291.5, 3.4, 0.5, 0.95, -0.1);
  // the park's entrance sign: big charcoal board with a tile for every (made-up) tenant
  { const x = 92.6, z = 316, rot = 1.35; b.box(x, 0, z, 2.6, 3.0, 0.18, rot, 0x2f343b, PAT.gloss); b.box(x, 0, z, 2.75, 0.35, 0.4, rot, 0x9b9184, PAT.stone);
    for (const f of [rot + Math.PI / 2, rot - Math.PI / 2]) { const nx = Math.cos(f) * 0.2, nz = Math.sin(f) * 0.2; s.add({ bg: '#2f343b', fg: '#ffffff', text: 'WAIKATO\nINNOVATION PARK', sub: 'Racing in progress', accent: '#f2b21c' }, x + nx, 2.15, z + nz, f, 4.9, 1.5); s.add({ bg: '#e9ecec', fg: '#2f343b', text: 'SkyPint · Tetra Snack · OMG · ToruTickTock\nLeave Eatery · Malady Dairies · Park Central-ish', weight: 700 }, x + nx, 0.95, z + nz, f, 4.9, 0.7); } }
  const P = SIGN_POSTS; streetSign(b, s, ...P.melody, 1.2, 'Melody Ln'); streetSign(b, s, ...P.waihanga, 0.2, 'Waihanga Ln'); streetSign(b, s, ...P.ruakura, 1.7, 'Ruakura Ln');
  roadSign(b, s, ...P.s30a, 1.5, '30'); roadSign(b, s, ...P.s25, 0.2, '25'); roadSign(b, s, ...P.s30b, 1.5, '30');
  // railway warning signs
  for (const [x, z, f] of [[...P.train1, 1.5], [...P.train2, -1.6]]) { b.cyl(x, 0, z, 0.035, 0.035, 2.6, 8, 0xc9cdd0, PAT.gloss); s.add({ bg: '#f4c21d', fg: '#111', text: '🚂', sub: 'LOOK. THEN LOOK AGAIN.', border: '#111' }, x + Math.cos(f) * 0.05, 2.2, z + Math.sin(f) * 0.05, f, 1, 1); }
  // rugby posts and the oval's boundary
  for (const g of GOALS) { const c = Math.cos(g.ang), d = Math.sin(g.ang); for (const k of [-1, 1]) { b.cyl(g.x + c * g.half * k, 0, g.z + d * g.half * k, 0.09, 0.05, 9, 10, 0xffffff, PAT.gloss); b.cyl(g.x + c * g.half * k, 0, g.z + d * g.half * k, 0.22, 0.22, 1.7, 10, 0x1f5fb0); } b.bar([g.x - c * g.half, 3, g.z - d * g.half], [g.x + c * g.half, 3, g.z + d * g.half], 0.11, 0xffffff, PAT.gloss); }
  // cafe terrace: tables, umbrellas and a sandwich board
  const cf = SPOTS.cafe; for (const [x, z, c] of [[-6, -5.5, 0xe0402f], [-1.5, -6, 0xf2c14e], [4, -6, 0x2f7f86], [8.5, -5.5, 0xe0402f]]) umbrella(b, cf.x + x, cf.z + z, c);
  s.add({ bg: '#22262b', fg: '#fbd94a', text: 'COFFEE\nTO GO', sub: 'drive-thru, sort of' }, cf.x + 3, 0.65, cf.z + 2.2, Math.PI / 2, 1, 1.2); s.add({ bg: '#22262b', fg: '#fbd94a', text: 'COFFEE\nTO GO', sub: 'drive-thru, sort of' }, cf.x + 3, 0.65, cf.z + 2.14, -Math.PI / 2, 1, 1.2);
  for (const [x, z, h] of [[-30, 82, 0.2], [-105, 292, 0], [-150, -168, 0], [-240, -183, 0.3], [-90, -368, -0.2]]) bench(b, x, z, h);
  for (const [x, z, h] of [[-60, -309, 0.4], [-20, 296, 0], [40, -300, 0.7], [-14, 196, 0.2]]) picnic(b, x, z, h);
  // planted beds along the park roads: flax and tussock, wherever there is lawn just off the kerb
  for (let d = 290; d < 1010; d += 3.2) for (const k of [-1, 1]) { if (r() < 0.45) continue; const q = track.samples[Math.round(d)], w = q.halfWidth + 3.6 + r() * 2.4, x = q.x - q.tz * w * k, z = q.z + q.tx * w * k; if (sdf(masks.ground, 0, x, z) < -1 && sdf(masks.ground, 1, x, z) < -0.7 && sdf(masks.ground, 2, x, z) < -1 && zoneAt(masks.zones, 2, x, z) < 0.3) for (let q = 0; q < 3; q++) flax(b, x + (r() - 0.5) * 2, z + (r() - 0.5) * 2, r, 0.45 + r() * 0.45); }
  for (let d = 2060; d < 2320; d += 4) for (const k of [-1, 1]) { if (r() < 0.6) continue; const q = track.samples[d], w = q.halfWidth + 3.4 + r() * 2, x = q.x - q.tz * w * k, z = q.z + q.tx * w * k; if (sdf(masks.ground, 0, x, z) < -1 && sdf(masks.ground, 1, x, z) < -0.7 && sdf(masks.ground, 2, x, z) < -1) flax(b, x, z, r, 0.6 + r() * 0.5); }
  for (const c of COWS) cow(b, c.x, c.z, r() * 6.283, r);
  // lab door sign for the coffee delivery
  s.add({ bg: '#ffffff', fg: '#7b3fb0', text: 'SCIENTISTS', sub: 'please bring coffee', icon: '🧪' }, SPOTS.lab.x - 2.5, 1.5, SPOTS.lab.z, 0, 2.6, 1.1); b.box(SPOTS.lab.x - 2.62, 0, SPOTS.lab.z, 0.06, 2.1, 1.35, 0, 0xe5e6e2, PAT.gloss);
}
