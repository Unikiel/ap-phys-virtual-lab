import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeAngularMomentumDerived,
  createInitialAngularMomentumState,
  DEFAULT_ANGULAR_MOMENTUM_PARAMS,
  stepAngularMomentum,
  type AngularMomentumMode,
  type AngularMomentumParams,
  type AngularMomentumState,
} from '../physics/unit6/angularMomentum';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { AngularMomentumScene } from '../scenes/unit6/AngularMomentumScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface AngMomSample {
  t: number;
  L: number;
  omegaOrV: number;
  kEnergy: number;
}

const FIXED_DT = 1 / 240;

export function Unit6AngularMomentumLab({
  onSwitchLab,
  labId = 'lab-6-2',
  initialMode = 'turntable',
  siblingLab = { id: 'lab-6-3', label: 'Switch to Lab 6.3 (Keplerian Orbits)' },
}: {
  onSwitchLab: (labId: string) => void;
  labId?: string;
  initialMode?: AngularMomentumMode;
  siblingLab?: { id: string; label: string };
}) {
  const lab = getLabById(labId)!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<AngularMomentumParams>(() => ({
    ...DEFAULT_ANGULAR_MOMENTUM_PARAMS,
    mode: initialMode,
  }));
  const [simState, setSimState] = useState<AngularMomentumState>(() =>
    createInitialAngularMomentumState({ ...DEFAULT_ANGULAR_MOMENTUM_PARAMS, mode: initialMode }),
  );
  const [samples, setSamples] = useState<AngMomSample[]>([]);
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

  const handleReset = useCallback((override?: AngularMomentumParams) => {
    const p = override ?? paramsRef.current;
    const fresh = createInitialAngularMomentumState(p);
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof AngularMomentumParams>(key: K, value: AngularMomentumParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (key === 'mode') {
          handleReset(next);
        } else if (
          stateRef.current.t === 0 &&
          (key === 'initialOmega' ||
            key === 'diskMass' ||
            key === 'sliderMass' ||
            key === 'orbitR0' ||
            key === 'orbitV0' ||
            key === 'centralMu')
        ) {
          const fresh = createInitialAngularMomentumState(next);
          stateRef.current = fresh;
          setSimState(fresh);
        }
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
        curr = stepAngularMomentum(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeAngularMomentumDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-359),
          p.mode === 'turntable'
            ? { t: curr.t, L: curr.L, omegaOrV: d.omega, kEnergy: d.kRot }
            : { t: curr.t, L: d.lOrbit, omegaOrV: d.speed, kEnergy: d.kOrbit },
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
    for (let i = 0; i < 4; i++) curr = stepAngularMomentum(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    const d = computeAngularMomentumDerived(curr, p);
    setSamples((prev) => [
      ...prev.slice(-359),
      p.mode === 'turntable'
        ? { t: curr.t, L: curr.L, omegaOrV: d.omega, kEnergy: d.kRot }
        : { t: curr.t, L: d.lOrbit, omegaOrV: d.speed, kEnergy: d.kOrbit },
    ]);
  };

  const derived = useMemo(
    () => computeAngularMomentumDerived(simState, params),
    [simState, params],
  );
  const isTurntable = params.mode === 'turntable';

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={siblingLab}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(m) => updateParam('mode', m as AngularMomentumMode)}
      driftIsWarning={isTurntable && params.dragEnabled}
      driftBadge={
        isTurntable ? (
          params.dragEnabled ? (
            <span>External Drag Torque (<MathFormula latex="\Delta L = \tau_{\text{avg}}\Delta t" />)</span>
          ) : (
            <span className="flex items-center gap-1">
              <MathFormula latex="L" />
              <span>Drift:</span>
              <span className="font-mono-num">{derived.lDriftPercent.toFixed(3)}%</span>
            </span>
          )
        ) : (
          <span className="flex items-center gap-1">
            <MathFormula latex="L" />
            <span>Drift:</span>
            <span className="font-mono-num">{derived.orbitLDriftPercent.toFixed(3)}%</span>
          </span>
        )
      }
      cameraPosition={isTurntable ? [2.8, 3.6, 5.2] : [0, 6.2, 6.2]}
      cameraTarget={isTurntable ? [0, 1.3, 0] : [0, 1.45, 0]}
      cameraDistance={isTurntable ? 6.2 : 8.2}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={handleStep}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => handleReset()}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors((v) => !v)}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) => {
        const merged = {
          ...DEFAULT_ANGULAR_MOMENTUM_PARAMS,
          ...(loaded as Partial<AngularMomentumParams>),
        };
        setParams(merged);
        handleReset(merged);
      }}
      telemetryHud={
        isTurntable ? (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="L =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-purple-300">
                {simState.L.toFixed(2)} kg·m²/s
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="\omega =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-cyan-400">
                {derived.omega.toFixed(2)} rad/s
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="I =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.inertia.toFixed(2)} kg·m²
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="K_{\text{rot}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.kRot.toFixed(1)} J
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="r =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.r.toFixed(2)} m
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="v =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-cyan-400">
                {derived.speed.toFixed(2)} m/s
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="L =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-purple-300">
                {derived.lOrbit.toFixed(2)} kg·m²/s
              </span>
            </span>
          </>
        )
      }
      sceneContent={
        <AngularMomentumScene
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
                {isTurntable ? 'Turntable Inertia Parameters' : 'Kepler Orbit Parameters'}
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            {isTurntable ? (
              <>
                <ParamControl
                  id="u6-r"
                  label="Sliding Mass Radius (Drag Live!)"
                  symbolLatex="r"
                  value={params.sliderRadius}
                  min={0.25}
                  max={1.3}
                  step={0.02}
                  unit="m"
                  cedTag="6.4.A"
                  onChange={(v) => updateParam('sliderRadius', v)}
                />
                <ParamControl
                  id="u6-w0"
                  label="Initial Angular Speed"
                  symbolLatex="\omega_0"
                  value={params.initialOmega}
                  min={1}
                  max={8}
                  step={0.2}
                  unit="rad/s"
                  unitLatex="\text{rad/s}"
                  cedTag="6.3.A"
                  onChange={(v) => updateParam('initialOmega', v)}
                />
                <ParamControl
                  id="u6-ms"
                  label="Each Sliding Mass"
                  symbolLatex="m"
                  value={params.sliderMass}
                  min={0.5}
                  max={4}
                  step={0.25}
                  unit="kg"
                  cedTag="6.4.A"
                  onChange={(v) => updateParam('sliderMass', v)}
                />
                <ParamControl
                  id="u6-md"
                  label="Turntable Disk Mass"
                  symbolLatex="M_d"
                  value={params.diskMass}
                  min={1}
                  max={8}
                  step={0.5}
                  unit="kg"
                  cedTag="6.3.A"
                  onChange={(v) => updateParam('diskMass', v)}
                />
              </>
            ) : (
              <>
                <ParamControl
                  id="u6-r0"
                  label="Launch Distance"
                  symbolLatex="r_0"
                  value={params.orbitR0}
                  min={1.8}
                  max={3.4}
                  step={0.1}
                  unit="m"
                  cedTag="6.6.A"
                  onChange={(v) => updateParam('orbitR0', v)}
                />
                <ParamControl
                  id="u6-v0"
                  label="Tangential Launch Speed"
                  symbolLatex="v_0"
                  value={params.orbitV0}
                  min={1.5}
                  max={3.4}
                  step={0.05}
                  unit="m/s"
                  unitLatex="\text{m/s}"
                  cedTag="6.6.A"
                  onChange={(v) => updateParam('orbitV0', v)}
                />
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
                  Circular speed at <MathFormula latex={`r_0 = ${params.orbitR0.toFixed(1)}\\text{ m}`} />:{' '}
                  <span className="font-mono-num font-semibold text-sky-400">
                    {derived.vCircular.toFixed(2)} m/s
                  </span>
                </div>
                <ParamControl
                  id="u6-mu"
                  label="Gravitational Parameter"
                  symbolLatex="GM"
                  value={params.centralMu}
                  min={10}
                  max={24}
                  step={0.5}
                  unit="m³/s²"
                  unitLatex="\text{m}^3/\text{s}^2"
                  cedTag="6.6.A"
                  onChange={(v) => updateParam('centralMu', v)}
                />
              </>
            )}
          </div>

          {isTurntable && (
            <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>
                  External Bearing Drag (<MathFormula latex="\tau_{\text{drag}} = -b\omega" />)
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
                  id="u6-drag"
                  label="Bearing Drag Coeff"
                  symbolLatex="b"
                  value={params.dragCoeff}
                  min={0.05}
                  max={0.6}
                  step={0.05}
                  unit="N·m·s"
                  unitLatex="\text{N}\cdot\text{m}\cdot\text{s}"
                  cedTag="6.3.B"
                  onChange={(v) => updateParam('dragCoeff', v)}
                />
              )}
            </div>
          )}
        </>
      }
      graphsTab={
        <>
          <LiveCanvasGraph
            title="Angular Momentum L vs. Time"
            xLabel="Time t (s)"
            yLabel="L (kg·m²/s)"
            traces={[
              {
                label: 'L',
                latex: 'L(t)',
                color: '#C084FC',
                unit: 'kg·m²/s',
                values: samples.map((s) => ({ x: s.t, y: s.L })),
              },
            ]}
          />
          <LiveCanvasGraph
            title={isTurntable ? 'Angular Speed ω & Rotational Kinetic Energy' : 'Orbital Speed v & Kinetic Energy'}
            xLabel="Time t (s)"
            yLabel={isTurntable ? 'ω (rad/s) / K (J)' : 'v (m/s) / K (J)'}
            traces={[
              {
                label: isTurntable ? 'ω' : 'v',
                latex: isTurntable ? '\\omega(t)' : 'v(t)',
                color: '#22D3EE',
                unit: isTurntable ? 'rad/s' : 'm/s',
                values: samples.map((s) => ({ x: s.t, y: s.omegaOrV })),
              },
              {
                label: 'K',
                latex: isTurntable ? 'K_{\\text{rot}}(t)' : 'K(t)',
                color: '#34D399',
                unit: 'J',
                values: samples.map((s) => ({ x: s.t, y: s.kEnergy })),
              },
            ]}
          />
        </>
      }
      equationsTab={
        <div className="space-y-3">
          {isTurntable ? (
            <>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-purple-400">
                  Topic 6.3 &amp; 6.4 · Conservation of Angular Momentum
                </div>
                <MathFormula
                  displayMode
                  latex={`L = I\\omega = (${derived.inertia.toFixed(2)})(${derived.omega.toFixed(2)}) = ${simState.L.toFixed(2)}\\text{ kg}\\cdot\\text{m}^2/\\text{s}`}
                />
                <MathFormula
                  displayMode
                  latex={`I(r) = \\frac{1}{2}M_d R_d^2 + 2mr^2 = ${derived.inertia.toFixed(2)}\\text{ kg}\\cdot\\text{m}^2`}
                />
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-emerald-400">
                  Topic 6.1 &amp; 6.4 · Internal Work &amp; Rotational Energy
                </div>
                <MathFormula
                  displayMode
                  latex={`K_{\\text{rot}} = \\frac{L^2}{2I} = ${derived.kRot.toFixed(2)}\\text{ J}`}
                />
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-1 text-[11px] font-semibold text-sky-400">
                Topic 6.6 · Orbital Angular Momentum &amp; Mechanical Energy
              </div>
              <MathFormula
                displayMode
                latex={`L = rmv_\\perp = ${derived.lOrbit.toFixed(2)}\\text{ kg}\\cdot\\text{m}^2/\\text{s} \\quad (\\tau = 0)`}
              />
              <MathFormula
                displayMode
                latex={`E = \\frac{1}{2}mv^2 - \\frac{GMm}{r} = ${derived.kOrbit.toFixed(2)} + (${derived.uOrbit.toFixed(2)}) = ${derived.eOrbit.toFixed(2)}\\text{ J}`}
              />
            </div>
          )}
        </div>
      }
    />
  );
}
