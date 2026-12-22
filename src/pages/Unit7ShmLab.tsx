import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeShmLabDerived,
  createInitialShmLabState,
  DEFAULT_SHM_LAB_PARAMS,
  stepShmLab,
  type ShmLabParams,
  type ShmLabState,
  type ShmMode,
} from '../physics/unit7/shmLab';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { ShmScene } from '../scenes/unit7/ShmScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface ShmSample {
  t: number;
  coord: number;
  vel: number;
  force: number;
}

const FIXED_DT = 1 / 240;

export function Unit7ShmLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-7-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<ShmLabParams>(DEFAULT_SHM_LAB_PARAMS);
  const [simState, setSimState] = useState<ShmLabState>(() =>
    createInitialShmLabState(DEFAULT_SHM_LAB_PARAMS),
  );
  const [samples, setSamples] = useState<ShmSample[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-7-1');
  }, [markLabInProgress]);

  const handleReset = useCallback((override?: ShmLabParams) => {
    const p = override ?? paramsRef.current;
    const fresh = createInitialShmLabState(p);
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof ShmLabParams>(key: K, value: ShmLabParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (key === 'mode') {
          handleReset(next);
        } else if (stateRef.current.t === 0 && (key === 'amplitude' || key === 'theta0Deg' || key === 'springK' || key === 'mass' || key === 'length' || key === 'gravity')) {
          const fresh = createInitialShmLabState(next);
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
        curr = stepShmLab(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeShmLabDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-359),
          p.mode === 'spring-shm'
            ? { t: curr.t, coord: curr.x, vel: curr.v, force: d.restoringForce }
            : {
                t: curr.t,
                coord: curr.theta,
                vel: p.length * curr.omega,
                force: d.restoringForce,
              },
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
    for (let i = 0; i < 4; i++) curr = stepShmLab(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    const d = computeShmLabDerived(curr, p);
    setSamples((prev) => [
      ...prev.slice(-359),
      p.mode === 'spring-shm'
        ? { t: curr.t, coord: curr.x, vel: curr.v, force: d.restoringForce }
        : {
            t: curr.t,
            coord: curr.theta,
            vel: p.length * curr.omega,
            force: d.restoringForce,
          },
    ]);
  };

  const derived = useMemo(() => computeShmLabDerived(simState, params), [simState, params]);
  const isSpring = params.mode === 'spring-shm';

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-7-2', label: 'Switch to Lab 7.2 (SHM Phase & Energy)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(m) => updateParam('mode', m as ShmMode)}
      driftIsWarning={!isSpring && derived.periodDeviationPercent > 2.5}
      driftBadge={
        isSpring ? (
          <span className="flex items-center gap-1">
            <span>Energy Drift:</span>
            <span className="font-mono-num">{derived.energyDriftPercent.toFixed(3)}%</span>
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <span>Large-Angle Shift:</span>
            <span className="font-mono-num">+{derived.periodDeviationPercent.toFixed(2)}%</span>
          </span>
        )
      }
      cameraPosition={isSpring ? [0.2, 2.2, 5.8] : [0.2, 2.2, 6.2]}
      cameraTarget={isSpring ? [0, 0.5, 0] : [0, 1.85, 0]}
      cameraDistance={isSpring ? 6.0 : 6.4}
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
        const merged = { ...DEFAULT_SHM_LAB_PARAMS, ...(loaded as Partial<ShmLabParams>) };
        setParams(merged);
        handleReset(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex={isSpring ? 'T_s =' : 'T_{\\text{small}} ='} className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-sky-400">
              {derived.smallAnglePeriod.toFixed(3)} s
            </span>
          </span>
          {!isSpring && (
            <span className="flex items-center gap-1">
              <MathFormula latex="T_{\text{exact}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.exactPeriod.toFixed(3)} s
              </span>
            </span>
          )}
          <span className="flex items-center gap-1">
            <MathFormula latex="T_{\text{meas}} =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {simState.measuredPeriod ? `${simState.measuredPeriod.toFixed(3)} s` : '—'}
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="f =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {derived.frequency.toFixed(2)} Hz
            </span>
          </span>
        </>
      }
      sceneContent={
        <ShmScene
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
            <div className="font-display mb-2 text-xs font-bold text-[var(--text-primary)]">
              Live Oscillator Energy Partition
            </div>
            <EnergyBarChart
              maxScale={Math.max(0.1, simState.eInitial * 1.05)}
              bars={[
                { label: 'K', latex: 'K', value: derived.kEnergy, color: '#38BDF8' },
                {
                  label: isSpring ? 'Us' : 'Ug',
                  latex: isSpring ? 'U_s' : 'U_g',
                  value: derived.uEnergy,
                  color: '#34D399',
                },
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
                {isSpring ? 'Spring-Mass Parameters' : 'Simple Pendulum Parameters'}
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="u7-mass"
              label="Oscillator Mass"
              symbolLatex="m"
              value={params.mass}
              min={0.5}
              max={8}
              step={0.25}
              unit="kg"
              cedTag="7.2.A"
              onChange={(v) => updateParam('mass', v)}
            />

            {isSpring ? (
              <>
                <ParamControl
                  id="u7-k"
                  label="Spring Constant"
                  symbolLatex="k"
                  value={params.springK}
                  min={10}
                  max={200}
                  step={5}
                  unit="N/m"
                  unitLatex="\text{N/m}"
                  cedTag="7.2.A"
                  onChange={(v) => updateParam('springK', v)}
                />
                <ParamControl
                  id="u7-amp"
                  label="Initial Amplitude"
                  symbolLatex="A"
                  value={params.amplitude}
                  min={0.2}
                  max={1.3}
                  step={0.05}
                  unit="m"
                  cedTag="7.1.A"
                  onChange={(v) => updateParam('amplitude', v)}
                />
              </>
            ) : (
              <>
                <ParamControl
                  id="u7-len"
                  label="Pendulum Length"
                  symbolLatex="\ell"
                  value={params.length}
                  min={0.5}
                  max={2.6}
                  step={0.05}
                  unit="m"
                  cedTag="7.2.A"
                  onChange={(v) => updateParam('length', v)}
                />
                <ParamControl
                  id="u7-th0"
                  label="Release Angle"
                  symbolLatex="\theta_0"
                  value={params.theta0Deg}
                  min={5}
                  max={80}
                  step={1}
                  unit="deg"
                  unitLatex="^\circ"
                  cedTag="7.1.A"
                  onChange={(v) => updateParam('theta0Deg', v)}
                />
                <ParamControl
                  id="u7-g"
                  label="Gravitational Field"
                  symbolLatex="g"
                  value={params.gravity}
                  min={1.6}
                  max={15}
                  step={0.1}
                  unit="m/s²"
                  unitLatex="\text{m/s}^2"
                  cedTag="7.2.A"
                  onChange={(v) => updateParam('gravity', v)}
                />
              </>
            )}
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
                id="u7-b"
                label="Damping Coefficient"
                symbolLatex="b"
                value={params.dampingB}
                min={0.05}
                max={1.5}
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
            title={isSpring ? 'Position x(t) & Velocity v(t)' : 'Angle θ(t) & Tangential Speed v(t)'}
            xLabel="Time t (s)"
            yLabel={isSpring ? 'x (m) / v (m/s)' : 'θ (rad) / v (m/s)'}
            traces={[
              {
                label: isSpring ? 'x' : 'θ',
                latex: isSpring ? 'x(t)' : '\\theta(t)',
                color: '#38BDF8',
                unit: isSpring ? 'm' : 'rad',
                values: samples.map((s) => ({ x: s.t, y: s.coord })),
              },
              {
                label: 'v',
                latex: 'v(t)',
                color: '#22D3EE',
                unit: 'm/s',
                values: samples.map((s) => ({ x: s.t, y: s.vel })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Restoring Force vs. Time"
            xLabel="Time t (s)"
            yLabel="Restoring Force (N)"
            traces={[
              {
                label: 'F_r',
                latex: 'F_{\\text{rest}}(t)',
                color: '#34D399',
                unit: 'N',
                values: samples.map((s) => ({ x: s.t, y: s.force })),
              },
            ]}
          />
        </>
      }
      equationsTab={
        <div className="space-y-3">
          {isSpring ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-1 text-[11px] font-semibold text-sky-400">
                Topic 7.2 · Spring-Mass Period &amp; Restoring Force
              </div>
              <MathFormula
                displayMode
                latex={`T_s = 2\\pi\\sqrt{\\frac{m}{k}} = 2\\pi\\sqrt{\\frac{${params.mass.toFixed(1)}}{${params.springK.toFixed(0)}}} = ${derived.smallAnglePeriod.toFixed(3)}\\text{ s}`}
              />
              <MathFormula
                displayMode
                latex={`F_s = -kx = ${derived.restoringForce.toFixed(2)}\\text{ N}`}
              />
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-1 text-[11px] font-semibold text-amber-400">
                Topic 7.1 &amp; 7.2 · Simple Pendulum &amp; Small-Angle Test
              </div>
              <MathFormula
                displayMode
                latex={`T_{\\text{small}} = 2\\pi\\sqrt{\\frac{\\ell}{g}} = ${derived.smallAnglePeriod.toFixed(3)}\\text{ s}`}
              />
              <MathFormula
                displayMode
                latex={`T_{\\text{nonlinear}}(\\theta_0=${params.theta0Deg}^\\circ) = ${derived.exactPeriod.toFixed(3)}\\text{ s}\\;(+${derived.periodDeviationPercent.toFixed(2)}\\%)`}
              />
              <MathFormula
                displayMode
                latex={`F_{\\text{rest}} = -mg\\sin\\theta = ${derived.restoringForce.toFixed(2)}\\text{ N}`}
              />
            </div>
          )}
        </div>
      }
    />
  );
}
