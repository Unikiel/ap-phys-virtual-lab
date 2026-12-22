import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeOhmBatteryDerived,
  DEFAULT_OHM_BATTERY_PARAMS,
  WIRE_MATERIALS,
  type OhmBatteryParams,
  type WireMaterialId,
} from '../physics/unit11/ohmBattery';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { OhmBatteryScene } from '../scenes/unit11/OhmBatteryScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

export function Unit11OhmBatteryLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-11-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<OhmBatteryParams>(DEFAULT_OHM_BATTERY_PARAMS);
  const [phase, setPhase] = useState(0);
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);

  const derived = useMemo(() => computeOhmBatteryDerived(params), [params]);
  const currentRef = useRef(derived.currentA);
  currentRef.current = derived.currentA;

  useEffect(() => {
    markLabInProgress('lab-11-1');
  }, [markLabInProgress]);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;
      setPhase((p) => (p + dt * Math.min(1.2, currentRef.current * 0.09)) % 1);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const updateParam = useCallback(
    <K extends keyof OhmBatteryParams>(key: K, value: OhmBatteryParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  // Terminal voltage droop curve V_term(I) = E - I*r
  const droopCurve = useMemo(() => {
    const iShort = params.internalROhm > 0.05 ? params.emfV / params.internalROhm : 10;
    const iMax = Math.min(12, Math.max(4, iShort));
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 30; i++) {
      const cur = (i / 30) * iMax;
      pts.push({ x: cur, y: Math.max(0, params.emfV - cur * params.internalROhm) });
    }
    return pts;
  }, [params.emfV, params.internalROhm]);

  const droopXRange = useMemo<[number, number]>(
    () => [0, Math.max(4, droopCurve[droopCurve.length - 1]?.x ?? 10)],
    [droopCurve],
  );

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-11-2', label: 'Next: Lab 11.2 (Kirchhoff DC Network)' }}
      onSwitchLab={onSwitchLab}
      activeMode="real-battery"
      onModeChange={() => {}}
      driftBadge={
        <span className="flex items-center gap-1">
          <span>Efficiency:</span>
          <span className="font-mono-num">{derived.efficiencyPct.toFixed(1)}%</span>
        </span>
      }
      cameraPosition={[0.4, 3.6, 5.2]}
      cameraTarget={[0, 0.45, 0]}
      cameraDistance={5.8}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={() => setPhase((p) => (p + 0.04) % 1)}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => setParams(DEFAULT_OHM_BATTERY_PARAMS)}
      showVectors={true}
      onToggleVectors={() => {}}
      showVectorLabels={true}
      onToggleVectorLabels={() => {}}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams({ ...DEFAULT_OHM_BATTERY_PARAMS, ...(loaded as Partial<OhmBatteryParams>) })
      }
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="R =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {derived.loadROhm.toFixed(2)} Ω
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="I =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {derived.currentA.toFixed(2)} A
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="\Delta V_{\text{term}} =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {derived.terminalVoltageV.toFixed(2)} V
            </span>
          </span>
        </>
      }
      sceneContent={<OhmBatteryScene params={params} derived={derived} phase={phase} />}
      controlsTab={
        <>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <EnergyBarChart
              title="Live Power Breakdown"
              unitLabel="Watts (W)"
              maxScale={Math.max(
                20,
                (params.emfV * params.emfV) / Math.max(params.internalROhm, 0.5),
              )}
              bars={[
                { label: 'P_load', latex: 'P_R', value: derived.loadPowerW, color: '#38BDF8' },
                { label: 'P_int', latex: 'P_r', value: derived.internalPowerW, color: '#FB7185' },
                { label: 'P_tot', latex: 'P_{\\text{emf}}', value: derived.totalPowerW, color: '#E2E8F0' },
              ]}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                Battery &amp; Wire Resistivity Controls
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(WIRE_MATERIALS) as WireMaterialId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateParam('material', id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                    params.material === id
                      ? 'bg-amber-400 font-semibold text-slate-950'
                      : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {WIRE_MATERIALS[id].label}
                </button>
              ))}
            </div>

            <ParamControl
              id="u11-emf"
              label="Battery EMF"
              symbolLatex="\mathcal{E}"
              value={params.emfV}
              min={3}
              max={24}
              step={0.5}
              unit="V"
              cedTag="11.2.A"
              onChange={(v) => updateParam('emfV', v)}
            />
            <ParamControl
              id="u11-r"
              label="Internal Resistance"
              symbolLatex="r"
              value={params.internalROhm}
              min={0}
              max={5}
              step={0.1}
              unit="Ω"
              unitLatex="\Omega"
              cedTag="11.2.A"
              onChange={(v) => updateParam('internalROhm', v)}
            />
            <ParamControl
              id="u11-len"
              label="Wire Length"
              symbolLatex="\ell"
              value={params.wireLengthM}
              min={0.5}
              max={4.0}
              step={0.1}
              unit="m"
              cedTag="11.3.B"
              onChange={(v) => updateParam('wireLengthM', v)}
            />
            <ParamControl
              id="u11-area"
              label="Wire Cross-Section"
              symbolLatex="A"
              value={params.wireAreaMm2}
              min={0.2}
              max={2.0}
              step={0.05}
              unit="mm²"
              unitLatex="\text{mm}^2"
              cedTag="11.3.B"
              onChange={(v) => updateParam('wireAreaMm2', v)}
            />
          </div>
        </>
      }
      graphsTab={
        <LiveCanvasGraph
          title="Real Battery Terminal Voltage Droop ΔV(I)"
          xLabel="Current I (A)"
          yLabel="Terminal Voltage (V)"
          xRange={droopXRange}
          traces={[
            {
              label: 'V_term',
              latex: '\\Delta V_{\\text{term}}(I)',
              color: '#34D399',
              unit: 'V',
              values: droopCurve,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-amber-400">
              Topic 11.2 &amp; 11.3 · Resistivity &amp; Terminal Voltage
            </div>
            <MathFormula
              displayMode
              latex={`R = \\frac{\\rho\\ell}{A} = ${derived.loadROhm.toFixed(2)}\\,\\Omega, \\quad I = \\frac{\\mathcal{E}}{R + r} = ${derived.currentA.toFixed(2)}\\text{ A}`}
            />
            <MathFormula
              displayMode
              latex={`\\Delta V_{\\text{term}} = \\mathcal{E} - Ir = ${params.emfV.toFixed(1)} - (${derived.currentA.toFixed(2)})(${params.internalROhm.toFixed(1)}) = ${derived.terminalVoltageV.toFixed(2)}\\text{ V}`}
            />
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              Topic 11.4 · Electric Power Dissipation
            </div>
            <MathFormula
              displayMode
              latex={`P_R = I^2 R = ${derived.loadPowerW.toFixed(2)}\\text{ W}, \\quad P_r = I^2 r = ${derived.internalPowerW.toFixed(2)}\\text{ W}`}
            />
          </div>
        </div>
      }
    />
  );
}
