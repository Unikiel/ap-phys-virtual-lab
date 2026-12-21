import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeLorentzDerived,
  createInitialLorentzState,
  DEFAULT_LORENTZ_PARAMS,
  stepLorentz,
  type LorentzMode,
  type LorentzParams,
  type LorentzState,
} from '../physics/unit12/lorentzForce';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { LorentzForceScene } from '../scenes/unit12/LorentzForceScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface LorentzSample {
  t: number;
  speed: number;
  ke: number;
  x: number;
  z: number;
}

const FIXED_DT = 1 / 240;

export function Unit12LorentzLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-12-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<LorentzParams>(DEFAULT_LORENTZ_PARAMS);
  const [simState, setSimState] = useState<LorentzState>(() =>
    createInitialLorentzState(DEFAULT_LORENTZ_PARAMS),
  );
  const [carrierPhase, setCarrierPhase] = useState(0);
  const [samples, setSamples] = useState<LorentzSample[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-12-1');
  }, [markLabInProgress]);

  const handleReset = useCallback((override?: LorentzParams) => {
    const p = override ?? paramsRef.current;
    const fresh = createInitialLorentzState(p);
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const handleModeChange = useCallback(
    (modeId: string) => {
      const mode = modeId as LorentzMode;
      const next = { ...paramsRef.current, mode };
      paramsRef.current = next;
      setParams(next);
      handleReset(next);
    },
    [handleReset],
  );

  const updateParam = useCallback(
    <K extends keyof LorentzParams>(key: K, value: LorentzParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (stateRef.current.t === 0 || next.mode === 'parallel-wires') {
          const fresh = createInitialLorentzState(next);
          stateRef.current = fresh;
          setSimState(fresh);
        }
        return next;
      });
    },
    [],
  );

  // Subtle carrier drift in parallel wires mode even when paused, faster when running
  useEffect(() => {
    if (params.mode !== 'parallel-wires') return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05);
      last = now;
      setCarrierPhase((ph) => (ph + dt * (running ? 0.55 : 0.25)) % 1);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [params.mode, running]);

  // Physics RK4 loop for Mass Spectrometer / Cyclotron mode
  useEffect(() => {
    if (!running || params.mode !== 'mass-spec') return;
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
        curr = stepLorentz(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeLorentzDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-319),
          { t: curr.t, speed: d.speed, ke: d.kineticEnergy, x: curr.x, z: curr.z },
        ]);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo, params.mode]);

  const handleStep = () => {
    setRunning(false);
    let curr = stateRef.current;
    const p = paramsRef.current;
    for (let i = 0; i < 8; i++) curr = stepLorentz(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    const d = computeLorentzDerived(curr, p);
    setSamples((prev) => [
      ...prev.slice(-319),
      { t: curr.t, speed: d.speed, ke: d.kineticEnergy, x: curr.x, z: curr.z },
    ]);
  };

  const derived = useMemo(() => computeLorentzDerived(simState, params), [simState, params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-12-2', label: 'Switch to Lab 12.2 (Faraday Rails)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={handleModeChange}
      driftBadge={
        params.mode === 'mass-spec' ? (
          params.eSelectorEnabled ? (
            <span className="flex items-center gap-1">
              <MathFormula latex="v_{\text{sel}} = E/B =" />
              <span className="font-mono-num">{derived.selectorSpeedMS.toFixed(2)} m/s</span>
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <span>Energy Drift:</span>
              <span className="font-mono-num">{derived.energyDriftPct.toFixed(3)}%</span>
            </span>
          )
        ) : (
          <span className="flex items-center gap-1">
            <span>Force:</span>
            <span className="font-mono-num capitalize">{derived.wireInteraction}</span>
          </span>
        )
      }
      cameraPosition={params.mode === 'mass-spec' ? [0.6, 4.4, 5.4] : [0.8, 3.2, 4.8]}
      cameraTarget={[0, 1.0, 0]}
      cameraDistance={6.2}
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
        const merged = { ...DEFAULT_LORENTZ_PARAMS, ...(loaded as Partial<LorentzParams>) };
        setParams(merged);
        handleReset(merged);
      }}
      telemetryHud={
        params.mode === 'mass-spec' ? (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="r =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.cyclotronRadiusM.toFixed(2)} m
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="|\vec{v}| =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-cyan-400">
                {derived.speed.toFixed(2)} m/s
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="K =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.kineticEnergy.toFixed(2)} J
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="T_{\text{cyc}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-violet-300">
                {derived.cyclotronPeriodS.toFixed(2)} s
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="B_1(d) =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-indigo-300">
                {derived.b1AtWire2MicroT.toFixed(2)} µT
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="F/L =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.forcePerLengthMicroNPerM.toFixed(2)} µN/m
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="F_{\text{tot}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.totalWireForceMicroN.toFixed(2)} µN
              </span>
            </span>
          </>
        )
      }
      sceneContent={
        <LorentzForceScene
          params={params}
          state={simState}
          derived={derived}
          carrierPhase={carrierPhase}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        params.mode === 'mass-spec' ? (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Cyclotron &amp; Crossed-Field Selector
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Crossed <MathFormula latex="\vec{E}" /> Velocity Selector
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = { ...params, eSelectorEnabled: !params.eSelectorEnabled };
                  setParams(next);
                  handleReset(next);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  params.eSelectorEnabled
                    ? 'bg-violet-400 text-slate-950'
                    : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {params.eSelectorEnabled ? 'ON (E ⊥ B)' : 'OFF (Pure B)'}
              </button>
            </div>

            <ParamControl
              id="u12-q"
              label="Particle Charge"
              symbolLatex="q"
              value={params.chargeQ}
              min={-3.5}
              max={3.5}
              step={0.5}
              unit="C"
              cedTag="12.2.A"
              onChange={(v) => {
                const safeQ = Math.abs(v) < 0.25 ? (v >= 0 ? 0.5 : -0.5) : v;
                updateParam('chargeQ', safeQ);
              }}
            />
            <ParamControl
              id="u12-m"
              label="Particle Mass"
              symbolLatex="m"
              value={params.massKg}
              min={0.5}
              max={3.0}
              step={0.1}
              unit="kg"
              cedTag="12.2.A"
              onChange={(v) => updateParam('massKg', v)}
            />
            <ParamControl
              id="u12-v0"
              label="Launch Speed"
              symbolLatex="v_0"
              value={params.speedV0}
              min={1.0}
              max={6.0}
              step={0.2}
              unit="m/s"
              cedTag="12.2.A"
              onChange={(v) => updateParam('speedV0', v)}
            />
            <ParamControl
              id="u12-b"
              label="Magnetic Field"
              symbolLatex="B"
              value={params.magneticB}
              min={0.4}
              max={2.5}
              step={0.1}
              unit="T"
              cedTag="12.1.A"
              onChange={(v) => updateParam('magneticB', v)}
            />
            {!params.eSelectorEnabled ? (
              <ParamControl
                id="u12-pitch"
                label="Helical Pitch Angle"
                symbolLatex="\alpha"
                value={params.pitchAngleDeg}
                min={0}
                max={35}
                step={5}
                unit="°"
                cedTag="12.2.A"
                onChange={(v) => updateParam('pitchAngleDeg', v)}
              />
            ) : (
              <div className="space-y-2">
                <ParamControl
                  id="u12-e"
                  label="Crossed Electric Field"
                  symbolLatex="E"
                  value={params.electricE}
                  min={1.0}
                  max={8.0}
                  step={0.5}
                  unit="V/m"
                  cedTag="12.2.A"
                  onChange={(v) => updateParam('electricE', v)}
                />
                <button
                  type="button"
                  onClick={() => {
                    const matched = Number((params.electricE / params.magneticB).toFixed(2));
                    const clamped = Math.min(6.0, Math.max(1.0, matched));
                    const next = { ...params, speedV0: clamped, pitchAngleDeg: 0 };
                    setParams(next);
                    handleReset(next);
                  }}
                  className="w-full rounded-lg border border-violet-500/40 bg-violet-500/15 py-1.5 text-xs font-semibold text-violet-300 transition-colors hover:bg-violet-500/25"
                >
                  Match Exact Selector Speed (<MathFormula latex="v_0 = E/B" />)
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Parallel Current-Carrying Wires
            </div>
            <ParamControl
              id="u12-i1"
              label="Wire 1 Current"
              symbolLatex="I_1"
              value={params.current1A}
              min={-10}
              max={10}
              step={0.5}
              unit="A"
              cedTag="12.1.B"
              onChange={(v) => updateParam('current1A', v)}
            />
            <ParamControl
              id="u12-i2"
              label="Wire 2 Current"
              symbolLatex="I_2"
              value={params.current2A}
              min={-10}
              max={10}
              step={0.5}
              unit="A"
              cedTag="12.3.A"
              onChange={(v) => updateParam('current2A', v)}
            />
            <ParamControl
              id="u12-d"
              label="Wire Separation"
              symbolLatex="d"
              value={params.wireSeparationM}
              min={0.4}
              max={2.0}
              step={0.1}
              unit="m"
              cedTag="12.3.A"
              onChange={(v) => updateParam('wireSeparationM', v)}
            />
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-[11px] text-[var(--text-secondary)]">
              <div className="flex items-center justify-between">
                <span>Interaction Type</span>
                <span
                  className={`font-semibold capitalize ${
                    derived.wireInteraction === 'attractive'
                      ? 'text-emerald-400'
                      : derived.wireInteraction === 'repulsive'
                        ? 'text-rose-400'
                        : 'text-[var(--text-muted)]'
                  }`}
                >
                  {derived.wireInteraction}
                </span>
              </div>
            </div>
          </div>
        )
      }
      graphsTab={
        params.mode === 'mass-spec' ? (
          <div className="space-y-3">
            <LiveCanvasGraph
              title="Kinetic Energy & Speed vs. Time (Zero Magnetic Work)"
              yLabel="K (J) · v (m/s)"
              xLabel="Time t (s)"
              traces={[
                {
                  label: 'K(t)',
                  latex: 'K(t)',
                  color: '#34D399',
                  unit: 'J',
                  values: samples.map((s) => ({ x: s.t, y: s.ke })),
                },
                {
                  label: '|v(t)|',
                  latex: '|\\vec{v}(t)|',
                  color: '#38BDF8',
                  unit: 'm/s',
                  values: samples.map((s) => ({ x: s.t, y: s.speed })),
                },
              ]}
            />
            <LiveCanvasGraph
              title="Horizontal Chamber Coordinates x(t) & z(t)"
              yLabel="Position (m)"
              xLabel="Time t (s)"
              traces={[
                {
                  label: 'x(t)',
                  latex: 'x(t)',
                  color: '#FBBF24',
                  unit: 'm',
                  values: samples.map((s) => ({ x: s.t, y: s.x })),
                },
                {
                  label: 'z(t)',
                  latex: 'z(t)',
                  color: '#FB7185',
                  unit: 'm',
                  values: samples.map((s) => ({ x: s.t, y: s.z })),
                },
              ]}
            />
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs text-[var(--text-secondary)]">
            <div className="font-display mb-2 font-bold text-[var(--text-primary)]">
              Ampère Parallel-Wire Force Scaling
            </div>
            <p className="mb-2">
              Doubling either current doubles force per unit length, while doubling wire separation{' '}
              <MathFormula latex="d" /> halves both <MathFormula latex="B_1(d)" /> and{' '}
              <MathFormula latex="F/L" />.
            </p>
            <div className="rounded-lg bg-[var(--bg-surface)] p-2.5 text-center">
              <MathFormula
                latex={`\\frac{F}{L} = \\frac{\\mu_0 |I_1 I_2|}{2\\pi d} = ${derived.forcePerLengthMicroNPerM.toFixed(2)}\\,\\mu\\text{N/m}`}
                displayMode
              />
            </div>
          </div>
        )
      }
      equationsTab={
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Magnetic Force on a Moving Charge [12.2.A]
            </div>
            <MathFormula
              latex="\vec{F}_B = q\vec{v} \times \vec{B}, \quad |\vec{F}_B| = |q|vB\sin\theta"
              displayMode
            />
            <MathFormula
              latex="r = \frac{mv_\perp}{|q|B}, \quad v_{\text{sel}} = \frac{E}{B}"
              displayMode
            />
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Long Straight Wire Field &amp; Force [12.1.B, 12.3.A]
            </div>
            <MathFormula
              latex="B = \frac{\mu_0 I}{2\pi r}, \quad \frac{F}{L} = \frac{\mu_0 I_1 I_2}{2\pi d}"
              displayMode
            />
          </div>
        </div>
      }
    />
  );
}
