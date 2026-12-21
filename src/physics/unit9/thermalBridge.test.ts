import { describe, expect, it } from 'vitest';
import {
  computeThermalBridgeDerived,
  createInitialThermalBridgeState,
  DEFAULT_THERMAL_BRIDGE_PARAMS,
  MATERIALS,
  stepThermalBridge,
  WATER_SPECIFIC_HEAT,
} from './thermalBridge';

describe('Unit 9.2 — Thermal Conduction & Calorimetry Mixing Engine', () => {
  it('computes exact Fourier conduction rate H = kA(T_H - T_C)/L', () => {
    const params = {
      ...DEFAULT_THERMAL_BRIDGE_PARAMS,
      mode: 'conduction' as const,
      material: 'copper' as const,
      tempHotC: 120,
      tempColdC: 20,
      rodLength: 1.0,
      rodAreaCm2: 20,
    };
    const d = computeThermalBridgeDerived(createInitialThermalBridgeState(params), params);
    const expected = (MATERIALS.copper.k * 20e-4 * 100) / 1.0;
    expect(d.heatRateW).toBeCloseTo(expected, 5);
  });

  it('converges calorimetry mixture to exact T_f with Q_block + Q_water = 0', () => {
    const params = {
      ...DEFAULT_THERMAL_BRIDGE_PARAMS,
      mode: 'calorimetry' as const,
      material: 'copper' as const,
      blockMassKg: 1.0,
      blockInitTempC: 90,
      waterMassKg: 1.0,
      waterInitTempC: 20,
    };
    let s = createInitialThermalBridgeState(params);
    for (let i = 0; i < 2400; i++) {
      s = stepThermalBridge(s, params, 1 / 120);
    }

    const expectedTf =
      (1.0 * MATERIALS.copper.c * 90 + 1.0 * WATER_SPECIFIC_HEAT * 20) /
      (1.0 * MATERIALS.copper.c + 1.0 * WATER_SPECIFIC_HEAT);
    const d = computeThermalBridgeDerived(s, params);

    expect(s.tempBlockC).toBeCloseTo(expectedTf, 2);
    expect(s.tempWaterC).toBeCloseTo(expectedTf, 2);
    expect(d.energyConservationErrorPct).toBeLessThan(1e-6);
  });
});
