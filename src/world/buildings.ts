import { SITE, pairs, seeded, type Building, type V2 } from '../game/site';
import { Builder, PAT } from './materials';
import type { SignLook, Signs } from './signs';

type Win = 'none' | 'sash' | 'ribbon' | 'curtain' | 'small' | 'fins';
interface Style {
  h: number; levels: number; wall: number; pat: number; roof: 'hip' | 'gable' | 'flat'; roofCol: number; roofPat: number;
  pitch: number; eave: number; trim: number; win: Win; glass: number; base?: number; baseH?: number; frame: number; doors?: number;
}
const W = { white: 0xf0efe9, cream: 0xe9e2cf, pale: 0xdfe3e2, grey: 0xb9bfc2, char: 0x34383e, black: 0x1f2226, green: 0x2f5a45, paleGreen: 0xa9bfae, roofGrey: 0xc7cdcd, roofGreen: 0x7c9a83, brick: 0xa9694c, tan: 0xc3ad8a };
const campus: Style = { h: 3.7, levels: 1, wall: W.white, pat: PAT.boards, roof: 'hip', roofCol: W.roofGrey, roofPat: PAT.roof, pitch: 0.3, eave: 0.55, trim: W.green, win: 'sash', glass: 0x2b3a44, frame: 0xffffff };
const shed: Style = { ...campus, h: 3.4, pat: PAT.corrugated, roof: 'gable', pitch: 0.2, eave: 0.2, win: 'none', trim: 0xd8dcda, doors: W.green };
const industrial: Style = { ...shed, h: 9.5, wall: 0xd5dadc, roofCol: 0xdfe4e6, pitch: 0.07, eave: 0.1, trim: 0x9aa3a8, doors: 0x5f6d78 };
const modern: Style = { ...campus, h: 7.6, levels: 2, wall: W.char, pat: PAT.panels, roof: 'flat', roofCol: 0x55595f, roofPat: 0, pitch: 0, eave: 0, trim: 0x24272b, win: 'ribbon', glass: 0x3d6670, frame: 0x2a2d31 };

/** Styles read off Street View, by OpenStreetMap building id. */
const BY_ID: Record<number, Partial<Style> & { like?: Style }> = {
  // Innovation Park
  187746061: { like: modern, h: 12.2, levels: 3, wall: 0x9fb9b5, win: 'curtain', glass: 0x2f7f86, frame: 0xbfd6d2, roofCol: 0xe4e8e8, trim: 0x7d9694 },
  908243730: { like: modern, h: 13, levels: 3, wall: W.black, win: 'fins', glass: 0x26323c, frame: 0x15171a, roofCol: 0x3a3d42, base: 0x7b5a3c, baseH: 3.6 },
  187746060: { like: modern, h: 7.8, wall: 0x2f343b, win: 'ribbon', glass: 0x4a6b76, frame: 0x8b8f94, roofCol: 0x4a4f56, trim: 0x23262a },
  1133613323: { like: modern, h: 6.2, levels: 1, wall: 0xeceff0, pat: PAT.corrugated, win: 'ribbon', roofCol: 0xf2f4f4, trim: 0xd4d9db, frame: 0x3a3f45 },
  1133613324: { like: modern, h: 6.8, levels: 1, wall: 0xeff2f3, pat: PAT.corrugated, win: 'none', roofCol: 0xf4f6f6, trim: 0xd4d9db },
  453604961: { like: modern, h: 8.4, wall: 0x9ea4a6, win: 'ribbon', glass: 0x33505a, frame: 0x24272b, roofCol: 0xeef0f0, trim: 0xeceeee },
  625519011: { like: industrial, h: 11, wall: 0xbfc6ca, win: 'small' },
  898229498: { like: industrial, h: 15, levels: 3, wall: 0xe6eaeb, win: 'small' },
  // along the railway end of Ruakura Lane
  187749082: { ...{}, wall: 0xf3f2ec, roofCol: 0x9db39f },
  187749096: { wall: 0xf1f1ea, roofCol: 0xb7c4b8, pitch: 0.34 },
  1078681516: { like: shed, h: 6.5, wall: 0xd9dcda, pat: PAT.panels, trim: 0x6e8a72, base: 0xb9bcb8, baseH: 2.4 },
  187749078: { wall: 0xf4f3ef, roofCol: 0xe6e8e8, trim: 0x9e3131, roof: 'hip' },
  187749086: { wall: 0xf4f3ef, roofCol: 0xe6e8e8, trim: 0x9e3131 },
  944080075: { like: shed, h: 4.6, wall: 0x39454f, roofCol: 0x2d6170 },
  // campus north and west
  187746113: { h: 7.4, levels: 2, wall: 0xf2f0e8, pat: PAT.plain, win: 'ribbon', roof: 'flat', roofCol: 0xc9cfcb, base: 0x8d7056, baseH: 0, trim: 0xe9e7de, frame: 0xffffff, glass: 0x355064 },
  187749093: { like: industrial, h: 7, wall: 0xf0f1ee, win: 'small', roofCol: 0xc6d0cb, levels: 2, pitch: 0.12 },
  187749207: { h: 4.2, wall: 0xf4f4ee, roofCol: 0xb8c9bb },
  187746746: { h: 4.4, wall: 0xf2f1ea, roofCol: 0xd9dedb, win: 'ribbon' },
  187749205: { h: 6.4, levels: 2, wall: 0xeeebdc, roofCol: 0x86a487, trim: 0x2f5a45, doors: 0x2f5a45, pitch: 0.36 },
  683645681: { h: 3.8, wall: 0xeeebdc, roofCol: 0x86a487, trim: 0x2f5a45 },
  187749356: { like: industrial, h: 6.2, wall: 0xf5f6f5, roofCol: 0xf0f2f2, win: 'ribbon', levels: 1, pitch: 0.1, trim: 0xdfe3e3 },
  683645668: { h: 3.7, wall: W.tan, pat: PAT.brick, roofCol: 0xa9b9c4, trim: 0xe9e9e4 },
  683645690: { h: 3.9, wall: W.tan, pat: PAT.brick, roofCol: 0x8fa9bd, trim: 0xe9e9e4 },
  187749094: { h: 4.0, wall: 0x9aa6a8, roofCol: 0xf0f1f1, trim: 0x9e3131 },
  187749088: { like: shed },
  683645674: { h: 4.2, wall: 0xe9e4d6, roofCol: 0xb9c4bc, pitch: 0.34, win: 'ribbon' },
  187746114: { h: 4.0, wall: 0xeef0ea, roofCol: 0x9fb8b0, trim: 0x4b8f8c },
  187749083: { like: modern, h: 8.5, wall: 0xd8d2c4, win: 'curtain', glass: 0x37474f, frame: 0x2b2f33, roofCol: 0xb2b8b8 },
};
const isShed = (b: Building) => b.a < 130;

