export type LorentzMode = 'mass-spec' | 'parallel-wires';

export interface LorentzParams {
  mode: LorentzMode;
  // Mass spectrometer / Cyclotron parameters
  chargeQ: number; // C (scaled lab units: -4 to +4, nonzero)
  massKg: number; // kg (0.5 to 4.0)
  speedV0: number; // m/s (1.0 to 6.0)
  pitchAngleDeg: number; // deg (0 = pure circle, >0 = 3D helix)
  magneticB: number; // T (0.3 to 2.5, +y direction)
  eSelectorEnabled: boolean; // crossed E along -z so v_sel = E / B
  electricE: number; // V/m (0.5 to 8.0)
  // Parallel current-carrying wires parameters
  current1A: number; // A (-10 to +10)
  current2A: number; // A (-10 to +10)
  wireSeparationM: number; // m (0.4 to 2.0)
  wireLengthM: number; // m (fixed visual/physical length 4.0 m)
}

export interface LorentzState {
  t: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  initialK: number;
  trail: [number, number, number][];
}

export interface LorentzDerived {
  speed: number;
  kineticEnergy: number;
  energyDriftPct: number;
  cyclotronRadiusM: number;
  cyclotronPeriodS: number;
  selectorSpeedMS: number;
  fbVec: [number, number, number];
  feVec: [number, number, number];
  fMagN: number;
  // Parallel wires derived
  b1AtWire2MicroT: number;
  forcePerLengthMicroNPerM: number;
  totalWireForceMicroN: number;
  wireInteraction: 'attractive' | 'repulsive' | 'none';
}

export const MU_0 = 4 * Math.PI * 1e-7;

export const DEFAULT_LORENTZ_PARAMS: LorentzParams = {
  mode: 'mass-spec',
  chargeQ: 1.5,
  massKg: 1.0,
  speedV0: 3.0,
  pitchAngleDeg: 0,
  magneticB: 1.5,
  eSelectorEnabled: false,
  electricE: 4.5,
  current1A: 6.0,
  current2A: 6.0,
  wireSeparationM: 1.0,
  wireLengthM: 4.0,
};

export function computeCyclotronRadius(p: LorentzParams): number {
  const qAbs = Math.max(Math.abs(p.chargeQ), 0.1);
  const bAbs = Math.max(Math.abs(p.magneticB), 0.1);
  const alpha = (p.pitchAngleDeg * Math.PI) / 180;
  const vPerp = Math.abs(p.speedV0 * Math.cos(alpha));
  return (p.massKg * vPerp) / (qAbs * bAbs);
}

export function createInitialLorentzState(p: LorentzParams): LorentzState {
  const alpha = (p.pitchAngleDeg * Math.PI) / 180;
  const vx = p.speedV0 * Math.cos(alpha);
  const vy = p.speedV0 * Math.sin(alpha);
  const vz = 0;

  let x0 = 0;
  let y0 = 0.85;
  let z0 = 0;

  if (p.eSelectorEnabled) {
    // Enter from left edge of the crossed-field velocity selector chamber
    x0 = -2.2;
    y0 = 1.1;
    z0 = 0;
  } else {
    // Place on circle perimeter centered at (0, y0, 0) for clean viewing
    const r = Math.min(computeCyclotronRadius(p), 2.1);
    const signQB = (p.chargeQ >= 0 ? 1 : -1) * (p.magneticB >= 0 ? 1 : -1);
    x0 = 0;
    y0 = p.pitchAngleDeg > 2 ? 0.45 : 1.1;
    // Initial F_B = q (v x B) = (0, 0, +q vx B), so center is at z0 + signQB * r
    z0 = -signQB * r;
  }

  const initialK = 0.5 * p.massKg * (vx * vx + vy * vy + vz * vz);
  return {
    t: 0,
    x: x0,
    y: y0,
    z: z0,
    vx,
    vy,
    vz,
    initialK,
    trail: [[x0, y0, z0]],
  };
}

function lorentzAccel(
  vx: number,
  vz: number,
  p: LorentzParams,
): [number, number, number] {
  // B = (0, B, 0), E = (0, 0, -E) when velocity selector enabled
  // v x B = (-vz * B, 0, +vx * B)
  // F = q (E + v x B)
  const qOverM = p.chargeQ / p.massKg;
  const ez = p.eSelectorEnabled ? -p.electricE : 0;
  const ax = qOverM * (-vz * p.magneticB);
  const ay = 0;
  const az = qOverM * (ez + vx * p.magneticB);
  return [ax, ay, az];
}

