import { wavelengthNmToHex } from '../unit14/doubleSlit';

export type BohrMode = 'bohr-spectra' | 'blackbody';

export interface BohrBlackbodyParams {
  mode: BohrMode;
  nInitial: number; // 1..5
  nFinal: number; // 1..5 (nFinal !== nInitial)
  blackbodyTempK: number; // 2000..10000 K
}

export interface BohrBlackbodyDerived {
  eInitialEV: number;
  eFinalEV: number;
  deltaEEV: number; // |E_i - E_f|
  isEmission: boolean;
  photonWavelengthNm: number;
  photonFreqPHz: number;
  photonHex: string;
  seriesLabel: string;
  // Blackbody Wien & Stefan-Boltzmann
  wienPeakNm: number;
  relativeRadiatedPower: number; // (T / 5800)^4
  blackbodyHex: string;
}

export const HC_EV_NM = 1239.8419;
export const WIEN_B_NM_K = 2.89777e6;
export const KB_EV_PER_K = 8.617333e-5;

export const DEFAULT_BOHR_PARAMS: BohrBlackbodyParams = {
  mode: 'bohr-spectra',
  nInitial: 3,
  nFinal: 2,
  blackbodyTempK: 5800,
};

export function bohrEnergyEV(n: number): number {
  return -13.6 / (n * n);
}

/**
 * Physically motivated Planckian blackbody RGB color temperature (2000 K -> 10000 K).
 */
export function blackbodyTempToHex(tempK: number): string {
  const t = Math.max(1500, Math.min(12000, tempK)) / 100;
  let r: number;
  let g: number;
  let b: number;

  if (t <= 66) {
    r = 255;
    g = 99.47 * Math.log(t) - 161.12;
    b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  } else {
    r = 329.7 * Math.pow(t - 60, -0.1332);
    g = 288.12 * Math.pow(t - 60, -0.0755);
    b = 255;
  }
  const clamp = (v: number) =>
    Math.round(Math.max(0, Math.min(255, v)))
      .toString(16)
      .padStart(2, '0');
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

/**
 * Normalized Planck spectral radiance B(λ, T) relative to peak at λ_max(T).
 */
export function evaluateNormalizedPlanck(wavelengthNm: number, tempK: number): number {
  const peakNm = WIEN_B_NM_K / tempK;
  const raw = (lam: number) => {
    const x = HC_EV_NM / (lam * KB_EV_PER_K * tempK);
    if (x > 120) return 0;
    return 1 / (Math.pow(lam / 500, 5) * (Math.exp(x) - 1));
  };
  const peakVal = Math.max(1e-12, raw(peakNm));
  return raw(wavelengthNm) / peakVal;
}

export function computeBohrBlackbodyDerived(p: BohrBlackbodyParams): BohrBlackbodyDerived {
  const ni = p.nInitial;
  const nf = p.nFinal === p.nInitial ? (ni > 1 ? ni - 1 : 2) : p.nFinal;
  const eInitialEV = bohrEnergyEV(ni);
  const eFinalEV = bohrEnergyEV(nf);
  const deltaEEV = Math.abs(eInitialEV - eFinalEV);
  const isEmission = ni > nf;
  const photonWavelengthNm = HC_EV_NM / Math.max(deltaEEV, 1e-6);
  // c = 2.99792458e8 m/s = 299.792458 nm * PHz
  const photonFreqPHz = 299.792458 / photonWavelengthNm;
  const lowN = Math.min(ni, nf);
  const seriesLabel =
    lowN === 1
      ? 'Lyman (UV)'
      : lowN === 2
        ? 'Balmer (Visible)'
        : lowN === 3
          ? 'Paschen (IR)'
          : 'Brackett (IR)';
  const photonHex =
    photonWavelengthNm < 380
      ? '#A855F7'
      : photonWavelengthNm > 700
        ? '#DC2626'
        : wavelengthNmToHex(photonWavelengthNm);

  const wienPeakNm = WIEN_B_NM_K / p.blackbodyTempK;
  const relativeRadiatedPower = Math.pow(p.blackbodyTempK / 5800, 4);

  return {
    eInitialEV,
    eFinalEV,
    deltaEEV,
    isEmission,
    photonWavelengthNm,
    photonFreqPHz,
    photonHex,
    seriesLabel,
    wienPeakNm,
    relativeRadiatedPower,
    blackbodyHex: blackbodyTempToHex(p.blackbodyTempK),
  };
}
