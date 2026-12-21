import { describe, expect, it } from 'vitest';
import {
  computeBohrBlackbodyDerived,
  DEFAULT_BOHR_PARAMS,
  evaluateNormalizedPlanck,
  WIEN_B_NM_K,
} from './bohrBlackbody';

describe('Unit 15 Lab 15.1 — Bohr Hydrogen Spectra & Wien Blackbody Radiation', () => {
  it('computes exact H-alpha Balmer transition n=3 -> n=2 (ΔE = 1.889 eV, λ ≈ 656 nm)', () => {
    const d = computeBohrBlackbodyDerived({ ...DEFAULT_BOHR_PARAMS, nInitial: 3, nFinal: 2 });
    expect(d.isEmission).toBe(true);
    expect(d.deltaEEV).toBeCloseTo(13.6 * (1 / 4 - 1 / 9), 4);
    expect(d.photonWavelengthNm).toBeCloseTo(656.3, 0);
    expect(d.photonFreqPHz).toBeCloseTo(0.4568, 3);
    expect(d.seriesLabel).toBe('Balmer (Visible)');
  });

  it('obeys Wien’s displacement law λ_max = b/T and peaks at 1.0 in Planck radiance', () => {
    const d3000 = computeBohrBlackbodyDerived({ ...DEFAULT_BOHR_PARAMS, blackbodyTempK: 3000 });
    const d6000 = computeBohrBlackbodyDerived({ ...DEFAULT_BOHR_PARAMS, blackbodyTempK: 6000 });
    expect(d3000.wienPeakNm).toBeCloseTo(WIEN_B_NM_K / 3000, 2);
    expect(d6000.wienPeakNm).toBeCloseTo(d3000.wienPeakNm / 2, 2);
    expect(d6000.relativeRadiatedPower).toBeCloseTo(16 * d3000.relativeRadiatedPower, 5);
    expect(evaluateNormalizedPlanck(d6000.wienPeakNm, 6000)).toBeCloseTo(1.0, 5);
  });
});
