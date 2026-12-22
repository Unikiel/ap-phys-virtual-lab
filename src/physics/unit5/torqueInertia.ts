import { clamp, rk4Step } from '../integrators';

export type TorqueInertiaMode = 'beam-balance' | 'massive-pulley';
export type PulleyShape = 'solid-disk' | 'hollow-hoop';

export interface TorqueInertiaParams {
  mode: TorqueInertiaMode;
  m1: number; // kg (0.5 .. 8) left beam mass OR hanging mass in massive-pulley
  r1: number; // m (0.2 .. 1.8) left lever arm
  m2: number; // kg (0.5 .. 8) right beam mass OR pulley mass M in massive-pulley
  r2: number; // m (0.2 .. 1.8) right lever arm
  beamMass: number; // kg
  pulleyRadius: number; // m (0.25 .. 0.8)
  pulleyShape: PulleyShape;
  gravity: number; // m/s^2
  dampingEnabled: boolean;
}

export interface TorqueInertiaState {
  t: number;
  theta: number; // rad (beam tilt OR pulley rotation)
  omega: number; // rad/s
  dropS: number; // m descended by hanging mass in massive-pulley
}

export interface TorqueInertiaDerived {
  inertiaTotal: number;
  tau1: number; // CCW positive (N·m)
  tau2: number; // CW negative (N·m)
  tauNet: number;
  alpha: number;
  linearAccel: number;
  tension: number;
  isBalanced: boolean;
  shapeFactor: number;
}

export const BEAM_LENGTH = 4.0;

export const DEFAULT_TORQUE_INERTIA_PARAMS: TorqueInertiaParams = {
  mode: 'beam-balance',
  m1: 4.0,
  r1: 0.75,
  m2: 2.0,
  r2: 1.5,
  beamMass: 1.5,
  pulleyRadius: 0.5,
  pulleyShape: 'solid-disk',
  gravity: 9.81,
  dampingEnabled: false,
};

export function createInitialTorqueInertiaState(): TorqueInertiaState {
  return { t: 0, theta: 0, omega: 0, dropS: 0 };
}

export function computeTorqueInertiaDerived(
  state: TorqueInertiaState,
  params: TorqueInertiaParams,
): TorqueInertiaDerived {
  const shapeFactor = params.pulleyShape === 'solid-disk' ? 0.5 : 1.0;

  if (params.mode === 'beam-balance') {
    const iBeam = (1 / 12) * params.beamMass * BEAM_LENGTH * BEAM_LENGTH;
    const inertiaTotal = iBeam + params.m1 * params.r1 * params.r1 + params.m2 * params.r2 * params.r2;
    // Left weight pulls down -> CCW (+), right weight pulls down -> CW (-)
    const cosT = Math.cos(state.theta);
    const tau1 = params.r1 * params.m1 * params.gravity * cosT;
    const tau2 = -params.r2 * params.m2 * params.gravity * cosT;
    const tauDamp = params.dampingEnabled ? -2.2 * state.omega : 0;
    const tauNet = tau1 + tau2 + tauDamp;
    const alpha = tauNet / inertiaTotal;
    const isBalanced = Math.abs(tau1 + tau2) < 0.05 && Math.abs(state.omega) < 0.02;

    return {
      inertiaTotal,
      tau1,
      tau2,
      tauNet,
      alpha,
      linearAccel: 0,
      tension: 0,
      isBalanced,
      shapeFactor,
    };
  }

  // Massive Pulley Atwood: m1 hanging mass, m2 pulley mass M, radius R
  const I = shapeFactor * params.m2 * params.pulleyRadius * params.pulleyRadius;
  const hitFloor = state.dropS >= 2.2 - 1e-6;
  if (hitFloor) {
    return {
      inertiaTotal: I,
      tau1: 0,
      tau2: 0,
      tauNet: 0,
      alpha: 0,
      linearAccel: 0,
      tension: 0,
      isBalanced: false,
      shapeFactor,
    };
  }

  const tauDamp = params.dampingEnabled ? -0.6 * state.omega : 0;
  const linearAccel =
    (params.m1 * params.gravity + tauDamp / params.pulleyRadius) /
    (params.m1 + shapeFactor * params.m2);
  const tension = params.m1 * (params.gravity - linearAccel);
  const alpha = linearAccel / params.pulleyRadius;
  const tauCable = tension * params.pulleyRadius;
  const tauNet = tauCable + tauDamp;

  return {
    inertiaTotal: I,
    tau1: tauCable,
    tau2: tauDamp,
    tauNet,
    alpha,
    linearAccel,
    tension,
    isBalanced: false,
    shapeFactor,
  };
}

export function stepTorqueInertia(
  state: TorqueInertiaState,
  params: TorqueInertiaParams,
  dt: number,
): TorqueInertiaState {
  if (params.mode === 'beam-balance') {
    const [thNext, wNext] = rk4Step([state.theta, state.omega], dt, ([th, w]) => {
      const d = computeTorqueInertiaDerived({ ...state, theta: th, omega: w }, params);
      return [w, d.alpha];
    });
    const maxTilt = 0.52;
    const clamped = clamp(thNext, -maxTilt, maxTilt);
    const hitStop = Math.abs(clamped) >= maxTilt;
    return { t: state.t + dt, theta: clamped, omega: hitStop ? 0 : wNext, dropS: 0 };
  }

  if (state.dropS >= 2.2 - 1e-6) return state;
  const [sNext, wNext] = rk4Step([state.dropS, state.omega], dt, ([, w]) => {
    const d = computeTorqueInertiaDerived({ ...state, omega: w }, params);
    return [w * params.pulleyRadius, d.alpha];
  });
  const clampedS = clamp(sNext, 0, 2.2);
  const hitFloor = clampedS >= 2.2 - 1e-6;
  return {
    t: state.t + dt,
    theta: -clampedS / params.pulleyRadius,
    omega: hitFloor ? 0 : wNext,
    dropS: hitFloor ? 2.2 : clampedS,
  };
}
