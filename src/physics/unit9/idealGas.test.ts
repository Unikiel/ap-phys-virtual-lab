import { describe, expect, it } from 'vitest';
import {
  computeIdealGasDerived,
  DEFAULT_IDEAL_GAS_PARAMS,
  GAMMA_MONATOMIC,
  R_GAS,
} from './idealGas';

describe('Unit 9.1 — Ideal Gas Law & First Law P-V Process Engine', () => {
  it('satisfies exact PV = nRT and First Law deltaU = Q + W across all 4 thermodynamic paths', () => {
    const modes = ['isobaric', 'isochoric', 'isothermal', 'adiabatic'] as const;
    for (const processMode of modes) {
      const params = {
        ...DEFAULT_IDEAL_GAS_PARAMS,
        processMode,
        moles: 1.5,
        initialTempK: 300,
        initialVolumeL: 20,
        progressRatio: 2.0,
      };
      const d = computeIdealGasDerived(params);

      // Ideal gas equation of state PV = nRT
      const pvJ = d.pKPa * 1000 * (d.vL * 1e-3);
      expect(pvJ).toBeCloseTo(params.moles * R_GAS * d.tempK, 4);

      // Exact First Law: deltaU = Q + W
      expect(d.firstLawResidualKJ).toBeLessThan(1e-6);
    }
  });

  it('produces exact adiabatic compression heating (Q = 0, PV^(5/3) = const) exceeding isothermal pressure', () => {
    const pIso = computeIdealGasDerived({
      ...DEFAULT_IDEAL_GAS_PARAMS,
      processMode: 'isothermal',
      progressRatio: 0.5,
    });
    const pAdi = computeIdealGasDerived({
      ...DEFAULT_IDEAL_GAS_PARAMS,
      processMode: 'adiabatic',
      progressRatio: 0.5,
    });

    expect(pIso.deltaUKJ).toBeCloseTo(0, 6);
    expect(pAdi.heatQKJ).toBeCloseTo(0, 6);
    expect(pAdi.deltaUKJ).toBeCloseTo(pAdi.workOnGasKJ, 6);
    expect(pAdi.pKPa / pAdi.p0KPa).toBeCloseTo(Math.pow(2, GAMMA_MONATOMIC), 4);
    expect(pAdi.pKPa).toBeGreaterThan(pIso.pKPa);
  });
});
