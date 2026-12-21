import { describe, expect, it } from 'vitest';
import {
  computeTorqueInertiaDerived,
  createInitialTorqueInertiaState,
  DEFAULT_TORQUE_INERTIA_PARAMS,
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
});
