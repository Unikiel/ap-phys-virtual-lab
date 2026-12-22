import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeImpulseBumperDerived,
  createInitialImpulseBumperState,
  DEFAULT_IMPULSE_BUMPER_PARAMS,
  stepImpulseBumper,
  type ImpulseBumperParams,
  type ImpulseBumperState,
} from '../physics/unit4/impulseBumper';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { ImpulseBumperScene } from '../scenes/unit4/ImpulseBumperScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface ImpulseSample {
  t: number;
  force: number;
  p: number;
}

const FIXED_DT = 1 / 480; // Fine RK4 step for stiff contact force accuracy

export function Unit4ImpulseBumperLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-4-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<ImpulseBumperParams>(DEFAULT_IMPULSE_BUMPER_PARAMS);
  const [simState, setSimState] = useState<ImpulseBumperState>(() =>
    createInitialImpulseBumperState(DEFAULT_IMPULSE_BUMPER_PARAMS),
  );
  const [samples, setSamples] = useState<ImpulseSample[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-4-1');
  }, [markLabInProgress]);

  const resetWith = useCallback((next: ImpulseBumperParams) => {
    const init = createInitialImpulseBumperState(next);
    stateRef.current = init;
    setSimState(init);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof ImpulseBumperParams>(key: K, value: ImpulseBumperParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (stateRef.current.t < 1e-4) {
          const init = createInitialImpulseBumperState(next);
          stateRef.current = init;
          setSimState(init);
        }
        return next;
      });
    },
    [],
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
        curr = stepImpulseBumper(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeImpulseBumperDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-359),
          { t: curr.t, force: Math.abs(d.wallForce), p: d.momentum },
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
    for (let i = 0; i < 8; i++) curr = stepImpulseBumper(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    const d = computeImpulseBumperDerived(curr, p);
    setSamples((prev) => [
      ...prev.slice(-359),
      { t: curr.t, force: Math.abs(d.wallForce), p: d.momentum },
    ]);
  };

  const derived = useMemo(
    () => computeImpulseBumperDerived(simState, params),
    [simState, params],
  );

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-4-2', label: 'Switch to Lab 4.2 (1D & 2D Collisions)' }}
      onSwitchLab={onSwitchLab}
      activeMode="bumper-impact"
      onModeChange={() => {}}
      driftIsWarning={params.frictionEnabled}
      driftBadge={
        params.frictionEnabled ? (
          <span>Track Friction Active (External Force)</span>
        ) : (
          <span className="flex items-center gap-1">
            <MathFormula latex="J \text{ vs } \Delta p" /> Drift:{' '}
            <span className="font-mono-num">{derived.impulseDriftPercent.toFixed(3)}%</span>
          </span>
        )
      }
      cameraPosition={[2.0, 2.8, 6.8]}
      cameraTarget={[2.2, 0.65, 0]}
      cameraDistance={7.0}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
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
        const merged = {
          ...DEFAULT_IMPULSE_BUMPER_PARAMS,
          ...(loaded as Partial<ImpulseBumperParams>),
        };
        setParams(merged);
        resetWith(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="J =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {simState.impulseIntegral.toFixed(2)} N·s
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="\Delta p =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {derived.deltaP.toFixed(2)} kg·m/s
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="F_{\max} =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-rose-400">
              {simState.peakForce.toFixed(1)} N
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="\Delta t =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {(simState.contactTime * 1000).toFixed(0)} ms
            </span>
          </span>
        </>
      }
      sceneContent={
        <ImpulseBumperScene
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
                Real-Time Impact Parameters
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="imp-m"
              label="Cart Mass"
              symbolLatex="m"
              value={params.mass}
              min={0.5}
              max={8}
              step={0.1}
              unit="kg"
              cedTag="4.1.A"
              onChange={(v) => updateParam('mass', v)}
            />
            <ParamControl
              id="imp-v0"
              label="Approach Speed"
              symbolLatex="v_0"
              value={params.initialSpeed}
              min={1}
              max={10}
              step={0.2}
              unit="m/s"
              unitLatex="\text{m/s}"
              cedTag="4.1.A"
              onChange={(v) => updateParam('initialSpeed', v)}
            />
            <ParamControl
              id="imp-k"
              label="Bumper Stiffness"
              symbolLatex="k"
              value={params.stiffness}
              min={80}
              max={1200}
              step={20}
              unit="N/m"
              unitLatex="\text{N/m}"
              cedTag="4.2.B"
              onChange={(v) => updateParam('stiffness', v)}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Inelastic Bumper Damping &amp; Track Friction
            </div>
            <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Inelastic Bumper Damping</span>
              <input
                type="checkbox"
                checked={params.dampingEnabled}
                onChange={(e) => updateParam('dampingEnabled', e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
            {params.dampingEnabled && (
              <ParamControl
                id="imp-zeta"
                label="Damping Ratio"
                symbolLatex="\zeta"
                value={params.dampingRatio}
                min={0.1}
                max={1.0}
                step={0.05}
                unit="—"
                onChange={(v) => updateParam('dampingRatio', v)}
              />
            )}
            <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                Track Friction (<MathFormula latex="\mu_k" />)
              </span>
              <input
                type="checkbox"
                checked={params.frictionEnabled}
                onChange={(e) => updateParam('frictionEnabled', e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
          </div>
        </>
      }
      graphsTab={
        <>
          <LiveCanvasGraph
            title="Contact Force vs. Time — Shaded Area = Impulse |J|"
            xLabel="Time t (s)"
            yLabel="Force |F| (N)"
            traces={[
              {
                label: 'F_wall',
                latex: '|F_{\\text{wall}}(t)|',
                color: '#FB7185',
                unit: 'N',
                fillArea: true,
                values: samples.map((s) => ({ x: s.t, y: s.force })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Cart Linear Momentum p(t)"
            xLabel="Time t (s)"
            yLabel="p (kg·m/s)"
            traces={[
              {
                label: 'p',
                latex: 'p(t)',
                color: '#22D3EE',
                unit: 'kg·m/s',
                values: samples.map((s) => ({ x: s.t, y: s.p })),
              },
            ]}
          />
        </>
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              Topic 4.1 · Linear Momentum
            </div>
            <MathFormula
              displayMode
              latex={`p = mv = (${params.mass.toFixed(1)})(${simState.v.toFixed(2)}) = ${derived.momentum.toFixed(2)}\\text{ kg}\\cdot\\text{m/s}`}
            />
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-rose-400">
              Topic 4.2 · Impulse–Momentum Theorem
            </div>
            <MathFormula
              displayMode
              latex={`J = F_{\\text{avg}}\\Delta t = \\Delta p = ${simState.impulseIntegral.toFixed(2)}\\text{ N}\\cdot\\text{s} \\approx ${derived.deltaP.toFixed(2)}\\text{ kg}\\cdot\\text{m/s}`}
            />
            <MathFormula
              displayMode
              latex={`F_{\\text{avg}} = \\frac{J}{\\Delta t} = ${derived.avgForce.toFixed(1)}\\text{ N},\\quad F_{\\max} = ${simState.peakForce.toFixed(1)}\\text{ N}`}
            />
          </div>
        </div>
      }
    />
  );
}
