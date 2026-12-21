import { describe, expect, it } from 'vitest';
import {
  computeBuoyancyDerived,
  createInitialBuoyancyState,
  DEFAULT_BUOYANCY_PARAMS,
  P_ATM_KPA,
  stepBuoyancyTank,
} from './buoyancyTank';

describe('Unit 8.1 — Hydrostatic Pressure & Buoyancy Tank Engine', () => {
  it('settles a floating block to exact submerged fraction rho_obj / rho_f with F_b = mg', () => {
    const params = {
      ...DEFAULT_BUOYANCY_PARAMS,
      fluidDensity: 1000,
      objectDensity: 600,
      fluidDragEnabled: true,
    };
    let state = createInitialBuoyancyState(params);
    for (let i = 0; i < 1440; i++) {
      state = stepBuoyancyTank(state, params, 1 / 240);
    }
    const d = computeBuoyancyDerived(state, params);
    expect(d.submergedFraction).toBeCloseTo(0.6, 2);
    expect(d.buoyantForce).toBeCloseTo(d.weight, 0);
    expect(d.normalForce).toBe(0);
  });

  it('maintains full buoyant force F_b = rho_f V g and floor normal F_n = mg - F_b when sunken', () => {
    const params = {
      ...DEFAULT_BUOYANCY_PARAMS,
      fluidDensity: 1000,
      objectDensity: 2400,
      blockVolume: 0.2,
    };
    let state = createInitialBuoyancyState(params);
    for (let i = 0; i < 1200; i++) {
      state = stepBuoyancyTank(state, params, 1 / 240);
    }
    const d = computeBuoyancyDerived(state, params);
    expect(d.isOnFloor).toBe(true);
    expect(d.submergedFraction).toBeCloseTo(1.0, 5);
    expect(d.buoyantForce).toBeCloseTo(1000 * 0.2 * 9.81, 2);
    expect(d.normalForce).toBeCloseTo(d.weight - d.buoyantForce, 2);
  });

  it('computes exact gauge and absolute hydrostatic pressure with depth', () => {
    const p1 = { ...DEFAULT_BUOYANCY_PARAMS, fluidDensity: 1000, probeDepth: 1.0, gravity: 9.81 };
    const p2 = { ...p1, probeDepth: 2.0 };
    const d1 = computeBuoyancyDerived(createInitialBuoyancyState(p1), p1);
    const d2 = computeBuoyancyDerived(createInitialBuoyancyState(p2), p2);

    expect(d1.pressureGaugeKPa).toBeCloseTo(9.81, 4);
    expect(d2.pressureGaugeKPa).toBeCloseTo(19.62, 4);
    expect(d2.pressureAbsKPa).toBeCloseTo(P_ATM_KPA + 19.62, 4);
  });
});
