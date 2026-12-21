/**
 * Fixed-timestep 4th-order Runge-Kutta (RK4) integrator for N-dimensional ODE systems.
 * Kept strictly pure and decoupled from Three.js and React for deterministic testing.
 */
export function rk4Step(
  y: readonly number[],
  dt: number,
  derivative: (state: readonly number[]) => number[],
): number[] {
  const n = y.length;
  const k1 = derivative(y);

  const y2 = new Array<number>(n);
  for (let i = 0; i < n; i++) y2[i] = y[i] + 0.5 * dt * k1[i];
  const k2 = derivative(y2);

  const y3 = new Array<number>(n);
  for (let i = 0; i < n; i++) y3[i] = y[i] + 0.5 * dt * k2[i];
  const k3 = derivative(y3);

  const y4 = new Array<number>(n);
  for (let i = 0; i < n; i++) y4[i] = y[i] + dt * k3[i];
  const k4 = derivative(y4);

  const next = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    next[i] = y[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  }
  return next;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
