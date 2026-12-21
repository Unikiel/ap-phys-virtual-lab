import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeBuoyancyDerived,
  createInitialBuoyancyState,
  DEFAULT_BUOYANCY_PARAMS,
  P_ATM_KPA,
  stepBuoyancyTank,
  type BuoyancyTankParams,
  type BuoyancyTankState,
} from '../physics/unit8/buoyancyTank';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { BuoyancyTankScene } from '../scenes/unit8/BuoyancyTankScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface BuoySample {
  t: number;
  subPct: number;
  fb: number;
}

const FIXED_DT = 1 / 240;

const FLUID_PRESETS = [
  { label: 'Oil (800)', rho: 800 },
  { label: 'Water (1000)', rho: 1000 },
  { label: 'Seawater (1025)', rho: 1025 },
  { label: 'Glycerin (1260)', rho: 1260 },
  { label: 'Heavy (2000)', rho: 2000 },
];

export function Unit8BuoyancyLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-8-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<BuoyancyTankParams>(DEFAULT_BUOYANCY_PARAMS);
  const [simState, setSimState] = useState<BuoyancyTankState>(() =>
    createInitialBuoyancyState(DEFAULT_BUOYANCY_PARAMS),
  );
  const [samples, setSamples] = useState<BuoySample[]>([]);
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-8-1');
  }, [markLabInProgress]);

  const handleReset = useCallback((override?: BuoyancyTankParams) => {
    const p = override ?? paramsRef.current;
    const fresh = createInitialBuoyancyState(p);
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof BuoyancyTankParams>(key: K, value: BuoyancyTankParams[K]) => {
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
        curr = stepBuoyancyTank(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeBuoyancyDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-359),
          { t: curr.t, subPct: d.submergedFraction * 100, fb: d.buoyantForce },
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
    for (let i = 0; i < 4; i++) curr = stepBuoyancyTank(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    const d = computeBuoyancyDerived(curr, p);
    setSamples((prev) => [
      ...prev.slice(-359),
      { t: curr.t, subPct: d.submergedFraction * 100, fb: d.buoyantForce },
    ]);
  };

  const derived = useMemo(() => computeBuoyancyDerived(simState, params), [simState, params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-8-2', label: 'Switch to Lab 8.2 (Bernoulli & Torricelli)' }}
      onSwitchLab={onSwitchLab}
      activeMode="buoyancy-tank"
      onModeChange={() => {}}
      driftIsWarning={derived.isSinking}
      driftBadge={
        derived.isSinking ? (
          <span>
            Sinks (<MathFormula latex="\rho_{\text{obj}} > \rho_f" />) · <MathFormula latex="F_b > 0" />
          </span>
        ) : (
          <span>
            Floats (<MathFormula latex={`\\frac{V_{\\text{sub}}}{V} = ${(derived.equilibriumFraction * 100).toFixed(0)}\\%`} />)
          </span>
        )
      }
      cameraPosition={[0.5, 2.3, 5.8]}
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
        const merged = { ...DEFAULT_BUOYANCY_PARAMS, ...(loaded as Partial<BuoyancyTankParams>) };
        setParams(merged);
        handleReset(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <span className="text-[var(--text-muted)]">Submerged:</span>
            <span className="font-mono-num font-semibold text-cyan-400">
              {(derived.submergedFraction * 100).toFixed(1)}%
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="P_{\text{gauge}} =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {derived.pressureGaugeKPa.toFixed(2)} kPa
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="P_{\text{abs}} =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {derived.pressureAbsKPa.toFixed(2)} kPa
            </span>
          </span>
        </>
      }
      sceneContent={
        <BuoyancyTankScene
          params={params}
          state={simState}
          derived={derived}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <>
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                Fluid &amp; Block Density Parameters
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <div className="flex flex-wrap gap-1">
              {FLUID_PRESETS.map((fp) => (
                <button
                  key={fp.label}
                  type="button"
                  onClick={() => updateParam('fluidDensity', fp.rho)}
                  className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                    params.fluidDensity === fp.rho
                      ? 'bg-sky-500 font-semibold text-slate-950'
                      : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {fp.label}
                </button>
              ))}
            </div>

            <ParamControl
              id="u8-rhof"
              label="Fluid Density"
              symbolLatex="\rho_f"
              value={params.fluidDensity}
              min={600}
              max={2500}
              step={25}
              unit="kg/m³"
              unitLatex="\text{kg/m}^3"
              cedTag="8.1.A"
              onChange={(v) => updateParam('fluidDensity', v)}
            />
            <ParamControl
              id="u8-rhoobj"
              label="Block Density"
              symbolLatex="\rho_{\text{obj}}"
              value={params.objectDensity}
              min={200}
              max={3000}
              step={25}
              unit="kg/m³"
              unitLatex="\text{kg/m}^3"
              cedTag="8.3.A"
              onChange={(v) => updateParam('objectDensity', v)}
            />
            <ParamControl
              id="u8-vol"
              label="Block Volume"
              symbolLatex="V"
              value={params.blockVolume}
              min={0.06}
              max={0.36}
              step={0.02}
              unit="m³"
              unitLatex="\text{m}^3"
              cedTag="8.3.A"
              onChange={(v) => updateParam('blockVolume', v)}
            />
            <ParamControl
              id="u8-depth"
              label="Pressure Probe Depth"
              symbolLatex="h"
              value={params.probeDepth}
              min={0}
              max={2.4}
              step={0.05}
              unit="m"
              cedTag="8.2.B"
              onChange={(v) => updateParam('probeDepth', v)}
            />
          </div>

          <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Fluid Viscous Damping (Realistic Settling)</span>
              <input
                type="checkbox"
                checked={params.fluidDragEnabled}
                onChange={(e) => updateParam('fluidDragEnabled', e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
          </div>
        </>
      }
      graphsTab={
        <>
          <LiveCanvasGraph
            title="Submerged Volume Percentage vs. Time"
            xLabel="Time t (s)"
            yLabel="Submerged (%)"
            traces={[
              {
                label: 'Sub %',
                latex: 'V_{\\text{sub}}/V',
                color: '#22D3EE',
                unit: '%',
                values: samples.map((s) => ({ x: s.t, y: s.subPct })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Buoyant Force vs. Time"
            xLabel="Time t (s)"
            yLabel="Buoyant Force (N)"
            traces={[
              {
                label: 'F_b',
                latex: 'F_b(t)',
                color: '#34D399',
                unit: 'N',
                values: samples.map((s) => ({ x: s.t, y: s.fb })),
              },
            ]}
          />
        </>
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              Topic 8.3 · Archimedes’ Principle &amp; Buoyant Force
            </div>
            <MathFormula
              displayMode
              latex={`F_b = \\rho_f V_{\\text{sub}} g = (${params.fluidDensity})(${derived.displacedVolume.toFixed(3)})(${params.gravity.toFixed(2)}) = ${derived.buoyantForce.toFixed(1)}\\text{ N}`}
            />
            <MathFormula
              displayMode
              latex={`mg = ${derived.weight.toFixed(1)}\\text{ N}, \\quad F_n = ${derived.normalForce.toFixed(1)}\\text{ N}`}
            />
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-amber-400">
              Topic 8.2 · Hydrostatic Pressure at Probe Depth h
            </div>
            <MathFormula
              displayMode
              latex={`P_{\\text{gauge}} = \\rho_f g h = ${derived.pressureGaugeKPa.toFixed(2)}\\text{ kPa}`}
            />
            <MathFormula
              displayMode
              latex={`P_{\\text{abs}} = P_0 + \\rho_f g h = ${P_ATM_KPA.toFixed(1)} + ${derived.pressureGaugeKPa.toFixed(2)} = ${derived.pressureAbsKPa.toFixed(2)}\\text{ kPa}`}
            />
          </div>
        </div>
      }
    />
  );
}
