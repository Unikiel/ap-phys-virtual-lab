export type CollisionMode = '1d-collision' | '2d-glancing';

export interface CollisionTableParams {
  mode: CollisionMode;
  m1: number; // kg (0.5 .. 8)
  m2: number; // kg (0.5 .. 8)
  v1x0: number; // m/s (-8 .. 8)
  v2x0: number; // m/s (-8 .. 8)
  impactOffsetZ: number; // m (-0.55 .. 0.55) for 2D glancing
  restitution: number; // e in [0, 1]
  frictionEnabled: boolean;
  muK: number;
}

export interface CollisionTableState {
  t: number;
  x1: number;
  z1: number;
  vx1: number;
  vz1: number;
  x2: number;
  z2: number;
  vx2: number;
  vz2: number;
  collided: boolean;
  reachedEdge: boolean;
  pxInitial: number;
  pzInitial: number;
  kInitial: number;
}

export interface CollisionTableDerived {
  p1x: number;
  p1z: number;
  p2x: number;
  p2z: number;
  pTotX: number;
  pTotZ: number;
  k1: number;
  k2: number;
  kTot: number;
  kLostPercent: number;
  xCm: number;
  zCm: number;
  vxCm: number;
  vzCm: number;
  momentumDriftPercent: number;
  r1: number;
  r2: number;
}

export const DEFAULT_COLLISION_PARAMS: CollisionTableParams = {
  mode: '1d-collision',
  m1: 2.0,
  m2: 2.0,
  v1x0: 4.0,
  v2x0: 0,
  impactOffsetZ: 0.35,
  restitution: 1.0,
  frictionEnabled: false,
  muK: 0.08,
};

export function puckRadius(mass: number): number {
  return 0.24 + Math.cbrt(mass) * 0.08;
}

export function createInitialCollisionState(params: CollisionTableParams): CollisionTableState {
  const z1 = params.mode === '2d-glancing' ? params.impactOffsetZ : 0;
  const px0 = params.m1 * params.v1x0 + params.m2 * params.v2x0;
  const k0 = 0.5 * params.m1 * params.v1x0 * params.v1x0 + 0.5 * params.m2 * params.v2x0 * params.v2x0;

  return {
    t: 0,
    x1: -2.2,
    z1,
    vx1: params.v1x0,
    vz1: 0,
    x2: 1.0,
    z2: 0,
    vx2: params.v2x0,
    vz2: 0,
    collided: false,
    reachedEdge: false,
    pxInitial: px0,
    pzInitial: 0,
    kInitial: k0,
  };
}

export function computeCollisionDerived(
  state: CollisionTableState,
  params: CollisionTableParams,
): CollisionTableDerived {
  const p1x = params.m1 * state.vx1;
  const p1z = params.m1 * state.vz1;
  const p2x = params.m2 * state.vx2;
  const p2z = params.m2 * state.vz2;
  const pTotX = p1x + p2x;
  const pTotZ = p1z + p2z;

  const k1 = 0.5 * params.m1 * (state.vx1 * state.vx1 + state.vz1 * state.vz1);
  const k2 = 0.5 * params.m2 * (state.vx2 * state.vx2 + state.vz2 * state.vz2);
  const kTot = k1 + k2;
  const kLostPercent =
    state.kInitial > 1e-5 ? Math.max(0, ((state.kInitial - kTot) / state.kInitial) * 100) : 0;

  const totalM = params.m1 + params.m2;
  const xCm = (params.m1 * state.x1 + params.m2 * state.x2) / totalM;
  const zCm = (params.m1 * state.z1 + params.m2 * state.z2) / totalM;
  const vxCm = pTotX / totalM;
  const vzCm = pTotZ / totalM;

  const pRef = Math.max(Math.hypot(state.pxInitial, state.pzInitial), 1e-4);
  const pErr = Math.hypot(pTotX - state.pxInitial, pTotZ - state.pzInitial);
  const momentumDriftPercent = params.frictionEnabled ? 0 : (pErr / pRef) * 100;

  return {
    p1x,
    p1z,
    p2x,
    p2z,
    pTotX,
    pTotZ,
    k1,
    k2,
    kTot,
    kLostPercent,
    xCm,
    zCm,
    vxCm,
    vzCm,
    momentumDriftPercent,
    r1: puckRadius(params.m1),
    r2: puckRadius(params.m2),
  };
}

export function stepCollisionTable(
  state: CollisionTableState,
  params: CollisionTableParams,
  dt: number,
): CollisionTableState {
  if (state.reachedEdge) return state;

  let { x1, z1, vx1, vz1, x2, z2, vx2, vz2, collided } = state;

  // Apply optional kinetic table friction
  if (params.frictionEnabled) {
    const decel = params.muK * 9.81 * dt;
    const dampVel = (vx: number, vz: number): [number, number] => {
      const sp = Math.hypot(vx, vz);
      if (sp <= decel) return [0, 0];
      const f = (sp - decel) / sp;
      return [vx * f, vz * f];
    };
    [vx1, vz1] = dampVel(vx1, vz1);
    [vx2, vz2] = dampVel(vx2, vz2);
  }

  x1 += vx1 * dt;
  z1 += vz1 * dt;
  x2 += vx2 * dt;
  z2 += vz2 * dt;

  // Exact analytical impulse resolution on contact (conserves p to machine precision!)
  const rSum = puckRadius(params.m1) + puckRadius(params.m2);
  const dx = x2 - x1;
  const dz = params.mode === '1d-collision' ? 0 : z2 - z1;
  const dist = Math.hypot(dx, dz);

  if (dist < rSum && dist > 1e-6) {
    const nx = dx / dist;
    const nz = dz / dist;
    const rvx = vx2 - vx1;
    const rvz = vz2 - vz1;
    const velAlongNormal = rvx * nx + rvz * nz;

    if (velAlongNormal < 0) {
      const e = params.restitution;
      const invM1 = 1 / params.m1;
      const invM2 = 1 / params.m2;
      const j = (-(1 + e) * velAlongNormal) / (invM1 + invM2);

      vx1 -= j * invM1 * nx;
      vz1 -= j * invM1 * nz;
      vx2 += j * invM2 * nx;
      vz2 += j * invM2 * nz;
      collided = true;
    }

    // Separate slight geometric overlap proportional to inverse mass (preserves CM position!)
    const overlap = rSum - dist;
    const totalM = params.m1 + params.m2;
    x1 -= nx * overlap * (params.m2 / totalM);
    z1 -= nz * overlap * (params.m2 / totalM);
    x2 += nx * overlap * (params.m1 / totalM);
    z2 += nz * overlap * (params.m1 / totalM);
  }

  // Freeze cleanly when either puck reaches a table boundary so closed-system p and K remain intact
  const boundX = 5.5;
  const boundZ = 3.0;
  const reachedEdge =
    Math.abs(x1) >= boundX ||
    Math.abs(x2) >= boundX ||
    Math.abs(z1) >= boundZ ||
    Math.abs(z2) >= boundZ;

  if (reachedEdge) {
    x1 = Math.max(-boundX, Math.min(boundX, x1));
    x2 = Math.max(-boundX, Math.min(boundX, x2));
    z1 = Math.max(-boundZ, Math.min(boundZ, z1));
    z2 = Math.max(-boundZ, Math.min(boundZ, z2));
  }

  return {
    ...state,
    t: state.t + dt,
    x1,
    z1,
    vx1,
    vz1,
    x2,
    z2,
    vx2,
    vz2,
    collided,
    reachedEdge,
  };
}
