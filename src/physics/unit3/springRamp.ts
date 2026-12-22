import { clamp, rk4Step } from '../integrators';

export type SpringRampMode = 'spring-ramp' | 'potential-well' | 'gravity-well';

export interface SpringRampParams {
  mode: SpringRampMode;
  mass: number; // kg (0.5 - 10)
  springK: number; // N/m (20 - 400)
  compression: number; // m (0.10 - 1.20)
  rampAngleDeg: number; // deg (5 - 45)
  gravity: number; // m/s^2 (1.6 - 15)
  frictionEnabled: boolean;
  muK: number; // 0 - 0.50
  dragEnabled: boolean;
  dragCoeff: number; // kg/m (0 - 0.60)
  initialSpeed: number; // m/s (for potential-well & gravity-well)
}

export interface SpringRampState {
  t: number;
  /** Mode-specific primary coordinate: arc-length s (spring-ramp), horizontal x (potential-well), radius r (gravity-well) */
  q: number;
  /** Speed along track (spring-ramp, potential-well) or radial velocity dr/dt (gravity-well) */
  v: number;
  /** Cumulative dissipated thermal energy (J) */
  eThermal: number;
  /** Reference initial total energy for conservation drift calculation */
  eInitial: number;
  /** Peak height / radius reached during run */
  peakY: number;
}

export interface SpringRampDerived {
  xWorld: number;
  yWorld: number;
  slopeRad: number;
  springCompression: number;
  kEnergy: number;
  uGrav: number;
  uSpring: number;
  eMech: number;
  eTotalWithThermal: number;
  driftPercent: number;
  fSpring: number;
  fGravParallel: number;
  fFriction: number;
  fDrag: number;
  fNetParallel: number;
  fNormal: number;
  accel: number;
  escapeSpeed: number;
}

export const SPRING_EQ_S = 1.4; // Relaxed tip of helical spring at s = 1.40 m
export const CURVE_START_S = 1.45; // Start of smooth C1 bend onto incline
export const CURVE_LEN_S = 0.25; // Length of C1 circular transition
export const TRACK_MAX_S = 14.0;
export const GRAVITY_GM = 40.0; // Scaled laboratory planetary GM (m^3/s^2)
export const PLANET_RADIUS = 1.0; // m
export const GRAVITY_LAUNCH_R = 1.4; // m

export const DEFAULT_SPRING_RAMP_PARAMS: SpringRampParams = {
  mode: 'spring-ramp',
  mass: 2.0,
  springK: 160,
  compression: 0.6,
  rampAngleDeg: 25,
  gravity: 9.81,
  frictionEnabled: false,
  muK: 0.18,
  dragEnabled: false,
  dragCoeff: 0.12,
  initialSpeed: 6.2,
};

/**
 * Exact C1 geometry for the spring-ramp track so dy/ds = sin(alpha(s)) everywhere.
 */
export function evaluateRampGeometry(
  s: number,
  rampAngleDeg: number,
): { x: number; y: number; alpha: number } {
  const theta = (rampAngleDeg * Math.PI) / 180;
  const sClamped = Math.max(0, s);
  const sEndCurve = CURVE_START_S + CURVE_LEN_S;

  if (sClamped <= CURVE_START_S) {
    return { x: sClamped, y: 0, alpha: 0 };
  }

  if (sClamped < sEndCurve) {
    const u = sClamped - CURVE_START_S;
    const alpha = (theta * u) / CURVE_LEN_S;
    if (theta < 1e-6) {
      return { x: sClamped, y: 0, alpha: 0 };
    }
    const radius = CURVE_LEN_S / theta;
    const x = CURVE_START_S + radius * Math.sin(alpha);
    const y = radius * (1 - Math.cos(alpha));
    return { x, y, alpha };
  }

  const radius = theta < 1e-6 ? 0 : CURVE_LEN_S / theta;
  const xCurveEnd = theta < 1e-6 ? sEndCurve : CURVE_START_S + radius * Math.sin(theta);
  const yCurveEnd = theta < 1e-6 ? 0 : radius * (1 - Math.cos(theta));
  const ds = sClamped - sEndCurve;
  return {
    x: xCurveEnd + ds * Math.cos(theta),
    y: yCurveEnd + ds * Math.sin(theta),
    alpha: theta,
  };
}

/**
 * Double-well smooth coaster profile y(x) >= 0 with twin valleys at x = ±2.121 m and central hill at x = 0.
 * Returns exact y, y', and y'' for exact curvature-corrected normal force F_n = mg cos(α) + m κ v².
 */
export function evaluatePotentialWell(x: number): { y: number; dyDx: number; d2yDx2: number } {
  const y = 0.08 * x * x * x * x - 0.72 * x * x + 1.62;
  const dyDx = 0.32 * x * x * x - 1.44 * x;
  const d2yDx2 = 0.96 * x * x - 1.44;
  return { y, dyDx, d2yDx2 };
}

