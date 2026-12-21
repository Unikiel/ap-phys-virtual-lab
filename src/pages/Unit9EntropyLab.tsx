import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeEntropyDerived,
  createInitialEntropyState,
  DEFAULT_ENTROPY_PARAMS,
  stepEntropyChamber,
  type EntropyChamberParams,
  type EntropyChamberState,
} from '../physics/unit9/entropyChamber';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { EntropyChamberScene } from '../scenes/unit9/EntropyChamberScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface EntropySample {
  t: number;
  entropy: number;
  leftPct: number;
}

const FIXED_DT = 1 / 120;

export function Unit9EntropyLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-9-3')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<EntropyChamberParams>(DEFAULT_ENTROPY_PARAMS);
  const [simState, setSimState] = useState<EntropyChamberState>(() =>
    createInitialEntropyState(DEFAULT_ENTROPY_PARAMS),
  );
  const [samples, setSamples] = useState<EntropySample[]>([]);
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-9-3');
  }, [markLabInProgress]);

  const handleReset = useCallback((override?: EntropyChamberParams) => {
    const p = override ?? { ...paramsRef.current, partitionRemoved: false };
    paramsRef.current = p;
    setParams(p);
    const fresh = createInitialEntropyState(p);
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
  }, []);

  const updateParam = useCallback(
    <K extends keyof EntropyChamberParams>(key: K, value: EntropyChamberParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (key === 'particleCount') {
          const fresh = createInitialEntropyState(next);
          stateRef.current = fresh;
          setSimState(fresh);
          setSamples([]);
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
        curr = stepEntropyChamber(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeEntropyDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-299),
          { t: curr.t, entropy: d.entropyOverKb, leftPct: d.leftFraction * 100 },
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
    for (let i = 0; i < 4; i++) curr = stepEntropyChamber(curr, paramsRef.current, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
  };

  const derived = useMemo(() => computeEntropyDerived(simState, params), [simState, params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-9-1', label: 'Back to Lab 9.1 (Ideal Gas P–V)' }}
      onSwitchLab={onSwitchLab}
      activeMode="entropy-box"
      onModeChange={() => {}}
      driftBadge={
        <span className="flex items-center gap-1">
          <MathFormula latex="S/k_B =" />
          <span className="font-mono-num">
            {derived.entropyOverKb.toFixed(1)} / {derived.maxEntropyOverKb.toFixed(1)}
          </span>
        </span>
      }
      cameraPosition={[0.4, 2.6, 5.4]}
      cameraTarget={[0, 1.0, 0]}
      cameraDistance={5.8}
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
        const merged = { ...DEFAULT_ENTROPY_PARAMS, ...(loaded as Partial<EntropyChamberParams>) };
        handleReset(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="N_L =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-sky-400">{derived.nLeft}</span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="N_R =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">{derived.nRight}</span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="S/k_B =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {derived.entropyOverKb.toFixed(2)}
            </span>
          </span>
        </>
      }
      sceneContent={<EntropyChamberScene params={params} state={simState} />}
      controlsTab={
        <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-bold text-[var(--text-primary)]">
              Second Law &amp; Microstate Controls
            </span>
            <span className="text-[10px] text-emerald-400">Live updates active</span>
          </div>

          <button
            type="button"
            onClick={() => updateParam('partitionRemoved', !params.partitionRemoved)}
            className={`w-full rounded-lg py-2 text-xs font-semibold transition-colors ${
              params.partitionRemoved
                ? 'border border-amber-400/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                : 'bg-sky-400 text-slate-950 hover:bg-sky-300'
            }`}
          >
            {params.partitionRemoved
              ? 'Partition Open — Click to Re-Close Divider'
              : 'Remove Central Partition (Trigger Free Expansion)'}
          </button>

          <ParamControl
            id="u9-count"
            label="Molecule Count"
            symbolLatex="N"
            value={params.particleCount}
            min={16}
            max={96}
            step={4}
            unit="molecules"
            cedTag="9.6.A"
            onChange={(v) => updateParam('particleCount', v)}
          />
          <ParamControl
            id="u9-tscale"
            label="Thermal Speed Scale"
            symbolLatex="v_{\text{rms}}"
            value={params.temperatureScale}
            min={0.5}
            max={1.8}
            step={0.1}
            unit="×"
            cedTag="9.6.A"
            onChange={(v) => updateParam('temperatureScale', v)}
          />
        </div>
      }
      graphsTab={
        <>
          <LiveCanvasGraph
            title="Boltzmann Entropy (S / kB) vs. Time"
            xLabel="Time t (s)"
            yLabel="Dimensionless Entropy"
            traces={[
              {
                label: 'S',
                latex: 'S(t)/k_B',
                color: '#34D399',
                unit: 'k_B',
                values: samples.map((s) => ({ x: s.t, y: s.entropy })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Left Chamber Occupancy (%)"
            xLabel="Time t (s)"
            yLabel="Left Fraction (%)"
            traces={[
              {
                label: 'N_L',
                latex: 'N_L/N',
                color: '#38BDF8',
                unit: '%',
                values: samples.map((s) => ({ x: s.t, y: s.leftPct })),
              },
            ]}
          />
        </>
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-emerald-400">
              Topic 9.6 · Second Law &amp; Statistical Entropy
            </div>
            <MathFormula
              displayMode
              latex={`\\Omega = \\binom{N}{N_L} = \\binom{${params.particleCount}}{${derived.nLeft}}`}
            />
            <MathFormula
              displayMode
              latex={`\\frac{S}{k_B} = \\ln\\Omega = ${derived.entropyOverKb.toFixed(2)} \\le ${derived.maxEntropyOverKb.toFixed(2)}`}
            />
            <MathFormula displayMode latex={`\\Delta S_{\\text{closed}} \\ge 0`} />
          </div>
        </div>
      }
    />
  );
}
