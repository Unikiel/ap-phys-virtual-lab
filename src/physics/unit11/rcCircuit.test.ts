import { describe, expect, it } from 'vitest';
import {
  computeRcDerived,
  createInitialRcState,
  DEFAULT_RC_PARAMS,
  stepRcCircuit,
} from './rcCircuit';

describe('Unit 11.3 — RC Charging & Discharging Transient Engine', () => {
  it('reaches exact 1 - e^(-1) = 63.21% EMF at t = tau during charging and e^(-1) = 36.79% during discharging', () => {
    const pCharge = { ...DEFAULT_RC_PARAMS, switchMode: 'charge' as const, emfV: 12, resistanceKOhm: 2, capacitanceUF: 500 };
    let sc = createInitialRcState(pCharge);
    // Step exactly 1.00 s = 1 tau
    for (let i = 0; i < 120; i++) sc = stepRcCircuit(sc, pCharge, 1 / 120);
    const dc = computeRcDerived(sc, pCharge);
    expect(dc.tauS).toBeCloseTo(1.0, 5);
    expect(sc.vcV).toBeCloseTo(12 * (1 - Math.exp(-1)), 4);
    expect(dc.loopResidualV).toBeLessThan(1e-12);

    const pDis = { ...pCharge, switchMode: 'discharge' as const };
    let sd = createInitialRcState(pDis);
    for (let i = 0; i < 120; i++) sd = stepRcCircuit(sd, pDis, 1 / 120);
    expect(sd.vcV).toBeCloseTo(12 * Math.exp(-1), 4);
  });
});
