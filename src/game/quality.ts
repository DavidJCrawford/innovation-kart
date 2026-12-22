import type * as THREE from 'three';

/** Picks a render resolution that keeps the game at full speed: Retina when it can, a little softer when it can't. */
export class Resolution {
  ratio: number;
  private max: number; private min: number; private ms: number[] = []; private good = 0;
  constructor(private r: THREE.WebGLRenderer, touch: boolean) {
    this.max = Math.min(devicePixelRatio || 1, touch ? 1.6 : 2); this.min = Math.min(this.max, touch ? 0.9 : 1);
    this.ratio = Math.min(this.max, touch ? 1.3 : 1.75); r.setPixelRatio(this.ratio);
  }
  frame(ms: number) {
    if (ms > 200 || ms <= 0) return; // tab was hidden
    this.ms.push(ms); if (this.ms.length < 90) return;
    const s = this.ms.sort((a, b) => a - b), mid = s[45], slow = s[76]; this.ms = [];
    if (mid > 19 || slow > 26) { this.set(this.ratio * 0.86); this.good = -4; }
    else if (slow < 17.6 && ++this.good >= 4) { this.set(this.ratio * 1.1); this.good = 0; }
  }
  private set(v: number) { v = Math.max(this.min, Math.min(this.max, v)); if (Math.abs(v - this.ratio) < 0.02) return; this.ratio = v; this.r.setPixelRatio(v); }
}
