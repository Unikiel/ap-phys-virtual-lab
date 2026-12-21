import { wavelengthNmToHex } from './doubleSlit';

export type ThinFilmPresetId = 'soap' | 'ar-coating' | 'oil-water';

export interface ThinFilmParams {
  preset: ThinFilmPresetId;
  n1: number; // Incident medium (1.00 Air)
  n2: number; // Thin film index (1.20 to 1.80)
  n3: number; // Substrate index (1.00 to 1.80)
  thicknessNm: number; // t in nm (10 to 600)
  wavelengthNm: number; // probe λ in nm (380 to 700)
}

export interface ThinFilmDerived {
  flipTop: boolean; // π shift at n1 -> n2
  flipBottom: boolean; // π shift at n2 -> n3
  netPhaseFlips: 0 | 1; // (flipTop ^ flipBottom)
  opticalPathDiffNm: number; // 2 * n2 * t
  reflectance: number; // [0, 1] normalized constructive/destructive intensity
  interferenceState: 'Constructive (Bright)' | 'Destructive (Dark)' | 'Intermediate';
  minConstructiveNm: number;
  minDestructiveNm: number;
  probeHex: string;
}

export const THIN_FILM_PRESETS: Record<
  ThinFilmPresetId,
  { label: string; n1: number; n2: number; n3: number; thicknessNm: number }
> = {
  soap: { label: 'Soap Film (Air/Soap/Air)', n1: 1.0, n2: 1.33, n3: 1.0, thicknessNm: 100 },
  'ar-coating': { label: 'AR Lens (Air/MgF₂/Glass)', n1: 1.0, n2: 1.38, n3: 1.52, thicknessNm: 100 },
  'oil-water': { label: 'Oil on Water (Air/Oil/Water)', n1: 1.0, n2: 1.45, n3: 1.33, thicknessNm: 180 },
};

export const DEFAULT_THIN_FILM_PARAMS: ThinFilmParams = {
  preset: 'soap',
  n1: 1.0,
  n2: 1.33,
  n3: 1.0,
  thicknessNm: 100,
  wavelengthNm: 532,
};

export function evaluateThinFilmReflectance(wavelengthNm: number, p: ThinFilmParams): number {
  const flipTop = p.n2 > p.n1 ? 1 : 0;
  const flipBottom = p.n3 > p.n2 ? 1 : 0;
  const netFlip = (flipTop + flipBottom) % 2;
  const deltaPhi = (4 * Math.PI * p.n2 * p.thicknessNm) / wavelengthNm + netFlip * Math.PI;
  return Math.cos(deltaPhi / 2) ** 2;
}

export function computeThinFilmDerived(p: ThinFilmParams): ThinFilmDerived {
  const flipTop = p.n2 > p.n1;
  const flipBottom = p.n3 > p.n2;
  const netPhaseFlips: 0 | 1 = flipTop !== flipBottom ? 1 : 0;
  const opticalPathDiffNm = 2 * p.n2 * p.thicknessNm;
  const reflectance = evaluateThinFilmReflectance(p.wavelengthNm, p);

  const minConstructiveNm =
    netPhaseFlips === 1
      ? p.wavelengthNm / (4 * p.n2)
      : p.wavelengthNm / (2 * p.n2);
  const minDestructiveNm =
    netPhaseFlips === 1
      ? p.wavelengthNm / (2 * p.n2)
      : p.wavelengthNm / (4 * p.n2);

  const interferenceState =
    reflectance >= 0.88
      ? 'Constructive (Bright)'
      : reflectance <= 0.12
        ? 'Destructive (Dark)'
        : 'Intermediate';

  return {
    flipTop,
    flipBottom,
    netPhaseFlips,
    opticalPathDiffNm,
    reflectance,
    interferenceState,
    minConstructiveNm,
    minDestructiveNm,
    probeHex: wavelengthNmToHex(p.wavelengthNm),
  };
}
