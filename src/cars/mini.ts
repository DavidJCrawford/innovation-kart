import * as THREE from 'three';
import { block, F, Mesher, type Key } from './shape';
import { INK, Skin, type Ink } from './skin';
import { mirrors, numberPlate, roadBody, RoadSkin, type Level, type RoadSpec } from './road';

/** Measured from the electric three-door Mini Cooper: 3.86 m long, 1.76 wide, 1.46 high, 2.53 between the axles. No badges. */
export const MINI: RoadSpec = {
  top: [[-1.92, 0.74], [-1.91, 0.94], [-1.87, 1.06], [-1.77, 1.25], [-1.66, 1.39], [-1.52, 1.43], [-1, 1.452], [-0.45, 1.46], [-0.05, 1.45], [0.2, 1.405], [0.5, 1.225], [0.78, 1.055], [0.93, 0.99], [1.2, 0.965], [1.5, 0.925], [1.7, 0.865], [1.84, 0.765], [1.91, 0.64], [1.93, 0.52]],
  edge: [[-1.92, 0.72], [-1.87, 1.0], [-1.77, 1.19], [-1.66, 1.325], [-1.52, 1.37], [-1, 1.395], [-0.45, 1.4], [-0.05, 1.385], [0.2, 1.33], [0.5, 1.15], [0.78, 0.99], [0.93, 0.945], [1.2, 0.93], [1.5, 0.89], [1.7, 0.825], [1.84, 0.725], [1.91, 0.61], [1.93, 0.5]],
  edgeW: [[-1.92, 0.62], [-1.6, 0.585], [-0.6, 0.6], [0.1, 0.615], [0.6, 0.66], [0.93, 0.69], [1.3, 0.67], [1.7, 0.6], [1.93, 0.5]],
  belt: [[-1.92, 0.68], [-1.86, 0.95], [-1.5, 0.965], [-0.6, 0.94], [0.4, 0.915], [0.93, 0.9], [1.3, 0.87], [1.6, 0.8], [1.84, 0.67], [1.93, 0.48]],
  wide: [[-1.92, 0.7], [-1.84, 0.79], [-1.6, 0.855], [-1.28, 0.878], [-0.5, 0.856], [0.4, 0.856], [1.22, 0.876], [1.55, 0.852], [1.78, 0.79], [1.93, 0.69]],
  sill: [[-1.92, 0.4], [-1.84, 0.27], [-1.6, 0.19], [1.5, 0.17], [1.8, 0.17], [1.93, 0.21]],
  fx: 1.25, rx: -1.276, r: 0.32, arch: 0.362, noseBend: 0.25, tailBend: 0.14, hip: 0.66, edgeR: 0.1,
};
const roof: Ink = { c: '#0a0b0d', r: 0.14, m: 0.1 }, satin: Ink = { c: '#33363a', r: 0.42, m: 0.3 }, both = (f: (s: number) => void) => { f(1); f(-1); };

