import { clamp, rk4Step } from '../integrators';

export type CircularGravityMode = 'conical' | 'vertical-loop' | 'banked-curve' | 'orbit';

export interface CircularGravityParams {
  mode: CircularGravityMode;
  mass: number; // kg (0.5 .. 10)
  tetherLength: number; // m (0.8 .. 3.5) for conical pendulum
  angularSpeed: number; // rad/s (2.0 .. 7.5) for conical pendulum
  loopRadius: number; // m (0.8 .. 1.9) for vertical circular motion
  verticalV0: number; // m/s bottom launch speed (2.0 .. 14.0) for vertical circular motion
  bankRadius: number; // m (1.6 .. 3.8) for banked curve
  bankAngleDeg: number; // deg (5 .. 45) for banked curve
  bankSpeed: number; // m/s (0.5 .. 13.0) for banked curve
  bankFrictionEnabled: boolean;
  bankMuS: number; // 0.05 .. 0.80
  gravity: number; // m/s^2
  orbitRadius0: number; // m (1.8 .. 5.5) for orbit
  launchSpeed: number; // m/s (1.5 .. 7.0) for orbit
  centralGM: number; // scaled GM (20 .. 80 m^3/s^2)
  dragEnabled: boolean;
  dragCoeff: number;
}

export interface CircularGravityState {
  t: number;
  phi: number; // azimuth angle for conical pendulum & banked curve
  // Vertical circular motion state (theta = 0 at bottom, pi at top)
  vTheta: number;
  vOmega: number;
  isSlack: boolean;
  loopX: number;
  loopY: number;
  loopVx: number;
  loopVy: number;
  eLoopInitial: number;
  /** Cumulative physical energy lost during inelastic slack-to-taut string snaps (J) */
  eJerkLoss: number;
  hadSlackJerk: boolean;
  // Banked curve radial slip state along slope (0 = lane center, + = up-outward, - = down-inward)
  bankSlipS: number;
  bankSlipV: number;
  // Orbital state (XZ plane)
  x: number;
  z: number;
  vx: number;
  vz: number;
  eInitial: number;
}

export interface CircularGravityDerived {
  radius: number;
  speed: number;
  coneAngleRad: number;
  tension: number;
  centripetalAccel: number;
  centripetalForce: number;
  gravForce: number;
  circularSpeed: number;
  energyDriftPercent: number;
  bobY: number;
  // Vertical circle analytical reference values
  vMinTop: number; // sqrt(gR)
  vMinBottom: number; // sqrt(5gR)
  tBottomIdeal: number; // m(v0^2/R + g)
  tTopIdeal: number; // m(vTop^2/R - g)
  clearsTop: boolean;
  // Banked curve analytical values
  bankNormalForce: number;
  bankFrictionForce: number; // signed: + down-inward slope, - up-outward slope
  bankMaxFriction: number;
  bankIdealSpeed: number; // sqrt(R g tan(theta))
  bankMinSpeed: number;
  bankMaxSpeed: number | null; // null when mu_s * tan(theta) >= 1 (no upper limit)
  bankSlipStatus: 'holding' | 'sliding-up' | 'sliding-down';
  bankSlopeAccel: number; // + up-outward, - down-inward
}

export const VERTICAL_PIVOT_Y = 2.35;
export const BANK_HALF_WIDTH = 0.62;

export const DEFAULT_CIRCULAR_GRAVITY_PARAMS: CircularGravityParams = {
  mode: 'conical',
  mass: 1.5,
  tetherLength: 2.2,
  angularSpeed: 3.4,
  loopRadius: 1.35,
  verticalV0: 9.2,
  bankRadius: 2.5,
  bankAngleDeg: 25,
  bankSpeed: 3.38, // near ideal frictionless speed sqrt(2.5 * 9.81 * tan(25°)) = 3.382 m/s
  bankFrictionEnabled: false,
  bankMuS: 0.35,
  gravity: 9.81,
  orbitRadius0: 3.0,
  launchSpeed: 3.65,
  centralGM: 40.0,
  dragEnabled: false,
  dragCoeff: 0.03,
};

