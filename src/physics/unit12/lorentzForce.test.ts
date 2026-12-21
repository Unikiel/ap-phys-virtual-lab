import { describe, expect, it } from 'vitest';
import {
  computeCyclotronRadius,
  computeLorentzDerived,
  createInitialLorentzState,
  DEFAULT_LORENTZ_PARAMS,
  MU_0,
  stepLorentz,
  type LorentzParams,
} from './lorentzForce';

describe('Unit 12 Lab 12.1 — Lorentz Cyclotron, Velocity Selector & Parallel Wires', () => {
  it('conserves kinetic energy to < 0.05% over a full cyclotron orbit (W_B = 0)', () => {
    const p: LorentzParams = {
      ...DEFAULT_LORENTZ_PARAMS,
      chargeQ: 1.5,
      massKg: 1.0,
      speedV0: 3.0,
      pitchAngleDeg: 0,
      magneticB: 1.5,
      eSelectorEnabled: false,
    };
    const rExpected = computeCyclotronRadius(p);
    expect(rExpected).toBeCloseTo((1.0 * 3.0) / (1.5 * 1.5), 6);

    let s = createInitialLorentzState(p);
    const derived0 = computeLorentzDerived(s, p);
    const steps = Math.round(derived0.cyclotronPeriodS / (1 / 240));
    for (let i = 0; i < steps; i++) {
      s = stepLorentz(s, p, 1 / 240);
    }
    const derivedEnd = computeLorentzDerived(s, p);
    expect(derivedEnd.energyDriftPct).toBeLessThan(0.05);
    // Radius from origin stays equal to rExpected
    const rActual = Math.hypot(s.x, s.z);
    expect(rActual).toBeCloseTo(rExpected, 2);
  });

  it('produces an undeflected straight beam when v0 = E / B in Velocity Selector mode', () => {
    const p: LorentzParams = {
      ...DEFAULT_LORENTZ_PARAMS,
      chargeQ: 2.0,
      massKg: 1.2,
      magneticB: 1.5,
      electricE: 6.0,
      speedV0: 4.0, // exact E/B = 6.0 / 1.5 = 4.0 m/s
      pitchAngleDeg: 0,
      eSelectorEnabled: true,
    };
    let s = createInitialLorentzState(p);
    for (let i = 0; i < 180; i++) {
      s = stepLorentz(s, p, 1 / 240);
    }
    expect(Math.abs(s.z)).toBeLessThan(1e-6);
    expect(s.vx).toBeCloseTo(4.0, 5);
  });

  it('computes exact parallel wire force F/L = μ₀ I₁ I₂ / (2π d) and attraction/repulsion', () => {
    const pSame: LorentzParams = {
      ...DEFAULT_LORENTZ_PARAMS,
      mode: 'parallel-wires',
      current1A: 5.0,
      current2A: 8.0,
      wireSeparationM: 0.5,
      wireLengthM: 4.0,
    };
    const dSame = computeLorentzDerived(createInitialLorentzState(pSame), pSame);
    const expectedFL = ((MU_0 * 5.0 * 8.0) / (2 * Math.PI * 0.5)) * 1e6;
    expect(dSame.forcePerLengthMicroNPerM).toBeCloseTo(expectedFL, 4);
    expect(dSame.wireInteraction).toBe('attractive');

    const pOpp: LorentzParams = { ...pSame, current2A: -8.0 };
    const dOpp = computeLorentzDerived(createInitialLorentzState(pOpp), pOpp);
    expect(dOpp.wireInteraction).toBe('repulsive');
  });
});
