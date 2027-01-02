import type { Renderer } from './Renderer';
/** Keeps the game smooth on slower computers: watches the real time between pictures and trades sharpness for speed in small steps, then tries to win it back. Only the live loop uses it, so recorded runs are never touched. */
export const STEPS: { scale: number; msaa: number; half: boolean }[] = [{ scale: 1, msaa: 9, half: false }, { scale: 0.85, msaa: 9, half: false }, { scale: 0.74, msaa: 9, half: true }, { scale: 0.64, msaa: 2, half: true }, { scale: 0.54, msaa: 0, half: true }];
export class Governor {
  step = 0; private a: number[] = []; private rest = 1; private since = 0; private patience = 14; private before = 0; private check = false; private sulk = 25;
  constructor(private r: Renderer) {}
  private next = -1; /** a change of sharpness shows, so inside a film shot it waits for the next cut */ private hold = false; private from = 0;
  private to(n: number) { if (this.hold) { this.next = n; return; } this.next = -1; this.from = this.step; this.step = n; this.r.drop = STEPS[n]; this.r.resize(); this.a = []; this.rest = 0.6; this.since = 0; }
  reset() { this.hold = false; this.next = -1; if (this.step) this.to(0); this.patience = 14; this.sulk = 25; this.check = false; this.a = []; }
  tick(dt: number, target: number, hold = false) {
    this.hold = hold; if (this.next >= 0) { if (!hold) this.to(this.next); return; }
    if (dt > 0.25) { this.a = []; this.rest = 0.5; return; } if ((this.rest -= dt) > 0) return; this.since += dt; this.a.push(dt); if (this.a.length < 40) return;
    const s = this.a.sort((x, y) => x - y), ms = s.slice(4, 36).reduce((x, y) => x + y) / 32; this.a = []; // the slowest few are hitches, not the pace
    if (this.check) { this.check = false; if (ms > this.before * 0.94) { this.to(this.from); this.rest = this.sulk; this.sulk = Math.min(300, this.sulk * 2); return; } } // fewer pixels did not help, so pixels are not the problem
    if (ms > target * 1.08 && this.step < STEPS.length - 1) { if (this.since < 5) this.patience = Math.min(180, this.patience * 2); this.before = ms; this.to(Math.min(STEPS.length - 1, this.step + (ms > target * 1.7 ? 2 : 1))); this.check = true; }
    else if (this.step && ms < target * 1.05 && this.since > this.patience) this.to(this.step - 1);
  }
}
