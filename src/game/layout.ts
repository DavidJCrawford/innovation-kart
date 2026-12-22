import { CROSSING, SITE, START_D, type V2 } from './site';
import { sdf, type Masks } from './masks';
import type { Track } from './track';

/**
 * Hand-placed details from Street View that OpenStreetMap doesn't have: fences, hedges, signs,
 * lamps, rugby posts. Shared by the 3D scenery and the collision world.
 */
const v = (...n: number[]): V2[] => { const o: V2[] = []; for (let i = 0; i < n.length; i += 2) o.push({ x: n[i], z: n[i + 1] }); return o; };

/** the red electric Mini behind the glass insurance office, in the space beside the white car: x, z, heading */
export const MINI_SPACE: [number, number, number] = [30.95, 7.5, 1.2];

export type FenceKind = 'post' | 'chain' | 'shade' | 'hedge' | 'security' | 'rail';
export interface Fence { kind: FenceKind; pts: V2[]; h: number }
/** post = post and wire, chain = mesh court fence, shade = green shade cloth, security = black palisade */
export const FENCES: Fence[] = [
  // the paddock along the east side of the avenue, with a gate at the farm track
  { kind: 'post', h: 1.15, pts: v(125, 316, 111, 270, 102, 210, 97.5, 193) },
  { kind: 'post', h: 1.15, pts: v(94, 181, 86, 130, 78, 75, 71.5, 28, 66, 0, 64, -12) },
  // back loop: outer paddocks
  { kind: 'post', h: 1.1, pts: v(60, -386, 120, -383.5, 150, -366, 200, -369.5, 262, -372, 283, -366) },
  { kind: 'post', h: 1.1, pts: v(323, -318, 330, -292, 334, -262) },
  { kind: 'shade', h: 1.7, pts: v(336, -250, 335, -215, 327, -196, 314, -180) },
  { kind: 'post', h: 1.1, pts: v(311, -178, 296, -165, 278, -156, 252, -152) },
  { kind: 'shade', h: 1.7, pts: v(248, -151.5, 214, -146) },
  // tennis courts beside the railway
  { kind: 'chain', h: 3, pts: v(41, -74, 43.5, -41, 11, -38, 9, -71, 41, -74) },
  // hedges
  { kind: 'hedge', h: 1.2, pts: v(-196, -156, -222, -161.5, -238, -165.5) },
  { kind: 'hedge', h: 1.0, pts: v(-56, -153.6, -74, -153.2) },
  { kind: 'hedge', h: 1.1, pts: v(143, -353.5, 158, -354) },
  // substation and dairy yard on the west side of Melody Lane
  { kind: 'security', h: 1.9, pts: v(-226, 126, -246, 130, -262, 134) },
  // railway corridor fences, open at the crossing
  { kind: 'post', h: 1.1, pts: v(64.5, -13, 130, -23, 286, -46) },
  { kind: 'post', h: 1.1, pts: v(63.5, -32.5, 130, -41, 286, -64) },
  { kind: 'post', h: 1.1, pts: v(47, -11, -20, -2, -110, 11) },
  { kind: 'post', h: 1.1, pts: v(45, -30.5, -20, -21, -110, -9) },
];

/** [x, z, half length, half width, rotation] */
export const SOLID_BOXES: [number, number, number, number, number][] = [
  [58.2, 53.5, 2.0, 0.45, -1.3],    // stone gabion wall at the Melody Lane corner
  [90.2, 291.5, 3.4, 0.5, -0.1],    // and at the Waihanga corner
  [92.6, 316, 2.6, 0.25, 1.35],      // Innovation Park entrance sign
  [43.8, 37.6, 3.0, 1.3, -1.97],     // outside stair on the glass insurance office
  [26.6, 114.1, 4.5, 0.75, 0.04],    // and on the dark workshop-office
];

