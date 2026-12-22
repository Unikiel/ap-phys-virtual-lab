import { describe, expect, it } from 'vitest';
import {
  computeImpulseBumperDerived,
  createInitialImpulseBumperState,
  DEFAULT_IMPULSE_BUMPER_PARAMS,
  stepImpulseBumper,
  type ImpulseBumperParams,
} from './impulseBumper';

describe('Unit 4 Lab 4.1 — Impulse Force-Sensor & Bumper Physics', () => {
  it('verifies Impulse–Momentum Theorem J = ∫F dt = Δp to < 0.05% drift and exact elastic scaling', () => {
    const runCollision = (stiffness: number) => {
      const p: ImpulseBumperParams = {
        ...DEFAULT_IMPULSE_BUMPER_PARAMS,
        mass: 2.0,
        initialSpeed: 4.0,
        stiffness,
        dampingEnabled: false,
        frictionEnabled: false,
      };
      let s = createInitialImpulseBumperState(p);
      for (let i = 0; i < 960; i++) s = stepImpulseBumper(s, p, 1 / 480);
      return { state: s, derived: computeImpulseBumperDerived(s, p) };
    };

    const stiff = runCollision(800);
    const soft = runCollision(200);

    // Identical elastic Δp = -2 m v0 = -16 N·s
    expect(stiff.state.impulseIntegral).toBeCloseTo(-16.0, 1);
    expect(soft.state.impulseIntegral).toBeCloseTo(-16.0, 1);
    expect(stiff.derived.impulseDriftPercent).toBeLessThan(0.05);
    expect(soft.derived.impulseDriftPercent).toBeLessThan(0.05);

    // 4x softer bumper -> 2x contact duration and 0.5x peak force
    expect(soft.state.contactTime / stiff.state.contactTime).toBeCloseTo(2.0, 1);
    expect(soft.state.peakForce / stiff.state.peakForce).toBeCloseTo(0.5, 1);
  });

  it('excludes zero-force coast-out time from damped bumper contactTime and snaps friction zero-crossings', () => {
    const dampedParams: ImpulseBumperParams = {
      ...DEFAULT_IMPULSE_BUMPER_PARAMS,
      mass: 2.0,
      initialSpeed: 4.0,
      stiffness: 400,
      dampingEnabled: true,
      dampingRatio: 0.75,
      frictionEnabled: false,
    };

    let s = createInitialImpulseBumperState(dampedParams);
    let timeInsideBumperPos = 0;
    const dt = 1 / 480;
    for (let i = 0; i < 1200; i++) {
      s = stepImpulseBumper(s, dampedParams, dt);
      if (s.x > 4.0) timeInsideBumperPos += dt;
    }

    const d = computeImpulseBumperDerived(s, dampedParams);
    expect(s.contactTime).toBeGreaterThan(0);
    // Damped rebound loses wall force before x returns to BUMPER_FACE_X, so true force contactTime < geometric overlap time
    expect(s.contactTime).toBeLessThan(timeInsideBumperPos);
    expect(d.impulseDriftPercent).toBeLessThan(0.1);

    // Track friction zero-crossing snap stops cart cleanly at v = 0
    const fricParams: ImpulseBumperParams = {
      ...DEFAULT_IMPULSE_BUMPER_PARAMS,
      mass: 2.0,
      initialSpeed: 1.5,
      frictionEnabled: true,
      muK: 0.25,
    };
    let sFric = createInitialImpulseBumperState(fricParams);
    for (let i = 0; i < 960; i++) sFric = stepImpulseBumper(sFric, fricParams, dt);
    expect(sFric.v).toBe(0);
  });
});
