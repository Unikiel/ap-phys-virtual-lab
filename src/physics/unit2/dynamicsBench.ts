import { clamp, rk4Step } from '../integrators';

export type DynamicsBenchMode = 'classic-atwood' | 'atwood' | 'incline-spring';

export interface DynamicsBenchParams {
  mode: DynamicsBenchMode;
  m1: number; // kg (0.5 .. 10) left hanging mass (classic) / table mass (modified) / incline mass
  m2: number; // kg (0.5 .. 10) right hanging mass
  inclineDeg: number; // deg (5 .. 50) for incline-spring
  springK: number; // N/m (20 .. 300) for incline-spring
  gravity: number; // m/s^2
  frictionEnabled: boolean;
  muS: number; // static friction coeff (0 .. 0.8)
  muK: number; // kinetic friction coeff (0 .. 0.7)
  dampingEnabled: boolean;
}

export interface DynamicsBenchState {
  t: number;
  s: number; // displacement (m): positive = m2 descending, m1 rising (classic) or m1 sliding right (modified)
  v: number; // velocity (m/s)
}

export interface DynamicsBenchDerived {
  accel: number;
  tension: number;
  fNormal: number;
  fFriction: number;
  fSpring: number;
  fNet1: number;
  isStaticHeld: boolean;
  x1World: number;
  y1World: number;
  x2World: number;
  y2World: number;
  xCm: number;
  yCm: number;
  analyticalAccel: number;
  equilibriumStretch: number;
}

export const ATWOOD_TABLE_Y = 2.8;
export const ATWOOD_TABLE_RIGHT_X = 4.25;
export const ATWOOD_PULLEY_X = 4.68;
export const ATWOOD_PULLEY_R = 0.22;
export const ATWOOD_MAX_TRAVEL = 1.65;

export const CLASSIC_PULLEY_X = 2.5;
export const CLASSIC_PULLEY_Y = 4.1;
export const CLASSIC_PULLEY_R = 0.36;
export const CLASSIC_MID_Y = 2.25;
export const CLASSIC_MAX_TRAVEL = 1.25;

export const INCLINE_RAMP_LEN = 5.2;
export const INCLINE_MIN_S = -0.8;
export const INCLINE_MAX_S = 2.8;

export const DEFAULT_DYNAMICS_BENCH_PARAMS: DynamicsBenchParams = {
  mode: 'classic-atwood',
  m1: 2.0,
  m2: 3.0,
  inclineDeg: 30,
  springK: 80,
  gravity: 9.81,
  frictionEnabled: false,
  muS: 0.3,
  muK: 0.2,
  dampingEnabled: false,
};

export function createInitialDynamicsBenchState(): DynamicsBenchState {
  return { t: 0, s: 0, v: 0 };
}

function evaluateForces(s: number, v: number, p: DynamicsBenchParams) {
  const muK = Math.min(p.muK, p.muS);

  if (p.mode === 'classic-atwood') {
    const driving = (p.m2 - p.m1) * p.gravity;
    const damp = p.dampingEnabled ? -0.6 * v : 0;
    const totalM = p.m1 + p.m2;
    const isStaticHeld = Math.abs(driving) < 1e-6 && Math.abs(v) < 1e-6;
    const accel = isStaticHeld ? 0 : (driving + damp) / totalM;
    // Exact string tension: T = m1*(g + a) = m2*(g - a) = 2*m1*m2*g / (m1 + m2) when undamped
    const tension = p.m2 * (p.gravity - accel);
    return {
      accel,
      tension,
      fNormal: 0,
      fFriction: 0,
      fSpring: 0,
      fNet1: p.m1 * accel,
      isStaticHeld,
    };
  }

  if (p.mode === 'atwood') {
    const fN = p.m1 * p.gravity;
    const driving = p.m2 * p.gravity;
    const fSMax = p.frictionEnabled ? p.muS * fN : 0;
    const fKMag = p.frictionEnabled ? muK * fN : 0;
    const damp = p.dampingEnabled ? -0.4 * v : 0;

    let fFric = 0;
    let isStaticHeld = false;
    if (p.frictionEnabled && Math.abs(v) < 1e-3 && Math.abs(driving) <= fSMax) {
      fFric = -driving;
      isStaticHeld = true;
    } else if (p.frictionEnabled) {
      const sign = Math.abs(v) > 1e-3 ? Math.sign(v) : Math.sign(driving);
      fFric = -sign * fKMag;
    }

    const totalM = p.m1 + p.m2;
    const accel = isStaticHeld ? 0 : (driving + fFric + damp) / totalM;
    const tension = p.m2 * (p.gravity - accel);
    return {
      accel,
      tension,
      fNormal: fN,
      fFriction: fFric,
      fSpring: 0,
      fNet1: p.m1 * accel,
      isStaticHeld,
    };
  }

  // Spring-Loaded Incline
  const theta = (p.inclineDeg * Math.PI) / 180;
  const fGravPar = p.m1 * p.gravity * Math.sin(theta);
  const fN = p.m1 * p.gravity * Math.cos(theta);
  const fSpring = -p.springK * s;
  const driving = fGravPar + fSpring;
  const fSMax = p.frictionEnabled ? p.muS * fN : 0;
  const fKMag = p.frictionEnabled ? muK * fN : 0;
  const damp = p.dampingEnabled ? -1.4 * v : 0;

  let fFric = 0;
  let isStaticHeld = false;
  if (p.frictionEnabled && Math.abs(v) < 1e-3 && Math.abs(driving) <= fSMax) {
    fFric = -driving;
    isStaticHeld = true;
  } else if (p.frictionEnabled) {
    const sign = Math.abs(v) > 1e-3 ? Math.sign(v) : Math.sign(driving);
    fFric = -sign * fKMag;
  }

  const fNet = isStaticHeld ? 0 : driving + fFric + damp;
  return {
    accel: fNet / p.m1,
    tension: 0,
    fNormal: fN,
    fFriction: fFric,
    fSpring,
    fNet1: fNet,
    isStaticHeld,
  };
}