export function stepLorentz(
  s: LorentzState,
  p: LorentzParams,
  dt: number,
): LorentzState {
  if (p.mode !== 'mass-spec') {
    return { ...s, t: s.t + dt };
  }

  // Stop particle cleanly if it exits the chamber bounds in selector / helical mode
  const outOfBounds =
    Math.abs(s.x) > 3.6 || Math.abs(s.z) > 3.6 || s.y > 3.6 || s.y < 0.1;
  if (outOfBounds) {
    return s;
  }

  // Exact RK4 integration of Lorentz equation of motion
  const [ax1, ay1, az1] = lorentzAccel(s.vx, s.vz, p);

  const vx2 = s.vx + 0.5 * dt * ax1;
  const vy2 = s.vy + 0.5 * dt * ay1;
  const vz2 = s.vz + 0.5 * dt * az1;
  const [ax2, ay2, az2] = lorentzAccel(vx2, vz2, p);

  const vx3 = s.vx + 0.5 * dt * ax2;
  const vy3 = s.vy + 0.5 * dt * ay2;
  const vz3 = s.vz + 0.5 * dt * az2;
  const [ax3, ay3, az3] = lorentzAccel(vx3, vz3, p);

  const vx4 = s.vx + dt * ax3;
  const vy4 = s.vy + dt * ay3;
  const vz4 = s.vz + dt * az3;
  const [ax4, ay4, az4] = lorentzAccel(vx4, vz4, p);

  const nx = s.x + (dt / 6) * (s.vx + 2 * vx2 + 2 * vx3 + vx4);
  const ny = s.y + (dt / 6) * (s.vy + 2 * vy2 + 2 * vy3 + vy4);
  const nz = s.z + (dt / 6) * (s.vz + 2 * vz2 + 2 * vz3 + vz4);
  const nvx = s.vx + (dt / 6) * (ax1 + 2 * ax2 + 2 * ax3 + ax4);
  const nvy = s.vy + (dt / 6) * (ay1 + 2 * ay2 + 2 * ay3 + ay4);
  const nvz = s.vz + (dt / 6) * (az1 + 2 * az2 + 2 * az3 + az4);

  const last = s.trail[s.trail.length - 1];
  const distSq =
    last
      ? (nx - last[0]) ** 2 + (ny - last[1]) ** 2 + (nz - last[2]) ** 2
      : 1;
  const nextTrail =
    distSq > 0.0025
      ? [...s.trail.slice(-260), [nx, ny, nz] as [number, number, number]]
      : s.trail;

  return {
    ...s,
    t: s.t + dt,
    x: nx,
    y: ny,
    z: nz,
    vx: nvx,
    vy: nvy,
    vz: nvz,
    trail: nextTrail,
  };
}

export function computeLorentzDerived(
  s: LorentzState,
  p: LorentzParams,
): LorentzDerived {
  const speed = Math.hypot(s.vx, s.vy, s.vz);
  const kineticEnergy = 0.5 * p.massKg * speed * speed;
  const energyDriftPct =
    s.initialK > 1e-9
      ? (Math.abs(kineticEnergy - s.initialK) / s.initialK) * 100
      : 0;

  const qAbs = Math.max(Math.abs(p.chargeQ), 0.1);
  const bAbs = Math.max(Math.abs(p.magneticB), 0.1);
  const cyclotronRadiusM = computeCyclotronRadius(p);
  const cyclotronPeriodS = (2 * Math.PI * p.massKg) / (qAbs * bAbs);
  const selectorSpeedMS = p.electricE / bAbs;

  const fbVec: [number, number, number] = [
    -p.chargeQ * s.vz * p.magneticB,
    0,
    p.chargeQ * s.vx * p.magneticB,
  ];
  const feVec: [number, number, number] = p.eSelectorEnabled
    ? [0, 0, -p.chargeQ * p.electricE]
    : [0, 0, 0];
  const fMagN = Math.hypot(fbVec[0], fbVec[1], fbVec[2]);

  // Parallel wires exact Biot-Savart + Ampère force
  const d = Math.max(p.wireSeparationM, 0.1);
  const b1AtWire2T = (MU_0 * Math.abs(p.current1A)) / (2 * Math.PI * d);
  const forcePerLengthNPerM =
    (MU_0 * Math.abs(p.current1A * p.current2A)) / (2 * Math.PI * d);
  const prod = p.current1A * p.current2A;
  const wireInteraction: 'attractive' | 'repulsive' | 'none' =
    Math.abs(prod) < 1e-6 ? 'none' : prod > 0 ? 'attractive' : 'repulsive';

  return {
    speed,
    kineticEnergy,
    energyDriftPct,
    cyclotronRadiusM,
    cyclotronPeriodS,
    selectorSpeedMS,
    fbVec,
    feVec,
    fMagN,
    b1AtWire2MicroT: b1AtWire2T * 1e6,
    forcePerLengthMicroNPerM: forcePerLengthNPerM * 1e6,
    totalWireForceMicroN: forcePerLengthNPerM * p.wireLengthM * 1e6,
    wireInteraction,
  };
}
