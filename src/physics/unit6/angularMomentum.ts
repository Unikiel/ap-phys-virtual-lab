import { rk4Step } from '../integrators';

export type AngularMomentumMode = 'turntable' | 'kepler-orbit';

export interface AngularMomentumParams {
  mode: AngularMomentumMode;
  // Turntable parameters
  diskMass: number; // kg (1 .. 8)
  sliderMass: number; // kg each of two blocks (0.5 .. 4)
  sliderRadius: number; // m live-adjustable (0.25 .. 1.3)
  initialOmega: number; // rad/s (1 .. 8)
  dragEnabled: boolean;
  dragCoeff: number; // N·m·s/rad (0.05 .. 0.6)
  // Kepler orbit parameters
  orbitR0: number; // m (1.8 .. 3.4)
  orbitV0: number; // m/s (1.5 .. 3.6)
  centralMu: number; // G*M in studio units (10 .. 24)
}

export interface AngularMomentumState {
  t: number;
  // Turntable state
  theta: number; // rad
  L: number; // kg·m^2/s (conserved state variable!)
  lInitial: number;
  // Orbit state (XZ plane)
  x: number;
  z: number;
  vx: number;
  vz: number;
  lOrbitInitial: number;
  eOrbitInitial: number;
  impactedStar?: boolean;
  trail: [number, number][];
}

export interface AngularMomentumDerived {
  // Turntable
  inertia: number;
  omega: number;
  kRot: number;
  tauDrag: number;
  lDriftPercent: number;
  // Orbit
  r: number;
  speed: number;
  vCircular: number;
  lOrbit: number;
  kOrbit: number;
  uOrbit: number;
  eOrbit: number;
  orbitLDriftPercent: number;
  orbitEDriftPercent: number;
  gravityForce: number;
}

export const TURNTABLE_DISK_RADIUS = 1.45;
export const KEPLER_MIN_R = 0.54; // star radius (0.38) + satellite radius (0.16)
const SATELLITE_MASS = 1.0;

export const DEFAULT_ANGULAR_MOMENTUM_PARAMS: AngularMomentumParams = {
  mode: 'turntable',
  diskMass: 3.0,
  sliderMass: 1.5,
  sliderRadius: 1.15,
  initialOmega: 3.0,
  dragEnabled: false,
  dragCoeff: 0.22,
  orbitR0: 2.6,
  orbitV0: 2.15,
  centralMu: 16.0,
};

export function computeTurntableInertia(params: AngularMomentumParams): number {
  const iDisk = 0.5 * params.diskMass * TURNTABLE_DISK_RADIUS * TURNTABLE_DISK_RADIUS;
  const iSliders = 2 * params.sliderMass * params.sliderRadius * params.sliderRadius;
  return iDisk + iSliders;
}

export function createInitialAngularMomentumState(
  params: AngularMomentumParams,
): AngularMomentumState {
  const I0 = computeTurntableInertia(params);
  const L0 = I0 * params.initialOmega;

  // Launch satellite at (+r0, 0) moving in -z direction (CCW from +Y Top view)
  const x = params.orbitR0;
  const z = 0;
  const vx = 0;
  const vz = -params.orbitV0;
  const lOrbit0 = SATELLITE_MASS * (z * vx - x * vz); // = +m * r0 * v0
  const eOrbit0 =
    0.5 * SATELLITE_MASS * params.orbitV0 * params.orbitV0 -
    (params.centralMu * SATELLITE_MASS) / params.orbitR0;

  return {
    t: 0,
    theta: 0,
    L: L0,
    lInitial: L0,
    x,
    z,
    vx,
    vz,
    lOrbitInitial: lOrbit0,
    eOrbitInitial: eOrbit0,
    impactedStar: false,
    trail: [[x, z]],
  };
}

