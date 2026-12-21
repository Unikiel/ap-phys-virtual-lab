import { describe, expect, it } from 'vitest';
import {
  computeShmLabDerived,
  createInitialShmLabState,
  DEFAULT_SHM_LAB_PARAMS,
  stepShmLab,
} from './shmLab';

describe('Unit 7.1 — Spring-Mass & Nonlinear Pendulum SHM Engine', () => {
  it('matches T_s = 2*pi*sqrt(m/k) independent of amplitude and conserves energy', () => {
    const p1 = { ...DEFAULT_SHM_LAB_PARAMS, mode: 'spring-shm' as const, mass: 2, springK: 50, amplitude: 0.4 };
    const p2 = { ...p1, amplitude: 0.9 };

    let s1 = createInitialShmLabState(p1);
    let s2 = createInitialShmLabState(p2);
    for (let i = 0; i < 960; i++) {
      s1 = stepShmLab(s1, p1, 1 / 240);
      s2 = stepShmLab(s2, p2, 1 / 240);
    }

    const tExpected = 2 * Math.PI * Math.sqrt(2 / 50);
    expect(s1.measuredPeriod).not.toBeNull();
    expect(s2.measuredPeriod).not.toBeNull();
    expect(s1.measuredPeriod!).toBeCloseTo(tExpected, 3);
    expect(s2.measuredPeriod!).toBeCloseTo(tExpected, 3);
    expect(computeShmLabDerived(s2, p2).energyDriftPercent).toBeLessThan(0.05);
  });

  it('agrees with small-angle pendulum period at 10 deg and shows exact nonlinear lengthening at 75 deg', () => {
    const pSmall = {
      ...DEFAULT_SHM_LAB_PARAMS,
      mode: 'pendulum-shm' as const,
      length: 1.5,
      theta0Deg: 10,
    };
    const pLarge = { ...pSmall, theta0Deg: 75 };

    let sSmall = createInitialShmLabState(pSmall);
    let sLarge = createInitialShmLabState(pLarge);

    for (let i = 0; i < 1680; i++) {
      sSmall = stepShmLab(sSmall, pSmall, 1 / 240);
      sLarge = stepShmLab(sLarge, pLarge, 1 / 240);
    }

    const dSmall = computeShmLabDerived(sSmall, pSmall);
    const dLarge = computeShmLabDerived(sLarge, pLarge);

    expect(sSmall.measuredPeriod!).toBeCloseTo(dSmall.smallAnglePeriod, 2);
    expect(sLarge.measuredPeriod!).toBeGreaterThan(dLarge.smallAnglePeriod * 1.1);
    expect(sLarge.measuredPeriod!).toBeCloseTo(dLarge.exactPeriod, 2);
    expect(dLarge.energyDriftPercent).toBeLessThan(0.05);
  });
});
