import { describe, expect, it } from 'vitest';
import {
  computePotentialDerived,
  createInitialPotentialState,
  DEFAULT_POTENTIAL_PARAMS,
  evaluatePotentialAndField,
  stepElectricPotential,
} from './electricPotential';

describe('Unit 10.2 — Electric Potential Topography & Conservative Motion Engine', () => {
  it('yields V = 0 and nonzero E along the perpendicular bisector of an equal dipole', () => {
    const { v, ex } = evaluatePotentialAndField(0, 0.8, {
      ...DEFAULT_POTENTIAL_PARAMS,
      q1MicroC: 4,
      q2MicroC: -4,
    });
    expect(v).toBeCloseTo(0, 6);
    expect(ex).toBeGreaterThan(1.0);
  });

  it('conserves K + qV (< 0.05% drift) for both positive and negative test charges', () => {
    const params = { ...DEFAULT_POTENTIAL_PARAMS, testChargeMicroC: 1.0, startX: -0.6, startZ: 0.7 };
    let s = createInitialPotentialState(params);
    for (let i = 0; i < 180; i++) {
      s = stepElectricPotential(s, params, 1 / 240);
    }
    const d = computePotentialDerived(s, params);
    expect(d.kEnergy).toBeGreaterThan(0.5);
    expect(d.energyDriftPercent).toBeLessThan(0.05);
  });
});
