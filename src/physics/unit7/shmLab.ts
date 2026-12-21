import { rk4Step } from '../integrators';

export type ShmMode = 'spring-shm' | 'pendulum-shm';

export interface ShmLabParams {
  mode: ShmMode;
  mass: number; // kg (0.5 .. 8)
  springK: number; // N/m (10 .. 200)
  amplitude: number; // m (0.2 .. 1.3)
  length: number; // m (0.5 .. 2.8)
  theta0Deg: number; // deg (5 .. 80)
  gravity: number; // m/s^2
  dampingEnabled: boolean;
  dampingB: number; // N·s/m (0.05 .. 1.5)
}

export interface ShmLabState {
  t: number;
  // Spring state
  x: number;
  v: number;
  // Pendulum state
  theta: number; // rad
  omega: number; // rad/s
  // Energy & period measurement
  eThermal: number;
  eInitial: number;
  lastUpCrossT: number | null;
  measuredPeriod: number | null;
}

export interface ShmLabDerived {
  restoringForce: number; // N (spring F_s = -kx OR tangential -mg sin(theta))
  accel: number; // m/s^2 (spring a OR tangential alpha * L)
  smallAnglePeriod: number; // s
  exactPeriod: number; // s (undamped analytical)
  frequency: number; // Hz
  vMaxIdeal: number; // m/s
  kEnergy: number;
  uEnergy: number;
  eThermal: number;
  eTotal: number;
  energyDriftPercent: number;
  periodDeviationPercent: number;
}

export const DEFAULT_SHM_LAB_PARAMS: ShmLabParams = {
  mode: 'spring-shm',
  mass: 2.0,
  springK: 50,
  amplitude: 0.8,
  length: 1.8,
  theta0Deg: 15,
  gravity: 9.81,
  dampingEnabled: false,
  dampingB: 0.35,
};

/** Exact Arithmetic-Geometric Mean for complete elliptic integral period of simple pendulum. */
export function exactPendulumPeriod(length: number, gravity: number, theta0Rad: number): number {
  const tSmall = 2 * Math.PI * Math.sqrt(length / gravity);
  let a = 1.0;
  let b = Math.cos(Math.abs(theta0Rad) / 2);
  for (let i = 0; i < 8; i++) {
    const aNext = 0.5 * (a + b);
    const bNext = Math.sqrt(a * b);
    a = aNext;
    b = bNext;
  }
  return tSmall / a;
}

export function createInitialShmLabState(params: ShmLabParams): ShmLabState {
  const theta0 = (params.theta0Deg * Math.PI) / 180;
  const eInitial =
    params.mode === 'spring-shm'
      ? 0.5 * params.springK * params.amplitude * params.amplitude
      : params.mass * params.gravity * params.length * (1 - Math.cos(theta0));

  return {
    t: 0,
    x: params.amplitude,
    v: 0,
    theta: theta0,
    omega: 0,
    eThermal: 0,
    eInitial,
    lastUpCrossT: null,
    measuredPeriod: null,
  };
}

