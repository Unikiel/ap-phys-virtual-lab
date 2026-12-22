import { clamp, rk4Step } from '../integrators';

export type PowerHoistMode = 'angled-pull' | 'variable-force' | 'power-winch';

export interface PowerHoistParams {
  mode: PowerHoistMode;
  mass: number; // kg (1 - 25)
  appliedForce: number; // N (0 - 200)
  forceAngleDeg: number; // deg relative to track (0 - 75)
  inclineDeg: number; // deg track slope (0 - 60, active in power-winch)
  gravity: number; // m/s^2
  frictionEnabled: boolean;
  muK: number; // 0 - 0.45
  dragEnabled: boolean;
  dragCoeff: number; // kg/m
}

export interface PowerHoistState {
  t: number;
  x: number; // displacement along track (m), 0 .. TRACK_LENGTH
  v: number; // velocity along track (m/s)
  wApplied: number; // cumulative work done by applied force (J)
  wNet: number; // cumulative net work done on sled (J)
  eThermal: number; // cumulative work magnitude dissipated by friction/drag (J)
}

export interface PowerHoistDerived {
  xWorld: number;
  yWorld: number;
  slopeRad: number;
  forceAngleRad: number;
  fAppliedMag: number;
  fParallel: number;
  fPerp: number;
  fNormal: number;
  fGravParallel: number;
  fFriction: number;
  fDrag: number;
  fNet: number;
  accel: number;
  kEnergy: number;
  uGrav: number;
  eMech: number;
  pInst: number;
  pAvg: number;
  workEnergyDriftPercent: number;
}

export const HOIST_TRACK_LENGTH = 8.0; // m

export const DEFAULT_POWER_HOIST_PARAMS: PowerHoistParams = {
  mode: 'angled-pull',
  mass: 5.0,
  appliedForce: 60,
  forceAngleDeg: 25,
  inclineDeg: 20,
  gravity: 9.81,
  frictionEnabled: false,
  muK: 0.16,
  dragEnabled: false,
  dragCoeff: 0.15,
};

export function evaluateAppliedForce(x: number, params: PowerHoistParams): number {
  if (params.mode === 'variable-force') {
    // Smooth linearly tapering force F(x) = F0 * max(0.2, 1 - 0.1*x)
    const factor = Math.max(0.2, 1 - 0.1 * x);
    return params.appliedForce * factor;
  }
  return params.appliedForce;
}

export function createInitialPowerHoistState(): PowerHoistState {
  return {
    t: 0,
    x: 0,
    v: 0,
    wApplied: 0,
    wNet: 0,
    eThermal: 0,
  };
}

export function computePowerHoistDerived(
  state: PowerHoistState,
  params: PowerHoistParams,
): PowerHoistDerived {
  const slopeRad = params.mode === 'power-winch' ? (params.inclineDeg * Math.PI) / 180 : 0;
  const forceAngleRad =
    params.mode === 'power-winch' ? 0 : (params.forceAngleDeg * Math.PI) / 180;

  const fAppliedMag = evaluateAppliedForce(state.x, params);
  const fParallel = fAppliedMag * Math.cos(forceAngleRad);
  const fPerp = fAppliedMag * Math.sin(forceAngleRad);
  const fNormal = Math.max(0, params.mass * params.gravity * Math.cos(slopeRad) - fPerp);
  const fGravParallel = -params.mass * params.gravity * Math.sin(slopeRad);

  const vSign = Math.abs(state.v) > 1e-4 ? Math.sign(state.v) : 0;
  let fFriction = 0;
  if (params.frictionEnabled) {
    if (vSign !== 0) {
      fFriction = -vSign * params.muK * fNormal;
    } else {
      const driving = fParallel + fGravParallel;
      const maxStatic = params.muK * fNormal;
      fFriction = Math.abs(driving) <= maxStatic ? -driving : -Math.sign(driving) * maxStatic;
    }
  }
  const fDrag = params.dragEnabled ? -params.dragCoeff * state.v * Math.abs(state.v) : 0;
  let fNet = fParallel + fGravParallel + fFriction + fDrag;
  // Backstop at x = 0 supports the sled so it cannot accelerate backward through the stop
  if (state.x <= 0 && state.v <= 0 && fNet < 0) {
    fNet = 0;
  }

  const kEnergy = 0.5 * params.mass * state.v * state.v;
  const yWorld = state.x * Math.sin(slopeRad);
  const xWorld = state.x * Math.cos(slopeRad);
  const uGrav = params.mass * params.gravity * yWorld;
  const eMech = kEnergy + uGrav;

  // Instantaneous power P_inst = F_parallel * v (AP Topic 3.5)
  const pInst = fParallel * state.v;
  // Average power P_avg = W_app / Delta t (AP Topic 3.5)
  const pAvg = state.t > 1e-4 ? state.wApplied / state.t : 0;

  // Work-Energy Theorem verification: Delta K = W_net (AP Topic 3.2.A.4)
  const ref = Math.max(Math.abs(state.wNet), Math.abs(kEnergy), 1e-4);
  const workEnergyDriftPercent = (Math.abs(kEnergy - state.wNet) / ref) * 100;

  return {
    xWorld,
    yWorld,
    slopeRad,
    forceAngleRad,
    fAppliedMag,
    fParallel,
    fPerp,
    fNormal,
    fGravParallel,
    fFriction,
    fDrag,
    fNet,
    accel: fNet / params.mass,
    kEnergy,
    uGrav,
    eMech,
    pInst,
    pAvg,
    workEnergyDriftPercent,
  };
}

