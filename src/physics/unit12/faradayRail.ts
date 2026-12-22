export interface FaradayRailParams {
  magneticB: number; // T (0.2 to 2.5)
  bDirection: 1 | -1; // +1 = +y (up), -1 = -y (down)
  railWidthM: number; // m (0.6 to 2.4)
  resistanceOhm: number; // Ω (0.5 to 12.0)
  initialSpeedMS: number; // m/s (0.4 to 5.0)
  barMassKg: number; // kg (0.2 to 2.0)
  constantSpeed: boolean; // true = external push maintains v0; false = free-coast magnetic braking
}

export interface FaradayRailState {
  t: number;
  x: number; // bar position along rails [0.4, 3.8] m
  v: number; // bar velocity (m/s)
  heatJ: number; // cumulative Joule heating dissipated in resistor (J)
  workExtJ: number; // cumulative mechanical work done by external hand (J)
  initialKJ: number;
  reachedEnd: boolean;
}

export interface FaradayRailDerived {
  fluxWb: number; // Φ_B = B_signed * l * x
  emfV: number; // |ε| = |B| * l * v
  currentA: number; // I = |ε| / R
  brakingForceN: number; // F_B = I * l * |B| (opposes +v)
  externalForceN: number; // F_ext = F_B if constantSpeed else 0
  powerMechW: number; // P_mech = F_ext * v
  powerElecW: number; // P_elec = I^2 * R
  kineticEnergyJ: number;
  totalEnergyJ: number; // K + heatJ (in free-coast mode = initialKJ)
  energyDriftPct: number;
  brakingTauS: number; // τ_m = mR / (B^2 l^2)
  // Current flow polarity: +1 = CW from above (bar current +z), -1 = CCW (bar current -z)
  currentLoopDir: 1 | -1;
}

export const RAIL_X_START = 0.4;
export const RAIL_X_MAX = 3.8;

export const DEFAULT_FARADAY_PARAMS: FaradayRailParams = {
  magneticB: 1.0,
  bDirection: 1,
  railWidthM: 1.5,
  resistanceOhm: 3.0,
  initialSpeedMS: 2.0,
  barMassKg: 0.6,
  constantSpeed: true,
};

export function createInitialFaradayState(
  p: FaradayRailParams,
): FaradayRailState {
  const initialKJ = 0.5 * p.barMassKg * p.initialSpeedMS * p.initialSpeedMS;
  return {
    t: 0,
    x: RAIL_X_START,
    v: p.initialSpeedMS,
    heatJ: 0,
    workExtJ: 0,
    initialKJ,
    reachedEnd: false,
  };
}

export function stepFaradayRail(
  s: FaradayRailState,
  p: FaradayRailParams,
  dt: number,
): FaradayRailState {
  if (s.reachedEnd) return s;

  const bl = p.magneticB * p.railWidthM;
  const kDamp = (bl * bl) / p.resistanceOhm; // F_B = kDamp * v

  if (p.constantSpeed) {
    const v = p.initialSpeedMS;
    const nx = s.x + v * dt;
    const pElec = kDamp * v * v;
    const clampedX = Math.min(nx, RAIL_X_MAX);
    const actualDt = v > 1e-9 ? (clampedX - s.x) / v : dt;
    return {
      ...s,
      t: s.t + actualDt,
      x: clampedX,
      v,
      heatJ: s.heatJ + pElec * actualDt,
      workExtJ: s.workExtJ + pElec * actualDt,
      reachedEnd: nx >= RAIL_X_MAX,
    };
  }

  // Free-coast magnetic braking: dv/dt = -(kDamp / m) * v, dHeat/dt = kDamp * v^2
  const invTau = kDamp / p.barMassKg;
  const dvdt = (v: number) => -invTau * v;
  const dhdt = (v: number) => kDamp * v * v;

  const rk4FreeCoast = (h: number) => {
    const k1x = s.v;
    const k1v = dvdt(s.v);
    const k1h = dhdt(s.v);

    const v2 = s.v + 0.5 * h * k1v;
    const k2x = v2;
    const k2v = dvdt(v2);
    const k2h = dhdt(v2);

    const v3 = s.v + 0.5 * h * k2v;
    const k3x = v3;
    const k3v = dvdt(v3);
    const k3h = dhdt(v3);

    const v4 = s.v + h * k3v;
    const k4x = v4;
    const k4v = dvdt(v4);
    const k4h = dhdt(v4);

    return {
      nx: s.x + (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
      nv: Math.max(0, s.v + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v)),
      nh: s.heatJ + (h / 6) * (k1h + 2 * k2h + 2 * k3h + k4h),
    };
  };

  const full = rk4FreeCoast(dt);

  if (full.nx >= RAIL_X_MAX) {
    const remX = Math.max(0, RAIL_X_MAX - s.x);
    const ratio = s.v > 1e-9 ? (invTau * remX) / s.v : 1;
    const actualDt =
      invTau > 1e-9 && ratio < 1 - 1e-12
        ? Math.min(dt, Math.max(0, -Math.log(1 - ratio) / invTau))
        : Math.min(dt, Math.max(0, dt * (remX / Math.max(full.nx - s.x, 1e-12))));
    const hit = rk4FreeCoast(actualDt);
    return {
      ...s,
      t: s.t + actualDt,
      x: RAIL_X_MAX,
      v: hit.nv,
      heatJ: hit.nh,
      reachedEnd: true,
    };
  }

  return {
    ...s,
    t: s.t + dt,
    x: full.nx,
    v: full.nv,
    heatJ: full.nh,
    reachedEnd: false,
  };
}

export function computeFaradayDerived(
  s: FaradayRailState,
  p: FaradayRailParams,
): FaradayRailDerived {
  const bSigned = p.magneticB * p.bDirection;
  const fluxWb = bSigned * p.railWidthM * s.x;
  const emfV = p.magneticB * p.railWidthM * s.v;
  const currentA = emfV / p.resistanceOhm;
  const brakingForceN = currentA * p.railWidthM * p.magneticB;
  const externalForceN = p.constantSpeed ? brakingForceN : 0;
  const powerMechW = externalForceN * s.v;
  const powerElecW = currentA * currentA * p.resistanceOhm;
  const kineticEnergyJ = 0.5 * p.barMassKg * s.v * s.v;
  const totalEnergyJ = kineticEnergyJ + s.heatJ;

  const refEnergy = p.constantSpeed
    ? Math.max(s.workExtJ, 1e-6)
    : Math.max(s.initialKJ, 1e-6);
  const energyDriftPct = p.constantSpeed
    ? (Math.abs(s.workExtJ - s.heatJ) / refEnergy) * 100
    : (Math.abs(totalEnergyJ - s.initialKJ) / refEnergy) * 100;

  const bl = p.magneticB * p.railWidthM;
  const brakingTauS = (p.barMassKg * p.resistanceOhm) / Math.max(bl * bl, 1e-6);

  // Lenz's law: for v > 0 expanding loop with B = +y, induced B must oppose (+y -> -y),
  // which is clockwise viewed from +y (bar current +z => +1). Flipping B reverses loop (-1).
  const currentLoopDir: 1 | -1 = p.bDirection === 1 ? 1 : -1;

  return {
    fluxWb,
    emfV,
    currentA,
    brakingForceN,
    externalForceN,
    powerMechW,
    powerElecW,
    kineticEnergyJ,
    totalEnergyJ,
    energyDriftPct,
    brakingTauS,
    currentLoopDir,
  };
}
