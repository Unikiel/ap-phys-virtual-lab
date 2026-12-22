import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeCoulombFieldDerived,
  DEFAULT_COULOMB_PARAMS,
  evaluateElectricField,
  type CoulombFieldParams,
} from '../physics/unit10/coulombField';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { CoulombFieldScene } from '../scenes/unit10/CoulombFieldScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

const FIELD_X_RANGE: [number, number] = [-2.8, 2.8];

export function Unit10CoulombLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-10-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<CoulombFieldParams>(DEFAULT_COULOMB_PARAMS);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);
  const scanDirRef = useRef<1 | -1>(1);

  useEffect(() => {
    markLabInProgress('lab-10-1');
  }, [markLabInProgress]);

  // Dynamic test-probe field scan across the dipole/charge workspace when Play is active
  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;
      setParams((prev) => {
        let nx = prev.probeX + scanDirRef.current * 1.15 * dt;
        if (nx >= 2.2) {
          nx = 2.2;
          scanDirRef.current = -1;
        } else if (nx <= -2.2) {
          nx = -2.2;
          scanDirRef.current = 1;
        }
        return { ...prev, probeX: Number(nx.toFixed(2)) };
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const handleStep = useCallback(() => {
    setRunning(false);
    setParams((prev) => {
      let nx = prev.probeX + scanDirRef.current * 0.2;
      if (nx >= 2.2) {
        nx = 2.2;
        scanDirRef.current = -1;
      } else if (nx <= -2.2) {
        nx = -2.2;
        scanDirRef.current = 1;
      }
      return { ...prev, probeX: Number(nx.toFixed(2)) };
    });
  }, []);

  const updateParam = useCallback(
    <K extends keyof CoulombFieldParams>(key: K, value: CoulombFieldParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const derived = useMemo(() => computeCoulombFieldDerived(params), [params]);

  // Axial field profile E_x(x) along z = params.probeZ
  const fieldProfile = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 60; i++) {
      const x = -2.8 + (i / 60) * 5.6;
      const { ex, ez } = evaluateElectricField(x, Math.max(0.45, Math.abs(params.probeZ)), params);
      pts.push({ x, y: Math.min(200, Math.hypot(ex, ez) / 1000) });
    }
    return pts;
  }, [params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-10-2', label: 'Next: Lab 10.2 (Electric Potential)' }}
      onSwitchLab={onSwitchLab}
      activeMode="dipole-sandbox"
      onModeChange={() => {}}
      driftBadge={
        <span className="flex items-center gap-1">
          <MathFormula latex="|F_{12}| =" />
          <span className="font-mono-num">{(derived.mutualForceN * 1000).toFixed(1)} mN</span>
        </span>
      }
      cameraPosition={[0.4, 4.6, 6.2]}
      cameraTarget={[0, 1.0, 0]}
      cameraDistance={6.8}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={handleStep}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => {
        setRunning(false);
        scanDirRef.current = 1;
        setParams(DEFAULT_COULOMB_PARAMS);
      }}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors((v) => !v)}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams({ ...DEFAULT_COULOMB_PARAMS, ...(loaded as Partial<CoulombFieldParams>) })
      }
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="|\vec{E}| =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {derived.eMagKNPerC.toFixed(2)} kN/C
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="|\vec{F}_E| =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {(derived.fMagN * 1000).toFixed(2)} mN
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="V =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {derived.potentialKV.toFixed(1)} kV
            </span>
          </span>
        </>
      }
      sceneContent={
        <CoulombFieldScene
          params={params}
          derived={derived}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-bold text-[var(--text-primary)]">
              Source &amp; Probe Charge Controls
            </span>
            <span className="text-[10px] text-emerald-400">Live updates active</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setParams((p) => ({ ...p, q1MicroC: 4, q2MicroC: -4 }))}
              className="rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-sky-400/50 hover:text-[var(--text-primary)]"
            >
              Dipole (+ / −)
            </button>
            <button
              type="button"
              onClick={() => setParams((p) => ({ ...p, q1MicroC: 4, q2MicroC: 4 }))}
              className="rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-sky-400/50 hover:text-[var(--text-primary)]"
            >
              Like (+ / +)
            </button>
            <button
              type="button"
              onClick={() => setParams((p) => ({ ...p, q1MicroC: 5, q2MicroC: 0 }))}
              className="rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-sky-400/50 hover:text-[var(--text-primary)]"
            >
              Single (+q)
            </button>
          </div>

          <ParamControl
            id="u10-q1"
            label="Left Source Charge"
            symbolLatex="q_1"
            value={params.q1MicroC}
            min={-8}
            max={8}
            step={0.5}
            unit="μC"
            unitLatex="\mu\text{C}"
            cedTag="10.1.A"
            onChange={(v) => updateParam('q1MicroC', v)}
          />
          <ParamControl
            id="u10-q2"
            label="Right Source Charge"
            symbolLatex="q_2"
            value={params.q2MicroC}
            min={-8}
            max={8}
            step={0.5}
            unit="μC"
            unitLatex="\mu\text{C}"
            cedTag="10.1.A"
            onChange={(v) => updateParam('q2MicroC', v)}
          />
          <ParamControl
            id="u10-d"
            label="Source Separation"
            symbolLatex="d"
            value={params.separation}
            min={1.2}
            max={4.2}
            step={0.1}
            unit="m"
            cedTag="10.1.A"
            onChange={(v) => updateParam('separation', v)}
          />
          <ParamControl
            id="u10-px"
            label="Probe X Position"
            symbolLatex="x_p"
            value={params.probeX}
            min={-2.6}
            max={2.6}
            step={0.1}
            unit="m"
            cedTag="10.3.A"
            onChange={(v) => updateParam('probeX', v)}
          />
          <ParamControl
            id="u10-pz"
            label="Probe Z Position"
            symbolLatex="z_p"
            value={params.probeZ}
            min={-2.2}
            max={2.2}
            step={0.1}
            unit="m"
            cedTag="10.3.A"
            onChange={(v) => updateParam('probeZ', v)}
          />
          <ParamControl
            id="u10-q0"
            label="Probe Test Charge"
            symbolLatex="q_0"
            value={params.probeChargeMicroC}
            min={-4}
            max={4}
            step={0.5}
            unit="μC"
            unitLatex="\mu\text{C}"
            cedTag="10.3.A"
            onChange={(v) => updateParam('probeChargeMicroC', v)}
          />
          <ParamControl
            id="u10-kap"
            label="Dielectric Constant"
            symbolLatex="\kappa"
            value={params.dielectricKappa}
            min={1.0}
            max={5.0}
            step={0.2}
            unit="—"
            cedTag="10.1.A"
            onChange={(v) => updateParam('dielectricKappa', v)}
          />
        </div>
      }
      graphsTab={
        <LiveCanvasGraph
          title="Electric Field Magnitude |E(x)| Across Domain"
          xLabel="Horizontal Position x (m)"
          yLabel="|E| (kN/C)"
          xRange={FIELD_X_RANGE}
          traces={[
            {
              label: '|E|',
              latex: '|\\vec{E}(x)|',
              color: '#22D3EE',
              unit: 'kN/C',
              values: fieldProfile,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              Topic 10.1 &amp; 10.3 · Coulomb’s Law &amp; Superposition
            </div>
            <MathFormula
              displayMode
              latex={`|\\vec{F}_E| = \\frac{1}{4\\pi\\kappa\\varepsilon_0}\\frac{|q_1 q_2|}{d^2} = ${(derived.mutualForceN * 1000).toFixed(2)}\\text{ mN}`}
            />
            <MathFormula
              displayMode
              latex={`\\vec{E} = \\vec{E}_1 + \\vec{E}_2 = (${derived.exKNPerC.toFixed(1)},\\; ${derived.ezKNPerC.toFixed(1)})\\text{ kN/C}`}
            />
            <MathFormula
              displayMode
              latex={`\\vec{F}_{\\text{probe}} = q_0\\vec{E} \\implies |\\vec{F}_E| = ${(derived.fMagN * 1000).toFixed(2)}\\text{ mN}`}
            />
          </div>
        </div>
      }
    />
  );
}
