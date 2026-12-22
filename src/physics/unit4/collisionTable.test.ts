import { describe, expect, it } from 'vitest';
import {
  computeCollisionDerived,
  createInitialCollisionState,
  DEFAULT_COLLISION_PARAMS,
  stepCollisionTable,
  type CollisionTableParams,
} from './collisionTable';

describe('Unit 4 Lab 4.2 — 1D & 2D Elastic / Inelastic Collision Table Physics', () => {
  it('conserves both momentum and kinetic energy for 1D elastic collision (e = 1)', () => {
    const p: CollisionTableParams = {
      ...DEFAULT_COLLISION_PARAMS,
      mode: '1d-collision',
      m1: 2.0,
      m2: 4.0,
      v1x0: 6.0,
      v2x0: 0,
      restitution: 1.0,
      frictionEnabled: false,
    };

    let s = createInitialCollisionState(p);
    // Run 200 steps (~0.83 s): past the t ≈ 0.42 s impact and before Cart 2 reaches the x = 5.5 m bumper
    for (let i = 0; i < 200; i++) s = stepCollisionTable(s, p, 1 / 240);
    const d = computeCollisionDerived(s, p);

    expect(s.collided).toBe(true);
    // Exact 1D elastic formulas: v1f = (m1-m2)/(m1+m2)*v1i = -2, v2f = 2*m1/(m1+m2)*v1i = 4
    expect(s.vx1).toBeCloseTo(-2.0, 3);
    expect(s.vx2).toBeCloseTo(4.0, 3);
    expect(d.momentumDriftPercent).toBeLessThan(0.001);
    expect(d.kLostPercent).toBeLessThan(0.01);
  });

  it('conserves momentum while losing exactly 50% K in equal-mass completely inelastic hit (e = 0)', () => {
    const p: CollisionTableParams = {
      ...DEFAULT_COLLISION_PARAMS,
      mode: '1d-collision',
      m1: 2.0,
      m2: 2.0,
      v1x0: 4.0,
      v2x0: 0,
      restitution: 0.0,
      frictionEnabled: false,
    };

    let s = createInitialCollisionState(p);
    // Run 200 steps (~0.83 s): past the t ≈ 0.42 s impact and before Cart 2 reaches the x = 5.5 m bumper
    for (let i = 0; i < 200; i++) s = stepCollisionTable(s, p, 1 / 240);
    const d = computeCollisionDerived(s, p);

    expect(s.collided).toBe(true);
    expect(s.vx1).toBeCloseTo(2.0, 3);
    expect(s.vx2).toBeCloseTo(2.0, 3);
    expect(d.vxCm).toBeCloseTo(2.0, 4);
    expect(d.momentumDriftPercent).toBeLessThan(0.001);
    expect(d.kLostPercent).toBeCloseTo(50.0, 1);
  });

  it('conserves both px and pz independently in a 2D glancing elastic collision', () => {
    const p: CollisionTableParams = {
      ...DEFAULT_COLLISION_PARAMS,
      mode: '2d-glancing',
      m1: 2.0,
      m2: 2.0,
      v1x0: 4.0,
      v2x0: 0,
      impactOffsetZ: 0.32,
      restitution: 1.0,
      frictionEnabled: false,
    };

    let s = createInitialCollisionState(p);
    // Run 200 steps (~0.83 s): past the t ≈ 0.42 s impact and before Cart 2 reaches the x = 5.5 m bumper
    for (let i = 0; i < 200; i++) s = stepCollisionTable(s, p, 1 / 240);
    const d = computeCollisionDerived(s, p);

    expect(s.collided).toBe(true);
    expect(Math.abs(d.p1z)).toBeGreaterThan(0.5);
    expect(d.p1z + d.p2z).toBeCloseTo(0, 4);
    expect(d.momentumDriftPercent).toBeLessThan(0.001);
    expect(d.kLostPercent).toBeLessThan(0.01);
  });

  it('freezes cleanly with reachedEdge = true at table bounds while preserving closed-system p and K', () => {
    const p: CollisionTableParams = {
      ...DEFAULT_COLLISION_PARAMS,
      mode: '1d-collision',
      m1: 2.0,
      m2: 2.0,
      v1x0: 6.0,
      v2x0: 0,
      restitution: 1.0,
      frictionEnabled: false,
    };

    let s = createInitialCollisionState(p);
    // Run long enough for Puck 2 to reach x = +5.5 m edge after elastic collision
    for (let i = 0; i < 960; i++) s = stepCollisionTable(s, p, 1 / 240);
    expect(s.collided).toBe(true);
    expect(s.reachedEdge).toBe(true);

    const d = computeCollisionDerived(s, p);
    expect(d.momentumDriftPercent).toBeLessThan(0.001);
    expect(d.kLostPercent).toBeLessThan(0.01);

    // Subsequent steps remain frozen cleanly
    const tFrozen = s.t;
    s = stepCollisionTable(s, p, 1 / 240);
    expect(s.t).toBe(tFrozen);
  });
});
