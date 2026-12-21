import { describe, expect, it } from 'vitest';
import {
  computeProjectile2DDerived,
  createInitialProjectile2DState,
  DEFAULT_PROJECTILE_2D_PARAMS,
  stepProjectile2D,
  type Projectile2DParams,
} from './projectile2D';

describe('Unit 1 Lab 1.2 — 2D Projectile & Relative Reference Frame Physics', () => {
  it('matches exact analytical range R = v0^2 sin(2θ) / g and equal complementary ranges (30° vs 60°)', () => {
    const runAngle = (angle: number) => {
      const p: Projectile2DParams = {
        ...DEFAULT_PROJECTILE_2D_PARAMS,
        mode: 'projectile',
        launchSpeed: 10.0,
        launchAngleDeg: angle,
        launchHeight: 0,
        gravity: 9.81,
        dragEnabled: false,
      };
      let s = createInitialProjectile2DState(p);
      for (let i = 0; i < 1200 && !s.landed; i++) {
        s = stepProjectile2D(s, p, 1 / 240);
      }
      return { state: s, derived: computeProjectile2DDerived(s, p) };
    };

    const r30 = runAngle(30);
    const r60 = runAngle(60);

    const exactRange = (10 * 10 * Math.sin((60 * Math.PI) / 180)) / 9.81;
    expect(r30.state.x).toBeCloseTo(exactRange, 2);
    expect(r60.state.x).toBeCloseTo(exactRange, 2);
    expect(r60.state.t).toBeGreaterThan(r30.state.t);
    expect(r30.derived.rangeDriftPercent).toBeLessThan(0.05);
  });

  it('lands directly back inside the moving cart in Relative Frame mode (Galilean invariance)', () => {
    const p: Projectile2DParams = {
      ...DEFAULT_PROJECTILE_2D_PARAMS,
      mode: 'relative-frame',
      launchSpeed: 10.0,
      cartVelocity: 3.5,
      dragEnabled: false,
    };
    let s = createInitialProjectile2DState(p);
    for (let i = 0; i < 1200 && !s.landed; i++) {
      s = stepProjectile2D(s, p, 1 / 240);
    }
    expect(s.landed).toBe(true);
    expect(Math.abs(s.x - s.cartX)).toBeLessThan(0.005);
  });
});
