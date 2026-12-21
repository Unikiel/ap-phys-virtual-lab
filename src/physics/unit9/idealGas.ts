import { clamp } from '../integrators';

export type GasProcessMode = 'isobaric' | 'isochoric' | 'isothermal' | 'adiabatic';

export interface IdealGasParams {
  processMode: GasProcessMode;
  moles: number; // n (0.5 .. 3.0 mol)
  initialTempK: number; // T0 (200 .. 600 K)
  initialVolumeL: number; // V0 (10 .. 40 L)
  /** Live process slider: volume ratio V/V0 (0.4 .. 2.2) for isobaric/isothermal/adiabatic, or temp ratio T/T0 for isochoric */
  progressRatio: number;
}

export interface GasParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

export interface IdealGasState {
  t: number;
  particles: GasParticle[];
}

export interface IdealGasDerived {
  p0KPa: number;
  pKPa: number;
  vL: number;
  tempK: number;
  vRmsNormalized: number; // proportional to sqrt(T) for visual speed
  deltaUKJ: number; // 1.5 n R (T - T0) in kJ
  workOnGasKJ: number; // W = -integral P dV in kJ
  heatQKJ: number; // Q = deltaU - W (First Law: deltaU = Q + W) in kJ
  firstLawResidualKJ: number; // |deltaU - (Q + W)|
  pvPath: { vL: number; pKPa: number }[];
}

export const R_GAS = 8.314462618; // J / (mol·K)
export const GAMMA_MONATOMIC = 5 / 3;
export const CHAMBER_RADIUS = 1.05;
export const CHAMBER_MAX_H = 3.0;

export const DEFAULT_IDEAL_GAS_PARAMS: IdealGasParams = {
  processMode: 'isobaric',
  moles: 1.0,
  initialTempK: 300,
  initialVolumeL: 20,
  progressRatio: 1.5,
};

function pistonHeightFromVolume(vL: number): number {
  // Maps 5 L .. 80 L smoothly onto 0.45 m .. 2.85 m
  return clamp(0.35 + (vL / 60) * 2.1, 0.42, CHAMBER_MAX_H - 0.12);
}

export function createInitialIdealGasState(params: IdealGasParams): IdealGasState {
  const derived = computeIdealGasDerived(params);
  const h = pistonHeightFromVolume(derived.vL);
  const count = 64;
  const particles: GasParticle[] = [];

  // Deterministic pseudo-random seed for repeatable, crisp studio layout
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const r = Math.sqrt(rand()) * (CHAMBER_RADIUS - 0.14);
    const ang = rand() * Math.PI * 2;
    const y = 0.12 + rand() * (h - 0.24);
    const phi = rand() * Math.PI * 2;
    const cosTh = 2 * rand() - 1;
    const sinTh = Math.sqrt(Math.max(0, 1 - cosTh * cosTh));
    const spd = 0.7 + rand() * 0.6;
    particles.push({
      x: r * Math.cos(ang),
      y,
      z: r * Math.sin(ang),
      vx: spd * sinTh * Math.cos(phi),
      vy: spd * cosTh,
      vz: spd * sinTh * Math.sin(phi),
    });
  }

  return { t: 0, particles };
}

