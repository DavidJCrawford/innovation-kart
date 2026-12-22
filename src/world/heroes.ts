import { seeded, type V2 } from '../game/site';
import { Builder, PAT } from './materials';

/**
 * The two buildings either side of the Melody Lane corner, modelled face by face from photographs.
 * Every face is measured left to right as seen from outside, in metres, with heights from the ground.
 */
type P3 = [number, number, number];
class Face {
  readonly l: number; readonly ux: number; readonly uz: number; readonly nx: number; readonly nz: number; readonly rot: number;
  constructor(private B: Builder, readonly a: V2, readonly b: V2) {
    this.l = Math.hypot(b.x - a.x, b.z - a.z); this.ux = (b.x - a.x) / this.l; this.uz = (b.z - a.z) / this.l;
    this.nx = -this.uz; this.nz = this.ux; this.rot = Math.atan2(this.uz, this.ux);
  }
  at(t: number, y: number, out = 0): P3 { return [this.a.x + this.ux * t + this.nx * out, y, this.a.z + this.uz * t + this.nz * out]; }
  rect(t0: number, t1: number, y0: number, y1: number, col: number, pat: number = PAT.plain, out = 0) {
    const p = this.at(t0, 0), q = this.at(t1, 0); this.B.wall(p[0], p[2], q[0], q[2], y0, y1, this.nx, this.nz, col, pat, out);
  }
  /** a solid block standing between two distances out from the wall */
  block(t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, col: number, pat: number = PAT.plain) {
    const c = this.at((t0 + t1) / 2, 0, (o0 + o1) / 2); this.B.box(c[0], y0, c[2], (t1 - t0) / 2, y1 - y0, (o1 - o0) / 2, this.rot, col, pat);
    if (y0 > 2 && o1 - o0 > 0.9) this.B.quad(this.at(t0, y0, o0), this.at(t1, y0, o0), this.at(t1, y0, o1), this.at(t0, y0, o1), [0, -1, 0], col, PAT.plain); // seen from below
  }
  bar(t0: number, y0: number, o0: number, t1: number, y1: number, o1: number, w: number, col: number, pat: number = PAT.gloss) { this.B.bar(this.at(t0, y0, o0), this.at(t1, y1, o1), w, col, pat); }
  /** cladding with level ribs and a top edge that follows the roof */
  clad(t0: number, t1: number, y0: number, top: (t: number) => number, col: number, out = 0) {
    this.B.quad(this.at(t0, y0, out), this.at(t1, y0, out), this.at(t1, top(t1), out), this.at(t0, top(t0), out), [this.nx, 0, this.nz], col, PAT.corrugated, [[y0, t0], [y0, t1], [top(t1), t1], [top(t0), t0]]);
  }
  /** a flight of steps; o0..o1 is its width, measured out from the wall */
  stairs(t0: number, y0: number, t1: number, y1: number, o0: number, o1: number, col: number, under: number) {
    const n = Math.round(Math.abs(y1 - y0) / 0.18);
    for (let i = 0; i < n; i++) { const a = t0 + ((t1 - t0) * i) / n, b = t0 + ((t1 - t0) * (i + 1)) / n, y = y0 + ((y1 - y0) * (i + 1)) / n; this.block(Math.min(a, b), Math.max(a, b), y - 0.09, y, o0, o1, col); }
    for (const o of [o0, o1]) this.bar(t0, y0 - 0.05, o, t1, y1 - 0.05, o, 0.16, under);
  }
  /** a metal railing, level or sloping */
  rail(t0: number, y0: number, o0: number, t1: number, y1: number, o1: number, col: number, gap = 0.2) {
    const n = Math.max(1, Math.round(Math.hypot(t1 - t0, o1 - o0) / gap));
    this.bar(t0, y0 + 1.05, o0, t1, y1 + 1.05, o1, 0.07, col); this.bar(t0, y0 + 0.12, o0, t1, y1 + 0.12, o1, 0.05, col);
    for (let i = 0; i <= n; i++) { const k = i / n, t = t0 + (t1 - t0) * k, y = y0 + (y1 - y0) * k, o = o0 + (o1 - o0) * k; this.bar(t, y, o, t, y + 1.05, o, i % 8 === 0 || i === n ? 0.07 : 0.028, col); }
  }
}
const tint = (c: number, f: number) => [16, 8, 0].reduce((o, s) => o | (Math.min(255, ((c >> s) & 255) * f) | 0) << s, 0);

