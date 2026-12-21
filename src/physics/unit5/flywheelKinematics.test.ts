import { describe, expect, it } from 'vitest';
import {
  computeFlywheelDerived,
  createInitialFlywheelState,
  DEFAULT_FLYWHEEL_PARAMS,
  stepFlywheel,
} from './flywheelKinematics';

describe('Unit 5 Lab 5.1 — Rotational Kinematics & Flywheel Physics', () => {
  it('matches exact angular kinematics θ = ω0*t + 0.5*α*t² and no-slip rim coupling v_T = rω, a_c = rω²', () => {
    const p = { ...DEFAULT_FLYWHEEL_PARAMS, omega0: 0, alpha: 2.0, probeRadius: 0.8, dampingEnabled: false };
    let s = createInitialFlywheelState(p);
    for (let i = 0; i < 720; i++) s = stepFlywheel(s, p, 1 / 240); // t = 3.0 s
    const d = computeFlywheelDerived(s, p);

    expect(s.theta).toBeCloseTo(9.0, 3);
    expect(s.omega).toBeCloseTo(6.0, 3);
    expect(d.vTangential).toBeCloseTo(0.8 * 6.0, 3);
    expect(d.aTangential).toBeCloseTo(0.8 * 2.0, 3);
    expect(d.aCentripetal).toBeCloseTo(0.8 * 36.0, 2);
    expect(d.kinematicDriftPercent).toBeLessThan(0.01);
  });
});