function styleOf(b: Building, c: V2, r: () => number): Style {
  const o = BY_ID[b.id];
  if (o) { const { like, ...rest } = o; return { ...(like ?? campus), ...rest } as Style; }
  if (c.z > 395) { // the houses along Ruakura Road
    const walls = [W.brick, W.tan, W.cream, 0xcfd3cf, 0xb5876a, 0xe4e0d6], roofs = [0x4b4f55, 0x7a4338, 0x5c6b5b, 0x6b5a4c, 0x8a8f93];
    const wall = walls[Math.floor(r() * walls.length)];
    return { ...campus, h: 2.7, wall, pat: wall === W.brick || wall === W.tan || wall === 0xb5876a ? PAT.brick : PAT.boards, roofCol: roofs[Math.floor(r() * roofs.length)], roofPat: PAT.tiles, pitch: 0.42, trim: 0xe8e6e0 };
  }
  if (c.x < -215 && c.z > 60) return { ...industrial, h: b.a > 400 ? 8 : 4 };
  if (c.x > 45 && c.x < 125 && c.z < -160 && c.z > -290) return { ...shed, h: 4.4, wall: [0xe9e4d2, 0xdfe2dc, 0xe6e6e0][Math.floor(r() * 3)], roofCol: [0xd9d6c4, 0xc9d1cd, 0xe0e2de][Math.floor(r() * 3)], pitch: 0.24 }; // the motor workshops
  if (isShed(b)) return { ...shed, h: 2.6 + r() * 0.7, wall: [0xe3e4de, 0xcfd8d2, 0xb7c4c9, 0xd9d2bf][Math.floor(r() * 4)], roofCol: [0xc2cac8, 0x9fb1a6, 0xd9dcda][Math.floor(r() * 3)] };
  return { ...campus, h: b.a > 1000 ? 4.6 : 3.6, wall: [W.white, W.cream, 0xe8ebe6][Math.floor(r() * 3)], roofCol: [W.roofGrey, W.paleGreen, 0xd6dbd9, W.roofGreen][Math.floor(r() * 4)] };
}

interface Edge { a: V2; b: V2; l: number; nx: number; nz: number }
function edgesOf(p: V2[]): Edge[] {
  let area = 0; p.forEach((q, i) => { const n = p[(i + 1) % p.length]; area += q.x * n.z - n.x * q.z; });
  const s = area > 0 ? 1 : -1;
  return p.map((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6; return { a, b, l, nx: (s * (b.z - a.z)) / l, nz: (-s * (b.x - a.x)) / l }; });
}
const along = (e: Edge, t: number): [number, number] => [e.a.x + ((e.b.x - e.a.x) * t) / e.l, e.a.z + ((e.b.z - e.a.z) * t) / e.l];

