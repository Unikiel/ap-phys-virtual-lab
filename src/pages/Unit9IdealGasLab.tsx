import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeIdealGasDerived,
  createInitialIdealGasState,
  DEFAULT_IDEAL_GAS_PARAMS,
  stepIdealGas,
  type GasProcessMode,
  type IdealGasParams,
  type IdealGasState,
} from '../physics/unit9/idealGas';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { IdealGasScene } from '../scenes/unit9/IdealGasScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

const FIXED_DT = 1 / 120;

const PROCESS_LABELS: [GasProcessMode, string][] = [
  ['isobaric', 'Isobaric (Const P)'],
  ['isochoric', 'Isochoric (Const V)'],
  ['isothermal', 'Isothermal (Const T)'],
  ['adiabatic', 'Adiabatic (Q = 0)'],
];

export function Unit9IdealGasLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-9-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<IdealGasParams>(DEFAULT_IDEAL_GAS_PARAMS);
  const [simState, setSimState] = useState<IdealGasState>(() =>
    createInitialIdealGasState(DEFAULT_IDEAL_GAS_PARAMS),
  );
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-9-1');
  }, [markLabInProgress]);

  const handleReset = useCallback((override?: IdealGasParams) => {
    const p = override ?? { ...paramsRef.current, progressRatio: 1.0 };
    paramsRef.current = p;
    setParams(p);
    const fresh = createInitialIdealGasState(p);
    stateRef.current = fresh;
    setSimState(fresh);
  }, []);

  const updateParam = useCallback(
    <K extends keyof IdealGasParams>(key: K, value: IdealGasParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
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
        curr = stepIdealGas(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const handleStep = () => {
    setRunning(false);
    let curr = stateRef.current;
    for (let i = 0; i < 4; i++) curr = stepIdealGas(curr, paramsRef.current, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
  };

  const derived = useMemo(() => computeIdealGasDerived(params), [params]);
  const pvXRange = useMemo<[number, number]>(
    () => [0, Math.max(45, ...derived.pvPath.map((p) => p.vL)) * 1.08],
    [derived.pvPath],
  );

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-9-2', label: 'Next: Lab 9.2 (Conduction & Calorimetry)' }}
      onSwitchLab={onSwitchLab}
      activeMode="pv-cycle"
      onModeChange={() => {}}
      driftBadge={
        <span className="flex items-center gap-1">
          <MathFormula latex="\Delta U = Q + W" />
          <span>(Exact)</span>
        </span>
      }
      cameraPosition={[2.4, 2.7, 5.4]}
      cameraTarget={[0, 1.5, 0]}
      cameraDistance={6.0}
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
        const merged = { ...DEFAULT_IDEAL_GAS_PARAMS, ...(loaded as Partial<IdealGasParams>) };
        handleReset(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="P =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-sky-400">
              {derived.pKPa.toFixed(1)} kPa
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="V =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {derived.vL.toFixed(1)} L
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="T =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {derived.tempK.toFixed(0)} K
            </span>
          </span>
        </>
      }
      sceneContent={
        <IdealGasScene
          params={params}
          state={simState}
          derived={derived}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <>
          <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Thermodynamic Process Path
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {PROCESS_LABELS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateParam('processMode', id)}
                  className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    params.processMode === id
                      ? 'bg-amber-400 font-semibold text-slate-950'
                      : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <EnergyBarChart
              title="First Law Energy Balance (kJ)"
              unitLabel="kJ"
              signed
              maxScale={Math.max(
                4,
                Math.ceil(
                  Math.max(
                    Math.abs(derived.heatQKJ),
                    Math.abs(derived.workOnGasKJ),
                    Math.abs(derived.deltaUKJ),
                    params.moles * 8.314 * params.initialTempK * 0.0025,
                  ),
                ),
              )}
              bars={[
                { label: 'Q', latex: 'Q', value: derived.heatQKJ, color: '#FB7185' },
                { label: 'W', latex: 'W_{\\text{on}}', value: derived.workOnGasKJ, color: '#FACC15' },
                { label: 'dU', latex: '\\Delta U', value: derived.deltaUKJ, color: '#38BDF8' },
              ]}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                Ideal Gas State Controls
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="u9-ratio"
              label={
                params.processMode === 'isochoric'
                  ? 'Temperature Ratio (Drag Live!)'
                  : 'Volume Ratio (Drag Live!)'
              }
              symbolLatex={params.processMode === 'isochoric' ? 'T/T_0' : 'V/V_0'}
              value={params.progressRatio}
              min={0.4}
              max={2.2}
              step={0.05}
              unit="×"
              cedTag="9.4.A"
              onChange={(v) => updateParam('progressRatio', v)}
            />
            <ParamControl
              id="u9-n"
              label="Gas Amount"
              symbolLatex="n"
              value={params.moles}
              min={0.5}
              max={3.0}
              step={0.1}
              unit="mol"
              cedTag="9.2.A"
              onChange={(v) => updateParam('moles', v)}
            />
            <ParamControl
              id="u9-t0"
              label="Initial Temperature"
              symbolLatex="T_0"
              value={params.initialTempK}
              min={200}
              max={600}
              step={10}
              unit="K"
              cedTag="9.1.A"
              onChange={(v) => updateParam('initialTempK', v)}
            />
            <ParamControl
              id="u9-v0"
              label="Initial Volume"
              symbolLatex="V_0"
              value={params.initialVolumeL}
              min={10}
              max={40}
              step={1}
              unit="L"
              cedTag="9.2.A"
              onChange={(v) => updateParam('initialVolumeL', v)}
            />
          </div>
        </>
      }
      graphsTab={
        <LiveCanvasGraph
          title="Live P–V Diagram Trajectory"
          xLabel="Volume V (L)"
          yLabel="Pressure P (kPa)"
          xRange={pvXRange}
          traces={[
            {
              label: 'P(V)',
              latex: 'P(V)',
              color: '#38BDF8',
              unit: 'kPa',
              values: derived.pvPath.map((pt) => ({ x: pt.vL, y: pt.pKPa })),
              fillArea: true,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-amber-400">
              Topic 9.2 · Ideal Gas Law
            </div>
            <MathFormula
              displayMode
              latex={`PV = nRT \\implies (${derived.pKPa.toFixed(1)}\\text{ kPa})(${derived.vL.toFixed(1)}\\text{ L}) = (${params.moles.toFixed(1)})(8.314)(${derived.tempK.toFixed(0)}\\text{ K})`}
            />
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              Topic 9.4 · First Law of Thermodynamics
            </div>
            <MathFormula
              displayMode
              latex={`\\Delta U = Q + W = (${derived.heatQKJ.toFixed(2)}) + (${derived.workOnGasKJ.toFixed(2)}) = ${derived.deltaUKJ.toFixed(2)}\\text{ kJ}`}
            />
            <MathFormula
              displayMode
              latex={`K_{\\text{avg}} = \\frac{3}{2}k_B T \\implies v_{\\text{rms}} \\propto \\sqrt{T}`}
            />
          </div>
        </div>
      }
    />
  );
}
