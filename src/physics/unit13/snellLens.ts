export type SnellLensMode = 'snell-tank' | 'thin-lens';
export type LensType = 'converging' | 'diverging';

export interface SnellLensParams {
  mode: SnellLensMode;
  // Snell's Law & TIR parameters
  n1: number; // Incident medium index (1.00 to 2.42)
  n2: number; // Transmitted medium index (1.00 to 2.42)
  incidentAngleDeg: number; // θ_1 in degrees (2 to 85)
  // Thin-Lens parameters
  lensType: LensType;
  lensFocalMagM: number; // |f| in m (0.5 to 1.6)
  objectDistM: number; // s_o in m (0.35 to 3.4)
  objectHeightM: number; // h_o in m (0.25 to 0.85)
}

export interface SnellLensDerived {
  // Snell derived
  isTIR: boolean;
  refractedAngleDeg: number | null;
  criticalAngleDeg: number | null;
  speedRatioV2OverV1: number; // v2 / v1 = n1 / n2
  // Thin-Lens derived
  signedFocalM: number;
  imageDistM: number; // + = real on right, - = virtual on left
  magnification: number;
  imageHeightM: number;
  isAtFocalPoint: boolean;
  isReal: boolean;
  isUpright: boolean;
  natureLabel: string;
}

export const DEFAULT_SNELL_LENS_PARAMS: SnellLensParams = {
  mode: 'snell-tank',
  n1: 1.5, // Crown Glass (shows TIR cleanly into Air!)
  n2: 1.0, // Air
  incidentAngleDeg: 30,
  lensType: 'converging',
  lensFocalMagM: 1.0,
  objectDistM: 2.2,
  objectHeightM: 0.55,
};

export function computeSnellLensDerived(p: SnellLensParams): SnellLensDerived {
  // Exact Snell's Law: n1 sin(θ1) = n2 sin(θ2)
  const theta1Rad = (p.incidentAngleDeg * Math.PI) / 180;
  const sinTheta2 = (p.n1 / p.n2) * Math.sin(theta1Rad);
  const criticalAngleDeg =
    p.n1 > p.n2 ? (Math.asin(p.n2 / p.n1) * 180) / Math.PI : null;
  const isTIR = sinTheta2 >= 1.0 - 1e-9;
  const refractedAngleDeg = isTIR
    ? null
    : (Math.asin(Math.max(-1, Math.min(1, sinTheta2))) * 180) / Math.PI;
  const speedRatioV2OverV1 = p.n1 / p.n2;

  // Exact Thin-Lens Equation: 1/s_i + 1/s_o = 1/f
  const f = p.lensType === 'converging' ? p.lensFocalMagM : -p.lensFocalMagM;
  const denom = 1 / f - 1 / p.objectDistM;
  if (Math.abs(denom) < 0.025) {
    return {
      isTIR,
      refractedAngleDeg,
      criticalAngleDeg,
      speedRatioV2OverV1,
      signedFocalM: f,
      imageDistM: Infinity,
      magnification: Infinity,
      imageHeightM: Infinity,
      isAtFocalPoint: true,
      isReal: false,
      isUpright: true,
      natureLabel: 'Image at Infinity (Parallel Rays)',
    };
  }

  const s_i = 1 / denom;
  const M = -s_i / p.objectDistM;
  const h_i = M * p.objectHeightM;
  const isReal = s_i > 0;
  const isUpright = M > 0;
  const sizeWord =
    Math.abs(Math.abs(M) - 1) < 0.04
      ? 'Same Size'
      : Math.abs(M) > 1
        ? 'Magnified'
        : 'Reduced';

  return {
    isTIR,
    refractedAngleDeg,
    criticalAngleDeg,
    speedRatioV2OverV1,
    signedFocalM: f,
    imageDistM: s_i,
    magnification: M,
    imageHeightM: h_i,
    isAtFocalPoint: false,
    isReal,
    isUpright,
    natureLabel: `${isReal ? 'Real' : 'Virtual'} · ${isUpright ? 'Upright' : 'Inverted'} · ${sizeWord}`,
  };
}
