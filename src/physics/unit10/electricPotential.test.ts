import { describe, expect, it } from 'vitest';
import {
  computePotentialDerived,
  createInitialPotentialState,
  DEFAULT_POTENTIAL_PARAMS,
  evaluatePotentialAndField,
  K_E,
  stepElectricPotential,
} from './electricPotential';

describe('Unit 10.2 — Exact SI Electric Potential Topography & Conservative Motion Engine', () => {
  it('computes exact SI potential V = k_e * sum(q_i / r_i) and exact U_E = q_0 * V', () => {
    const params = {
      ...DEFAULT_POTENTIAL_PARAMS,
      q1MicroC: 4.0,
      q2MicroC: -2.0,
      separation: 2.8,
      testChargeMicroC: 1.5,
      startX: -0.4,
      startZ: 1.0,
    };
    const r1 = Math.hypot(params.startX - -1.4, params.startZ);
    const r2 = Math.hypot(params.startX - 1.4, params.startZ);
    const expectedV =
      K_E * ((params.q1MicroC * 1e-6) / r1 + (params.q2MicroC * 1e-6) / r2);
    const expectedKV = expectedV * 1e-3;
    const expectedUEmJ = params.testChargeMicroC * expectedKV;

    const s = createInitialPotentialState(params);
    const d = computePotentialDerived(s, params);

    expect(d.potentialV).toBeCloseTo(expectedV, 6);
    expect(d.potentialKV).toBeCloseTo(expectedKV, 6);
    expect(d.uEnergyMJ).toBeCloseTo(expectedUEmJ, 6);
    expect(d.kEnergyMJ).toBeCloseTo(0, 10);
    expect(d.eTotalMJ).toBeCloseTo(expectedUEmJ, 6);
  });

  it('yields V = 0 and nonzero exact SI E along the perpendicular bisector of an equal dipole', () => {
    const params = {
      ...DEFAULT_POTENTIAL_PARAMS,
      q1MicroC: 4,
      q2MicroC: -4,
      separation: 2.8,
    };
    const { v, ex, ez } = evaluatePotentialAndField(0, 0.8, params);
    const r = Math.hypot(1.4, 0.8);
    const expectedEx = (2 * K_E * 4e-6 * 1.4) / (r * r * r);
    expect(v).toBeCloseTo(0, 6);
    expect(ez).toBeCloseTo(0, 6);
    expect(ex).toBeCloseTo(expectedEx, 4);
  });

  it('conserves K + q_0 V (< 0.1% drift) for both positive and negative test charges', () => {
    for (const q0 of [1.0, -1.5]) {
      const params = {
        ...DEFAULT_POTENTIAL_PARAMS,
        testChargeMicroC: q0,
        startX: -0.6,
        startZ: 0.7,
      };
      let s = createInitialPotentialState(params);
      for (let i = 0; i < 180; i++) {
        s = stepElectricPotential(s, params, 1 / 240);
      }
      const d = computePotentialDerived(s, params);
      expect(d.kEnergyMJ).toBeGreaterThan(1.0);
      expect(d.uEnergyMJ).toBeCloseTo(params.testChargeMicroC * d.potentialKV, 8);
      expect(d.energyDriftPercent).toBeLessThan(0.1);
    }
  });
});