/** rugby posts on the oval, one pair at each end */
export const GOALS = [{ x: -217, z: -304.5, ang: 0.202 }, { x: -202, z: -193.5, ang: 0.202 }].map(g => ({ ...g, half: 2.8 }));
/** street lamps: x, z, kind (tall curved street light or short campus post) */
export const LAMPS: [number, number, 'tall' | 'post' | 'globe'][] = [
  [114.5, 332, 'tall'], [97.5, 318, 'tall'], [77, 291, 'post'], [15, 280, 'post'], [-70, 291.5, 'post'], [-150, 278, 'post'],
  [47, 57, 'post'], [12, 90, 'post'], [-30, 88, 'post'], [-85, 98, 'post'], [-160, 107, 'post'], [-191, 180, 'post'], [-184, 250, 'post'],
  [45, -48, 'tall'], [57.5, -92, 'tall'], [57, -128, 'tall'], [-26, -169, 'globe'], [-70, -156.5, 'tall'], [-126, -166, 'globe'], [-200, -170.5, 'globe'], [-270, -176, 'globe'],
  [-262, -309, 'globe'], [-190, -345.5, 'globe'], [-120, -361.5, 'globe'], [-92, -340, 'globe'], [-62, -291, 'globe'], [2, -340, 'tall'], [25.5, -364, 'tall'],
  [110, -371, 'tall'], [205, -357.5, 'tall'], [309, -347, 'tall'], [325, -300, 'post'], [321, -232, 'post'], [240, -167, 'post'], [165, -152, 'post'], [100, -143.5, 'post'],
];
export const solidPosts = (): [number, number, number][] => [
  ...GOALS.flatMap(g => [-1, 1].map(s => [g.x + Math.cos(g.ang) * g.half * s, g.z + Math.sin(g.ang) * g.half * s, 0.12] as [number, number, number])),
  // legs of the start arch, and the crossing signals (positions match props.ts and train.ts)
  ...[-1, 1].map(k => { const [a, b] = [START_D - 1, START_D + 1].map(i => ({ x: SITE.route[i * 3], z: SITE.route[i * 3 + 1] })), l = Math.hypot(b.x - a.x, b.z - a.z), w = SITE.route[START_D * 3 + 2] + 0.9; return [SITE.route[START_D * 3] - ((b.z - a.z) / l) * w * k, SITE.route[START_D * 3 + 1] + ((b.x - a.x) / l) * w * k, 0.55] as [number, number, number]; }),
  ...[1, -1].map(k => [CROSSING.x + 0.13 * 8.4 * k - 0.99 * 6.1 * k, CROSSING.z + 0.99 * 8.4 * k + 0.13 * 6.1 * k, 0.4] as [number, number, number]),
  ...LAMPS.map(([x, z]) => [x, z, 0.12] as [number, number, number]),
];

/** Small roadside things placed by eye (x, z): signs and poles. */
export const SIGN_POSTS: Record<string, [number, number]> = { melody: [60.5, 57], waihanga: [86, 280], ruakura: [56.5, -141], s30a: [96, 300], s25: [39, -167], s30b: [57.5, 2], train1: [57.5, 24], train2: [46, -72], train3: [66, -72] };

/** Step every pole back from the kerb (and off footpaths) using the ground mask, before anything is built. */
export function clearRoads(m: Masks, track: Track) {
  const fix = (p: { [i: number]: unknown }) => {
    let x = p[0] as number, z = p[1] as number;
    const q = track.samples.reduce((a, b) => ((b.x - x) ** 2 + (b.z - z) ** 2 < (a.x - x) ** 2 + (a.z - z) ** 2 ? b : a));
    let dx = x - q.x, dz = z - q.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    for (let i = 0; i < 40 && (sdf(m.ground, 0, x, z) > -0.7 || sdf(m.ground, 1, x, z) > -0.25 || sdf(m.ground, 2, x, z) > -0.5); i++) { x += dx * 0.25; z += dz * 0.25; }
    p[0] = x; p[1] = z;
  };
  // trees mapped onto the carriageway step back to the verge; the few that can't are dropped
  SITE.trees = SITE.trees.filter(t => {
    const q = track.samples.reduce((a, b) => ((b.x - t[0]) ** 2 + (b.z - t[1]) ** 2 < (a.x - t[0]) ** 2 + (a.z - t[1]) ** 2 ? b : a)), d = Math.hypot(q.x - t[0], q.z - t[1]);
    if (d > q.halfWidth + 1.4 || sdf(m.ground, 0, t[0], t[1]) < -0.6) return true;
    const ux = (t[0] - q.x) / (d || 1), uz = (t[1] - q.z) / (d || 1);
    for (let k = q.halfWidth + 1; k < q.halfWidth + 9; k += 0.5) if (sdf(m.ground, 0, q.x + ux * k, q.z + uz * k) < -1.1) { t[0] = q.x + ux * k; t[1] = q.z + uz * k; return true; }
    return false;
  });
  LAMPS.forEach(fix); Object.values(SIGN_POSTS).forEach(fix);
}

/** cows, grazing in the paddocks */
export const COWS: V2[] = v(128, 150, 137, 162, 150, 141, 158, 172, 142, 185, 120, 95, 131, 88, 149, 104, 166, 96, 118, 52, 171, 150, 190, 130, 205, 158, 355, -300, 366, -288, 349, -262, 372, -250, 361, -318, 120, -398, 142, -407, 170, -401, 385, -290, 158, 60, 178, 70);

/** places the side quests use */
export const SPOTS = {
  cafe: { x: 0, z: 207 },       // outside Weave Cafe
  lab: { x: -100, z: -289 },    // on the lawn under the research tower, just off the road
};
export const ROUTE_POINTS = SITE.route.length / 3;
