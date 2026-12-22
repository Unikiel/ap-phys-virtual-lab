import { describe, expect, it } from 'vitest';
import {
  computeFaradayDerived,
  createInitialFaradayState,
  DEFAULT_FARADAY_PARAMS,
  RAIL_X_MAX,
  stepFaradayRail,
  type FaradayRailParams,
} from './faradayRail';

describe('Unit 12 Lab 12.2 — Faraday Motional EMF & Lenz Magnetic Braking', () => {
  it('satisfies exact Faraday EMF |ε| = Bℓv and P_mech = P_elec in Constant-Speed mode', () => {
    const p: FaradayRailParams = {
      ...DEFAULT_FARADAY_PARAMS,
      magneticB: 1.0,
      railWidthM: 1.5,
      initialSpeedMS: 2.0,
      resistanceOhm: 3.0,
      constantSpeed: true,
    };
    const s = createInitialFaradayState(p);
    const d = computeFaradayDerived(s, p);

    expect(d.emfV).toBeCloseTo(3.0, 6);
    expect(d.currentA).toBeCloseTo(1.0, 6);
    expect(d.brakingForceN).toBeCloseTo(1.5, 6);
    expect(d.powerMechW).toBeCloseTo(3.0, 6);
    expect(d.powerElecW).toBeCloseTo(3.0, 6);
    expect(d.powerMechW).toBeCloseTo(d.powerElecW, 8);
  });

  it('conserves K(t) + E_heat(t) = K0 to < 0.05% during Free-Coast magnetic braking', () => {
    const p: FaradayRailParams = {
      ...DEFAULT_FARADAY_PARAMS,
      magneticB: 1.4,
      railWidthM: 1.5,
      initialSpeedMS: 3.2,
      resistanceOhm: 2.0,
      barMassKg: 0.8,
      constantSpeed: false,
    };
    let s = createInitialFaradayState(p);
    for (let i = 0; i < 240; i++) {
      s = stepFaradayRail(s, p, 1 / 240);
    }
    const d = computeFaradayDerived(s, p);
    expect(s.v).toBeLessThan(p.initialSpeedMS);
    expect(s.heatJ).toBeGreaterThan(0);
    expect(d.energyDriftPct).toBeLessThan(0.05);
    // Matches exact analytical exponential decay v(t) = v0 * exp(-t / tau)
    const vExact = p.initialSpeedMS * Math.exp(-s.t / d.brakingTauS);
    expect(s.v).toBeCloseTo(vExact, 3);
  });

  it('preserves velocity and < 0.05% energy drift when reaching RAIL_X_MAX in Free-Coast mode', () => {
    const p: FaradayRailParams = {
      ...DEFAULT_FARADAY_PARAMS,
      magneticB: 0.4,
      railWidthM: 1.0,
      initialSpeedMS: 4.5,
      resistanceOhm: 8.0,
      barMassKg: 1.5,
      constantSpeed: false,
    };
    let s = createInitialFaradayState(p);
    for (let i = 0; i < 600; i++) {
      s = stepFaradayRail(s, p, 1 / 240);
      if (s.reachedEnd) break;
    }
    expect(s.reachedEnd).toBe(true);
    expect(s.x).toBeCloseTo(RAIL_X_MAX, 6);
    expect(s.v).toBeGreaterThan(1.0);
    const d = computeFaradayDerived(s, p);
    expect(d.energyDriftPct).toBeLessThan(0.05);
    // Subsequent steps stay halted at RAIL_X_MAX with preserved energy
    const sAfter = stepFaradayRail(s, p, 1 / 240);
    expect(sAfter).toEqual(s);
  });
});
