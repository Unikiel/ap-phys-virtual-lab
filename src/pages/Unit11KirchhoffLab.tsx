import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeKirchhoffDerived,
  DEFAULT_KIRCHHOFF_PARAMS,
  type KirchhoffParams,
} from '../physics/unit11/kirchhoffNetwork';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { KirchhoffScene } from '../scenes/unit11/KirchhoffScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

const R3_X_RANGE: [number, number] = [4, 60];

export function Unit11KirchhoffLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-11-2')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<KirchhoffParams>(DEFAULT_KIRCHHOFF_PARAMS);
  const [phases, setPhases] = useState<[number, number, number]>([0, 0, 0]);
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);

  const derived = useMemo(() => computeKirchhoffDerived(params), [params]);
  const currentsRef = useRef([derived.i1A, derived.i2A, derived.i3A]);
  currentsRef.current = [derived.i1A, derived.i2A, derived.i3A];

  useEffect(() => {
    markLabInProgress('lab-11-2');
  }, [markLabInProgress]);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;
      const [i1, i2, i3] = currentsRef.current;
      setPhases(([p1, p2, p3]) => [
        (p1 + dt * Math.min(1.4, i1 * 0.22)) % 1,
        (p2 + dt * Math.min(1.4, i2 * 0.22)) % 1,
        (p3 + dt * Math.min(1.4, i3 * 0.22)) % 1,
      ]);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const updateParam = useCallback(
    <K extends keyof KirchhoffParams>(key: K, value: KirchhoffParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  // Branch current sweep as R3 varies
  const sweepCurve = useMemo(() => {
    const i1Pts: { x: number; y: number }[] = [];
    const i3Pts: { x: number; y: number }[] = [];
    for (let r3 = 4; r3 <= 60; r3 += 2) {
      const res = computeKirchhoffDerived({ ...params, r3Ohm: r3 });
      i1Pts.push({ x: r3, y: res.i1A });
      i3Pts.push({ x: r3, y: res.i3A });
    }
    return { i1Pts, i3Pts };
  }, [params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-11-3', label: 'Next: Lab 11.3 (RC Transient Scope)' }}
      onSwitchLab={onSwitchLab}
      activeMode="dc-network"
      onModeChange={() => {}}
      driftBadge={
        <span className="flex items-center gap-1">
          <MathFormula latex="\sum \Delta V = 0,\; I_1 = I_2 + I_3" />
        </span>
      }
      cameraPosition={[0.4, 4.1, 5.4]}
      cameraTarget={[0, 0.7, 0]}
      cameraDistance={6.2}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={() => setPhases(([a, b, c]) => [(a + 0.05) % 1, (b + 0.04) % 1, (c + 0.03) % 1])}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => setParams(DEFAULT_KIRCHHOFF_PARAMS)}
      showVectors={true}
      onToggleVectors={() => {}}
      showVectorLabels={true}
      onToggleVectorLabels={() => {}}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams({ ...DEFAULT_KIRCHHOFF_PARAMS, ...(loaded as Partial<KirchhoffParams>) })
      }
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="R_{\text{eq}} =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-purple-300">
              {derived.rEqOhm.toFixed(2)} Ω
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="I_1 =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {derived.i1A.toFixed(2)} A
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="I_2 =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-sky-400">
              {derived.i2A.toFixed(2)} A
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="I_3 =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {derived.i3A.toFixed(2)} A
            </span>
          </span>
        </>
      }
      sceneContent={
        <KirchhoffScene
          params={params}
          derived={derived}
          phase1={phases[0]}
          phase2={phases[1]}
          phase3={phases[2]}
        />
      }
      controlsTab={
        <>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <EnergyBarChart
              title="Junction Current Conservation"
              unitLabel="Amps (A)"
              bars={[
                { label: 'I1', latex: 'I_1', value: derived.i1A, color: '#FACC15' },
                { label: 'I2', latex: 'I_2', value: derived.i2A, color: '#38BDF8' },
                { label: 'I3', latex: 'I_3', value: derived.i3A, color: '#34D399' },
              ]}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                Compound Network Resistors
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="u11k-e"
              label="Battery EMF"
              symbolLatex="\mathcal{E}"
              value={params.emfV}
              min={6}
              max={24}
              step={0.5}
              unit="V"
              cedTag="11.6.A"
              onChange={(v) => updateParam('emfV', v)}
            />
            <ParamControl
              id="u11k-r1"
              label="Series Trunk Resistor"
              symbolLatex="R_1"
              value={params.r1Ohm}
              min={2}
              max={40}
              step={1}
              unit="Ω"
              unitLatex="\Omega"
              cedTag="11.5.A"
              onChange={(v) => updateParam('r1Ohm', v)}
            />
            <ParamControl
              id="u11k-r2"
              label="Inner Parallel Branch"
              symbolLatex="R_2"
              value={params.r2Ohm}
              min={4}
              max={60}
              step={1}
              unit="Ω"
              unitLatex="\Omega"
              cedTag="11.7.A"
              onChange={(v) => updateParam('r2Ohm', v)}
            />
            <ParamControl
              id="u11k-r3"
              label="Outer Parallel Branch"
              symbolLatex="R_3"
              value={params.r3Ohm}
              min={4}
              max={60}
              step={1}
              unit="Ω"
              unitLatex="\Omega"
              cedTag="11.7.A"
              onChange={(v) => updateParam('r3Ohm', v)}
            />
          </div>
        </>
      }
      graphsTab={
        <LiveCanvasGraph
          title="Total & Branch Currents vs. Outer Branch Resistance"
          xLabel="Outer Branch R3 (Ω)"
          yLabel="Current (A)"
          xRange={R3_X_RANGE}
          traces={[
            {
              label: 'I1',
              latex: 'I_1(R_3)',
              color: '#FACC15',
              unit: 'A',
              values: sweepCurve.i1Pts,
            },
            {
              label: 'I3',
              latex: 'I_3(R_3)',
              color: '#34D399',
              unit: 'A',
              values: sweepCurve.i3Pts,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              Topic 11.5 &amp; 11.7 · Equivalent Resistance &amp; Junction Rule
            </div>
            <MathFormula
              displayMode
              latex={`R_{\\text{eq}} = R_1 + \\frac{R_2 R_3}{R_2 + R_3} = ${params.r1Ohm} + ${derived.rParallelOhm.toFixed(2)} = ${derived.rEqOhm.toFixed(2)}\\,\\Omega`}
            />
            <MathFormula
              displayMode
              latex={`I_1 = I_2 + I_3 \\implies ${derived.i1A.toFixed(2)} = ${derived.i2A.toFixed(2)} + ${derived.i3A.toFixed(2)}\\text{ A}`}
            />
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-amber-400">
              Topic 11.6 · Kirchhoff’s Loop Rule
            </div>
            <MathFormula
              displayMode
              latex={`\\mathcal{E} - \\Delta V_{R1} - \\Delta V_p = ${params.emfV.toFixed(1)} - ${derived.vDrop1V.toFixed(2)} - ${derived.vDropParallelV.toFixed(2)} = 0.00\\text{ V}`}
            />
          </div>
        </div>
      }
    />
  );
}
