import { wavelengthNmToHex } from '../unit14/doubleSlit';

export type PhotoComptonMode = 'photoelectric' | 'compton';
export type CathodeMetalId = 'cesium' | 'sodium' | 'zinc' | 'platinum';

export const CATHODE_METALS: Record<CathodeMetalId, { label: string; phiEV: number; color: string }> = {
  cesium: { label: 'Cesium (2.14 eV)', phiEV: 2.14, color: '#FDE047' },
  sodium: { label: 'Sodium (2.28 eV)', phiEV: 2.28, color: '#CBD5E1' },
  zinc: { label: 'Zinc (4.30 eV)', phiEV: 4.3, color: '#94A3B8' },
  platinum: { label: 'Platinum (6.35 eV)', phiEV: 6.35, color: '#E2E8F0' },
};

export interface PhotoComptonParams {
  mode: PhotoComptonMode;
  // Photoelectric parameters
  metal: CathodeMetalId;
  photonFreqPHz: number; // f in PHz (0.35 to 1.85 PHz)
  intensityPct: number; // 10 to 100%
  retardingVoltageV: number; // reverse stopping potential V_ret (0 to 5.0 V)
  // Compton X-ray parameters
  xrayLambdaPm: number; // λ_0 in pm (5 to 40 pm)
  scatterAngleDeg: number; // φ in deg (0 to 180)
}

export interface PhotoComptonDerived {
  // Photoelectric
  workFunctionEV: number;
  photonEnergyEV: number; // hf
  photonWavelengthNm: number;
  thresholdFreqPHz: number; // φ / h
  kMaxEV: number; // max(0, hf - φ)
  stoppingVoltageV: number; // K_max / e
  emitsElectrons: boolean;
  reachesAnode: boolean;
  photocurrentMicroA: number;
  beamHex: string;
  // Compton
  deltaLambdaPm: number; // λ_C (1 - cos φ)
  scatteredLambdaPm: number;
  incidentXrayKeV: number;
  scatteredXrayKeV: number;
  recoilElectronKeV: number;
  recoilAngleDeg: number;
}

export const H_EV_PER_PHZ = 4.1356677;
export const COMPTON_LAMBDA_PM = 2.42631;
export const HC_KEV_PM = 1239.8419;

export const DEFAULT_PHOTO_COMPTON_PARAMS: PhotoComptonParams = {
  mode: 'photoelectric',
  metal: 'sodium',
  photonFreqPHz: 0.95, // ~3.93 eV (near-UV, cleanly ejects from Sodium)
  intensityPct: 70,
  retardingVoltageV: 0.5,
  xrayLambdaPm: 15.0,
  scatterAngleDeg: 90,
};

export function computePhotoComptonDerived(p: PhotoComptonParams): PhotoComptonDerived {
  const workFunctionEV = CATHODE_METALS[p.metal].phiEV;
  const photonEnergyEV = H_EV_PER_PHZ * p.photonFreqPHz;
  // c = 2.99792458e8 m/s = 299.792458 nm * PHz
  const photonWavelengthNm = 299.792458 / Math.max(p.photonFreqPHz, 0.05);
  const thresholdFreqPHz = workFunctionEV / H_EV_PER_PHZ;
  const kMaxEV = Math.max(0, photonEnergyEV - workFunctionEV);
  const stoppingVoltageV = kMaxEV;
  const emitsElectrons = kMaxEV > 1e-4;
  const reachesAnode = emitsElectrons && p.retardingVoltageV < stoppingVoltageV - 1e-4;
  const currentFrac = reachesAnode
    ? Math.max(0, 1 - p.retardingVoltageV / stoppingVoltageV)
    : 0;
  const photocurrentMicroA = (p.intensityPct / 100) * 120 * currentFrac;

  const beamHex =
    photonWavelengthNm < 380
      ? '#C084FC'
      : photonWavelengthNm > 700
        ? '#DC2626'
        : wavelengthNmToHex(photonWavelengthNm);

  // Exact relativistic Compton scattering
  const phiRad = (p.scatterAngleDeg * Math.PI) / 180;
  const deltaLambdaPm = COMPTON_LAMBDA_PM * (1 - Math.cos(phiRad));
  const scatteredLambdaPm = p.xrayLambdaPm + deltaLambdaPm;
  const incidentXrayKeV = HC_KEV_PM / p.xrayLambdaPm;
  const scatteredXrayKeV = HC_KEV_PM / scatteredLambdaPm;
  const recoilElectronKeV = Math.max(0, incidentXrayKeV - scatteredXrayKeV);

  // Momentum conservation: p_ex = p0 - p' cos(φ), p_ey = -p' sin(φ)
  const p0 = incidentXrayKeV;
  const pPrime = scatteredXrayKeV;
  const px = p0 - pPrime * Math.cos(phiRad);
  const py = pPrime * Math.sin(phiRad);
  const recoilAngleDeg =
    p.scatterAngleDeg < 0.5 ? 90 : (Math.atan2(py, Math.max(px, 1e-9)) * 180) / Math.PI;

  return {
    workFunctionEV,
    photonEnergyEV,
    photonWavelengthNm,
    thresholdFreqPHz,
    kMaxEV,
    stoppingVoltageV,
    emitsElectrons,
    reachesAnode,
    photocurrentMicroA,
    beamHex,
    deltaLambdaPm,
    scatteredLambdaPm,
    incidentXrayKeV,
    scatteredXrayKeV,
    recoilElectronKeV,
    recoilAngleDeg,
  };
}
