import type { AwardId } from '../storage';
import type { Kart } from './physics';
import type { Train } from '../world/train';
import { GOALS, SPOTS } from './layout';
import { CROSSING } from './site';

/** The secret awards: coffee, lab delivery, a try on the oval, and beating the train. */
export class Quests {
  coffee: 'none' | 'carrying' | 'delivered' = 'none';
  private tried = false; private beat = false; private side = 0; private dashing = false;
  constructor(private kart: Kart, private train: Train, private award: (id: AwardId) => void) {}
  reset() { this.coffee = 'none'; this.tried = this.beat = this.dashing = false; this.side = 0; }
  step() {
    const k = this.kart, near = (p: { x: number; z: number }, r: number) => Math.hypot(k.x - p.x, k.z - p.z) < r;
    if (this.coffee === 'none' && near(SPOTS.cafe, 7)) { this.coffee = 'carrying'; this.award('coffee'); }
    else if (this.coffee === 'carrying' && near(SPOTS.lab, 5)) { this.coffee = 'delivered'; this.award('lab'); }
    if (!this.tried) for (const g of GOALS) {
      const c = Math.cos(g.ang), s = Math.sin(g.ang), f = (q: { x: number; z: number }) => -(q.x - g.x) * s + (q.z - g.z) * c, u = (k.x - g.x) * c + (k.z - g.z) * s;
      if (Math.abs(u) < g.half && f({ x: k.px, z: k.pz }) * f(k) <= 0 && Math.hypot(k.x - g.x, k.z - g.z) < 4 && k.speed > 2) { this.tried = true; this.award('try'); }
    }
    // rails: on one side, then the other, while the bells ring but before the train arrives
    if (Math.abs(k.x - CROSSING.x) < 9 && Math.abs(k.z - CROSSING.z) < 14) {
      const d = k.z - CROSSING.z + (k.x - CROSSING.x) * 0.13, sd = d > 2.2 ? 1 : d < -2.2 ? -1 : 0;
      if (sd && this.side && sd !== this.side && this.dashing && !this.beat) { this.beat = true; this.award('train'); }
      if (sd) { if (sd !== this.side) this.dashing = false; this.side = sd; }
      if (!sd) this.dashing = this.train.dash;
    } else { this.side = 0; this.dashing = false; }
  }
}
