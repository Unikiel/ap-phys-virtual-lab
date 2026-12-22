import { describe, expect, it } from 'vitest';
import {
  computePowerHoistDerived,
  createInitialPowerHoistState,
  DEFAULT_POWER_HOIST_PARAMS,
  stepPowerHoist,
  type PowerHoistParams,
} from './powerHoist';

describe('Unit 3 Lab 3.2 — Work-Energy & Power Hoist Physics', () => {
  it('matches exact W = F·d·cos(θ) and Work-Energy Theorem ΔK = ΣW in Angled Pull mode', () => {
    const params: PowerHoistParams = {
      ...DEFAULT_POWER_HOIST_PARAMS,
      mode: 'angled-pull',
      mass: 4.0,
      appliedForce: 60,
      forceAngleDeg: 60, // cos(60°) = 0.5 -> F_parallel = 30 N
      frictionEnabled: false,
      dragEnabled: false,
    };

    let state = createInitialPowerHoistState();
    const dt = 1 / 240;
    for (let i = 0; i < 240; i++) {
      state = stepPowerHoist(state, params, dt);
    }
    const derived = computePowerHoistDerived(state, params);

    const analyticalWork =
      params.appliedForce * state.x * Math.cos((params.forceAngleDeg * Math.PI) / 180);
    expect(state.wApplied).toBeCloseTo(analyticalWork, 3);
    expect(derived.kEnergy).toBeCloseTo(analyticalWork, 3);
    expect(derived.workEnergyDriftPercent).toBeLessThan(0.01);
  });

  it('matches exact trapezoidal F(x) integral in Variable Force mode', () => {
    const params: PowerHoistParams = {
      ...DEFAULT_POWER_HOIST_PARAMS,
      mode: 'variable-force',
      mass: 5.0,
      appliedForce: 100,
      forceAngleDeg: 0,
      frictionEnabled: false,
      dragEnabled: false,
    };

    let state = createInitialPowerHoistState();
    for (let i = 0; i < 180; i++) {
      state = stepPowerHoist(state, params, 1 / 240);
    }
    const derived = computePowerHoistDerived(state, params);

    // For x < 8, F(x) = 100 * (1 - 0.1*x) => ∫ F(x) dx = 100 * (x - 0.05*x^2)
    expect(state.x).toBeLessThan(8.0);
    const exactArea = params.appliedForce * (state.x - 0.05 * state.x * state.x);
    expect(state.wApplied).toBeCloseTo(exactArea, 2);
    expect(derived.kEnergy).toBeCloseTo(exactArea, 2);
  });

  it('verifies P_avg = 0.5 * P_inst for constant-force hoist acceleration from rest (AP Topic 3.5)', () => {
    const params: PowerHoistParams = {
      ...DEFAULT_POWER_HOIST_PARAMS,
      mode: 'power-winch',
      mass: 5.0,
      appliedForce: 80,
      inclineDeg: 30,
      gravity: 9.81,
      frictionEnabled: false,
      dragEnabled: false,
    };

    let state = createInitialPowerHoistState();
    for (let i = 0; i < 240; i++) {
      state = stepPowerHoist(state, params, 1 / 240);
    }
    const derived = computePowerHoistDerived(state, params);

    // W_applied = ΔK + ΔU_g for frictionless incline hoist
    expect(state.wApplied).toBeCloseTo(derived.kEnergy + derived.uGrav, 2);
    // For constant acceleration from rest, v_avg = 0.5 * v_final => P_avg = 0.5 * P_inst
    expect(derived.pAvg).toBeCloseTo(0.5 * derived.pInst, 1);
  });

  it('guards the x = 0 backstop before RK4 so insufficient force produces zero phantom work and zero drift', () => {
    const params: PowerHoistParams = {
      ...DEFAULT_POWER_HOIST_PARAMS,
      mode: 'power-winch',
      mass: 10.0,
      appliedForce: 10, // Far below m*g*sin(30°) = 49.05 N
      inclineDeg: 30,
      gravity: 9.81,
      frictionEnabled: false,
      dragEnabled: false,
    };

    let state = createInitialPowerHoistState();
    for (let i = 0; i < 240; i++) {
      state = stepPowerHoist(state, params, 1 / 240);
    }
    const derived = computePowerHoistDerived(state, params);

    expect(state.x).toBe(0);
    expect(state.v).toBe(0);
    expect(state.wApplied).toBe(0);
    expect(state.wNet).toBe(0);
    expect(derived.accel).toBe(0);
    expect(derived.workEnergyDriftPercent).toBe(0);
  });
});
