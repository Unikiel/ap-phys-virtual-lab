import { describe, expect, it } from 'vitest';
import {
  computeThinFilmDerived,
  DEFAULT_THIN_FILM_PARAMS,
  THIN_FILM_PRESETS,
} from './thinFilm';

describe('Unit 14 Lab 14.4 — Thin-Film Interference Phase Flips', () => {
  it('gives constructive reflection for soap film (1 flip) at t = λ/(4 n2)', () => {
    const p = {
      ...DEFAULT_THIN_FILM_PARAMS,
      ...THIN_FILM_PRESETS.soap,
      wavelengthNm: 532,
      thicknessNm: 532 / (4 * 1.33), // exactly 100 nm
    };
    const d = computeThinFilmDerived(p);
    expect(d.flipTop).toBe(true);
    expect(d.flipBottom).toBe(false);
    expect(d.netPhaseFlips).toBe(1);
    expect(d.reflectance).toBeCloseTo(1.0, 6);
  });

  it('gives destructive anti-reflection for MgF2 on glass (2 flips) at t = λ/(4 n2)', () => {
    const p = {
      ...DEFAULT_THIN_FILM_PARAMS,
      preset: 'ar-coating' as const,
      ...THIN_FILM_PRESETS['ar-coating'],
      wavelengthNm: 552,
      thicknessNm: 552 / (4 * 1.38), // exactly 100 nm
    };
    const d = computeThinFilmDerived(p);
    expect(d.flipTop).toBe(true);
    expect(d.flipBottom).toBe(true);
    expect(d.netPhaseFlips).toBe(0);
    expect(d.reflectance).toBeCloseTo(0.0, 6);
  });
});
