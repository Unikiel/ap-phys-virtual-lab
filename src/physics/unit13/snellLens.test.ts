import { describe, expect, it } from 'vitest';
import {
  computeSnellLensDerived,
  DEFAULT_SNELL_LENS_PARAMS,
  type SnellLensParams,
} from './snellLens';

describe('Unit 13 Lab 13.2 — Snell Refraction, TIR & Thin-Lens Equation', () => {
  it('computes exact Snell refraction angle and glass-to-air critical angle (41.81 deg)', () => {
    const p: SnellLensParams = {
      ...DEFAULT_SNELL_LENS_PARAMS,
      mode: 'snell-tank',
      n1: 1.5,
      n2: 1.0,
      incidentAngleDeg: 30,
    };
    const d = computeSnellLensDerived(p);
    expect(d.isTIR).toBe(false);
    // sin(θ2) = 1.5 * 0.5 = 0.75 => θ2 = 48.5904 deg
    expect(d.refractedAngleDeg!).toBeCloseTo((Math.asin(0.75) * 180) / Math.PI, 4);
    expect(d.criticalAngleDeg!).toBeCloseTo((Math.asin(1 / 1.5) * 180) / Math.PI, 4);

    // Above critical angle -> Total Internal Reflection
    const dTir = computeSnellLensDerived({ ...p, incidentAngleDeg: 45 });
    expect(dTir.isTIR).toBe(true);
    expect(dTir.refractedAngleDeg).toBeNull();
  });

  it('satisfies exact thin-lens equation for converging and diverging lenses', () => {
    const conv: SnellLensParams = {
      ...DEFAULT_SNELL_LENS_PARAMS,
      mode: 'thin-lens',
      lensType: 'converging',
      lensFocalMagM: 1.0,
      objectDistM: 1.5,
    };
    const dConv = computeSnellLensDerived(conv);
    expect(dConv.imageDistM).toBeCloseTo(3.0, 6);
    expect(dConv.magnification).toBeCloseTo(-2.0, 6);
    expect(dConv.isReal).toBe(true);

    const div: SnellLensParams = {
      ...conv,
      lensType: 'diverging',
      objectDistM: 2.0,
    };
    const dDiv = computeSnellLensDerived(div);
    expect(dDiv.imageDistM).toBeCloseTo(-2 / 3, 6);
    expect(dDiv.magnification).toBeCloseTo(1 / 3, 6);
    expect(dDiv.isReal).toBe(false);
  });
});