export function createInitialCircularGravityState(
  params: CircularGravityParams,
): CircularGravityState {
  const r0 = params.orbitRadius0;
  const v0 = params.launchSpeed;
  const e0 = 0.5 * params.mass * v0 * v0 - (params.centralGM * params.mass) / r0;

  const R = params.loopRadius;
  const vBot = params.verticalV0;
  const eLoop0 = 0.5 * params.mass * vBot * vBot;

  return {
    t: 0,
    phi: 0,
    vTheta: 0,
    vOmega: vBot / R,
    isSlack: false,
    loopX: 0,
    loopY: -R,
    loopVx: vBot,
    loopVy: 0,
    eLoopInitial: eLoop0,
    eJerkLoss: 0,
    hadSlackJerk: false,
    bankSlipS: 0,
    bankSlipV: 0,
    x: r0,
    z: 0,
    vx: 0,
    vz: v0,
    eInitial: e0,
  };
}

function computeBankMetrics(params: CircularGravityParams, slipS: number) {
  const theta = (params.bankAngleDeg * Math.PI) / 180;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const tanT = Math.tan(theta);
  const R = Math.max(0.5, params.bankRadius + slipS * cosT);
  const v = params.bankSpeed;
  const m = params.mass;
  const g = params.gravity;
  const mu = params.bankFrictionEnabled ? params.bankMuS : 0;

  const bankIdealSpeed = Math.sqrt(params.bankRadius * g * tanT);

  const minNum = sinT - mu * cosT;
  const bankMinSpeed =
    minNum > 1e-6 ? Math.sqrt((params.bankRadius * g * minNum) / (cosT + mu * sinT)) : 0;

  const maxDen = cosT - mu * sinT;
  const bankMaxSpeed =
    maxDen > 1e-6 ? Math.sqrt((params.bankRadius * g * (sinT + mu * cosT)) / maxDen) : null;

  // Exact orthogonal decomposition for circular motion at speed v on slope theta:
  // F_n = m*g*cos(theta) + (m*v^2/R)*sin(theta)
  // f_req (+ down-inward) = (m*v^2/R)*cos(theta) - m*g*sin(theta)
  const fc = (m * v * v) / R;
  const bankNormalForce = m * g * cosT + fc * sinT;
  const fReq = fc * cosT - m * g * sinT;
  const bankMaxFriction = mu * bankNormalForce;

  let bankFrictionForce = fReq;
  let bankSlipStatus: 'holding' | 'sliding-up' | 'sliding-down' = 'holding';
  let bankSlopeAccel = 0;

  const tol = 0.08;
  if (fReq > bankMaxFriction + tol) {
    bankFrictionForce = bankMaxFriction;
    bankSlipStatus = 'sliding-up';
    bankSlopeAccel = (fReq - bankMaxFriction) / m;
  } else if (fReq < -bankMaxFriction - tol) {
    bankFrictionForce = -bankMaxFriction;
    bankSlipStatus = 'sliding-down';
    bankSlopeAccel = (fReq + bankMaxFriction) / m;
  }

  return {
    R,
    theta,
    bankNormalForce,
    bankFrictionForce,
    bankMaxFriction,
    bankIdealSpeed,
    bankMinSpeed,
    bankMaxSpeed,
    bankSlipStatus,
    bankSlopeAccel,
  };
}

