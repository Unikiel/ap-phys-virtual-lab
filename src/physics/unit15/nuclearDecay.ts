export type NuclearMode = 'decay' | 'mass-defect';
export type ReactionType = 'dt-fusion' | 'u235-fission';

export interface NuclearParams {
  mode: NuclearMode;
  halfLifeS: number; // t_{1/2} in s (2 to 20)
  reaction: ReactionType;
}

export interface NucleusSite {
  id: number;
  pos: [number, number, number];
  decayed: boolean;
  decayTime: number | null;
  emitDir: [number, number, number];
}

export interface NuclearState {
  t: number;
  sites: NucleusSite[];
  rngState: number;
}

export interface ReactionData {
  id: ReactionType;
  label: string;
  equationLatex: string;
  reactantMassU: number;
  productMassU: number;
  massDefectU: number;
  energyReleasedMeV: number;
  totalA: number;
  totalZ: number;
}

export const MEV_PER_U = 931.494;
export const LATTICE_N0 = 100;

export const NUCLEAR_REACTIONS: Record<ReactionType, ReactionData> = {
  'dt-fusion': {
    id: 'dt-fusion',
    label: 'D–T Fusion',
    equationLatex: '^2_1\\text{H} + ^3_1\\text{H} \\rightarrow ^4_2\\text{He} + ^1_0 n + 17.59\\text{ MeV}',
    reactantMassU: 2.014102 + 3.016049,
    productMassU: 4.002603 + 1.008665,
    massDefectU: 2.014102 + 3.016049 - (4.002603 + 1.008665),
    energyReleasedMeV: (2.014102 + 3.016049 - (4.002603 + 1.008665)) * MEV_PER_U,
    totalA: 5,
    totalZ: 2,
  },
  'u235-fission': {
    id: 'u235-fission',
    label: 'U-235 Fission',
    equationLatex: '^{235}_{92}\\text{U} + ^1_0 n \\rightarrow ^{141}_{56}\\text{Ba} + ^{92}_{36}\\text{Kr} + 3\\,^1_0 n + 173.3\\text{ MeV}',
    reactantMassU: 235.04393 + 1.008665,
    productMassU: 140.91441 + 91.92616 + 3 * 1.008665,
    massDefectU: 235.04393 + 1.008665 - (140.91441 + 91.92616 + 3 * 1.008665),
    energyReleasedMeV:
      (235.04393 + 1.008665 - (140.91441 + 91.92616 + 3 * 1.008665)) * MEV_PER_U,
    totalA: 236,
    totalZ: 92,
  },
};

export const DEFAULT_NUCLEAR_PARAMS: NuclearParams = {
  mode: 'decay',
  halfLifeS: 6.0,
  reaction: 'dt-fusion',
};

function nextRand(seed: number): [number, number] {
  const next = (seed * 1664525 + 1013904223) >>> 0;
  return [next / 4294967296, next];
}

export function createInitialNuclearState(seed = 2025): NuclearState {
  const sites: NucleusSite[] = [];
  let rng = seed >>> 0;
  let id = 0;
  // 5 x 4 x 5 = 100 nuclei arranged in a crisp 3D crystal lattice
  for (let iy = 0; iy < 4; iy++) {
    for (let ix = 0; ix < 5; ix++) {
      for (let iz = 0; iz < 5; iz++) {
        let u1: number;
        let u2: number;
        [u1, rng] = nextRand(rng);
        [u2, rng] = nextRand(rng);
        const theta = u1 * Math.PI * 2;
        const phi = Math.acos(2 * u2 - 1);
        sites.push({
          id: id++,
          pos: [(ix - 2) * 0.44, 0.52 + iy * 0.44, (iz - 2) * 0.44],
          decayed: false,
          decayTime: null,
          emitDir: [
            Math.sin(phi) * Math.cos(theta),
            Math.cos(phi),
            Math.sin(phi) * Math.sin(theta),
          ],
        });
      }
    }
  }
  return { t: 0, sites, rngState: rng };
}

export function stepNuclearDecay(
  s: NuclearState,
  p: NuclearParams,
  dt: number,
): NuclearState {
  const lambda = Math.LN2 / Math.max(p.halfLifeS, 0.5);
  const pDecay = 1 - Math.exp(-lambda * dt);
  let rng = s.rngState;
  const nextT = s.t + dt;
  let changed = false;

  const nextSites = s.sites.map((site) => {
    if (site.decayed) return site;
    const [r, nextRng] = nextRand(rng);
    rng = nextRng;
    if (r < pDecay) {
      changed = true;
      return { ...site, decayed: true, decayTime: nextT };
    }
    return site;
  });

  return {
    t: nextT,
    sites: changed ? nextSites : s.sites,
    rngState: rng,
  };
}

export function computeNuclearDerived(s: NuclearState, p: NuclearParams) {
  const lambda = Math.LN2 / Math.max(p.halfLifeS, 0.5);
  const remainingCount = s.sites.filter((n) => !n.decayed).length;
  const decayedCount = LATTICE_N0 - remainingCount;
  const exactExpectedN = LATTICE_N0 * Math.exp(-lambda * s.t);
  const activityPerS = lambda * remainingCount;
  const halfLivesElapsed = s.t / p.halfLifeS;

  return {
    lambda,
    remainingCount,
    decayedCount,
    exactExpectedN,
    activityPerS,
    halfLivesElapsed,
    reactionData: NUCLEAR_REACTIONS[p.reaction],
  };
}