export function electricMini(px: number, level: Level) {
  const k = new Skin(px, -2.05, 4.1, 1.52), m = new Mesher(k), c = roadBody(m, MINI, level), r = new RoadSkin(k, MINI, c);
  // black roof and pillars over a coloured body
  k.on('side', () => {
    const top: Key[] = [], bot: Key[] = [];
    for (let i = 0; i <= 40; i++) { const x = 0.96 - (2.82 * i) / 40; top.push([x, 1.52]); bot.unshift([x, c.belt(x) + 0.012]); }
    k.fill([...top, ...bot], roof);
  });
  r.windows(0.86, -1.7, { drop: 0.045, rise: 0.035, tailLift: 0.05, frame: roof, seats: [-0.02, -0.9] });
  k.on('side', () => {
    k.fill([[-0.5, 0.93], [-0.57, 0.93], [-0.63, 1.38], [-0.54, 1.38]], roof); k.fill([[-1.42, 0.96], [-1.75, 0.96], [-1.75, 1.36], [-1.52, 1.36]], roof);
    k.line([[-0.24, 0.98], [-0.3, 1.18]], 0.022, { c: '#7e1712', r: 0.4 }); // red piping on the seat
  });
  k.on('top', () => { k.fill([[0.9, -0.95], [0.96, -0.6], [0.96, 0.6], [0.9, 0.95], [-1.9, 0.95], [-1.9, -0.95]], roof); k.line([[-0.25, -0.5], [-0.25, 0.5], [-0.95, 0.5], [-0.95, -0.5]], 0.008, { c: '#000000', r: 0.5 }, true); });
  r.screen(0.95, 0.14, 0.05, 0.07, 0.02);
  // one long door each side, charging flap behind it
  r.door([[0.72, 0.92], [0.76, 0.6], [0.7, 0.32], [0.62, 0.25], [-0.42, 0.25], [-0.53, 0.42], [-0.55, 0.95]]).handle(-0.36, 0.83, satin);
  k.on('side', () => {
    k.line([[-1.12, 0.89], [-0.96, 0.89], [-0.96, 0.74], [-1.12, 0.74]], 0.007, INK.gap, true, 0.06);
    k.line([[1.6, 0.68], [0.6, 0.74], [-0.8, 0.76], [-1.7, 0.82]], 0.03, { c: 'rgba(255,255,255,0.06)', r: 0.28, m: 0.1 }); k.line([[0.85, 0.4], [-0.86, 0.4]], 0.025, INK.crease);
    k.fill([[0.88, 0.1], [0.85, 0.27], [-0.87, 0.27], [-0.9, 0.1]], satin); // sill trim
    k.fill([[2, 0.1], [1.6, 0.1], [1.64, 0.27], [2, 0.29]], satin); k.fill([[-2, 0.1], [-1.62, 0.1], [-1.67, 0.36], [-2, 0.4]], satin);
    k.fill([[1.67, 0.5], [1.68, 0.32], [1.84, 0.3], [1.86, 0.46]], INK.trim, 0.02); for (const y of [0.36, 0.42]) k.line([[1.69, y + 0.01], [1.83, y - 0.01]], 0.012, INK.paint); // slots behind the front wheel arch
    k.line([[1.02, 0.905], [1.55, 0.79]], 0.007, INK.gap);
    k.fill([[-2, 0.88], [-1.76, 0.88], [-1.72, 0.83], [-1.76, 0.68], [-2, 0.68]], INK.tailDark, 0.02); k.fill([[-2, 0.86], [-1.8, 0.86], [-1.8, 0.7], [-2, 0.7]], INK.tail, 0.02);
  });
  k.on('top', () => both(s => {
    k.fill([[1.0, 0.18 * s], [1.44, 0.18 * s], [1.44, 0.37 * s], [1.0, 0.39 * s]], INK.carbon); // bonnet stripes that break up into dots towards the nose
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) k.disc(1.455 + i * 0.026, (0.195 + j * 0.032 + (i % 2) * 0.016) * s, 0.0145 * (1 - i / 10), INK.carbon);
    k.line([[1.04, 0.72 * s], [1.6, 0.6 * s], [1.79, 0.3 * s], [1.81, 0]], 0.007, INK.gap, false, 0.15); k.line([[1.02, 0.47 * s], [1.72, 0.4 * s]], 0.028, INK.crease);
  }));
  k.on('front', () => {
    k.fill([[-0.63, 0.2], [-0.56, 0.52], [-0.44, 0.635], [0.44, 0.635], [0.56, 0.52], [0.63, 0.2]], satin, 0.05); // grey surround
    k.fill([[-0.57, 0.18], [-0.51, 0.5], [-0.41, 0.59], [0.41, 0.59], [0.51, 0.5], [0.57, 0.18]], { c: '#0b0c0e', r: 0.16 }, 0.05);
    k.fill([[-0.5, 0.2], [-0.47, 0.32], [0.47, 0.32], [0.5, 0.2]], INK.black, 0.02); for (const y of [0.225, 0.26, 0.295]) k.rect(-0.47, y, 0.94, 0.008, satin);
    k.rect(-1, 0.1, 2, 0.085, satin); both(s => { k.fill([[0.68 * s, 0.24], [0.9 * s, 0.24], [0.9 * s, 0.48], [0.71 * s, 0.5]], INK.trim, 0.02); for (const y of [0.32, 0.4]) k.rect(s > 0 ? 0.7 : -0.9, y, 0.2, 0.012, INK.paint); k.line([[0.27 * s, 0.18], [0.24 * s, 0.31]], 0.022, satin); });
    numberPlate(k, 0, 0.44, 'WATT UP');
  });
  k.on('rear', () => {
    k.rect(-1, 0.985, 2, 0.6, roof); k.fill([[-0.55, 1.05], [0.55, 1.05], [0.48, 1.32], [-0.48, 1.32]], INK.glass, 0.05); k.line([[0, 1.06], [0.24, 1.09]], 0.014, INK.trim);
    k.rect(-0.5, 0.745, 1, 0.085, roof, 0.01);
    both(s => { k.fill([[0.46 * s, 0.79], [0.62 * s, 0.9], [0.9 * s, 0.9], [0.9 * s, 0.66], [0.62 * s, 0.67]], INK.tailDark, 0.02); for (const y1 of [0.88, 0.695]) k.line([[0.52 * s, 0.788], [0.64 * s, y1], [0.88 * s, y1]], 0.024, INK.tail, false, 0.02); k.line([[0.56 * s, 0.788], [0.88 * s, 0.788]], 0.02, INK.tail); k.rect(s * 0.66 - 0.09, 0.4, 0.18, 0.025, INK.tailDark); });
    k.line([[-0.6, 1.0], [-0.56, 0.52], [0.56, 0.52], [0.6, 1.0]], 0.008, INK.gap, false, 0.07); k.fill([[-1, 0.1], [1, 0.1], [1, 0.34], [0.6, 0.37], [-0.6, 0.37], [-1, 0.34]], satin); numberPlate(k, 0, 0.63, 'WATT UP');
  }).on('top', () => k.fill([[-1.72, -0.95], [-1.72, 0.95], [-1.86, 0.95], [-1.86, -0.95]], roof));

  // round headlamps: dark lens, bright ring, two bright bars
  const put = (g: THREE.BufferGeometry, color: number, fin: typeof F[keyof typeof F], out: number) => { const q = g.translate(0, 0, out).rotateX(-0.3).rotateY(Math.PI / 2 - 0.42).translate(1.7, 0.74, 0.63); m.add(q, color, fin, { mirror: true }); };
  const n = level ? 28 : 12;
  put(new THREE.CylinderGeometry(0.137, 0.146, 0.09, n).rotateX(Math.PI / 2), 0x0c0d0f, F.gloss, -0.02);
  put(new THREE.TorusGeometry(0.128, 0.0105, level ? 8 : 4, n), 0xffffff, F.lamp, 0.025);
  put(new THREE.SphereGeometry(0.12, n, level ? 8 : 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.18), 0x15191e, F.glass, 0.022);
  if (level) for (const y of [0.04, -0.04]) put(block(0.2, 0.013, 0.006, 0.002).translate(0, y, 0), 0xffffff, F.lamp, 0.042);
  // spoiler over the back window
  m.add(block(0.17, 0.03, 1.04, 0.012), 0x0a0b0d, F.gloss, { at: [-1.66, 1.4, 0], rot: [0, 0, 0.2] });
  mirrors(m, 0.66, 1.0, 0.82, 0x0a0b0d, F.gloss, 1.12);
  return { m, k };
}