export function computeCircularGravityDerived(
  state: CircularGravityState,
  params: CircularGravityParams,
): CircularGravityDerived {
  const circularSpeed = Math.sqrt(params.centralGM / Math.max(params.orbitRadius0, 0.5));
  const R = params.loopRadius;
  const vMinTop = Math.sqrt(params.gravity * R);
  const vMinBottom = Math.sqrt(5 * params.gravity * R);
  const vTopSqIdeal = params.verticalV0 * params.verticalV0 - 4 * params.gravity * R;
  const tBottomIdeal =
    params.mass * ((params.verticalV0 * params.verticalV0) / R + params.gravity);
  const tTopIdeal =
    vTopSqIdeal >= params.gravity * R
      ? params.mass * (vTopSqIdeal / R - params.gravity)
      : 0;
  const clearsTop = params.verticalV0 >= vMinBottom - 1e-4;
  const bank = computeBankMetrics(params, state.bankSlipS);

  const sharedExtras = {
    vMinTop,
    vMinBottom,
    tBottomIdeal,
    tTopIdeal,
    clearsTop,
    bankNormalForce: bank.bankNormalForce,
    bankFrictionForce: bank.bankFrictionForce,
    bankMaxFriction: bank.bankMaxFriction,
    bankIdealSpeed: bank.bankIdealSpeed,
    bankMinSpeed: bank.bankMinSpeed,
    bankMaxSpeed: bank.bankMaxSpeed,
    bankSlipStatus: bank.bankSlipStatus,
    bankSlopeAccel: bank.bankSlopeAccel,
  };

  if (params.mode === 'conical') {
    const cosTheta = Math.min(
      1,
      params.gravity / Math.max(params.tetherLength * params.angularSpeed * params.angularSpeed, 1e-4),
    );
    const coneAngleRad = Math.acos(cosTheta);
    const radius = params.tetherLength * Math.sin(coneAngleRad);
    const speed = params.angularSpeed * radius;
    const tension =
      cosTheta < 0.9999
        ? params.mass * params.tetherLength * params.angularSpeed * params.angularSpeed
        : params.mass * params.gravity;
    const centripetalAccel = params.angularSpeed * params.angularSpeed * radius;
    const centripetalForce = params.mass * centripetalAccel;
    const bobY = 3.8 - params.tetherLength * Math.cos(coneAngleRad);

    return {
      ...sharedExtras,
      radius,
      speed,
      coneAngleRad,
      tension,
      centripetalAccel,
      centripetalForce,
      gravForce: params.mass * params.gravity,
      circularSpeed,
      energyDriftPercent: 0,
      bobY,
    };
  }

  if (params.mode === 'vertical-loop') {
    const speed = state.isSlack
      ? Math.hypot(state.loopVx, state.loopVy)
      : Math.abs(state.vOmega * R);
    const heightAboveBottom = state.loopY + R;
    const eNow = 0.5 * params.mass * speed * speed + params.mass * params.gravity * heightAboveBottom;
    const ref = Math.max(state.eLoopInitial, 1e-4);
    const energyDriftPercent = params.dragEnabled
      ? 0
      : (Math.abs(eNow + state.eJerkLoss - state.eLoopInitial) / ref) * 100;

    const tension = state.isSlack
      ? 0
      : Math.max(
          0,
          params.mass * R * state.vOmega * state.vOmega +
            params.mass * params.gravity * Math.cos(state.vTheta),
        );
    const centripetalAccel = state.isSlack ? 0 : (speed * speed) / R;
    const centripetalForce = params.mass * centripetalAccel;

    return {
      ...sharedExtras,
      radius: R,
      speed,
      coneAngleRad: state.vTheta,
      tension,
      centripetalAccel,
      centripetalForce,
      gravForce: params.mass * params.gravity,
      circularSpeed,
      energyDriftPercent,
      bobY: VERTICAL_PIVOT_Y + state.loopY,
    };
  }

  if (params.mode === 'banked-curve') {
    const centripetalAccel = (params.bankSpeed * params.bankSpeed) / bank.R;
    return {
      ...sharedExtras,
      radius: bank.R,
      speed: params.bankSpeed,
      coneAngleRad: bank.theta,
      tension: 0,
      centripetalAccel,
      centripetalForce: params.mass * centripetalAccel,
      gravForce: params.mass * params.gravity,
      circularSpeed,
      energyDriftPercent: 0,
      bobY: 0.75 + state.bankSlipS * Math.sin(bank.theta),
    };
  }

  const r = Math.max(0.75, Math.hypot(state.x, state.z));
  const speed = Math.hypot(state.vx, state.vz);
  const gravForce = (params.centralGM * params.mass) / (r * r);
  const centripetalAccel = (speed * speed) / r;
  const eNow = 0.5 * params.mass * speed * speed - (params.centralGM * params.mass) / r;
  const ref = Math.max(Math.abs(state.eInitial), 1e-4);
  const energyDriftPercent = params.dragEnabled
    ? 0
    : (Math.abs(eNow - state.eInitial) / ref) * 100;

  return {
    ...sharedExtras,
    radius: r,
    speed,
    coneAngleRad: 0,
    tension: 0,
    centripetalAccel,
    centripetalForce: gravForce,
    gravForce,
    circularSpeed,
    energyDriftPercent,
    bobY: 1.2,
  };
}

