import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeProjectile2DDerived,
  createInitialProjectile2DState,
  DEFAULT_PROJECTILE_2D_PARAMS,
  stepProjectile2D,
  type Projectile2DMode,
  type Projectile2DParams,
  type Projectile2DState,
} from '../physics/unit1/projectile2D';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { Projectile2DScene } from '../scenes/unit1/Projectile2DScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface Sample2D {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  cartX: number;
}

const FIXED_DT = 1 / 240;

const INITIAL_LAUNCH_KEYS = new Set<keyof Projectile2DParams>([
  'mode',
  'launchSpeed',
  'launchAngleDeg',
  'cartLaunchAngleDeg',
  'launchHeight',
  'cartVelocity',
]);

export function Unit1Projectile2DLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-1-2')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<Projectile2DParams>(DEFAULT_PROJECTILE_2D_PARAMS);
  const [simState, setSimState] = useState<Projectile2DState>(() =>
    createInitialProjectile2DState(DEFAULT_PROJECTILE_2D_PARAMS),
  );
  const [samples, setSamples] = useState<Sample2D[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-1-2');
  }, [markLabInProgress]);

  const resetWith = useCallback((next: Projectile2DParams) => {
    const initial = createInitialProjectile2DState(next);
    stateRef.current = initial;
    setSimState(initial);
    setSamples([
      {
        t: 0,
        x: initial.x,
        y: initial.y,
        vx: initial.vx,
        vy: initial.vy,
        cartX: initial.cartX,
      },
    ]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof Projectile2DParams>(key: K, value: Projectile2DParams[K]) => {
      const next = { ...paramsRef.current, [key]: value };
      paramsRef.current = next;
      setParams(next);

      if (
        INITIAL_LAUNCH_KEYS.has(key) ||
        (key !== 'observerFrame' && (stateRef.current.t < 1e-4 || stateRef.current.landed))
      ) {
        resetWith(next);
      }
    },
    [resetWith],
  );

  const handleToggleRun = useCallback(() => {
    if (running) {
      setRunning(false);
      return;
    }
    if (stateRef.current.landed) {
      const fresh = createInitialProjectile2DState(paramsRef.current);
      stateRef.current = fresh;
      setSimState(fresh);
      setSamples([
        { t: 0, x: fresh.x, y: fresh.y, vx: fresh.vx, vy: fresh.vy, cartX: fresh.cartX },
      ]);
      if (fresh.landed) return;
    }
    setRunning(true);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();
    let acc = 0;

    const tick = (now: number) => {
      const frameDt = Math.min((now - last) * 0.001, 0.05);
      last = now;
      acc += frameDt * (slowMo ? 0.25 : 1.0);
      let curr = stateRef.current;
      const p = paramsRef.current;
      let stepped = false;

      while (acc >= FIXED_DT) {
        curr = stepProjectile2D(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        setSamples((prev) => [
          ...prev.slice(-359),
          { t: curr.t, x: curr.x, y: curr.y, vx: curr.vx, vy: curr.vy, cartX: curr.cartX },
        ]);
        if (curr.landed) {
          setRunning(false);
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const handleStep = () => {
    setRunning(false);
    let curr = stateRef.current;
    const p = paramsRef.current;
    for (let i = 0; i < 4; i++) curr = stepProjectile2D(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    setSamples((prev) => [
      ...prev.slice(-359),
      { t: curr.t, x: curr.x, y: curr.y, vx: curr.vx, vy: curr.vy, cartX: curr.cartX },
    ]);
  };

  const derived = useMemo(() => computeProjectile2DDerived(simState, params), [simState, params]);
  const isRel = params.mode === 'relative-frame';
  const isCartFrame = isRel && params.observerFrame === 'cart';

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-1-1', label: 'Switch to Lab 1.1 (1D Motion Track)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(m) => updateParam('mode', m as Projectile2DMode)}
      driftIsWarning={params.dragEnabled}
      driftBadge={
        params.dragEnabled ? (
          <span>Air Drag Shortens Range</span>
        ) : (
          <span className="font-mono-num">
            Range Accuracy Drift: {derived.rangeDriftPercent.toFixed(3)}%
          </span>
        )
      }
      cameraPosition={[4.8, 3.6, 11.4]}
      cameraTarget={[4.8, 2.0, 0]}
      cameraDistance={11.8}
      running={running}
      onToggleRun={handleToggleRun}
      onStep={handleStep}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => resetWith(params)}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors((v) => !v)}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) => {
        const merged = { ...DEFAULT_PROJECTILE_2D_PARAMS, ...(loaded as Partial<Projectile2DParams>) };
        setParams(merged);
        resetWith(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="t =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold">{simState.t.toFixed(2)} s</span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="x =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {simState.x.toFixed(2)} m
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="y =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-violet-400">
              {simState.y.toFixed(2)} m
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="y_{\max} =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {simState.maxY.toFixed(2)} m
            </span>
          </span>
        </>
      }
      sceneContent={
        <Projectile2DScene
          params={params}
          state={simState}
          derived={derived}
          trail={samples}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <>
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                Real-Time Launch Parameters
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="p2-v0"
              label="Launch Speed"
              symbolLatex="v_0"
              value={params.launchSpeed}
              min={2}
              max={16}
              step={0.2}
              unit="m/s"
              unitLatex="\text{m/s}"
              cedTag="1.5.A"
              onChange={(v) => updateParam('launchSpeed', v)}
            />

            {!isRel ? (
              <>
                <ParamControl
                  id="p2-ang"
                  label="Launch Angle"
                  symbolLatex="\theta"
                  value={params.launchAngleDeg}
                  min={0}
                  max={90}
                  step={1}
                  unit="deg"
                  unitLatex="^\circ"
                  cedTag="1.5.B"
                  onChange={(v) => updateParam('launchAngleDeg', v)}
                />
                <ParamControl
                  id="p2-y0"
                  label="Launch Height"
                  symbolLatex="y_0"
                  value={params.launchHeight}
                  min={0}
                  max={5}
                  step={0.2}
                  unit="m"
                  cedTag="1.5.B"
                  onChange={(v) => updateParam('launchHeight', v)}
                />
              </>
            ) : (
              <>
                <ParamControl
                  id="p2-cart-ang"
                  label="Cart Launch Angle"
                  symbolLatex="\theta_{\text{rel}}"
                  value={params.cartLaunchAngleDeg}
                  min={15}
                  max={165}
                  step={1}
                  unit="deg"
                  unitLatex="^\circ"
                  cedTag="1.4.A"
                  onChange={(v) => updateParam('cartLaunchAngleDeg', v)}
                />
                <ParamControl
                  id="p2-cartv"
                  label="Cart Frame Velocity"
                  symbolLatex="v_{\text{cart}}"
                  value={params.cartVelocity}
                  min={-5}
                  max={5}
                  step={0.2}
                  unit="m/s"
                  unitLatex="\text{m/s}"
                  cedTag="1.4.A"
                  onChange={(v) => updateParam('cartVelocity', v)}
                />
                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-[var(--text-secondary)]">Observer Reference Frame</span>
                  <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-[11px]">
                    {(['ground', 'cart'] as const).map((frame) => (
                      <button
                        key={frame}
                        type="button"
                        onClick={() => updateParam('observerFrame', frame)}
                        className={`rounded px-2.5 py-1 capitalize ${
                          params.observerFrame === frame
                            ? 'bg-sky-400 font-semibold text-slate-950'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {frame}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <ParamControl
              id="p2-g"
              label="Gravitational Field"
              symbolLatex="g"
              value={params.gravity}
              min={1.6}
              max={20}
              step={0.1}
              unit="m/s²"
              unitLatex="\text{m/s}^2"
              cedTag="1.5.B"
              onChange={(v) => updateParam('gravity', v)}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Real-World Effects
            </div>
            <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                Quadratic Air Drag (<MathFormula latex="c_d" />)
              </span>
              <input
                type="checkbox"
                checked={params.dragEnabled}
                onChange={(e) => updateParam('dragEnabled', e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
            {params.dragEnabled && (
              <ParamControl
                id="p2-cd"
                label="Drag Coefficient"
                symbolLatex="c_d"
                value={params.dragCoeff}
                min={0.01}
                max={0.25}
                step={0.01}
                unit="kg/m"
                unitLatex="\text{kg/m}"
                onChange={(v) => updateParam('dragCoeff', v)}
              />
            )}
          </div>
        </>
      }
      graphsTab={
        <>
          <LiveCanvasGraph
            title={isCartFrame ? 'Trajectory y vs. x (Cart Frame)' : 'Trajectory y vs. x'}
            xLabel={isCartFrame ? 'Relative Horizontal x_rel (m)' : 'Horizontal x (m)'}
            yLabel="Height y (m)"
            traces={[
              {
                label: isCartFrame ? 'y(x_rel)' : 'y(x)',
                latex: isCartFrame ? 'y(x_{\\text{rel}})' : 'y(x)',
                color: '#38BDF8',
                unit: 'm',
                values: samples.map((s) => ({ x: isCartFrame ? s.x - s.cartX : s.x, y: s.y })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Independent Velocity Components"
            xLabel="Time t (s)"
            yLabel="Velocity (m/s)"
            traces={[
              {
                label: 'vx',
                latex: 'v_x(t)',
                color: '#34D399',
                unit: 'm/s',
                values: samples.map((s) => ({ x: s.t, y: s.vx })),
              },
              {
                label: 'vy',
                latex: 'v_y(t)',
                color: '#A78BFA',
                unit: 'm/s',
                values: samples.map((s) => ({ x: s.t, y: s.vy })),
              },
            ]}
          />
        </>
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-emerald-400">
              {params.dragEnabled
                ? 'Non-Ideal Horizontal Motion (Air Drag Active)'
                : 'Topic 1.5 · Horizontal Component (Constant Velocity)'}
            </div>
            {params.dragEnabled ? (
              <MathFormula
                displayMode
                latex={`a_x = -\\frac{c_d}{m}|\\vec{v}|v_x = ${derived.ax.toFixed(2)}\\text{ m/s}^2,\\quad v_x = ${simState.vx.toFixed(2)}\\text{ m/s}`}
              />
            ) : (
              <MathFormula
                displayMode
                latex={`x = v_{x0}t = (${simState.vx.toFixed(2)})(${simState.t.toFixed(2)}) = ${simState.x.toFixed(2)}\\text{ m}`}
              />
            )}
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-violet-400">
              {params.dragEnabled
                ? 'Non-Ideal Vertical Motion (Gravity + Air Drag)'
                : 'Topic 1.5 · Vertical Component (Free Fall)'}
            </div>
            {params.dragEnabled ? (
              <MathFormula
                displayMode
                latex={`a_y = -g - \\frac{c_d}{m}|\\vec{v}|v_y = ${derived.ay.toFixed(2)}\\text{ m/s}^2,\\quad v_y = ${simState.vy.toFixed(2)}\\text{ m/s}`}
              />
            ) : (
              <MathFormula
                displayMode
                latex={`y = y_0 + v_{y0}t - \\frac{1}{2}gt^2 = ${simState.y.toFixed(2)}\\text{ m}`}
              />
            )}
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-amber-400">
              {isRel
                ? 'Topic 1.4 · Galilean Relative Velocity'
                : params.dragEnabled
                  ? 'Drag-Shortened Trajectory vs. Ideal Vacuum'
                  : 'Topic 1.5 · Ideal Range & Apex'}
            </div>
            {isRel ? (
              <MathFormula
                displayMode
                latex={`v_{x,\\text{ground}} = v_{x,\\text{rel}} + v_{\\text{cart}} = ${derived.relVx.toFixed(2)} + ${params.cartVelocity.toFixed(2)} = ${simState.vx.toFixed(2)}\\text{ m/s}`}
              />
            ) : params.dragEnabled ? (
              <MathFormula
                displayMode
                latex={`x = ${simState.x.toFixed(2)}\\text{ m}\\;(\\text{Ideal } R = ${derived.analyticalRange.toFixed(2)}\\text{ m}),\\quad y_{\\max} = ${simState.maxY.toFixed(2)}\\text{ m}`}
              />
            ) : (
              <MathFormula
                displayMode
                latex={`R_{\\text{ideal}} = ${derived.analyticalRange.toFixed(2)}\\text{ m},\\quad y_{\\max,\\text{ideal}} = ${derived.analyticalMaxY.toFixed(2)}\\text{ m}`}
              />
            )}
          </div>
        </div>
      }
    />
  );
}
