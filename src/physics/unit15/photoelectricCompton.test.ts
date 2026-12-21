import { describe, expect, it } from 'vitest';
import {
  COMPTON_LAMBDA_PM,
  computePhotoComptonDerived,
  DEFAULT_PHOTO_COMPTON_PARAMS,
} from './photoelectricCompton';

describe('Unit 15 Lab 15.2 — Photoelectric Effect & Compton Scattering', () => {
  it('yields zero photoelectrons below threshold frequency regardless of intensity, and exact K_max = hf - φ above', () => {
    const below = computePhotoComptonDerived({
      ...DEFAULT_PHOTO_COMPTON_PARAMS,
      metal: 'sodium', // φ = 2.28 eV, f0 ≈ 0.551 PHz
      photonFreqPHz: 0.45,
      intensityPct: 100,
      retardingVoltageV: 0,
    });
    expect(below.emitsElectrons).toBe(false);
    expect(below.kMaxEV).toBe(0);
    expect(below.photocurrentMicroA).toBe(0);

    const above = computePhotoComptonDerived({
      ...DEFAULT_PHOTO_COMPTON_PARAMS,
      metal: 'sodium',
      photonFreqPHz: 1.0, // hf = 4.1357 eV -> K_max = 1.8557 eV, λ = 299.8 nm (UV)
      intensityPct: 80,
      retardingVoltageV: 0.5,
    });
    expect(above.emitsElectrons).toBe(true);
    expect(above.photonWavelengthNm).toBeCloseTo(299.79, 1);
    expect(above.beamHex).toBe('#C084FC');
    expect(above.kMaxEV).toBeCloseTo(4.13567 - 2.28, 3);
    expect(above.reachesAnode).toBe(true);

    // Stopping voltage halts photocurrent
    const stopped = computePhotoComptonDerived({
      ...DEFAULT_PHOTO_COMPTON_PARAMS,
      metal: 'sodium',
      photonFreqPHz: 1.0,
      retardingVoltageV: 2.0,
    });
    expect(stopped.reachesAnode).toBe(false);
    expect(stopped.photocurrentMicroA).toBe(0);
  });

  it('computes exact Compton shift Δλ = λ_C (1 - cos φ) at 90° and 180° and conserves energy', () => {
    const d90 = computePhotoComptonDerived({
      ...DEFAULT_PHOTO_COMPTON_PARAMS,
      mode: 'compton',
      xrayLambdaPm: 15,
      scatterAngleDeg: 90,
    });
    expect(d90.deltaLambdaPm).toBeCloseTo(COMPTON_LAMBDA_PM, 4);
    expect(d90.scatteredXrayKeV + d90.recoilElectronKeV).toBeCloseTo(d90.incidentXrayKeV, 6);

    const d180 = computePhotoComptonDerived({
      ...DEFAULT_PHOTO_COMPTON_PARAMS,
      mode: 'compton',
      xrayLambdaPm: 15,
      scatterAngleDeg: 180,
    });
    expect(d180.deltaLambdaPm).toBeCloseTo(2 * COMPTON_LAMBDA_PM, 4);
  });
});
