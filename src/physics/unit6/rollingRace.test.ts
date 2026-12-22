import { describe, expect, it } from 'vitest';
import {
  computeRollingRaceDerived,
  createInitialRollingRaceState,
  DEFAULT_ROLLING_RACE_PARAMS,
  MAX_PATH_S,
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

  it('transfers kinetic energy to thermal energy on bumper stop with ~0% energy drift', () => {
    const params = { ...DEFAULT_ROLLING_RACE_PARAMS, inclineDeg: 25, rollingResistanceEnabled: false };
    let state = createInitialRollingRaceState();
    const dt = 1 / 240;

    // Run until all three bodies reach the end bumper
    for (let i = 0; i < 1600; i++) {
      state = stepRollingRace(state, params, dt);
    }

    const d = computeRollingRaceDerived(state, params);
    expect(state.sphere.s).toBe(MAX_PATH_S);
    expect(state.cylinder.s).toBe(MAX_PATH_S);
    expect(state.hoop.s).toBe(MAX_PATH_S);
    expect(state.sphere.v).toBe(0);
    expect(state.cylinder.v).toBe(0);
    expect(state.hoop.v).toBe(0);

    expect(d.sphere.eThermal).toBeCloseTo(d.sphere.eInitial, 6);
    expect(d.sphere.energyDriftPercent).toBeLessThan(0.001);
    expect(d.cylinder.energyDriftPercent).toBeLessThan(0.001);
    expect(d.hoop.energyDriftPercent).toBeLessThan(0.001);
  });

  it('computes consistent static friction f_s = cMa across ramp and flat runout', () => {
    const params = {
      ...DEFAULT_ROLLING_RACE_PARAMS,
      inclineDeg: 28,
      rollingResistanceEnabled: true,
      muRolling: 0.08,
    };
    let state = createInitialRollingRaceState();
    // Advance until sphere is on the flat runout and still moving
    for (let i = 0; i < 520; i++) {
      state = stepRollingRace(state, params, 1 / 240);
    }
    expect(state.sphere.s).toBeGreaterThan(RAMP_LENGTH);
    expect(state.sphere.s).toBeLessThan(MAX_PATH_S);
    expect(state.sphere.v).toBeGreaterThan(0.1);

    const d = computeRollingRaceDerived(state, params);
    expect(d.sphere.accel).toBeLessThan(0);
    expect(d.sphere.staticFriction).toBeCloseTo(
      d.sphere.shapeFactor * params.mass * d.sphere.accel,
      10,
    );
    expect(d.sphere.staticFriction).toBeLessThan(0);
  });
});
