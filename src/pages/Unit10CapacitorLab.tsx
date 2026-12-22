import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeCapacitorDerived,
  DEFAULT_CAPACITOR_PARAMS,
  type CapacitorParams,
} from '../physics/unit10/capacitorLab';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { CapacitorScene } from '../scenes/unit10/CapacitorScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

const DIELECTRICS = [
  { label: 'Air (1.0)', kappa: 1.0 },
  { label: 'Paper (2.5)', kappa: 2.5 },
  { label: 'Glass (4.0)', kappa: 4.0 },
  { label: 'Mica (6.0)', kappa: 6.0 },
];

const SEP_X_RANGE: [number, number] = [2, 18];

export function Unit10CapacitorLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-10-3')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<CapacitorParams>(DEFAULT_CAPACITOR_PARAMS);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [flowPhase, setFlowPhase] = useState(0);
  const [chargeFlowRate, setChargeFlowRate] = useState(0);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);
  const sweepDirRef = useRef<1 | -1>(1);

  useEffect(() => {
    markLabInProgress('lab-10-3');
  }, [markLabInProgress]);

  // Dynamic quasi-static plate-separation sweep when Play is active (visualizing C, Q, ΔV, E, U_C live)
  useEffect(() => {
    if (!running) {
      setChargeFlowRate(0);
      return;
    }
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;
      const speedMmPerS = 5.0;

      setParams((prev) => {
        const before = computeCapacitorDerived(prev);
        let nextD = prev.plateSepMm + sweepDirRef.current * speedMmPerS * dt;
        if (nextD >= 18) {
          nextD = 18;
          sweepDirRef.current = -1;
        } else if (nextD <= 2) {
          nextD = 2;
          sweepDirRef.current = 1;
        }
        const roundedD = Number(nextD.toFixed(2));
        const nextParams = { ...prev, plateSepMm: roundedD };
        const after = computeCapacitorDerived(nextParams);
        const dqdt = dt > 1e-5 ? (after.chargePC - before.chargePC) / dt : 0;
        setChargeFlowRate(dqdt);
        return nextParams;
      });
      setFlowPhase((ph) => (ph + dt * 1.4) % 1);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const handleStep = useCallback(() => {
    setRunning(false);
    setChargeFlowRate(0);
    setParams((prev) => {
      let nextD = prev.plateSepMm + sweepDirRef.current * 1.0;
      if (nextD >= 18) {
        nextD = 18;
        sweepDirRef.current = -1;
      } else if (nextD <= 2) {
        nextD = 2;
        sweepDirRef.current = 1;
      }
      return { ...prev, plateSepMm: Number(nextD.toFixed(1)) };
    });
  }, []);

  const derived = useMemo(() => computeCapacitorDerived(params), [params]);

  const toggleBattery = useCallback((connected: boolean) => {
    setParams((prev) => {
      const currentDerived = computeCapacitorDerived(prev);
      return {
        ...prev,
        batteryConnected: connected,
        trappedChargePC: currentDerived.chargePC,
      };
    });
  }, []);

  const updateParam = useCallback(
    <K extends keyof CapacitorParams>(key: K, value: CapacitorParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  // Analytical energy vs. plate separation curve in current battery mode
  const energyCurve = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let d = 2; d <= 18; d += 0.5) {
      const res = computeCapacitorDerived({ ...params, plateSepMm: d });
      pts.push({ x: d, y: res.energyNJ });
    }
    return pts;
  }, [params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-10-1', label: 'Back to Lab 10.1 (3D Coulomb Field)' }}
      onSwitchLab={onSwitchLab}
      activeMode="capacitor"
      onModeChange={() => {}}
      driftIsWarning={!params.batteryConnected}
      driftBadge={
        params.batteryConnected ? (
          <span>Battery Connected (Constant <MathFormula latex="\Delta V" />)</span>
        ) : (
          <span>Isolated Plates (Constant <MathFormula latex="Q" />)</span>
        )
      }
      cameraPosition={[2.2, 2.5, 5.2]}
      cameraTarget={[-0.2, 1.4, 0]}
      cameraDistance={5.6}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={handleStep}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => {
        setRunning(false);
        setChargeFlowRate(0);
        sweepDirRef.current = 1;
        setParams(DEFAULT_CAPACITOR_PARAMS);
      }}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors((v) => !v)}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams({ ...DEFAULT_CAPACITOR_PARAMS, ...(loaded as Partial<CapacitorParams>) })
      }
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="C =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-sky-400">
              {derived.capacitancePF.toFixed(1)} pF
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="Q =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-rose-400">
              {derived.chargePC.toFixed(0)} pC
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="\Delta V =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {derived.voltageV.toFixed(2)} V
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="U_C =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {derived.energyNJ.toFixed(2)} nJ
            </span>
          </span>
        </>
      }
      sceneContent={
        <CapacitorScene
          params={params}
          derived={derived}
          chargeFlowRate={chargeFlowRate}
          flowPhase={flowPhase}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <>
          <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Battery Connection Switch
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => toggleBattery(true)}
                className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold ${
                  params.batteryConnected
                    ? 'bg-emerald-400 text-slate-950'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-emerald-400/50'
                }`}
              >
                Connected (Const ΔV)
              </button>
              <button
                type="button"
                onClick={() => toggleBattery(false)}
                className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold ${
                  !params.batteryConnected
                    ? 'bg-amber-400 text-slate-950'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-amber-400/50'
                }`}
              >
                Disconnected (Const Q)
              </button>
            </div>
            <EnergyBarChart
              title="Live Capacitor State (Scaled Readout)"
              unitLabel="pF · V · nJ"
              maxScale={300}
              bars={[
                { label: 'C', latex: 'C\\,(\\text{pF})', value: derived.capacitancePF, color: '#38BDF8' },
                { label: 'V', latex: '\\Delta V\\,(\\text{V})', value: derived.voltageV, color: '#FACC15' },
                { label: 'U', latex: 'U_C\\,(\\text{nJ})', value: derived.energyNJ, color: '#34D399' },
              ]}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                Plate Geometry &amp; Dielectric
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {DIELECTRICS.map((d) => (
                <button
                  key={d.label}
                  type="button"
                  onClick={() => updateParam('dielectricKappa', d.kappa)}
                  className={`rounded-md px-1.5 py-1 text-[10px] font-medium transition-colors ${
                    Math.abs(params.dielectricKappa - d.kappa) < 0.05
                      ? 'bg-sky-500 font-semibold text-slate-950'
                      : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <ParamControl
              id="u10c-k"
              label="Dielectric Constant"
              symbolLatex="\kappa"
              value={params.dielectricKappa}
              min={1.0}
              max={6.0}
              step={0.1}
              unit="—"
              cedTag="10.6.A"
              onChange={(v) => updateParam('dielectricKappa', v)}
            />
            <ParamControl
              id="u10c-d"
              label="Plate Separation"
              symbolLatex="d"
              value={params.plateSepMm}
              min={2}
              max={18}
              step={0.5}
              unit="mm"
              cedTag="10.6.A"
              onChange={(v) => updateParam('plateSepMm', v)}
            />
            <ParamControl
              id="u10c-a"
              label="Plate Area"
              symbolLatex="A"
              value={params.plateAreaCm2}
              min={50}
              max={400}
              step={10}
              unit="cm²"
              unitLatex="\text{cm}^2"
              cedTag="10.6.A"
              onChange={(v) => updateParam('plateAreaCm2', v)}
            />
            {params.batteryConnected && (
              <ParamControl
                id="u10c-v"
                label="Battery Voltage"
                symbolLatex="\Delta V"
                value={params.batteryVoltageV}
                min={2}
                max={24}
                step={0.5}
                unit="V"
                cedTag="10.7.A"
                onChange={(v) => updateParam('batteryVoltageV', v)}
              />
            )}
          </div>
        </>
      }
      graphsTab={
        <LiveCanvasGraph
          title={`Stored Energy vs. Plate Separation (${params.batteryConnected ? 'Const ΔV' : 'Const Q'})`}
          xLabel="Plate Separation d (mm)"
          yLabel="Stored Energy (nJ)"
          xRange={SEP_X_RANGE}
          traces={[
            {
              label: 'U_C',
              latex: 'U_C(d)',
              color: '#34D399',
              unit: 'nJ',
              values: energyCurve,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              Topic 10.6 · Parallel-Plate Capacitance
            </div>
            <MathFormula
              displayMode
              latex={`C = \\frac{\\kappa\\varepsilon_0 A}{d} = ${derived.capacitancePF.toFixed(1)}\\text{ pF}, \\quad Q = C\\Delta V = ${derived.chargePC.toFixed(0)}\\text{ pC}`}
            />
            <MathFormula
              displayMode
              latex={`|\\vec{E}| = \\frac{\\Delta V}{d} = ${derived.fieldKVPerM.toFixed(2)}\\text{ kV/m}`}
            />
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-emerald-400">
              Topic 10.7 · Stored Electrostatic Energy
            </div>
            <MathFormula
              displayMode
              latex={`U_C = \\frac{1}{2}Q\\Delta V = \\frac{1}{2}C(\\Delta V)^2 = \\frac{Q^2}{2C} = ${derived.energyNJ.toFixed(2)}\\text{ nJ}`}
            />
          </div>
        </div>
      }
    />
  );
}
