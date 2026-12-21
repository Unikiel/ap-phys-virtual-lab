import { describe, expect, it } from 'vitest';
import {
  computeDopplerPolarDerived,
  DEFAULT_DOPPLER_POLAR_PARAMS,
} from './dopplerPolarization';

describe('Unit 14 Lab 14.2 — Doppler Shift & Malus’s Law Polarization', () => {
  it('computes exact approaching and receding Doppler frequencies', () => {
    const d = computeDopplerPolarDerived({
      ...DEFAULT_DOPPLER_POLAR_PARAMS,
      waveSpeedMS: 340,
      sourceFreqHz: 400,
      sourceSpeedMS: 102,
    });
    expect(d.machNumber).toBeCloseTo(0.3, 6);
    expect(d.freqFrontHz!).toBeCloseTo(400 / 0.7, 4);
    expect(d.freqBackHz).toBeCloseTo(400 / 1.3, 4);
  });

  it('obeys Malus’s Law I2 = (I0/2) cos^2(θ) at 0°, 60°, and 90°', () => {
    const d0 = computeDopplerPolarDerived({ ...DEFAULT_DOPPLER_POLAR_PARAMS, incidentIntensity: 100, analyzerAngleDeg: 0 });
    expect(d0.iAfterPolarizer1).toBeCloseTo(50, 6);
    expect(d0.iAfterAnalyzer).toBeCloseTo(50, 6);

    const d60 = computeDopplerPolarDerived({ ...DEFAULT_DOPPLER_POLAR_PARAMS, incidentIntensity: 100, analyzerAngleDeg: 60 });
    expect(d60.iAfterAnalyzer).toBeCloseTo(12.5, 6);

    const d90 = computeDopplerPolarDerived({ ...DEFAULT_DOPPLER_POLAR_PARAMS, incidentIntensity: 100, analyzerAngleDeg: 90 });
    expect(d90.iAfterAnalyzer).toBeCloseTo(0, 8);
  });
});
