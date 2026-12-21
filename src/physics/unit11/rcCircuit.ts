export type RcSwitchMode = 'charge' | 'discharge';

export interface RcCircuitParams {
  switchMode: RcSwitchMode;
  emfV: number; // V (4 .. 24)
  resistanceKOhm: number; // kΩ (0.5 .. 10)
  capacitanceUF: number; // μF (100 .. 1000)
}

export interface RcCircuitState {
  t: number;
  vcV: number; // capacitor voltage (V)
}

export interface RcCircuitDerived {
  tauS: number; // R * C in seconds
  vTargetV: number;
  vrV: number; // voltage across resistor
  currentMA: number; // mA
  chargeMC: number; // millicoulombs (C * V_c)
  energyMJ: number; // millijoules (0.5 * C * V_c^2)
  chargeFraction: number; // vc / emf in [0, 1]
  loopResidualV: number;
}

export const DEFAULT_RC_PARAMS: RcCircuitParams = {
  switchMode: 'charge',
  emfV: 12.0,
  resistanceKOhm: 2.0,
  capacitanceUF: 500, // tau = 2000 * 500e-6 = 1.00 s
};

export function createInitialRcState(params: RcCircuitParams): RcCircuitState {
  return {
    t: 0,
    vcV: params.switchMode === 'charge' ? 0 : params.emfV,
  };
}

export function computeRcDerived(state: RcCircuitState, params: RcCircuitParams): RcCircuitDerived {
  const rOhm = params.resistanceKOhm * 1000;
  const cF = params.capacitanceUF * 1e-6;
  const tauS = rOhm * cF;
  const vTargetV = params.switchMode === 'charge' ? params.emfV : 0;
  const vrV = vTargetV - state.vcV;
  const currentA = vrV / rOhm;
  const chargeC = cF * state.vcV;
  const energyJ = 0.5 * cF * state.vcV * state.vcV;

  return {
    tauS,
    vTargetV,
    vrV,
    currentMA: currentA * 1000,
    chargeMC: chargeC * 1000,
    energyMJ: energyJ * 1000,
    chargeFraction: params.emfV > 1e-5 ? Math.max(0, Math.min(1, state.vcV / params.emfV)) : 0,
    loopResidualV: Math.abs(vTargetV - (state.vcV + vrV)),
  };
}

export function stepRcCircuit(
  state: RcCircuitState,
  params: RcCircuitParams,
  dt: number,
): RcCircuitState {
  const tau = params.resistanceKOhm * 1000 * (params.capacitanceUF * 1e-6);
  const vTarget = params.switchMode === 'charge' ? params.emfV : 0;
  const decay = Math.exp(-dt / Math.max(tau, 1e-5));
  const nextVc = vTarget + (state.vcV - vTarget) * decay;
  return {
    t: state.t + dt,
    vcV: nextVc,
  };
}
