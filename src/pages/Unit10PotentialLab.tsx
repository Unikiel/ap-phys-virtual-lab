import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computePotentialDerived,
  createInitialPotentialState,
  DEFAULT_POTENTIAL_PARAMS,
  stepElectricPotential,
  type ElectricPotentialParams,
  type ElectricPotentialState,
} from '../physics/unit10/electricPotential';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { ElectricPotentialScene } from '../scenes/unit10/ElectricPotentialScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface PotSample {
  t: number;
  v: number;
  k: number;
  u: number;
}

const FIXED_DT = 1 / 240;

export function Unit10PotentialLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-10-2')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<ElectricPotentialParams>(DEFAULT_POTENTIAL_PARAMS);
  const [simState, setSimState] = useState<ElectricPotentialState>(() =>
    createInitialPotentialState(DEFAULT_POTENTIAL_PARAMS),
  );
  const [samples, setSamples] = useState<PotSample[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-10-2');
  }, [markLabInProgress]);

  const handleReset = useCallback((override?: ElectricPotentialParams) => {
    const p = override ?? paramsRef.current;
    const fresh = createInitialPotentialState(p);
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof ElectricPotentialParams>(key: K, value: ElectricPotentialParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        handleReset(next);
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
        curr = stepElectricPotential(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computePotentialDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-299),
          { t: curr.t, v: d.potentialKV, k: d.kEnergyMJ, u: d.uEnergyMJ },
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
    for (let i = 0; i < 4; i++) curr = stepElectricPotential(curr, paramsRef.current, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
  };

  const derived = useMemo(() => computePotentialDerived(simState, params), [simState, params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-10-3', label: 'Next: Lab 10.3 (Capacitor & Dielectric)' }}
      onSwitchLab={onSwitchLab}
      activeMode="equipotential"
      onModeChange={() => {}}
      driftBadge={
        <span className="font-mono-num">
          Energy Drift: {derived.energyDriftPercent.toFixed(3)}%
        </span>
      }
      cameraPosition={[0.4, 4.6, 6.2]}
      cameraTarget={[0, 1.2, 0]}
      cameraDistance={6.8}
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
          ...DEFAULT_POTENTIAL_PARAMS,
          ...(loaded as Partial<ElectricPotentialParams>),
        };
        setParams(merged);
        handleReset(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="V =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {derived.potentialKV.toFixed(2)} kV
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="K =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {derived.kEnergyMJ.toFixed(2)} mJ
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="U_E =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-purple-300">
              {derived.uEnergyMJ.toFixed(2)} mJ
            </span>
          </span>
        </>
      }
      sceneContent={
        <ElectricPotentialScene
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
            <EnergyBarChart
              title="Electric Energy Conservation (LOL)"
              unitLabel="mJ"
              signed
              scaleResetKey={`${params.q1MicroC}-${params.q2MicroC}-${params.testChargeMicroC}-${params.startX}-${params.startZ}`}
              bars={[
                { label: 'K', latex: 'K', value: derived.kEnergyMJ, color: '#38BDF8' },
                { label: 'UE', latex: 'U_E', value: derived.uEnergyMJ, color: '#C084FC' },
                { label: 'Etot', latex: 'E_{\\text{tot}}', value: derived.eTotalMJ, color: '#E2E8F0' },
              ]}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                Potential Topography &amp; Test Charge
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="u10p-q1"
              label="Left Source Charge"
              symbolLatex="q_1"
              value={params.q1MicroC}
              min={-6}
              max={6}
              step={0.5}
              unit="μC"
              unitLatex="\mu\text{C}"
              cedTag="10.5.A"
              onChange={(v) => updateParam('q1MicroC', v)}
            />
            <ParamControl
              id="u10p-q2"
              label="Right Source Charge"
              symbolLatex="q_2"
              value={params.q2MicroC}
              min={-6}
              max={6}
              step={0.5}
              unit="μC"
              unitLatex="\mu\text{C}"
              cedTag="10.5.A"
              onChange={(v) => updateParam('q2MicroC', v)}
            />
            <ParamControl
              id="u10p-q0"
              label="Test Particle Charge"
              symbolLatex="q_0"
              value={params.testChargeMicroC}
              min={-3}
              max={3}
              step={0.5}
              unit="μC"
              unitLatex="\mu\text{C}"
              cedTag="10.4.A"
              onChange={(v) => updateParam('testChargeMicroC', v)}
            />
            <ParamControl
              id="u10p-sx"
              label="Release X Position"
              symbolLatex="x_0"
              value={params.startX}
              min={-1.8}
              max={1.8}
              step={0.1}
              unit="m"
              cedTag="10.5.B"
              onChange={(v) => updateParam('startX', v)}
            />
            <ParamControl
              id="u10p-sz"
              label="Release Z Position"
              symbolLatex="z_0"
              value={params.startZ}
              min={-1.6}
              max={1.6}
              step={0.1}
              unit="m"
              cedTag="10.5.B"
              onChange={(v) => updateParam('startZ', v)}
            />
          </div>
        </>
      }
      graphsTab={
        <LiveCanvasGraph
          title="Kinetic & Electric Potential Energy vs. Time"
          xLabel="Time t (s)"
          yLabel="Energy (mJ)"
          traces={[
            {
              label: 'K',
              latex: 'K(t)',
              color: '#38BDF8',
              unit: 'mJ',
              values: samples.map((s) => ({ x: s.t, y: s.k })),
            },
            {
              label: 'U_E',
              latex: 'U_E(t)',
              color: '#C084FC',
              unit: 'mJ',
              values: samples.map((s) => ({ x: s.t, y: s.u })),
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-purple-400">
              Topic 10.4 &amp; 10.5 · Scalar Potential &amp; Field Gradient
            </div>
            <MathFormula
              displayMode
              latex={`V = \\frac{1}{4\\pi\\varepsilon_0}\\sum \\frac{q_i}{r_i} = ${derived.potentialKV.toFixed(2)}\\text{ kV}`}
            />
            <MathFormula
              displayMode
              latex={`U_E = q_0 V = (${params.testChargeMicroC.toFixed(1)}\\,\\mu\\text{C})(${derived.potentialKV.toFixed(2)}\\text{ kV}) = ${derived.uEnergyMJ.toFixed(2)}\\text{ mJ}`}
            />
            <MathFormula
              displayMode
              latex={`|\\vec{E}| = \\left|\\frac{\\Delta V}{\\Delta r}\\right| = ${derived.eMagKNC.toFixed(2)}\\text{ kN/C}`}
            />
          </div>
        </div>
      }
    />
  );
}
