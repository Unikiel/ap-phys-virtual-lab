import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeKinematics1DDerived,
  createInitialKinematics1DState,
  DEFAULT_KINEMATICS_1D_PARAMS,
  stepKinematics1D,
  type Kinematics1DMode,
  type Kinematics1DParams,
  type Kinematics1DState,
} from '../physics/unit1/kinematics1D';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { Kinematics1DScene } from '../scenes/unit1/Kinematics1DScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface Sample1D {
  t: number;
  pos: number;
  vel: number;
  accel: number;
}

const FIXED_DT = 1 / 240;

export function Unit1Kinematics1DLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-1-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<Kinematics1DParams>(DEFAULT_KINEMATICS_1D_PARAMS);
  const [simState, setSimState] = useState<Kinematics1DState>(() =>
    createInitialKinematics1DState(DEFAULT_KINEMATICS_1D_PARAMS),
  );
  const [samples, setSamples] = useState<Sample1D[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-1-1');
  }, [markLabInProgress]);

  const resetWith = useCallback((next: Kinematics1DParams) => {
    const initial = createInitialKinematics1DState(next);
    stateRef.current = initial;
    setSimState(initial);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof Kinematics1DParams>(key: K, value: Kinematics1DParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        if (key === 'mode') {
          if (value === 'free-fall') {
            next.x0 = 8.0;
            next.v0 = 0;
          } else {
            next.x0 = 0;
            next.v0 = 6.0;
          }
          paramsRef.current = next;
          resetWith(next);
          return next;
        }
        paramsRef.current = next;
        if (stateRef.current.t < 1e-4) {
          const init = createInitialKinematics1DState(next);
          stateRef.current = init;
          setSimState(init);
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
        curr = stepKinematics1D(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeKinematics1DDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-359),
          { t: curr.t, pos: curr.pos, vel: curr.vel, accel: d.accel },
        ]);
        if (curr.landed) {
          setRunning(false);
          return;
        }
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
    for (let i = 0; i < 4; i++) curr = stepKinematics1D(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    const d = computeKinematics1DDerived(curr, p);
    setSamples((prev) => [
      ...prev.slice(-359),
      { t: curr.t, pos: curr.pos, vel: curr.vel, accel: d.accel },
    ]);
  };

  const derived = useMemo(() => computeKinematics1DDerived(simState, params), [simState, params]);
  const isFreeFall = params.mode === 'free-fall';
  const coordSym = isFreeFall ? 'y' : 'x';
  const isIdealConstAccel = !simState.landed && !params.dragEnabled && !params.frictionEnabled;
  const startPos = isFreeFall ? Math.max(0.5, params.x0) : params.x0;
  const idealAccel = isFreeFall ? -params.gravity : params.ax;

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-1-2', label: 'Switch to Lab 1.2 (2D Projectiles)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(m) => updateParam('mode', m as Kinematics1DMode)}
      driftIsWarning={params.dragEnabled || params.frictionEnabled}
      driftBadge={
        params.dragEnabled || params.frictionEnabled ? (
          <span>Non-Ideal Drag / Friction Active</span>
        ) : (
          <span className="font-mono-num">
            Exact Analytical Drift: {derived.kinematicDriftPercent.toFixed(3)}%
          </span>
        )
      }
      cameraPosition={isFreeFall ? [-2.0, 5.2, 11.2] : [1.8, 3.0, 8.8]}
      cameraTarget={isFreeFall ? [1.5, 4.2, 0] : [2.0, 0.5, 0]}
      cameraDistance={isFreeFall ? 11.4 : 9.2}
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
        const merged = { ...DEFAULT_KINEMATICS_1D_PARAMS, ...(loaded as Partial<Kinematics1DParams>) };
        setParams(merged);
        resetWith(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="t =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold">{simState.t.toFixed(2)} s</span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex={isFreeFall ? 'y =' : 'x ='} className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-violet-400">
              {simState.pos.toFixed(2)} m
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex={isFreeFall ? 'v_y =' : 'v_x ='} className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {simState.vel.toFixed(2)} m/s
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula
              latex={isFreeFall ? '\\Delta y =' : '\\Delta x ='}
              className="text-[var(--text-muted)]"
            />
            <span className="font-mono-num font-semibold text-emerald-400">
              {derived.displacement.toFixed(2)} m
            </span>
          </span>
          <span className="flex items-center gap-1">
            <span className="text-[var(--text-muted)]">Dist</span>
            <span className="font-mono-num font-semibold text-amber-300">
              {simState.distanceTraveled.toFixed(2)} m
            </span>
          </span>
        </>
      }
      sceneContent={
        <Kinematics1DScene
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
                Real-Time Kinematics Controls
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="k1-x0"
              label={isFreeFall ? 'Drop Height' : 'Initial Position'}
              symbolLatex={isFreeFall ? 'y_0' : 'x_0'}
              value={params.x0}
              min={isFreeFall ? 1 : -4}
              max={isFreeFall ? 10 : 4}
              step={0.2}
              unit="m"
              cedTag="1.1.A"
              onChange={(v) => updateParam('x0', v)}
            />
            <ParamControl
              id="k1-v0"
              label="Initial Velocity"
              symbolLatex={isFreeFall ? 'v_{y0}' : 'v_{x0}'}
              value={params.v0}
              min={-10}
              max={10}
              step={0.2}
              unit="m/s"
              unitLatex="\text{m/s}"
              cedTag="1.2.A"
              onChange={(v) => updateParam('v0', v)}
            />

            {!isFreeFall ? (
              <ParamControl
                id="k1-ax"
                label="Constant Acceleration"
                symbolLatex="a_x"
                value={params.ax}
                min={-8}
                max={8}
                step={0.2}
                unit="m/s²"
                unitLatex="\text{m/s}^2"
                cedTag="1.2.B"
                onChange={(v) => updateParam('ax', v)}
              />
            ) : (
              <>
                <ParamControl
                  id="k1-g"
                  label="Gravitational Field"
                  symbolLatex="g"
                  value={params.gravity}
                  min={1.6}
                  max={25}
                  step={0.1}
                  unit="m/s²"
                  unitLatex="\text{m/s}^2"
                  cedTag="1.3.A"
                  onChange={(v) => updateParam('gravity', v)}
                />
                <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                  {[
                    ['Moon 1.62', 1.62],
                    ['Mars 3.71', 3.71],
                    ['Earth 9.81', 9.81],
                    ['Jupiter 24.8', 24.8],
                  ].map(([lbl, gVal]) => (
                    <button
                      key={String(lbl)}
                      type="button"
                      onClick={() => updateParam('gravity', Number(gVal))}
                      className="rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[var(--text-secondary)] hover:border-sky-400/50 hover:text-[var(--text-primary)]"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Real-World Effects
            </div>
            <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                Quadratic Air Drag (<MathFormula latex="c_d" />)
              </span>
              <input
                type="checkbox"
                checked={params.dragEnabled}
                onChange={(e) => updateParam('dragEnabled', e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
            {params.dragEnabled && (
              <ParamControl
                id="k1-cd"
                label="Drag Coefficient"
                symbolLatex="c_d"
                value={params.dragCoeff}
                min={0.02}
                max={0.6}
                step={0.02}
                unit="kg/m"
                unitLatex="\text{kg/m}"
                onChange={(v) => updateParam('dragCoeff', v)}
              />
            )}
            {!isFreeFall && (
              <>
                <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>
                    Track Rolling Friction (<MathFormula latex="\mu_r" />)
                  </span>
                  <input
                    type="checkbox"
                    checked={params.frictionEnabled}
                    onChange={(e) => updateParam('frictionEnabled', e.target.checked)}
                    className="h-4 w-4 accent-amber-400"
                  />
                </label>
                {params.frictionEnabled && (
                  <ParamControl
                    id="k1-mur"
                    label="Rolling Friction"
                    symbolLatex="\mu_r"
                    value={params.muR}
                    min={0.01}
                    max={0.25}
                    step={0.01}
                    unit="—"
                    onChange={(v) => updateParam('muR', v)}
                  />
                )}
              </>
            )}
          </div>
        </>
      }
      graphsTab={
        <>
          <LiveCanvasGraph
            title={isFreeFall ? 'Height vs. Time' : 'Position vs. Time'}
            xLabel="Time t (s)"
            yLabel={isFreeFall ? 'y (m)' : 'x (m)'}
            traces={[
              {
                label: isFreeFall ? 'y' : 'x',
                latex: isFreeFall ? 'y(t)' : 'x(t)',
                color: '#A78BFA',
                unit: 'm',
                values: samples.map((s) => ({ x: s.t, y: s.pos })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Velocity vs. Time (Area = Displacement)"
            xLabel="Time t (s)"
            yLabel="v (m/s)"
            traces={[
              {
                label: 'v',
                latex: isFreeFall ? 'v_y(t)' : 'v_x(t)',
                color: '#22D3EE',
                unit: 'm/s',
                fillArea: true,
                values: samples.map((s) => ({ x: s.t, y: s.vel })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Acceleration vs. Time"
            xLabel="Time t (s)"
            yLabel="a (m/s²)"
            traces={[
              {
                label: 'a',
                latex: isFreeFall ? 'a_y(t)' : 'a_x(t)',
                color: '#FB7185',
                unit: 'm/s²',
                values: samples.map((s) => ({ x: s.t, y: s.accel })),
              },
            ]}
          />
        </>
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-sky-400">
              {isIdealConstAccel
                ? 'Topic 1.3 · Velocity–Time Equation'
                : simState.landed
                  ? 'Motion Complete (Stopped at Boundary)'
                  : 'Non-Uniform Acceleration (Drag / Friction Active)'}
            </div>
            {!isIdealConstAccel ? (
              <MathFormula
                displayMode
                latex={`a_{${coordSym},\\text{inst}} = ${derived.accel.toFixed(2)}\\text{ m/s}^2,\\quad v_${coordSym}(t) = ${simState.vel.toFixed(2)}\\text{ m/s}`}
              />
            ) : (
              <MathFormula
                displayMode
                latex={`v_${coordSym} = v_{${coordSym}0} + a_${coordSym} t = ${params.v0.toFixed(1)} + (${idealAccel.toFixed(2)})(${simState.t.toFixed(2)}) = ${simState.vel.toFixed(2)}\\text{ m/s}`}
              />
            )}
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-violet-400">
              {isIdealConstAccel
                ? 'Topic 1.3 · Position–Time Equation'
                : 'Instantaneous Position & Displacement'}
            </div>
            {!isIdealConstAccel ? (
              <MathFormula
                displayMode
                latex={`${coordSym}(t) = ${simState.pos.toFixed(2)}\\text{ m},\\quad \\Delta ${coordSym} = ${derived.displacement.toFixed(2)}\\text{ m}`}
              />
            ) : (
              <MathFormula
                displayMode
                latex={`${coordSym} = ${coordSym}_0 + v_{${coordSym}0}t + \\frac{1}{2}a_${coordSym} t^2 = ${startPos.toFixed(1)} + (${params.v0.toFixed(1)})(${simState.t.toFixed(2)}) + \\frac{1}{2}(${idealAccel.toFixed(2)})(${simState.t.toFixed(2)})^2 = ${simState.pos.toFixed(2)}\\text{ m}`}
              />
            )}
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-emerald-400">
              Topic 1.2 · Average Velocity
            </div>
            {simState.t < 1e-4 ? (
              <MathFormula
                displayMode
                latex={`v_{${coordSym},\\text{avg}} = v_{${coordSym}0} = ${params.v0.toFixed(2)}\\text{ m/s}\\quad (t = 0\\text{ s})`}
              />
            ) : (
              <MathFormula
                displayMode
                latex={`v_{${coordSym},\\text{avg}} = \\frac{\\Delta ${coordSym}}{\\Delta t} = \\frac{${derived.displacement.toFixed(2)}}{${simState.t.toFixed(2)}} = ${derived.avgVelocity.toFixed(2)}\\text{ m/s}`}
              />
            )}
            {derived.terminalSpeed !== null && (
              <MathFormula
                displayMode
                latex={`v_T = \\sqrt{\\frac{mg}{c_d}} = ${derived.terminalSpeed.toFixed(2)}\\text{ m/s}`}
              />
            )}
          </div>
        </div>
      }
    />
  );
}
