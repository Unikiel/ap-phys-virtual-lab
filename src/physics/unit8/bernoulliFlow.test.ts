import { describe, expect, it } from 'vitest';
import {
  computeBernoulliDerived,
  DEFAULT_BERNOULLI_PARAMS,
  VAPOR_PRESSURE_KPA,
} from './bernoulliFlow';

describe('Unit 8.2 — Continuity, Venturi & Torricelli Flow Engine', () => {
  it('enforces exact continuity A1*v1 = A2*v2 and Bernoulli pressure drop in the Venturi throat', () => {
    const params = {
      ...DEFAULT_BERNOULLI_PARAMS,
      mode: 'venturi' as const,
      inletArea: 0.6,
      throatArea: 0.3, // half area -> exact 2x speed
      inletSpeed: 2.0,
      inletPressureKPa: 130,
      fluidDensity: 1000,
    };
    const d = computeBernoulliDerived(params);

    expect(d.v2).toBeCloseTo(4.0, 5);
    expect(d.flowRateQ).toBeCloseTo(1.2, 5);
    // Delta P = 0.5 * 1000 * (16 - 4) = 6000 Pa = 6.0 kPa
    expect(d.deltaPKPa).toBeCloseTo(6.0, 4);
    expect(d.p2KPa).toBeCloseTo(124.0, 4);
    expect(d.piezoH2).toBeLessThan(d.piezoH1);
  });

  it('clamps absolute Venturi throat pressure at water vapor pressure (2.3 kPa) and flags cavitation risk', () => {
    const params = {
      ...DEFAULT_BERNOULLI_PARAMS,
      mode: 'venturi' as const,
      inletArea: 0.75,
      throatArea: 0.14,
      inletSpeed: 3.4,
      inletPressureKPa: 112,
      fluidDensity: 1400,
    };
    const d = computeBernoulliDerived(params);

    expect(d.p2KPa).toBe(VAPOR_PRESSURE_KPA);
    expect(d.p2KPa).toBeGreaterThan(0);
    expect(d.cavitationRisk).toBe(true);
    expect(d.piezoH2).toBe(0);
  });

  it('keeps Venturi piezometer head independent of Torricelli gravity slider', () => {
    const dEarth = computeBernoulliDerived({ ...DEFAULT_BERNOULLI_PARAMS, gravity: 9.81 });
    const dMoon = computeBernoulliDerived({ ...DEFAULT_BERNOULLI_PARAMS, gravity: 1.62 });
    expect(dMoon.piezoH1).toBeCloseTo(dEarth.piezoH1, 6);
    expect(dMoon.piezoH2).toBeCloseTo(dEarth.piezoH2, 6);
  });

  it('reproduces Torricelli efflux v = sqrt(2gh) and maximizes range R = H at h = H/2', () => {
    const base = { ...DEFAULT_BERNOULLI_PARAMS, mode: 'torricelli' as const, tankHeight: 3.0, gravity: 9.81 };
    const dMid = computeBernoulliDerived({ ...base, spoutDepth: 1.5 });
    const dShallow = computeBernoulliDerived({ ...base, spoutDepth: 0.6 });
    const dDeep = computeBernoulliDerived({ ...base, spoutDepth: 2.4 });

    expect(dMid.effluxSpeed).toBeCloseTo(Math.sqrt(2 * 9.81 * 1.5), 5);
    expect(dMid.jetRange).toBeCloseTo(3.0, 4);
    // Symmetry: h = 0.6 and h = 2.4 give identical smaller range!
    expect(dShallow.jetRange).toBeCloseTo(dDeep.jetRange, 4);
    expect(dMid.jetRange).toBeGreaterThan(dShallow.jetRange);
  });
});
