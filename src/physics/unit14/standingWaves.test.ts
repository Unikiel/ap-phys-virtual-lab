import { describe, expect, it } from 'vitest';
import {
  computeStandingWaveDerived,
  DEFAULT_STANDING_WAVE_PARAMS,
  evaluateStandingDisplacement,
} from './standingWaves';

describe('Unit 14 Lab 14.1 — Standing String Harmonics & Acoustic Beats', () => {
  it('computes exact wave speed v = sqrt(F_T/μ), λ_n = 2L/n, and quadrupling tension doubles f_1', () => {
    const p1 = { ...DEFAULT_STANDING_WAVE_PARAMS, tensionN: 16, linearDensityKgPerM: 0.01, stringLengthM: 2.0, harmonicN: 4 };
    const d1 = computeStandingWaveDerived(p1);
    expect(d1.waveSpeedMS).toBeCloseTo(40, 6);
    expect(d1.wavelengthM).toBeCloseTo(1.0, 6);
    expect(d1.fundamentalHz).toBeCloseTo(10, 6);
    expect(d1.frequencyHz).toBeCloseTo(40, 6);
    expect(d1.nodeCount).toBe(5);
    expect(d1.antinodeCount).toBe(4);

    // Quadrupling tension doubles wave speed and frequency
    const d2 = computeStandingWaveDerived({ ...p1, tensionN: 64 });
    expect(d2.waveSpeedMS).toBeCloseTo(2 * d1.waveSpeedMS, 6);
    expect(d2.fundamentalHz).toBeCloseTo(2 * d1.fundamentalHz, 6);
  });

  it('guarantees zero displacement strictly at all n+1 nodes and exact beat frequency |f1 - f2|', () => {
    const p = { ...DEFAULT_STANDING_WAVE_PARAMS, harmonicN: 4, freq1Hz: 6.0, freq2Hz: 7.5 };
    for (let k = 0; k <= 4; k++) {
      expect(Math.abs(evaluateStandingDisplacement(k / 4, 0.7, p))).toBeLessThan(1e-12);
    }
    const d = computeStandingWaveDerived(p);
    expect(d.beatFreqHz).toBeCloseTo(1.5, 6);
  });
});
