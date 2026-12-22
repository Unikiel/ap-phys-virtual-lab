import { describe, expect, it } from 'vitest';
import {
  ATWOOD_MAX_TRAVEL,
  CLASSIC_MAX_TRAVEL,
  computeDynamicsBenchDerived,
  createInitialDynamicsBenchState,
  DEFAULT_DYNAMICS_BENCH_PARAMS,
  INCLINE_RAMP_LEN,
  stepDynamicsBench,
  type DynamicsBenchParams,
} from './dynamicsBench';

describe('Unit 2 Lab 2.1 — Classic Atwood, Modified Atwood & Spring-Incline Dynamics', () => {
  it('matches exact Classic Vertical Atwood acceleration a = (m2-m1)g/(m1+m2) and tension T = 2*m1*m2*g/(m1+m2)', () => {
    const params: DynamicsBenchParams = {
      ...DEFAULT_DYNAMICS_BENCH_PARAMS,
      mode: 'classic-atwood',
      m1: 2.0,
      m2: 3.0,
      gravity: 9.81,
      dampingEnabled: false,
    };

    const s0 = createInitialDynamicsBenchState();
    const d0 = computeDynamicsBenchDerived(s0, params);

    const exactA = ((params.m2 - params.m1) * params.gravity) / (params.m1 + params.m2);
    const exactT = (2 * params.m1 * params.m2 * params.gravity) / (params.m1 + params.m2);

    expect(d0.accel).toBeCloseTo(exactA, 4);
    expect(d0.tension).toBeCloseTo(exactT, 4);
    expect(d0.tension).toBeGreaterThan(params.m1 * params.gravity);
    expect(d0.tension).toBeLessThan(params.m2 * params.gravity);

    // Equal masses remain in static translational equilibrium (a = 0, T = m*g)
    const eqParams = { ...params, m1: 3.0, m2: 3.0 };
    const dEq = computeDynamicsBenchDerived(s0, eqParams);
    expect(dEq.accel).toBeCloseTo(0, 5);
    expect(dEq.tension).toBeCloseTo(3.0 * params.gravity, 4);
  });

  it('matches exact Modified Atwood acceleration a = m2*g / (m1 + m2) and tension T = m1*m2*g / (m1 + m2)', () => {
    const params: DynamicsBenchParams = {
      ...DEFAULT_DYNAMICS_BENCH_PARAMS,
      mode: 'atwood',
      m1: 3.0,
      m2: 2.0,
      gravity: 9.81,
      frictionEnabled: false,
    };

    const s0 = createInitialDynamicsBenchState();
    const d0 = computeDynamicsBenchDerived(s0, params);

    const exactA = (params.m2 * params.gravity) / (params.m1 + params.m2);
    const exactT = (params.m1 * params.m2 * params.gravity) / (params.m1 + params.m2);

    expect(d0.accel).toBeCloseTo(exactA, 4);
    expect(d0.tension).toBeCloseTo(exactT, 4);
    expect(d0.tension).toBeLessThan(params.m2 * params.gravity);
  });

  it('holds Modified Atwood in static equilibrium when muS >= m2 / m1', () => {
    const heldParams: DynamicsBenchParams = {
      ...DEFAULT_DYNAMICS_BENCH_PARAMS,
      mode: 'atwood',
      m1: 4.0,
      m2: 1.0,
      frictionEnabled: true,
      muS: 0.3, // > 0.25 threshold
      muK: 0.2,
    };

    let s = createInitialDynamicsBenchState();
    for (let i = 0; i < 120; i++) s = stepDynamicsBench(s, heldParams, 1 / 240);
    const d = computeDynamicsBenchDerived(s, heldParams);
    expect(d.isStaticHeld).toBe(true);
    expect(s.s).toBeCloseTo(0, 5);
  });

  it('oscillates symmetrically around equilibrium stretch Δx_eq = m*g*sin(θ)/k on frictionless spring incline', () => {
    const params: DynamicsBenchParams = {
      ...DEFAULT_DYNAMICS_BENCH_PARAMS,
      mode: 'incline-spring',
      m1: 2.0,
      inclineDeg: 30,
      springK: 80,
      gravity: 9.81,
      frictionEnabled: false,
    };

    const exactEq = (params.m1 * params.gravity * 0.5) / params.springK;
    let s = createInitialDynamicsBenchState();
    let maxS = 0;
    for (let i = 0; i < 720; i++) {
      s = stepDynamicsBench(s, params, 1 / 240);
      maxS = Math.max(maxS, s.s);
    }
    // Starting from unstretched s = 0, maximum stretch is exactly 2 * Δx_eq
    expect(maxS).toBeCloseTo(2 * exactEq, 2);
    expect(INCLINE_RAMP_LEN).toBe(5.2);
  });

  it('freezes cleanly with zero accel and static tension at mechanical end-stops across modes', () => {
    // Classic Atwood hitting +CLASSIC_MAX_TRAVEL (m2 > m1)
    const classicP: DynamicsBenchParams = {
      ...DEFAULT_DYNAMICS_BENCH_PARAMS,
      mode: 'classic-atwood',
      m1: 2.0,
      m2: 5.0,
      gravity: 9.81,
    };
    let sClassic = createInitialDynamicsBenchState();
    for (let i = 0; i < 600; i++) sClassic = stepDynamicsBench(sClassic, classicP, 1 / 240);
    expect(sClassic.s).toBeCloseTo(CLASSIC_MAX_TRAVEL, 6);
    expect(sClassic.v).toBe(0);
    const tFrozen = sClassic.t;
    sClassic = stepDynamicsBench(sClassic, classicP, 1 / 240);
    expect(sClassic.t).toBe(tFrozen);
    const dClassic = computeDynamicsBenchDerived(sClassic, classicP);
    expect(dClassic.accel).toBe(0);
    expect(dClassic.isStaticHeld).toBe(true);
    expect(dClassic.tension).toBeCloseTo(classicP.m1 * classicP.gravity, 4);

    // Reversing mass imbalance frees it from the end-stop cleanly
    const reversedP = { ...classicP, m1: 5.0, m2: 2.0 };
    const sResumed = stepDynamicsBench(sClassic, reversedP, 1 / 240);
    expect(sResumed.v).toBeLessThan(0);

    // Modified Atwood hitting ATWOOD_MAX_TRAVEL
    const atwoodP: DynamicsBenchParams = {
      ...DEFAULT_DYNAMICS_BENCH_PARAMS,
      mode: 'atwood',
      m1: 2.0,
      m2: 4.0,
      gravity: 9.81,
    };
    let sAtwood = createInitialDynamicsBenchState();
    for (let i = 0; i < 600; i++) sAtwood = stepDynamicsBench(sAtwood, atwoodP, 1 / 240);
    expect(sAtwood.s).toBeCloseTo(ATWOOD_MAX_TRAVEL, 6);
    expect(sAtwood.v).toBe(0);
    const dAtwood = computeDynamicsBenchDerived(sAtwood, atwoodP);
    expect(dAtwood.accel).toBe(0);
    expect(dAtwood.tension).toBeCloseTo(atwoodP.m2 * atwoodP.gravity, 4);
  });
});
