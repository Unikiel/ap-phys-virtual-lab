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
  eInitialMJ: number;
  trail: [number, number][];
}

export interface ElectricPotentialDerived {
  potentialV: number; // exact SI Volts (V)
  potentialKV: number; // exact SI kilovolts (kV)
  ex: number; // exact SI N/C
  ez: number; // exact SI N/C
  eMagKNC: number; // exact SI kN/C
  fxN: number; // exact SI Newtons (q0 * ex)
  fzN: number; // exact SI Newtons (q0 * ez)
  kEnergyMJ: number; // millijoules (mJ)
  uEnergyMJ: number; // millijoules (mJ) = q0_uC * V_kV
  eTotalMJ: number; // millijoules (mJ)
  energyDriftPercent: number;
}

/** Exact SI Coulomb constant (N·m²/C²). */
export const K_E = 8.9875517923e9;
/** Physical laboratory charged pith-ball mass (5 g = 0.005 kg). */
export const TEST_MASS_KG = 0.005;
/** C²-smooth finite spherical charge core radius (m); exact point-charge law for all r >= R. */
export const SOURCE_CORE_RADIUS_M = 0.25;

export const DEFAULT_POTENTIAL_PARAMS: ElectricPotentialParams = {
  q1MicroC: 4.0,
  q2MicroC: -4.0,
  separation: 2.8,
  testChargeMicroC: 1.0,
  startX: -0.75,
  startZ: 0.75,
};

/**
 * Exact SI electrostatic potential V(x,z) in Volts and exact negative gradient E = -grad V in N/C.
 * Outside each source sphere (r >= SOURCE_CORE_RADIUS_M), V = k_e * sum(q_i / r_i) is exact.
 * Inside r < SOURCE_CORE_RADIUS_M, a C²-smooth radially tapered spherical charge density
 * guarantees continuous V, E, and dE/dr with E = -grad V everywhere to machine precision.
 */
export function evaluatePotentialAndField(
  x: number,
  z: number,
  params: ElectricPotentialParams,
): { v: number; ex: number; ez: number } {
  const halfD = params.separation * 0.5;
  const charges = [
    { sx: -halfD, sz: 0, qC: params.q1MicroC * 1e-6 },
    { sx: halfD, sz: 0, qC: params.q2MicroC * 1e-6 },
  ];

  const rCore = SOURCE_CORE_RADIUS_M;
  const rCore2 = rCore * rCore;
  const rCore3 = rCore2 * rCore;

  let v = 0;
  let ex = 0;
  let ez = 0;

  for (const c of charges) {
    const dx = x - c.sx;
    const dz = z - c.sz;
    const r2 = dx * dx + dz * dz;
    if (r2 >= rCore2) {
      const r = Math.sqrt(r2);
      v += (K_E * c.qC) / r;
      const f = (K_E * c.qC) / (r2 * r);
      ex += f * dx;
      ez += f * dz;
    } else {
      const u2 = r2 / rCore2;
      v += ((K_E * c.qC) / rCore) * (1.875 - 1.25 * u2 + 0.375 * u2 * u2);
      const f = ((K_E * c.qC) / rCore3) * (2.5 - 1.5 * u2);
      ex += f * dx;
      ez += f * dz;
    }
  }

  return { v, ex, ez };
}

export function createInitialPotentialState(
  params: ElectricPotentialParams,
): ElectricPotentialState {
  const { v } = evaluatePotentialAndField(params.startX, params.startZ, params);
  // (1 μC) * (1 kV) = (1e-6 C) * (1e3 V) = 1e-3 J = 1 mJ
  const u0MJ = params.testChargeMicroC * (v * 1e-3);
  return {
    t: 0,
    x: params.startX,
    z: params.startZ,
    vx: 0,
    vz: 0,
    eInitialMJ: u0MJ,
    trail: [[params.startX, params.startZ]],
  };
}

export function computePotentialDerived(
  state: ElectricPotentialState,
  params: ElectricPotentialParams,
): ElectricPotentialDerived {
  const { v, ex, ez } = evaluatePotentialAndField(state.x, state.z, params);
  const potentialKV = v * 1e-3;
  const q0C = params.testChargeMicroC * 1e-6;
  const fxN = q0C * ex;
  const fzN = q0C * ez;
  const speedSq = state.vx * state.vx + state.vz * state.vz;
  const kEnergyMJ = 0.5 * TEST_MASS_KG * speedSq * 1e3;
  const uEnergyMJ = q0C * v * 1e3;
  const eTotalMJ = kEnergyMJ + uEnergyMJ;
  const ref = Math.max(Math.abs(state.eInitialMJ), kEnergyMJ, 1.0);
  const energyDriftPercent = (Math.abs(eTotalMJ - state.eInitialMJ) / ref) * 100;

  return {
    potentialV: v,
    potentialKV,
    ex,
    ez,
    eMagKNC: Math.hypot(ex, ez) * 1e-3,
    fxN,
    fzN,
    kEnergyMJ,
    uEnergyMJ,
    eTotalMJ,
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

  const q0C = params.testChargeMicroC * 1e-6;
  const substeps = dt > 1 / 480 ? 2 : 1;
  const h = dt / substeps;
  let xNext = state.x;
  let zNext = state.z;
  let vxNext = state.vx;
  let vzNext = state.vz;

  for (let s = 0; s < substeps; s++) {
    [xNext, zNext, vxNext, vzNext] = rk4Step([xNext, zNext, vxNext, vzNext], h, ([x, z, vx, vz]) => {
      const { ex, ez } = evaluatePotentialAndField(x, z, params);
      const ax = (q0C * ex) / TEST_MASS_KG;
      const az = (q0C * ez) / TEST_MASS_KG;
      return [vx, vz, ax, az];
    });
  }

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