// ---------------------------------------------------------------- the glass insurance office
const GLASS = 0x579c9f, SPANDREL = 0x8cc4b8, MULLION = 0xd3dfdc, CONCRETE = 0xa39c90, SHADE = 0x85807a;
type Row = [height: number, spandrel: boolean];

export function glassOffice(B: Builder, p: V2[]) {
  const r = seeded(61), H = 12.2, face = (i: number) => new Face(B, p[i], p[(i + 1) % p.length]);
  // ground floor, band, first floor, band, second floor, and a parapet of paler glass
  const floors: Row[] = [[3.2, false], [0.95, true], [3.0, false], [0.95, true], [2.9, false], [1.2, true]];
  const glazing = (f: Face, t0: number, t1: number, cols: number, rows: Row[], bar = 0.05, ledge = 0) => {
    f.rect(t0, t1, 0, H, MULLION, PAT.gloss, 0.03);
    const w = (t1 - t0) / cols; let y = 0;
    for (const [h, s] of rows) {
      for (let i = 0; i < cols; i++) f.rect(t0 + i * w + 0.035, t0 + (i + 1) * w - 0.035, y + bar, y + h - bar, tint(s ? SPANDREL : GLASS, 0.82 + r() * 0.36), PAT.glass, 0.07);
      y += h; if (ledge) f.block(t0, t1, y - 0.07, y + 0.05, 0, ledge, 0xeef3f1, PAT.gloss);
    }
  };
  const lifts: Row[] = Array.from({ length: 9 }, (_, i): Row => [H / 9, i === 8]);

  // main front to Melody Lane, then the wing with the entrance
  glazing(face(7), 0, face(7).l, 13, floors);
  glazing(face(1), 0, face(1).l, 23, floors);
  glazing(face(0), 0, face(0).l, 13, floors);
  for (const i of [2, 3, 4]) glazing(face(i), 0, face(i).l, Math.max(1, Math.round(face(i).l / 1.3)), floors);
  for (const i of [0, 1, 5, 6, 8]) B.box(p[i].x, 0, p[i].z, 0.13, H, 0.13, face(1).rot, MULLION, PAT.gloss); // corner posts
  { // side of the wing: four wide bays with strong white transoms, a ladder of small panes, a concrete pier
    const f = face(6), end = f.l;
    glazing(f, 0, end - 2.1, 4, lifts, 0.05, 0.16); glazing(f, end - 2.1, end - 1.25, 1, Array.from({ length: 16 }, (): Row => [H / 16, false]));
    f.block(end - 1.25, end + 0.05, 0, H + 0.55, -0.4, 0.3, CONCRETE, PAT.concrete);
  }
  { // entrance front: sun louvres over a white canopy and sliding doors
    const f = face(5);
    glazing(f, 0, f.l, 5, lifts, 0.05, 0.1);
    for (let y = 3.95; y < H - 0.5; y += 0.27) f.block(1.8, 7.7, y, y + 0.05, 0.35, 0.62, 0xaab4b6, PAT.gloss);
    for (const t of [1.85, 4.75, 7.65]) f.block(t - 0.04, t + 0.04, 3.8, H - 0.35, 0.3, 0.4, 0x8d9799, PAT.gloss);
    f.block(-1.3, 6.9, 3.25, 3.72, 0.02, 2.6, 0xeef1f1, PAT.gloss);
    f.rect(1.6, 6.4, 0.05, 2.75, 0x1f3034, PAT.glass, 0.12); for (const t of [1.6, 4, 6.4]) f.block(t - 0.05, t + 0.05, 0, 2.8, 0.1, 0.18, 0xdfe5e4, PAT.gloss);
    f.block(-1.1, -0.98, 0, 3.25, 2.3, 2.42, 0x4d5557, PAT.gloss);
  }
  { // the end facing the avenue: glass turning the corner, then concrete with an open stair under a flying roof
    const f = face(8), L = f.l, slot = L - 5.7;
    glazing(f, 0, 2.3, 3, floors);
    f.rect(2.3, slot, 0, H, CONCRETE, PAT.concrete, 0.05);
    glazing(f, slot, slot + 1.15, 1, floors);
    f.block(slot + 1.15, L + 0.12, 0, H + 0.75, -0.35, 0.22, CONCRETE, PAT.concrete); // the tall slab at the back corner
    f.block(L + 0.02, L + 0.14, 0, H + 0.8, -0.38, 0.26, 0xe9e9e4);
    const S0 = 2.9, S1 = 4.5, N0 = 7.6, N1 = 8.9, IN = 0.25, MID = 1.4, OUT = 2.6, F = [0, 4.15, 8.1];
    for (let k = 0; k < 2; k++) {
      const y = F[k], top = F[k + 1], half = (y + top) / 2;
      f.stairs(S1, y, N0, half, IN, MID - 0.05, 0x8f9391, 0x5a5d5e);         // away from the front, beside the wall
      f.block(N0, N1, half - 0.18, half, IN, OUT, 0x6b6e6e, PAT.concrete);
      f.stairs(N0, half, S1, top, MID + 0.05, OUT, 0x4a4d4f, 0x3a3d3f);       // and back again on the outside
      f.block(S0, S1, top - 0.2, top, 0.05, OUT, 0x75787a, PAT.concrete);     // landing at each floor
      // pale screens round the landings and up the outer flight
      const screen = 0xb9c6b6;
      f.block(S0 - 0.03, S0 + 0.03, top - 0.15, top + 1.15, 0.1, OUT, screen, PAT.gloss); f.block(S0, S1, top - 0.15, top + 1.15, OUT - 0.03, OUT + 0.03, screen, PAT.gloss);
      f.block(N1 - 0.03, N1 + 0.03, half - 0.1, half + 1.1, IN, OUT, screen, PAT.gloss); f.block(N0, N1, half - 0.1, half + 1.1, OUT - 0.03, OUT + 0.03, screen, PAT.gloss);
      const a = f.at(N0, half - 0.12, OUT), b = f.at(S1, top - 0.12, OUT), c: P3 = [b[0], b[1] + 1.25, b[2]], d: P3 = [a[0], a[1] + 1.25, a[2]];
      for (const s of [1, -1]) B.quad(a, b, c, d, [f.nx * s, 0, f.nz * s], screen, PAT.gloss);
      f.rail(S1, y, MID, N0, half, MID, 0x9aa09e, 0.4);
      f.rect(3.1, 4.1, top, top + 2.15, SHADE, PAT.gloss, 0.09);              // the door out
      f.block(4.75, 4.95, top + 2.2, top + 2.45, 0.05, 0.2, 0xd8d6cc);        // bulkhead lamp
    }
    f.rect(3.1, 4.1, 0, 2.15, SHADE, PAT.gloss, 0.09);
    for (const [t, o] of [[S1 + 0.1, MID], [S1 + 1.5, OUT + 0.05]]) f.bar(t, 0, o, t, H - 1, o, 0.16, 0x4c5a53);
    f.block(2.35, 9.6, H - 1.05, H - 0.72, 0, 4.7, 0xc9c6bd, PAT.concrete); f.rect(2.35, 9.6, H - 1.05, H - 0.72, 0x8b8f8e, PAT.gloss, 4.72);
  }
  { // the back, to the railway: white panels, long strips of window, grey metal fascia
    const f = face(9), L = f.l, bay = L / 9;
    f.rect(0, L, 0, H, 0xf3f4f2, PAT.plain, 0.02);
    for (const [y0, y1] of [[0.95, 2.75], [4.75, 6.6], [8.75, 10.65]]) {
      f.rect(0.35, L - 0.35, y0 - 0.06, y1 + 0.06, 0x4e5a5b, PAT.gloss, 0.05);
      const n = Math.round((L - 0.8) / 1.18), w = (L - 0.8) / n;
      for (let i = 0; i < n; i++) f.rect(0.4 + i * w + 0.04, 0.4 + (i + 1) * w - 0.04, y0, y1, tint(i % 5 === 3 ? 0x4fa08f : 0x2f656d, 0.8 + r() * 0.4), PAT.glass, 0.09);
    }
    for (let i = 1; i < 9; i++) f.block(i * bay - 0.05, i * bay + 0.05, 0, H - 1.4, 0.05, 0.17, i % 3 ? 0xd3d7d6 : 0xa9afb0, PAT.gloss);
    // a glazed double bay with a little balcony
    f.rect(bay * 3 + 0.2, bay * 4 - 0.2, 3.95, 6.6, 0x2c5f60, PAT.glass, 0.11); f.block(bay * 3 + 0.1, bay * 4 - 0.1, 3.75, 3.95, 0, 1.1, 0xdfe2e1); f.block(bay * 3 + 0.1, bay * 4 - 0.1, 3.95, 4.95, 1.05, 1.1, 0x9cc3b4, PAT.gloss);
    f.block(-0.05, L + 0.05, H - 1.4, H + 0.08, 0, 0.42, 0xaeb5ba, PAT.panels);
  }
}

