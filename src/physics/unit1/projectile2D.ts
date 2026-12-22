import { clamp, rk4Step } from '../integrators';

export type Projectile2DMode = 'projectile' | 'relative-frame';

export interface Projectile2DParams {
  mode: Projectile2DMode;
  launchSpeed: number; // m/s (2 .. 18)
  launchAngleDeg: number; // deg (0 .. 90)
  cartLaunchAngleDeg: number; // deg (15 .. 165, relative to moving cart; 90 = vertical)
  launchHeight: number; // m (0 .. 5)
  gravity: number; // m/s^2 (1.62 .. 20)
  mass: number; // kg
  cartVelocity: number; // m/s (-6 .. 6) for relative-frame mode
  observerFrame: 'ground' | 'cart';
  dragEnabled: boolean;
  dragCoeff: number; // kg/m
}

export interface Projectile2DState {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  cartX: number;
  maxY: number;
  landed: boolean;
}

export interface Projectile2DDerived {
  speed: number;
  relX: number;
  relVx: number;
  analyticalRange: number;
  analyticalMaxY: number;
  analyticalFlightTime: number;
  rangeDriftPercent: number;
  ax: number;
  ay: number;
}

export const DEFAULT_PROJECTILE_2D_PARAMS: Projectile2DParams = {
  mode: 'projectile',
  launchSpeed: 10.0,
  launchAngleDeg: 45,
  cartLaunchAngleDeg: 90,
  launchHeight: 0,
  gravity: 9.81,
  mass: 1.0,
  cartVelocity: 3.2,
  observerFrame: 'ground',
  dragEnabled: false,
  dragCoeff: 0.08,
};

export function createInitialProjectile2DState(params: Projectile2DParams): Projectile2DState {
  if (params.mode === 'relative-frame') {
    const cartRad = ((params.cartLaunchAngleDeg ?? 90) * Math.PI) / 180;
    const relVx = Math.abs(cartRad - Math.PI / 2) < 1e-9 ? 0 : params.launchSpeed * Math.cos(cartRad);
    const vy = params.launchSpeed * Math.sin(cartRad);
    return {
      t: 0,
      x: 0,
      y: 0.55,
      vx: params.cartVelocity + relVx,
      vy,
      cartX: 0,
      maxY: 0.55,
      landed: vy <= 0,
    };
  }
  const rad = (params.launchAngleDeg * Math.PI) / 180;
  const vx = Math.abs(rad - Math.PI / 2) < 1e-9 ? 0 : params.launchSpeed * Math.cos(rad);
  const vy = params.launchSpeed * Math.sin(rad);
  return {
    t: 0,
    x: 0,
    y: params.launchHeight,
    vx,
    vy,
    cartX: 0,
    maxY: params.launchHeight,
    landed: params.launchHeight <= 0 && vy <= 0,
  };
}

function computeAccel2D(vx: number, vy: number, params: Projectile2DParams): [number, number] {
  if (!params.dragEnabled) {
    return [0, -params.gravity];
  }
  const speed = Math.hypot(vx, vy);
  const k = params.dragCoeff / params.mass;
  return [-k * speed * vx, -params.gravity - k * speed * vy];
}

export function computeProjectile2DDerived(
  state: Projectile2DState,
  params: Projectile2DParams,
): Projectile2DDerived {
  const [ax, ay] = state.landed ? [0, 0] : computeAccel2D(state.vx, state.vy, params);
  const speed = Math.hypot(state.vx, state.vy);
  const relX = state.x - state.cartX;
  const relVx = state.vx - params.cartVelocity;

  const rad = (params.launchAngleDeg * Math.PI) / 180;
  const cartRad = ((params.cartLaunchAngleDeg ?? 90) * Math.PI) / 180;
  const relV0x = Math.abs(cartRad - Math.PI / 2) < 1e-9 ? 0 : params.launchSpeed * Math.cos(cartRad);
  const projV0x = Math.abs(rad - Math.PI / 2) < 1e-9 ? 0 : params.launchSpeed * Math.cos(rad);
  const v0x = params.mode === 'relative-frame' ? params.cartVelocity + relV0x : projV0x;
  const v0y =
    params.mode === 'relative-frame'
      ? params.launchSpeed * Math.sin(cartRad)
      : params.launchSpeed * Math.sin(rad);
  const y0 = params.mode === 'relative-frame' ? 0.55 : params.launchHeight;
  const floorY = params.mode === 'relative-frame' ? 0.55 : 0;

  const disc = Math.max(0, v0y * v0y + 2 * params.gravity * (y0 - floorY));
  const analyticalFlightTime = (v0y + Math.sqrt(disc)) / params.gravity;
  const analyticalRange = v0x * analyticalFlightTime;
  const analyticalMaxY = y0 + (v0y > 0 ? (v0y * v0y) / (2 * params.gravity) : 0);

  const rangeDriftPercent =
    !params.dragEnabled && state.landed && Math.abs(analyticalRange) > 0.1
      ? (Math.abs(state.x - analyticalRange) / Math.abs(analyticalRange)) * 100
      : 0;

  return {
    speed,
    relX,
    relVx,
    analyticalRange,
    analyticalMaxY,
    analyticalFlightTime,
    rangeDriftPercent,
    ax,
    ay,
  };
}

export function stepProjectile2D(
  state: Projectile2DState,
  params: Projectile2DParams,
  dt: number,
): Projectile2DState {
  if (state.landed) return state;

  const floorY = params.mode === 'relative-frame' ? 0.55 : 0;
  if (state.y <= floorY && state.vy <= 0) {
    return {
      ...state,
      y: floorY,
      landed: true,
    };
  }

  const [xNext, yNext, vxNext, vyNext] = rk4Step(
    [state.x, state.y, state.vx, state.vy],
    dt,
    ([, , vx, vy]) => {
      const [ax, ay] = computeAccel2D(vx, vy, params);
      return [vx, vy, ax, ay];
    },
  );

  const cartXNext = state.cartX + params.cartVelocity * dt;

  if (yNext <= floorY && (state.y > floorY || vyNext <= 0)) {
    // Linearly interpolate exact floor crossing within this substep for high precision
    const frac = clamp((state.y - floorY) / Math.max(state.y - yNext, 1e-9), 0, 1);
    const dtHit = dt * frac;
    return {
      t: state.t + dtHit,
      x: state.x + (xNext - state.x) * frac,
      y: floorY,
      vx: state.vx + (vxNext - state.vx) * frac,
      vy: state.vy + (vyNext - state.vy) * frac,
      cartX: state.cartX + params.cartVelocity * dtHit,
      maxY: Math.max(state.maxY, yNext),
      landed: true,
    };
  }

  return {
    t: state.t + dt,
    x: xNext,
    y: yNext,
    vx: vxNext,
    vy: vyNext,
    cartX: cartXNext,
    maxY: Math.max(state.maxY, yNext),
    landed: false,
  };
}
