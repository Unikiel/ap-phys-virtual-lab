import { describe, expect, it } from 'vitest';
import {
  computeEntropyDerived,
  createInitialEntropyState,
  DEFAULT_ENTROPY_PARAMS,
  stepEntropyChamber,
} from './entropyChamber';

describe('Unit 9.3 — Statistical Entropy & Free Expansion Chamber', () => {
  it('holds S = 0 with partition closed and increases S/k_B toward equilibrium upon opening', () => {
    const pClosed = { ...DEFAULT_ENTROPY_PARAMS, particleCount: 60, partitionRemoved: false };
    let s = createInitialEntropyState(pClosed);
    const d0 = computeEntropyDerived(s, pClosed);
    expect(d0.nLeft).toBe(60);
    expect(d0.entropyOverKb).toBe(0);

    // Step with partition closed: all stay on left
    for (let i = 0; i < 60; i++) s = stepEntropyChamber(s, pClosed, 1 / 60);
    expect(computeEntropyDerived(s, pClosed).nLeft).toBe(60);

    // Open partition: molecules spontaneously disperse and entropy rises dramatically
    const pOpen = { ...pClosed, partitionRemoved: true };
    for (let i = 0; i < 360; i++) s = stepEntropyChamber(s, pOpen, 1 / 60);
    const dEnd = computeEntropyDerived(s, pOpen);
    expect(dEnd.nRight).toBeGreaterThan(15);
    expect(dEnd.entropyOverKb).toBeGreaterThan(25);
    // Temperature / mean speed stays strictly conserved during adiabatic free expansion
    expect(dEnd.meanSpeed).toBeCloseTo(d0.meanSpeed, 5);
  });
});
