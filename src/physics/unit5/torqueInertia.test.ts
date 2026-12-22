import { describe, expect, it } from 'vitest';
import {
  computeTorqueInertiaDerived,
  createInitialTorqueInertiaState,
  DEFAULT_TORQUE_INERTIA_PARAMS,
  stepTorqueInertia,
} from './torqueInertia';

describe('Unit 5 Lab 5.2 — Torque Balance & Massive Pulley Dynamics', () => {
  it('achieves exact rotational equilibrium Στ = 0 when m1*r1 = m2*r2', () => {
    const p = { ...DEFAULT_TORQUE_INERTIA_PARAMS, mode: 'beam-balance' as const, m1: 4.0, r1: 0.75, m2: 2.0, r2: 1.5 };
    const d = computeTorqueInertiaDerived(createInitialTorqueInertiaState(), p);
    expect(d.tauNet).toBeCloseTo(0, 5);
    expect(d.isBalanced).toBe(true);
  });

  it('matches exact massive-pulley acceleration a = mg/(m + cM) for solid disk vs hollow hoop', () => {
    const base = { ...DEFAULT_TORQUE_INERTIA_PARAMS, mode: 'massive-pulley' as const, m1: 2.0, m2: 4.0, pulleyRadius: 0.5, gravity: 9.81, dampingEnabled: false };
    const disk = computeTorqueInertiaDerived(createInitialTorqueInertiaState(), { ...base, pulleyShape: 'solid-disk' });
    const hoop = computeTorqueInertiaDerived(createInitialTorqueInertiaState(), { ...base, pulleyShape: 'hollow-hoop' });

    expect(disk.linearAccel).toBeCloseTo((2 * 9.81) / (2 + 0.5 * 4), 4);
    expect(hoop.linearAccel).toBeCloseTo((2 * 9.81) / (2 + 1.0 * 4), 4);
    expect(disk.linearAccel).toBeGreaterThan(hoop.linearAccel);
    expect(disk.tauNet).toBeCloseTo(disk.inertiaTotal * disk.alpha, 4);
  });

  it('satisfies tauNet === I * alpha identically with viscous bearing damping enabled', () => {
    const p = {
      ...DEFAULT_TORQUE_INERTIA_PARAMS,
      mode: 'massive-pulley' as const,
      m1: 3.0,
      m2: 4.0,
      pulleyRadius: 0.5,
      pulleyShape: 'solid-disk' as const,
      gravity: 9.81,
      dampingEnabled: true,
    };
    let state = createInitialTorqueInertiaState();
    for (let i = 0; i < 60; i++) {
      state = stepTorqueInertia(state, p, 1 / 240);
    }
    const d = computeTorqueInertiaDerived(state, p);

    expect(state.omega).toBeGreaterThan(0);
    expect(d.tau2).toBeLessThan(0);
    expect(d.tauNet).toBeCloseTo(d.tau1 + d.tau2, 10);
    expect(d.tauNet).toBeCloseTo(d.inertiaTotal * d.alpha, 10);
  });

  it('zeros accel, alpha, tension, and torques when hanging mass rests on the floor (dropS >= 2.2)', () => {
    const p = {
      ...DEFAULT_TORQUE_INERTIA_PARAMS,
      mode: 'massive-pulley' as const,
      m1: 4.0,
      m2: 2.0,
      pulleyRadius: 0.5,
      dampingEnabled: true,
    };
    let state = createInitialTorqueInertiaState();
    for (let i = 0; i < 1200; i++) {
      state = stepTorqueInertia(state, p, 1 / 240);
    }
    expect(state.dropS).toBeCloseTo(2.2, 6);
    expect(state.omega).toBe(0);

    const tAtStop = state.t;
    const afterStop = stepTorqueInertia(state, p, 1 / 240);
    expect(afterStop.t).toBe(tAtStop);

    const d = computeTorqueInertiaDerived(state, p);
    expect(d.linearAccel).toBe(0);
    expect(d.alpha).toBe(0);
    expect(d.tension).toBe(0);
    expect(d.tau1).toBe(0);
    expect(d.tau2).toBe(0);
    expect(d.tauNet).toBe(0);
  });
});
