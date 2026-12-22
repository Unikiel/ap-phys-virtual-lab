export type SlitApertureType = 'double-slit' | 'single-slit';

export interface DoubleSlitParams {
  apertureType: SlitApertureType;
  wavelengthNm: number; // λ in nm (380 to 700)
  slitSepUm: number; // d in μm (15 to 80)
  slitWidthUm: number; // a in μm (3 to 18)
  screenDistM: number; // L in m (1.0 to 3.5)
  envelopeEnabled: boolean; // include single-slit diffraction envelope in double-slit mode
}

export interface DoubleSlitDerived {
  fringeSpacingMm: number; // Δy ≈ λ L / d (mm)
  centralWidthMm: number; // 2 λ L / a (mm)
  firstOrderAngleDeg: number; // arcsin(λ / d)
  singleSlitFirstMinAngleDeg: number; // arcsin(λ / a)
  spectralHex: string;
}

export const DEFAULT_DOUBLE_SLIT_PARAMS: DoubleSlitParams = {
  apertureType: 'double-slit',
  wavelengthNm: 532, // Emerald green laser
  slitSepUm: 40,
  slitWidthUm: 8,
  screenDistM: 2.0,
  envelopeEnabled: true,
};

/**
 * Physically accurate visible-spectrum RGB approximation (380 nm violet -> 700 nm red).
 */
export function wavelengthNmToHex(nm: number): string {
  const w = Math.max(380, Math.min(700, nm));
  let r = 0;
  let g = 0;
  let b = 0;
  if (w < 440) {
    r = -(w - 440) / (440 - 380);
    b = 1;
  } else if (w < 490) {
    g = (w - 440) / (490 - 440);
    b = 1;
  } else if (w < 510) {
    g = 1;
    b = -(w - 510) / (510 - 490);
  } else if (w < 580) {
    r = (w - 510) / (580 - 510);
    g = 1;
  } else if (w < 645) {
    r = 1;
    g = -(w - 645) / (645 - 580);
  } else {
    r = 1;
  }
  const toHex = (v: number) =>
    Math.round(Math.pow(Math.max(0, Math.min(1, v)), 0.85) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function evaluateFraunhoferIntensity(
  yMm: number,
  p: DoubleSlitParams,
): number {
  const yM = yMm * 1e-3;
  const sinTheta = yM / Math.hypot(yM, p.screenDistM);
  const lambdaM = p.wavelengthNm * 1e-9;
  const aM = p.slitWidthUm * 1e-6;
  const dM = p.slitSepUm * 1e-6;

  const beta = (Math.PI * aM * sinTheta) / lambdaM;
  const sinc = Math.abs(beta) < 1e-6 ? 1 : Math.sin(beta) / beta;
  const iSingle = sinc * sinc;

  if (p.apertureType === 'single-slit') {
    return iSingle;
  }

  const alpha = (Math.PI * dM * sinTheta) / lambdaM;
  const iDouble = Math.cos(alpha) ** 2;
  return p.envelopeEnabled ? iDouble * iSingle : iDouble;
}

export function computeDoubleSlitDerived(p: DoubleSlitParams): DoubleSlitDerived {
  const lambdaM = p.wavelengthNm * 1e-9;
  const dM = p.slitSepUm * 1e-6;
  const aM = p.slitWidthUm * 1e-6;
  const fringeSpacingMm = ((lambdaM * p.screenDistM) / dM) * 1e3;
  const centralWidthMm = ((2 * lambdaM * p.screenDistM) / aM) * 1e3;
  const firstOrderAngleDeg = (Math.asin(Math.min(1, lambdaM / dM)) * 180) / Math.PI;
  const singleSlitFirstMinAngleDeg = (Math.asin(Math.min(1, lambdaM / aM)) * 180) / Math.PI;

  return {
    fringeSpacingMm,
    centralWidthMm,
    firstOrderAngleDeg,
    singleSlitFirstMinAngleDeg,
    spectralHex: wavelengthNmToHex(p.wavelengthNm),
  };
}
