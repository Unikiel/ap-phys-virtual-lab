import { describe, expect, it } from 'vitest';
import {
  computeSpringRampDerived,
  createInitialSpringRampState,
  DEFAULT_SPRING_RAMP_PARAMS,
  GRAVITY_GM,
  GRAVITY_LAUNCH_R,
  stepSpringRamp,
  type SpringRampParams,
} from './springRamp';

describe('Unit 3 Lab 3.1 — Spring-Ramp, Potential Well & Universal Gravity Well Physics', () => {
  it('conserves mechanical energy to < 0.05% drift and matches analytical peak height Δy_max = k(Δx)² / (2mg)', () => {
    const params: SpringRampParams = {
      ...DEFAULT_SPRING_RAMP_PARAMS,
      mode: 'spring-ramp',
      mass: 2.0,
      springK: 200,
      compression: 0.7,
      rampAngleDeg: 30,
      gravity: 9.81,
      frictionEnabled: false,
      dragEnabled: false,
    };

    const analyticalPeakY =
      (0.5 * params.springK * params.compression * params.compression) /
      (params.mass * params.gravity);

    let state = createInitialSpringRampState(params);
    const dt = 1 / 240;
    let maxDrift = 0;

    for (let i = 0; i < 1200; i++) {
      state = stepSpringRamp(state, params, dt);
      const d = computeSpringRampDerived(state, params);
      maxDrift = Math.max(maxDrift, d.driftPercent);
    }

    expect(state.peakY).toBeCloseTo(analyticalPeakY, 2);
    expect(maxDrift).toBeLessThan(0.05);
  });

  it('quadruples peak height when spring compression doubles (AP Prompt 3.1 scaling verification)', () => {
    const baseParams: SpringRampParams = {
      ...DEFAULT_SPRING_RAMP_PARAMS,
      mode: 'spring-ramp',
      mass: 2.0,
      springK: 160,
      compression: 0.4,
      rampAngleDeg: 25,
      frictionEnabled: false,
      dragEnabled: false,
    };
    const doubleParams: SpringRampParams = { ...baseParams, compression: 0.8 };

    const runPeak = (p: SpringRampParams) => {
      let s = createInitialSpringRampState(p);
      for (let i = 0; i < 1200; i++) s = stepSpringRamp(s, p, 1 / 240);
      return s.peakY;
    };

    const peak1 = runPeak(baseParams);
    const peak2 = runPeak(doubleParams);
    expect(peak2 / peak1).toBeCloseTo(4.0, 2);
  });

  it('accounts for all dissipated mechanical energy as thermal energy when kinetic friction is enabled', () => {
    const params: SpringRampParams = {
      ...DEFAULT_SPRING_RAMP_PARAMS,
      mode: 'spring-ramp',
      mass: 2.0,
      springK: 220,
      compression: 0.8,
      rampAngleDeg: 25,
      frictionEnabled: true,
      muK: 0.2,
      dragEnabled: false,
    };

    let state = createInitialSpringRampState(params);
    for (let i = 0; i < 720; i++) {
      state = stepSpringRamp(state, params, 1 / 240);
    }
    const derived = computeSpringRampDerived(state, params);

    expect(state.eThermal).toBeGreaterThan(5.0);
    expect(derived.eMech).toBeLessThan(state.eInitial);
    // Total closed-system energy E_mech + E_th matches E_initial within 0.1%
    expect(derived.driftPercent).toBeLessThan(0.1);
  });

  it('conserves mechanical energy along the curved Roller-Coaster Potential Well to < 0.05%', () => {
    const params: SpringRampParams = {
      ...DEFAULT_SPRING_RAMP_PARAMS,
      mode: 'potential-well',
      mass: 1.5,
      initialSpeed: 6.0,
      frictionEnabled: false,
      dragEnabled: false,
    };

    let state = createInitialSpringRampState(params);
    let maxDrift = 0;
    for (let i = 0; i < 1200; i++) {
      state = stepSpringRamp(state, params, 1 / 240);
      const d = computeSpringRampDerived(state, params);
      maxDrift = Math.max(maxDrift, d.driftPercent);
    }
    expect(maxDrift).toBeLessThan(0.05);
  });

  it('matches exact turning point r_max = -GMm / E for bound trajectory in Universal Gravity Well', () => {
    const params: SpringRampParams = {
      ...DEFAULT_SPRING_RAMP_PARAMS,
      mode: 'gravity-well',
      mass: 3.0,
      initialSpeed: 6.0, // Below v_esc = sqrt(2*40/1.4) ≈ 7.559 m/s
      frictionEnabled: false,
      dragEnabled: false,
    };

    let state = createInitialSpringRampState(params);
    const e0 =
      0.5 * params.mass * params.initialSpeed * params.initialSpeed -
      (GRAVITY_GM * params.mass) / GRAVITY_LAUNCH_R;
    expect(e0).toBeLessThan(0);
    const analyticalRMax = -(GRAVITY_GM * params.mass) / e0;

    for (let i = 0; i < 2000; i++) {
      state = stepSpringRamp(state, params, 1 / 240);
    }
    const derived = computeSpringRampDerived(state, params);

    expect(state.peakY).toBeCloseTo(analyticalRMax, 2);
    expect(derived.driftPercent).toBeLessThan(0.05);
  });
});
