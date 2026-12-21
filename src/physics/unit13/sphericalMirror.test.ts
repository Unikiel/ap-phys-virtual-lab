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
});
