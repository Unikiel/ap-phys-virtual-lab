import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeShmEnergyDerived,
  createInitialShmEnergyState,
  DEFAULT_SHM_ENERGY_PARAMS,
  stepShmEnergy,
  type ShmEnergyParams,
  type ShmEnergyState,
} from '../physics/unit7/shmEnergy';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { ShmEnergyScene } from '../scenes/unit7/ShmEnergyScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface PhaseSample {
  t: number;
  x: number;
  v: number;
  a: number;
}

const FIXED_DT = 1 / 240;

export function Unit7ShmEnergyLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-7-2')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<ShmEnergyParams>(DEFAULT_SHM_ENERGY_PARAMS);
  const [simState, setSimState] = useState<ShmEnergyState>(() =>
    createInitialShmEnergyState(DEFAULT_SHM_ENERGY_PARAMS),
  );
  const [samples, setSamples] = useState<PhaseSample[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-7-2');
  }, [markLabInProgress]);

  const handleReset = useCallback((override?: ShmEnergyParams) => {
    const p = override ?? paramsRef.current;
    const fresh = createInitialShmEnergyState(p);
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof ShmEnergyParams>(key: K, value: ShmEnergyParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (stateRef.current.t === 0 && (key === 'amplitude' || key === 'springK' || key === 'mass')) {
          const fresh = createInitialShmEnergyState(next);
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
        curr = stepShmEnergy(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeShmEnergyDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-359),
          { t: curr.t, x: curr.x, v: curr.v, a: d.accel },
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
    for (let i = 0; i < 4; i++) curr = stepShmEnergy(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    const d = computeShmEnergyDerived(curr, p);
    setSamples((prev) => [
      ...prev.slice(-359),
      { t: curr.t, x: curr.x, v: curr.v, a: d.accel },
    ]);
  };

  const derived = useMemo(() => computeShmEnergyDerived(simState, params), [simState, params]);
  const phaseDeg = (derived.phaseAngle * 180) / Math.PI;

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-7-1', label: 'Switch to Lab 7.1 (Spring & Pendulum)' }}
      onSwitchLab={onSwitchLab}
      activeMode="phase-energy"
      onModeChange={() => {}}
      driftIsWarning={params.dampingEnabled}
      driftBadge={
        params.dampingEnabled ? (
          <span>Damped Envelope Active (<MathFormula latex="E_{\text{th}} > 0" />)</span>
        ) : (
          <span className="flex items-center gap-1">
            <span>Energy Drift:</span>
            <span className="font-mono-num">{derived.energyDriftPercent.toFixed(3)}%</span>
          </span>
        )
      }
      cameraPosition={[0.2, 2.3, 6.4]}
      cameraTarget={[0, 1.55, 0]}
      cameraDistance={6.6}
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
        const merged = { ...DEFAULT_SHM_ENERGY_PARAMS, ...(loaded as Partial<ShmEnergyParams>) };
        setParams(merged);
        handleReset(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="\phi =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {phaseDeg.toFixed(0)}°
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="x =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-sky-400">
              {simState.x.toFixed(2)} m
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="v =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {simState.v.toFixed(2)} m/s
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="a =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-rose-400">
              {derived.accel.toFixed(1)} m/s²
            </span>
          </span>
        </>
      }
      sceneContent={
        <ShmEnergyScene
          params={params}
          state={simState}
          derived={derived}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-display min-w-0 truncate text-xs font-bold leading-5 text-[var(--text-primary)]">
                Live SHM Energy Split (<MathFormula latex="K" /> vs. <MathFormula latex="U_s" />)
              </span>
              <span className="font-mono-num shrink-0 whitespace-nowrap text-[10px] leading-5 text-purple-300">
                <MathFormula latex={`K = U_s`} /> at ±{derived.equalEnergyX.toFixed(2)} m
              </span>
            </div>
            <EnergyBarChart
              maxScale={Math.max(0.5, simState.eInitial * 1.05)}
              bars={[
                { label: 'K', latex: 'K', value: derived.kEnergy, color: '#38BDF8' },
                { label: 'Us', latex: 'U_s', value: derived.uSpring, color: '#34D399' },
                ...(params.dampingEnabled || derived.eThermal > 0.01
                  ? [{ label: 'Eth', latex: 'E_{\\text{th}}', value: derived.eThermal, color: '#FB7185' }]
                  : []),
                { label: 'Etot', latex: 'E_{\\text{tot}}', value: derived.eTotal, color: '#E2E8F0' },
              ]}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                Oscillator &amp; Phase Parameters
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="u72-amp"
              label="Amplitude"
              symbolLatex="A"
              value={params.amplitude}
              min={0.3}
              max={1.3}
              step={0.05}
              unit="m"
              cedTag="7.3.A"
              onChange={(v) => updateParam('amplitude', v)}
            />
            <ParamControl
              id="u72-mass"
              label="Mass"
              symbolLatex="m"
              value={params.mass}
              min={0.5}
              max={8}
              step={0.25}
              unit="kg"
              cedTag="7.3.A"
              onChange={(v) => updateParam('mass', v)}
            />
            <ParamControl
              id="u72-k"
              label="Spring Constant"
              symbolLatex="k"
              value={params.springK}
              min={15}
              max={180}
              step={5}
              unit="N/m"
              unitLatex="\text{N/m}"
              cedTag="7.4.A"
              onChange={(v) => updateParam('springK', v)}
            />
          </div>

          <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                Viscous Damping (<MathFormula latex="F_{\text{drag}} = -bv" />)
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
                id="u72-b"
                label="Damping Coefficient"
                symbolLatex="b"
                value={params.dampingB}
                min={0.05}
                max={1.4}
                step={0.05}
                unit="N·s/m"
                unitLatex="\text{N}\cdot\text{s/m}"
                cedTag="7.4.A"
                onChange={(v) => updateParam('dampingB', v)}
              />
            )}
          </div>
        </>
      }
      graphsTab={
        <>
          <LiveCanvasGraph
            title="Synchronized Position x(t) & Velocity v(t)"
            xLabel="Time t (s)"
            yLabel="x (m) / v (m/s)"
            traces={[
              {
                label: 'x',
                latex: 'x(t)',
                color: '#38BDF8',
                unit: 'm',
                values: samples.map((s) => ({ x: s.t, y: s.x })),
              },
              {
                label: 'v',
                latex: 'v(t)',
                color: '#22D3EE',
                unit: 'm/s',
                values: samples.map((s) => ({ x: s.t, y: s.v })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Acceleration a(t) (180° Out of Phase with x)"
            xLabel="Time t (s)"
            yLabel="a (m/s²)"
            traces={[
              {
                label: 'a',
                latex: 'a(t)',
                color: '#FB7185',
                unit: 'm/s²',
                values: samples.map((s) => ({ x: s.t, y: s.a })),
              },
            ]}
          />
        </>
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              Topic 7.3 · Sinusoidal SHM Representation
            </div>
            {params.dampingEnabled ? (
              <MathFormula
                displayMode
                latex={`x(t) = A_{\\text{env}}(t)\\cos\\phi = (${derived.phaseRadius.toFixed(2)})\\cos(${phaseDeg.toFixed(0)}^\\circ) = ${simState.x.toFixed(2)}\\text{ m}`}
              />
            ) : (
              <>
                <MathFormula
                  displayMode
                  latex={`x(t) = A\\cos\\!\\left(\\frac{2\\pi t}{T}\\right) = ${simState.x.toFixed(2)}\\text{ m}`}
                />
                <MathFormula
                  displayMode
                  latex={`a(t) = -\\omega^2 x = -(${derived.omega.toFixed(2)})^2(${simState.x.toFixed(2)}) = ${derived.accel.toFixed(2)}\\text{ m/s}^2`}
                />
              </>
            )}
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-emerald-400">
              Topic 7.4 · Total Mechanical Energy in SHM
            </div>
            {params.dampingEnabled ? (
              <>
                <MathFormula
                  displayMode
                  latex={`E_{\\text{mech}}(t) = K + U_s = ${derived.kEnergy.toFixed(2)} + ${derived.uSpring.toFixed(2)} = ${(derived.kEnergy + derived.uSpring).toFixed(2)}\\text{ J}`}
                />
                <MathFormula
                  displayMode
                  latex={`E_{\\text{tot}} = K + U_s + E_{\\text{th}} = \\frac{1}{2}kA^2 = ${derived.eTotal.toFixed(2)}\\text{ J}`}
                />
                <MathFormula
                  displayMode
                  latex={`K = U_s \\implies x = \\pm\\frac{A_{\\text{env}}(t)}{\\sqrt{2}} = \\pm ${derived.equalEnergyX.toFixed(2)}\\text{ m}`}
                />
              </>
            ) : (
              <>
                <MathFormula
                  displayMode
                  latex={`E = \\frac{1}{2}kA^2 = \\frac{1}{2}mv^2 + \\frac{1}{2}kx^2 = ${derived.kEnergy.toFixed(2)} + ${derived.uSpring.toFixed(2)} = ${(derived.kEnergy + derived.uSpring).toFixed(2)}\\text{ J}`}
                />
                <MathFormula
                  displayMode
                  latex={`K = U_s \\implies x = \\pm\\frac{A}{\\sqrt{2}} = \\pm ${derived.equalEnergyX.toFixed(2)}\\text{ m}`}
                />
              </>
            )}
          </div>
        </div>
      }
    />
  );
}
