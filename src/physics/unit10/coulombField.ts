export const K_COULOMB = 8.9875517923e9; // N·m^2/C^2

export interface CoulombFieldParams {
  q1MicroC: number; // -8 .. +8 uC
  q2MicroC: number; // -8 .. +8 uC
  separation: number; // m (1.2 .. 4.4)
  probeX: number; // m (-2.6 .. 2.6)
  probeZ: number; // m (-2.2 .. 2.2)
  probeChargeMicroC: number; // -4 .. +4 uC
  dielectricKappa: number; // 1.0 .. 5.0
}

export interface CoulombFieldDerived {
  x1: number;
  x2: number;
  exKNPerC: number;
  ezKNPerC: number;
  eMagKNPerC: number;
  fxN: number;
  fzN: number;
  fMagN: number;
  mutualForceN: number; // |F_12| between source charges
  potentialKV: number;
}

export const DEFAULT_COULOMB_PARAMS: CoulombFieldParams = {
  q1MicroC: 4.0,
  q2MicroC: -4.0,
  separation: 2.8,
  probeX: 0.0,
  probeZ: 1.2,
  probeChargeMicroC: 1.0,
  dielectricKappa: 1.0,
};

/** Exact electric field vector (N/C) in XZ plane at (x, z). */
export function evaluateElectricField(
  x: number,
  z: number,
  params: CoulombFieldParams,
): { ex: number; ez: number; potentialV: number } {
  const halfD = params.separation * 0.5;
  const sources = [
    { sx: -halfD, sz: 0, q: params.q1MicroC * 1e-6 },
    { sx: halfD, sz: 0, q: params.q2MicroC * 1e-6 },
  ];

  const kEff = K_COULOMB / Math.max(1, params.dielectricKappa);
  let ex = 0;
  let ez = 0;
  let potentialV = 0;

  for (const s of sources) {
    const dx = x - s.sx;
    const dz = z - s.sz;
    const r2 = Math.max(0.06, dx * dx + dz * dz);
    const r = Math.sqrt(r2);
    const eMag = (kEff * s.q) / r2;
    ex += eMag * (dx / r);
    ez += eMag * (dz / r);
    potentialV += (kEff * s.q) / r;
  }

  return { ex, ez, potentialV };
}

export function computeCoulombFieldDerived(params: CoulombFieldParams): CoulombFieldDerived {
  const halfD = params.separation * 0.5;
  const { ex, ez, potentialV } = evaluateElectricField(params.probeX, params.probeZ, params);
  const q0 = params.probeChargeMicroC * 1e-6;
  const fxN = q0 * ex;
  const fzN = q0 * ez;
  const kEff = K_COULOMB / Math.max(1, params.dielectricKappa);
  const mutualForceN =
    (kEff * Math.abs(params.q1MicroC * 1e-6 * params.q2MicroC * 1e-6)) /
    (params.separation * params.separation);

  return {
    x1: -halfD,
    x2: halfD,
    exKNPerC: ex / 1000,
    ezKNPerC: ez / 1000,
    eMagKNPerC: Math.hypot(ex, ez) / 1000,
    fxN,
    fzN,
    fMagN: Math.hypot(fxN, fzN),
    mutualForceN,
    potentialKV: potentialV / 1000,
  };
}
