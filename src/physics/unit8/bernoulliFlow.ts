import { P_ATM_KPA } from './buoyancyTank';

export type BernoulliMode = 'venturi' | 'torricelli';

export interface BernoulliFlowParams {
  mode: BernoulliMode;
  // Venturi parameters
  inletArea: number; // m^2 (0.25 .. 0.75)
  throatArea: number; // m^2 (0.12 .. 0.70)
  inletSpeed: number; // m/s (0.6 .. 3.6)
  inletPressureKPa: number; // kPa (112 .. 155)
  fluidDensity: number; // kg/m^3 (700 .. 1400)
  // Torricelli parameters
  tankHeight: number; // m total water height H above bench (2.0 .. 4.0)
  spoutDepth: number; // m depth h below free surface (0.25 .. H - 0.25)
  gravity: number; // m/s^2
}

export interface BernoulliFlowState {
  t: number;
  /** Normalized stream phase offsets for tracer beads in [0, 1) */
  streamPhase: number;
}

export interface BernoulliFlowDerived {
  // Venturi
  flowRateQ: number; // m^3/s
  v1: number;
  v2: number;
  p1KPa: number;
  p2KPa: number;
  deltaPKPa: number; // P1 - P2
  piezoH1: number; // gauge water column height (m)
  piezoH2: number; // gauge column height at throat (m)
  cavitationRisk: boolean;
  // Torricelli
  spoutElevation: number; // H - h
  effluxSpeed: number; // sqrt(2gh)
  fallTime: number; // sqrt(2(H-h)/g)
  jetRange: number; // 2 sqrt(h(H-h))
  maxPossibleRange: number; // H (at h = H/2)
}

export const VENTURI_HALF_LEN = 2.8;
export const VAPOR_PRESSURE_KPA = 2.3;
export const VENTURI_G = 9.81;

export const DEFAULT_BERNOULLI_PARAMS: BernoulliFlowParams = {
  mode: 'venturi',
  inletArea: 0.6,
  throatArea: 0.25,
  inletSpeed: 1.8,
  inletPressureKPa: 132,
  fluidDensity: 1000,
  tankHeight: 3.0,
  spoutDepth: 1.5,
  gravity: 9.81,
};

export function createInitialBernoulliState(): BernoulliFlowState {
  return { t: 0, streamPhase: 0 };
}

/** Smooth Venturi cross-sectional area A(x) for x in [-VENTURI_HALF_LEN, +VENTURI_HALF_LEN]. */
export function venturiAreaAtX(x: number, params: BernoulliFlowParams): number {
  // Raised-cosine smooth contraction centered at x = 0 over [-1.6, +1.6]
  const absX = Math.abs(x);
  if (absX >= 1.65) return params.inletArea;
  const w = 0.5 * (1 + Math.cos((Math.PI * absX) / 1.65));
  return params.inletArea + (params.throatArea - params.inletArea) * w;
}

export function venturiRadiusAtX(x: number, params: BernoulliFlowParams): number {
  return Math.sqrt(venturiAreaAtX(x, params) / Math.PI);
}

export function computeBernoulliDerived(params: BernoulliFlowParams): BernoulliFlowDerived {
  const flowRateQ = params.inletArea * params.inletSpeed;
  const v1 = params.inletSpeed;
  const v2 = flowRateQ / params.throatArea;
  const p1Pa = params.inletPressureKPa * 1000;
  const idealP2Pa = p1Pa + 0.5 * params.fluidDensity * (v1 * v1 - v2 * v2);
  const idealP2KPa = idealP2Pa / 1000;
  const p2KPa = Math.max(VAPOR_PRESSURE_KPA, idealP2KPa);
  const p2Pa = p2KPa * 1000;
  const deltaPKPa = params.inletPressureKPa - p2KPa;

  const p0Pa = P_ATM_KPA * 1000;
  const denom = params.fluidDensity * VENTURI_G;
  const piezoH1 = Math.max(0, (p1Pa - p0Pa) / denom);
  const piezoH2 = Math.max(0, (p2Pa - p0Pa) / denom);

  const clampedDepth = Math.min(Math.max(params.spoutDepth, 0.2), params.tankHeight - 0.2);
  const spoutElevation = params.tankHeight - clampedDepth;
  const effluxSpeed = Math.sqrt(2 * params.gravity * clampedDepth);
  const fallTime = Math.sqrt((2 * spoutElevation) / params.gravity);
  const jetRange = effluxSpeed * fallTime;

  return {
    flowRateQ,
    v1,
    v2,
    p1KPa: params.inletPressureKPa,
    p2KPa,
    deltaPKPa,
    piezoH1,
    piezoH2,
    cavitationRisk: idealP2KPa < 10,
    spoutElevation,
    effluxSpeed,
    fallTime,
    jetRange,
    maxPossibleRange: params.tankHeight,
  };
}

export function stepBernoulliFlow(
  state: BernoulliFlowState,
  _params: BernoulliFlowParams,
  dt: number,
): BernoulliFlowState {
  return {
    t: state.t + dt,
    streamPhase: (state.streamPhase + dt) % 1000,
  };
}
