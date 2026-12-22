import { describe, expect, it } from 'vitest';
import {
  computeKinematics1DDerived,
  createInitialKinematics1DState,
  DEFAULT_KINEMATICS_1D_PARAMS,
  stepKinematics1D,
  type Kinematics1DParams,
} from './kinematics1D';

describe('Unit 1 Lab 1.1 — 1D Kinematics Track & Drop Tower Physics', () => {
  it('matches exact uniform acceleration equations x = x0 + v0*t + 0.5*a*t^2 and turning point', () => {
    const params: Kinematics1DParams = {
      ...DEFAULT_KINEMATICS_1D_PARAMS,
      mode: 'cart-track',
      x0: 0,
      v0: 6.0,
      ax: -3.0,
      dragEnabled: false,
      frictionEnabled: false,
    };

    let state = createInitialKinematics1DState(params);
    // Run to t = 2.0 s (exact turning point: v = 0, x = 6.0 m)
    for (let i = 0; i < 480; i++) state = stepKinematics1D(state, params, 1 / 240);
    expect(state.vel).toBeCloseTo(0, 3);
    expect(state.pos).toBeCloseTo(6.0, 3);

    // Run another 2.0 s to t = 4.0 s: net displacement = 0, scalar distance = 12.0 m
    for (let i = 0; i < 480; i++) state = stepKinematics1D(state, params, 1 / 240);
    const derived = computeKinematics1DDerived(state, params);
    expect(derived.displacement).toBeCloseTo(0, 3);
    expect(state.distanceTraveled).toBeCloseTo(12.0, 2);
    expect(derived.kinematicDriftPercent).toBeLessThan(0.01);
  });

  it('approaches exact terminal speed v_T = sqrt(mg / c_d) in Free-Fall with quadratic air drag', () => {
    const params: Kinematics1DParams = {
      ...DEFAULT_KINEMATICS_1D_PARAMS,
      mode: 'free-fall',
      x0: 120,
      v0: 0,
      gravity: 9.81,
      mass: 2.0,
      dragEnabled: true,
      dragCoeff: 0.4,
    };

    let state = createInitialKinematics1DState(params);
    const vTerminal = Math.sqrt((params.mass * params.gravity) / params.dragCoeff);
    for (let i = 0; i < 1200; i++) {
      state = stepKinematics1D(state, params, 1 / 240);
    }

    expect(Math.abs(state.vel)).toBeCloseTo(vTerminal, 1);
  });

  it('stops cleanly at v = 0 under rolling friction without RK4 zero-crossing chatter', () => {
    const params: Kinematics1DParams = {
      ...DEFAULT_KINEMATICS_1D_PARAMS,
      mode: 'cart-track',
      x0: 0,
      v0: 1.0,
      ax: 0,
      gravity: 9.81,
      frictionEnabled: true,
      muR: 0.15,
    };

    let state = createInitialKinematics1DState(params);
    for (let i = 0; i < 480; i++) {
      state = stepKinematics1D(state, params, 1 / 240);
    }

    const derived = computeKinematics1DDerived(state, params);
    expect(state.vel).toBe(0);
    expect(derived.accel).toBe(0);

    // Further steps must keep the cart completely stationary
    const stoppedPos = state.pos;
    for (let i = 0; i < 120; i++) {
      state = stepKinematics1D(state, params, 1 / 240);
      expect(state.vel).toBe(0);
      expect(state.pos).toBe(stoppedPos);
    }
  });
});