function applyEndStopForces(
  s: number,
  v: number,
  p: DynamicsBenchParams,
  f: ReturnType<typeof evaluateForces>,
) {
  if (p.mode === 'classic-atwood') {
    const atUpperStop =
      s >= CLASSIC_MAX_TRAVEL - 1e-9 && (v > 0 || (Math.abs(v) <= 1e-6 && f.accel > 0));
    const atLowerStop =
      s <= -CLASSIC_MAX_TRAVEL + 1e-9 && (v < 0 || (Math.abs(v) <= 1e-6 && f.accel < 0));
    if (atUpperStop || atLowerStop) {
      return {
        ...f,
        accel: 0,
        // Mass resting on the floor is supported by normal force; the suspended mass sets static tension
        tension: atUpperStop ? p.m1 * p.gravity : p.m2 * p.gravity,
        fNet1: 0,
        isStaticHeld: true,
        atStop: true as const,
        stopS: atUpperStop ? CLASSIC_MAX_TRAVEL : -CLASSIC_MAX_TRAVEL,
      };
    }
  } else if (p.mode === 'atwood') {
    const atMaxStop =
      s >= ATWOOD_MAX_TRAVEL - 1e-9 && (v > 0 || (Math.abs(v) <= 1e-6 && f.accel > 0));
    const atMinStop = s <= 1e-9 && (v < 0 || (Math.abs(v) <= 1e-6 && f.accel < 0));
    if (atMaxStop || atMinStop) {
      return {
        ...f,
        accel: 0,
        tension: p.m2 * p.gravity,
        fNet1: 0,
        isStaticHeld: true,
        atStop: true as const,
        stopS: atMaxStop ? ATWOOD_MAX_TRAVEL : 0,
      };
    }
  } else {
    const atUpperStop =
      s >= INCLINE_MAX_S - 1e-9 && (v > 0 || (Math.abs(v) <= 1e-6 && f.accel > 0));
    const atLowerStop =
      s <= INCLINE_MIN_S + 1e-9 && (v < 0 || (Math.abs(v) <= 1e-6 && f.accel < 0));
    if (atUpperStop || atLowerStop) {
      return {
        ...f,
        accel: 0,
        fNet1: 0,
        isStaticHeld: true,
        atStop: true as const,
        stopS: atUpperStop ? INCLINE_MAX_S : INCLINE_MIN_S,
      };
    }
  }
  return { ...f, atStop: false as const, stopS: s };
}

