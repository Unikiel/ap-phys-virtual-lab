export type DopplerPolarMode = 'doppler' | 'polarization';

export interface DopplerPolarParams {
  mode: DopplerPolarMode;
  // Doppler acoustic parameters
  waveSpeedMS: number; // c_sound = 340 m/s
  sourceFreqHz: number; // f_s (200 to 800 Hz)
  sourceSpeedMS: number; // v_s (0 to 360 m/s)
  // Malus polarization parameters
  incidentIntensity: number; // I_0 (20 to 200 W/m^2)
  analyzerAngleDeg: number; // θ (0 to 360 deg)
}

export interface DopplerPolarDerived {
  machNumber: number; // v_s / v
  isSupersonic: boolean;
  freqFrontHz: number | null; // approaching observer (null when v_s >= v)
  freqBackHz: number; // receding observer
  lambdaFrontM: number;
  lambdaBackM: number;
  // Malus polarization derived
  iAfterPolarizer1: number; // I_0 / 2
  iAfterAnalyzer: number; // I_1 cos^2(θ)
  transmissionFraction: number; // 0.5 * cos^2(θ)
}

export const DEFAULT_DOPPLER_POLAR_PARAMS: DopplerPolarParams = {
  mode: 'doppler',
  waveSpeedMS: 340,
  sourceFreqHz: 400,
  sourceSpeedMS: 102, // 0.30 Mach
  incidentIntensity: 100,
  analyzerAngleDeg: 60,
};

export function computeDopplerPolarDerived(p: DopplerPolarParams): DopplerPolarDerived {
  const machNumber = p.sourceSpeedMS / p.waveSpeedMS;
  const isSupersonic = p.sourceSpeedMS >= p.waveSpeedMS;
  const freqFrontHz = isSupersonic
    ? null
    : p.sourceFreqHz * (p.waveSpeedMS / (p.waveSpeedMS - p.sourceSpeedMS));
  const freqBackHz = p.sourceFreqHz * (p.waveSpeedMS / (p.waveSpeedMS + p.sourceSpeedMS));
  const lambdaFrontM = Math.max(0, (p.waveSpeedMS - p.sourceSpeedMS) / p.sourceFreqHz);
  const lambdaBackM = (p.waveSpeedMS + p.sourceSpeedMS) / p.sourceFreqHz;

  const rad = (p.analyzerAngleDeg * Math.PI) / 180;
  const iAfterPolarizer1 = 0.5 * p.incidentIntensity;
  const cos2 = Math.cos(rad) ** 2;
  const iAfterAnalyzer = iAfterPolarizer1 * cos2;

  return {
    machNumber,
    isSupersonic,
    freqFrontHz,
    freqBackHz,
    lambdaFrontM,
    lambdaBackM,
    iAfterPolarizer1,
    iAfterAnalyzer,
    transmissionFraction: 0.5 * cos2,
  };
}