export function computeAngularMomentumDerived(
  state: AngularMomentumState,
  params: AngularMomentumParams,
): AngularMomentumDerived {
  const inertia = computeTurntableInertia(params);
  const omega = state.L / inertia;
  const kRot = 0.5 * inertia * omega * omega;
  const tauDrag = params.dragEnabled ? -params.dragCoeff * omega : 0;
  const lDriftPercent =
    Math.abs(state.lInitial) > 1e-6
      ? (Math.abs(state.L - state.lInitial) / Math.abs(state.lInitial)) * 100
      : 0;

  const r = Math.max(KEPLER_MIN_R, Math.hypot(state.x, state.z));
  const speed = Math.hypot(state.vx, state.vz);
  const vCircular = Math.sqrt(params.centralMu / params.orbitR0);
  const lOrbit = SATELLITE_MASS * (state.z * state.vx - state.x * state.vz);
  const kOrbit = 0.5 * SATELLITE_MASS * speed * speed;
  const uOrbit = -(params.centralMu * SATELLITE_MASS) / r;
  const eOrbit = kOrbit + uOrbit;

  const orbitLDriftPercent =
    Math.abs(state.lOrbitInitial) > 1e-6
      ? (Math.abs(lOrbit - state.lOrbitInitial) / Math.abs(state.lOrbitInitial)) * 100
      : 0;
  const orbitEDriftPercent =
    Math.abs(state.eOrbitInitial) > 1e-4
      ? (Math.abs(eOrbit - state.eOrbitInitial) / Math.abs(state.eOrbitInitial)) * 100
      : 0;
  const gravityForce = (params.centralMu * SATELLITE_MASS) / (r * r);

  return {
    inertia,
    omega,
    kRot,
    tauDrag,
    lDriftPercent,
    r,
    speed,
    vCircular,
    lOrbit,
    kOrbit,
    uOrbit,
    eOrbit,
    orbitLDriftPercent,
    orbitEDriftPercent,
    gravityForce,
  };
}

export function stepAngularMomentum(
  state: AngularMomentumState,
  params: AngularMomentumParams,
  dt: number,
): AngularMomentumState {
  if (params.mode === 'turntable') {
    const I = computeTurntableInertia(params);
    const [thNext, lNext] = rk4Step([state.theta, state.L], dt, ([, lCur]) => {
      const w = lCur / I;
      const dL = params.dragEnabled ? -params.dragCoeff * w : 0;
      return [w, dL];
    });
    return {
      ...state,
      t: state.t + dt,
      theta: thNext,
      L: lNext,
    };
  }

  // Kepler Orbit RK4 in XZ plane — stop cleanly on stellar surface contact (r <= KEPLER_MIN_R)
  if (state.impactedStar || Math.hypot(state.x, state.z) <= KEPLER_MIN_R) {
    return state;
  }

  const minRSq = KEPLER_MIN_R * KEPLER_MIN_R;
  const [xNext, zNext, vxNext, vzNext] = rk4Step(
    [state.x, state.z, state.vx, state.vz],
    dt,
    ([x, z, vx, vz]) => {
      const rSq = Math.max(minRSq, x * x + z * z);
      const r = Math.sqrt(rSq);
      const aMag = -params.centralMu / (rSq * r);
      return [vx, vz, aMag * x, aMag * z];
    },
  );

  const rNext = Math.hypot(xNext, zNext);
  if (rNext <= KEPLER_MIN_R) {
    const scale = rNext > 1e-6 ? KEPLER_MIN_R / rNext : 0;
    const impactX = rNext > 1e-6 ? xNext * scale : KEPLER_MIN_R;
    const impactZ = rNext > 1e-6 ? zNext * scale : 0;
    return {
      ...state,
      t: state.t + dt,
      x: impactX,
      z: impactZ,
      vx: 0,
      vz: 0,
      impactedStar: true,
      trail: [...state.trail.slice(-260), [impactX, impactZ]],
    };
  }

  // Append trail point every ~0.08 m moved so orbit curve stays crisp without clutter
  const lastPt = state.trail[state.trail.length - 1];
  let trail = state.trail;
  if (!lastPt || Math.hypot(xNext - lastPt[0], zNext - lastPt[1]) >= 0.08) {
    trail = [...state.trail.slice(-260), [xNext, zNext]];
  }

  return {
    ...state,
    t: state.t + dt,
    x: xNext,
    z: zNext,
    vx: vxNext,
    vz: vzNext,
    impactedStar: false,
    trail,
  };
}
