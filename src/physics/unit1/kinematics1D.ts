import { clamp, rk4Step } from '../integrators';

export type Kinematics1DMode = 'cart-track' | 'free-fall';

export interface Kinematics1DParams {
  mode: Kinematics1DMode;
  x0: number; // m (-4 .. 4 for cart, 1 .. 10 height for drop tower)
  v0: number; // m/s (-10 .. 10)
  ax: number; // m/s^2 (-8 .. 8) for cart-track
  gravity: number; // m/s^2 (1.62 .. 24.8) for free-fall
  mass: number; // kg (0.5 .. 10)
  dragEnabled: boolean;
  dragCoeff: number; // kg/m (0 .. 0.6)
  frictionEnabled: boolean;
  muR: number; // rolling friction coeff (0 .. 0.25)
}

export interface Kinematics1DState {
  t: number;
  pos: number; // x (m) for cart-track, y (m) for free-fall
  vel: number; // vx or vy (m/s)
  distanceTraveled: number; // scalar path length (m)
  landed: boolean;
}

export interface Kinematics1DDerived {
  accel: number;
  displacement: number;
  avgVelocity: number;
  analyticalPos: number;
  analyticalVel: number;
  kinematicDriftPercent: number;
  terminalSpeed: number | null;
}

export const CART_TRACK_MIN = -5.5;
export const CART_TRACK_MAX = 9.5;

export const DEFAULT_KINEMATICS_1D_PARAMS: Kinematics1DParams = {
  mode: 'cart-track',
  x0: 0,
  v0: 6.0,
  ax: -3.0,
  gravity: 9.81,
  mass: 2.0,
  dragEnabled: false,
  dragCoeff: 0.2,
  frictionEnabled: false,
  muR: 0.08,
};

export function createInitialKinematics1DState(params: Kinematics1DParams): Kinematics1DState {
  return {
    t: 0,
    pos: params.mode === 'free-fall' ? Math.max(0.5, params.x0) : params.x0,
    vel: params.v0,
    distanceTraveled: 0,
    landed: false,
  };
}

function computeAccel(vel: number, params: Kinematics1DParams, fixedFricSign?: number): number {
  const drag = params.dragEnabled ? -(params.dragCoeff / params.mass) * vel * Math.abs(vel) : 0;
  if (params.mode === 'free-fall') {
    return -params.gravity + drag;
  }
  if (params.frictionEnabled) {
    const fMax = params.muR * params.gravity;
    if (fixedFricSign !== undefined) {
      if (fixedFricSign === 0) {
        if (Math.abs(params.ax) <= fMax) return 0;
        return params.ax - Math.sign(params.ax) * fMax;
      }
      return params.ax + drag - fixedFricSign * fMax;
    }
    if (Math.abs(vel) <= 1e-4) {
      if (Math.abs(params.ax) <= fMax) return 0;
      return params.ax - Math.sign(params.ax) * fMax;
    }
    return params.ax + drag - Math.sign(vel) * fMax;
  }
  return params.ax + drag;
}

export function computeKinematics1DDerived(
  state: Kinematics1DState,
  params: Kinematics1DParams,
): Kinematics1DDerived {
  const startPos = params.mode === 'free-fall' ? Math.max(0.5, params.x0) : params.x0;
  const accel = state.landed ? 0 : computeAccel(state.vel, params);
  const displacement = state.pos - startPos;
  const avgVelocity = state.t > 1e-4 ? displacement / state.t : params.v0;

  const idealA = params.mode === 'free-fall' ? -params.gravity : params.ax;
  const analyticalPos = startPos + params.v0 * state.t + 0.5 * idealA * state.t * state.t;
  const analyticalVel = params.v0 + idealA * state.t;

  const scale = Math.max(Math.abs(analyticalPos - startPos), Math.abs(displacement), 1.0);
  const kinematicDriftPercent =
    params.dragEnabled || params.frictionEnabled || state.landed
      ? 0
      : (Math.abs(state.pos - analyticalPos) / scale) * 100;

  const terminalSpeed =
    params.mode === 'free-fall' && params.dragEnabled && params.dragCoeff > 1e-5
      ? Math.sqrt((params.mass * params.gravity) / params.dragCoeff)
      : null;

  return {
    accel,
    displacement,
    avgVelocity,
    analyticalPos,
    analyticalVel,
    kinematicDriftPercent,
    terminalSpeed,
  };
}

export function stepKinematics1D(
  state: Kinematics1DState,
  params: Kinematics1DParams,
  dt: number,
): Kinematics1DState {
  if (state.landed) return state;

  const fixedFricSign =
    params.mode === 'cart-track' && params.frictionEnabled
      ? Math.abs(state.vel) > 1e-4
        ? Math.sign(state.vel)
        : 0
      : undefined;

  const [posNext, velNext, distNext] = rk4Step(
    [state.pos, state.vel, state.distanceTraveled],
    dt,
    ([, v]) => [v, computeAccel(v, params, fixedFricSign), Math.abs(v)],
  );

  if (params.mode === 'free-fall' && posNext <= 0) {
    return {
      t: state.t + dt,
      pos: 0,
      vel: 0,
      distanceTraveled: distNext,
      landed: true,
    };
  }

  if (params.mode === 'cart-track') {
    let posTarget = posNext;
    let velFinal = velNext;
    let distFinal = distNext;
    if (params.frictionEnabled) {
      const staticHeld = Math.abs(params.ax) <= params.muR * params.gravity;
      const crossedZero =
        Math.abs(state.vel) > 1e-4 && Math.sign(velFinal) !== Math.sign(state.vel);
      if (staticHeld && (crossedZero || Math.abs(velFinal) <= 1e-4)) {
        if (crossedZero) {
          const a0 = computeAccel(state.vel, params, fixedFricSign);
          const dtStop = Math.abs(a0) > 1e-6 ? clamp(-state.vel / a0, 0, dt) : 0;
          const dxStop = state.vel * dtStop + 0.5 * a0 * dtStop * dtStop;
          posTarget = state.pos + dxStop;
          distFinal = state.distanceTraveled + Math.abs(dxStop);
        }
        velFinal = 0;
      }
    }
    const clamped = clamp(posTarget, CART_TRACK_MIN, CART_TRACK_MAX);
    const hitEnd = clamped !== posTarget;
    return {
      t: state.t + dt,
      pos: clamped,
      vel: hitEnd ? 0 : velFinal,
      distanceTraveled: distFinal,
      landed: hitEnd,
    };
  }

  return {
    t: state.t + dt,
    pos: posNext,
    vel: velNext,
    distanceTraveled: distNext,
    landed: false,
  };
}
