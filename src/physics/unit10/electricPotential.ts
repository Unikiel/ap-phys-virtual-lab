import { rk4Step } from '../integrators';

export interface ElectricPotentialParams {
  q1MicroC: number; // -6 .. +6
  q2MicroC: number; // -6 .. +6
  separation: number; // m (1.6 .. 4.0)
  testChargeMicroC: number; // -3 .. +3 (nonzero)
  startX: number; // m (-1.8 .. 1.8)
  startZ: number; // m (-1.6 .. 1.6)
}

export interface ElectricPotentialState {
  t: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  eInitial: number;
  trail: [number, number][];
}

export interface ElectricPotentialDerived {
  potentialV: number; // scaled studio Volts
  ex: number;
  ez: number;
  eMag: number;
  kEnergy: number;
  uEnergy: number;
  eTotal: number;
  energyDriftPercent: number;
}

/** Studio-scaled Coulomb constant so test particle motion & relief height read crisply in m and J. */
const K_SCALED = 2.2;
const SOFT_CORE_SQ = 0.22 * 0.22;
const PARTICLE_MASS = 1.0;

export const DEFAULT_POTENTIAL_PARAMS: ElectricPotentialParams = {
  q1MicroC: 4.0,
  q2MicroC: -4.0,
  separation: 2.8,
  testChargeMicroC: 1.0,
  startX: -0.75,
  startZ: 0.75,
};

/** Exact smooth potential V(x,z) and exact negative gradient E = -grad V (consistent to machine precision!). */
export function evaluatePotentialAndField(
  x: number,
  z: number,
  params: ElectricPotentialParams,
): { v: number; ex: number; ez: number } {
  const halfD = params.separation * 0.5;
  const charges = [
    { sx: -halfD, sz: 0, q: params.q1MicroC },
    { sx: halfD, sz: 0, q: params.q2MicroC },
  ];

  let v = 0;
  let ex = 0;
  let ez = 0;

  for (const c of charges) {
    const dx = x - c.sx;
    const dz = z - c.sz;
    const r2 = dx * dx + dz * dz + SOFT_CORE_SQ;
    const r = Math.sqrt(r2);
    v += (K_SCALED * c.q) / r;
    const f = (K_SCALED * c.q) / (r2 * r);
    ex += f * dx;
    ez += f * dz;
  }

  return { v, ex, ez };
}

export function createInitialPotentialState(
  params: ElectricPotentialParams,
): ElectricPotentialState {
  const { v } = evaluatePotentialAndField(params.startX, params.startZ, params);
  const u0 = params.testChargeMicroC * v;
  return {
    t: 0,
    x: params.startX,
    z: params.startZ,
    vx: 0,
    vz: 0,
    eInitial: u0,
    trail: [[params.startX, params.startZ]],
  };
}

export function computePotentialDerived(
  state: ElectricPotentialState,
  params: ElectricPotentialParams,
): ElectricPotentialDerived {
  const { v, ex, ez } = evaluatePotentialAndField(state.x, state.z, params);
  const speedSq = state.vx * state.vx + state.vz * state.vz;
  const kEnergy = 0.5 * PARTICLE_MASS * speedSq;
  const uEnergy = params.testChargeMicroC * v;
  const eTotal = kEnergy + uEnergy;
  const ref = Math.max(Math.abs(state.eInitial), 1.0);
  const energyDriftPercent = (Math.abs(eTotal - state.eInitial) / ref) * 100;

  return {
    potentialV: v,
    ex,
    ez,
    eMag: Math.hypot(ex, ez),
    kEnergy,
    uEnergy,
    eTotal,
    energyDriftPercent,
  };
}

export function stepElectricPotential(
  state: ElectricPotentialState,
  params: ElectricPotentialParams,
  dt: number,
): ElectricPotentialState {
  // Keep particle inside studio domain [-3.2, 3.2] x [-2.8, 2.8]
  if (Math.abs(state.x) > 3.1 || Math.abs(state.z) > 2.7) return state;

  const [xNext, zNext, vxNext, vzNext] = rk4Step(
    [state.x, state.z, state.vx, state.vz],
    dt,
    ([x, z, vx, vz]) => {
      const { ex, ez } = evaluatePotentialAndField(x, z, params);
      const ax = (params.testChargeMicroC * ex) / PARTICLE_MASS;
      const az = (params.testChargeMicroC * ez) / PARTICLE_MASS;
      return [vx, vz, ax, az];
    },
  );

  const last = state.trail[state.trail.length - 1];
  const trail =
    !last || Math.hypot(xNext - last[0], zNext - last[1]) >= 0.06
      ? [...state.trail.slice(-180), [xNext, zNext] as [number, number]]
      : state.trail;

  return {
    ...state,
    t: state.t + dt,
    x: xNext,
    z: zNext,
    vx: vxNext,
    vz: vzNext,
    trail,
  };
}