export function createInitialSpringRampState(params: SpringRampParams): SpringRampState {
  let q = 0;
  let v = 0;
  if (params.mode === 'spring-ramp') {
    q = Math.max(0.15, SPRING_EQ_S - params.compression);
    v = 0;
  } else if (params.mode === 'potential-well') {
    q = -3.1;
    v = params.initialSpeed;
  } else {
    q = GRAVITY_LAUNCH_R;
    v = params.initialSpeed;
  }

  const baseState: SpringRampState = {
    t: 0,
    q,
    v,
    eThermal: 0,
    eInitial: 0,
    peakY: 0,
  };
  const derived = computeSpringRampDerived(baseState, params);
  return {
    ...baseState,
    eInitial: derived.eMech,
    peakY: derived.yWorld,
  };
}

export function computeSpringRampDerived(
  state: SpringRampState,
  params: SpringRampParams,
): SpringRampDerived {
  const { mass, springK, rampAngleDeg, gravity, frictionEnabled, muK, dragEnabled, dragCoeff } =
    params;
  const escapeSpeed = Math.sqrt((2 * GRAVITY_GM) / GRAVITY_LAUNCH_R);

  if (params.mode === 'spring-ramp') {
    const geom = evaluateRampGeometry(state.q, rampAngleDeg);
    const springCompression = Math.max(0, SPRING_EQ_S - state.q);
    const fSpring = springK * springCompression;
    const fGravParallel = -mass * gravity * Math.sin(geom.alpha);
    const fNormal = mass * gravity * Math.cos(geom.alpha);

    const vSign = Math.abs(state.v) > 1e-4 ? Math.sign(state.v) : 0;
    const fFriction = frictionEnabled && vSign !== 0 ? -vSign * muK * fNormal : 0;
    const fDrag = dragEnabled ? -dragCoeff * state.v * Math.abs(state.v) : 0;

    let fNetParallel = fSpring + fGravParallel + fFriction + fDrag;
    // Static hold when nearly stationary on ramp with friction
    if (frictionEnabled && vSign === 0) {
      const driving = fSpring + fGravParallel;
      const maxStatic = muK * fNormal;
      if (Math.abs(driving) <= maxStatic) {
        fNetParallel = 0;
      } else {
        fNetParallel = driving - Math.sign(driving) * maxStatic;
      }
    }

    const kEnergy = 0.5 * mass * state.v * state.v;
    const uGrav = mass * gravity * geom.y;
    const uSpring = 0.5 * springK * springCompression * springCompression;
    const eMech = kEnergy + uGrav + uSpring;
    const eTotalWithThermal = eMech + state.eThermal;
    const refDenom = Math.max(Math.abs(state.eInitial), 1e-6);
    const driftPercent =
      frictionEnabled || dragEnabled
        ? (Math.abs(eTotalWithThermal - state.eInitial) / refDenom) * 100
        : (Math.abs(eMech - state.eInitial) / refDenom) * 100;

    return {
      xWorld: geom.x,
      yWorld: geom.y,
      slopeRad: geom.alpha,
      springCompression,
      kEnergy,
      uGrav,
      uSpring,
      eMech,
      eTotalWithThermal,
      driftPercent,
      fSpring,
      fGravParallel,
      fFriction,
      fDrag,
      fNetParallel,
      fNormal,
      accel: fNetParallel / mass,
      escapeSpeed,
    };
  }

  if (params.mode === 'potential-well') {
    const { y, dyDx, d2yDx2 } = evaluatePotentialWell(state.q);
    const slopeRad = Math.atan(dyDx);
    const sinA = Math.sin(slopeRad);
    const cosA = Math.cos(slopeRad);
    // Exact signed curvature κ = y'' / (1 + y'^2)^(3/2) -> normal force F_n = mg cos(α) + m κ v²
    const kappa = d2yDx2 / Math.pow(1 + dyDx * dyDx, 1.5);
    const fGravParallel = -mass * gravity * sinA;
    const fNormal = mass * gravity * cosA + mass * kappa * state.v * state.v;
    const vSign = Math.abs(state.v) > 1e-4 ? Math.sign(state.v) : 0;
    const fFriction = frictionEnabled && vSign !== 0 ? -vSign * muK * Math.abs(fNormal) : 0;
    const fDrag = dragEnabled ? -dragCoeff * state.v * Math.abs(state.v) : 0;
    const fNetParallel = fGravParallel + fFriction + fDrag;

    const kEnergy = 0.5 * mass * state.v * state.v;
    const uGrav = mass * gravity * y;
    const eMech = kEnergy + uGrav;
    const eTotalWithThermal = eMech + state.eThermal;
    const refDenom = Math.max(Math.abs(state.eInitial), 1e-6);
    const driftPercent =
      frictionEnabled || dragEnabled
        ? (Math.abs(eTotalWithThermal - state.eInitial) / refDenom) * 100
        : (Math.abs(eMech - state.eInitial) / refDenom) * 100;

    return {
      xWorld: state.q,
      yWorld: y,
      slopeRad,
      springCompression: 0,
      kEnergy,
      uGrav,
      uSpring: 0,
      eMech,
      eTotalWithThermal,
      driftPercent,
      fSpring: 0,
      fGravParallel,
      fFriction,
      fDrag,
      fNetParallel,
      fNormal,
      accel: fNetParallel / mass,
      escapeSpeed,
    };
  }

  // Gravity Well mode: U_g = -GMm / r
  const r = Math.max(PLANET_RADIUS, state.q);
  const fGravParallel = -(GRAVITY_GM * mass) / (r * r);
  const fDrag = dragEnabled ? -dragCoeff * state.v * Math.abs(state.v) * Math.exp(-(r - PLANET_RADIUS)) : 0;
  const fNetParallel = fGravParallel + fDrag;

  const kEnergy = 0.5 * mass * state.v * state.v;
  const uGrav = -(GRAVITY_GM * mass) / r;
  const eMech = kEnergy + uGrav;
  const eTotalWithThermal = eMech + state.eThermal;
  const refDenom = Math.max(Math.abs(state.eInitial), 1e-6);
  const driftPercent = dragEnabled
    ? (Math.abs(eTotalWithThermal - state.eInitial) / refDenom) * 100
    : (Math.abs(eMech - state.eInitial) / refDenom) * 100;

  return {
    xWorld: 0,
    yWorld: r,
    slopeRad: Math.PI / 2,
    springCompression: 0,
    kEnergy,
    uGrav,
    uSpring: 0,
    eMech,
    eTotalWithThermal,
    driftPercent,
    fSpring: 0,
    fGravParallel,
    fFriction: 0,
    fDrag,
    fNetParallel,
    fNormal: 0,
    accel: fNetParallel / mass,
    escapeSpeed,
  };
}

