import { describe, expect, it } from 'vitest';
import {
  computeShmEnergyDerived,
  createInitialShmEnergyState,
  DEFAULT_SHM_ENERGY_PARAMS,
  stepShmEnergy,
} from './shmEnergy';

describe('Unit 7.2 — SHM Phase & Energy Visualizer Engine', () => {
  it('matches x = A cos(wt), v = -wA sin(wt), and exact K = U_s at x = A / sqrt(2)', () => {
    const params = { ...DEFAULT_SHM_ENERGY_PARAMS, mass: 2.0, springK: 50, amplitude: 1.0 };
    const omega = Math.sqrt(params.springK / params.mass); // 5.0 rad/s
    let state = createInitialShmEnergyState(params);

    // Step to phase = pi/4 (t = (pi/4)/5) where x = A/sqrt(2) and K === U_s
    const tTarget = Math.PI / (4 * omega);
    const steps = 200;
    const dt = tTarget / steps;
    for (let i = 0; i < steps; i++) {
      state = stepShmEnergy(state, params, dt);
    }

    const d = computeShmEnergyDerived(state, params);
    expect(state.x).toBeCloseTo(1 / Math.SQRT2, 4);
    expect(state.v).toBeCloseTo(-omega / Math.SQRT2, 3);
    expect(d.kEnergy).toBeCloseTo(d.uSpring, 3);
    expect(d.phaseRadius * Math.cos(d.phaseAngle)).toBeCloseTo(state.x, 5);
    expect(d.energyDriftPercent).toBeLessThan(0.01);
  });

  it('tracks thermal energy dissipation accurately when damping is enabled', () => {
    const params = { ...DEFAULT_SHM_ENERGY_PARAMS, dampingEnabled: true, dampingB: 0.6 };
    let state = createInitialShmEnergyState(params);
    for (let i = 0; i < 480; i++) {
      state = stepShmEnergy(state, params, 1 / 240);
    }
    const d = computeShmEnergyDerived(state, params);
    expect(d.phaseRadius).toBeLessThan(params.amplitude * 0.85);
    expect(d.equalEnergyX).toBeCloseTo(d.phaseRadius / Math.SQRT2, 6);
    expect(d.eThermal).toBeGreaterThan(2);
    expect(d.energyDriftPercent).toBeLessThan(0.2);
  });
});