// ---------------------------------------------------------------- the dark corrugated workshop-office
const CLAD = 0x5b5d6b, BATTEN = 0x3a3c46, STEEL = 0xb4b9bb, RED = 0xa3271f, SLAT = 0xd07a6c, ROOF = 0x4b4f57, PANE = 0x57797c;
/** how far across (0 = avenue side, 1 = far side) the high roof stops, and roof heights */
const RIDGE = 0.545, EAVE = 7.15, PEAK = 10.5, LOW = 8.1, FAR = 7.35;
const high = (s: number) => EAVE + ((PEAK - EAVE) * s) / RIDGE, low = (s: number) => LOW + ((FAR - LOW) * (s - RIDGE)) / (1 - RIDGE);

export function darkOffice(B: Builder, p: V2[]) {
  const r = seeded(60), mix = (a: V2, b: V2, k: number): V2 => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
  const pane = (f: Face, t0: number, t1: number, y0: number, y1: number, n: number) => {
    f.block(t0 - 0.12, t1 + 0.12, y0 - 0.12, y1 + 0.12, 0, 0.07, 0x24262b, PAT.gloss); const w = (t1 - t0) / n;
    for (let i = 0; i < n; i++) f.rect(t0 + i * w + 0.035, t0 + (i + 1) * w - 0.035, y0, y1, tint(PANE, 0.8 + r() * 0.45), PAT.glass, 0.09);
  };
  const louvres = (f: Face, t0: number, t1: number, y0: number, y1: number, out: number) => {
    for (const t of [t0 + 0.25, t1 - 0.1]) f.block(t - 0.06, t + 0.06, y0 - 0.1, y1 + 0.1, out - 0.16, out, RED, PAT.gloss);
    for (let y = y0; y <= y1; y += 0.31) f.block(t0, t1, y, y + 0.16, out, out + 0.22, SLAT, PAT.gloss);
    for (const y of [y0 + 0.3, y1 - 0.3]) for (const t of [t0 + 0.25, t1 - 0.1]) f.block(t - 0.04, t + 0.04, y - 0.04, y + 0.04, 0, out, RED, PAT.gloss);
  };

  // ---- long sides: bays of wide windows behind grey steel posts, each with a rainwater head and a raking brace
  const longSide = (a: V2, b: V2, top: number, posts: boolean) => {
    const f = new Face(B, a, b), n = Math.max(1, Math.round(f.l / 7.3)), w = f.l / n;
    f.clad(0, f.l, 0, () => top, CLAD);
    for (let i = 0; i < n; i++) {
      pane(f, i * w + 0.75, (i + 1) * w - 0.75, 0.95, 2.75, 5); pane(f, i * w + 0.75, (i + 1) * w - 0.75, 4.75, 6.55, 5);
      f.block(i * w, (i + 1) * w, 3.62, 3.74, 0, posts ? 0.5 : 0.12, posts ? STEEL : BATTEN, PAT.gloss);
      if (!posts) continue;
      const t = i * w + 0.12, q = f.at(t, 6.25, 0.62);
      f.block(t - 0.07, t + 0.07, 0, 6.3, 0.55, 0.69, STEEL, PAT.gloss); B.cyl(q[0], 6.25, q[2], 0.08, 0.27, 0.42, 8, 0xc9cdce, PAT.gloss);
      f.bar(t + 0.1, 6.9, 0.45, t + w * 0.52, 3.75, 0.45, 0.13, 0x6e7274); if (i % 2 === 0) f.bar(t + 0.1, 0.1, 0.45, t + w * 0.42, 3.6, 0.45, 0.13, 0x6e7274);
    }
  };
  for (const i of [22, 21, 16, 15, 14, 13]) longSide(p[i], p[(i + 1) % p.length], EAVE, true);
  for (let i = 0; i < 7; i++) longSide(p[i], p[i + 1], FAR, false);

  // ---- the end facing Melody Lane
  {
    const f = new Face(B, p[23], p[0]), L = f.l, k = L / 34.9, top = (t: number) => { const s = t / L; return (s <= RIDGE ? high(s) : low(s)) - 0.02; }, R = RIDGE * L;
    const D0 = 10.2 * k, D1 = 18 * k, FL = 3.85, back = -3.2; // recessed entrance, and first-floor level
    f.clad(0, D0, 0, top, CLAD); f.clad(D0, D1, FL - 0.25, top, CLAD); f.clad(D1, R, 0, t => high(t / L) - 0.02, CLAD); f.clad(R, L, 0, top, CLAD);
    f.rect(D0, D1, 0, FL - 0.25, 0x24282c, PAT.plain, back); // inside the porch
    for (const t of [D0, D1]) { const a = f.at(t, 0, 0), b = f.at(t, 0, back), s = t === D0 ? 1 : -1; B.wall(a[0], a[2], b[0], b[2], 0, FL - 0.25, f.ux * s, f.uz * s, CLAD, PAT.panels); }
    B.quad(f.at(D0, FL - 0.25, 0), f.at(D1, FL - 0.25, 0), f.at(D1, FL - 0.25, back), f.at(D0, FL - 0.25, back), [0, -1, 0], 0x8d9092);
    { const n = 7, w = (D1 - D0 - 1.4) / n; for (let i = 0; i < n; i++) f.rect(D0 + 1.2 + i * w + 0.05, D0 + 1.2 + (i + 1) * w - 0.05, 0.08, 3.1, tint(0x3f6a5e, 0.8 + r() * 0.5), PAT.glass, back + 0.08); }
    // raking steel legs leaning together under the deck
    f.bar(D0 + 0.3, 0, 0.35, 13.5 * k, FL - 0.2, 0.35, 0.26, STEEL); f.bar(D1 - 0.2, 0, 0.35, 14.5 * k, FL - 0.2, 0.35, 0.26, STEEL);
    f.block(11.75 * k, 11.95 * k, 0, FL, 1.9, 2.1, 0x33363b, PAT.gloss);
    // cladding joints
    for (const t of [0.05, 5, 9.9, 15.6, 18.3, 19.5, 24.2, 27.3, 32.8, 34.8]) f.block(t * k - 0.05, t * k + 0.05, t * k > D0 && t * k < D1 ? FL : 0, top(t * k) - 0.1, 0, 0.05, BATTEN, PAT.gloss);
    // windows, both floors
    for (const y of [0.95, 4.75]) { pane(f, 1.4 * k, 4 * k, y, y + 1.85, 3); pane(f, 6.3 * k, 8.9 * k, y, y + 1.85, 3); }
    pane(f, 20 * k, 23.6 * k, 4.95, 6.6, 3); pane(f, 20 * k, 23.6 * k, 0.9, 2.3, 3); pane(f, 27.8 * k, 32.2 * k, 0.95, 2.75, 4); pane(f, 28.4 * k, 31.6 * k, 4.85, 6.4, 3);
    f.block(16.2 * k, 17.5 * k, 6.5, 7.9, 0, 0.12, BATTEN, PAT.gloss); for (let y = 6.65; y < 7.75; y += 0.16) f.block(16.4 * k, 17.3 * k, y, y + 0.05, 0.1, 0.18, 0x6a6e76, PAT.gloss);
    f.block(9.2 * k, 10.0 * k, 7.0, 8.2, 0, 0.1, BATTEN, PAT.gloss); f.rect(9.3 * k, 9.9 * k, 7.1, 8.1, 0x6a6e76, PAT.boards, 0.12);
    f.block(16.1 * k, 17.6 * k, FL, 6.15, 0, 0.1, BATTEN, PAT.gloss); f.rect(16.3 * k, 17.05 * k, FL + 0.1, 5.95, 0x4a6f66, PAT.glass, 0.13); f.rect(17.12 * k, 17.45 * k, FL + 0.1, 5.95, 0x4a6f66, PAT.glass, 0.13);
    for (const [t, y] of [[18.1, 6.3], [22.2, 4.3], [26.7, 2.3]]) f.block(t * k - 0.14, t * k + 0.14, y, y + 0.28, 0, 0.16, 0xe6e4da);
    louvres(f, 11.9 * k, 15.1 * k, 4.9, 8.35, 0.55);
    // deck and stair
    const T0 = 12.2 * k, T1 = 17.6 * k, O = 2.1, M0 = 20.8 * k, M1 = 22 * k, E = 26.6 * k, I = 0.75;
    f.block(T0, T1, FL - 0.2, FL, 0.02, O, 0x8f9496, PAT.gloss); f.rail(T0, FL, 0.1, T0, FL, O, 0xc3c8c9); f.rail(T0, FL, O, T1, FL, O, 0xc3c8c9);
    f.stairs(M0, 1.9, T1, FL, I, O, 0x9a9f9f, 0xaab0b1); f.block(M0, M1, 1.75, 1.9, I, O, 0x8f9496, PAT.gloss); f.stairs(E, 0, M1, 1.9, I, O, 0x9a9f9f, 0xaab0b1);
    for (const o of [I, O]) { f.rail(T1, FL, o, M0, 1.9, o, 0xc3c8c9); f.rail(M0, 1.9, o, M1, 1.9, o, 0xc3c8c9); f.rail(M1, 1.9, o, E, 0, o, 0xc3c8c9); f.bar(M0 + 0.1, 0, o, M0 + 0.1, 1.8, o, 0.12, 0x9ba1a3); }
    // rafters carrying the overhang
    for (let t = 1; t < L; t += 2.35) f.bar(t, top(t) - 0.28, 0, t, top(t) - 0.12, 1.25, 0.2, 0x35383e);
  }
  // ---- the far end, to the car park
  {
    const f = new Face(B, p[7], p[13]), L = f.l, top = (t: number) => { const s = 1 - t / L; return (s <= RIDGE ? high(s) : low(s)) - 0.02; }, R = (1 - RIDGE) * L;
    f.clad(0, R, 0, t => low(1 - t / L) - 0.02, CLAD); f.clad(R, L, 0, top, CLAD);
    for (const y of [0.95, 4.75]) for (const t of [1.6, 7.6, 20.4, 26.2]) pane(f, t, t + 4.2, y, y + 1.85, 4);
    for (const t of [0.05, 6.8, 13, 19.4, 25.4, L - 0.05]) f.block(t - 0.05, t + 0.05, 0, top(t) - 0.1, 0, 0.05, BATTEN, PAT.gloss);
    louvres(f, 15.2, 18.4, 4.9, 8, 0.4);
    for (let t = 1; t < L; t += 2.35) f.bar(t, top(t) - 0.28, 0, t, top(t) - 0.12, 1.25, 0.2, 0x35383e);
    // small lobby
    for (const i of [8, 9, 10, 11]) { const q = new Face(B, p[i], p[i + 1]); q.rect(0, q.l, 0, 3.5, 0x24282c, PAT.gloss); if (q.l > 2) q.rect(0.15, q.l - 0.15, 0.1, 3, 0x46706a, PAT.glass, 0.05); }
    const c = mix(p[8], p[12], 0.5); B.box(c.x + f.nx * 1.4, 3.5, c.z + f.nz * 1.4, 2.7, 0.25, 1.9, f.rot, BATTEN, PAT.gloss);
  }

  // ---- roof: carried along the curve of the building, high on the avenue side with a clerestory behind the step
  const east = [p[23], p[22], p[21], p[17], p[16], p[15], p[14], mix(p[14], p[13], 0.33), p[13]], west = [p[0], p[1], p[2], mix(p[2], p[3], 0.4), p[3], p[4], p[5], p[6], p[7]];
  { // overhang at both ends
    const n = new Face(B, p[23], p[0]), s = new Face(B, p[7], p[13]), push = (q: V2, f: Face): V2 => ({ x: q.x + f.nx * 1.35, z: q.z + f.nz * 1.35 });
    east.unshift(push(p[23], n)); west.unshift(push(p[0], n)); east.push(push(p[13], s)); west.push(push(p[7], s));
  }
  const at = (i: number, s: number, y: number): P3 => { const q = mix(east[i], west[i], s); return [q.x, y, q.z]; };
  const sheet = (a: P3, b: P3, c: P3, d: P3, col: number, pat: number, up: number) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n: P3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) * (Math.sign(n[1]) || 1) * up; n = [n[0] / l, n[1] / l, n[2] / l]; const w = Math.hypot(v[0], v[1], v[2]), h = Math.hypot(u[0], u[1], u[2]);
    B.quad(a, b, c, d, n, col, pat, [[0, 0], [0, h], [w, h], [w, 0]]);
  };
  const T = 0.26, OV = 0.042; // thickness, and overhang as a share of the width
  const planes: [number, number, (s: number) => number][] = [[-OV, RIDGE + 0.022, high], [RIDGE, 1 + OV * 0.7, low]];
  for (let i = 0; i < east.length - 1; i++) for (const [s0, s1, y] of planes) {
    sheet(at(i, s0, y(s0)), at(i, s1, y(s1)), at(i + 1, s1, y(s1)), at(i + 1, s0, y(s0)), ROOF, PAT.roof, 1);
    sheet(at(i, s0, y(s0) - T), at(i, s1, y(s1) - T), at(i + 1, s1, y(s1) - T), at(i + 1, s0, y(s0) - T), 0x8a8580, PAT.plain, -1);
    for (const [s, sg] of [[s0, -1], [s1, 1]]) { const a = at(i, s, y(s) - T), b = at(i + 1, s, y(s) - T), q = at(i, s + sg * 0.1, 0), l = Math.hypot(q[0] - a[0], q[2] - a[2]); B.quad(a, b, [b[0], y(s), b[2]], [a[0], y(s), a[2]], [(q[0] - a[0]) / l, 0, (q[2] - a[2]) / l], BATTEN, PAT.gloss); }
    // clerestory between the two roofs
    if (y === high && i > 0 && i < east.length - 2) {
      const a = at(i, RIDGE, 0), b = at(i + 1, RIDGE, 0), f = new Face(B, { x: a[0], z: a[2] }, { x: b[0], z: b[2] }), n = Math.max(1, Math.round(f.l / 2.2)), w = f.l / n;
      f.rect(0, f.l, LOW - 0.1, PEAK - 0.1, CLAD, PAT.panels); for (let k = 0; k < n; k++) f.rect(k * w + 0.15, (k + 1) * w - 0.15, LOW + 0.4, PEAK - 0.5, k % 3 === 2 ? 0x5b5f68 : tint(PANE, 0.8 + r() * 0.4), k % 3 === 2 ? PAT.boards : PAT.glass, 0.06);
    }
  }
  for (const i of [0, east.length - 1]) for (const [s0, s1, y] of planes) { // end fascias
    const a = at(i, s0, y(s0)), b = at(i, s1, y(s1)), j = i ? i - 1 : 1, q = at(j, s0, 0), nx = a[0] - q[0], nz = a[2] - q[2], l = Math.hypot(nx, nz);
    B.quad([a[0], a[1] - T, a[2]], [b[0], b[1] - T, b[2]], b, a, [nx / l, 0, nz / l], BATTEN, PAT.gloss);
  }

  // ---- avenue entrance: red screens and a prow of roof tilting up towards the road, over planted beds
  {
    const f = new Face(B, p[17], p[21]), tip = p[19], m = mix(p[17], p[21], 0.5), dx = tip.x - m.x, dz = tip.z - m.z, dl = Math.hypot(dx, dz), out = (q: V2, k: number): V2 => ({ x: q.x + (dx / dl) * k, z: q.z + (dz / dl) * k });
    f.clad(0, f.l, 0, () => EAVE, CLAD); f.rect(0.9, f.l - 0.9, 0.05, 3.3, 0x3d655e, PAT.glass, 0.08); f.block(0.7, f.l - 0.7, 3.3, 3.5, 0, 0.7, STEEL, PAT.gloss);
    louvres(f, 0.2, 2, 3.9, 6.7, 0.4); louvres(f, f.l - 2, f.l - 0.2, 3.9, 6.7, 0.4); pane(f, 2.5, f.l - 2.5, 4.3, 6.4, 1);
    const y0 = 8.1, y1 = 10.6, R: P3[] = ([[out(p[17], -3), y0], [out(p[18], 0.6), 9], [out(tip, 1.8), y1], [out(p[20], 0.6), 9], [out(p[21], -3), y0]] as [V2, number][]).map(([q, y]) => [q.x, y, q.z]);
    const n: P3 = [(-dx / dl) * 0.22, 0.97, (-dz / dl) * 0.22];
    for (let i = 1; i < 4; i++) { B.tri(R[0], R[i], R[i + 1], n, ROOF, PAT.plain); B.tri([R[0][0], R[0][1] - T, R[0][2]], [R[i][0], R[i][1] - T, R[i][2]], [R[i + 1][0], R[i + 1][1] - T, R[i + 1][2]], [-n[0], -n[1], -n[2]], 0x8a8580); }
    for (let i = 0; i < 4; i++) { const a = R[i], b = R[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]); let nx = (b[2] - a[2]) / l, nz = -(b[0] - a[0]) / l; if (nx * (a[0] - m.x) + nz * (a[2] - m.z) < 0) { nx = -nx; nz = -nz; } B.quad([a[0], a[1] - T, a[2]], [b[0], b[1] - T, b[2]], b, a, [nx, 0, nz], BATTEN, PAT.gloss); }
    for (const i of [18, 20]) { const q = p[i], foot = out(q, -0.4); B.bar([foot.x, 0, foot.z], [foot.x, 8.6, foot.z], 0.18, 0x3c4046, PAT.gloss); B.bar([foot.x, 3.6, foot.z], [tip.x, 9.9, tip.z], 0.14, STEEL, PAT.gloss); }
    for (const i of [17, 18, 19, 20]) { const a = p[i], b = p[i + 1], q = new Face(B, a, b); q.block(0, q.l, 0, 0.55, -0.7, 0, 0x8b8a84, PAT.aggregate); q.block(0.05, q.l - 0.05, 0.55, 0.95, -0.62, -0.08, 0x4f7434, PAT.stone); }
  }
}
