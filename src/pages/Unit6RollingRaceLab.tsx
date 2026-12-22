import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BODY_LABELS,
  computeRollingRaceDerived,
  createInitialRollingRaceState,
  DEFAULT_ROLLING_RACE_PARAMS,
  RAMP_LENGTH,
  stepRollingRace,
  type RollingBodyId,
  type RollingRaceParams,
  type RollingRaceState,
} from '../physics/unit6/rollingRace';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { RollingRaceScene } from '../scenes/unit6/RollingRaceScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface RaceSample {
  t: number;
  vSphere: number;
  vCylinder: number;
  vHoop: number;
}

const FIXED_DT = 1 / 240;

export function Unit6RollingRaceLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-6-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<RollingRaceParams>(DEFAULT_ROLLING_RACE_PARAMS);
  const [simState, setSimState] = useState<RollingRaceState>(() => createInitialRollingRaceState());
  const [samples, setSamples] = useState<RaceSample[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-6-1');
  }, [markLabInProgress]);

  const handleReset = useCallback(() => {
    const fresh = createInitialRollingRaceState();
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof RollingRaceParams>(key: K, value: RollingRaceParams[K]) => {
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
        curr = stepRollingRace(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        setSamples((prev) => [
          ...prev.slice(-359),
          {
            t: curr.t,
            vSphere: curr.sphere.v,
            vCylinder: curr.cylinder.v,
            vHoop: curr.hoop.v,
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
    const p = paramsRef.current;
    for (let i = 0; i < 4; i++) curr = stepRollingRace(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    setSamples((prev) => [
      ...prev.slice(-359),
      { t: curr.t, vSphere: curr.sphere.v, vCylinder: curr.cylinder.v, vHoop: curr.hoop.v },
    ]);
  };

  const derived = useMemo(() => computeRollingRaceDerived(simState, params), [simState, params]);
  const insp = derived.inspected;
  const inspBodyState = simState[params.inspectedBody];
  const inspOnRamp = inspBodyState.s < RAMP_LENGTH;

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-6-2', label: 'Switch to Lab 6.2 (Angular Momentum)' }}
      onSwitchLab={onSwitchLab}
      activeMode="rolling-race"
      onModeChange={() => {}}
      driftIsWarning={params.rollingResistanceEnabled}
      driftBadge={
        params.rollingResistanceEnabled ? (
          <span>Rolling Resistance Active (<MathFormula latex="E_{\text{th}} > 0" />)</span>
        ) : (
          <span className="flex items-center gap-1">
            <span>Energy Drift:</span>
            <span className="font-mono-num">{insp.energyDriftPercent.toFixed(3)}%</span>
          </span>
        )
      }
      cameraPosition={[0.4, 3.6, 8.2]}
      cameraTarget={[0.0, 1.0, 0]}
      cameraDistance={8.4}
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
        setParams({ ...DEFAULT_ROLLING_RACE_PARAMS, ...(loaded as Partial<RollingRaceParams>) });
        handleReset();
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <span className="text-[var(--text-muted)]">Sphere:</span>
            <span className="font-mono-num font-semibold text-sky-400">
              {simState.sphere.v.toFixed(2)} m/s
            </span>
          </span>
          <span className="flex items-center gap-1">
            <span className="text-[var(--text-muted)]">Cylinder:</span>
            <span className="font-mono-num font-semibold text-amber-300">
              {simState.cylinder.v.toFixed(2)} m/s
            </span>
          </span>
          <span className="flex items-center gap-1">
            <span className="text-[var(--text-muted)]">Hoop:</span>
            <span className="font-mono-num font-semibold text-emerald-400">
              {simState.hoop.v.toFixed(2)} m/s
            </span>
          </span>
        </>
      }
      sceneContent={
        <RollingRaceScene
          params={params}
          state={simState}
          derived={derived}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <>
          {/* Inspected Body Selector + Live Energy Bar Chart */}
          <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display min-w-0 truncate text-xs font-bold leading-5 text-[var(--text-primary)]">
                Inspected Body (Vectors &amp; Energy)
              </span>
              <span className="font-mono-num shrink-0 whitespace-nowrap text-[10px] leading-5 text-emerald-400">
                {(insp.rotationalFraction * 100).toFixed(1)}% rot
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['sphere', 'cylinder', 'hoop'] as RollingBodyId[]).map((bid) => (
                <button
                  key={bid}
                  type="button"
                  onClick={() => updateParam('inspectedBody', bid)}
                  className={`rounded-lg px-2 py-1.5 text-[11px] font-medium capitalize transition-colors ${
                    params.inspectedBody === bid
                      ? 'bg-sky-500 font-semibold text-slate-950'
                      : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {bid}
                </button>
              ))}
            </div>
            <EnergyBarChart
              maxScale={Math.max(10, insp.eInitial * 1.05)}
              bars={[
                { label: 'K_trans', latex: 'K_{\\text{trans}}', value: insp.kTrans, color: '#38BDF8' },
                { label: 'K_rot', latex: 'K_{\\text{rot}}', value: insp.kRot, color: '#FACC15' },
                { label: 'Ug', latex: 'U_g', value: insp.uGrav, color: '#C084FC' },
                ...(params.rollingResistanceEnabled || insp.eThermal > 0.01
                  ? [{ label: 'Eth', latex: 'E_{\\text{th}}', value: insp.eThermal, color: '#FB7185' }]
                  : []),
                { label: 'Etot', latex: 'E_{\\text{tot}}', value: insp.eTotal, color: '#E2E8F0' },
              ]}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                Ramp &amp; Rolling Parameters
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="u6-ang"
              label="Incline Angle"
              symbolLatex="\theta"
              value={params.inclineDeg}
              min={8}
              max={38}
              step={1}
              unit="deg"
              unitLatex="^\circ"
              cedTag="6.5.A"
              onChange={(v) => updateParam('inclineDeg', v)}
            />
            <ParamControl
              id="u6-mass"
              label="Body Mass (All 3)"
              symbolLatex="M"
              value={params.mass}
              min={0.5}
              max={8}
              step={0.25}
              unit="kg"
              cedTag="6.1.A"
              onChange={(v) => updateParam('mass', v)}
            />
            <ParamControl
              id="u6-rad"
              label="Body Radius (All 3)"
              symbolLatex="R"
              value={params.radius}
              min={0.18}
              max={0.42}
              step={0.02}
              unit="m"
              cedTag="6.5.A"
              onChange={(v) => updateParam('radius', v)}
            />
            <ParamControl
              id="u6-g"
              label="Gravitational Field"
              symbolLatex="g"
              value={params.gravity}
              min={1.6}
              max={15}
              step={0.1}
              unit="m/s²"
              unitLatex="\text{m/s}^2"
              cedTag="6.5.A"
              onChange={(v) => updateParam('gravity', v)}
            />
          </div>

          <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                Rolling Resistance (<MathFormula latex="\mu_r" />)
              </span>
              <input
                type="checkbox"
                checked={params.rollingResistanceEnabled}
                onChange={(e) => updateParam('rollingResistanceEnabled', e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
            {params.rollingResistanceEnabled && (
              <ParamControl
                id="u6-mur"
                label="Rolling Resistance Coeff"
                symbolLatex="\mu_r"
                value={params.muRolling}
                min={0.01}
                max={0.12}
                step={0.01}
                unit="—"
                cedTag="6.2.A"
                onChange={(v) => updateParam('muRolling', v)}
              />
            )}
          </div>
        </>
      }
      graphsTab={
        <LiveCanvasGraph
          title="Center-of-Mass Speeds: Sphere vs. Cylinder vs. Hoop"
          xLabel="Time t (s)"
          yLabel="Speed v (m/s)"
          traces={[
            {
              label: 'Sphere',
              latex: 'v_{\\text{sphere}}',
              color: '#38BDF8',
              unit: 'm/s',
              values: samples.map((s) => ({ x: s.t, y: s.vSphere })),
            },
            {
              label: 'Cylinder',
              latex: 'v_{\\text{cyl}}',
              color: '#FACC15',
              unit: 'm/s',
              values: samples.map((s) => ({ x: s.t, y: s.vCylinder })),
            },
            {
              label: 'Hoop',
              latex: 'v_{\\text{hoop}}',
              color: '#34D399',
              unit: 'm/s',
              values: samples.map((s) => ({ x: s.t, y: s.vHoop })),
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              Topic 6.5 · Rolling Without Slipping ({BODY_LABELS[params.inspectedBody]})
            </div>
            <MathFormula
              displayMode
              latex={
                inspOnRamp
                  ? params.rollingResistanceEnabled
                    ? `a = \\frac{g(\\sin\\theta - \\mu_r\\cos\\theta)}{1 + c} = ${insp.accel.toFixed(2)}\\text{ m/s}^2, \\quad v = R\\omega`
                    : `a = \\frac{g\\sin\\theta}{1 + c} = ${insp.accel.toFixed(2)}\\text{ m/s}^2, \\quad v = R\\omega`
                  : params.rollingResistanceEnabled && inspBodyState.v > 1e-4
                    ? `a = -\\frac{\\mu_r g}{1 + c} = ${insp.accel.toFixed(2)}\\text{ m/s}^2 \\text{ (flat runout)}, \\quad v = R\\omega`
                    : `a = 0 = ${insp.accel.toFixed(2)}\\text{ m/s}^2 \\text{ (flat runout)}, \\quad v = R\\omega`
              }
            />
            <MathFormula
              displayMode
              latex={`f_s = cMa = ${insp.staticFriction.toFixed(2)}\\text{ N}`}
            />
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-amber-400">
              Topic 6.1 · Rotational &amp; Translational Energy Split
            </div>
            <MathFormula
              displayMode
              latex={`K_{\\text{trans}} = \\frac{1}{2}Mv^2 = ${insp.kTrans.toFixed(2)}\\text{ J}, \\quad K_{\\text{rot}} = \\frac{1}{2}I\\omega^2 = ${insp.kRot.toFixed(2)}\\text{ J}`}
            />
            <MathFormula
              displayMode
              latex={`\\frac{K_{\\text{rot}}}{K_{\\text{trans}} + K_{\\text{rot}}} = \\frac{c}{1+c} = ${(insp.rotationalFraction * 100).toFixed(1)}\\%`}
            />
          </div>
        </div>
      }
    />
  );
}
