import { describe, expect, it } from 'vitest';
import {
  computeCoulombFieldDerived,
  DEFAULT_COULOMB_PARAMS,
  K_COULOMB,
} from './coulombField';

describe('Unit 10.1 — 3D Coulomb Force & Electric Field Superposition Engine', () => {
  it('cancels E to zero at the midpoint between equal like charges and adds for an opposite dipole', () => {
    const like = computeCoulombFieldDerived({
      ...DEFAULT_COULOMB_PARAMS,
      q1MicroC: 4,
      q2MicroC: 4,
      separation: 2.0,
      probeX: 0,
      probeZ: 0,
    });
    expect(like.eMagKNPerC).toBeCloseTo(0, 5);

    const dipole = computeCoulombFieldDerived({
      ...DEFAULT_COULOMB_PARAMS,
      q1MicroC: 4,
      q2MicroC: -4,
      separation: 2.0,
      probeX: 0,
      probeZ: 0,
    });
    // Both charges at r = 1.0 m contribute k * 4e-6 / 1^2 along +x
    const expectedKN = (2 * K_COULOMB * 4e-6) / 1000;
    expect(dipole.exKNPerC).toBeCloseTo(expectedKN, 3);
    expect(dipole.potentialKV).toBeCloseTo(0, 5);
  });

  it('obeys exact inverse-square scaling and flips F_E sign for negative test charge', () => {
    const p1 = computeCoulombFieldDerived({
      ...DEFAULT_COULOMB_PARAMS,
      q1MicroC: 5,
      q2MicroC: 0,
      separation: 2.0, // q1 sits at x = -1.0
      probeX: 0.0, // r = 1.0 m
      probeZ: 0,
      probeChargeMicroC: 2,
    });
    const p2 = computeCoulombFieldDerived({
      ...DEFAULT_COULOMB_PARAMS,
      q1MicroC: 5,
      q2MicroC: 0,
      separation: 2.0,
      probeX: 1.0, // r = 2.0 m
      probeZ: 0,
      probeChargeMicroC: -2,
    });

    expect(p1.eMagKNPerC / p2.eMagKNPerC).toBeCloseTo(4.0, 4);
    expect(p1.fxN).toBeGreaterThan(0);
    expect(p2.fxN).toBeLessThan(0);
  });
});
