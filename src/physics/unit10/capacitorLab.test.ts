import { describe, expect, it } from 'vitest';
import { computeCapacitorDerived, DEFAULT_CAPACITOR_PARAMS } from './capacitorLab';

describe('Unit 10.3 — Parallel-Plate Capacitor & Dielectric Lab Engine', () => {
  it('multiplies C, Q, and U_C by kappa while holding V and E fixed when battery is connected', () => {
    const air = computeCapacitorDerived({
      ...DEFAULT_CAPACITOR_PARAMS,
      batteryConnected: true,
      dielectricKappa: 1.0,
    });
    const glass = computeCapacitorDerived({
      ...DEFAULT_CAPACITOR_PARAMS,
      batteryConnected: true,
      dielectricKappa: 4.0,
    });

    expect(glass.capacitancePF / air.capacitancePF).toBeCloseTo(4.0, 5);
    expect(glass.chargePC / air.chargePC).toBeCloseTo(4.0, 5);
    expect(glass.energyNJ / air.energyNJ).toBeCloseTo(4.0, 5);
    expect(glass.voltageV).toBeCloseTo(air.voltageV, 5);
    expect(glass.fieldKVPerM).toBeCloseTo(air.fieldKVPerM, 5);
  });

  it('divides V, E, and U_C by kappa when inserting dielectric with battery disconnected (constant Q)', () => {
    const air = computeCapacitorDerived({
      ...DEFAULT_CAPACITOR_PARAMS,
      batteryConnected: true,
      dielectricKappa: 1.0,
    });
    const isolatedGlass = computeCapacitorDerived({
      ...DEFAULT_CAPACITOR_PARAMS,
      batteryConnected: false,
      trappedChargePC: air.chargePC,
      dielectricKappa: 4.0,
    });

    expect(isolatedGlass.chargePC).toBeCloseTo(air.chargePC, 5);
    expect(isolatedGlass.voltageV).toBeCloseTo(air.voltageV / 4, 5);
    expect(isolatedGlass.fieldKVPerM).toBeCloseTo(air.fieldKVPerM / 4, 5);
    expect(isolatedGlass.energyNJ).toBeCloseTo(air.energyNJ / 4, 5);
  });
});