function windows(B: Builder, e: Edge, s: Style, r: () => number, base: number) {
  const lh = s.h / s.levels, put = (t0: number, t1: number, y0: number, y1: number, col: number, pat: number, out: number) => { const [x0, z0] = along(e, t0), [x1, z1] = along(e, t1); B.wall(x0, z0, x1, z1, y0, y1, e.nx, e.nz, col, pat, out); };
  const glassTone = () => { const k = r(); const c = s.glass; const f = 0.8 + k * 0.5; return ((Math.min(255, ((c >> 16) & 255) * f) | 0) << 16) | ((Math.min(255, ((c >> 8) & 255) * f) | 0) << 8) | (Math.min(255, (c & 255) * f) | 0); };
  if (s.win === 'none' || e.l < 2.4) return;
  if (s.win === 'curtain') {
    const n = Math.max(1, Math.round(e.l / 1.5)), w = e.l / n, rows = s.levels * 2, rh = (s.h - 0.5) / rows;
    put(0, e.l, 0.2, s.h - 0.3, s.frame, PAT.gloss, 0.04);
    for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) put(i * w + 0.05, (i + 1) * w - 0.05, 0.25 + k * rh + 0.05, 0.25 + (k + 1) * rh - 0.05, k % 2 ? 0x4f9a98 : glassTone(), PAT.glass, 0.08);
    return;
  }
  if (s.win === 'fins') {
    put(0.25, e.l - 0.25, 4.1, s.h - 0.7, 0x1a2027, PAT.glass, 0.03);
    const n = Math.max(2, Math.round(e.l / 1.05));
    for (let i = 0; i <= n; i++) { const [x, z] = along(e, (i / n) * (e.l - 0.3) + 0.15); B.box(x + e.nx * 0.18, 3.9, z + e.nz * 0.18, 0.05, s.h - 4.4, 0.2, Math.atan2(e.b.z - e.a.z, e.b.x - e.a.x), 0x2a2e33); }
    put(0.8, e.l - 0.8, 0.3, 3.1, 0x27323a, PAT.glass, 0.05);
    return;
  }
  for (let k = 0; k < s.levels; k++) {
    const y = k * lh + (k === 0 ? base * 0 : 0);
    if (s.win === 'ribbon') {
      if (e.l < 3.5) continue;
      const y0 = y + lh * 0.3, y1 = y + lh * 0.72, n = Math.max(1, Math.round((e.l - 1.2) / 1.7)), w = (e.l - 1.2) / n;
      put(0.5, e.l - 0.5, y0 - 0.09, y1 + 0.09, s.frame, PAT.gloss, 0.04);
      for (let i = 0; i < n; i++) put(0.6 + i * w + 0.05, 0.6 + (i + 1) * w - 0.05, y0, y1, glassTone(), PAT.glass, 0.08);
    } else {
      const sm = s.win === 'small', gap = sm ? 5.5 : 2.9, ww = sm ? 1.2 : 1.25, n = Math.floor((e.l - 1) / gap);
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) * e.l) / n, y0 = y + lh * (sm ? 0.55 : 0.3), y1 = Math.min(y + lh - 0.35, y0 + (sm ? 0.9 : 1.45));
        put(t - ww / 2 - 0.12, t + ww / 2 + 0.12, y0 - 0.12, y1 + 0.12, s.frame, PAT.gloss, 0.05);
        put(t - ww / 2, t - 0.03, y0, (y0 + y1) / 2 - 0.03, glassTone(), PAT.glass, 0.09); put(t + 0.03, t + ww / 2, y0, (y0 + y1) / 2 - 0.03, glassTone(), PAT.glass, 0.09);
        put(t - ww / 2, t - 0.03, (y0 + y1) / 2 + 0.03, y1, glassTone(), PAT.glass, 0.09); put(t + 0.03, t + ww / 2, (y0 + y1) / 2 + 0.03, y1, glassTone(), PAT.glass, 0.09);
      }
    }
  }
}