export function computeDynamicsBenchDerived(
  state: DynamicsBenchState,
  params: DynamicsBenchParams,
): DynamicsBenchDerived {
  const { atStop: _atStop, stopS: _stopS, ...f } = applyEndStopForces(
    state.s,
    state.v,
    params,
    evaluateForces(state.s, state.v, params),
  );
  const theta = (params.inclineDeg * Math.PI) / 180;
  const muK = Math.min(params.muK, params.muS);

  const analyticalAccel =
    params.mode === 'classic-atwood'
      ? ((params.m2 - params.m1) * params.gravity) / (params.m1 + params.m2)
      : params.mode === 'atwood'
        ? params.frictionEnabled
          ? Math.max(
              0,
              (params.m2 * params.gravity - muK * params.m1 * params.gravity) /
                (params.m1 + params.m2),
            )
          : (params.m2 * params.gravity) / (params.m1 + params.m2)
        : f.accel;

  const equilibriumStretch =
    (params.m1 * params.gravity * Math.sin(theta)) / Math.max(params.springK, 1e-3);

  if (params.mode === 'classic-atwood') {
    const x1World = CLASSIC_PULLEY_X - CLASSIC_PULLEY_R;
    const x2World = CLASSIC_PULLEY_X + CLASSIC_PULLEY_R;
    const y1World = CLASSIC_MID_Y + state.s;
    const y2World = CLASSIC_MID_Y - state.s;
    const totalM = params.m1 + params.m2;
    const xCm = (params.m1 * x1World + params.m2 * x2World) / totalM;
    const yCm = (params.m1 * y1World + params.m2 * y2World) / totalM;
    return {
      ...f,
      x1World,
      y1World,
      x2World,
      y2World,
      xCm,
      yCm,
      analyticalAccel,
      equilibriumStretch,
    };
  }

  if (params.mode === 'atwood') {
    const s1 = 0.34 + Math.cbrt(params.m1) * 0.09;
    const x1World = 1.45 + state.s;
    const y1World = ATWOOD_TABLE_Y + 0.07 + s1 * 0.5;
    const pulleyY = y1World - ATWOOD_PULLEY_R;
    const x2World = ATWOOD_PULLEY_X + ATWOOD_PULLEY_R;
    const y2World = Math.max(0.65, pulleyY - 0.55 - state.s);
    const totalM = params.m1 + params.m2;
    const xCm = (params.m1 * x1World + params.m2 * x2World) / totalM;
    const yCm = (params.m1 * y1World + params.m2 * y2World) / totalM;
    return {
      ...f,
      x1World,
      y1World,
      x2World,
      y2World,
      xCm,
      yCm,
      analyticalAccel,
      equilibriumStretch,
    };
  }

  const distFromTop = 1.4 + state.s;
  const topX = 0.6;
  const topY = 0.35 + INCLINE_RAMP_LEN * Math.sin(theta);
  const x1World = topX + distFromTop * Math.cos(theta);
  const y1World = topY - distFromTop * Math.sin(theta);
  return {
    ...f,
    x1World,
    y1World,
    x2World: x1World,
    y2World: y1World,
    xCm: x1World,
    yCm: y1World,
    analyticalAccel,
    equilibriumStretch,
  };
}

export function stepDynamicsBench(
  state: DynamicsBenchState,
  params: DynamicsBenchParams,
  dt: number,
): DynamicsBenchState {
  const stopCheck = applyEndStopForces(
    state.s,
    state.v,
    params,
    evaluateForces(state.s, state.v, params),
  );
  if (stopCheck.atStop) {
    return { t: state.t, s: stopCheck.stopS, v: 0 };
  }

  const [sNext, vNext] = rk4Step([state.s, state.v], dt, ([s, v]) => {
    const { accel } = evaluateForces(s, v, params);
    return [v, accel];
  });

  if (params.mode === 'classic-atwood') {
    const clampedS = clamp(sNext, -CLASSIC_MAX_TRAVEL, CLASSIC_MAX_TRAVEL);
    const hitStop =
      (clampedS >= CLASSIC_MAX_TRAVEL && vNext >= 0) ||
      (clampedS <= -CLASSIC_MAX_TRAVEL && vNext <= 0);
    return { t: state.t + dt, s: clampedS, v: hitStop ? 0 : vNext };
  }

  if (params.mode === 'atwood') {
    const clampedS = clamp(sNext, 0, ATWOOD_MAX_TRAVEL);
    const hitStop =
      (clampedS >= ATWOOD_MAX_TRAVEL && vNext >= 0) || (clampedS <= 0 && vNext <= 0);
    return { t: state.t + dt, s: clampedS, v: hitStop ? 0 : vNext };
  }

  const clampedS = clamp(sNext, INCLINE_MIN_S, INCLINE_MAX_S);
  const hitStop =
    (clampedS >= INCLINE_MAX_S && vNext >= 0) || (clampedS <= INCLINE_MIN_S && vNext <= 0);
  return { t: state.t + dt, s: clampedS, v: hitStop ? 0 : vNext };
}
