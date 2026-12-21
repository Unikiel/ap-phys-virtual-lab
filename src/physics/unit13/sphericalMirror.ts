export type MirrorType = 'concave' | 'convex' | 'plane';

export interface SphericalMirrorParams {
  mirrorType: MirrorType;
  focalMagM: number; // |f| in m (0.5 to 1.6)
  objectDistM: number; // s_o in m (0.35 to 3.4)
  objectHeightM: number; // h_o in m (0.25 to 0.85)
}

export interface SphericalMirrorDerived {
  signedFocalM: number; // +f concave, -f convex, Infinity plane
  imageDistM: number; // s_i (+ = real in front of mirror, - = virtual behind mirror)
  magnification: number; // M = -s_i / s_o
  imageHeightM: number; // h_i = M * h_o
  isAtFocalPoint: boolean;
  isReal: boolean;
  isUpright: boolean;
  natureLabel: string;
}

export const DEFAULT_MIRROR_PARAMS: SphericalMirrorParams = {
  mirrorType: 'concave',
  focalMagM: 1.0,
  objectDistM: 2.2,
  objectHeightM: 0.55,
};

export function computeMirrorDerived(p: SphericalMirrorParams): SphericalMirrorDerived {
  if (p.mirrorType === 'plane') {
    const s_i = -p.objectDistM;
    return {
      signedFocalM: Infinity,
      imageDistM: s_i,
      magnification: 1.0,
      imageHeightM: p.objectHeightM,
      isAtFocalPoint: false,
      isReal: false,
      isUpright: true,
      natureLabel: 'Virtual · Upright · Same Size',
    };
  }

  const f = p.mirrorType === 'concave' ? p.focalMagM : -p.focalMagM;
  const denom = 1 / f - 1 / p.objectDistM;
  if (Math.abs(denom) < 0.025) {
    return {
      signedFocalM: f,
      imageDistM: Infinity,
      magnification: Infinity,
      imageHeightM: Infinity,
      isAtFocalPoint: true,
      isReal: false,
      isUpright: true,
      natureLabel: 'Image at Infinity (Parallel Rays)',
    };
  }

  const s_i = 1 / denom;
  const M = -s_i / p.objectDistM;
  const h_i = M * p.objectHeightM;
  const isReal = s_i > 0;
  const isUpright = M > 0;
  const sizeWord =
    Math.abs(Math.abs(M) - 1) < 0.04
      ? 'Same Size'
      : Math.abs(M) > 1
        ? 'Magnified'
        : 'Reduced';

  return {
    signedFocalM: f,
    imageDistM: s_i,
    magnification: M,
    imageHeightM: h_i,
    isAtFocalPoint: false,
    isReal,
    isUpright,
    natureLabel: `${isReal ? 'Real' : 'Virtual'} · ${isUpright ? 'Upright' : 'Inverted'} · ${sizeWord}`,
  };
}
