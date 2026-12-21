import { describe, expect, it } from 'vitest';
import { computeOhmBatteryDerived, DEFAULT_OHM_BATTERY_PARAMS } from './ohmBattery';

describe('Unit 11.1 — Ohm’s Law, Resistivity & Real Battery Engine', () => {
  it('computes exact resistivity R = rho*L/A, terminal droop V_term = E - Ir, and power balance', () => {
    const params = {
      ...DEFAULT_OHM_BATTERY_PARAMS,
      emfV: 12,
      internalROhm: 2.0,
      material: 'nichrome' as const, // rho = 1.1e-6
      wireLengthM: 2.0,
      wireAreaMm2: 0.55, // A = 0.55e-6 => R = 1.1 * 2 / 0.55 = 4.0 Ohm!
    };
    const d = computeOhmBatteryDerived(params);

    expect(d.loadROhm).toBeCloseTo(4.0, 5);
    expect(d.currentA).toBeCloseTo(2.0, 5);
    expect(d.terminalVoltageV).toBeCloseTo(8.0, 5);
    expect(d.loadPowerW).toBeCloseTo(16.0, 5);
    expect(d.internalPowerW).toBeCloseTo(8.0, 5);
    expect(d.loadPowerW + d.internalPowerW).toBeCloseTo(d.totalPowerW, 5);
  });

  it('maximizes load power transfer strictly when load R equals internal r', () => {
    const base = { ...DEFAULT_OHM_BATTERY_PARAMS, emfV: 12, internalROhm: 2.0, material: 'nichrome' as const, wireAreaMm2: 0.55 };
    const pMatch = computeOhmBatteryDerived({ ...base, wireLengthM: 1.0 }); // R = 2.0 == r
    const pLow = computeOhmBatteryDerived({ ...base, wireLengthM: 0.5 }); // R = 1.0
    const pHigh = computeOhmBatteryDerived({ ...base, wireLengthM: 2.0 }); // R = 4.0

    expect(pMatch.loadROhm).toBeCloseTo(2.0, 5);
    expect(pMatch.loadPowerW).toBeGreaterThan(pLow.loadPowerW);
    expect(pMatch.loadPowerW).toBeGreaterThan(pHigh.loadPowerW);
  });
});
