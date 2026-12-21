import { describe, expect, it } from 'vitest';
import {
  computeDoubleSlitDerived,
  DEFAULT_DOUBLE_SLIT_PARAMS,
  evaluateFraunhoferIntensity,
} from './doubleSlit';

describe('Unit 14 Lab 14.3 — Single-Slit Diffraction & Double-Slit Interference', () => {
  it('places bright maxima at m λ L / d and dark minima at (m + 1/2) λ L / d', () => {
    const p = {
      ...DEFAULT_DOUBLE_SLIT_PARAMS,
      apertureType: 'double-slit' as const,
      wavelengthNm: 500,
      slitSepUm: 50,
      screenDistM: 2.0,
      envelopeEnabled: false,
    };
    const d = computeDoubleSlitDerived(p);
    // Δy = (500e-9 * 2.0) / 50e-6 = 0.02 m = 20 mm
    expect(d.fringeSpacingMm).toBeCloseTo(20, 6);
    expect(evaluateFraunhoferIntensity(0, p)).toBeCloseTo(1, 6);
    expect(evaluateFraunhoferIntensity(10, p)).toBeCloseTo(0, 3);
    expect(evaluateFraunhoferIntensity(20, p)).toBeCloseTo(1, 3);
  });

  it('places the first single-slit minimum at a sin(θ) = λ', () => {
    const p = {
      ...DEFAULT_DOUBLE_SLIT_PARAMS,
      apertureType: 'single-slit' as const,
      wavelengthNm: 500,
      slitWidthUm: 10,
      screenDistM: 2.0,
    };
    const d = computeDoubleSlitDerived(p);
    // Central width = 2 * λ L / a = 2 * 100 mm = 200 mm -> first zero near y = 100.125 mm (exact tan vs sin)
    expect(d.centralWidthMm).toBeCloseTo(200, 5);
    const yZero = (p.screenDistM * 1e3) * Math.tan(Math.asin(500e-9 / 10e-6));
    expect(evaluateFraunhoferIntensity(yZero, p)).toBeLessThan(1e-6);
  });
});
