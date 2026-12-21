export const EPSILON_0 = 8.8541878128e-12; // F/m

export interface CapacitorParams {
  batteryConnected: boolean;
  batteryVoltageV: number; // V (2 .. 24)
  plateAreaCm2: number; // cm^2 (50 .. 400)
  plateSepMm: number; // mm (2 .. 18)
  dielectricKappa: number; // 1.0 (Air) .. 6.0 (Mica)
  /** Stored charge trapped when battery is disconnected (pC) */
  trappedChargePC: number;
}

export interface CapacitorDerived {
  capacitancePF: number; // picofarads
  voltageV: number;
  chargePC: number; // picocoulombs
  fieldKVPerM: number; // kV/m
  energyNJ: number; // nanojoules
}

export const DEFAULT_CAPACITOR_PARAMS: CapacitorParams = {
  batteryConnected: true,
  batteryVoltageV: 12.0,
  plateAreaCm2: 200,
  plateSepMm: 6.0,
  dielectricKappa: 1.0,
  trappedChargePC: 354.17,
};

export function computeCapacitorDerived(params: CapacitorParams): CapacitorDerived {
  const areaM2 = params.plateAreaCm2 * 1e-4;
  const sepM = params.plateSepMm * 1e-3;
  const cFarads = (params.dielectricKappa * EPSILON_0 * areaM2) / sepM;
  const capacitancePF = cFarads * 1e12;

  let voltageV: number;
  let chargeC: number;

  if (params.batteryConnected) {
    voltageV = params.batteryVoltageV;
    chargeC = cFarads * voltageV;
  } else {
    chargeC = params.trappedChargePC * 1e-12;
    voltageV = chargeC / cFarads;
  }

  const chargePC = chargeC * 1e12;
  const fieldKVPerM = voltageV / sepM / 1000;
  const energyJ = 0.5 * chargeC * voltageV;
  const energyNJ = energyJ * 1e9;

  return {
    capacitancePF,
    voltageV,
    chargePC,
    fieldKVPerM,
    energyNJ,
  };
}
