import { describe, expect, it } from 'vitest';
import {
  computeRollingRaceDerived,
  createInitialRollingRaceState,
  DEFAULT_ROLLING_RACE_PARAMS,
  RAMP_LENGTH,
  stepRollingRace,
} from './rollingRace';

describe('Unit 6.1 — Rolling Without Slipping Race Engine', () => {
  it('reproduces exact acceleration order a_sphere > a_cylinder > a_hoop independent of M and R', () => {
    const params = { ...DEFAULT_ROLLING_RACE_PARAMS, inclineDeg: 30, mass: 3.5, radius: 0.35 };
    const state = createInitialRollingRaceState();
    const d = computeRollingRaceDerived(state, params);

    const gSin = params.gravity * Math.sin((30 * Math.PI) / 180);
    expect(d.sphere.accel).toBeCloseTo(gSin / 1.4, 5);
    expect(d.cylinder.accel).toBeCloseTo(gSin / 1.5, 5);
    expect(d.hoop.accel).toBeCloseTo(gSin / 2.0, 5);
    expect(d.sphere.accel).toBeGreaterThan(d.cylinder.accel);
    expect(d.cylinder.accel).toBeGreaterThan(d.hoop.accel);
  });

  it('conserves mechanical energy (< 0.05% drift) and partitions K_rot / K_tot = c / (1 + c)', () => {
    const params = { ...DEFAULT_ROLLING_RACE_PARAMS, inclineDeg: 24 };
    let state = createInitialRollingRaceState();
    const dt = 1 / 240;

    // Step until sphere is partway down the ramp
    for (let i = 0; i < 240; i++) {
      state = stepRollingRace(state, params, dt);
    }

    const d = computeRollingRaceDerived(state, params);
    expect(state.sphere.s).toBeLessThan(RAMP_LENGTH);
    expect(state.sphere.s).toBeGreaterThan(state.cylinder.s);
    expect(state.cylinder.s).toBeGreaterThan(state.hoop.s);

    expect(d.sphere.energyDriftPercent).toBeLessThan(0.05);
    expect(d.cylinder.energyDriftPercent).toBeLessThan(0.05);
    expect(d.hoop.energyDriftPercent).toBeLessThan(0.05);

    // Exact rotational kinetic energy ratios
    expect(d.sphere.rotationalFraction).toBeCloseTo(0.4 / 1.4, 4);
    expect(d.cylinder.rotationalFraction).toBeCloseTo(0.5 / 1.5, 4);
    expect(d.hoop.rotationalFraction).toBeCloseTo(0.5, 4);
  });
});
