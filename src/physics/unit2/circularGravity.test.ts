import { describe, expect, it } from 'vitest';
import {
  computeCircularGravityDerived,
  createInitialCircularGravityState,
  DEFAULT_CIRCULAR_GRAVITY_PARAMS,
  stepCircularGravity,
  type CircularGravityParams,
} from './circularGravity';

describe('Unit 2 Lab 2.2 — Conical, Vertical Circle, Banked Curve & Gravity Orbits', () => {
  it('satisfies exact conical pendulum equilibrium cos(θ) = g/(Lω²) and T·sin(θ) = mv²/r', () => {
    const params: CircularGravityParams = {
      ...DEFAULT_CIRCULAR_GRAVITY_PARAMS,
      mode: 'conical',
      mass: 2.0,
      tetherLength: 2.0,
      angularSpeed: 3.5,
      gravity: 9.81,
    };
    const s = createInitialCircularGravityState(params);
    const d = computeCircularGravityDerived(s, params);

    expect(Math.cos(d.coneAngleRad)).toBeCloseTo(
      params.gravity / (params.tetherLength * params.angularSpeed * params.angularSpeed),
      5,
    );
    expect(d.tension * Math.sin(d.coneAngleRad)).toBeCloseTo(
      (params.mass * d.speed * d.speed) / d.radius,
      4,
    );
    expect(d.tension * Math.cos(d.coneAngleRad)).toBeCloseTo(params.mass * params.gravity, 4);
  });

  it('satisfies exact vertical circle top/bottom tensions and energy conservation above sqrt(5gR)', () => {
    const R = 1.4;
    const g = 9.81;
    const m = 2.0;
    const vBot = Math.sqrt(6.5 * g * R);
    const params: CircularGravityParams = {
      ...DEFAULT_CIRCULAR_GRAVITY_PARAMS,
      mode: 'vertical-loop',
      mass: m,
      loopRadius: R,
      verticalV0: vBot,
      gravity: g,
      dragEnabled: false,
    };

    let s = createInitialCircularGravityState(params);
    const d0 = computeCircularGravityDerived(s, params);
    expect(d0.tension).toBeCloseTo(m * ((vBot * vBot) / R + g), 3);

    let minTension = Infinity;
    let maxDrift = 0;
    let passedTop = false;
    for (let i = 0; i < 600; i++) {
      s = stepCircularGravity(s, params, 1 / 240);
      expect(s.isSlack).toBe(false);
      const d = computeCircularGravityDerived(s, params);
      maxDrift = Math.max(maxDrift, d.energyDriftPercent);
      if (d.tension < minTension) minTension = d.tension;
      if (s.vTheta >= Math.PI) passedTop = true;
    }

    expect(passedTop).toBe(true);
    expect(minTension).toBeCloseTo(1.5 * m * g, 1);
    expect(maxDrift).toBeLessThan(0.02);
  });

  it('transitions to slack-string ballistic free fall when sqrt(2gR) < v0 < sqrt(5gR)', () => {
    const R = 1.4;
    const g = 9.81;
    const vMid = Math.sqrt(3.5 * g * R);
    const params: CircularGravityParams = {
      ...DEFAULT_CIRCULAR_GRAVITY_PARAMS,
      mode: 'vertical-loop',
      loopRadius: R,
      verticalV0: vMid,
      gravity: g,
      dragEnabled: false,
    };

    let s = createInitialCircularGravityState(params);
    let wentSlack = false;
    for (let i = 0; i < 400; i++) {
      s = stepCircularGravity(s, params, 1 / 240);
      if (s.isSlack) {
        wentSlack = true;
        expect(computeCircularGravityDerived(s, params).tension).toBe(0);
        break;
      }
    }
    expect(wentSlack).toBe(true);

    // Continue until string snaps taut again: track physical eJerkLoss separately from RK4 drift
    for (let i = 0; i < 600 && !s.hadSlackJerk; i++) {
      s = stepCircularGravity(s, params, 1 / 240);
    }
    expect(s.hadSlackJerk).toBe(true);
    expect(s.eJerkLoss).toBeGreaterThan(0.5);
    const dAfter = computeCircularGravityDerived(s, params);
    expect(dAfter.energyDriftPercent).toBeLessThan(0.1);
  });

  it('satisfies exact frictionless banked curve v_ideal = sqrt(Rg tan θ) with f_s = 0 and F_n = mg/cos θ', () => {
    const R = 2.5;
    const thetaDeg = 30;
    const theta = (thetaDeg * Math.PI) / 180;
    const g = 9.81;
    const m = 2.0;
    const vIdeal = Math.sqrt(R * g * Math.tan(theta));

    const params: CircularGravityParams = {
      ...DEFAULT_CIRCULAR_GRAVITY_PARAMS,
      mode: 'banked-curve',
      mass: m,
      bankRadius: R,
      bankAngleDeg: thetaDeg,
      bankSpeed: vIdeal,
      bankFrictionEnabled: false,
      gravity: g,
    };

    const s = createInitialCircularGravityState(params);
    const d = computeCircularGravityDerived(s, params);
    expect(d.bankIdealSpeed).toBeCloseTo(vIdeal, 5);
    expect(d.bankFrictionForce).toBeCloseTo(0, 4);
    expect(d.bankNormalForce).toBeCloseTo((m * g) / Math.cos(theta), 4);
    expect(d.bankSlipStatus).toBe('holding');
  });

  it('computes exact frictional banked curve bounds [v_min, v_max], friction direction reversal, and slip', () => {
    const R = 2.5;
    const thetaDeg = 30;
    const theta = (thetaDeg * Math.PI) / 180;
    const mu = 0.3;
    const g = 9.81;

    const vMinExpected = Math.sqrt(
      (R * g * (Math.sin(theta) - mu * Math.cos(theta))) / (Math.cos(theta) + mu * Math.sin(theta)),
    );
    const vMaxExpected = Math.sqrt(
      (R * g * (Math.sin(theta) + mu * Math.cos(theta))) / (Math.cos(theta) - mu * Math.sin(theta)),
    );

    const base: CircularGravityParams = {
      ...DEFAULT_CIRCULAR_GRAVITY_PARAMS,
      mode: 'banked-curve',
      bankRadius: R,
      bankAngleDeg: thetaDeg,
      bankFrictionEnabled: true,
      bankMuS: mu,
      gravity: g,
    };

    // Faster than ideal but below v_max -> friction points DOWN-INWARD (+), holds lane
    const pFast = { ...base, bankSpeed: vMaxExpected - 0.3 };
    const dFast = computeCircularGravityDerived(createInitialCircularGravityState(pFast), pFast);
    expect(dFast.bankMinSpeed).toBeCloseTo(vMinExpected, 4);
    expect(dFast.bankMaxSpeed!).toBeCloseTo(vMaxExpected, 4);
    expect(dFast.bankFrictionForce).toBeGreaterThan(0);
    expect(dFast.bankSlipStatus).toBe('holding');

    // Slower than ideal but above v_min -> friction points UP-OUTWARD (-), holds lane
    const pSlow = { ...base, bankSpeed: vMinExpected + 0.3 };
    const dSlow = computeCircularGravityDerived(createInitialCircularGravityState(pSlow), pSlow);
    expect(dSlow.bankFrictionForce).toBeLessThan(0);
    expect(dSlow.bankSlipStatus).toBe('holding');

    // Above v_max -> slips UP-OUTWARD along the banked slope
    const pTooFast = { ...base, bankSpeed: vMaxExpected + 1.2 };
    let sSlip = createInitialCircularGravityState(pTooFast);
    for (let i = 0; i < 120; i++) sSlip = stepCircularGravity(sSlip, pTooFast, 1 / 240);
    const dSlip = computeCircularGravityDerived(sSlip, pTooFast);
    expect(dSlip.bankSlipStatus).toBe('sliding-up');
    expect(sSlip.bankSlipS).toBeGreaterThan(0.1);
  });

  it('maintains constant radius for circular orbit v0 = sqrt(GM/r0) with < 0.02% energy drift', () => {
    const r0 = 3.0;
    const gm = 40.0;
    const vCirc = Math.sqrt(gm / r0);
    const params: CircularGravityParams = {
      ...DEFAULT_CIRCULAR_GRAVITY_PARAMS,
      mode: 'orbit',
      orbitRadius0: r0,
      centralGM: gm,
      launchSpeed: vCirc,
      dragEnabled: false,
    };

    let s = createInitialCircularGravityState(params);
    let maxDrift = 0;
    for (let i = 0; i < 1200; i++) {
      s = stepCircularGravity(s, params, 1 / 240);
      const d = computeCircularGravityDerived(s, params);
      maxDrift = Math.max(maxDrift, d.energyDriftPercent);
      expect(d.radius).toBeCloseTo(r0, 2);
    }
    expect(maxDrift).toBeLessThan(0.02);
  });
});
