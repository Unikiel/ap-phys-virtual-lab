import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeBernoulliDerived,
  createInitialBernoulliState,
  DEFAULT_BERNOULLI_PARAMS,
  stepBernoulliFlow,
  VAPOR_PRESSURE_KPA,
  VENTURI_HALF_LEN,
  type BernoulliFlowParams,
  type BernoulliFlowState,
  type BernoulliMode,
} from '../physics/unit8/bernoulliFlow';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { BernoulliFlowScene } from '../scenes/unit8/BernoulliFlowScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

const FIXED_DT = 1 / 120;
const VENTURI_X_RANGE: [number, number] = [-VENTURI_HALF_LEN, VENTURI_HALF_LEN];

export function Unit8BernoulliLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-8-2')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<BernoulliFlowParams>(DEFAULT_BERNOULLI_PARAMS);
  const [simState, setSimState] = useState<BernoulliFlowState>(() => createInitialBernoulliState());
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-8-2');
  }, [markLabInProgress]);

  const handleReset = useCallback(() => {
    const fresh = createInitialBernoulliState();
    stateRef.current = fresh;
    setSimState(fresh);
  }, []);

  const updateParam = useCallback(
    <K extends keyof BernoulliFlowParams>(key: K, value: BernoulliFlowParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        if (key === 'tankHeight' && next.spoutDepth > next.tankHeight - 0.25) {
          next.spoutDepth = Number((next.tankHeight - 0.25).toFixed(2));
        }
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
        curr = stepBernoulliFlow(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const handleStep = () => {
    setRunning(false);
    let curr = stateRef.current;
    for (let i = 0; i < 4; i++) curr = stepBernoulliFlow(curr, paramsRef.current, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
  };

  const derived = useMemo(() => computeBernoulliDerived(params), [params]);
  const isVenturi = params.mode === 'venturi';

  // Analytical spatial profiles for Live Graphs tab
  const venturiProfile = useMemo(() => {
    const pTrace: { x: number; y: number }[] = [];
    const vTrace: { x: number; y: number }[] = [];
    for (let i = 0; i <= 56; i++) {
      const x = -VENTURI_HALF_LEN + (i / 56) * (VENTURI_HALF_LEN * 2);
      const absX = Math.abs(x);
      const w = absX >= 1.65 ? 0 : 0.5 * (1 + Math.cos((Math.PI * absX) / 1.65));
      const area = params.inletArea + (params.throatArea - params.inletArea) * w;
      const v = derived.flowRateQ / area;
      const idealPKPa =
        params.inletPressureKPa +
        (0.5 * params.fluidDensity * (params.inletSpeed * params.inletSpeed - v * v)) / 1000;
      const pKPa = Math.max(VAPOR_PRESSURE_KPA, idealPKPa);
      pTrace.push({ x, y: pKPa });
      vTrace.push({ x, y: v });
    }
    return { pTrace, vTrace };
  }, [params, derived.flowRateQ]);

  const torricelliXRange = useMemo<[number, number]>(
    () => [0, params.tankHeight],
    [params.tankHeight],
  );

  const torricelliRangeCurve = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let i = 1; i <= 40; i++) {
      const h = (i / 41) * params.tankHeight;
      pts.push({ x: h, y: 2 * Math.sqrt(h * (params.tankHeight - h)) });
    }
    return pts;
  }, [params.tankHeight]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-8-1', label: 'Switch to Lab 8.1 (Buoyancy & Pressure)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(m) => updateParam('mode', m as BernoulliMode)}
      driftIsWarning={isVenturi && derived.cavitationRisk}
      driftBadge={
        isVenturi ? (
          derived.cavitationRisk ? (
            <span>Low Throat Pressure (Cavitation Limit)</span>
          ) : (
            <span className="flex items-center gap-1">
              <MathFormula latex="Q = A_1 v_1 =" />
              <span className="font-mono-num">{derived.flowRateQ.toFixed(2)} m³/s</span>
            </span>
          )
        ) : (
          <span className="flex items-center gap-1">
            <MathFormula latex="R_{\max} =" />
            <span className="font-mono-num">{derived.maxPossibleRange.toFixed(2)} m</span>
          </span>
        )
      }
      cameraPosition={isVenturi ? [0.2, 2.5, 6.4] : [0.2, 2.4, 6.8]}
      cameraTarget={isVenturi ? [0, 1.75, 0] : [0, 1.4, 0]}
      cameraDistance={isVenturi ? 6.6 : 7.0}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={handleStep}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={handleReset}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors((v) => !v)}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) => {
        setParams({ ...DEFAULT_BERNOULLI_PARAMS, ...(loaded as Partial<BernoulliFlowParams>) });
        handleReset();
      }}
      telemetryHud={
        isVenturi ? (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="v_1 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-cyan-400">
                {derived.v1.toFixed(2)} m/s
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="v_2 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.v2.toFixed(2)} m/s
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="P_1 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                {derived.p1KPa.toFixed(1)} kPa
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="P_2 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-rose-400">
                {derived.p2KPa.toFixed(1)} kPa
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="v_{\text{exit}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-cyan-400">
                {derived.effluxSpeed.toFixed(2)} m/s
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="t_{\text{fall}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.fallTime.toFixed(2)} s
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="R =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.jetRange.toFixed(2)} m
              </span>
            </span>
          </>
        )
      }
      sceneContent={
        <BernoulliFlowScene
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
              {isVenturi ? 'Venturi Tube Parameters' : 'Torricelli Tank Parameters'}
            </span>
            <span className="text-[10px] text-emerald-400">Live updates active</span>
          </div>

          {isVenturi ? (
            <>
              <ParamControl
                id="u8-a1"
                label="Inlet Cross-Section"
                symbolLatex="A_1"
                value={params.inletArea}
                min={0.25}
                max={0.75}
                step={0.05}
                unit="m²"
                unitLatex="\text{m}^2"
                cedTag="8.4.A"
                onChange={(v) => updateParam('inletArea', v)}
              />
              <ParamControl
                id="u8-a2"
                label="Throat Cross-Section"
                symbolLatex="A_2"
                value={params.throatArea}
                min={0.14}
                max={0.7}
                step={0.02}
                unit="m²"
                unitLatex="\text{m}^2"
                cedTag="8.4.A"
                onChange={(v) => updateParam('throatArea', v)}
              />
              <ParamControl
                id="u8-v1"
                label="Inlet Speed"
                symbolLatex="v_1"
                value={params.inletSpeed}
                min={0.6}
                max={3.4}
                step={0.1}
                unit="m/s"
                unitLatex="\text{m/s}"
                cedTag="8.4.A"
                onChange={(v) => updateParam('inletSpeed', v)}
              />
              <ParamControl
                id="u8-p1"
                label="Inlet Static Pressure"
                symbolLatex="P_1"
                value={params.inletPressureKPa}
                min={112}
                max={155}
                step={1}
                unit="kPa"
                cedTag="8.4.B"
                onChange={(v) => updateParam('inletPressureKPa', v)}
              />
              <ParamControl
                id="u8-rho"
                label="Fluid Density"
                symbolLatex="\rho"
                value={params.fluidDensity}
                min={700}
                max={1400}
                step={25}
                unit="kg/m³"
                unitLatex="\text{kg/m}^3"
                cedTag="8.4.B"
                onChange={(v) => updateParam('fluidDensity', v)}
              />
            </>
          ) : (
            <>
              <ParamControl
                id="u8-H"
                label="Water Surface Height"
                symbolLatex="H"
                value={params.tankHeight}
                min={2.0}
                max={3.8}
                step={0.1}
                unit="m"
                cedTag="8.4.B"
                onChange={(v) => updateParam('tankHeight', v)}
              />
              <ParamControl
                id="u8-h"
                label="Spout Depth Below Surface"
                symbolLatex="h"
                value={Math.min(params.spoutDepth, params.tankHeight - 0.25)}
                min={0.25}
                max={Number((params.tankHeight - 0.25).toFixed(2))}
                step={0.05}
                unit="m"
                cedTag="8.4.B"
                onChange={(v) => updateParam('spoutDepth', v)}
              />
              <ParamControl
                id="u8-g"
                label="Gravitational Field"
                symbolLatex="g"
                value={params.gravity}
                min={1.6}
                max={15}
                step={0.1}
                unit="m/s²"
                unitLatex="\text{m/s}^2"
                cedTag="8.4.B"
                onChange={(v) => updateParam('gravity', v)}
              />
            </>
          )}
        </div>
      }
      graphsTab={
        isVenturi ? (
          <>
            <LiveCanvasGraph
              title="Static Pressure Profile P(x) Along Venturi Pipe"
              xLabel="Axial Position x (m)"
              yLabel="Pressure P (kPa)"
              xRange={VENTURI_X_RANGE}
              traces={[
                {
                  label: 'P(x)',
                  latex: 'P(x)',
                  color: '#38BDF8',
                  unit: 'kPa',
                  values: venturiProfile.pTrace,
                },
              ]}
            />
            <LiveCanvasGraph
              title="Flow Speed Profile v(x) Along Venturi Pipe"
              xLabel="Axial Position x (m)"
              yLabel="Speed v (m/s)"
              xRange={VENTURI_X_RANGE}
              traces={[
                {
                  label: 'v(x)',
                  latex: 'v(x)',
                  color: '#FACC15',
                  unit: 'm/s',
                  values: venturiProfile.vTrace,
                },
              ]}
            />
          </>
        ) : (
          <LiveCanvasGraph
            title="Horizontal Jet Range R(h) vs. Spout Depth h"
            xLabel="Spout Depth h (m)"
            yLabel="Landing Range R (m)"
            xRange={torricelliXRange}
            traces={[
              {
                label: 'R(h)',
                latex: 'R(h) = 2\\sqrt{h(H-h)}',
                color: '#34D399',
                unit: 'm',
                values: torricelliRangeCurve,
              },
            ]}
          />
        )
      }
      equationsTab={
        <div className="space-y-3">
          {isVenturi ? (
            <>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-sky-400">
                  Topic 8.4 · Continuity Equation
                </div>
                <MathFormula
                  displayMode
                  latex={`A_1 v_1 = A_2 v_2 = ${derived.flowRateQ.toFixed(2)}\\text{ m}^3/\\text{s}`}
                />
                <MathFormula
                  displayMode
                  latex={`v_2 = v_1\\frac{A_1}{A_2} = (${derived.v1.toFixed(2)})\\frac{${params.inletArea.toFixed(2)}}{${params.throatArea.toFixed(2)}} = ${derived.v2.toFixed(2)}\\text{ m/s}`}
                />
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-amber-400">
                  Topic 8.4 · Bernoulli’s Equation (Horizontal Pipe)
                </div>
                <MathFormula
                  displayMode
                  latex={`P_1 + \\frac{1}{2}\\rho v_1^2 = P_2 + \\frac{1}{2}\\rho v_2^2`}
                />
                <MathFormula
                  displayMode
                  latex={`\\Delta P = P_1 - P_2 = \\frac{1}{2}\\rho(v_2^2 - v_1^2) = ${derived.deltaPKPa.toFixed(2)}\\text{ kPa}`}
                />
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-1 text-[11px] font-semibold text-emerald-400">
                Topic 8.4 · Torricelli’s Theorem &amp; Projectile Range
              </div>
              <MathFormula
                displayMode
                latex={`v_{\\text{exit}} = \\sqrt{2gh} = \\sqrt{2(${params.gravity.toFixed(2)})(${params.spoutDepth.toFixed(2)})} = ${derived.effluxSpeed.toFixed(2)}\\text{ m/s}`}
              />
              <MathFormula
                displayMode
                latex={`R = v_{\\text{exit}}\\sqrt{\\frac{2(H - h)}{g}} = 2\\sqrt{h(H - h)} = ${derived.jetRange.toFixed(2)}\\text{ m}`}
              />
            </div>
          )}
        </div>
      }
    />
  );
}
