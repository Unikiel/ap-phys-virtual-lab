import { clamp, rk4Step } from '../integrators';

export interface BuoyancyTankParams {
  fluidDensity: number; // kg/m^3 (600 .. 2500)
  objectDensity: number; // kg/m^3 (200 .. 3000)
  blockVolume: number; // m^3 (0.06 .. 0.36)
  probeDepth: number; // m below fluid surface (0 .. 2.4)
  gravity: number; // m/s^2
  fluidDragEnabled: boolean;
}

export interface BuoyancyTankState {
  t: number;
  y: number; // world y of block center (m)
  vy: number; // m/s
}

export interface BuoyancyTankDerived {
  blockSide: number;
  blockMass: number;
  weight: number; // N
  submergedFraction: number; // 0 .. 1
  equilibriumFraction: number; // min(1, rho_obj / rho_f)
  displacedVolume: number; // m^3
  buoyantForce: number; // N
  normalForce: number; // N (on tank floor when sunken)
  netForce: number; // N
  isSinking: boolean;
  isOnFloor: boolean;
  pressureGaugeKPa: number; // rho * g * h / 1000
  pressureAbsKPa: number; // P0 + P_gauge
}

export const P_ATM_KPA = 101.325;
export const TANK_FLOOR_Y = 0.16;
export const FLUID_DEPTH = 2.4;
export const FLUID_SURFACE_Y = TANK_FLOOR_Y + FLUID_DEPTH; // 2.56 m

export const DEFAULT_BUOYANCY_PARAMS: BuoyancyTankParams = {
  fluidDensity: 1000, // fresh water
  objectDensity: 600, // wood block (60% submerged)
  blockVolume: 0.18,
  probeDepth: 1.0,
  gravity: 9.81,
  fluidDragEnabled: true,
};

export function createInitialBuoyancyState(params: BuoyancyTankParams): BuoyancyTankState {
  const side = Math.cbrt(params.blockVolume);
  // Start slightly above the waterline so student sees splash-in and equilibrium settling
  return {
    t: 0,
    y: FLUID_SURFACE_Y + side * 0.28,
    vy: 0,
  };
}

function submergedFracAt(y: number, side: number): number {
  const yBot = y - side / 2;
  const subDepth = clamp(FLUID_SURFACE_Y - yBot, 0, side);
  return subDepth / side;
}

export function computeBuoyancyDerived(
  state: BuoyancyTankState,
  params: BuoyancyTankParams,
): BuoyancyTankDerived {
  const blockSide = Math.cbrt(params.blockVolume);
  const blockMass = params.objectDensity * params.blockVolume;
  const weight = blockMass * params.gravity;
  const submergedFraction = submergedFracAt(state.y, blockSide);
  const equilibriumFraction = Math.min(1, params.objectDensity / params.fluidDensity);
  const displacedVolume = submergedFraction * params.blockVolume;
  const buoyantForce = params.fluidDensity * displacedVolume * params.gravity;

  const floorCenterY = TANK_FLOOR_Y + blockSide / 2;
  const isOnFloor = state.y <= floorCenterY + 1e-4;
  const normalForce = isOnFloor && weight > buoyantForce ? weight - buoyantForce : 0;
  const dragCoeff = params.fluidDragEnabled ? (0.4 + 3.8 * submergedFraction) * blockMass : 0;
  const fDrag = -dragCoeff * state.vy;
  const netForce = isOnFloor && weight > buoyantForce ? 0 : buoyantForce + normalForce - weight + fDrag;

  const pressureGaugeKPa = (params.fluidDensity * params.gravity * params.probeDepth) / 1000;
  const pressureAbsKPa = P_ATM_KPA + pressureGaugeKPa;

  return {
    blockSide,
    blockMass,
    weight,
    submergedFraction,
    equilibriumFraction,
    displacedVolume,
    buoyantForce,
    normalForce,
    netForce,
    isSinking: params.objectDensity > params.fluidDensity,
    isOnFloor,
    pressureGaugeKPa,
    pressureAbsKPa,
  };
}

export function stepBuoyancyTank(
  state: BuoyancyTankState,
  params: BuoyancyTankParams,
  dt: number,
): BuoyancyTankState {
  const side = Math.cbrt(params.blockVolume);
  const mass = params.objectDensity * params.blockVolume;
  const weight = mass * params.gravity;
  const floorCenterY = TANK_FLOOR_Y + side / 2;

  const [yRaw, vyRaw] = rk4Step([state.y, state.vy], dt, ([y, vy]) => {
    const fSub = submergedFracAt(y, side);
    const fb = params.fluidDensity * fSub * params.blockVolume * params.gravity;
    const drag = params.fluidDragEnabled ? -(0.4 + 3.8 * fSub) * mass * vy : 0;
    const accel = (fb - weight + drag) / mass;
    return [vy, accel];
  });

  if (yRaw <= floorCenterY) {
    return {
      t: state.t + dt,
      y: floorCenterY,
      vy: vyRaw < 0 ? 0 : vyRaw,
    };
  }

  return {
    t: state.t + dt,
    y: Math.min(yRaw, FLUID_SURFACE_Y + 1.4),
    vy: vyRaw,
  };
}
