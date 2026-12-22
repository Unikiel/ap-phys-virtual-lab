import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeCircularGravityDerived,
  createInitialCircularGravityState,
  DEFAULT_CIRCULAR_GRAVITY_PARAMS,
  stepCircularGravity,
  type CircularGravityMode,
  type CircularGravityParams,
  type CircularGravityState,
} from '../physics/unit2/circularGravity';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { CircularGravityScene } from '../scenes/unit2/CircularGravityScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface OrbitSample {
  t: number;
  r: number;
  v: number;
  fg: number;
  fc: number;
  tension: number;
  bankFn: number;
  bankFric: number;
  x: number;
  z: number;
}

const FIXED_DT = 1 / 240;

export function Unit2CircularGravityLab({
  onSwitchLab,
  labId = 'lab-2-3',
  initialMode = 'vertical-loop',
  siblingLab = { id: 'lab-2-4', label: 'Switch to Lab 2.4 (Gravitation & Orbits)' },
}: {
  onSwitchLab: (labId: string) => void;
  labId?: string;
  initialMode?: CircularGravityMode;
  siblingLab?: { id: string; label: string };
}) {
  const lab = getLabById(labId)!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<CircularGravityParams>(() => ({
    ...DEFAULT_CIRCULAR_GRAVITY_PARAMS,
    mode: initialMode,
  }));
  const [simState, setSimState] = useState<CircularGravityState>(() =>
    createInitialCircularGravityState({ ...DEFAULT_CIRCULAR_GRAVITY_PARAMS, mode: initialMode }),
  );
  const [samples, setSamples] = useState<OrbitSample[]>([]);
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress(labId);
  }, [markLabInProgress, labId]);

  const resetWith = useCallback((next: CircularGravityParams) => {
    const fresh = createInitialCircularGravityState(next);
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
  }, []);

  const updateParam = useCallback(
    <K extends keyof CircularGravityParams>(key: K, value: CircularGravityParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (
          key === 'mode' ||
          key === 'orbitRadius0' ||
          key === 'launchSpeed' ||
          key === 'loopRadius' ||
          key === 'verticalV0' ||
          key === 'bankRadius' ||
          key === 'bankAngleDeg' ||
          key === 'bankSpeed' ||
          key === 'bankFrictionEnabled'
        ) {
          resetWith(next);
        }
        return next;
      });
    },
    [resetWith],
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
        curr = stepCircularGravity(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeCircularGravityDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-260),
          {
            t: curr.t,
            r: d.radius,
            v: d.speed,
            fg: d.gravForce,
            fc: d.centripetalForce,
            tension: d.tension,
            bankFn: d.bankNormalForce,
            bankFric: d.bankFrictionForce,
            x: curr.x,
            z: curr.z,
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
    for (let i = 0; i < 4; i++) curr = stepCircularGravity(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
  };

  const derived = useMemo(
    () => computeCircularGravityDerived(simState, params),
    [simState, params],
  );
  const isConical = params.mode === 'conical';
  const isVertical = params.mode === 'vertical-loop';
  const isBanked = params.mode === 'banked-curve';

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={siblingLab}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(m) => updateParam('mode', m as CircularGravityMode)}
      driftIsWarning={
        params.dragEnabled ||
        (isVertical && (simState.isSlack || simState.hadSlackJerk)) ||
        (isBanked && derived.bankSlipStatus !== 'holding')
      }
      driftBadge={
        isConical ? (
          <span className="flex items-center gap-1">
            <MathFormula latex="a_c = \frac{v^2}{r} =" />
            <span className="font-mono-num">{derived.centripetalAccel.toFixed(2)} m/s²</span>
          </span>
        ) : isVertical ? (
          simState.isSlack ? (
            <span>
              String Slack — Free Fall (<MathFormula latex="T = 0" />)
            </span>
          ) : simState.hadSlackJerk ? (
            <span className="font-mono-num">
              String-Snap Loss: {simState.eJerkLoss.toFixed(1)} J (RK4 Drift:{' '}
              {derived.energyDriftPercent.toFixed(3)}%)
            </span>
          ) : (
            <span className="font-mono-num">
              Loop Energy Drift: {derived.energyDriftPercent.toFixed(3)}%
            </span>
          )
        ) : isBanked ? (
          derived.bankSlipStatus === 'holding' ? (
            <span>
              Traction Holding (
              <MathFormula
                latex={`f_s = ${Math.abs(derived.bankFrictionForce).toFixed(1)}\\text{ N}`}
              />
              )
            </span>
          ) : derived.bankSlipStatus === 'sliding-up' ? (
            <span>
              Sliding Up-Bank (<MathFormula latex="v > v_{\max}" />)
            </span>
          ) : (
            <span>
              Sliding Down-Bank (<MathFormula latex="v < v_{\min}" />)
            </span>
          )
        ) : (
          <span className="font-mono-num">
            Orbital Energy Drift: {derived.energyDriftPercent.toFixed(3)}%
          </span>
        )
      }
      cameraPosition={
        isConical
          ? [-1.5, 4.2, 6.8]
          : isVertical
            ? [1.5, 2.5, 6.6]
            : isBanked
              ? [1.5, 4.8, 6.8]
              : [1.5, 6.6, 8.2]
      }
      cameraTarget={[1.5, isConical ? 2.1 : isVertical ? 2.25 : isBanked ? 0.9 : 1.2, 0]}
      cameraDistance={isConical ? 7.2 : isVertical ? 6.8 : isBanked ? 8.2 : 9.4}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={handleStep}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => resetWith(params)}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors((v) => !v)}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) => {
        const merged = {
          ...DEFAULT_CIRCULAR_GRAVITY_PARAMS,
          ...(loaded as Partial<CircularGravityParams>),
        };
        setParams(merged);
        resetWith(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula
              latex={isVertical || isBanked ? 'R =' : 'r ='}
              className="text-[var(--text-muted)]"
            />
            <span className="font-mono-num font-semibold text-violet-400">
              {derived.radius.toFixed(2)} m
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="v =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {derived.speed.toFixed(2)} m/s
            </span>
          </span>
          {isConical ? (
            <span className="flex items-center gap-1">
              <MathFormula latex="\theta =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {((derived.coneAngleRad * 180) / Math.PI).toFixed(1)}°
              </span>
            </span>
          ) : isVertical ? (
            <>
              <span className="flex items-center gap-1">
                <MathFormula latex="T =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-amber-300">
                  {derived.tension.toFixed(1)} N
                </span>
              </span>
              <span className="flex items-center gap-1">
                <MathFormula latex="v_{\min,\text{bot}} =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-emerald-400">
                  {derived.vMinBottom.toFixed(2)} m/s
                </span>
              </span>
            </>
          ) : isBanked ? (
            <>
              <span className="flex items-center gap-1">
                <MathFormula latex="v_{\text{ideal}} =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-emerald-400">
                  {derived.bankIdealSpeed.toFixed(2)} m/s
                </span>
              </span>
              <span className="flex items-center gap-1">
                <MathFormula latex="F_n =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-purple-300">
                  {derived.bankNormalForce.toFixed(1)} N
                </span>
              </span>
            </>
          ) : (
            <span className="flex items-center gap-1">
              <MathFormula latex="v_{\text{circ}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.circularSpeed.toFixed(2)} m/s
              </span>
            </span>
          )}
        </>
      }
      sceneContent={
        <CircularGravityScene
          params={params}
          state={simState}
          derived={derived}
          orbitTrail={samples}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <>
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                {isVertical
                  ? 'Vertical Circular Motion Controls'
                  : isBanked
                    ? 'Banked Curve Parameters'
                    : 'Real-Time Orbital / Circular Controls'}
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="cg-m"
              label="Body Mass"
              symbolLatex="m"
              value={params.mass}
              min={0.5}
              max={10}
              step={0.2}
              unit="kg"
              cedTag="2.9.A"
              onChange={(v) => updateParam('mass', v)}
            />

            {isConical ? (
              <>
                <ParamControl
                  id="cg-l"
                  label="Tether Length"
                  symbolLatex="L"
                  value={params.tetherLength}
                  min={0.8}
                  max={3.4}
                  step={0.1}
                  unit="m"
                  cedTag="2.9.A"
                  onChange={(v) => updateParam('tetherLength', v)}
                />
                <ParamControl
                  id="cg-w"
                  label="Angular Speed"
                  symbolLatex="\omega"
                  value={params.angularSpeed}
                  min={1.8}
                  max={7.5}
                  step={0.1}
                  unit="rad/s"
                  unitLatex="\text{rad/s}"
                  cedTag="2.9.A"
                  onChange={(v) => updateParam('angularSpeed', v)}
                />
                <ParamControl
                  id="cg-g"
                  label="Gravity"
                  symbolLatex="g"
                  value={params.gravity}
                  min={1.6}
                  max={15}
                  step={0.1}
                  unit="m/s²"
                  unitLatex="\text{m/s}^2"
                  onChange={(v) => updateParam('gravity', v)}
                />
              </>
            ) : isVertical ? (
              <>
                <ParamControl
                  id="cg-loop-r"
                  label="Vertical Circle Radius"
                  symbolLatex="R"
                  value={params.loopRadius}
                  min={0.8}
                  max={1.85}
                  step={0.05}
                  unit="m"
                  cedTag="2.9.A"
                  onChange={(v) => updateParam('loopRadius', v)}
                />
                <ParamControl
                  id="cg-loop-v0"
                  label="Bottom Launch Speed"
                  symbolLatex="v_{\text{bot}}"
                  value={params.verticalV0}
                  min={2.0}
                  max={14.0}
                  step={0.1}
                  unit="m/s"
                  unitLatex="\text{m/s}"
                  cedTag="2.9.A"
                  onChange={(v) => updateParam('verticalV0', v)}
                />
                <ParamControl
                  id="cg-loop-g"
                  label="Gravity"
                  symbolLatex="g"
                  value={params.gravity}
                  min={1.6}
                  max={15}
                  step={0.1}
                  unit="m/s²"
                  unitLatex="\text{m/s}^2"
                  onChange={(v) => updateParam('gravity', v)}
                />
                <button
                  type="button"
                  onClick={() =>
                    updateParam('verticalV0', Number((derived.vMinBottom + 0.05).toFixed(2)))
                  }
                  className="w-full rounded-lg border border-emerald-500/35 bg-emerald-500/10 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  Snap to Critical Loop Speed (
                  <MathFormula
                    latex={`\\sqrt{5gR} = ${derived.vMinBottom.toFixed(2)}\\text{ m/s}`}
                  />
                  )
                </button>
              </>
            ) : isBanked ? (
              <>
                <ParamControl
                  id="cg-bank-r"
                  label="Curve Radius"
                  symbolLatex="R"
                  value={params.bankRadius}
                  min={1.6}
                  max={3.6}
                  step={0.1}
                  unit="m"
                  cedTag="2.9.A"
                  onChange={(v) => updateParam('bankRadius', v)}
                />
                <ParamControl
                  id="cg-bank-ang"
                  label="Bank Angle"
                  symbolLatex="\theta"
                  value={params.bankAngleDeg}
                  min={5}
                  max={45}
                  step={1}
                  unit="deg"
                  unitLatex="^\circ"
                  cedTag="2.9.A"
                  onChange={(v) => updateParam('bankAngleDeg', v)}
                />
                <ParamControl
                  id="cg-bank-v"
                  label="Vehicle Speed"
                  symbolLatex="v"
                  value={params.bankSpeed}
                  min={0.5}
                  max={11.0}
                  step={0.05}
                  unit="m/s"
                  unitLatex="\text{m/s}"
                  cedTag="2.9.A"
                  onChange={(v) => updateParam('bankSpeed', v)}
                />
                <ParamControl
                  id="cg-bank-g"
                  label="Gravity"
                  symbolLatex="g"
                  value={params.gravity}
                  min={1.6}
                  max={15}
                  step={0.1}
                  unit="m/s²"
                  unitLatex="\text{m/s}^2"
                  onChange={(v) => updateParam('gravity', v)}
                />
                <button
                  type="button"
                  onClick={() =>
                    updateParam('bankSpeed', Number(derived.bankIdealSpeed.toFixed(2)))
                  }
                  className="w-full rounded-lg border border-emerald-500/35 bg-emerald-500/10 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  Snap to Ideal Frictionless Speed (
                  <MathFormula
                    latex={`\\sqrt{Rg\\tan\\theta} = ${derived.bankIdealSpeed.toFixed(2)}\\text{ m/s}`}
                  />
                  )
                </button>
              </>
            ) : (
              <>
                <ParamControl
                  id="cg-r0"
                  label="Initial Orbit Radius"
                  symbolLatex="r_0"
                  value={params.orbitRadius0}
                  min={1.8}
                  max={5.5}
                  step={0.1}
                  unit="m"
                  cedTag="2.6.A"
                  onChange={(v) => updateParam('orbitRadius0', v)}
                />
                <ParamControl
                  id="cg-v0"
                  label="Launch Speed"
                  symbolLatex="v_0"
                  value={params.launchSpeed}
                  min={1.5}
                  max={6.5}
                  step={0.05}
                  unit="m/s"
                  unitLatex="\text{m/s}"
                  cedTag="2.9.A"
                  onChange={(v) => updateParam('launchSpeed', v)}
                />
                <button
                  type="button"
                  onClick={() =>
                    updateParam('launchSpeed', Number(derived.circularSpeed.toFixed(2)))
                  }
                  className="w-full rounded-lg border border-emerald-500/35 bg-emerald-500/10 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  Snap to Exact Circular Speed (
                  <MathFormula
                    latex={`v_{\\text{circ}} = ${derived.circularSpeed.toFixed(2)}\\text{ m/s}`}
                  />
                  )
                </button>
              </>
            )}
          </div>

          {isBanked && (
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="font-display text-xs font-bold text-[var(--text-primary)]">
                Surface Friction &amp; Safe Speed Band
              </div>
              <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>
                  Static Road Friction (<MathFormula latex="\mu_s" />)
                </span>
                <input
                  type="checkbox"
                  checked={params.bankFrictionEnabled}
                  onChange={(e) => updateParam('bankFrictionEnabled', e.target.checked)}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
              {params.bankFrictionEnabled && (
                <>
                  <ParamControl
                    id="cg-bank-mu"
                    label="Static Friction Coefficient"
                    symbolLatex="\mu_s"
                    value={params.bankMuS}
                    min={0.05}
                    max={0.8}
                    step={0.02}
                    unit="—"
                    cedTag="2.7.B"
                    onChange={(v) => updateParam('bankMuS', v)}
                  />
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
                    Safe Speed Window:{' '}
                    <span className="font-mono-num font-semibold text-emerald-400">
                      {derived.bankMinSpeed.toFixed(2)} –{' '}
                      {derived.bankMaxSpeed !== null ? `${derived.bankMaxSpeed.toFixed(2)} m/s` : '∞'}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          {!isConical && !isBanked && (
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>
                  {isVertical ? 'Air Drag (Loop Energy Loss)' : 'Atmospheric Drag (Orbital Decay)'}
                </span>
                <input
                  type="checkbox"
                  checked={params.dragEnabled}
                  onChange={(e) => updateParam('dragEnabled', e.target.checked)}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
            </div>
          )}
        </>
      }
      graphsTab={
        isVertical ? (
          <>
            <LiveCanvasGraph
              title="String Tension T(t) Around Vertical Circle"
              xLabel="Time t (s)"
              yLabel="Tension T (N)"
              traces={[
                {
                  label: 'T',
                  latex: 'T(t)',
                  color: '#FACC15',
                  unit: 'N',
                  values: samples.map((s) => ({ x: s.t, y: s.tension })),
                },
              ]}
            />
            <LiveCanvasGraph
              title="Speed v(t) Around Vertical Circle"
              xLabel="Time t (s)"
              yLabel="Speed v (m/s)"
              traces={[
                {
                  label: 'v',
                  latex: 'v(t)',
                  color: '#22D3EE',
                  unit: 'm/s',
                  values: samples.map((s) => ({ x: s.t, y: s.v })),
                },
              ]}
            />
          </>
        ) : isBanked ? (
          <>
            <LiveCanvasGraph
              title="Normal Force & Static Friction vs. Time"
              xLabel="Time t (s)"
              yLabel="Force (N)"
              traces={[
                {
                  label: 'F_n',
                  latex: 'F_n(t)',
                  color: '#C084FC',
                  unit: 'N',
                  values: samples.map((s) => ({ x: s.t, y: s.bankFn })),
                },
                {
                  label: 'f_s',
                  latex: 'f_s(t)',
                  color: '#FACC15',
                  unit: 'N',
                  values: samples.map((s) => ({ x: s.t, y: s.bankFric })),
                },
              ]}
            />
            <LiveCanvasGraph
              title="Instantaneous Orbit Radius r(t) (Slip Monitor)"
              xLabel="Time t (s)"
              yLabel="Radius r (m)"
              traces={[
                {
                  label: 'r',
                  latex: 'r(t)',
                  color: '#22D3EE',
                  unit: 'm',
                  values: samples.map((s) => ({ x: s.t, y: s.r })),
                },
              ]}
            />
          </>
        ) : (
          <>
            <LiveCanvasGraph
              title="Radius & Speed vs. Time"
              xLabel="Time t (s)"
              yLabel="r (m) / v (m/s)"
              traces={[
                {
                  label: 'r',
                  latex: 'r(t)',
                  color: '#A78BFA',
                  unit: 'm',
                  values: samples.map((s) => ({ x: s.t, y: s.r })),
                },
                {
                  label: 'v',
                  latex: 'v(t)',
                  color: '#22D3EE',
                  unit: 'm/s',
                  values: samples.map((s) => ({ x: s.t, y: s.v })),
                },
              ]}
            />
            <LiveCanvasGraph
              title="Gravitational / Centripetal Force Magnitude"
              xLabel="Time t (s)"
              yLabel="Force (N)"
              traces={[
                {
                  label: 'F',
                  latex: isConical ? 'F_c(t)' : 'F_g(t)',
                  color: '#FB7185',
                  unit: 'N',
                  values: samples.map((s) => ({
                    x: s.t,
                    y: isConical ? s.fc : s.fg,
                  })),
                },
              ]}
            />
          </>
        )
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              {isVertical && simState.isSlack
                ? 'Topic 1.5 & 2.9 · Slack-String Free Fall (Ballistic)'
                : !isConical && !isVertical && !isBanked
                  ? 'Topic 2.6 · Gravitational Field Acceleration'
                  : 'Topic 2.9 · Centripetal Acceleration'}
            </div>
            {isVertical && simState.isSlack ? (
              <MathFormula
                displayMode
                latex={`a_y = -g = -${params.gravity.toFixed(2)}\\text{ m/s}^2,\\quad T = 0\\text{ N}`}
              />
            ) : !isConical && !isVertical && !isBanked ? (
              <MathFormula
                displayMode
                latex={`a_g = \\frac{GM}{r^2} = \\frac{${params.centralGM.toFixed(0)}}{(${Math.max(derived.radius, 0.01).toFixed(2)})^2} = ${(derived.gravForce / params.mass).toFixed(2)}\\text{ m/s}^2`}
              />
            ) : (
              <MathFormula
                displayMode
                latex={`a_c = \\frac{v^2}{r} = \\frac{(${derived.speed.toFixed(2)})^2}{${Math.max(derived.radius, 0.01).toFixed(2)}} = ${derived.centripetalAccel.toFixed(2)}\\text{ m/s}^2`}
              />
            )}
          </div>
          {isConical ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-1 text-[11px] font-semibold text-amber-400">
                Topic 2.9 · Conical Pendulum Components
              </div>
              <MathFormula
                displayMode
                latex={`T\\sin\\theta = m\\frac{v^2}{r} = ${derived.centripetalForce.toFixed(2)}\\text{ N}`}
              />
              <MathFormula
                displayMode
                latex={`T\\cos\\theta = mg = ${derived.gravForce.toFixed(2)}\\text{ N}`}
              />
            </div>
          ) : isVertical ? (
            <>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-amber-400">
                  Topic 2.9 · Vertical Circle Tension (Bottom vs. Top)
                </div>
                <MathFormula
                  displayMode
                  latex={`T_{\\text{bot}} = m\\frac{v_{\\text{bot}}^2}{R} + mg = ${derived.tBottomIdeal.toFixed(1)}\\text{ N}`}
                />
                <MathFormula
                  displayMode
                  latex={`T_{\\text{top}} = m\\frac{v_{\\text{top}}^2}{R} - mg = ${derived.clearsTop ? `${derived.tTopIdeal.toFixed(1)}\\text{ N}` : '\\text{0 N (goes slack!)}'}`}
                />
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-emerald-400">
                  Topic 2.9 &amp; 3.4 · Critical Speed to Clear Top
                </div>
                <MathFormula
                  displayMode
                  latex={`v_{\\min,\\text{top}} = \\sqrt{gR} = ${derived.vMinTop.toFixed(2)}\\text{ m/s}`}
                />
                <MathFormula
                  displayMode
                  latex={`v_{\\min,\\text{bot}} = \\sqrt{5gR} = ${derived.vMinBottom.toFixed(2)}\\text{ m/s}`}
                />
              </div>
            </>
          ) : isBanked ? (
            <>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-emerald-400">
                  Topic 2.9 · Frictionless Banked Turn Speed
                </div>
                <MathFormula
                  displayMode
                  latex={`v_{\\text{ideal}} = \\sqrt{Rg\\tan\\theta} = ${derived.bankIdealSpeed.toFixed(2)}\\text{ m/s}`}
                />
                <MathFormula
                  displayMode
                  latex={`F_n = mg\\cos\\theta + m\\frac{v^2}{R}\\sin\\theta = ${derived.bankNormalForce.toFixed(1)}\\text{ N}`}
                />
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-amber-400">
                  Topic 2.7 &amp; 2.9 · Banked Curve With Static Friction
                </div>
                <MathFormula
                  displayMode
                  latex={`f_s = ${derived.bankFrictionForce.toFixed(1)}\\text{ N}\\;(${derived.bankFrictionForce >= 0 ? '\\text{down-slope}' : '\\text{up-slope}'})`}
                />
                <MathFormula
                  displayMode
                  latex={`v_{\\min} = ${derived.bankMinSpeed.toFixed(2)}\\text{ m/s}, \\quad v_{\\max} = ${derived.bankMaxSpeed !== null ? `${derived.bankMaxSpeed.toFixed(2)}\\text{ m/s}` : '\\infty'}`}
                />
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="mb-1 text-[11px] font-semibold text-rose-400">
                Topic 2.6 · Universal Gravitation
              </div>
              <MathFormula
                displayMode
                latex={`|\\vec{F}_g| = G\\frac{m_1 m_2}{r^2} = \\frac{(${params.centralGM.toFixed(0)})(${params.mass.toFixed(1)})}{(${derived.radius.toFixed(2)})^2} = ${derived.gravForce.toFixed(2)}\\text{ N}`}
              />
            </div>
          )}
        </div>
      }
    />
  );
}
