import * as THREE from 'three';
import { block, box, curve, F, foil, loft, Mesher, panel, pipe, plate, stations, type Corner } from './shape';
import { INK, Skin, type Ink } from './skin';

export interface RacerStyle { body: number; accent: number; helmet: number; number: number }
const css = (c: number) => '#' + c.toString(16).padStart(6, '0');

/**
 * 2022-rules F1 car, measured from side, front and top photographs of the Ferrari F1-75: long low nose joined
 * to the wing, bathtub sidepods, tall airbox, flat engine-cover fin, wing with rolled tips, 18-inch wheels.
 */
export function f1(px: number, st: RacerStyle) {
  const k = new Skin(px, -2.7, 5.75, 1.25, 2.1, true), m = new Mesher(k);
  const A: Ink = { c: css(st.accent), r: 0.3 }, dark: Ink = INK.carbon, FX = 1.8, RX = -1.72;
  const S = [1, -1];

  // ---- nose, cockpit and engine cover in one skin
  const top = curve([[2.92, 0.3], [2.86, 0.345], [2.6, 0.42], [2.2, 0.52], [1.8, 0.61], [1.3, 0.695], [0.9, 0.745], [0.6, 0.765], [0.1, 0.77], [-0.3, 0.74], [-0.8, 0.7], [-1.3, 0.6], [-1.8, 0.48], [-2.1, 0.42]]);
  const bot = curve([[2.92, 0.23], [2.86, 0.2], [2.5, 0.22], [2.1, 0.29], [1.7, 0.33], [1.2, 0.27], [0.8, 0.14], [-1.4, 0.12], [-1.9, 0.18], [-2.1, 0.25]]);
  const wide = curve([[2.92, 0.045], [2.84, 0.085], [2.5, 0.125], [2, 0.16], [1.5, 0.21], [1, 0.285], [0.6, 0.35], [0.1, 0.375], [-0.4, 0.36], [-1, 0.28], [-1.6, 0.16], [-2.1, 0.08]]);
  loft(m, { xs: stations(-2.1, 2.92, 56), arc: 4, seg: 2, softCaps: true, sec: (x): Corner[] => { const t = top(x), b = bot(x), w = wide(x); return [[0, b], [w * 0.72, b, 0.05], [w, b + (t - b) * 0.45, 0.09], [w * 0.86, t - (t - b) * 0.1, 0.07], [w * 0.4, t, 0.1], [0, t + 0.004]]; } });

  // airbox and spine above the driver's head, running down into a thin fin
  const spine = curve([[-0.16, 1.0], [-0.24, 1.045], [-0.5, 1.03], [-1, 0.9], [-1.5, 0.74], [-2, 0.56]]), sw = curve([[-0.16, 0.1], [-0.3, 0.115], [-0.7, 0.1], [-1.2, 0.05], [-2, 0.03]]);
  loft(m, { xs: stations(-2, -0.16, 26), arc: 4, seg: 2, capColor: 0x050506, capFin: F.dark, caps: [true, true], sec: (x): Corner[] => { const t = spine(x), w = sw(x), b = Math.max(0.3, top(x) - 0.16), sh = curve([[-0.16, 0.13], [-0.5, 0.3], [-1.2, 0.19], [-2, 0.05]])(x); return [[0, b], [sh, b, 0.05], [w + (sh - w) * 0.35, b + (t - b) * 0.45, 0.12], [w, t - 0.075, 0.05], [w * 0.7, t, 0.04], [0, t]]; } });
  m.add(panel([[-0.62, 1.0], [-1.74, 0.79], [-1.8, 0.62], [-1.5, 0.6], [-0.7, 0.86]], 0.014, 0.003), 0xffffff, F.skin);
  m.add(panel([[-0.152, 0.86], [-0.152, 0.99], [-0.158, 0.99], [-0.158, 0.86]], 0.15, 0), 0x050506, F.dark);

  // ---- sidepods: undercut at the front, flowing down to the floor at the back
  const pt = curve([[0.74, 0.625], [0.6, 0.655], [0.3, 0.665], [-0.2, 0.65], [-0.8, 0.58], [-1.4, 0.44], [-1.95, 0.3]]), pb = curve([[0.74, 0.4], [0.4, 0.33], [0, 0.2], [-0.4, 0.11], [-1.95, 0.09]]), pw = curve([[0.74, 0.66], [0.62, 0.7], [0.2, 0.735], [-0.4, 0.715], [-0.9, 0.61], [-1.4, 0.4], [-1.95, 0.2]]);
  loft(m, { ring: true, mirror: true, xs: stations(-1.95, 0.74, 34), arc: 4, seg: 2, capColor: 0x050506, capFin: F.dark, sec: (x): Corner[] => { const t = pt(x), b = pb(x), w = pw(x), lo = w - 0.2 * Math.max(0, Math.min(1, (x + 0.7) / 1.2)); return [[0.12, b], [lo - 0.05, b, 0.05], [lo, b + 0.04, 0.05], [w, b + (t - b) * 0.62, 0.11], [w - 0.07, t - 0.012, 0.06], [w * 0.62, t - 0.02 - 0.05 * Math.max(0, Math.min(1, -x + 0.2)), 0.12], [0.12, t + 0.03, 0.02]]; } });
  // inlet lip
  for (const s of S) m.add(pipe([[0.735, 0.42, 0.3 * s], [0.745, 0.405, 0.5 * s], [0.735, 0.43, 0.63 * s], [0.735, 0.56, 0.655 * s], [0.735, 0.622, 0.58 * s], [0.735, 0.645, 0.3 * s]], 0.014, 40, 8), 0xffffff, F.paint);

  // ---- floor, fences and diffuser
  m.add(plate([[0.95, 0.3], [0.86, 0.56], [0.62, 0.73], [0.2, 0.79], [-1.15, 0.79], [-1.3, 0.6], [-1.95, 0.56], [-1.95, -0.56], [-1.3, -0.6], [-1.15, -0.79], [0.2, -0.79], [0.62, -0.73], [0.86, -0.56], [0.95, -0.3]], 0.085, 0.03), 0x17181b, F.carbon);
  for (const s of S) {
    for (const z of [0.36, 0.48, 0.6]) m.add(panel([[0.9 - (z - 0.36) * 0.7, 0.06], [0.88 - (z - 0.36) * 0.7, 0.2], [0.45, 0.13], [0.3, 0.06]], 0.008, 0), 0x17181b, F.carbon, { at: [0, 0, z * s], rot: [0, -0.18 * s, 0] });
    m.add(panel([[0.2, 0.085], [-0.2, 0.13], [-1.1, 0.12], [-1.15, 0.085]], 0.01, 0), 0x17181b, F.carbon, { at: [0, 0, 0.785 * s] });
  }
  m.add(panel([[-1.55, 0.06], [-2.3, 0.3], [-2.3, 0.33], [-1.5, 0.1]], 1.0, 0.002), 0x0d0e10, F.carbon);
  for (const z of [-0.5, -0.25, 0.25, 0.5]) m.add(panel([[-1.6, 0.05], [-2.3, 0.08], [-2.3, 0.32]], 0.01, 0), 0x17181b, F.carbon, { at: [0, 0, z] });

  // ---- front wing: four elements drooping from the nose to upswept endplates
  for (const s of S) for (let i = 0; i < 4; i++) {
    const path = Array.from({ length: 12 }, (_, q) => { const t = q / 11, z = 0.06 + t * 0.87, sweep = 0.3 * t ** 1.25; return [2.86 - sweep - i * (0.125 - 0.018 * t), 0.13 + i * (0.034 + 0.018 * t) + 0.05 * Math.sin(t * Math.PI) + 0.035 * t, z * s, 0.17 - i * 0.008, 0.1 + i * (0.1 + 0.05 * t)] as [number, number, number, number, number]; });
    m.add(foil(path, 0.1), i === 3 ? st.accent : 0x17181b, i === 3 ? F.gloss : F.carbon);
  }
  for (const s of S) m.add(panel([[2.62, 0.07], [2.6, 0.16], [2.34, 0.36], [2.08, 0.43], [2.04, 0.36], [2.1, 0.07]], 0.014, 0.003), 0xffffff, F.paint, { at: [0, 0, 0.945 * s], rot: [0.05 * s, 0.04 * s, 0] });

  // ---- rear wing: planes that curl into the endplates, two-part beam wing, swan-neck supports
  const curl = (x: number, y: number, c: number, a: number) => [[x - 0.02, y - 0.42, -0.5], [x, y - 0.2, -0.505], [x, y - 0.09, -0.485], [x, y - 0.025, -0.44], [x, y, -0.36], [x, y + 0.004, 0], [x, y, 0.36], [x, y - 0.025, 0.44], [x, y - 0.09, 0.485], [x, y - 0.2, 0.505], [x - 0.02, y - 0.42, 0.5]].map(([p, q, z], i) => [p, q, z, c, i > 2 && i < 8 ? a : 0.02] as [number, number, number, number, number]);
  m.add(foil(curl(-2.08, 0.86, 0.3, 0.14), 0.1), 0x17181b, F.carbon);
  m.add(foil([[-2.32, 0.895, -0.47], [-2.32, 0.912, -0.4], [-2.32, 0.915, 0], [-2.32, 0.912, 0.4], [-2.32, 0.895, 0.47]].map(([x, y, z]) => [x, y, z, 0.15, 0.5] as [number, number, number, number, number]), 0.09), st.accent, F.gloss);
  for (const s of S) m.add(panel([[-1.98, 0.3], [-2.04, 0.62], [-2.1, 0.86], [-2.46, 0.92], [-2.5, 0.7], [-2.42, 0.45], [-2.3, 0.3]], 0.012, 0.003), 0x17181b, F.carbon, { at: [0, 0, 0.5 * s] });
  for (const [y, x] of [[0.42, -2.12], [0.5, -2.24]]) m.add(foil([-0.49, -0.2, 0, 0.2, 0.49].map(z => [x, y + 0.03 * (1 - (z / 0.49) ** 2), z, 0.17, 0.3] as [number, number, number, number, number]), 0.1), 0x17181b, F.carbon);
  for (const s of S) m.add(pipe([[-2.02, 0.42, 0.06 * s], [-2.02, 0.68, 0.07 * s], [-2.05, 0.88, 0.08 * s], [-2.15, 0.93, 0.08 * s], [-2.22, 0.88, 0.08 * s]], 0.014, 24, 8), 0x17181b, F.carbon);
  m.add(new THREE.CylinderGeometry(0.055, 0.06, 0.32, 18, 1, true).rotateZ(Math.PI / 2 - 0.1).translate(-2.16, 0.4, 0), 0x6d6258, F.alloy);
  m.add(new THREE.CircleGeometry(0.052, 16).rotateY(-Math.PI / 2).translate(-2.28, 0.41, 0), 0x050505, F.dark);
  m.add(block(0.05, 0.1, 0.07), 0xff2418, [0.25, 0, 1, 0], { at: [-2.36, 0.24, 0] });
  m.add(block(0.3, 0.12, 0.13, 0.02), 0x17181b, F.carbon, { at: [-2.2, 0.24, 0] });

  // ---- driver, cockpit surround, halo, mirrors, camera
  m.add(new THREE.SphereGeometry(0.135, 26, 20).scale(1.12, 1, 0.95), st.helmet, [0.12, 0.05, 0, 0], { at: [0.06, 0.86, 0] });
  m.add(new THREE.SphereGeometry(0.139, 24, 8, Math.PI * 0.6, Math.PI * 0.8, Math.PI * 0.4, Math.PI * 0.17).scale(1.12, 1, 0.95), 0x0a0d14, F.glass, { at: [0.063, 0.862, 0] });
  m.add(new THREE.TorusGeometry(0.128, 0.007, 6, 30).rotateX(Math.PI / 2).scale(1.12, 1, 0.95), st.accent, F.gloss, { at: [0.06, 0.915, 0] });
  m.add(pipe([[0.52, 0.755, 0], [0.42, 0.765, 0.17], [0.15, 0.775, 0.245], [-0.12, 0.79, 0.225], [-0.2, 0.81, 0.1], [-0.2, 0.81, -0.1], [-0.12, 0.79, -0.225], [0.15, 0.775, -0.245], [0.42, 0.765, -0.17], [0.52, 0.755, 0]], 0.028, 60, 8), 0x1a1b1f, F.plastic);
  m.add(block(0.03, 0.09, 0.22, 0.01), 0x111214, F.plastic, { at: [0.4, 0.785, 0], rot: [0, 0, 0.35] });
  const halo = 0x1b1d21;
  m.add(pipe([[-0.24, 0.8, 0.31], [-0.16, 0.89, 0.305], [0.1, 0.955, 0.285], [0.36, 0.97, 0.2], [0.51, 0.965, 0.08], [0.535, 0.96, 0], [0.51, 0.965, -0.08], [0.36, 0.97, -0.2], [0.1, 0.955, -0.285], [-0.16, 0.89, -0.305], [-0.24, 0.8, -0.31]], 0.027, 70, 10), halo, F.carbon);
  m.add(foil([[0.75, 0.73, 0, 0.09, 0], [0.66, 0.86, 0, 0.07, 0], [0.56, 0.955, 0, 0.06, 0]], 0.5), halo, F.carbon);
  m.add(pipe([[0.76, 0.74, 0], [0.67, 0.85, 0], [0.545, 0.955, 0]], 0.021, 14, 8), halo, F.carbon);
  for (const s of S) {
    m.add(block(0.05, 0.065, 0.17, 0.016), 0xffffff, F.paint, { at: [0.5, 0.84, 0.56 * s] }); m.add(box(0.004, 0.05, 0.145), 0x8d99a3, F.chrome, { at: [0.473, 0.84, 0.56 * s] });
    m.add(pipe([[0.52, 0.81, 0.54 * s], [0.5, 0.68, 0.46 * s]], 0.008, 4, 6), 0x17181b, F.carbon); m.add(pipe([[0.5, 0.84, 0.48 * s], [0.46, 0.76, 0.34 * s]], 0.008, 4, 6), 0x17181b, F.carbon);
  }
  m.add(block(0.09, 0.04, 0.2, 0.012), st.number % 2 ? 0x111214 : 0xf2d32a, F.gloss, { at: [-0.3, 1.105, 0] }); m.add(block(0.05, 0.05, 0.03), 0x17181b, F.carbon, { at: [-0.3, 1.07, 0] });
  m.add(pipe([[1.0, 0.74, 0], [1.02, 0.98, 0]], 0.003, 2, 5), 0x111214, F.plastic);

  // ---- suspension
  const arm = (a: [number, number, number], b: [number, number, number], c = 0.06) => { m.add(foil([[a[0] + c / 2, a[1], a[2], c, 0], [b[0] + c / 2, b[1], b[2], c, 0]], 0.3, 4), 0x17181b, F.carbon); };
  for (const s of S) {
    arm([1.98, 0.54, 0.14 * s], [FX + 0.02, 0.53, 0.72 * s]); arm([1.5, 0.6, 0.2 * s], [FX - 0.03, 0.53, 0.72 * s]); arm([2.05, 0.33, 0.13 * s], [FX + 0.02, 0.22, 0.72 * s]); arm([1.45, 0.32, 0.2 * s], [FX - 0.03, 0.22, 0.72 * s]); arm([1.62, 0.58, 0.18 * s], [FX, 0.24, 0.68 * s], 0.045); arm([1.92, 0.4, 0.14 * s], [FX + 0.12, 0.38, 0.72 * s], 0.045);
    arm([-1.3, 0.5, 0.2 * s], [RX + 0.03, 0.53, 0.66 * s]); arm([-2, 0.46, 0.1 * s], [RX - 0.03, 0.53, 0.66 * s]); arm([-1.35, 0.24, 0.2 * s], [RX + 0.03, 0.2, 0.66 * s]); arm([-2.0, 0.24, 0.1 * s], [RX - 0.03, 0.2, 0.66 * s]); arm([RX, 0.34, 0.1 * s], [RX, 0.34, 0.68 * s], 0.08);
    // brake ducts
    m.add(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 20).rotateX(Math.PI / 2), 0x121316, F.carbon, { at: [FX, 0.36, 0.7 * s] }); m.add(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 20).rotateX(Math.PI / 2), 0x121316, F.carbon, { at: [RX, 0.36, 0.6 * s] });
  }

  // ---- livery: accent swoosh, carbon lower bodywork, numbers and made-up local sponsors
  const flank = () => {
    k.fill([[2.95, 0.1], [2.95, 0.235], [2.3, 0.33], [1.5, 0.4], [1.0, 0.42], [0.6, 0.3], [0, 0.2], [-0.7, 0.16], [-2.3, 0.2], [-2.3, 0.05]], dark, 0.1);
    k.fill([[1.9, 0.42], [1.2, 0.5], [0.76, 0.47], [0.76, 0.43], [1.2, 0.43]], A, 0.03);
    k.fill([[0.2, 0.3], [-0.5, 0.42], [-1.2, 0.39], [-2.1, 0.34], [-2.1, 0.3], [-1.2, 0.3], [-0.5, 0.29], [0.1, 0.22]], A, 0.1);
    for (let i = 0; i < 7; i++) k.fill([[-0.42 - i * 0.075, 0.545 - i * 0.012], [-0.45 - i * 0.075, 0.545 - i * 0.012], [-0.43 - i * 0.075, 0.625 - i * 0.012], [-0.4 - i * 0.075, 0.625 - i * 0.012]], INK.black);
    k.line([[0.1, 0.73], [-0.2, 0.7], [-1.2, 0.52]], 0.006, INK.gap, false, 0.1); k.line([[1.32, 0.3], [1.3, 0.72]], 0.006, INK.gap);
    const on = { c: st.accent === 0xffffff ? '#ffffff' : css(st.accent), r: 0.35 };
    k.text(String(st.number), -1.22, 0.755, 0.24, on); k.text('OMG', 0.2, 0.5, 0.17, on); k.text('MALADY', -0.32, 0.455, 0.1, on); k.text('JUDDER BAR', 1.2, 0.56, 0.062, on); k.text('SkyPint', -0.62, 0.93, 0.07, on);
  };
  k.on('side', flank).on('left', flank);
  k.on('top', () => {
    k.fill([[2.95, -0.03], [1.5, -0.045], [0.9, -0.1], [0.9, 0.1], [1.5, 0.045], [2.95, 0.03]], A);
    // cockpit opening and pod-top vents
    k.fill([[0.52, 0], [0.42, 0.17], [0.1, 0.24], [-0.16, 0.2], [-0.2, 0], [-0.16, -0.2], [0.1, -0.24], [0.42, -0.17]], { c: '#08090a', r: 0.9 }, 0.1);
    for (const s of S) { for (let i = 0; i < 8; i++) k.fill([[0.1 - i * 0.09, 0.42 * s], [0.06 - i * 0.09, 0.42 * s], [0.03 - i * 0.09, 0.58 * s], [0.07 - i * 0.09, 0.58 * s]], INK.black); k.line([[1.3, -0.22], [1.3, 0.22]], 0.006, INK.gap); }
    k.disc(1.62, 0, 0.13, { c: '#14161a', r: 0.35 }); k.disc(1.62, 0, 0.118, { c: '#f6f6f2', r: 0.35 }); k.text(String(st.number), 1.62, 0, 0.2, { c: '#14161a', r: 0.4 }, { turn: Math.PI / 2 });
  });
  const tyres = { stripe: 0xf2c230, color: st.accent === 0xffffff ? 0xf2c230 : st.accent };
  return { m, k, tyres, fx: FX, rx: RX, front: { z: 0.845, w: 0.305 }, rear: { z: 0.8, w: 0.4 }, r: 0.36, rim: 0.235 };
}
