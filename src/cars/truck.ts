import * as THREE from 'three';
import { bar, block, box, curve, F, loft, Mesher, pipe, stations, wheelWell, type Corner, type Key } from './shape';
import { INK, Skin, type Ink } from './skin';
import { numberPlate } from './road';

/**
 * A 1967-68 Chevrolet C10 short-bed, dropped on its wheels like the slammed show trucks in the reference
 * photos: sharp crease along the flank, wide grille with round lamps, white roof, chrome, timber bed.
 */
export function pickup(px: number, accent: number) {
  const k = new Skin(px, -2.6, 5.1, 1.6), m = new Mesher(k), FX = 1.45, RX = -1.46, R = 0.36, ARCH = 0.405, BACK = -0.72;
  const css = '#' + accent.toString(16).padStart(6, '0'), roof: Ink = { c: accent === 0xffffff ? '#f4f3ec' : css, r: 0.28 };
  const top = curve([[2.27, 0.83], [2.25, 0.88], [2.18, 0.915], [1.8, 0.95], [1.2, 0.98], [0.9, 0.985], [0.82, 0.99], [0.7, 1.09], [0.5, 1.28], [0.32, 1.445], [0.2, 1.49], [0, 1.515], [-0.3, 1.52], [-0.6, 1.5], [BACK, 1.47]]);
  const edge = curve([[2.27, 0.81], [2.25, 0.85], [2.18, 0.88], [1.8, 0.915], [1.2, 0.945], [0.8, 0.96], [0.68, 0.99], [0.5, 1.15], [0.3, 1.36], [0.18, 1.425], [0, 1.455], [-0.3, 1.46], [-0.6, 1.445], [BACK, 1.42]]);
  const ew = curve([[2.27, 0.72], [1.5, 0.76], [0.85, 0.78], [0.6, 0.74], [0.25, 0.655], [-0.3, 0.64], [BACK, 0.63]]);
  const belt = curve([[2.27, 0.8], [2.2, 0.85], [1.6, 0.885], [0.9, 0.91], [BACK, 0.92]]);
  const wide = curve([[2.27, 0.955], [2.15, 0.972], [1.45, 0.985], [0.5, 0.98], [BACK, 0.98]]);
  // cab and bonnet
  loft(m, {
    xs: stations(BACK, 2.27, 46, [0.82, 0.7, 0.32, 0.2]), arc: 4, seg: 3, inner: 0.45, zones: [1, 7], split: 0.86, arches: [{ x: FX, y: R, r: ARCH }],
    bend: (x, z) => 0.1 * (z / 0.98) ** 4 * Math.max(0, 1 - (2.27 - x) / 0.4) ** 2,
    sec: (x): Corner[] => { const w = wide(x), yb = belt(x), ye = Math.max(yb + 0.012, edge(x)), t = Math.max(ye + 0.003, top(x)), g = Math.min(1, (ye - yb) * 5); return [[0, 0.13], [w - 0.17, 0.13, 0.05], [w - 0.05, 0.19, 0.06], [w - 0.012, 0.56, 0.1], [w, 0.665, 0.02], [w - 0.035, yb, 0.05], [w - 0.06 - 0.05 * g, yb + 0.01, 0.02], [Math.min(w - 0.12, ew(x)), ye, 0.09], [ew(x) * 0.55, ye + (t - ye) * 0.9, 0.2], [0, t]]; },
  });
  // bed: outer skin, rolled rail, inner wall and floor
  const RAIL = 0.915, FLOOR = 0.52, B0 = -2.44, B1 = BACK - 0.03;
  loft(m, {
    xs: stations(B0, B1, 26), arc: 3, seg: 3, inner: 0.45, zones: [1, 5], split: 0.9, arches: [{ x: RX, y: R, r: ARCH }], caps: [true, true],
    sec: (x): Corner[] => { const w = 0.98 - 0.02 * Math.max(0, (-2.2 - x) / 0.24) ** 2; return [[0, 0.17], [w - 0.17, 0.17, 0.05], [w - 0.05, 0.2, 0.06], [w - 0.012, 0.56, 0.1], [w, 0.665, 0.02], [w - 0.035, RAIL - 0.01, 0.03], [w - 0.075, RAIL, 0.02], [w - 0.14, RAIL - 0.012, 0.015], [w - 0.15, FLOOR, 0.02], [0, FLOOR]]; },
  });
  m.add(block(0.05, RAIL - 0.27, 1.6, 0.012), 0xffffff, F.skin, { at: [B0 + 0.028, 0.27 + (RAIL - 0.27) / 2 - 0.004, 0] });
  m.add(block(0.035, RAIL - FLOOR, 1.66, 0.008), 0xffffff, F.paint, { at: [B1 - 0.02, (RAIL + FLOOR) / 2, 0] });
  for (const s of [1, -1]) m.add(new THREE.CylinderGeometry(0.425, 0.425, 0.4, 28, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), 0xffffff, F.paint, { at: [RX, 0.36, 0.635 * s] }).add(new THREE.CircleGeometry(0.425, 28).rotateY(s > 0 ? Math.PI : 0), 0xffffff, F.paint, { at: [RX, 0.36, 0.435 * s] });
  for (const x of [FX, RX]) wheelWell(m, x, R, ARCH + 0.004, 0.45, 0.945, 24);
  m.add(box(4.3, 0.1, 1.3), 0x08090a, F.dark, { at: [-0.1, 0.17, 0] });

  // ---- chrome: bumpers, grille surround, lamps, mirrors, handles, door-vent frames
  const nose = (z: number) => 2.39 - 0.16 * Math.abs(z / 0.99) ** 3.2;
  m.add(bar(nose, 0.985, 0.36, 0.17, 0.085, 30, 0.5), 0xe8ecef, F.chrome); m.add(bar(z => -2.5 + 0.1 * Math.abs(z / 0.97) ** 4, 0.965, 0.33, 0.15, 0.075, 26, 0.5), 0xe8ecef, F.chrome);
  for (const s of [1, -1]) {
    m.add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 30).rotateZ(Math.PI / 2), 0xe8ecef, F.chrome, { at: [2.262, 0.65, 0.76 * s] });
    m.add(new THREE.SphereGeometry(0.088, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.36, 1).rotateZ(-Math.PI / 2), 0xf4f3e6, [0.06, 0.1, 0.55, 0], { at: [2.285, 0.65, 0.76 * s] });
    m.add(pipe([[0.6, 0.93, 0.95 * s], [0.62, 0.97, 1.04 * s], [0.62, 1.05, 1.08 * s]], 0.009, 10, 7), 0xe8ecef, F.chrome);
    m.add(new THREE.CylinderGeometry(0.068, 0.05, 0.05, 24).rotateZ(Math.PI / 2), 0xe8ecef, F.chrome, { at: [0.63, 1.08, 1.09 * s] }); m.add(new THREE.CircleGeometry(0.06, 20).rotateY(-Math.PI / 2), 0x8d99a3, F.chrome, { at: [0.603, 1.08, 1.09 * s] });
    m.add(block(0.15, 0.022, 0.024, 0.006), 0xe8ecef, F.chrome, { at: [-0.52, 0.8, 0.982 * s] });
    m.add(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 10).rotateZ(Math.PI / 2), 0x9c9fa3, F.alloy, { at: [-2.3, 0.15, 0.42 * s] });
  }
  m.add(pipe([[0.8, 1.0, -0.62], [0.74, 1.07, -0.1]], 0.006, 4, 5), 0x15171a, F.plastic); m.add(pipe([[0.8, 1.0, 0.1], [0.72, 1.08, 0.55]], 0.006, 4, 5), 0x15171a, F.plastic);

  // ---- skin
  k.on('side', () => {
    k.shade(-2.6, 0.12, 2.4, 0.5, 0.4);
    // upper band between the mouldings in the accent colour, chrome strips, drip rail
    k.fill([[-0.74, 1.42], [-0.74, 1.6], [0.6, 1.6], [0.75, 1.0], [0.62, 1.0], [0.26, 1.38], [-0.62, 1.4]], roof);
    k.fill([[-0.74, 0.96], [-0.74, 1.6], [-0.6, 1.6], [-0.6, 0.96]], roof);
    const glass: Key[] = [[0.6, 0.955], [0.24, 1.36], [0.1, 1.385], [-0.55, 1.385], [-0.6, 0.955]];
    k.line(glass, 0.035, INK.chrome, true, 0.05); k.fill(glass, INK.glass, 0.05); k.line([[0.24, 0.96], [0.24, 1.36]], 0.018, INK.chrome);
    k.fill([[-0.25, 0.96], [-0.45, 0.96], [-0.47, 1.17], [-0.32, 1.17]], { c: '#1e242b', r: 0.05, m: 0.1 }, 0.04);
    k.line([[2.14, 0.6], [0.6, 0.605], [-0.71, 0.605]], 0.02, INK.chrome); k.line([[-0.76, 0.605], [-2.42, 0.605]], 0.02, INK.chrome);
    k.line([[2.3, 0.668], [-2.5, 0.668]], 0.012, INK.crease);
    k.line([[0.68, 0.92], [0.7, 0.6], [0.7, 0.24], [0.62, 0.2], [-0.56, 0.2], [-0.62, 0.3], [-0.62, 0.92]], 0.009, INK.gap, false, 0.06); k.line([[0.86, 0.9], [0.84, 0.2]], 0.008, INK.gap);
    k.rect(1.98, 0.48, 0.15, 0.07, INK.chrome, 0.01); k.rect(1.99, 0.49, 0.13, 0.05, INK.amber, 0.01); k.rect(-2.32, 0.48, 0.15, 0.07, INK.chrome, 0.01); k.rect(-2.31, 0.49, 0.13, 0.05, INK.tailDark, 0.01);
    k.disc(-1.02, 0.79, 0.055, INK.gap); k.disc(-1.02, 0.79, 0.05, INK.paint); k.text('SLAMMED', 1.1, 0.79, 0.055, INK.chrome);
  });
  k.on('top', () => {
    k.fill([[0.3, -1.05], [0.3, 1.05], [-0.74, 1.05], [-0.74, -1.05]], roof); k.fill([[0.7, 0.8], [0.2, 0.7], [0.2, 0.58], [0.72, 0.69]], roof); k.fill([[0.7, -0.8], [0.2, -0.7], [0.2, -0.58], [0.72, -0.69]], roof);
    const ws: Key[] = [[0.83, 0], [0.8, 0.45], [0.67, 0.7], [0.3, 0.585], [0.27, 0], [0.3, -0.585], [0.67, -0.7], [0.8, -0.45]];
    k.line(ws, 0.03, INK.chrome, true, 0.08); k.fill(ws, INK.glass, 0.08);
    for (const s of [1, -1]) { k.line([[0.92, 0.77 * s], [2.2, 0.73 * s]], 0.008, INK.gap); k.line([[1.0, 0.42 * s], [2.15, 0.36 * s]], 0.03, INK.crease); k.rect(0.88, 0.2 * s - 0.09, 0.03, 0.18, INK.black); }
    k.line([[0.92, -0.77], [0.92, 0.77]], 0.008, INK.gap);
    // timber bed floor with steel strips
    k.rect(-2.44, -0.8, 1.7, 1.6, { c: '#6a4022', r: 0.42 });
    for (let i = 0; i < 9; i++) { const z = -0.8 + (i * 1.6) / 8; if (i < 8) k.rect(-2.44, z + 0.02, 1.7, 0.16, { c: i % 2 ? '#75492a' : '#5d371c', r: 0.42 }); k.line([[-2.44, z], [-0.74, z]], 0.014, INK.silver); }
  });
  k.on('front', () => {
    k.rect(-0.94, 0.53, 1.88, 0.25, INK.chrome, 0.04); k.rect(-0.91, 0.55, 1.82, 0.21, INK.black, 0.03);
    k.rect(-0.62, 0.62, 1.24, 0.07, { c: '#e3e5e6', r: 0.3, m: 0.4 }, 0.01); for (const y of [0.575, 0.6, 0.71, 0.735]) k.rect(-0.62, y, 1.24, 0.008, INK.silver);
    k.text('SLAMMED', 0, 0.654, 0.052, { c: '#23272c', r: 0.4 }); for (const s of [1, -1]) k.rect(s * 0.76 - 0.13, 0.545, 0.26, 0.22, INK.silver, 0.03);
    k.rect(-0.95, 0.13, 1.9, 0.16, { c: 'rgba(0,0,0,0.5)', r: 0.5 }); k.line([[-0.75, 0.82], [0.75, 0.82]], 0.008, INK.gap);
  });
  k.on('rear', () => {
    k.rect(-1, 0.97, 2, 0.6, roof); k.rect(-0.56, 1.03, 1.12, 0.32, INK.chrome, 0.07); k.rect(-0.54, 1.05, 1.08, 0.28, INK.glass, 0.06); 
    k.rect(-0.78, 0.56, 1.56, 0.2, INK.chrome, 0.015); k.rect(-0.77, 0.57, 1.54, 0.18, roof, 0.012); k.text('SWEET AS', 0, 0.658, 0.15, { c: accent === 0xffffff ? '#20242a' : '#f4f3ec', r: 0.4 });
    k.line([[-0.79, 0.27], [-0.79, 0.9]], 0.01, INK.gap); k.line([[0.79, 0.27], [0.79, 0.9]], 0.01, INK.gap); k.rect(-0.09, 0.8, 0.18, 0.03, INK.chrome, 0.01); numberPlate(k, 0, 0.47, 'LOW 68');
    for (const s of [1, -1]) { k.rect(s * 0.885 - 0.055, 0.44, 0.11, 0.36, INK.chrome, 0.03); k.rect(s * 0.885 - 0.043, 0.55, 0.086, 0.238, INK.tail, 0.025); k.rect(s * 0.885 - 0.043, 0.455, 0.086, 0.085, INK.lens, 0.02); }
  });
  return { m, k, fx: FX, rx: RX, r: R, w: 0.27, z: 0.83, rim: 0.27 };
}
