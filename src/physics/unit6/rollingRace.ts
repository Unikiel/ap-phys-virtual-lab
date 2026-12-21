import { clamp, rk4Step } from '../integrators';

export type RollingBodyId = 'sphere' | 'cylinder' | 'hoop';

export interface RollingRaceParams {
  inclineDeg: number; // 8 .. 38 deg
  mass: number; // kg (0.5 .. 8)
  radius: number; // m (0.18 .. 0.42)
  gravity: number; // m/s^2
  rollingResistanceEnabled: boolean;
  muRolling: number; // 0.01 .. 0.12
  inspectedBody: RollingBodyId;
}

export interface RollingBodyState {
  s: number; // path distance along ramp + flat runout (m)
  v: number; // linear speed along path (m/s)
  eThermal: number; // dissipated thermal energy (J)
  finishTime: number | null; // time when crossing ramp bottom (s)
}

export interface RollingRaceState {
  t: number;
  sphere: RollingBodyState;
  cylinder: RollingBodyState;
  hoop: RollingBodyState;
}

export interface RollingBodyDerived {
  id: RollingBodyId;
  label: string;
  shapeFactor: number;
  inertia: number;
  accel: number;
  omega: number;
  spinAngle: number; // rad (negative Z for rolling right/down-right)
  staticFriction: number;
  height: number;
  kTrans: number;
  kRot: number;
  uGrav: number;
  eThermal: number;
  eTotal: number;
  eInitial: number;
  energyDriftPercent: number;
  rotationalFraction: number;
}

export interface RollingRaceDerived {
  sphere: RollingBodyDerived;
  cylinder: RollingBodyDerived;
  hoop: RollingBodyDerived;
  inspected: RollingBodyDerived;
}

export const RAMP_LENGTH = 5.4;
export const RUNOUT_LENGTH = 2.6;
export const MAX_PATH_S = RAMP_LENGTH + RUNOUT_LENGTH;

export const SHAPE_FACTORS: Record<RollingBodyId, number> = {
  sphere: 0.4, // 2/5
  cylinder: 0.5, // 1/2
  hoop: 1.0, // 1
};

export const BODY_LABELS: Record<RollingBodyId, string> = {
  sphere: 'Solid Sphere (2/5 MR²)',
  cylinder: 'Solid Cylinder (1/2 MR²)',
  hoop: 'Hollow Hoop (MR²)',
};

export const DEFAULT_ROLLING_RACE_PARAMS: RollingRaceParams = {
  inclineDeg: 22,
  mass: 2.0,
  radius: 0.28,
  gravity: 9.81,
  rollingResistanceEnabled: false,
  muRolling: 0.05,
  inspectedBody: 'hoop',
};

export function createInitialRollingRaceState(): RollingRaceState {
  const fresh = (): RollingBodyState => ({ s: 0, v: 0, eThermal: 0, finishTime: null });
  return { t: 0, sphere: fresh(), cylinder: fresh(), hoop: fresh() };
}

function bodyAccel(s: number, v: number, c: number, params: RollingRaceParams): number {
  const rad = (params.inclineDeg * Math.PI) / 180;
  const onRamp = s < RAMP_LENGTH;
  const gDrive = onRamp ? params.gravity * Math.sin(rad) : 0;
  const gNorm = onRamp ? params.gravity * Math.cos(rad) : params.gravity;
  const drag =
    params.rollingResistanceEnabled && (v > 1e-4 || gDrive > 0)
      ? params.muRolling * gNorm
      : 0;

  if (onRamp) {
    return Math.max(0, (gDrive - drag) / (1 + c));
  }
  // On flat runout: rolling resistance slows body to rest
  if (v <= 1e-4) return 0;
  return -drag / (1 + c);
}

