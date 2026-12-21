import { describe, expect, it } from 'vitest';
import { computeKirchhoffDerived, DEFAULT_KIRCHHOFF_PARAMS } from './kirchhoffNetwork';

describe('Unit 11.2 — Kirchhoff Loop & Junction Compound DC Network Engine', () => {
  it('enforces exact junction current split I2/I3 = R3/R2 and zero loop/junction residuals', () => {
    const d = computeKirchhoffDerived({
      ...DEFAULT_KIRCHHOFF_PARAMS,
      emfV: 23,
      r1Ohm: 4,
      r2Ohm: 10,
      r3Ohm: 30, // R_p = 7.5 Ohm, R_eq = 11.5 Ohm -> I1 = 2.0 A, I2 = 1.5 A, I3 = 0.5 A
    });

    expect(d.rParallelOhm).toBeCloseTo(7.5, 5);
    expect(d.rEqOhm).toBeCloseTo(11.5, 5);
    expect(d.i1A).toBeCloseTo(2.0, 5);
    expect(d.i2A).toBeCloseTo(1.5, 5);
    expect(d.i3A).toBeCloseTo(0.5, 5);
    expect(d.junctionResidualA).toBeLessThan(1e-12);
    expect(d.loop1ResidualV).toBeLessThan(1e-12);
    expect(d.loop2ResidualV).toBeLessThan(1e-12);
  });
});
