export type ThermalBridgeMode = 'conduction' | 'calorimetry';
export type MaterialId = 'copper' | 'aluminum' | 'steel' | 'glass';

export interface MaterialSpec {
  id: MaterialId;
  label: string;
  k: number; // W/(m·K)
  c: number; // J/(kg·K)
  color: string;
}

export const MATERIALS: Record<MaterialId, MaterialSpec> = {
  copper: { id: 'copper', label: 'Copper', k: 385, c: 385, color: '#D97746' },
  aluminum: { id: 'aluminum', label: 'Aluminum', k: 205, c: 897, color: '#CBD5E1' },
  steel: { id: 'steel', label: 'Steel', k: 50, c: 490, color: '#64748B' },
  glass: { id: 'glass', label: 'Glass', k: 0.8, c: 840, color: '#38BDF8' },
};

export interface ThermalBridgeParams {
  mode: ThermalBridgeMode;
  material: MaterialId;
  // Conduction params
  tempHotC: number; // 40 .. 180 °C
  tempColdC: number; // 0 .. 40 °C
  rodLength: number; // m (0.4 .. 2.4)
  rodAreaCm2: number; // cm^2 (4 .. 40)
  // Calorimetry params
  blockMassKg: number; // 0.2 .. 3.0 kg
  blockInitTempC: number; // 50 .. 160 °C
  waterMassKg: number; // 0.5 .. 3.0 kg
  waterInitTempC: number; // 5 .. 35 °C
}

export interface ThermalBridgeState {
  t: number;
  tempBlockC: number;
  tempWaterC: number;
  heatTransferredJ: number;
}

export interface ThermalBridgeDerived {
  materialSpec: MaterialSpec;
  // Conduction
  heatRateW: number; // k A (T_H - T_C) / L
  tempGradientCPerM: number;
  // Calorimetry
  equilibriumTempC: number;
  expectedHeatTransferJ: number;
  energyConservationErrorPct: number;
}

export const WATER_SPECIFIC_HEAT = 4186; // J / (kg·K)

export const DEFAULT_THERMAL_BRIDGE_PARAMS: ThermalBridgeParams = {
  mode: 'conduction',
  material: 'copper',
  tempHotC: 100,
  tempColdC: 20,
  rodLength: 1.2,
  rodAreaCm2: 16,
  blockMassKg: 1.0,
  blockInitTempC: 90,
  waterMassKg: 1.0,
  waterInitTempC: 20,
};

export function createInitialThermalBridgeState(params: ThermalBridgeParams): ThermalBridgeState {
  return {
    t: 0,
    tempBlockC: params.blockInitTempC,
    tempWaterC: params.waterInitTempC,
    heatTransferredJ: 0,
  };
}

export function computeThermalBridgeDerived(
  state: ThermalBridgeState,
  params: ThermalBridgeParams,
): ThermalBridgeDerived {
  const mat = MATERIALS[params.material];
  const areaM2 = params.rodAreaCm2 * 1e-4;
  const deltaT = Math.max(0, params.tempHotC - params.tempColdC);
  const heatRateW = (mat.k * areaM2 * deltaT) / params.rodLength;
  const tempGradientCPerM = deltaT / params.rodLength;

  const c1 = params.blockMassKg * mat.c;
  const c2 = params.waterMassKg * WATER_SPECIFIC_HEAT;
  const equilibriumTempC =
    (c1 * params.blockInitTempC + c2 * params.waterInitTempC) / (c1 + c2);
  const expectedHeatTransferJ = c2 * (equilibriumTempC - params.waterInitTempC);

  const qBlock = c1 * (state.tempBlockC - params.blockInitTempC);
  const qWater = c2 * (state.tempWaterC - params.waterInitTempC);
  const scale = Math.max(Math.abs(expectedHeatTransferJ), 1);
  const energyConservationErrorPct = (Math.abs(qBlock + qWater) / scale) * 100;

  return {
    materialSpec: mat,
    heatRateW,
    tempGradientCPerM,
    equilibriumTempC,
    expectedHeatTransferJ,
    energyConservationErrorPct,
  };
}

export function stepThermalBridge(
  state: ThermalBridgeState,
  params: ThermalBridgeParams,
  dt: number,
): ThermalBridgeState {
  if (params.mode === 'conduction') {
    const d = computeThermalBridgeDerived(state, params);
    return {
      ...state,
      t: state.t + dt,
      heatTransferredJ: state.heatTransferredJ + d.heatRateW * dt,
    };
  }

  // Exact analytical exponential relaxation conserving c1*T1 + c2*T2 = const to machine precision!
  const mat = MATERIALS[params.material];
  const c1 = params.blockMassKg * mat.c;
  const c2 = params.waterMassKg * WATER_SPECIFIC_HEAT;
  const tEq = (c1 * state.tempBlockC + c2 * state.tempWaterC) / (c1 + c2);
  // Conductance scaled smoothly so students watch equilibrium unfold in ~5-8 seconds
  const rate = 0.65 * (0.4 + Math.min(1.2, mat.k / 200));
  const decay = Math.exp(-rate * dt);

  const nextBlock = tEq + (state.tempBlockC - tEq) * decay;
  const nextWater = tEq + (state.tempWaterC - tEq) * decay;
  const dQ = c2 * (nextWater - state.tempWaterC);

  return {
    t: state.t + dt,
    tempBlockC: nextBlock,
    tempWaterC: nextWater,
    heatTransferredJ: state.heatTransferredJ + dQ,
  };
}
