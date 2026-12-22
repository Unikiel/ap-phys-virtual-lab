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

  it('lands directly back inside the moving cart with pure vertical motion in Cart Frame and exact launchSpeed', () => {
    const p: Projectile2DParams = {
      ...DEFAULT_PROJECTILE_2D_PARAMS,
      mode: 'relative-frame',
      launchSpeed: 10.0,
      cartVelocity: 3.5,
      gravity: 9.81,
      dragEnabled: false,
    };
    let s = createInitialProjectile2DState(p);
    // No hidden 0.85 multiplier: vertical launch speed equals params.launchSpeed exactly
    expect(s.vy).toBeCloseTo(p.launchSpeed, 6);

    let maxCartFrameDx = 0;
    for (let i = 0; i < 1200 && !s.landed; i++) {
      s = stepProjectile2D(s, p, 1 / 240);
      maxCartFrameDx = Math.max(maxCartFrameDx, Math.abs(s.x - s.cartX));
    }
    expect(s.landed).toBe(true);
    // In cart frame (p.x - p.cartX), trajectory is a pure vertical line (Δx_rel ≈ 0 at every step)
    expect(maxCartFrameDx).toBeLessThan(0.005);
    expect(s.maxY).toBeCloseTo(0.55 + (p.launchSpeed * p.launchSpeed) / (2 * p.gravity), 2);
    // Interpolated landing velocity matches symmetric impact speed -v0
    expect(s.vy).toBeCloseTo(-p.launchSpeed, 2);
  });

  it('supports angled Galilean velocity addition in relative-frame mode (vx = v_cart + v0 cos θ_rel)', () => {
    const p: Projectile2DParams = {
      ...DEFAULT_PROJECTILE_2D_PARAMS,
      mode: 'relative-frame',
      launchSpeed: 10.0,
      cartLaunchAngleDeg: 60,
      cartVelocity: 3.0,
      gravity: 9.81,
      dragEnabled: false,
    };
    let s = createInitialProjectile2DState(p);
    expect(s.vx).toBeCloseTo(3.0 + 10.0 * Math.cos(Math.PI / 3), 5);
    expect(s.vy).toBeCloseTo(10.0 * Math.sin(Math.PI / 3), 5);
    for (let i = 0; i < 1200 && !s.landed; i++) {
      s = stepProjectile2D(s, p, 1 / 240);
    }
    expect(s.landed).toBe(true);
    const derived = computeProjectile2DDerived(s, p);
    expect(s.x).toBeCloseTo(derived.analyticalRange, 2);
    expect(derived.relVx).toBeCloseTo(5.0, 2);
  });

  it('handles immediate ground contact when launched horizontally from ground level (y0 = 0, θ = 0)', () => {
    const p: Projectile2DParams = {
      ...DEFAULT_PROJECTILE_2D_PARAMS,
      mode: 'projectile',
      launchSpeed: 8.0,
      launchAngleDeg: 0,
      launchHeight: 0,
      dragEnabled: false,
    };
    const s0 = createInitialProjectile2DState(p);
    expect(s0.landed).toBe(true);
    const s1 = stepProjectile2D(s0, p, 1 / 240);
    expect(s1.landed).toBe(true);
    expect(s1.y).toBe(0);
  });
});
