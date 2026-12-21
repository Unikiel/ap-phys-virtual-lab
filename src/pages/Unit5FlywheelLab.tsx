import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeFlywheelDerived,
  createInitialFlywheelState,
  DEFAULT_FLYWHEEL_PARAMS,
  stepFlywheel,
  type FlywheelParams,
  type FlywheelState,
} from '../physics/unit5/flywheelKinematics';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { FlywheelScene } from '../scenes/unit5/FlywheelScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface FlySample {
  t: number;
  theta: number;
  omega: number;
  alpha: number;
}

const FIXED_DT = 1 / 240;

export function Unit5FlywheelLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-5-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<FlywheelParams>(DEFAULT_FLYWHEEL_PARAMS);
  const [simState, setSimState] = useState<FlywheelState>(() =>
    createInitialFlywheelState(DEFAULT_FLYWHEEL_PARAMS),
  );
  const [samples, setSamples] = useState<FlySample[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-5-1');
  }, [markLabInProgress]);

  const handleReset = useCallback((override?: FlywheelParams) => {
    const p = override ?? paramsRef.current;
    const fresh = createInitialFlywheelState(p);
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof FlywheelParams>(key: K, value: FlywheelParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        if (key === 'radius' && next.probeRadius > next.radius) {
          next.probeRadius = next.radius;
        }
        paramsRef.current = next;
        if (stateRef.current.t === 0 && key === 'omega0') {
          const fresh = createInitialFlywheelState(next);
          stateRef.current = fresh;
          setSimState(fresh);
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
        curr = stepFlywheel(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeFlywheelDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-359),
          { t: curr.t, theta: curr.theta, omega: curr.omega, alpha: d.alphaInst },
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
    for (let i = 0; i < 4; i++) curr = stepFlywheel(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    const d = computeFlywheelDerived(curr, p);
    setSamples((prev) => [
      ...prev.slice(-359),
      { t: curr.t, theta: curr.theta, omega: curr.omega, alpha: d.alphaInst },
    ]);
  };

  const derived = useMemo(() => computeFlywheelDerived(simState, params), [simState, params]);
  const rProbe = Math.min(params.probeRadius, params.radius);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-5-2', label: 'Switch to Lab 5.2 (Torque & Inertia)' }}
      onSwitchLab={onSwitchLab}
      activeMode="flywheel"
      onModeChange={() => {}}
      driftIsWarning={params.dampingEnabled}
      driftBadge={
        params.dampingEnabled ? (
          <span>Bearing Drag Active (<MathFormula latex="\alpha(t) = \alpha_0 - b\omega" />)</span>
        ) : (
          <span className="flex items-center gap-1">
            <span>Kinematic Drift:</span>
            <span className="font-mono-num">{derived.kinematicDriftPercent.toFixed(3)}%</span>
          </span>
        )
      }
      cameraPosition={[0.4, 2.5, 6.2]}
      cameraTarget={[0, 2.0, 0]}
      cameraDistance={6.4}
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
        const merged = { ...DEFAULT_FLYWHEEL_PARAMS, ...(loaded as Partial<FlywheelParams>) };
        setParams(merged);
        handleReset(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="\theta =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-sky-400">
              {simState.theta.toFixed(2)} rad
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="\omega =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {simState.omega.toFixed(2)} rad/s
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="v_T =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {derived.vTangential.toFixed(2)} m/s
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="a_c =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-rose-400">
              {derived.aCentripetal.toFixed(2)} m/s²
            </span>
          </span>
        </>
      }
      sceneContent={
        <FlywheelScene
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
                Rotational Kinematics Parameters
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="u5-omega0"
              label="Initial Angular Velocity"
              symbolLatex="\omega_0"
              value={params.omega0}
              min={-8}
              max={8}
              step={0.2}
              unit="rad/s"
              unitLatex="\text{rad/s}"
              cedTag="5.1.A"
              onChange={(v) => updateParam('omega0', v)}
            />
            <ParamControl
              id="u5-alpha"
              label="Angular Acceleration"
              symbolLatex="\alpha"
              value={params.alpha}
              min={-5}
              max={5}
              step={0.1}
              unit="rad/s²"
              unitLatex="\text{rad/s}^2"
              cedTag="5.1.A"
              onChange={(v) => updateParam('alpha', v)}
            />
            <ParamControl
              id="u5-radius"
              label="Flywheel Outer Radius"
              symbolLatex="R"
              value={params.radius}
              min={0.7}
              max={1.6}
              step={0.05}
              unit="m"
              cedTag="5.2.A"
              onChange={(v) => updateParam('radius', v)}
            />
            <ParamControl
              id="u5-probe-r"
              label="Sensor Probe Radius"
              symbolLatex="r"
              value={rProbe}
              min={0.2}
              max={params.radius}
              step={0.05}
              unit="m"
              cedTag="5.2.A"
              onChange={(v) => updateParam('probeRadius', v)}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Bearing Friction &amp; Damping
            </div>
            <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                Viscous Bearing Drag (<MathFormula latex="\alpha_{\text{drag}} = -b\omega" />)
              </span>
              <input
                type="checkbox"
                checked={params.dampingEnabled}
                onChange={(e) => updateParam('dampingEnabled', e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
            {params.dampingEnabled && (
              <ParamControl
                id="u5-damp"
                label="Drag Coefficient"
                symbolLatex="b"
                value={params.dampingCoeff}
                min={0.05}
                max={0.8}
                step={0.05}
                unit="1/s"
                unitLatex="\text{s}^{-1}"
                cedTag="5.1.A"
                onChange={(v) => updateParam('dampingCoeff', v)}
              />
            )}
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
                color: '#FACC15',
                unit: 'rad/s²',
                values: samples.map((s) => ({ x: s.t, y: s.alpha })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Angular Position vs. Time"
            xLabel="Time t (s)"
            yLabel="θ (rad)"
            traces={[
              {
                label: 'θ',
                latex: '\\theta(t)',
                color: '#38BDF8',
                unit: 'rad',
                values: samples.map((s) => ({ x: s.t, y: s.theta })),
              },
            ]}
          />
        </>
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              Topic 5.1 · Rotational Kinematics
            </div>
            {params.dampingEnabled ? (
              <MathFormula
                displayMode
                latex={`\\alpha_{\\text{inst}} = \\alpha_0 - b\\omega = ${params.alpha.toFixed(2)} - (${params.dampingCoeff.toFixed(2)})(${simState.omega.toFixed(2)}) = ${derived.alphaInst.toFixed(2)}\\text{ rad/s}^2`}
              />
            ) : (
              <>
                <MathFormula
                  displayMode
                  latex={`\\omega = \\omega_0 + \\alpha t = ${params.omega0.toFixed(1)} + (${params.alpha.toFixed(1)})(${simState.t.toFixed(2)}) = ${simState.omega.toFixed(2)}\\text{ rad/s}`}
                />
                <MathFormula
                  displayMode
                  latex={`\\theta = \\omega_0 t + \\frac{1}{2}\\alpha t^2 = ${simState.theta.toFixed(2)}\\text{ rad}\\;(${derived.revolutions.toFixed(2)}\\text{ rev})`}
                />
              </>
            )}
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-emerald-400">
              Topic 5.2 · Linear–Rotational Coupling at Radius r
            </div>
            <MathFormula
              displayMode
              latex={`v_T = r\\omega = (${rProbe.toFixed(2)})(${simState.omega.toFixed(2)}) = ${derived.vTangential.toFixed(2)}\\text{ m/s}`}
            />
            <MathFormula
              displayMode
              latex={`a_T = r\\alpha = ${derived.aTangential.toFixed(2)}\\text{ m/s}^2, \\quad a_c = r\\omega^2 = ${derived.aCentripetal.toFixed(2)}\\text{ m/s}^2`}
            />
            <MathFormula
              displayMode
              latex={`a_{\\text{tot}} = \\sqrt{a_T^2 + a_c^2} = ${derived.aTotal.toFixed(2)}\\text{ m/s}^2`}
            />
          </div>
        </div>
      }
    />
  );
}