export function stepPowerHoist(
  state: PowerHoistState,
  params: PowerHoistParams,
  dt: number,
): PowerHoistState {
  if (state.x >= HOIST_TRACK_LENGTH && state.v >= 0) {
    return state;
  }

  const slopeRad = params.mode === 'power-winch' ? (params.inclineDeg * Math.PI) / 180 : 0;
  const forceAngleRad =
    params.mode === 'power-winch' ? 0 : (params.forceAngleDeg * Math.PI) / 180;

  const evalForce = (x: number, v: number) => {
    const fApp = evaluateAppliedForce(x, params);
    const fPar = fApp * Math.cos(forceAngleRad);
    const fPerp = fApp * Math.sin(forceAngleRad);
    const fN = Math.max(0, params.mass * params.gravity * Math.cos(slopeRad) - fPerp);
    const fGrav = -params.mass * params.gravity * Math.sin(slopeRad);

    const vSign = Math.abs(v) > 1e-4 ? Math.sign(v) : 0;
    let fFric = 0;
    if (params.frictionEnabled) {
      if (vSign !== 0) {
        fFric = -vSign * params.muK * fN;
      } else {
        const driving = fPar + fGrav;
        const maxStatic = params.muK * fN;
        fFric = Math.abs(driving) <= maxStatic ? -driving : -Math.sign(driving) * maxStatic;
      }
    }
    const fDrag = params.dragEnabled ? -params.dragCoeff * v * Math.abs(v) : 0;
    const fNet = fPar + fGrav + fFric + fDrag;
    return { fPar, fFric, fDrag, fNet };
  };

  // Guard backstop BEFORE RK4 so holding against x = 0 never accumulates phantom negative work or drift
  const { fNet: fNet0 } = evalForce(state.x, state.v);
  if (state.x <= 0 && state.v <= 0 && fNet0 <= 0) {
    return state;
  }

  const [xNext, vNext, wAppNext, wNetNext, eThNext] = rk4Step(
    [state.x, state.v, state.wApplied, state.wNet, state.eThermal],
    dt,
    ([x, v]) => {
      const { fPar, fFric, fDrag, fNet } = evalForce(x, v);
      const dWApp = fPar * v;
      const dWNet = fNet * v;
      const dETh = Math.abs((fFric + fDrag) * v);
      return [v, fNet / params.mass, dWApp, dWNet, dETh];
    },
  );

  let xClamped = clamp(xNext, 0, HOIST_TRACK_LENGTH);
  let vClamped = vNext;
  if (xClamped <= 0 && vClamped < 0) {
    xClamped = 0;
    vClamped = 0;
  }

  return {
    t: state.t + dt,
    x: xClamped,
    v: vClamped,
    wApplied: wAppNext,
    wNet: wNetNext,
    eThermal: eThNext,
  };
}
