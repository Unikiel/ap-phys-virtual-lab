import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeCollisionDerived,
  createInitialCollisionState,
  DEFAULT_COLLISION_PARAMS,
  stepCollisionTable,
  type CollisionMode,
  type CollisionTableParams,
  type CollisionTableState,
} from '../physics/unit4/collisionTable';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { CollisionTableScene } from '../scenes/unit4/CollisionTableScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface CollSample {
  t: number;
  p1x: number;
  p2x: number;
  pTotX: number;
  vCm: number;
}

const FIXED_DT = 1 / 240;

export function Unit4CollisionTableLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-4-2')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<CollisionTableParams>(DEFAULT_COLLISION_PARAMS);
  const [simState, setSimState] = useState<CollisionTableState>(() =>
    createInitialCollisionState(DEFAULT_COLLISION_PARAMS),
  );
  const [samples, setSamples] = useState<CollSample[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-4-2');
  }, [markLabInProgress]);

  const resetWith = useCallback((next: CollisionTableParams) => {
    const init = createInitialCollisionState(next);
    stateRef.current = init;
    setSimState(init);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof CollisionTableParams>(key: K, value: CollisionTableParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (key === 'mode') {
          resetWith(next);
        } else if (stateRef.current.t < 1e-4) {
          const init = createInitialCollisionState(next);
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
        curr = stepCollisionTable(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeCollisionDerived(curr, p);
        setSamples((prev) => [
          ...prev.slice(-359),
          { t: curr.t, p1x: d.p1x, p2x: d.p2x, pTotX: d.pTotX, vCm: d.vxCm },
        ]);
        if (curr.reachedEdge) {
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
    for (let i = 0; i < 4; i++) curr = stepCollisionTable(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    const d = computeCollisionDerived(curr, p);
    setSamples((prev) => [
      ...prev.slice(-359),
      { t: curr.t, p1x: d.p1x, p2x: d.p2x, pTotX: d.pTotX, vCm: d.vxCm },
    ]);
  };

  const derived = useMemo(() => computeCollisionDerived(simState, params), [simState, params]);
  const is2D = params.mode === '2d-glancing';

  const energyBars = useMemo(
    () => [
      { label: 'K1', latex: 'K_1', value: derived.k1, color: '#38BDF8' },
      { label: 'K2', latex: 'K_2', value: derived.k2, color: '#FB7185' },
      { label: 'Ktot', latex: 'K_{\\text{tot}}', value: derived.kTot, color: '#34D399' },
      {
        label: 'Loss',
        latex: '\\Delta E_{\\text{int}}',
        value: Math.max(0, simState.kInitial - derived.kTot),
        color: '#F97316',
      },
    ],
    [derived.k1, derived.k2, derived.kTot, simState.kInitial],
  );

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-4-1', label: 'Switch to Lab 4.1 (Impulse Bumper)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(m) => updateParam('mode', m as CollisionMode)}
      driftIsWarning={params.frictionEnabled}
      driftBadge={
        params.frictionEnabled ? (
          <span>External Friction Active</span>
        ) : (
          <span className="font-mono-num">
            Momentum Drift: {derived.momentumDriftPercent.toFixed(3)}% · K Lost:{' '}
            {derived.kLostPercent.toFixed(1)}%
          </span>
        )
      }
      cameraPosition={is2D ? [0, 7.6, 6.2] : [0, 3.2, 8.2]}
      cameraTarget={[0, 0.35, 0]}
      cameraDistance={is2D ? 9.6 : 8.6}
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
          ...DEFAULT_COLLISION_PARAMS,
          ...(loaded as Partial<CollisionTableParams>),
        };
        setParams(merged);
        resetWith(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="p_{x,\text{tot}} =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {derived.pTotX.toFixed(2)}
            </span>
          </span>
          {is2D && (
            <span className="flex items-center gap-1">
              <MathFormula latex="p_{z,\text{tot}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-violet-400">
                {derived.pTotZ.toFixed(2)}
              </span>
            </span>
          )}
          <span className="flex items-center gap-1">
            <MathFormula latex="v_{\text{cm}} =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {Math.hypot(derived.vxCm, derived.vzCm).toFixed(2)} m/s
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="K_{\text{tot}} =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-cyan-400">
              {derived.kTot.toFixed(1)} J
            </span>
          </span>
        </>
      }
      sceneContent={
        <CollisionTableScene
          params={params}
          state={simState}
          derived={derived}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <>
          <EnergyBarChart
            title="Kinetic Energy Partition"
            bars={energyBars}
            maxScale={Math.max(10, simState.kInitial)}
          />

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                Real-Time Collision Controls
              </span>
              <span className="text-[10px] text-emerald-400">Live updates active</span>
            </div>

            <ParamControl
              id="c4-m1"
              label="Cart 1 Mass"
              symbolLatex="m_1"
              value={params.m1}
              min={0.5}
              max={8}
              step={0.2}
              unit="kg"
              cedTag="4.3.A"
              onChange={(v) => updateParam('m1', v)}
            />
            <ParamControl
              id="c4-v1"
              label="Cart 1 Initial Velocity"
              symbolLatex="v_{1i}"
              value={params.v1x0}
              min={-8}
              max={8}
              step={0.2}
              unit="m/s"
              unitLatex="\text{m/s}"
              cedTag="4.3.A"
              onChange={(v) => updateParam('v1x0', v)}
            />
            <ParamControl
              id="c4-m2"
              label="Cart 2 Mass"
              symbolLatex="m_2"
              value={params.m2}
              min={0.5}
              max={8}
              step={0.2}
              unit="kg"
              cedTag="4.3.A"
              onChange={(v) => updateParam('m2', v)}
            />
            <ParamControl
              id="c4-v2"
              label="Cart 2 Initial Velocity"
              symbolLatex="v_{2i}"
              value={params.v2x0}
              min={-8}
              max={8}
              step={0.2}
              unit="m/s"
              unitLatex="\text{m/s}"
              cedTag="4.3.A"
              onChange={(v) => updateParam('v2x0', v)}
            />

            {is2D && (
              <ParamControl
                id="c4-b"
                label="Impact Offset"
                symbolLatex="b"
                value={params.impactOffsetZ}
                min={-0.55}
                max={0.55}
                step={0.02}
                unit="m"
                cedTag="4.3.A"
                onChange={(v) => updateParam('impactOffsetZ', v)}
              />
            )}

            <ParamControl
              id="c4-e"
              label="Restitution (0 Inelastic · 1 Elastic)"
              symbolLatex="e"
              value={params.restitution}
              min={0}
              max={1}
              step={0.05}
              unit="—"
              cedTag="4.4.A"
              onChange={(v) => updateParam('restitution', v)}
            />
          </div>

          <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                External Table Friction (<MathFormula latex="\mu_k" />)
              </span>
              <input
                type="checkbox"
                checked={params.frictionEnabled}
                onChange={(e) => updateParam('frictionEnabled', e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
          </div>
        </>
      }
      graphsTab={
        <>
          <LiveCanvasGraph
            title="Horizontal Momentum Conservation p_x(t)"
            xLabel="Time t (s)"
            yLabel="p (kg·m/s)"
            traces={[
              {
                label: 'p1x',
                latex: 'p_{1x}',
                color: '#38BDF8',
                unit: 'kg·m/s',
                values: samples.map((s) => ({ x: s.t, y: s.p1x })),
              },
              {
                label: 'p2x',
                latex: 'p_{2x}',
                color: '#FB7185',
                unit: 'kg·m/s',
                values: samples.map((s) => ({ x: s.t, y: s.p2x })),
              },
              {
                label: 'ptot',
                latex: '\\sum p_x',
                color: '#34D399',
                unit: 'kg·m/s',
                values: samples.map((s) => ({ x: s.t, y: s.pTotX })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Center of Mass Velocity v_cm(t)"
            xLabel="Time t (s)"
            yLabel="v_cm (m/s)"
            traces={[
              {
                label: 'vcm',
                latex: 'v_{\\text{cm}}(t)',
                color: '#F59E0B',
                unit: 'm/s',
                values: samples.map((s) => ({ x: s.t, y: s.vCm })),
              },
            ]}
          />
        </>
      }
      equationsTab={
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-emerald-400">
              Topic 4.3 · Conservation of Linear Momentum
            </div>
            <MathFormula
              displayMode
              latex={`\\sum p_x = m_1 v_{1x} + m_2 v_{2x} = ${derived.p1x.toFixed(2)} + ${derived.p2x.toFixed(2)} = ${derived.pTotX.toFixed(2)}\\text{ kg}\\cdot\\text{m/s}`}
            />
            {is2D && (
              <MathFormula
                displayMode
                latex={`\\sum p_z = ${derived.p1z.toFixed(2)} + ${derived.p2z.toFixed(2)} = ${derived.pTotZ.toFixed(2)}\\text{ kg}\\cdot\\text{m/s}`}
              />
            )}
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="mb-1 text-[11px] font-semibold text-amber-400">
              Topic 4.4 · Collision Kinetic Energy &amp; Center of Mass
            </div>
            <MathFormula
              displayMode
              latex={`K_{\\text{tot}} = ${derived.kTot.toFixed(2)}\\text{ J}\\quad (\\text{Initial: } ${simState.kInitial.toFixed(2)}\\text{ J})`}
            />
            <MathFormula
              displayMode
              latex={`v_{\\text{cm},x} = \\frac{m_1 v_{1x} + m_2 v_{2x}}{m_1 + m_2} = ${derived.vxCm.toFixed(2)}\\text{ m/s}`}
            />
          </div>
        </div>
      }
    />
  );
}
