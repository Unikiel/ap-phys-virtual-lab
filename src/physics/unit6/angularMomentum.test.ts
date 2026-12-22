import { describe, expect, it } from 'vitest';
import {
  computeAngularMomentumDerived,
  createInitialAngularMomentumState,
  DEFAULT_ANGULAR_MOMENTUM_PARAMS,
  KEPLER_MIN_R,
  stepAngularMomentum,
} from './angularMomentum';

describe('Unit 6.2 — Angular Momentum Conservation & Kepler Orbit Engine', () => {
  it('strictly conserves L while increasing omega and K_rot when sliding masses inward', () => {
    const pOuter = { ...DEFAULT_ANGULAR_MOMENTUM_PARAMS, sliderRadius: 1.2, dragEnabled: false };
    let state = createInitialAngularMomentumState(pOuter);
    const dOuter = computeAngularMomentumDerived(state, pOuter);

    // Pull masses inward to half radius mid-run
    const pInner = { ...pOuter, sliderRadius: 0.4 };
    for (let i = 0; i < 120; i++) {
      state = stepAngularMomentum(state, pInner, 1 / 240);
    }
    const dInner = computeAngularMomentumDerived(state, pInner);

    expect(dInner.lDriftPercent).toBeLessThan(0.001);
    expect(dInner.omega).toBeCloseTo(state.lInitial / dInner.inertia, 5);
    expect(dInner.omega).toBeGreaterThan(dOuter.omega);
    expect(dInner.kRot).toBeGreaterThan(dOuter.kRot);
  });

  it('conserves angular momentum and total mechanical energy in an elliptical Kepler orbit', () => {
    const params = {
      ...DEFAULT_ANGULAR_MOMENTUM_PARAMS,
      mode: 'kepler-orbit' as const,
      orbitR0: 2.8,
      orbitV0: 2.0, // sub-circular -> elliptical orbit dipping inward
      centralMu: 16.0,
    };
    let state = createInitialAngularMomentumState(params);
    let minR = params.orbitR0;
    let maxSpeed = params.orbitV0;

    for (let i = 0; i < 960; i++) {
      state = stepAngularMomentum(state, params, 1 / 240);
      const d = computeAngularMomentumDerived(state, params);
      if (d.r < minR) minR = d.r;
      if (d.speed > maxSpeed) maxSpeed = d.speed;
    }

    const finalDerived = computeAngularMomentumDerived(state, params);
    expect(minR).toBeLessThan(params.orbitR0 - 0.5);
    expect(maxSpeed).toBeGreaterThan(params.orbitV0 + 0.5);
    expect(finalDerived.orbitLDriftPercent).toBeLessThan(0.05);
    expect(finalDerived.orbitEDriftPercent).toBeLessThan(0.05);
  });

  it('strictly conserves E = K + U through periapsis on a highly eccentric grazing orbit', () => {
    // Periapsis r_p ≈ 0.645 m (> KEPLER_MIN_R = 0.54 m)
    const params = {
      ...DEFAULT_ANGULAR_MOMENTUM_PARAMS,
      mode: 'kepler-orbit' as const,
      orbitR0: 3.4,
      orbitV0: 1.5,
      centralMu: 24.0,
    };
    let state = createInitialAngularMomentumState(params);
    let minR = params.orbitR0;
    let maxEDrift = 0;

    for (let i = 0; i < 1600; i++) {
      state = stepAngularMomentum(state, params, 1 / 240);
      const d = computeAngularMomentumDerived(state, params);
      if (d.r < minR) minR = d.r;
      if (d.orbitEDriftPercent > maxEDrift) maxEDrift = d.orbitEDriftPercent;
    }

    expect(state.impactedStar).toBe(false);
    expect(minR).toBeGreaterThan(KEPLER_MIN_R);
    expect(minR).toBeLessThan(0.75);
    expect(maxEDrift).toBeLessThan(0.05);
  });

  it('stops integration cleanly at stellar surface contact (r <= 0.54) instead of flying through the star', () => {
    const params = {
      ...DEFAULT_ANGULAR_MOMENTUM_PARAMS,
      mode: 'kepler-orbit' as const,
      orbitR0: 1.8,
      orbitV0: 1.5,
      centralMu: 24.0, // plunging orbit with r_p ≈ 0.17 < 0.54
    };
    let state = createInitialAngularMomentumState(params);
    for (let i = 0; i < 600; i++) {
      state = stepAngularMomentum(state, params, 1 / 240);
    }

    expect(state.impactedStar).toBe(true);
    const d = computeAngularMomentumDerived(state, params);
    expect(d.r).toBeCloseTo(KEPLER_MIN_R, 5);
    expect(d.speed).toBe(0);

    const tImpact = state.t;
    const afterImpact = stepAngularMomentum(state, params, 1 / 240);
    expect(afterImpact.t).toBe(tImpact);
  });
});
