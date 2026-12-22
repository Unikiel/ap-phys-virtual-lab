import { clamp, rk4Step } from '../integrators';

export interface ImpulseBumperParams {
  mass: number; // kg (0.5 .. 8)
  initialSpeed: number; // m/s (1 .. 10)
  stiffness: number; // N/m (80 .. 1200)
  dampingEnabled: boolean;
  dampingRatio: number; // 0 .. 1.0 (inelastic bumper damping)
  frictionEnabled: boolean;
  muK: number;
}

export interface ImpulseBumperState {
  t: number;
  x: number; // cart front edge coordinate (m); wall bumper face sits at BUMPER_X
  v: number; // m/s
  impulseIntegral: number; // cumulative ∫ F_wall dt (N·s)
  peakForce: number; // max |F_wall| recorded (N)
  contactTime: number; // duration spent in contact (s)
  pInitial: number; // initial momentum m*v0 (kg·m/s)
}

export interface ImpulseBumperDerived {
  compression: number;
  wallForce: number; // signed force exerted ON cart by wall (<= 0)
  momentum: number;
  deltaP: number;
  avgForce: number;
  impulseDriftPercent: number;
  analyticalContactTime: number;
  analyticalPeakForce: number;
}

export const BUMPER_FACE_X = 4.0; // m

export const DEFAULT_IMPULSE_BUMPER_PARAMS: ImpulseBumperParams = {
  mass: 2.0,
  initialSpeed: 4.0,
  stiffness: 400,
  dampingEnabled: false,
  dampingRatio: 0.75,
  frictionEnabled: false,
  muK: 0.08,
};

export function createInitialImpulseBumperState(params: ImpulseBumperParams): ImpulseBumperState {
  return {
    t: 0,
    x: 1.0,
    v: params.initialSpeed,
    impulseIntegral: 0,
    peakForce: 0,
    contactTime: 0,
    pInitial: params.mass * params.initialSpeed,
  };
}

function evaluateWallForce(x: number, v: number, params: ImpulseBumperParams): number {
  const comp = x - BUMPER_FACE_X;
  if (comp <= 0) return 0;
  const cCrit = 2 * Math.sqrt(params.stiffness * params.mass);
  const c = params.dampingEnabled ? params.dampingRatio * cCrit : 0;
  // Wall can only push (never pull/glue the cart)
  return Math.min(0, -params.stiffness * comp - c * v);
}

export function computeImpulseBumperDerived(
  state: ImpulseBumperState,
  params: ImpulseBumperParams,
): ImpulseBumperDerived {
  const compression = Math.max(0, state.x - BUMPER_FACE_X);
  const wallForce = evaluateWallForce(state.x, state.v, params);
  const momentum = params.mass * state.v;
  const deltaP = momentum - state.pInitial;
  const avgForce = state.contactTime > 1e-4 ? state.impulseIntegral / state.contactTime : 0;

  const ref = Math.max(Math.abs(deltaP), Math.abs(state.impulseIntegral), 1e-4);
  const impulseDriftPercent =
    params.frictionEnabled || Math.abs(deltaP) < 0.05
      ? 0
      : (Math.abs(state.impulseIntegral - deltaP) / ref) * 100;

  const analyticalContactTime = Math.PI * Math.sqrt(params.mass / params.stiffness);
  const analyticalPeakForce = params.initialSpeed * Math.sqrt(params.mass * params.stiffness);

  return {
    compression,
    wallForce,
    momentum,
    deltaP,
    avgForce,
    impulseDriftPercent,
    analyticalContactTime,
    analyticalPeakForce,
  };
}

export function stepImpulseBumper(
  state: ImpulseBumperState,
  params: ImpulseBumperParams,
  dt: number,
): ImpulseBumperState {
  if (state.x < -1.5 && state.v < 0) return state;

  const fWallStart = evaluateWallForce(state.x, state.v, params);
  const fixedFricSign =
    params.frictionEnabled && Math.abs(fWallStart) <= 1e-6
      ? Math.abs(state.v) > 1e-4
        ? Math.sign(state.v)
        : 0
      : undefined;

  const [xNext, vNext, jNext] = rk4Step(
    [state.x, state.v, state.impulseIntegral],
    dt,
    ([x, v]) => {
      const fWall = evaluateWallForce(x, v, params);
      const vSign = fixedFricSign !== undefined ? fixedFricSign : Math.abs(v) > 1e-4 ? Math.sign(v) : 0;
      const fFric = params.frictionEnabled && vSign !== 0 ? -vSign * params.muK * params.mass * 9.81 : 0;
      return [v, (fWall + fFric) / params.mass, fWall];
    },
  );

  let vFinal = vNext;
  const fWallNext = evaluateWallForce(xNext, vNext, params);
  if (params.frictionEnabled && Math.abs(fWallNext) <= 1e-6) {
    const crossedZero =
      Math.abs(state.v) > 1e-4 && Math.sign(vNext) !== Math.sign(state.v);
    if (crossedZero || Math.abs(vNext) <= 1e-4) {
      vFinal = 0;
    }
  }

  const fNow = Math.abs(evaluateWallForce(xNext, vFinal, params));
  const inContact = fNow > 1e-6;

  return {
    t: state.t + dt,
    x: clamp(xNext, -1.6, BUMPER_FACE_X + 0.9),
    v: vFinal,
    impulseIntegral: jNext,
    peakForce: Math.max(state.peakForce, fNow),
    contactTime: state.contactTime + (inContact ? dt : 0),
    pInitial: state.pInitial,
  };
}
