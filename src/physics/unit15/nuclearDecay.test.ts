import { describe, expect, it } from 'vitest';
import {
  computeNuclearDerived,
  createInitialNuclearState,
  DEFAULT_NUCLEAR_PARAMS,
  LATTICE_N0,
  NUCLEAR_REACTIONS,
  stepNuclearDecay,
} from './nuclearDecay';

describe('Unit 15 Lab 15.3 — Radioactive Decay & Nuclear Mass-Defect Energy', () => {
  it('follows exponential half-life decay N_exact(t_1/2) = N0/2 and stochastic decay tracks within statistical bounds', () => {
    const p = { ...DEFAULT_NUCLEAR_PARAMS, halfLifeS: 5.0 };
    let s = createInitialNuclearState(42);
    for (let i = 0; i < 500; i++) {
      s = stepNuclearDecay(s, p, 0.01); // exactly 5.0 s = 1 half-life
    }
    const d = computeNuclearDerived(s, p);
    expect(d.exactExpectedN).toBeCloseTo(LATTICE_N0 / 2, 4);
    expect(d.remainingCount).toBeGreaterThan(30);
    expect(d.remainingCount).toBeLessThan(70);
  });

  it('computes exact D-T fusion (~17.59 MeV) and U-235 fission (~173.3 MeV) mass-defect energy releases', () => {
    const dt = NUCLEAR_REACTIONS['dt-fusion'];
    expect(dt.totalA).toBe(5);
    expect(dt.totalZ).toBe(2);
    expect(dt.energyReleasedMeV).toBeCloseTo(17.59, 1);

    const u235 = NUCLEAR_REACTIONS['u235-fission'];
    expect(u235.totalA).toBe(236);
    expect(u235.totalZ).toBe(92);
    expect(u235.energyReleasedMeV).toBeCloseTo(173.3, 0);
  });
});