function computeBodyDerived(
  id: RollingBodyId,
  body: RollingBodyState,
  params: RollingRaceParams,
): RollingBodyDerived {
  const c = SHAPE_FACTORS[id];
  const rad = (params.inclineDeg * Math.PI) / 180;
  const inertia = c * params.mass * params.radius * params.radius;
  const accel = bodyAccel(body.s, body.v, c, params);
  const onRamp = body.s < RAMP_LENGTH;
  const staticFriction = onRamp ? c * params.mass * accel : 0;
  const height = onRamp ? (RAMP_LENGTH - body.s) * Math.sin(rad) : 0;
  const kTrans = 0.5 * params.mass * body.v * body.v;
  const kRot = 0.5 * c * params.mass * body.v * body.v;
  const uGrav = params.mass * params.gravity * height;
  const eInitial = params.mass * params.gravity * RAMP_LENGTH * Math.sin(rad);
  const eTotal = kTrans + kRot + uGrav + body.eThermal;
  const energyDriftPercent =
    eInitial > 1e-5 ? (Math.abs(eTotal - eInitial) / eInitial) * 100 : 0;
  const kSum = kTrans + kRot;
  const rotationalFraction = kSum > 1e-6 ? kRot / kSum : c / (1 + c);

  return {
    id,
    label: BODY_LABELS[id],
    shapeFactor: c,
    inertia,
    accel,
    omega: body.v / params.radius,
    spinAngle: -body.s / params.radius,
    staticFriction,
    height,
    kTrans,
    kRot,
    uGrav,
    eThermal: body.eThermal,
    eTotal,
    eInitial,
    energyDriftPercent,
    rotationalFraction,
  };
}

export function computeRollingRaceDerived(
  state: RollingRaceState,
  params: RollingRaceParams,
): RollingRaceDerived {
  const sphere = computeBodyDerived('sphere', state.sphere, params);
  const cylinder = computeBodyDerived('cylinder', state.cylinder, params);
  const hoop = computeBodyDerived('hoop', state.hoop, params);
  const map: Record<RollingBodyId, RollingBodyDerived> = { sphere, cylinder, hoop };
  return {
    sphere,
    cylinder,
    hoop,
    inspected: map[params.inspectedBody],
  };
}

function stepSingleBody(
  body: RollingBodyState,
  c: number,
  params: RollingRaceParams,
  dt: number,
  tNext: number,
): RollingBodyState {
  if (body.s >= MAX_PATH_S) return body;

  const rad = (params.inclineDeg * Math.PI) / 180;
  const [sRaw, vRaw] = rk4Step([body.s, body.v], dt, ([s, v]) => [
    v,
    bodyAccel(s, v, c, params),
  ]);

  const sNext = clamp(sRaw, 0, MAX_PATH_S);
  const vNext = Math.max(0, vRaw);
  const ds = Math.max(0, sNext - body.s);

  let dThermal = 0;
  if (params.rollingResistanceEnabled && ds > 0) {
    const onRamp = body.s < RAMP_LENGTH;
    const gNorm = onRamp ? params.gravity * Math.cos(rad) : params.gravity;
    dThermal = params.muRolling * params.mass * gNorm * ds;
  }

  let finishTime = body.finishTime;
  if (finishTime === null && sNext >= RAMP_LENGTH) {
    finishTime = tNext;
  }

  return {
    s: sNext,
    v: sNext >= MAX_PATH_S ? 0 : vNext,
    eThermal: body.eThermal + dThermal,
    finishTime,
  };
}

export function stepRollingRace(
  state: RollingRaceState,
  params: RollingRaceParams,
  dt: number,
): RollingRaceState {
  const tNext = state.t + dt;
  return {
    t: tNext,
    sphere: stepSingleBody(state.sphere, SHAPE_FACTORS.sphere, params, dt, tNext),
    cylinder: stepSingleBody(state.cylinder, SHAPE_FACTORS.cylinder, params, dt, tNext),
    hoop: stepSingleBody(state.hoop, SHAPE_FACTORS.hoop, params, dt, tNext),
  };
}
