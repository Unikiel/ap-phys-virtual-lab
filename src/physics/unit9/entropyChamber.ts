export interface EntropyChamberParams {
  particleCount: number; // N (16 .. 96)
  partitionRemoved: boolean;
  temperatureScale: number; // 0.6 .. 1.8
}

export interface EntropyParticle {
  x: number; // [-BOX_HALF_X, +BOX_HALF_X]
  y: number; // [0.1, BOX_H - 0.1]
  z: number; // [-BOX_HALF_Z, +BOX_HALF_Z]
  vx: number;
  vy: number;
  vz: number;
  originSide: 'left' | 'right';
}

export interface EntropyChamberState {
  t: number;
  particles: EntropyParticle[];
}

export interface EntropyChamberDerived {
  nLeft: number;
  nRight: number;
  leftFraction: number;
  entropyOverKb: number; // ln(N choose nLeft)
  maxEntropyOverKb: number; // ln(N choose floor(N/2))
  meanSpeed: number;
}

export const BOX_HALF_X = 2.0;
export const BOX_H = 1.8;
export const BOX_HALF_Z = 1.0;

export const DEFAULT_ENTROPY_PARAMS: EntropyChamberParams = {
  particleCount: 60,
  partitionRemoved: false,
  temperatureScale: 1.0,
};

function logFactorial(n: number): number {
  let sum = 0;
  for (let i = 2; i <= n; i++) sum += Math.log(i);
  return sum;
}

export function logBinomial(n: number, k: number): number {
  if (k <= 0 || k >= n) return 0;
  return logFactorial(n) - logFactorial(k) - logFactorial(n - k);
}

export function createInitialEntropyState(params: EntropyChamberParams): EntropyChamberState {
  const N = Math.round(params.particleCount);
  const particles: EntropyParticle[] = [];
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < N; i++) {
    // All molecules start confined in the left half (minimum macrostate entropy S = 0)
    const x = -BOX_HALF_X + 0.14 + rand() * (BOX_HALF_X - 0.28);
    const y = 0.16 + rand() * (BOX_H - 0.32);
    const z = -BOX_HALF_Z + 0.14 + rand() * (BOX_HALF_Z * 2 - 0.28);
    const phi = rand() * Math.PI * 2;
    const cosTh = 2 * rand() - 1;
    const sinTh = Math.sqrt(Math.max(0, 1 - cosTh * cosTh));
    const speed = 1.65;
    particles.push({
      x,
      y,
      z,
      vx: speed * sinTh * Math.cos(phi),
      vy: speed * cosTh,
      vz: speed * sinTh * Math.sin(phi),
      originSide: 'left',
    });
  }

  return { t: 0, particles };
}

export function computeEntropyDerived(
  state: EntropyChamberState,
  params: EntropyChamberParams,
): EntropyChamberDerived {
  const N = state.particles.length;
  let nLeft = 0;
  let speedSum = 0;
  for (const p of state.particles) {
    if (p.x < 0) nLeft++;
    speedSum += Math.hypot(p.vx, p.vy, p.vz) * params.temperatureScale;
  }
  const nRight = N - nLeft;
  return {
    nLeft,
    nRight,
    leftFraction: N > 0 ? nLeft / N : 0,
    entropyOverKb: logBinomial(N, nLeft),
    maxEntropyOverKb: logBinomial(N, Math.floor(N / 2)),
    meanSpeed: N > 0 ? speedSum / N : 0,
  };
}

export function stepEntropyChamber(
  state: EntropyChamberState,
  params: EntropyChamberParams,
  dt: number,
): EntropyChamberState {
  const pad = 0.09;
  const spd = params.temperatureScale;

  const next = state.particles.map((p) => {
    let x = p.x + p.vx * spd * dt;
    let y = p.y + p.vy * spd * dt;
    let z = p.z + p.vz * spd * dt;
    let vx = p.vx;
    let vy = p.vy;
    let vz = p.vz;

    // Outer walls
    if (x < -BOX_HALF_X + pad) {
      x = -BOX_HALF_X + pad;
      vx = Math.abs(vx);
    } else if (x > BOX_HALF_X - pad) {
      x = BOX_HALF_X - pad;
      vx = -Math.abs(vx);
    }

    // Central removable partition at x = 0
    if (!params.partitionRemoved) {
      if (p.x < 0 && x > -pad) {
        x = -pad;
        vx = -Math.abs(vx);
      } else if (p.x >= 0 && x < pad) {
        x = pad;
        vx = Math.abs(vx);
      }
    }

    if (y < pad) {
      y = pad;
      vy = Math.abs(vy);
    } else if (y > BOX_H - pad) {
      y = BOX_H - pad;
      vy = -Math.abs(vy);
    }

    if (z < -BOX_HALF_Z + pad) {
      z = -BOX_HALF_Z + pad;
      vz = Math.abs(vz);
    } else if (z > BOX_HALF_Z - pad) {
      z = BOX_HALF_Z - pad;
      vz = -Math.abs(vz);
    }

    return { ...p, x, y, z, vx, vy, vz };
  });

  return { t: state.t + dt, particles: next };
}
