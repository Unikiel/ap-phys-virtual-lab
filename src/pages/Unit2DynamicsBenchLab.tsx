import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeDynamicsBenchDerived,
  createInitialDynamicsBenchState,
  DEFAULT_DYNAMICS_BENCH_PARAMS,
  stepDynamicsBench,
  type DynamicsBenchMode,
  type DynamicsBenchParams,
  type DynamicsBenchState,
} from '../physics/unit2/dynamicsBench';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { DynamicsBenchScene } from '../scenes/unit2/DynamicsBenchScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface DynSample {
  t: number;
  v: number;
  a: number;
  tension: number;
}

const FIXED_DT = 1 / 240;

export function Unit2DynamicsBenchLab({
  onSwitchLab,
  labId = 'lab-2-1',
  initialMode = 'classic-atwood',
  siblingLab = { id: 'lab-2-2', label: 'Switch to Lab 2.2 (Incline & Spring)' },
}: {
  onSwitchLab: (labId: string) => void;
  labId?: string;
  initialMode?: DynamicsBenchMode;
  siblingLab?: { id: string; label: string };
}) {
  const lab = getLabById(labId)!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<DynamicsBenchParams>(() => ({
    ...DEFAULT_DYNAMICS_BENCH_PARAMS,
    mode: initialMode,
  }));
  const [simState, setSimState] = useState<DynamicsBenchState>(() =>
    createInitialDynamicsBenchState(),
  );
  const [samples, setSamples] = useState<DynSample[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress(labId);
  }, [markLabInProgress, labId]);

  const handleReset = useCallback(() => {
    const fresh = createInitialDynamicsBenchState();
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof DynamicsBenchParams>(key: K, value: DynamicsBenchParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (key === 'mode') handleReset();
        return next;
      });
    },
    [handleReset],
  );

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
        curr = stepDynamicsBench(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeDynamicsBenchDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-359),
          { t: curr.t, v: curr.v, a: d.accel, tension: d.tension },
        ]);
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
    for (let i = 0; i < 4; i++) curr = stepDynamicsBench(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    const d = computeDynamicsBenchDerived(curr, p);
    setSamples((prev) => [
      ...prev.slice(-359),
      { t: curr.t, v: curr.v, a: d.accel, tension: d.tension },
    ]);
  };

  const derived = useMemo(() => computeDynamicsBenchDerived(simState, params), [simState, params]);
  const isClassic = params.mode === 'classic-atwood';
  const isAtwood = params.mode === 'atwood';
  const hasPulley = isClassic || isAtwood;

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={siblingLab}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(m) => updateParam('mode', m as DynamicsBenchMode)}
      driftIsWarning={derived.isStaticHeld}
      driftBadge={
        derived.isStaticHeld ? (
          <span>Static Equilibrium Held (<MathFormula latex="\sum \vec{F} = 0" />)</span>
        ) : (
          <span className="flex items-center gap-1">
            <MathFormula latex="a_{\text{sys}} =" />
            <span className="font-mono-num">{derived.accel.toFixed(2)} m/s²</span>
          </span>
        )
      }
      cameraPosition={isClassic ? [2.5, 3.0, 7.6] : [2.4, 3.4, 8.2]}
      cameraTarget={isClassic ? [2.5, 2.35, 0] : [2.5, 1.8, 0]}
      cameraDistance={isClassic ? 7.8 : 8.4}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={handleStep}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={handleReset}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors((v) => !v)}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) => {
        setParams({ ...DEFAULT_DYNAMICS_BENCH_PARAMS, ...(loaded as Partial<DynamicsBenchParams>) });
        handleReset();
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="a =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-rose-400">
              {derived.accel.toFixed(2)} m/s²
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="v =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {simState.v.toFixed(2)} m/s
            </span>
          </span>
          {hasPulley ? (
            <span className="flex items-center gap-1">
              <MathFormula latex="T =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.tension.toFixed(2)} N
              </span>
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <MathFormula latex="\Delta x_{\text{eq}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.equilibriumStretch.toFixed(2)} m
              </span>
            </span>
          )}
        </>
      }
      sceneContent={
        <DynamicsBenchScene
          params={params}
          state={simState}
          derived={derived}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <>
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                Real-Time Dynamics Parameters
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="d2-m1"
              label={isClassic ? 'Left Hanging Mass' : isAtwood ? 'Table Block Mass' : 'Incline Block Mass'}
              symbolLatex="m_1"
              value={params.m1}
              min={0.5}
              max={10}
              step={0.2}
              unit="kg"
              cedTag="2.1.A"
              onChange={(v) => updateParam('m1', v)}
            />

            {hasPulley ? (
              <ParamControl
                id="d2-m2"
                label={isClassic ? 'Right Hanging Mass' : 'Hanging Block Mass'}
                symbolLatex="m_2"
                value={params.m2}
                min={0.5}
                max={10}
                step={0.2}
                unit="kg"
                cedTag="2.5.A"
                onChange={(v) => updateParam('m2', v)}
              />
            ) : (
              <>
                <ParamControl
                  id="d2-ang"
                  label="Incline Angle"
                  symbolLatex="\theta"
                  value={params.inclineDeg}
                  min={5}
                  max={50}
                  step={1}
                  unit="deg"
                  unitLatex="^\circ"
                  cedTag="2.2.A"
                  onChange={(v) => updateParam('inclineDeg', v)}
                />
                <ParamControl
                  id="d2-k"
                  label="Spring Constant"
                  symbolLatex="k"
                  value={params.springK}
                  min={20}
                  max={300}
                  step={5}
                  unit="N/m"
                  unitLatex="\text{N/m}"
                  cedTag="2.8.A"
                  onChange={(v) => updateParam('springK', v)}
                />
              </>
            )}

            <ParamControl
              id="d2-g"
              label="Gravitational Field"
              symbolLatex="g"
              value={params.gravity}
              min={1.6}
              max={15}
              step={0.1}
              unit="m/s²"
              unitLatex="\text{m/s}^2"
              cedTag="2.6.B"
              onChange={(v) => updateParam('gravity', v)}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Friction &amp; Real-World Damping
            </div>
            {!isClassic && (
              <>
                <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>
                    Static &amp; Kinetic Friction (<MathFormula latex="\mu_s, \mu_k" />)
                  </span>
                  <input
                    type="checkbox"
                    checked={params.frictionEnabled}
                    onChange={(e) => updateParam('frictionEnabled', e.target.checked)}
                    className="h-4 w-4 accent-amber-400"
                  />
                </label>
                {params.frictionEnabled && (
                  <>
                    <ParamControl
                      id="d2-mus"
                      label="Static Friction"
                      symbolLatex="\mu_s"
                      value={params.muS}
                      min={0.05}
                      max={0.8}
                      step={0.02}
                      unit="—"
                      cedTag="2.7.B"
                      onChange={(v) => updateParam('muS', v)}
                    />
                    <ParamControl
                      id="d2-muk"
                      label="Kinetic Friction"
                      symbolLatex="\mu_k"
                      value={params.muK}
                      min={0.02}
                      max={0.7}
                      step={0.02}
                      unit="—"
                      cedTag="2.7.A"
                      onChange={(v) => updateParam('muK', v)}
                    />
                  </>
                )}
              </>
            )}
            <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Air / Viscous Damping</span>
              <input
                type="checkbox"
                checked={params.dampingEnabled}
                onChange={(e) => updateParam('dampingEnabled', e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
          </div>
        </>
      }
      graphsTab={
        <>
          <LiveCanvasGraph
            title="System Velocity & Acceleration"
            xLabel="Time t (s)"
            yLabel="v (m/s) / a (m/s²)"
            traces={[
              {
                label: 'v',
                latex: 'v(t)',
                color: '#22D3EE',
                unit: 'm/s',
                values: samples.map((s) => ({ x: s.t, y: s.v })),
              },
              {
                label: 'a',
                latex: 'a(t)',
                color: '#FB7185',
                unit: 'm/s²',
                values: samples.map((s) => ({ x: s.t, y: s.a })),
              },
            ]}
          />
          {hasPulley && (
            <LiveCanvasGraph
              title="Rope Tension vs. Time"
              xLabel="Time t (s)"
              yLabel="Tension (N)"
              traces={[
                {
                  label: 'T',
                  latex: 'T(t)',
                  color: '#FACC15',
                  unit: 'N',
                  values: samples.map((s) => ({ x: s.t, y: s.tension })),
                },
              ]}
            />
          )}
        </>
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              Topic 2.5 · Newton’s Second Law (System)
            </div>
            <MathFormula
              displayMode
              latex={`a_{\\text{sys}} = \\frac{\\sum F}{m_{\\text{sys}}} = ${derived.accel.toFixed(2)}\\text{ m/s}^2`}
            />
          </div>
          {isClassic ? (
            <>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-amber-400">
                  Topic 2.5 · Classic Atwood Acceleration &amp; Tension
                </div>
                {params.dampingEnabled ? (
                  <>
                    <MathFormula
                      displayMode
                      latex={`a_{\\text{sys}} = \\frac{(m_2 - m_1)g - b v}{m_1 + m_2} = ${derived.accel.toFixed(2)}\\text{ m/s}^2`}
                    />
                    <MathFormula
                      displayMode
                      latex={`T = m_2(g - a) = (${params.m2.toFixed(1)})(${params.gravity.toFixed(2)} - ${derived.accel.toFixed(2)}) = ${derived.tension.toFixed(2)}\\text{ N}`}
                    />
                  </>
                ) : (
                  <>
                    <MathFormula
                      displayMode
                      latex={`a_{\\text{sys}} = \\frac{(m_2 - m_1)g}{m_1 + m_2} = \\frac{(${params.m2.toFixed(1)} - ${params.m1.toFixed(1)})(${params.gravity.toFixed(2)})}{${(params.m1 + params.m2).toFixed(1)}} = ${derived.analyticalAccel.toFixed(2)}\\text{ m/s}^2`}
                    />
                    <MathFormula
                      displayMode
                      latex={`T = \\frac{2m_1 m_2}{m_1 + m_2}g = ${derived.tension.toFixed(2)}\\text{ N}`}
                    />
                  </>
                )}
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-emerald-400">
                  Topic 2.1 · System Center of Mass
                </div>
                <MathFormula
                  displayMode
                  latex={`y_{\\text{cm}} = \\frac{m_1 y_1 + m_2 y_2}{m_1 + m_2} = ${derived.yCm.toFixed(2)}\\text{ m}`}
                />
              </div>
            </>
          ) : isAtwood ? (
            <>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-amber-400">
                  Topic 2.3 · Tension &amp; Newton’s Third Law Pair
                </div>
                <MathFormula
                  displayMode
                  latex={`T = m_2(g - a) = (${params.m2.toFixed(1)})(${params.gravity.toFixed(2)} - ${derived.accel.toFixed(2)}) = ${derived.tension.toFixed(2)}\\text{ N}`}
                />
                <MathFormula
                  displayMode
                  latex={`|\\vec{F}_{1\\text{ on }2}| = |\\vec{F}_{2\\text{ on }1}| = ${derived.tension.toFixed(2)}\\text{ N}`}
                />
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-emerald-400">
                  Topic 2.1 · System Center of Mass
                </div>
                <MathFormula
                  displayMode
                  latex={`x_{\\text{cm}} = \\frac{m_1 x_1 + m_2 x_2}{m_1 + m_2} = ${derived.xCm.toFixed(2)}\\text{ m}`}
                />
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-1 text-[11px] font-semibold text-emerald-400">
                Topic 2.8 · Hooke’s Law &amp; Incline Equilibrium
              </div>
              <MathFormula
                displayMode
                latex={`|\\vec{F}_s| = k|\\Delta x| = (${params.springK.toFixed(0)})(${Math.abs(simState.s).toFixed(2)}) = ${Math.abs(derived.fSpring).toFixed(2)}\\text{ N}`}
              />
              <MathFormula
                displayMode
                latex={`\\Delta x_{\\text{eq}} = \\frac{mg\\sin\\theta}{k} = ${derived.equilibriumStretch.toFixed(2)}\\text{ m}`}
              />
            </div>
          )}
        </div>
      }
    />
  );
}
