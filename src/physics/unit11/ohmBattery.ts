export type WireMaterialId = 'nichrome' | 'constantan' | 'carbon';

export interface WireMaterialSpec {
  id: WireMaterialId;
  label: string;
  rhoOhmM: number; // Ω·m
  color: string;
}

export const WIRE_MATERIALS: Record<WireMaterialId, WireMaterialSpec> = {
  constantan: { id: 'constantan', label: 'Constantan', rhoOhmM: 0.49e-6, color: '#CBD5E1' },
  nichrome: { id: 'nichrome', label: 'Nichrome', rhoOhmM: 1.1e-6, color: '#94A3B8' },
  carbon: { id: 'carbon', label: 'Carbon Film', rhoOhmM: 3.5e-6, color: '#475569' },
};

export interface OhmBatteryParams {
  emfV: number; // V (3 .. 24)
  internalROhm: number; // Ω (0 .. 5)
  material: WireMaterialId;
  wireLengthM: number; // m (0.5 .. 4.0)
  wireAreaMm2: number; // mm^2 (0.2 .. 2.0)
}

export interface OhmBatteryDerived {
  loadROhm: number;
  totalROhm: number;
  currentA: number;
  terminalVoltageV: number;
  internalDropV: number;
  loadPowerW: number;
  internalPowerW: number;
  totalPowerW: number;
  efficiencyPct: number;
}

export const DEFAULT_OHM_BATTERY_PARAMS: OhmBatteryParams = {
  emfV: 12.0,
  internalROhm: 1.5,
  material: 'nichrome',
  wireLengthM: 2.0,
  wireAreaMm2: 0.55,
};

export function computeOhmBatteryDerived(params: OhmBatteryParams): OhmBatteryDerived {
  const mat = WIRE_MATERIALS[params.material];
  const areaM2 = params.wireAreaMm2 * 1e-6;
  const loadROhm = (mat.rhoOhmM * params.wireLengthM) / areaM2;
  const totalROhm = loadROhm + params.internalROhm;
  const currentA = params.emfV / Math.max(totalROhm, 1e-6);
  const internalDropV = currentA * params.internalROhm;
  const terminalVoltageV = params.emfV - internalDropV;
  const loadPowerW = currentA * currentA * loadROhm;
  const internalPowerW = currentA * currentA * params.internalROhm;
  const totalPowerW = currentA * params.emfV;
  const efficiencyPct = totalPowerW > 1e-6 ? (loadPowerW / totalPowerW) * 100 : 100;

  return {
    loadROhm,
    totalROhm,
    currentA,
    terminalVoltageV,
    internalDropV,
    loadPowerW,
    internalPowerW,
    totalPowerW,
    efficiencyPct,
  };
}
