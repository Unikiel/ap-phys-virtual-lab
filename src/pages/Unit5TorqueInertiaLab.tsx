import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeTorqueInertiaDerived,
  createInitialTorqueInertiaState,
  DEFAULT_TORQUE_INERTIA_PARAMS,
  stepTorqueInertia,
  type PulleyShape,
  type TorqueInertiaMode,
  type TorqueInertiaParams,
  type TorqueInertiaState,
} from '../physics/unit5/torqueInertia';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { TorqueInertiaScene } from '../scenes/unit5/TorqueInertiaScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface TorqueSample {
  t: number;
  omega: number;
  alpha: number;
  tauNet: number;
}

const FIXED_DT = 1 / 240;

export function Unit5TorqueInertiaLab({
  onSwitchLab,
  labId = 'lab-5-2',
  initialMode = 'beam-balance',
  siblingLab = { id: 'lab-5-3', label: 'Switch to Lab 5.3 (Massive Pulley Inertia)' },
}: {
  onSwitchLab: (labId: string) => void;
  labId?: string;
  initialMode?: TorqueInertiaMode;
  siblingLab?: { id: string; label: string };
}) {
  const lab = getLabById(labId)!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<TorqueInertiaParams>(() => ({
    ...DEFAULT_TORQUE_INERTIA_PARAMS,
    mode: initialMode,
  }));
  const [simState, setSimState] = useState<TorqueInertiaState>(() =>
    createInitialTorqueInertiaState(),
  );
  const [samples, setSamples] = useState<TorqueSample[]>([]);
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
    const fresh = createInitialTorqueInertiaState();
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof TorqueInertiaParams>(key: K, value: TorqueInertiaParams[K]) => {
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
      const prevT = stateRef.current.t;
      let curr = stateRef.current;
      const p = paramsRef.current;
      let stepped = false;

      while (acc >= FIXED_DT) {
        curr = stepTorqueInertia(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped && curr.t !== prevT) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeTorqueInertiaDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-359),
          { t: curr.t, omega: curr.omega, alpha: d.alpha, tauNet: d.tauNet },
        ]);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const handleStep = () => {
    setRunning(false);
    const prevT = stateRef.current.t;
    let curr = stateRef.current;
    const p = paramsRef.current;
    for (let i = 0; i < 4; i++) curr = stepTorqueInertia(curr, p, FIXED_DT);
    if (curr.t !== prevT) {
      stateRef.current = curr;
      setSimState(curr);
      const d = computeTorqueInertiaDerived(curr, p);
      setSamples((prev) => [
        ...prev.slice(-359),
        { t: curr.t, omega: curr.omega, alpha: d.alpha, tauNet: d.tauNet },
      ]);
    }
  };

  const derived = useMemo(() => computeTorqueInertiaDerived(simState, params), [simState, params]);
  const isBeam = params.mode === 'beam-balance';

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={siblingLab}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(m) => updateParam('mode', m as TorqueInertiaMode)}
      driftIsWarning={isBeam ? !derived.isBalanced : false}
      driftBadge={
        isBeam ? (
          derived.isBalanced ? (
            <span>Rotational Equilibrium (<MathFormula latex="\sum \tau = 0" />)</span>
          ) : (
            <span className="flex items-center gap-1">
              <MathFormula latex="\sum \tau =" />
              <span className="font-mono-num">{derived.tauNet.toFixed(2)} N·m</span>
            </span>
          )
        ) : (
          <span className="flex items-center gap-1">
            <MathFormula latex="I =" />
            <span className="font-mono-num">{derived.inertiaTotal.toFixed(3)} kg·m²</span>
          </span>
        )
      }
      cameraPosition={isBeam ? [0.2, 2.4, 6.2] : [0.5, 2.7, 6.8]}
      cameraTarget={isBeam ? [0, 1.5, 0] : [0, 2.0, 0]}
      cameraDistance={isBeam ? 6.4 : 7.0}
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
        setParams({ ...DEFAULT_TORQUE_INERTIA_PARAMS, ...(loaded as Partial<TorqueInertiaParams>) });
        handleReset();
      }}
      telemetryHud={
        isBeam ? (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="\tau_1 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                +{derived.tau1.toFixed(2)} N·m
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="\tau_2 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-orange-400">
                {derived.tau2.toFixed(2)} N·m
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="\alpha =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.alpha.toFixed(2)} rad/s²
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="a =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-rose-400">
                {derived.linearAccel.toFixed(2)} m/s²
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="\alpha =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-cyan-400">
                {derived.alpha.toFixed(2)} rad/s²
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="T =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.tension.toFixed(2)} N
              </span>
            </span>
          </>
        )
      }
      sceneContent={
        <TorqueInertiaScene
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
                {isBeam ? 'Static Torque Beam Parameters' : 'Massive Pulley Parameters'}
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            {isBeam ? (
              <>
                <ParamControl
                  id="u5-m1"
                  label="Left Hanging Mass"
                  symbolLatex="m_1"
                  value={params.m1}
                  min={0.5}
                  max={8}
                  step={0.25}
                  unit="kg"
                  cedTag="5.3.A"
                  onChange={(v) => updateParam('m1', v)}
                />
                <ParamControl
                  id="u5-r1"
                  label="Left Lever Arm"
                  symbolLatex="r_1"
                  value={params.r1}
                  min={0.25}
                  max={1.8}
                  step={0.05}
                  unit="m"
                  cedTag="5.3.A"
                  onChange={(v) => updateParam('r1', v)}
                />
                <ParamControl
                  id="u5-m2"
                  label="Right Hanging Mass"
                  symbolLatex="m_2"
                  value={params.m2}
                  min={0.5}
                  max={8}
                  step={0.25}
                  unit="kg"
                  cedTag="5.5.A"
                  onChange={(v) => updateParam('m2', v)}
                />
                <ParamControl
                  id="u5-r2"
                  label="Right Lever Arm"
                  symbolLatex="r_2"
                  value={params.r2}
                  min={0.25}
                  max={1.8}
                  step={0.05}
                  unit="m"
                  cedTag="5.5.A"
                  onChange={(v) => updateParam('r2', v)}
                />
              </>
            ) : (
              <>
                <div className="flex gap-1.5">
                  {(
                    [
                      ['solid-disk', 'Solid Disk (I = ½MR²)'],
                      ['hollow-hoop', 'Hollow Hoop (I = MR²)'],
                    ] as [PulleyShape, string][]
                  ).map(([shapeId, label]) => (
                    <button
                      key={shapeId}
                      type="button"
                      onClick={() => updateParam('pulleyShape', shapeId)}
                      className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors ${
                        params.pulleyShape === shapeId
                          ? 'bg-amber-400 font-semibold text-slate-950'
                          : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <ParamControl
                  id="u5-hang-m"
                  label="Hanging Mass"
                  symbolLatex="m"
                  value={params.m1}
                  min={0.5}
                  max={8}
                  step={0.25}
                  unit="kg"
                  cedTag="5.6.A"
                  onChange={(v) => updateParam('m1', v)}
                />
                <ParamControl
                  id="u5-pulley-m"
                  label="Pulley Mass"
                  symbolLatex="M"
                  value={params.m2}
                  min={0.5}
                  max={8}
                  step={0.25}
                  unit="kg"
                  cedTag="5.4.A"
                  onChange={(v) => updateParam('m2', v)}
                />
                <ParamControl
                  id="u5-pulley-r"
                  label="Pulley Radius"
                  symbolLatex="R"
                  value={params.pulleyRadius}
                  min={0.25}
                  max={0.8}
                  step={0.05}
                  unit="m"
                  cedTag="5.4.A"
                  onChange={(v) => updateParam('pulleyRadius', v)}
                />
              </>
            )}

            <ParamControl
              id="u5-g"
              label="Gravitational Field"
              symbolLatex="g"
              value={params.gravity}
              min={1.6}
              max={15}
              step={0.1}
              unit="m/s²"
              unitLatex="\text{m/s}^2"
              cedTag="5.6.A"
              onChange={(v) => updateParam('gravity', v)}
            />
          </div>

          <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Pivot / Bearing Viscous Damping</span>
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
            title="Angular Velocity & Acceleration"
            xLabel="Time t (s)"
            yLabel="ω (rad/s) / α (rad/s²)"
            traces={[
              {
                label: 'ω',
                latex: '\\omega(t)',
                color: '#22D3EE',
                unit: 'rad/s',
                values: samples.map((s) => ({ x: s.t, y: s.omega })),
              },
              {
                label: 'α',
                latex: '\\alpha(t)',
                color: '#FB7185',
                unit: 'rad/s²',
                values: samples.map((s) => ({ x: s.t, y: s.alpha })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Net Torque vs. Time"
            xLabel="Time t (s)"
            yLabel="Net Torque (N·m)"
            traces={[
              {
                label: 'τ_net',
                latex: '\\tau_{\\text{net}}(t)',
                color: '#FACC15',
                unit: 'N·m',
                values: samples.map((s) => ({ x: s.t, y: s.tauNet })),
              },
            ]}
          />
        </>
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              Topic 5.3 &amp; 5.6 · Newton’s Second Law for Rotation
            </div>
            <MathFormula
              displayMode
              latex={`\\alpha = \\frac{\\sum \\tau}{I} = \\frac{${derived.tauNet.toFixed(2)}}{${derived.inertiaTotal.toFixed(3)}} = ${derived.alpha.toFixed(2)}\\text{ rad/s}^2`}
            />
          </div>
          {isBeam ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-1 text-[11px] font-semibold text-amber-400">
                Topic 5.5 · Static Rotational Equilibrium
              </div>
              <MathFormula
                displayMode
                latex={`\\tau_1 = r_1 m_1 g\\cos\\theta = +${derived.tau1.toFixed(2)}\\text{ N}\\cdot\\text{m}`}
              />
              <MathFormula
                displayMode
                latex={`\\tau_2 = -r_2 m_2 g\\cos\\theta = ${derived.tau2.toFixed(2)}\\text{ N}\\cdot\\text{m}`}
              />
              <MathFormula
                displayMode
                latex={`I_{\\text{sys}} = \\frac{1}{12}M_b L^2 + m_1 r_1^2 + m_2 r_2^2 = ${derived.inertiaTotal.toFixed(2)}\\text{ kg}\\cdot\\text{m}^2`}
              />
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-1 text-[11px] font-semibold text-emerald-400">
                Topic 5.4 &amp; 5.6 · Coupled Massive Pulley Dynamics
              </div>
              <MathFormula
                displayMode
                latex={`I = ${params.pulleyShape === 'solid-disk' ? '\\frac{1}{2}' : ''}MR^2 = ${derived.inertiaTotal.toFixed(3)}\\text{ kg}\\cdot\\text{m}^2`}
              />
              <MathFormula
                displayMode
                latex={
                  params.dampingEnabled
                    ? `a = \\frac{mg - b\\omega/R}{m + cM} = ${derived.linearAccel.toFixed(2)}\\text{ m/s}^2, \\quad T = m(g - a) = ${derived.tension.toFixed(2)}\\text{ N}`
                    : `a = \\frac{mg}{m + cM} = ${derived.linearAccel.toFixed(2)}\\text{ m/s}^2, \\quad T = m(g - a) = ${derived.tension.toFixed(2)}\\text{ N}`
                }
              />
              <MathFormula
                displayMode
                latex={
                  params.dampingEnabled
                    ? `\\sum \\tau = RT - b\\omega = ${derived.tau1.toFixed(2)} ${derived.tau2 < 0 ? '-' : '+'} ${Math.abs(derived.tau2).toFixed(2)} = ${derived.tauNet.toFixed(2)}\\text{ N}\\cdot\\text{m}`
                    : `\\sum \\tau = RT = ${derived.tauNet.toFixed(2)}\\text{ N}\\cdot\\text{m}`
                }
              />
            </div>
          )}
        </div>
      }
    />
  );
}
