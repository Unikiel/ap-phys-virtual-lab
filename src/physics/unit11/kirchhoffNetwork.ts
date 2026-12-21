export interface KirchhoffParams {
  emfV: number; // V (6 .. 24)
  r1Ohm: number; // series trunk resistor (2 .. 40 Ω)
  r2Ohm: number; // inner parallel branch (4 .. 60 Ω)
  r3Ohm: number; // outer parallel branch (4 .. 60 Ω)
}

export interface KirchhoffDerived {
  rParallelOhm: number;
  rEqOhm: number;
  i1A: number;
  i2A: number;
  i3A: number;
  vNodeTopV: number; // V after battery (+E)
  vNodeMidV: number; // V after R1 (top of parallel block)
  vDrop1V: number;
  vDropParallelV: number;
  junctionResidualA: number;
  loop1ResidualV: number;
  loop2ResidualV: number;
  totalPowerW: number;
}

export const DEFAULT_KIRCHHOFF_PARAMS: KirchhoffParams = {
  emfV: 12.0,
  r1Ohm: 4.0,
  r2Ohm: 10.0,
  r3Ohm: 30.0,
};

export function computeKirchhoffDerived(params: KirchhoffParams): KirchhoffDerived {
  const rParallelOhm = (params.r2Ohm * params.r3Ohm) / (params.r2Ohm + params.r3Ohm);
  const rEqOhm = params.r1Ohm + rParallelOhm;
  const i1A = params.emfV / rEqOhm;
  const vDrop1V = i1A * params.r1Ohm;
  const vDropParallelV = params.emfV - vDrop1V;
  const i2A = vDropParallelV / params.r2Ohm;
  const i3A = vDropParallelV / params.r3Ohm;

  return {
    rParallelOhm,
    rEqOhm,
    i1A,
    i2A,
    i3A,
    vNodeTopV: params.emfV,
    vNodeMidV: vDropParallelV,
    vDrop1V,
    vDropParallelV,
    junctionResidualA: Math.abs(i1A - (i2A + i3A)),
    loop1ResidualV: Math.abs(params.emfV - vDrop1V - i2A * params.r2Ohm),
    loop2ResidualV: Math.abs(params.emfV - vDrop1V - i3A * params.r3Ohm),
    totalPowerW: params.emfV * i1A,
  };
}