export function computeIdealGasDerived(params: IdealGasParams): IdealGasDerived {
  const n = params.moles;
  const T0 = params.initialTempK;
  const V0m3 = params.initialVolumeL * 1e-3;
  const P0Pa = (n * R_GAS * T0) / V0m3;
  const p0KPa = P0Pa / 1000;
  const ratio = clamp(params.progressRatio, 0.4, 2.2);

  let Vm3 = V0m3;
  let PPa = P0Pa;
  let tempK = T0;
  let workOnGasJ = 0;

  if (params.processMode === 'isobaric') {
    Vm3 = V0m3 * ratio;
    PPa = P0Pa;
    tempK = T0 * ratio;
    workOnGasJ = -P0Pa * (Vm3 - V0m3);
  } else if (params.processMode === 'isochoric') {
    Vm3 = V0m3;
    tempK = T0 * ratio;
    PPa = P0Pa * ratio;
    workOnGasJ = 0;
  } else if (params.processMode === 'isothermal') {
    Vm3 = V0m3 * ratio;
    tempK = T0;
    PPa = P0Pa / ratio;
    workOnGasJ = -n * R_GAS * T0 * Math.log(ratio);
  } else {
    // Adiabatic monatomic: P V^(5/3) = const, T V^(2/3) = const, Q = 0 => W = deltaU
    Vm3 = V0m3 * ratio;
    PPa = P0Pa * Math.pow(ratio, -GAMMA_MONATOMIC);
    tempK = T0 * Math.pow(ratio, -(GAMMA_MONATOMIC - 1));
    workOnGasJ = 1.5 * n * R_GAS * (tempK - T0);
  }

  const deltaUJ = 1.5 * n * R_GAS * (tempK - T0);
  const heatQJ = params.processMode === 'adiabatic' ? 0 : deltaUJ - workOnGasJ;
  const firstLawResidualKJ = Math.abs(deltaUJ - (heatQJ + workOnGasJ)) / 1000;

  // Build exact analytical P-V curve from ratio = 1.0 to current ratio
  const pvPath: { vL: number; pKPa: number }[] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const rStep = 1.0 + (ratio - 1.0) * (i / steps);
    if (params.processMode === 'isobaric') {
      pvPath.push({ vL: params.initialVolumeL * rStep, pKPa: p0KPa });
    } else if (params.processMode === 'isochoric') {
      pvPath.push({ vL: params.initialVolumeL, pKPa: p0KPa * rStep });
    } else if (params.processMode === 'isothermal') {
      pvPath.push({ vL: params.initialVolumeL * rStep, pKPa: p0KPa / rStep });
    } else {
      pvPath.push({
        vL: params.initialVolumeL * rStep,
        pKPa: p0KPa * Math.pow(rStep, -GAMMA_MONATOMIC),
      });
    }
  }

  return {
    p0KPa,
    pKPa: PPa / 1000,
    vL: Vm3 * 1000,
    tempK,
    vRmsNormalized: Math.sqrt(tempK / 300),
    deltaUKJ: deltaUJ / 1000,
    workOnGasKJ: workOnGasJ / 1000,
    heatQKJ: heatQJ / 1000,
    firstLawResidualKJ,
    pvPath,
  };
}

export function getPistonY(vL: number): number {
  return pistonHeightFromVolume(vL);
}

export function stepIdealGas(
  state: IdealGasState,
  params: IdealGasParams,
  dt: number,
): IdealGasState {
  const d = computeIdealGasDerived(params);
  const pistonY = pistonHeightFromVolume(d.vL);
  const speedScale = 1.75 * d.vRmsNormalized;
  const maxR = CHAMBER_RADIUS - 0.1;
  const minY = 0.08;
  const maxY = pistonY - 0.08;

  const nextParticles = state.particles.map((pt) => {
    let x = pt.x + pt.vx * speedScale * dt;
    let y = pt.y + pt.vy * speedScale * dt;
    let z = pt.z + pt.vz * speedScale * dt;
    let vx = pt.vx;
    let vy = pt.vy;
    let vz = pt.vz;

    if (y < minY) {
      y = minY;
      vy = Math.abs(vy);
    } else if (y > maxY) {
      y = maxY;
      vy = -Math.abs(vy);
    }

    const r = Math.hypot(x, z);
    if (r > maxR) {
      const nx = x / r;
      const nz = z / r;
      x = nx * maxR;
      z = nz * maxR;
      const dot = vx * nx + vz * nz;
      if (dot > 0) {
        vx -= 2 * dot * nx;
        vz -= 2 * dot * nz;
      }
    }

    return { x, y, z, vx, vy, vz };
  });

  return { t: state.t + dt, particles: nextParticles };
}