export function stepSpringRamp(
  state: SpringRampState,
  params: SpringRampParams,
  dt: number,
): SpringRampState {
  const { mass, springK, rampAngleDeg, gravity, frictionEnabled, muK, dragEnabled, dragCoeff } =
    params;

  if (params.mode === 'spring-ramp') {
    const [qNext, vNext, eThNext] = rk4Step([state.q, state.v, state.eThermal], dt, ([q, v]) => {
      const geom = evaluateRampGeometry(q, rampAngleDeg);
      const comp = Math.max(0, SPRING_EQ_S - q);
      const fSpring = springK * comp;
      const fGrav = -mass * gravity * Math.sin(geom.alpha);
      const fN = mass * gravity * Math.cos(geom.alpha);
      const vSign = Math.abs(v) > 1e-4 ? Math.sign(v) : 0;
      const fFric = frictionEnabled && vSign !== 0 ? -vSign * muK * fN : 0;
      const fDrag = dragEnabled ? -dragCoeff * v * Math.abs(v) : 0;

      let fNet = fSpring + fGrav + fFric + fDrag;
      if (frictionEnabled && vSign === 0) {
        const driving = fSpring + fGrav;
        if (Math.abs(driving) <= muK * fN) {
          fNet = 0;
        } else {
          fNet = driving - Math.sign(driving) * muK * fN;
        }
      }
      const pDiss = Math.abs((fFric + fDrag) * v);
      return [v, fNet / mass, pDiss];
    });

    let qClamped = clamp(qNext, 0.08, TRACK_MAX_S);
    let vClamped = vNext;
    // Elastic wall stop at s = 0.08 m (prevents compressing past spring backstop)
    if (qNext <= 0.08 && vNext < 0) {
      qClamped = 0.08;
      vClamped = -vNext;
    }
    // Snap tiny velocity under friction to zero to prevent micro-chatter
    if (frictionEnabled && Math.sign(state.v) !== 0 && Math.sign(vClamped) !== Math.sign(state.v)) {
      const geom = evaluateRampGeometry(qClamped, rampAngleDeg);
      const comp = Math.max(0, SPRING_EQ_S - qClamped);
      const driving = springK * comp - mass * gravity * Math.sin(geom.alpha);
      if (Math.abs(driving) <= muK * mass * gravity * Math.cos(geom.alpha)) {
        vClamped = 0;
      }
    }

    const yNow = evaluateRampGeometry(qClamped, rampAngleDeg).y;
    return {
      t: state.t + dt,
      q: qClamped,
      v: vClamped,
      eThermal: eThNext,
      eInitial: state.eInitial,
      peakY: Math.max(state.peakY, yNow),
    };
  }

  if (params.mode === 'potential-well') {
    const [xNext, vsNext, eThNext] = rk4Step([state.q, state.v, state.eThermal], dt, ([x, vs]) => {
      const { dyDx, d2yDx2 } = evaluatePotentialWell(x);
      const invHyp = 1 / Math.sqrt(1 + dyDx * dyDx);
      const sinA = dyDx * invHyp;
      const cosA = invHyp;
      const kappa = d2yDx2 * invHyp * invHyp * invHyp;
      const fGrav = -mass * gravity * sinA;
      const fN = Math.abs(mass * gravity * cosA + mass * kappa * vs * vs);
      const vSign = Math.abs(vs) > 1e-4 ? Math.sign(vs) : 0;
      const fFric = frictionEnabled && vSign !== 0 ? -vSign * muK * fN : 0;
      const fDrag = dragEnabled ? -dragCoeff * vs * Math.abs(vs) : 0;
      const fNet = fGrav + fFric + fDrag;
      const pDiss = Math.abs((fFric + fDrag) * vs);
      return [vs * cosA, fNet / mass, pDiss];
    });

    let xClamped = clamp(xNext, -3.55, 3.55);
    let vsFinal = vsNext;
    if ((xNext >= 3.55 && vsNext > 0) || (xNext <= -3.55 && vsNext < 0)) {
      xClamped = xNext >= 3.55 ? 3.55 : -3.55;
      if (!frictionEnabled && !dragEnabled) {
        // Elastic reflection preserving exact conservative mechanical energy at ±3.55 m
        const yWall = evaluatePotentialWell(xClamped).y;
        const kWall = Math.max(0, state.eInitial - mass * gravity * yWall);
        const speedWall = Math.sqrt((2 * kWall) / mass);
        vsFinal = xClamped > 0 ? -speedWall : speedWall;
      } else {
        vsFinal = -vsNext;
      }
    }

    const yNow = evaluatePotentialWell(xClamped).y;
    return {
      t: state.t + dt,
      q: xClamped,
      v: vsFinal,
      eThermal: eThNext,
      eInitial: state.eInitial,
      peakY: Math.max(state.peakY, yNow),
    };
  }

  // Gravity Well mode: freeze cleanly once escaping probe reaches outer boundary r = 28.0 m
  if (state.q >= 28.0 && state.v >= 0) {
    return state;
  }

  const [rNext, vrNext, eThNext] = rk4Step([state.q, state.v, state.eThermal], dt, ([r, vr]) => {
    const rSafe = Math.max(PLANET_RADIUS, r);
    const fGrav = -(GRAVITY_GM * mass) / (rSafe * rSafe);
    const fDrag = dragEnabled ? -dragCoeff * vr * Math.abs(vr) * Math.exp(-(rSafe - PLANET_RADIUS)) : 0;
    const pDiss = Math.abs(fDrag * vr);
    return [vr, (fGrav + fDrag) / mass, pDiss];
  });

  // Freeze escaping probes cleanly at r = 28.0 m without losing kinetic energy or falling back
  if (rNext >= 28.0 && vrNext >= 0) {
    const frac = clamp((28.0 - state.q) / Math.max(rNext - state.q, 1e-9), 0, 1);
    const vAtBoundary = state.v + (vrNext - state.v) * frac;
    const eThAtBoundary = state.eThermal + (eThNext - state.eThermal) * frac;
    return {
      t: state.t + dt * frac,
      q: 28.0,
      v: vAtBoundary,
      eThermal: eThAtBoundary,
      eInitial: state.eInitial,
      peakY: Math.max(state.peakY, 28.0),
    };
  }

  // Elastic rebound off planet surface in idealized mode; damped capture when drag is enabled
  let rFinal = Math.min(rNext, 28.0);
  let vFinal = vrNext;
  let eThFinal = eThNext;
  if (rFinal <= PLANET_RADIUS && vrNext < 0) {
    rFinal = PLANET_RADIUS;
    if (dragEnabled) {
      eThFinal += 0.5 * mass * vrNext * vrNext;
      vFinal = 0;
    } else {
      // Preserve exact conservative kinetic energy at r = PLANET_RADIUS
      const uSurf = -(GRAVITY_GM * mass) / PLANET_RADIUS;
      const kSurf = Math.max(0, state.eInitial - uSurf);
      vFinal = Math.sqrt((2 * kSurf) / mass);
    }
  }

  return {
    t: state.t + dt,
    q: rFinal,
    v: vFinal,
    eThermal: eThFinal,
    eInitial: state.eInitial,
    peakY: Math.max(state.peakY, rFinal),
  };
}
