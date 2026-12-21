import { rk4Step } from '../integrators';

export interface FlywheelParams {
  radius: number; // m (0.6 .. 1.6)
  probeRadius: number; // m (0.2 .. radius)
  omega0: number; // rad/s (-10 .. 10)
  alpha: number; // rad/s^2 (-6 .. 6)
  dampingEnabled: boolean;
  dampingCoeff: number; // 1/s (0 .. 0.8)
}

export interface FlywheelState {
  t: number;
  theta: number; // rad
  omega: number; // rad/s
}

export interface FlywheelDerived {
  alphaInst: number;
  revolutions: number;
  vTangential: number;
  aTangential: number;
  aCentripetal: number;
  aTotal: number;
  analyticalTheta: number;
  kinematicDriftPercent: number;
}

export const DEFAULT_FLYWHEEL_PARAMS: FlywheelParams = {
  radius: 1.2,
  probeRadius: 1.0,
  omega0: 2.0,
  alpha: 1.5,
  dampingEnabled: false,
  dampingCoeff: 0.25,
};

export function createInitialFlywheelState(params: FlywheelParams): FlywheelState {
  return { t: 0, theta: 0, omega: params.omega0 };
}

function computeAlpha(omega: number, params: FlywheelParams): number {
  return params.alpha - (params.dampingEnabled ? params.dampingCoeff * omega : 0);
}

export function computeFlywheelDerived(
  state: FlywheelState,
  params: FlywheelParams,
): FlywheelDerived {
  const r = Math.min(params.probeRadius, params.radius);
  const alphaInst = computeAlpha(state.omega, params);
  const vTangential = r * state.omega;
  const aTangential = r * alphaInst;
  const aCentripetal = r * state.omega * state.omega;
  const aTotal = Math.hypot(aTangential, aCentripetal);
  const analyticalTheta = params.omega0 * state.t + 0.5 * params.alpha * state.t * state.t;
  const scale = Math.max(Math.abs(analyticalTheta), 1.0);
  const kinematicDriftPercent = params.dampingEnabled
    ? 0
    : (Math.abs(state.theta - analyticalTheta) / scale) * 100;

  return {
    alphaInst,
    revolutions: state.theta / (2 * Math.PI),
    vTangential,
    aTangential,
    aCentripetal,
    aTotal,
    analyticalTheta,
    kinematicDriftPercent,
  };
}

export function stepFlywheel(
  state: FlywheelState,
  params: FlywheelParams,
  dt: number,
): FlywheelState {
  const [thetaNext, omegaNext] = rk4Step([state.theta, state.omega], dt, ([, w]) => [
    w,
    computeAlpha(w, params),
  ]);
  return { t: state.t + dt, theta: thetaNext, omega: omegaNext };
}