export function stepCircularGravity(
  state: CircularGravityState,
  params: CircularGravityParams,
  dt: number,
): CircularGravityState {
  if (params.mode === 'conical') {
    return {
      ...state,
      t: state.t + dt,
      phi: state.phi + params.angularSpeed * dt,
    };
  }

  if (params.mode === 'banked-curve') {
    const bank = computeBankMetrics(params, state.bankSlipS);
    const omega = params.bankSpeed / bank.R;
    let nextS = state.bankSlipS;
    let nextV = state.bankSlipV;

    if (bank.bankSlipStatus === 'holding') {
      // Traction holds — damp any residual radial drift smoothly to zero
      nextV = 0;
    } else {
      nextV = state.bankSlipV + bank.bankSlopeAccel * dt;
      nextS = clamp(state.bankSlipS + nextV * dt, -BANK_HALF_WIDTH, BANK_HALF_WIDTH);
      if (Math.abs(nextS) >= BANK_HALF_WIDTH) {
        nextV = 0;
      }
    }

    return {
      ...state,
      t: state.t + dt,
      phi: state.phi + omega * dt,
      bankSlipS: nextS,
      bankSlipV: nextV,
    };
  }

  if (params.mode === 'vertical-loop') {
    const R = params.loopRadius;

    if (!state.isSlack) {
      const [thNext, wNext] = rk4Step([state.vTheta, state.vOmega], dt, ([th, w]) => {
        const drag = params.dragEnabled ? -(params.dragCoeff / params.mass) * Math.abs(w * R) * w : 0;
        return [w, -(params.gravity / R) * Math.sin(th) + drag];
      });

      const rawTension = params.mass * (R * wNext * wNext + params.gravity * Math.cos(thNext));
      const lx = R * Math.sin(thNext);
      const ly = -R * Math.cos(thNext);
      const lvx = R * wNext * Math.cos(thNext);
      const lvy = R * wNext * Math.sin(thNext);

      const goesSlack = Math.cos(thNext) < -0.001 && rawTension < -1e-4;

      return {
        ...state,
        t: state.t + dt,
        vTheta: thNext,
        vOmega: wNext,
        isSlack: goesSlack,
        loopX: lx,
        loopY: ly,
        loopVx: lvx,
        loopVy: lvy,
      };
    }

    const [xNext, yNext, vxNext, vyNext] = rk4Step(
      [state.loopX, state.loopY, state.loopVx, state.loopVy],
      dt,
      ([, , vx, vy]) => {
        let ax = 0;
        let ay = -params.gravity;
        if (params.dragEnabled) {
          const sp = Math.hypot(vx, vy);
          ax -= (params.dragCoeff / params.mass) * sp * vx;
          ay -= (params.dragCoeff / params.mass) * sp * vy;
        }
        return [vx, vy, ax, ay];
      },
    );

    const dist = Math.hypot(xNext, yNext);
    const radialVelOut = (xNext * vxNext + yNext * vyNext) / Math.max(dist, 1e-6);
    if (dist >= R && radialVelOut > 0) {
      const thCatch = Math.atan2(xNext, -yNext);
      const vTan = vxNext * Math.cos(thCatch) + vyNext * Math.sin(thCatch);
      const wCatch = vTan / R;
      const yCatch = -R * Math.cos(thCatch);
      const eBefore =
        0.5 * params.mass * (vxNext * vxNext + vyNext * vyNext) +
        params.mass * params.gravity * (yNext + R);
      const eAfter =
        0.5 * params.mass * vTan * vTan + params.mass * params.gravity * (yCatch + R);
      const jerkLoss = Math.max(0, eBefore - eAfter);
      return {
        ...state,
        t: state.t + dt,
        vTheta: thCatch,
        vOmega: wCatch,
        isSlack: false,
        loopX: R * Math.sin(thCatch),
        loopY: yCatch,
        loopVx: vTan * Math.cos(thCatch),
        loopVy: vTan * Math.sin(thCatch),
        eJerkLoss: state.eJerkLoss + jerkLoss,
        hadSlackJerk: true,
      };
    }

    return {
      ...state,
      t: state.t + dt,
      loopX: xNext,
      loopY: yNext,
      loopVx: vxNext,
      loopVy: vyNext,
    };
  }

  const [xNext, zNext, vxNext, vzNext] = rk4Step(
    [state.x, state.z, state.vx, state.vz],
    dt,
    ([x, z, vx, vz]) => {
      const r2 = Math.max(0.55, x * x + z * z);
      const invR3 = 1 / (r2 * Math.sqrt(r2));
      let ax = -params.centralGM * x * invR3;
      let az = -params.centralGM * z * invR3;
      if (params.dragEnabled) {
        const sp = Math.hypot(vx, vz);
        ax -= (params.dragCoeff / params.mass) * sp * vx;
        az -= (params.dragCoeff / params.mass) * sp * vz;
      }
      return [vx, vz, ax, az];
    },
  );

  return {
    ...state,
    t: state.t + dt,
    x: xNext,
    z: zNext,
    vx: vxNext,
    vz: vzNext,
  };
}
