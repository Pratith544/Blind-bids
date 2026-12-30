import { describe, expect, it } from 'vitest';
import { pose, turned } from '../src/play/tilt';

const D = Math.PI / 180;
describe('turning the phone', () => {
  it('to the right looks right, however far back the phone leans', () => {
    for (const lean of [90, 60, 40, 10, 130]) { const t = turned(pose(100, lean, 0), pose(90, lean, 0), 0); expect(t.right).toBeCloseTo(10 * D, 3); expect(Math.abs(t.up)).toBeLessThan(0.02); }
  });
  it('past north is still a small turn', () => { expect(turned(pose(2, 70, 0), pose(357, 70, 0), 0).right).toBeCloseTo(5 * D, 3); });
  it('leaning it back looks up', () => { const t = turned(pose(30, 60, 0), pose(30, 66, 0), 0); expect(t.up).toBeCloseTo(6 * D, 3); expect(t.right).toBeCloseTo(0, 5); });
  it('works the same with the phone on either side', () => {
    // Upright on its side, the picture is rotated by 90 or 270 degrees, and gamma says how far it leans.
    for (const [screen, sign] of [[90, -1], [270, 1]] as const) {
      const up = turned(pose(0, 0, sign * 80), pose(0, 0, sign * 85), screen), right = turned(pose(50, 0, sign * 85), pose(44, 0, sign * 85), screen);
      expect(up.up).toBeCloseTo(5 * D, 3); expect(Math.abs(up.right)).toBeLessThan(1e-6); expect(right.right).toBeCloseTo(6 * D, 3);
    }
  });
});
