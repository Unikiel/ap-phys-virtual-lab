import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  BookmarkPlus,
  Compass,
  Eye,
  EyeOff,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipForward,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  computeSpringRampDerived,
  createInitialSpringRampState,
  DEFAULT_SPRING_RAMP_PARAMS,
  GRAVITY_GM,
  GRAVITY_LAUNCH_R,
  stepSpringRamp,
  type SpringRampMode,
  type SpringRampParams,
  type SpringRampState,
} from '../physics/unit3/springRamp';
import { getLabById } from '../curriculum/cedData';
import { StudioRig, type CameraPreset } from '../scenes/StudioRig';
import { SpringRampScene } from '../scenes/unit3/SpringRampScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { LabPromptsPanel } from '../components/LabPromptsPanel';
import { useProgress } from '../store/progressStore';

interface HistoryPoint {
  t: number;
  y: number;
  v: number;
  a: number;
}

const FIXED_DT = 1 / 240;

export function Unit3SpringRampLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-3-1')!;
  const { theme, markLabInProgress, presets, savePreset, deletePreset } = useProgress();

  const [params, setParams] = useState<SpringRampParams>(DEFAULT_SPRING_RAMP_PARAMS);
  const [simState, setSimState] = useState<SpringRampState>(() =>
    createInitialSpringRampState(DEFAULT_SPRING_RAMP_PARAMS),
  );
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('orbit');
  const [presetVersion, setPresetVersion] = useState(0);
  const [activeTab, setActiveTab] = useState<'controls' | 'graphs' | 'equations' | 'prompts'>(
    'controls',
  );
  const [presetName, setPresetName] = useState('');

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-3-1');
  }, [markLabInProgress]);

  const resetWithParams = useCallback((nextParams: SpringRampParams) => {
    const initial = createInitialSpringRampState(nextParams);
    stateRef.current = initial;
    setSimState(initial);
    setHistory([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof SpringRampParams>(key: K, value: SpringRampParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (key === 'mode') {
          if (value === 'potential-well') {
            next.initialSpeed = 2.2;
          } else if (value === 'gravity-well') {
            next.initialSpeed = DEFAULT_SPRING_RAMP_PARAMS.initialSpeed;
          }
          paramsRef.current = next;
          const initial = createInitialSpringRampState(next);
          stateRef.current = initial;
          setSimState(initial);
          setHistory([]);
          setRunning(false);
        } else if (stateRef.current.t < 1e-4) {
          const initial = createInitialSpringRampState(next);
          stateRef.current = initial;
          setSimState(initial);
        } else {
          const d = computeSpringRampDerived(stateRef.current, next);
          const patched = { ...stateRef.current, eInitial: d.eTotalWithThermal };
          stateRef.current = patched;
          setSimState(patched);
        }
        return next;
      });
    },
    [],
  );

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    const tick = (now: number) => {
      const frameDt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      accumulator += frameDt * (slowMo ? 0.25 : 1.0);

      let current = stateRef.current;
      const p = paramsRef.current;
      let stepped = false;

      while (accumulator >= FIXED_DT) {
        current = stepSpringRamp(current, p, FIXED_DT);
        accumulator -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = current;
        setSimState(current);
        const d = computeSpringRampDerived(current, p);
        setHistory((prev) => {
          const next = [...prev, { t: current.t, y: d.yWorld, v: current.v, a: d.accel }];
          return next.length > 360 ? next.slice(next.length - 360) : next;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const handleSingleStep = () => {
    setRunning(false);
    let current = stateRef.current;
    const p = paramsRef.current;
    for (let i = 0; i < 4; i++) {
      current = stepSpringRamp(current, p, FIXED_DT);
    }
    stateRef.current = current;
    setSimState(current);
    const d = computeSpringRampDerived(current, p);
    setHistory((prev) => [
      ...prev.slice(-359),
      { t: current.t, y: d.yWorld, v: current.v, a: d.accel },
    ]);
  };

  const derived = useMemo(() => computeSpringRampDerived(simState, params), [simState, params]);
  const labPresets = useMemo(() => presets.filter((p) => p.labId === 'lab-3-1'), [presets]);

  const handleSavePreset = async () => {
    const label = presetName.trim() || `${params.mode} (${params.mass} kg)`;
    await savePreset('lab-3-1', label, params.mode, { ...params });
    setPresetName('');
  };

  const energyBars = useMemo(() => {
    const items = [
      { label: 'K', latex: 'K', value: derived.kEnergy, color: '#38BDF8' },
      { label: 'Ug', latex: 'U_g', value: derived.uGrav, color: '#A78BFA' },
    ];
    if (params.mode === 'spring-ramp') {
      items.push({ label: 'Us', latex: 'U_s', value: derived.uSpring, color: '#34D399' });
    }
    if (params.frictionEnabled || params.dragEnabled || simState.eThermal > 0.01) {
      items.push({ label: 'Eth', latex: 'E_{\\text{th}}', value: simState.eThermal, color: '#F97316' });
    }
    items.push({
      label: 'Etot',
      latex: 'E_{\\text{tot}}',
      value: derived.eTotalWithThermal,
      color: '#E2E8F0',
    });
    return items;
  }, [derived, params.mode, params.frictionEnabled, params.dragEnabled, simState.eThermal]);

  // Fixed physical full-scale magnitude so U_g and K vary visibly while conserved E_tot stays constant
  const energyChartMaxScale = useMemo(() => {
    if (params.mode === 'gravity-well') {
      const uLaunchAbs = (GRAVITY_GM * params.mass) / GRAVITY_LAUNCH_R;
      const kLaunch = 0.5 * params.mass * params.initialSpeed * params.initialSpeed;
      return Math.max(10, uLaunchAbs, kLaunch, Math.abs(derived.eTotalWithThermal)) * 1.05;
    }
    return Math.max(10, Math.abs(simState.eInitial), Math.abs(derived.eTotalWithThermal)) * 1.05;
  }, [params.mode, params.mass, params.initialSpeed, simState.eInitial, derived.eTotalWithThermal]);

  const cameraTarget: [number, number, number] =
    params.mode === 'gravity-well' ? [2.2, 2.5, 0] : [2.1, 0.85, 0];

  const isDissipative = params.frictionEnabled || params.dragEnabled;

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col bg-[var(--bg-canvas)] lg:h-[calc(100dvh-3.5rem)] lg:flex-row lg:overflow-hidden">
      {/* Left / Main 3D Viewport Area */}
      <div className="relative flex min-w-0 flex-1 flex-col lg:min-h-0">
        {/* Lab Header */}
        <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 py-2 sm:px-4 sm:py-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-400">
                Unit 3 · Topics 3.1, 3.3, 3.4
              </span>
              <span className="font-mono-num hidden text-[11px] text-[var(--text-muted)] sm:inline">
                LO: 3.1.A, 3.3.A, 3.4.A–C
              </span>
            </div>
            <h1 className="font-display mt-0.5 text-sm font-bold text-[var(--text-primary)] sm:text-lg">
              {lab.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => onSwitchLab('lab-3-2')}
            className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-sky-400/50 hover:text-[var(--text-primary)] sm:text-xs"
          >
            Switch to Lab 3.2 (Work &amp; Power)
          </button>
        </div>

        {/* Mode Selector & Conservation Drift Strip */}
        <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-3 py-2 sm:px-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {lab.modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => updateParam('mode', m.id as SpringRampMode)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  params.mode === m.id
                    ? 'bg-sky-500 font-semibold text-slate-950'
                    : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div
            className={`flex min-h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] ${
              !isDissipative && derived.driftPercent < 0.25
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-300'
            }`}
            title="Mechanical energy drift compared against initial t=0 state"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {isDissipative ? (
              <span className="flex items-center gap-1">
                <MathFormula latex="E_{\text{th}}" />:
                <span className="font-mono-num">{simState.eThermal.toFixed(1)} J</span>
                <span className="font-mono-num opacity-80">
                  (Drift {derived.driftPercent.toFixed(3)}%)
                </span>
              </span>
            ) : (
              <span className="font-mono-num">Energy Drift: {derived.driftPercent.toFixed(3)}%</span>
            )}
          </div>
        </div>

        {/* Responsive 3D Canvas Container + Docked-on-Mobile / Floating-on-Desktop Transport Bar */}
        <div className="relative flex flex-col lg:min-h-0 lg:flex-1">
          <div className="relative h-[46dvh] min-h-[260px] max-h-[440px] w-full sm:h-[450px] sm:max-h-none lg:h-full lg:flex-1">
            <Canvas shadows dpr={[1, 2]} camera={{ position: [0.5, 2.9, 6.2], fov: 42 }}>
              <StudioRig
                preset={cameraPreset}
                presetVersion={presetVersion}
                target={cameraTarget}
                distance={params.mode === 'gravity-well' ? 10.5 : 6.4}
                isDark={theme === 'dark'}
              />
              <SpringRampScene
                params={params}
                state={simState}
                derived={derived}
                showVectors={showVectors}
                showVectorLabels={showVectorLabels}
              />
            </Canvas>

            {/* Compact LaTeX Telemetry HUD */}
            <div className="pointer-events-none absolute left-2.5 right-2.5 top-2.5 flex max-w-[calc(100%-1.25rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/82 px-2.5 py-1.5 text-[11px] backdrop-blur-md sm:left-3 sm:right-auto sm:top-3 sm:max-w-[calc(100%-1.5rem)] sm:gap-x-4 sm:px-3 sm:text-xs [&>*]:min-h-5 [&>*]:whitespace-nowrap">
              <span className="flex items-center gap-1">
                <MathFormula latex="t =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {simState.t.toFixed(2)} s
                </span>
              </span>
              <span className="flex items-center gap-1">
                <MathFormula
                  latex={params.mode === 'gravity-well' ? 'r =' : 'y ='}
                  className="text-[var(--text-muted)]"
                />
                <span className="font-mono-num font-semibold text-violet-400">
                  {derived.yWorld.toFixed(2)} m
                </span>
              </span>
              <span className="flex items-center gap-1">
                <MathFormula latex="v =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-cyan-400">
                  {simState.v.toFixed(2)} m/s
                </span>
              </span>
              <span className="flex items-center gap-1">
                <MathFormula
                  latex={params.mode === 'gravity-well' ? 'v_{\\text{esc}} =' : '\\Delta y_{\\max} ='}
                  className="text-[var(--text-muted)]"
                />
                <span className="font-mono-num font-semibold text-emerald-400">
                  {params.mode === 'gravity-well'
                    ? `${derived.escapeSpeed.toFixed(2)} m/s`
                    : `${simState.peakY.toFixed(2)} m`}
                </span>
              </span>
            </div>
          </div>

          {/* Playback & Camera Transport Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 py-2 md:absolute md:bottom-3 md:left-3 md:right-3 md:rounded-xl md:border md:shadow-xl md:backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-300"
              >
                {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {running ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={handleSingleStep}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] hover:border-sky-400/50"
                title="Advance one fixed frame"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Step
              </button>
              <button
                type="button"
                onClick={() => setSlowMo((s) => !s)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  slowMo
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                }`}
              >
                <Gauge className="h-3.5 w-3.5" />
                0.25x
              </button>
              <button
                type="button"
                onClick={() => resetWithParams(params)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] hover:border-sky-400/50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowVectors((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs ${
                  showVectors
                    ? 'border-sky-400/40 bg-sky-500/15 text-sky-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                }`}
              >
                {showVectors ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                Vectors
              </button>

              {showVectors && (
                <button
                  type="button"
                  onClick={() => setShowVectorLabels((l) => !l)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs ${
                    showVectorLabels
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                  }`}
                  title="Toggle floating 3D vector equation labels"
                >
                  <Tag className="h-3.5 w-3.5" />
                  Labels
                </button>
              )}

              <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
                <Compass className="mx-1 hidden h-3.5 w-3.5 text-[var(--text-muted)] sm:block" />
                {(['orbit', 'front', 'side', 'top'] as CameraPreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setCameraPreset(preset);
                      setPresetVersion((v) => v + 1);
                    }}
                    className={`rounded px-1.5 py-1 capitalize sm:px-2 ${
                      cameraPreset === preset
                        ? 'bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Docked Instrument Inspector */}
      <aside className="flex w-full shrink-0 flex-col border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:w-[380px] lg:border-l lg:border-t-0 xl:w-[420px] 2xl:w-[450px]">
        <div className="grid grid-cols-4 border-b border-[var(--border-subtle)] text-[11px] font-medium sm:text-xs">
          {(
            [
              ['controls', 'Controls'],
              ['graphs', 'Live Graphs'],
              ['equations', 'AP Equations'],
              ['prompts', 'Lab Prompts'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`border-b-2 px-1 py-2.5 text-center transition-colors ${
                activeTab === id
                  ? 'border-sky-400 text-sky-400'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {activeTab === 'controls' && (
            <>
              <EnergyBarChart
                bars={energyBars}
                maxScale={energyChartMaxScale}
                signed={params.mode === 'gravity-well'}
              />

              <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                    Real-Time Physical Parameters
                  </span>
                  <span className="text-[10px] text-emerald-400">Live updates active</span>
                </div>

                <ParamControl
                  id="mass"
                  label="Mass"
                  symbolLatex="m"
                  value={params.mass}
                  min={0.5}
                  max={10}
                  step={0.1}
                  unit="kg"
                  cedTag="3.1.A"
                  onChange={(v) => updateParam('mass', v)}
                />

                {params.mode === 'spring-ramp' && (
                  <>
                    <ParamControl
                      id="springK"
                      label="Spring Constant"
                      symbolLatex="k"
                      value={params.springK}
                      min={20}
                      max={400}
                      step={5}
                      unit="N/m"
                      unitLatex="\text{N/m}"
                      cedTag="3.3.A.5"
                      onChange={(v) => updateParam('springK', v)}
                    />
                    <ParamControl
                      id="compression"
                      label="Initial Compression"
                      symbolLatex="\Delta x"
                      value={params.compression}
                      min={0.1}
                      max={1.2}
                      step={0.02}
                      unit="m"
                      cedTag="3.3.A.5"
                      onChange={(v) => updateParam('compression', v)}
                    />
                    <ParamControl
                      id="rampAngleDeg"
                      label="Incline Angle"
                      symbolLatex="\theta"
                      value={params.rampAngleDeg}
                      min={5}
                      max={45}
                      step={1}
                      unit="deg"
                      unitLatex="^\circ"
                      cedTag="3.3.A.4"
                      onChange={(v) => updateParam('rampAngleDeg', v)}
                    />
                  </>
                )}

                {params.mode !== 'spring-ramp' && (
                  <ParamControl
                    id="initialSpeed"
                    label="Launch Speed"
                    symbolLatex="v_0"
                    value={params.initialSpeed}
                    min={0}
                    max={12}
                    step={0.1}
                    unit="m/s"
                    unitLatex="\text{m/s}"
                    cedTag="3.1.A.1"
                    onChange={(v) => updateParam('initialSpeed', v)}
                  />
                )}

                {params.mode !== 'gravity-well' && (
                  <ParamControl
                    id="gravity"
                    label="Gravitational Field"
                    symbolLatex="g"
                    value={params.gravity}
                    min={1.6}
                    max={15}
                    step={0.1}
                    unit="m/s²"
                    unitLatex="\text{m/s}^2"
                    cedTag="3.3.A.4"
                    onChange={(v) => updateParam('gravity', v)}
                  />
                )}
              </div>

              {/* Idealizations & Real-World Toggles */}
              <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="font-display text-xs font-bold text-[var(--text-primary)]">
                  Real-World Effects &amp; Idealizations
                </div>

                {params.mode !== 'gravity-well' && (
                  <div className="space-y-2">
                    <label className="flex cursor-pointer items-center justify-between text-xs text-[var(--text-secondary)]">
                      <span>
                        Kinetic Friction (<MathFormula latex="\mu_k" />)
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
                        id="muK"
                        label="Friction Coefficient"
                        symbolLatex="\mu_k"
                        value={params.muK}
                        min={0.02}
                        max={0.5}
                        step={0.01}
                        unit="—"
                        cedTag="3.4.C"
                        onChange={(v) => updateParam('muK', v)}
                      />
                    )}
                  </div>
                )}

                <div className="space-y-2">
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
                      id="dragCoeff"
                      label="Drag Coefficient"
                      symbolLatex="c_d"
                      value={params.dragCoeff}
                      min={0.02}
                      max={0.6}
                      step={0.02}
                      unit="kg/m"
                      unitLatex="\text{kg/m}"
                      cedTag="3.4.C"
                      onChange={(v) => updateParam('dragCoeff', v)}
                    />
                  )}
                </div>

                <ul className="list-disc space-y-1 pl-4 pt-1 text-[11px] text-[var(--text-muted)]">
                  {lab.idealizations.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              {/* Save / Load Presets */}
              <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="font-display text-xs font-bold text-[var(--text-primary)]">
                  Saved Parameter Presets
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="Name this setup (e.g. Double compression test)"
                    className="flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)]"
                  />
                  <button
                    type="button"
                    onClick={handleSavePreset}
                    className="inline-flex items-center gap-1 rounded-md bg-sky-500/20 px-2.5 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-500/30"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    Save
                  </button>
                </div>
                {labPresets.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {labPresets.map((pre) => (
                      <div
                        key={pre.id}
                        className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            const loaded = {
                              ...DEFAULT_SPRING_RAMP_PARAMS,
                              ...(pre.params as Partial<SpringRampParams>),
                            };
                            setParams(loaded);
                            resetWithParams(loaded);
                          }}
                          className="truncate text-left font-medium text-[var(--text-primary)] hover:text-sky-400"
                        >
                          {pre.presetName}
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePreset(pre.id)}
                          aria-label={`Delete preset ${pre.presetName}`}
                          className="text-[var(--text-muted)] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'graphs' && (
            <>
              <EnergyBarChart
                bars={energyBars}
                maxScale={energyChartMaxScale}
                signed={params.mode === 'gravity-well'}
              />

              <LiveCanvasGraph
                title={params.mode === 'gravity-well' ? 'Altitude & Speed' : 'Height & Speed'}
                xLabel="Time t (s)"
                yLabel="Position (m) / Speed (m/s)"
                traces={[
                  {
                    label: params.mode === 'gravity-well' ? 'r' : 'y',
                    latex: params.mode === 'gravity-well' ? 'r(t)' : 'y(t)',
                    color: '#A78BFA',
                    unit: 'm',
                    values: history.map((h) => ({ x: h.t, y: h.y })),
                  },
                  {
                    label: 'v',
                    latex: 'v(t)',
                    color: '#22D3EE',
                    unit: 'm/s',
                    values: history.map((h) => ({ x: h.t, y: h.v })),
                  },
                ]}
              />

              <LiveCanvasGraph
                title="Tangential Acceleration"
                xLabel="Time t (s)"
                yLabel="a (m/s²)"
                traces={[
                  {
                    label: 'a',
                    latex: 'a(t)',
                    color: '#FB7185',
                    unit: 'm/s²',
                    values: history.map((h) => ({ x: h.t, y: h.a })),
                  },
                ]}
              />
            </>
          )}

          {activeTab === 'equations' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-sky-400">
                  Topic 3.1 · Translational Kinetic Energy
                </div>
                <MathFormula
                  displayMode
                  latex={`K = \\frac{1}{2}mv^2 = \\frac{1}{2}(${params.mass.toFixed(1)})(${simState.v.toFixed(2)})^2 = ${derived.kEnergy.toFixed(2)}\\text{ J}`}
                />
              </div>

              {params.mode === 'gravity-well' ? (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="mb-1 text-[11px] font-semibold text-violet-400">
                    Topic 3.3 · Universal Gravitational Potential Energy
                  </div>
                  <MathFormula
                    displayMode
                    latex={`U_g = -\\frac{Gm_1 m_2}{r} = -\\frac{(${GRAVITY_GM.toFixed(0)})(${params.mass.toFixed(1)})}{${derived.yWorld.toFixed(2)}} = ${derived.uGrav.toFixed(2)}\\text{ J}`}
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="mb-1 text-[11px] font-semibold text-violet-400">
                    Topic 3.3 · Gravitational Potential Energy
                  </div>
                  <MathFormula
                    displayMode
                    latex={`\\Delta U_g = mg\\Delta y = (${params.mass.toFixed(1)})(${params.gravity.toFixed(2)})(${derived.yWorld.toFixed(2)}) = ${derived.uGrav.toFixed(2)}\\text{ J}`}
                  />
                </div>
              )}

              {params.mode === 'spring-ramp' && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                  <div className="mb-1 text-[11px] font-semibold text-emerald-400">
                    Topic 3.3 · Elastic Potential Energy
                  </div>
                  <MathFormula
                    displayMode
                    latex={`U_s = \\frac{1}{2}k(\\Delta x)^2 = \\frac{1}{2}(${params.springK.toFixed(0)})(${derived.springCompression.toFixed(2)})^2 = ${derived.uSpring.toFixed(2)}\\text{ J}`}
                  />
                </div>
              )}

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-amber-400">
                  Topic 3.4 · Conservation of Energy
                </div>
                <MathFormula
                  displayMode
                  latex={`E_{\\text{mech}} = K + U_g + U_s = ${derived.eMech.toFixed(2)}\\text{ J}`}
                />
                <MathFormula
                  displayMode
                  latex={`E_{\\text{mech}} + E_{\\text{th}} = ${derived.eMech.toFixed(2)} + ${simState.eThermal.toFixed(2)} = ${derived.eTotalWithThermal.toFixed(2)}\\text{ J}`}
                />
              </div>
            </div>
          )}

          {activeTab === 'prompts' && <LabPromptsPanel labId="lab-3-1" prompts={lab.prompts} />}
        </div>
      </aside>
    </div>
  );
}
