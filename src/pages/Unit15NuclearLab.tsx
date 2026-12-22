import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeNuclearDerived,
  createInitialNuclearState,
  DEFAULT_NUCLEAR_PARAMS,
  LATTICE_N0,
  NUCLEAR_REACTIONS,
  stepNuclearDecay,
  type NuclearMode,
  type NuclearParams,
  type NuclearState,
  type ReactionType,
} from '../physics/unit15/nuclearDecay';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { NuclearDecayScene } from '../scenes/unit15/NuclearDecayScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface DecaySample {
  t: number;
  nMeasured: number;
  nExact: number;
}

const FIXED_DT = 1 / 60;

export function Unit15NuclearLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-15-3')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<NuclearParams>(DEFAULT_NUCLEAR_PARAMS);
  const [simState, setSimState] = useState<NuclearState>(() => createInitialNuclearState(2025));
  const [reactionPhase, setReactionPhase] = useState(0);
  const [samples, setSamples] = useState<DecaySample[]>([
    { t: 0, nMeasured: LATTICE_N0, nExact: LATTICE_N0 },
  ]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;
  const lastSampleTimeRef = useRef(0);

  useEffect(() => {
    markLabInProgress('lab-15-3');
  }, [markLabInProgress]);

  const handleReset = useCallback(() => {
    const fresh = createInitialNuclearState(Math.floor(Math.random() * 100000) + 1);
    stateRef.current = fresh;
    lastSampleTimeRef.current = 0;
    setSimState(fresh);
    setReactionPhase(0);
    setSamples([{ t: 0, nMeasured: LATTICE_N0, nExact: LATTICE_N0 }]);
    setRunning(false);
  }, []);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();
    let acc = 0;

    const tick = (now: number) => {
      const frameDt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;

      if (paramsRef.current.mode === 'mass-defect') {
        setReactionPhase((ph) => (ph + frameDt * 0.42) % 1);
      } else {
        acc += frameDt;
        let curr = stateRef.current;
        let stepped = false;
        const newSamples: DecaySample[] = [];
        while (acc >= FIXED_DT) {
          curr = stepNuclearDecay(curr, paramsRef.current, FIXED_DT);
          acc -= FIXED_DT;
          stepped = true;
          if (curr.t - lastSampleTimeRef.current >= 0.15 - 1e-9) {
            lastSampleTimeRef.current = curr.t;
            const d = computeNuclearDerived(curr, paramsRef.current);
            newSamples.push({ t: curr.t, nMeasured: d.remainingCount, nExact: d.exactExpectedN });
          }
        }
        if (stepped) {
          stateRef.current = curr;
          setSimState(curr);
          if (newSamples.length > 0) {
            setSamples((prev) => [...prev, ...newSamples]);
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const handleStep = () => {
    setRunning(false);
    if (params.mode === 'mass-defect') {
      setReactionPhase((ph) => (ph + 0.1) % 1);
      return;
    }
    let curr = stateRef.current;
    const newSamples: DecaySample[] = [];
    for (let i = 0; i < 9; i++) {
      curr = stepNuclearDecay(curr, paramsRef.current, FIXED_DT);
      if (curr.t - lastSampleTimeRef.current >= 0.15 - 1e-9) {
        lastSampleTimeRef.current = curr.t;
        const d = computeNuclearDerived(curr, paramsRef.current);
        newSamples.push({ t: curr.t, nMeasured: d.remainingCount, nExact: d.exactExpectedN });
      }
    }
    stateRef.current = curr;
    setSimState(curr);
    if (newSamples.length > 0) {
      setSamples((prev) => [...prev, ...newSamples]);
    }
  };

  const derived = useMemo(() => computeNuclearDerived(simState, params), [simState, params]);
  const rx = derived.reactionData;

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-15-1', label: 'Back to Lab 15.1 (Bohr & Blackbody)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(modeId) => {
        setParams((p) => ({ ...p, mode: modeId as NuclearMode }));
        setReactionPhase(0);
      }}
      driftBadge={
        params.mode === 'decay' ? (
          <span>Half-Lives Elapsed: {derived.halfLivesElapsed.toFixed(2)}</span>
        ) : (
          <span className="flex items-center gap-1">
            <MathFormula latex="\Delta E =" />
            <span className="font-mono-num">{rx.energyReleasedMeV.toFixed(2)} MeV</span>
          </span>
        )
      }
      cameraPosition={params.mode === 'decay' ? [0.6, 3.2, 6.0] : [0.2, 2.2, 5.6]}
      cameraTarget={[0.2, 1.15, 0]}
      cameraDistance={6.6}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={handleStep}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={handleReset}
      showVectors={true}
      onToggleVectors={() => {}}
      showVectorLabels={true}
      onToggleVectorLabels={() => {}}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams({ ...DEFAULT_NUCLEAR_PARAMS, ...(loaded as Partial<NuclearParams>) })
      }
      telemetryHud={
        params.mode === 'decay' ? (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="t =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                {simState.t.toFixed(1)} s
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="N(t) =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.remainingCount} / {LATTICE_N0}
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="N_0 e^{-\lambda t} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                {derived.exactExpectedN.toFixed(1)}
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="A =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">{rx.totalA} (Conserved)</span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="Z =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-rose-400">{rx.totalZ} (Conserved)</span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="\Delta m =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {rx.massDefectU.toFixed(4)} u
              </span>
            </span>
          </>
        )
      }
      sceneContent={
        <NuclearDecayScene
          params={params}
          state={simState}
          reactionPhase={reactionPhase}
        />
      }
      controlsTab={
        params.mode === 'decay' ? (
          <div className="space-y-3">
            <EnergyBarChart
              title="Parent vs. Daughter Isotope Count"
              unitLabel="Nuclei"
              maxScale={LATTICE_N0}
              bars={[
                { label: 'Parent', latex: 'N_{\\text{parent}}', value: derived.remainingCount, color: '#F59E0B' },
                { label: 'Daughter', latex: 'N_{\\text{daughter}}', value: derived.decayedCount, color: '#64748B' },
              ]}
            />
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="font-display text-xs font-bold text-[var(--text-primary)]">
                Radioactive Half-Life Parameter
              </div>
              <ParamControl
                id="u15n-hl"
                label="Isotope Half-Life"
                symbolLatex="t_{1/2}"
                value={params.halfLifeS}
                min={2}
                max={20}
                step={1}
                unit="s"
                cedTag="15.8.A"
                onChange={(v) => setParams((p) => ({ ...p, halfLifeS: v }))}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Nuclear Fission &amp; Fusion Reactions
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(NUCLEAR_REACTIONS) as ReactionType[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setParams((p) => ({ ...p, reaction: id }));
                    setReactionPhase(0);
                  }}
                  className={`rounded-lg py-1.5 text-xs font-semibold ${
                    params.reaction === id
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  }`}
                >
                  {NUCLEAR_REACTIONS[id].label}
                </button>
              ))}
            </div>
            <div className="rounded-lg bg-[var(--bg-surface)] p-2.5 text-center">
              <MathFormula latex={rx.equationLatex} displayMode />
            </div>
          </div>
        )
      }
      graphsTab={
        <LiveCanvasGraph
          title="Stochastic Decay N(t) vs. Exact Exponential Curve"
          xLabel="Time t (s)"
          yLabel="Remaining Nuclei N"
          xRange={[0, Math.max(params.halfLifeS * 3, simState.t)]}
          traces={[
            {
              label: 'N_meas',
              latex: 'N_{\\text{lattice}}(t)',
              color: '#F59E0B',
              unit: '',
              values: samples.map((s) => ({ x: s.t, y: s.nMeasured })),
            },
            {
              label: 'N_exact',
              latex: 'N_0 e^{-\\lambda t}',
              color: '#38BDF8',
              unit: '',
              values: samples.map((s) => ({ x: s.t, y: s.nExact })),
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Mass–Energy Equivalence &amp; Half-Life [15.7.A, 15.8.A]
            </div>
            <MathFormula
              latex="\Delta E = (\Delta m)c^2, \quad N(t) = N_0 e^{-\lambda t}, \quad \lambda = \frac{\ln 2}{t_{1/2}}"
              displayMode
            />
          </div>
        </div>
      }
    />
  );
}
