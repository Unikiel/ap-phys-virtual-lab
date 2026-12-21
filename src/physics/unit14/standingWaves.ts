export type WaveLabMode = 'standing-string' | 'beats';

export interface StandingWaveParams {
  mode: WaveLabMode;
  tensionN: number; // F_T in N (4 to 100)
  linearDensityKgPerM: number; // μ in kg/m (0.005 to 0.05)
  stringLengthM: number; // L in m (1.2 to 3.0)
  harmonicN: number; // n = 1..6
  amplitudeM: number; // A in m (0.12 to 0.45)
  // Acoustic beats parameters
  freq1Hz: number; // f1 (4.0 to 12.0 Hz)
  freq2Hz: number; // f2 (4.0 to 12.0 Hz)
}

export interface StandingWaveDerived {
  waveSpeedMS: number; // v = sqrt(F_T / μ)
  wavelengthM: number; // λ_n = 2L / n
  frequencyHz: number; // f_n = n v / (2L)
  fundamentalHz: number; // f_1 = v / (2L)
  nodeCount: number; // n + 1
  antinodeCount: number; // n
  beatFreqHz: number; // |f1 - f2|
  carrierFreqHz: number; // (f1 + f2) / 2
}

export const DEFAULT_STANDING_WAVE_PARAMS: StandingWaveParams = {
  mode: 'standing-string',
  tensionN: 36,
  linearDensityKgPerM: 0.01,
  stringLengthM: 2.0,
  harmonicN: 3,
  amplitudeM: 0.32,
  freq1Hz: 6.0,
  freq2Hz: 7.5,
};

export function computeStandingWaveDerived(p: StandingWaveParams): StandingWaveDerived {
  const waveSpeedMS = Math.sqrt(p.tensionN / Math.max(p.linearDensityKgPerM, 1e-4));
  const wavelengthM = (2 * p.stringLengthM) / p.harmonicN;
  const fundamentalHz = waveSpeedMS / (2 * p.stringLengthM);
  const frequencyHz = p.harmonicN * fundamentalHz;

  return {
    waveSpeedMS,
    wavelengthM,
    frequencyHz,
    fundamentalHz,
    nodeCount: p.harmonicN + 1,
    antinodeCount: p.harmonicN,
    beatFreqHz: Math.abs(p.freq1Hz - p.freq2Hz),
    carrierFreqHz: 0.5 * (p.freq1Hz + p.freq2Hz),
  };
}

export function evaluateStandingDisplacement(
  xNorm: number, // [0, 1] along string
  phaseRad: number,
  p: StandingWaveParams,
): number {
  return p.amplitudeM * Math.sin(p.harmonicN * Math.PI * xNorm) * Math.cos(phaseRad);
}

export function evaluateBeatDisplacement(
  xM: number,
  t: number,
  p: StandingWaveParams,
): number {
  const k1 = (2 * Math.PI * p.freq1Hz) / 4.5;
  const k2 = (2 * Math.PI * p.freq2Hz) / 4.5;
  const w1 = 2 * Math.PI * p.freq1Hz * 0.28;
  const w2 = 2 * Math.PI * p.freq2Hz * 0.28;
  return 0.24 * (Math.sin(k1 * xM - w1 * t) + Math.sin(k2 * xM - w2 * t));
}
