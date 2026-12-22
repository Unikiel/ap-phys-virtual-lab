import { rk4Step } from '../integrators';

export interface ShmEnergyParams {
  mass: number; // kg (0.5 .. 8)
  springK: number; // N/m (15 .. 180)
  amplitude: number; // m (0.3 .. 1.3)
  dampingEnabled: boolean;
  dampingB: number; // N·s/m (0.05 .. 1.4)
}

export interface ShmEnergyState {
  t: number;
  x: number;
  v: number;
  eThermal: number;
  eInitial: number;
}

export interface ShmEnergyDerived {
  omega: number;
  period: number;
  accel: number;
  restoringForce: number;
  phaseAngle: number; // rad: atan2(-v/omega, x)
  phaseRadius: number; // instantaneous envelope amplitude sqrt(x^2 + (v/omega)^2)
  kEnergy: number;
  uSpring: number;
  eThermal: number;
  eTotal: number;
  energyDriftPercent: number;
  equalEnergyX: number; // A / sqrt(2)
}

export const DEFAULT_SHM_ENERGY_PARAMS: ShmEnergyParams = {
  mass: 2.0,
  springK: 48,
  amplitude: 1.0,
  dampingEnabled: false,
  dampingB: 0.45,
};

export function createInitialShmEnergyState(params: ShmEnergyParams): ShmEnergyState {
  const eInitial = 0.5 * params.springK * params.amplitude * params.amplitude;
  return {
    t: 0,
    x: params.amplitude,
    v: 0,
    eThermal: 0,
    eInitial,
  };
}

export function computeShmEnergyDerived(
  state: ShmEnergyState,
  params: ShmEnergyParams,
): ShmEnergyDerived {
  const omega = Math.sqrt(params.springK / params.mass);
  const period = (2 * Math.PI) / omega;
  const restoringForce = -params.springK * state.x;
  const drag = params.dampingEnabled ? -params.dampingB * state.v : 0;
  const accel = (restoringForce + drag) / params.mass;

  // Phase phasor in (x, -v/omega) plane -> x = phaseRadius * cos(phaseAngle) identically!
  const yPhase = -state.v / omega;
  const phaseRadius = Math.hypot(state.x, yPhase);
  let phaseAngle = Math.atan2(yPhase, state.x);
  if (phaseAngle < 0) phaseAngle += Math.PI * 2;

  const kEnergy = 0.5 * params.mass * state.v * state.v;
  const uSpring = 0.5 * params.springK * state.x * state.x;
  const eTotal = kEnergy + uSpring + state.eThermal;
  const energyDriftPercent =
    state.eInitial > 1e-5 ? (Math.abs(eTotal - state.eInitial) / state.eInitial) * 100 : 0;

  return {
    omega,
    period,
    accel,
    restoringForce,
    phaseAngle,
    phaseRadius,
    kEnergy,
    uSpring,
    eThermal: state.eThermal,
    eTotal,
    energyDriftPercent,
    equalEnergyX: (params.dampingEnabled ? phaseRadius : params.amplitude) / Math.SQRT2,
  };
}

export function stepShmEnergy(
  state: ShmEnergyState,
  params: ShmEnergyParams,
  dt: number,
): ShmEnergyState {
  const b = params.dampingEnabled ? params.dampingB : 0;
  const [xNext, vNext] = rk4Step([state.x, state.v], dt, ([x, v]) => [
    v,
    (-params.springK * x - b * v) / params.mass,
  ]);
  const vMid = 0.5 * (state.v + vNext);
  const dTh = b * vMid * vMid * dt;

  return {
    ...state,
    t: state.t + dt,
    x: xNext,
    v: vNext,
    eThermal: state.eThermal + dTh,
  };
}
