import { describe, expect, it } from 'vitest';
import {
  computeMirrorDerived,
  DEFAULT_MIRROR_PARAMS,
  type SphericalMirrorParams,
} from './sphericalMirror';

describe('Unit 13 Lab 13.1 — Spherical Mirror Equation & Magnification', () => {
  it('computes exact real inverted 1:1 image at center of curvature s_o = 2f', () => {
    const p: SphericalMirrorParams = {
      ...DEFAULT_MIRROR_PARAMS,
      mirrorType: 'concave',
      focalMagM: 1.0,
      objectDistM: 2.0,
      objectHeightM: 0.6,
    };
    const d = computeMirrorDerived(p);
    expect(d.imageDistM).toBeCloseTo(2.0, 6);
    expect(d.magnification).toBeCloseTo(-1.0, 6);
    expect(d.isReal).toBe(true);
    expect(d.isUpright).toBe(false);
  });

  it('flips to virtual upright magnified image inside focal point (s_o < f) and reduced upright for convex', () => {
    const inside: SphericalMirrorParams = {
      ...DEFAULT_MIRROR_PARAMS,
      mirrorType: 'concave',
      focalMagM: 1.0,
      objectDistM: 0.5,
    };
    const dIn = computeMirrorDerived(inside);
    expect(dIn.imageDistM).toBeCloseTo(-1.0, 6);
    expect(dIn.magnification).toBeCloseTo(2.0, 6);
    expect(dIn.isReal).toBe(false);
    expect(dIn.isUpright).toBe(true);

    const convex: SphericalMirrorParams = {
      ...DEFAULT_MIRROR_PARAMS,
      mirrorType: 'convex',
      focalMagM: 1.0,
      objectDistM: 2.0,
    };
    const dCvx = computeMirrorDerived(convex);
    expect(dCvx.imageDistM).toBeCloseTo(-2 / 3, 6);
    expect(dCvx.magnification).toBeCloseTo(1 / 3, 6);
    expect(dCvx.isReal).toBe(false);
    expect(dCvx.isUpright).toBe(true);
  });

  it('flags the concave focal asymptote s_o = f and satisfies mirror equation invariants across regimes', () => {
    const atFocus = computeMirrorDerived({
      ...DEFAULT_MIRROR_PARAMS,
      mirrorType: 'concave',
      focalMagM: 1.2,
      objectDistM: 1.2,
    });
    expect(atFocus.isAtFocalPoint).toBe(true);

    for (const so of [0.5, 0.85, 1.4, 2.5, 4.2]) {
      const p: SphericalMirrorParams = {
        ...DEFAULT_MIRROR_PARAMS,
        mirrorType: 'concave',
        focalMagM: 1.0,
        objectDistM: so,
        objectHeightM: 0.5,
      };
      const d = computeMirrorDerived(p);
      expect(1 / d.imageDistM + 1 / so).toBeCloseTo(1 / d.signedFocalM, 6);
      expect(d.imageHeightM / p.objectHeightM).toBeCloseTo(-d.imageDistM / so, 6);
    }

    const plane = computeMirrorDerived({
      ...DEFAULT_MIRROR_PARAMS,
      mirrorType: 'plane',
      objectDistM: 1.8,
      objectHeightM: 0.6,
    });
    expect(plane.imageDistM).toBeCloseTo(-1.8, 6);
    expect(plane.magnification).toBeCloseTo(1.0, 6);
    expect(plane.isReal).toBe(false);
  });
});