function hipRoof(B: Builder, b: Building, es: Edge[], s: Style) {
  const y = (d: number) => s.h + d * s.pitch;
  for (const f of b.r ?? []) {
    const pts: [number, number, number][] = []; for (let i = 0; i < f.length; i += 3) pts.push([f[i], y(f[i + 2]), f[i + 1]]);
    // plane axes: along the eave and up the slope
    let ei = 0, best = -1; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (f[i * 3 + 2] < 0.05 && f[((i + 1) % pts.length) * 3 + 2] < 0.05) { const l = Math.hypot(q[0] - p[0], q[2] - p[2]); if (l > best) { best = l; ei = i; } } });
    const p0 = pts[ei], p1 = pts[(ei + 1) % pts.length], l = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) || 1, ux = (p1[0] - p0[0]) / l, uz = (p1[2] - p0[2]) / l;
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length - p0[0], cz = pts.reduce((a, p) => a + p[2], 0) / pts.length - p0[2];
    const sg = -uz * cx + ux * cz > 0 ? 1 : -1, ix = -uz * sg, iz = ux * sg, k = 1 / Math.hypot(1, s.pitch);
    const n: [number, number, number] = [-ix * s.pitch * k, k, -iz * s.pitch * k];
    const uv = (p: [number, number, number]) => [(p[0] - p0[0]) * ux + (p[2] - p0[2]) * uz, (p[0] - p0[0]) * ix + (p[2] - p0[2]) * iz];
    // ear clipping for the (sometimes concave) face
    const V = pts.map(uv), id = V.map((_, i) => i);
    let ar = 0; V.forEach((p, i) => { const q = V[(i + 1) % V.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar < 0) id.reverse();
    const cr = (a: number[], b2: number[], c: number[]) => (b2[0] - a[0]) * (c[1] - a[1]) - (b2[1] - a[1]) * (c[0] - a[0]);
    let guard = 0;
    while (id.length > 2 && guard++ < 200) {
      let cut = -1;
      for (let i = 0; i < id.length && cut < 0; i++) {
        const a = V[id[(i + id.length - 1) % id.length]], c = V[id[i]], d = V[id[(i + 1) % id.length]];
        if (cr(a, c, d) <= 1e-9 && id.length > 3) continue;
        if (id.some((q, j) => j !== i && j !== (i + 1) % id.length && j !== (i + id.length - 1) % id.length && cr(a, c, V[q]) > 1e-6 && cr(c, d, V[q]) > 1e-6 && cr(d, a, V[q]) > 1e-6)) continue;
        cut = i;
      }
      if (cut < 0) cut = 0;
      const i0 = id[(cut + id.length - 1) % id.length], i1 = id[cut], i2 = id[(cut + 1) % id.length];
      B.tri(pts[i0], pts[i1], pts[i2], n, s.roofCol, s.roofPat, V[i0], V[i1], V[i2]);
      id.splice(cut, 1);
    }
  }
  eaves(B, es, s, () => s.h);
}
/** overhanging eaves, fascia and soffit around the footprint */
function eaves(B: Builder, es: Edge[], s: Style, top: (x: number, z: number) => number) {
  if (s.eave <= 0) return;
  const n = es.length, out = es.map((e, i) => {
    const p = es[(i + n - 1) % n], d = 1 + p.nx * e.nx + p.nz * e.nz, k = Math.min(2.2, 1 / Math.max(0.25, d));
    return { x: e.a.x + (p.nx + e.nx) * k * s.eave, z: e.a.z + (p.nz + e.nz) * k * s.eave };
  });
  const dy = s.eave * s.pitch, fas = 0.2;
  es.forEach((e, i) => {
    const o0 = out[i], o1 = out[(i + 1) % n], ya = top(e.a.x, e.a.z), yb = top(e.b.x, e.b.z);
    const k = 1 / Math.hypot(1, s.pitch);
    B.quad([o0.x, ya - dy, o0.z], [o1.x, yb - dy, o1.z], [e.b.x, yb, e.b.z], [e.a.x, ya, e.a.z], [e.nx * s.pitch * k, k, e.nz * s.pitch * k], s.roofCol, s.roofPat, [[0, 0], [e.l, 0], [e.l, s.eave], [0, s.eave]]);
    B.quad([o0.x, ya - dy - fas, o0.z], [o1.x, yb - dy - fas, o1.z], [o1.x, yb - dy, o1.z], [o0.x, ya - dy, o0.z], [e.nx, 0, e.nz], s.trim);
    B.quad([o0.x, ya - dy - fas, o0.z], [o1.x, yb - dy - fas, o1.z], [e.b.x, yb - dy - fas, e.b.z], [e.a.x, ya - dy - fas, e.a.z], [0, -1, 0], 0xd9d8d2);
  });
}
function gableRoof(B: Builder, p: V2[], es: Edge[], s: Style): boolean {
  if (p.length !== 4) return false;
  const i0 = es[0].l >= es[1].l ? 0 : 1, long = es[i0], half = es[(i0 + 1) % 4].l / 2, rise = half * s.pitch;
  const e1 = es[(i0 + 1) % 4], e2 = es[(i0 + 2) % 4], e3 = es[(i0 + 3) % 4];
  const m1 = { x: (e1.a.x + e1.b.x) / 2, z: (e1.a.z + e1.b.z) / 2 }, m3 = { x: (e3.a.x + e3.b.x) / 2, z: (e3.a.z + e3.b.z) / 2 };
  const y = s.h, k = 1 / Math.hypot(1, s.pitch), o = 0.25, ux = (long.b.x - long.a.x) / long.l, uz = (long.b.z - long.a.z) / long.l;
  const side = (e: Edge, ra: V2, rb: V2, sg: number) => { // e runs a->b, ridge ra beside a
    const ax = e.a.x - ux * o * sg, az = e.a.z - uz * o * sg, bx = e.b.x + ux * o * sg, bz = e.b.z + uz * o * sg;
    const A: [number, number, number] = [ax + e.nx * o, y - o * s.pitch, az + e.nz * o], C: [number, number, number] = [bx + e.nx * o, y - o * s.pitch, bz + e.nz * o];
    B.quad(A, C, [rb.x + ux * o * sg, y + rise, rb.z + uz * o * sg], [ra.x - ux * o * sg, y + rise, ra.z - uz * o * sg], [e.nx * s.pitch * k, k, e.nz * s.pitch * k], s.roofCol, s.roofPat, [[0, 0], [e.l, 0], [e.l, half], [0, half]]);
    B.quad([A[0], A[1] - 0.18, A[2]], [C[0], C[1] - 0.18, C[2]], C, A, [e.nx, 0, e.nz], s.trim);
  };
  side(long, m3, m1, 1); side(e2, m1, m3, -1);
  for (const [e, m] of [[e1, m1], [e3, m3]] as [Edge, V2][]) {
    B.tri([e.a.x, y, e.a.z], [e.b.x, y, e.b.z], [m.x, y + rise, m.z], [e.nx, 0, e.nz], s.wall, s.pat, [0, y], [e.l, y], [e.l / 2, y + rise]);
    const q = 0.27;
    for (const c of [e.a, e.b]) B.bar([c.x + e.nx * q, y, c.z + e.nz * q], [m.x + e.nx * q, y + rise + 0.02, m.z + e.nz * q], 0.2, s.trim);
  }
  return true;
}
function flatRoof(B: Builder, p: V2[], es: Edge[], s: Style, y = s.h) {
  // parapet cap and a sunken roof (fan from the centroid is fine for these mostly convex blocks; ear-clip otherwise)
  const pts = p.slice(); let guard = 0;
  let area = 0; pts.forEach((q, i) => { const n = pts[(i + 1) % pts.length]; area += q.x * n.z - n.x * q.z; }); if (area < 0) pts.reverse();
  const cr = (a: V2, b: V2, c: V2) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  while (pts.length > 2 && guard++ < 300) {
    let cut = pts.length === 3 ? 1 : -1;
    for (let i = 0; i < pts.length && cut < 0; i++) {
      const a = pts[(i + pts.length - 1) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
      if (cr(a, b, c) <= 0) continue;
      if (pts.some(q => q !== a && q !== b && q !== c && cr(a, b, q) > 0 && cr(b, c, q) > 0 && cr(c, a, q) > 0)) continue;
      cut = i;
    }
    if (cut < 0) cut = 0;
    const a = pts[(cut + pts.length - 1) % pts.length], b = pts[cut], c = pts[(cut + 1) % pts.length];
    B.tri([a.x, y - 0.25, a.z], [b.x, y - 0.25, b.z], [c.x, y - 0.25, c.z], [0, 1, 0], s.roofCol, PAT.concrete, [a.x, a.z], [b.x, b.z], [c.x, c.z]);
    pts.splice(cut, 1);
  }
  for (const e of es) {
    const t = 0.3, u = [(e.b.x - e.a.x) / e.l, (e.b.z - e.a.z) / e.l];
    const mx = (e.a.x + e.b.x) / 2 - e.nx * (t / 2 - 0.06), mz = (e.a.z + e.b.z) / 2 - e.nz * (t / 2 - 0.06);
    B.box(mx, y - 0.45, mz, e.l / 2 + 0.05, 0.5, t / 2, Math.atan2(u[1], u[0]), s.trim, PAT.gloss);
  }
}

export interface Placed { b: Building; c: V2; es: Edge[]; s: Style }

export function buildBuildings(B: Builder): Map<number, Placed> {
  const out = new Map<number, Placed>();
  for (const b of SITE.buildings) {
    const p = pairs(b.p), r = seeded(b.id), es = edgesOf(p), c = { x: p.reduce((a, q) => a + q.x, 0) / p.length, z: p.reduce((a, q) => a + q.z, 0) / p.length };
    if (b.id === 1074964484) { reservoir(B, c); continue; }
    if (c.x < -365 && c.z > -30 && c.z < 60 && b.p.length > 60) { silo(B, c, Math.sqrt(b.a / Math.PI)); continue; }
    if (b.id === 944080070) { silo(B, c, 7.4, 13, 0xe9edee); continue; }
    const s = styleOf(b, c, r);
    out.set(b.id, { b, c, es, s });
    const base = s.baseH ?? 0;
    for (const e of es) {
      if (e.l < 0.05) continue;
      if (base) B.wall(e.a.x, e.a.z, e.b.x, e.b.z, 0, base, e.nx, e.nz, s.base!, PAT.boards);
      B.wall(e.a.x, e.a.z, e.b.x, e.b.z, base, s.h, e.nx, e.nz, s.wall, s.pat);
      if (s.pat === PAT.boards || s.pat === PAT.brick) B.wall(e.a.x, e.a.z, e.b.x, e.b.z, 0, 0.42, e.nx, e.nz, 0x8b8d89, PAT.concrete, 0.04);
      if (b.d < 240 || s.levels > 1) windows(B, e, s, r, base);
    }
    if (s.roof === 'flat') flatRoof(B, p, es, s);
    else if (!(s.roof === 'gable' && gableRoof(B, p, es, s))) hipRoof(B, b, es, s.roof === 'gable' ? { ...s, pitch: Math.min(s.pitch, 0.16) } : s);
    // doors: roller doors on sheds, a panelled door on everything else
    const byLen = [...es].sort((q, w) => w.l - q.l), e = byLen[0];
    if (s.doors !== undefined && e.l > 4) {
      const n = Math.max(1, Math.floor(e.l / 7)), w = s.h > 6 ? 4.4 : 2.6, hh = Math.min(s.h - 0.5, s.h > 6 ? 4.8 : 2.6);
      for (let i = 0; i < n; i++) { const t = ((i + 0.5) * e.l) / n, [x0, z0] = along(e, t - w / 2), [x1, z1] = along(e, t + w / 2); B.wall(x0, z0, x1, z1, 0.02, hh, e.nx, e.nz, s.doors, PAT.boards, 0.1); }
    } else if (s.win !== 'curtain' && s.win !== 'fins' && b.d < 200) {
      const [x0, z0] = along(e, e.l / 2 - 0.55), [x1, z1] = along(e, e.l / 2 + 0.55);
      B.wall(x0, z0, x1, z1, 0, 2.2, e.nx, e.nz, s.trim, PAT.gloss, 0.12);
    }
  }
  tower(B); landmarks(B, out);
  return out;
}

function reservoir(B: Builder, c: V2) { B.cyl(c.x, 0, c.z, 23.2, 23.2, 7.5, 64, 0xc9c7bf, PAT.concrete, false); B.cyl(c.x, 7.5, c.z, 23.7, 0.4, 2.2, 64, 0xdedcd4, 0, false); }
function silo(B: Builder, c: V2, r: number, h = 14, col = 0xdde1e2) { B.cyl(c.x, 0, c.z, r, r, h, 28, col, PAT.corrugated, false); B.cyl(c.x, h, c.z, r, 0.3, r * 0.45, 28, 0xcfd5d7, 0, false); }

/** The seven-storey research tower behind the main block. */
function tower(B: Builder) {
  const x = -133, z = -289, hx = 9, hz = 13, rot = 0.17, H = 26, F = 7;
  B.box(x, 0, z, hx, H, hz, rot, 0xf3f2ec, PAT.plain, 0xb8bcbb);
  const c = Math.cos(rot), s = Math.sin(rot);
  const faces: [number, number, number, number, number][] = [[1, 0, hx, hz, 0], [-1, 0, hx, hz, 0], [0, 1, hz, hx, 1], [0, -1, hz, hx, 1]];
  for (const [fx, fz, off, half] of faces) {
    const nx = fx * c - fz * s, nz = fx * s + fz * c, tx = -nz, tz = nx, cx = x + nx * off, cz = z + nz * off;
    const bays = Math.round((half * 2) / 4.4), w = (half * 2) / bays;
    for (let i = 0; i < bays; i++) for (let k = 1; k < F; k++) {
      const a = -half + i * w + 0.35, b = a + w - 0.7, y = (k * H) / F, mid = bays > 4 && (i === 2 || i === 3);
      const P = (t: number): [number, number] => [cx + tx * t, cz + tz * t];
      if (mid) { const [x0, z0] = P(a + 0.5), [x1, z1] = P(b - 0.5); B.wall(x0, z0, x1, z1, y + 1.3, y + 2.4, nx, nz, 0x2f4252, PAT.glass, 0.06); continue; }
      const [x0, z0] = P(a), [x1, z1] = P(b);
      B.wall(x0, z0, x1, z1, y + 0.15, y + 1.35, nx, nz, 0xa39a8a, PAT.aggregate, 0.05);
      B.wall(x0, z0, x1, z1, y + 1.4, y + 3.0, nx, nz, 0xffffff, PAT.gloss, 0.04);
      const m = P((a + b) / 2);
      B.wall(x0, z0, m[0], m[1], y + 1.5, y + 2.9, nx, nz, 0x33506a, PAT.glass, 0.08); B.wall(m[0], m[1], x1, z1, y + 1.5, y + 2.9, nx, nz, 0x2b4458, PAT.glass, 0.08);
    }
  }
  B.box(x, H, z, hx + 0.3, 0.5, hz + 0.3, rot, 0xe7e6df); B.box(x - 1, H, z + 2, 3, 2.6, 4, rot, 0xdedfd8);
  for (const [a, b, h] of [[2, -6, 5], [4, 3, 3.6], [-4, 7, 6], [-5, -3, 3]]) B.bar([x + a, H, z + b], [x + a, H + h, z + b], 0.12, 0xd6d9da);
}

const face = (p: Placed, nx: number, nz: number) => { let best = p.es[0], bs = -1e9; for (const e of p.es) { const q = (e.nx * nx + e.nz * nz) * 30 + Math.min(e.l, 25) + ((e.a.x + e.b.x) / 2 * nx + (e.a.z + e.b.z) / 2 * nz) * 0.6; if (q > bs) { bs = q; best = e; } } return best; };

/** Details that make the hero buildings recognisable. */
function landmarks(B: Builder, m: Map<number, Placed>) {
  // the timber-framed office block along the avenue: big overhanging roof on raking posts, rust-coloured screens
  const t = m.get(187746060);
  if (t) for (const e of t.es) if (e.l > 7) {
    const n = Math.floor(e.l / 6);
    for (let i = 0; i <= n; i++) {
      const [x, z] = along(e, Math.min(e.l - 0.2, (i * e.l) / n + 0.1));
      B.bar([x + e.nx * 0.9, 0, z + e.nz * 0.9], [x + e.nx * 1.9, t.s.h - 0.1, z + e.nz * 1.9], 0.28, 0x8a6a48);
      if (i % 3 === 1 && i < n) { const [x0, z0] = along(e, (i * e.l) / n + 0.8), [x1, z1] = along(e, (i * e.l) / n + 4.8); B.wall(x0, z0, x1, z1, 4.4, 7.1, e.nx, e.nz, 0x9d4531, PAT.boards, 0.35); }
    }
    const a = Math.atan2(e.b.z - e.a.z, e.b.x - e.a.x);
    B.box((e.a.x + e.b.x) / 2 + e.nx * 1.1, t.s.h - 0.05, (e.a.z + e.b.z) / 2 + e.nz * 1.1, e.l / 2 + 1.2, 0.3, 1.4, a, 0x3d4248, PAT.gloss);
  }
  // tan-brown aggregate panels between the windows of the main research block
  const r = m.get(187746113);
  if (r) for (const e of r.es) if (e.l > 5) for (const y of [0.35, 4.0]) { const [x0, z0] = along(e, 0.5), [x1, z1] = along(e, e.l - 0.5); B.wall(x0, z0, x1, z1, y, y + 0.72, e.nx, e.nz, 0x937761, PAT.aggregate, 0.05); }
  // white silver-clad cafe entrance canopy
  const w = m.get(1133613323);
  if (w) { const e = face(w, 0.2, 1); const x = (e.a.x + e.b.x) / 2, z = (e.a.z + e.b.z) / 2, a = Math.atan2(e.b.z - e.a.z, e.b.x - e.a.x); B.box(x + e.nx * 2.4, 3.1, z + e.nz * 2.4, 5, 0.25, 2.4, a, 0x2a2d31, PAT.gloss); for (const s of [-4.4, 4.4]) B.bar([x + e.nx * 4.4 + Math.cos(a) * s, 0, z + e.nz * 4.4 + Math.sin(a) * s], [x + e.nx * 4.4 + Math.cos(a) * s, 3.1, z + e.nz * 4.4 + Math.sin(a) * s], 0.14, 0x2a2d31); }
}

/** Joke versions of the names on the buildings (no real logos or trade names). */
export function buildingSigns(S: Signs, m: Map<number, Placed>) {
  const put = (id: number, nx: number, nz: number, look: SignLook, w: number, h: number, y?: number, shift = 0) => {
    const p = m.get(id); if (!p) return;
    const e = face(p, nx, nz), [x, z] = along(e, e.l * (0.5 + shift));
    S.add(look, x + e.nx * 0.42, y ?? p.s.h - h * 0.5 - 0.55, z + e.nz * 0.42, Math.atan2(e.nz, e.nx), Math.min(w, e.l * 0.95), h);
  };
  put(187746061, 0.95, 0.2, { bg: '#1c3a63', fg: '#ffffff', text: 'OMG', sub: 'Oh My Goodness Insurance' }, 5, 2.4, 10.4);
  put(187746061, -0.3, 1, { bg: '#1c3a63', fg: '#ffffff', text: 'OMG', sub: 'Oh My Goodness Insurance' }, 5, 2.4, 10.4);
  put(908243730, 0, -1, { bg: '#1f2226', fg: '#ffffff', text: 'SkyPint', sub: 'level 3: the good fridge' }, 5.4, 2.4, 11, -0.28);
  put(908243730, -1, 0, { bg: '#1f2226', fg: '#ffffff', text: 'SkyPint' }, 5, 1.8, 11.2);
  put(187746060, 1, 0.2, { bg: '#2f343b', fg: '#f2c14e', text: 'ToruTickTock', sub: 'innovation, on time-ish' }, 8, 1.7, 6.2);
  put(1133613323, 0, 1, { bg: '#2a2d31', fg: '#ffffff', text: 'LEAVE EATERY', icon: '☕', sub: 'flat whites and exits' }, 8, 1.7, 4.9);
  put(1133613324, 0, 1, { bg: '#eff2f3', fg: '#2c5fa8', text: 'Park Central-ish' }, 7, 1.3);
  put(453604961, 0.2, 1, { bg: '#3a3e44', fg: '#ffffff', text: 'TETRA SNACK', sub: 'it folds, it pours' }, 9, 1.9, 7.2);
  put(625519011, 0, 1, { bg: '#ffffff', fg: '#2e8b57', text: 'Food Imagination Waikato' }, 14, 2.0, 9);
  put(898229498, 0.2, 1, { bg: '#ffffff', fg: '#1c4f9c', text: 'MALADY DAIRIES', sub: 'udderly average since 2019', icon: '🐄' }, 16, 3.2, 12);
  put(1078681516, 1, 0, { bg: '#e8e4d6', fg: '#c25a1a', text: 'Pumpkin Club', sub: 'formerly squash', icon: '🎃' }, 6, 1.6, 4.4);
  put(187749096, 1, 0, { bg: '#9b2f2f', fg: '#ffffff', text: 'RUAKURA CAMPUS CLUB-ISH' }, 7, 0.8, 2.9);
  put(187746113, 0.9, -0.3, { bg: '#f2f0e8', fg: '#2f7a3d', text: 'EggResearch', icon: '🥚', sub: 'which came first? funding' }, 8, 1.7, 8.1);
  put(187749207, 1, 0, { bg: '#ffffff', fg: '#d2502e', text: 'Shed of the Year' }, 4, 0.9, 3.1);
  put(187746746, 0, -1, { bg: '#ffffff', fg: '#d0457a', text: 'CakeTest Pacific', icon: '🎂', sub: 'someone has to' }, 7, 1.5, 3.2);
  put(187749205, 0, -1, { bg: '#eeebdc', fg: '#2f5a45', text: 'UNBALANCE ME' }, 7, 1.1, 5.6, 0.2);
  put(187749356, 1, 0, { bg: '#ffffff', fg: '#5a8f2e', text: 'Plants vs Food Research', icon: '🥝' }, 12, 1.5, 5.1);
  put(187746114, 0, -1, { bg: '#ffffff', fg: '#7b3fb0', text: 'Blundernauts', icon: '🚀', sub: 'small explorers' }, 7, 1.5, 3.0);
  put(683645668, 0, 1, { bg: '#ffffff', fg: '#2a4a8a', text: 'Abe Lincoln Agritech', icon: '🎩' }, 7, 1.1, 2.9);
  put(683645690, 0, 1, { bg: '#ffffff', fg: '#333333', text: 'MP3 Solutions', icon: '🎵' }, 6, 1.1, 3.0);
  put(683645663, 0, 1, { bg: '#ffffff', fg: '#b03a2e', text: 'Research Meowtors', icon: '🐈' }, 7, 1.2, 3.4);
  put(187749080, 0, 1, { bg: '#ffffff', fg: '#b03a2e', text: 'Research Meowtors', icon: '🐈' }, 7, 1.2, 3.4);
  put(187749083, 0.4, -1, { bg: '#d6322e', fg: '#ffd23f', text: 'CHEFS HQ', sub: 'scrum-ptious', icon: '👨‍🍳' }, 9, 2.0, 7.2);
}
