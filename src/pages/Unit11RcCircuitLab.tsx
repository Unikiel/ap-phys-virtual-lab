import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeRcDerived,
  createInitialRcState,
  DEFAULT_RC_PARAMS,
  stepRcCircuit,
  type RcCircuitParams,
  type RcCircuitState,
  type RcSwitchMode,
} from '../physics/unit11/rcCircuit';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { RcCircuitScene } from '../scenes/unit11/RcCircuitScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface RcSample {
  t: number;
  vc: number;
  vr: number;
  iMA: number;
}

const FIXED_DT = 1 / 120;

export function Unit11RcCircuitLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-11-3')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<RcCircuitParams>(DEFAULT_RC_PARAMS);
  const [simState, setSimState] = useState<RcCircuitState>(() =>
    createInitialRcState(DEFAULT_RC_PARAMS),
  );
  const [carrierPhase, setCarrierPhase] = useState(0);
  const [samples, setSamples] = useState<RcSample[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-11-3');
  }, [markLabInProgress]);

  const handleReset = useCallback((override?: RcCircuitParams) => {
    const p = override ?? paramsRef.current;
    const fresh = createInitialRcState(p);
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const switchRcMode = useCallback((mode: RcSwitchMode) => {
    setParams((prev) => {
      const next = { ...prev, switchMode: mode };
      paramsRef.current = next;
      const fresh = createInitialRcState(next);
      stateRef.current = fresh;
      setSimState(fresh);
      setSamples([]);
      return next;
    });
  }, []);

  const updateParam = useCallback(
    <K extends keyof RcCircuitParams>(key: K, value: RcCircuitParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (stateRef.current.t === 0) {
          const fresh = createInitialRcState(next);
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
        curr = stepRcCircuit(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeRcDerived(curr, p);
        setCarrierPhase((ph) => (ph + frameDt * (d.currentMA * 0.03)) % 1);
        setSamples((prev) => [
          ...prev.slice(-359),
          { t: curr.t, vc: curr.vcV, vr: d.vrV, iMA: d.currentMA },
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
    for (let i = 0; i < 6; i++) curr = stepRcCircuit(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    const d = computeRcDerived(curr, p);
    setSamples((prev) => [
      ...prev.slice(-359),
      { t: curr.t, vc: curr.vcV, vr: d.vrV, iMA: d.currentMA },
    ]);
  };

  const derived = useMemo(() => computeRcDerived(simState, params), [simState, params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-11-1', label: 'Back to Lab 11.1 (Real Battery)' }}
      onSwitchLab={onSwitchLab}
      activeMode="rc-circuit"
      onModeChange={() => {}}
      driftBadge={
        <span className="flex items-center gap-1">
          <MathFormula latex="\tau = RC =" />
          <span className="font-mono-num">{derived.tauS.toFixed(2)} s</span>
        </span>
      }
      cameraPosition={[0.4, 3.6, 5.2]}
      cameraTarget={[0, 0.55, 0]}
      cameraDistance={5.8}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={handleStep}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => handleReset()}
      showVectors={true}
      onToggleVectors={() => {}}
      showVectorLabels={true}
      onToggleVectorLabels={() => {}}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) => {
        const merged = { ...DEFAULT_RC_PARAMS, ...(loaded as Partial<RcCircuitParams>) };
        setParams(merged);
        handleReset(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="t =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-[var(--text-primary)]">
              {simState.t.toFixed(2)} s
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="V_C =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {simState.vcV.toFixed(2)} V
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="V_R =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {derived.vrV.toFixed(2)} V
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="I =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {derived.currentMA.toFixed(2)} mA
            </span>
          </span>
        </>
      }
      sceneContent={
        <RcCircuitScene params={params} derived={derived} carrierPhase={carrierPhase} />
      }
      controlsTab={
        <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <div className="font-display text-xs font-bold text-[var(--text-primary)]">
            SPDT Switch &amp; RC Time Constant
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => switchRcMode('charge')}
              className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                params.switchMode === 'charge'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              Charge (0 → E)
            </button>
            <button
              type="button"
              onClick={() => switchRcMode('discharge')}
              className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                params.switchMode === 'discharge'
                  ? 'bg-amber-400 text-slate-950'
                  : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              Discharge (E → 0)
            </button>
          </div>

          <ParamControl
            id="u11rc-e"
            label="Battery EMF"
            symbolLatex="\mathcal{E}"
            value={params.emfV}
            min={4}
            max={24}
            step={0.5}
            unit="V"
            cedTag="11.8.A"
            onChange={(v) => updateParam('emfV', v)}
          />
          <ParamControl
            id="u11rc-r"
            label="Series Resistance"
            symbolLatex="R"
            value={params.resistanceKOhm}
            min={0.5}
            max={10}
            step={0.5}
            unit="kΩ"
            unitLatex="\text{k}\Omega"
            cedTag="11.8.A"
            onChange={(v) => updateParam('resistanceKOhm', v)}
          />
          <ParamControl
            id="u11rc-c"
            label="Capacitance"
            symbolLatex="C"
            value={params.capacitanceUF}
            min={100}
            max={1000}
            step={50}
            unit="μF"
            unitLatex="\mu\text{F}"
            cedTag="11.8.A"
            onChange={(v) => updateParam('capacitanceUF', v)}
          />
        </div>
      }
      graphsTab={
        <>
          <LiveCanvasGraph
            title="Capacitor & Resistor Voltages vs. Time"
            xLabel="Time t (s)"
            yLabel="Voltage (V)"
            traces={[
              {
                label: 'V_C',
                latex: 'V_C(t)',
                color: '#34D399',
                unit: 'V',
                values: samples.map((s) => ({ x: s.t, y: s.vc })),
              },
              {
                label: 'V_R',
                latex: 'V_R(t)',
                color: '#FACC15',
                unit: 'V',
                values: samples.map((s) => ({ x: s.t, y: s.vr })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Transient Current I(t)"
            xLabel="Time t (s)"
            yLabel="Current (mA)"
            traces={[
              {
                label: 'I',
                latex: 'I(t)',
                color: '#22D3EE',
                unit: 'mA',
                values: samples.map((s) => ({ x: s.t, y: s.iMA })),
              },
            ]}
          />
        </>
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-emerald-400">
              Topic 11.8 · RC Time Constant &amp; Exponential Response
            </div>
            <MathFormula
              displayMode
              latex={`\\tau = RC = (${params.resistanceKOhm.toFixed(1)}\\text{ k}\\Omega)(${params.capacitanceUF}\\,\\mu\\text{F}) = ${derived.tauS.toFixed(2)}\\text{ s}`}
            />
            <MathFormula
              displayMode
              latex={
                params.switchMode === 'charge'
                  ? `V_C(t) = \\mathcal{E}(1 - e^{-t/\\tau}) = ${simState.vcV.toFixed(2)}\\text{ V}`
                  : `V_C(t) = V_0 e^{-t/\\tau} = ${simState.vcV.toFixed(2)}\\text{ V}`
              }
            />
            <MathFormula
              displayMode
              latex={`V_C + V_R = ${simState.vcV.toFixed(2)} + (${derived.vrV.toFixed(2)}) = ${derived.vTargetV.toFixed(2)}\\text{ V}`}
            />
          </div>
        </div>
      }
    />
  );
}
