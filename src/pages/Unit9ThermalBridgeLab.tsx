import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeThermalBridgeDerived,
  createInitialThermalBridgeState,
  DEFAULT_THERMAL_BRIDGE_PARAMS,
  MATERIALS,
  stepThermalBridge,
  WATER_SPECIFIC_HEAT,
  type MaterialId,
  type ThermalBridgeMode,
  type ThermalBridgeParams,
  type ThermalBridgeState,
} from '../physics/unit9/thermalBridge';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { ThermalBridgeScene } from '../scenes/unit9/ThermalBridgeScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface ThermSample {
  t: number;
  tBlock: number;
  tWater: number;
  qKJ: number;
}

const FIXED_DT = 1 / 120;

export function Unit9ThermalBridgeLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-9-2')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<ThermalBridgeParams>(DEFAULT_THERMAL_BRIDGE_PARAMS);
  const [simState, setSimState] = useState<ThermalBridgeState>(() =>
    createInitialThermalBridgeState(DEFAULT_THERMAL_BRIDGE_PARAMS),
  );
  const [samples, setSamples] = useState<ThermSample[]>([]);
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-9-2');
  }, [markLabInProgress]);

  const handleReset = useCallback((override?: ThermalBridgeParams) => {
    const p = override ?? paramsRef.current;
    const fresh = createInitialThermalBridgeState(p);
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
  }, []);

  const updateParam = useCallback(
    <K extends keyof ThermalBridgeParams>(key: K, value: ThermalBridgeParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (
          key === 'mode' ||
          key === 'blockInitTempC' ||
          key === 'waterInitTempC' ||
          key === 'blockMassKg' ||
          key === 'waterMassKg' ||
          (next.mode === 'calorimetry' && key === 'material')
        ) {
          handleReset(next);
        }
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
        curr = stepThermalBridge(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        setSamples((prev) => [
          ...prev.slice(-299),
          {
            t: curr.t,
            tBlock: curr.tempBlockC,
            tWater: curr.tempWaterC,
            qKJ: curr.heatTransferredJ / 1000,
          },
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
    for (let i = 0; i < 4; i++) curr = stepThermalBridge(curr, paramsRef.current, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
  };

  const derived = useMemo(
    () => computeThermalBridgeDerived(simState, params),
    [simState, params],
  );
  const isConduction = params.mode === 'conduction';

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-9-3', label: 'Next: Lab 9.3 (Entropy Chamber)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(m) => updateParam('mode', m as ThermalBridgeMode)}
      driftBadge={
        isConduction ? (
          <span className="flex items-center gap-1">
            <MathFormula latex="\frac{Q}{\Delta t} =" />
            <span className="font-mono-num">{derived.heatRateW.toFixed(1)} W</span>
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <MathFormula latex="T_f =" />
            <span className="font-mono-num">{derived.equilibriumTempC.toFixed(1)} °C</span>
          </span>
        )
      }
      cameraPosition={isConduction ? [0.2, 2.3, 5.6] : [1.8, 2.5, 4.8]}
      cameraTarget={[0, 1.15, 0]}
      cameraDistance={isConduction ? 5.8 : 5.2}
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
          ...DEFAULT_THERMAL_BRIDGE_PARAMS,
          ...(loaded as Partial<ThermalBridgeParams>),
        };
        setParams(merged);
        handleReset(merged);
      }}
      telemetryHud={
        isConduction ? (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="k =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.materialSpec.k} W/(m·K)
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="\frac{Q}{\Delta t} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                {derived.heatRateW.toFixed(1)} W
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="Q_{\text{tot}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {(simState.heatTransferredJ / 1000).toFixed(2)} kJ
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="T_{\text{block}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-rose-400">
                {simState.tempBlockC.toFixed(1)} °C
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="T_{\text{water}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-cyan-400">
                {simState.tempWaterC.toFixed(1)} °C
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="T_f =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.equilibriumTempC.toFixed(1)} °C
              </span>
            </span>
          </>
        )
      }
      sceneContent={
        <ThermalBridgeScene
          params={params}
          state={simState}
          derived={derived}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-bold text-[var(--text-primary)]">
              {isConduction ? 'Thermal Conduction Parameters' : 'Calorimetry Mixing Parameters'}
            </span>
            <span className="text-[10px] text-emerald-400">Live updates active</span>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {(Object.keys(MATERIALS) as MaterialId[]).map((matId) => (
              <button
                key={matId}
                type="button"
                onClick={() => updateParam('material', matId)}
                className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                  params.material === matId
                    ? 'bg-amber-400 font-semibold text-slate-950'
                    : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {MATERIALS[matId].label}
              </button>
            ))}
          </div>

          {isConduction ? (
            <>
              <ParamControl
                id="u9-th"
                label="Hot Reservoir Temp"
                symbolLatex="T_H"
                value={params.tempHotC}
                min={40}
                max={180}
                step={5}
                unit="°C"
                cedTag="9.5.B"
                onChange={(v) => updateParam('tempHotC', v)}
              />
              <ParamControl
                id="u9-tc"
                label="Cold Reservoir Temp"
                symbolLatex="T_C"
                value={params.tempColdC}
                min={0}
                max={35}
                step={5}
                unit="°C"
                cedTag="9.5.B"
                onChange={(v) => updateParam('tempColdC', v)}
              />
              <ParamControl
                id="u9-len"
                label="Rod Length"
                symbolLatex="L"
                value={params.rodLength}
                min={0.4}
                max={2.4}
                step={0.1}
                unit="m"
                cedTag="9.5.B"
                onChange={(v) => updateParam('rodLength', v)}
              />
              <ParamControl
                id="u9-area"
                label="Cross-Section Area"
                symbolLatex="A"
                value={params.rodAreaCm2}
                min={4}
                max={40}
                step={2}
                unit="cm²"
                unitLatex="\text{cm}^2"
                cedTag="9.5.B"
                onChange={(v) => updateParam('rodAreaCm2', v)}
              />
            </>
          ) : (
            <>
              <ParamControl
                id="u9-m1"
                label="Metal Block Mass"
                symbolLatex="m_1"
                value={params.blockMassKg}
                min={0.2}
                max={3.0}
                step={0.1}
                unit="kg"
                cedTag="9.5.A"
                onChange={(v) => updateParam('blockMassKg', v)}
              />
              <ParamControl
                id="u9-t1"
                label="Block Initial Temp"
                symbolLatex="T_1"
                value={params.blockInitTempC}
                min={50}
                max={160}
                step={5}
                unit="°C"
                cedTag="9.5.A"
                onChange={(v) => updateParam('blockInitTempC', v)}
              />
              <ParamControl
                id="u9-m2"
                label="Water Mass"
                symbolLatex="m_2"
                value={params.waterMassKg}
                min={0.5}
                max={3.0}
                step={0.1}
                unit="kg"
                cedTag="9.5.A"
                onChange={(v) => updateParam('waterMassKg', v)}
              />
              <ParamControl
                id="u9-t2"
                label="Water Initial Temp"
                symbolLatex="T_2"
                value={params.waterInitTempC}
                min={5}
                max={35}
                step={1}
                unit="°C"
                cedTag="9.3.A"
                onChange={(v) => updateParam('waterInitTempC', v)}
              />
            </>
          )}
        </div>
      }
      graphsTab={
        isConduction ? (
          <LiveCanvasGraph
            title="Cumulative Thermal Energy Conducted Q(t)"
            xLabel="Time t (s)"
            yLabel="Heat Q (kJ)"
            traces={[
              {
                label: 'Q',
                latex: 'Q(t)',
                color: '#FACC15',
                unit: 'kJ',
                values: samples.map((s) => ({ x: s.t, y: s.qKJ })),
              },
            ]}
          />
        ) : (
          <LiveCanvasGraph
            title="Block & Water Temperatures Approaching Equilibrium"
            xLabel="Time t (s)"
            yLabel="Temperature (°C)"
            traces={[
              {
                label: 'T_block',
                latex: 'T_{\\text{block}}(t)',
                color: '#FB7185',
                unit: '°C',
                values: samples.map((s) => ({ x: s.t, y: s.tBlock })),
              },
              {
                label: 'T_water',
                latex: 'T_{\\text{water}}(t)',
                color: '#22D3EE',
                unit: '°C',
                values: samples.map((s) => ({ x: s.t, y: s.tWater })),
              },
            ]}
          />
        )
      }
      equationsTab={
        <div className="space-y-3">
          {isConduction ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-1 text-[11px] font-semibold text-amber-400">
                Topic 9.5 · Fourier’s Law of Thermal Conduction
              </div>
              <MathFormula
                displayMode
                latex={`\\frac{Q}{\\Delta t} = \\frac{kA\\Delta T}{L} = \\frac{(${derived.materialSpec.k})(${(params.rodAreaCm2 * 1e-4).toFixed(4)})(${(params.tempHotC - params.tempColdC).toFixed(0)})}{${params.rodLength.toFixed(1)}} = ${derived.heatRateW.toFixed(1)}\\text{ W}`}
              />
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-1 text-[11px] font-semibold text-sky-400">
                Topic 9.3 &amp; 9.5 · Calorimetry Energy Conservation
              </div>
              <MathFormula
                displayMode
                latex={`m_1 c_1 (T_f - T_1) + m_2 c_2 (T_f - T_2) = 0`}
              />
              <MathFormula
                displayMode
                latex={`T_f = \\frac{(${params.blockMassKg.toFixed(1)})(${derived.materialSpec.c})(${params.blockInitTempC}) + (${params.waterMassKg.toFixed(1)})(${WATER_SPECIFIC_HEAT})(${params.waterInitTempC})}{${(params.blockMassKg * derived.materialSpec.c + params.waterMassKg * WATER_SPECIFIC_HEAT).toFixed(0)}} = ${derived.equilibriumTempC.toFixed(1)}^\\circ\\text{C}`}
              />
            </div>
          )}
        </div>
      }
    />
  );
}