export function computeShmLabDerived(state: ShmLabState, params: ShmLabParams): ShmLabDerived {
  if (params.mode === 'spring-shm') {
    const restoringForce = -params.springK * state.x;
    const drag = params.dampingEnabled ? -params.dampingB * state.v : 0;
    const accel = (restoringForce + drag) / params.mass;
    const tExact = 2 * Math.PI * Math.sqrt(params.mass / params.springK);
    const omega0 = Math.sqrt(params.springK / params.mass);
    const kEnergy = 0.5 * params.mass * state.v * state.v;
    const uEnergy = 0.5 * params.springK * state.x * state.x;
    const eTotal = kEnergy + uEnergy + state.eThermal;
    const energyDriftPercent =
      state.eInitial > 1e-5 ? (Math.abs(eTotal - state.eInitial) / state.eInitial) * 100 : 0;

    return {
      restoringForce,
      accel,
      smallAnglePeriod: tExact,
      exactPeriod: tExact,
      frequency: 1 / tExact,
      vMaxIdeal: omega0 * params.amplitude,
      kEnergy,
      uEnergy,
      eThermal: state.eThermal,
      eTotal,
      energyDriftPercent,
      periodDeviationPercent: 0,
    };
  }

  const theta0 = (params.theta0Deg * Math.PI) / 180;
  const restoringForce = -params.mass * params.gravity * Math.sin(state.theta);
  const vTan = params.length * state.omega;
  const drag = params.dampingEnabled ? -params.dampingB * vTan : 0;
  const accel = (restoringForce + drag) / params.mass;
  const smallAnglePeriod = 2 * Math.PI * Math.sqrt(params.length / params.gravity);
  const exactPeriod = exactPendulumPeriod(params.length, params.gravity, theta0);
  const kEnergy = 0.5 * params.mass * vTan * vTan;
  const uEnergy = params.mass * params.gravity * params.length * (1 - Math.cos(state.theta));
  const eTotal = kEnergy + uEnergy + state.eThermal;
  const energyDriftPercent =
    state.eInitial > 1e-5 ? (Math.abs(eTotal - state.eInitial) / state.eInitial) * 100 : 0;
  const periodDeviationPercent = ((exactPeriod - smallAnglePeriod) / smallAnglePeriod) * 100;

  return {
    restoringForce,
    accel,
    smallAnglePeriod,
    exactPeriod,
    frequency: 1 / exactPeriod,
    vMaxIdeal: Math.sqrt(2 * params.gravity * params.length * (1 - Math.cos(theta0))),
    kEnergy,
    uEnergy,
    eThermal: state.eThermal,
    eTotal,
    energyDriftPercent,
    periodDeviationPercent,
  };
}

export function stepShmLab(state: ShmLabState, params: ShmLabParams, dt: number): ShmLabState {
  const tNext = state.t + dt;
  const b = params.dampingEnabled ? params.dampingB : 0;

  if (params.mode === 'spring-shm') {
    const [xNext, vNext] = rk4Step([state.x, state.v], dt, ([x, v]) => [
      v,
      (-params.springK * x - b * v) / params.mass,
    ]);
    const vMid = 0.5 * (state.v + vNext);
    const dTh = b * vMid * vMid * dt;

    let lastUpCrossT = state.lastUpCrossT;
    let measuredPeriod = state.measuredPeriod;
    if (state.x < 0 && xNext >= 0 && vNext > 0) {
      const frac = -state.x / Math.max(1e-9, xNext - state.x);
      const tCross = state.t + frac * dt;
      if (lastUpCrossT !== null) measuredPeriod = tCross - lastUpCrossT;
      lastUpCrossT = tCross;
    }

    return {
      ...state,
      t: tNext,
      x: xNext,
      v: vNext,
      eThermal: state.eThermal + dTh,
      lastUpCrossT,
      measuredPeriod,
    };
  }

  // Exact Nonlinear Pendulum RK4
  const [thNext, wNext] = rk4Step([state.theta, state.omega], dt, ([th, w]) => [
    w,
    -(params.gravity / params.length) * Math.sin(th) - (b / params.mass) * w,
  ]);
  const vTanMid = params.length * 0.5 * (state.omega + wNext);
  const dTh = b * vTanMid * vTanMid * dt;

  let lastUpCrossT = state.lastUpCrossT;
  let measuredPeriod = state.measuredPeriod;
  if (state.theta < 0 && thNext >= 0 && wNext > 0) {
    const frac = -state.theta / Math.max(1e-9, thNext - state.theta);
    const tCross = state.t + frac * dt;
    if (lastUpCrossT !== null) measuredPeriod = tCross - lastUpCrossT;
    lastUpCrossT = tCross;
  }

  return {
    ...state,
    t: tNext,
    theta: thNext,
    omega: wNext,
    eThermal: state.eThermal + dTh,
    lastUpCrossT,
    measuredPeriod,
  };
}
