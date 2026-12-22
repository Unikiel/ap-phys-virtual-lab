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
  computePowerHoistDerived,
  createInitialPowerHoistState,
  DEFAULT_POWER_HOIST_PARAMS,
  HOIST_TRACK_LENGTH,
  stepPowerHoist,
  type PowerHoistMode,
  type PowerHoistParams,
  type PowerHoistState,
} from '../physics/unit3/powerHoist';
import { getLabById } from '../curriculum/cedData';
import { StudioRig, type CameraPreset } from '../scenes/StudioRig';
import { PowerHoistScene } from '../scenes/unit3/PowerHoistScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { LabPromptsPanel } from '../components/LabPromptsPanel';
import { useProgress } from '../store/progressStore';

interface HoistSample {
  t: number;
  x: number;
  v: number;
  fParallel: number;
  pInst: number;
  pAvg: number;
}

const FIXED_DT = 1 / 240;

export function Unit3PowerHoistLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-3-2')!;
  const { theme, markLabInProgress, presets, savePreset, deletePreset } = useProgress();

  const [params, setParams] = useState<PowerHoistParams>(DEFAULT_POWER_HOIST_PARAMS);
  const [simState, setSimState] = useState<PowerHoistState>(() => createInitialPowerHoistState());
  const [samples, setSamples] = useState<HoistSample[]>([]);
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
    markLabInProgress('lab-3-2');
  }, [markLabInProgress]);

  const handleReset = useCallback(() => {
    const fresh = createInitialPowerHoistState();
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof PowerHoistParams>(key: K, value: PowerHoistParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (key === 'mode') {
          const fresh = createInitialPowerHoistState();
          stateRef.current = fresh;
          setSimState(fresh);
          setSamples([]);
          setRunning(false);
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
        current = stepPowerHoist(current, p, FIXED_DT);
        accumulator -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = current;
        setSimState(current);
        const d = computePowerHoistDerived(current, p);
        setSamples((prev) => {
          const next = [
            ...prev,
            {
              t: current.t,
              x: current.x,
              v: current.v,
              fParallel: d.fParallel,
              pInst: d.pInst,
              pAvg: d.pAvg,
            },
          ];
          return next.length > 360 ? next.slice(next.length - 360) : next;
        });

        if (current.x >= HOIST_TRACK_LENGTH) {
          setRunning(false);
          return;
        }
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
      current = stepPowerHoist(current, p, FIXED_DT);
    }
    stateRef.current = current;
    setSimState(current);
    const d = computePowerHoistDerived(current, p);
    setSamples((prev) => [
      ...prev.slice(-359),
      {
        t: current.t,
        x: current.x,
        v: current.v,
        fParallel: d.fParallel,
        pInst: d.pInst,
        pAvg: d.pAvg,
      },
    ]);
  };

  const derived = useMemo(() => computePowerHoistDerived(simState, params), [simState, params]);
  const labPresets = useMemo(() => presets.filter((p) => p.labId === 'lab-3-2'), [presets]);

  const handleSavePreset = async () => {
    const label = presetName.trim() || `${params.mode} (${params.appliedForce} N)`;
    await savePreset('lab-3-2', label, params.mode, { ...params });
    setPresetName('');
  };

  const workBars = useMemo(
    () => [
      { label: 'Wapp', latex: 'W_{\\text{app}}', value: simState.wApplied, color: '#FACC15' },
      { label: 'dK', latex: '\\Delta K', value: derived.kEnergy, color: '#38BDF8' },
      { label: 'dUg', latex: '\\Delta U_g', value: derived.uGrav, color: '#A78BFA' },
      { label: 'Eth', latex: 'E_{\\text{th}}', value: simState.eThermal, color: '#F97316' },
    ],
    [simState.wApplied, simState.eThermal, derived.kEnergy, derived.uGrav],
  );

  const workChartMaxScale = useMemo(() => {
    const forceAngleRad =
      params.mode === 'power-winch' ? 0 : (params.forceAngleDeg * Math.PI) / 180;
    const fPar0 = params.appliedForce * Math.cos(forceAngleRad);
    const avgFactor = params.mode === 'variable-force' ? 0.6 : 1.0;
    const fullTrackWork = avgFactor * fPar0 * HOIST_TRACK_LENGTH;
    return (
      Math.max(
        20,
        fullTrackWork,
        simState.wApplied,
        derived.kEnergy,
        derived.uGrav,
        simState.eThermal,
      ) * 1.05
    );
  }, [
    params.mode,
    params.appliedForce,
    params.forceAngleDeg,
    simState.wApplied,
    derived.kEnergy,
    derived.uGrav,
    simState.eThermal,
  ]);

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col bg-[var(--bg-canvas)] lg:h-[calc(100dvh-3.5rem)] lg:flex-row lg:overflow-hidden">
      {/* Left 3D Viewport */}
      <div className="relative flex min-w-0 flex-1 flex-col lg:min-h-0">
        <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 py-2 sm:px-4 sm:py-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-400">
                Unit 3 · Topics 3.2, 3.5
              </span>
              <span className="font-mono-num hidden text-[11px] text-[var(--text-muted)] sm:inline">
                LO: 3.2.A, 3.5.A · Work–Energy &amp; Power
              </span>
            </div>
            <h1 className="font-display mt-0.5 text-sm font-bold text-[var(--text-primary)] sm:text-lg">
              {lab.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => onSwitchLab('lab-3-1')}
            className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-sky-400/50 hover:text-[var(--text-primary)] sm:text-xs"
          >
            Switch to Lab 3.1 (Spring-Ramp &amp; Potential)
          </button>
        </div>

        <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-3 py-2 sm:px-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {lab.modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => updateParam('mode', m.id as PowerHoistMode)}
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

          <div className="flex min-h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span className="flex items-center gap-1">
              <MathFormula latex="\Delta K \text{ vs } \sum W" /> Drift:{' '}
              <span className="font-mono-num">{derived.workEnergyDriftPercent.toFixed(3)}%</span>
            </span>
          </div>
        </div>

        {/* Responsive 3D Canvas Container + Docked-on-Mobile / Floating-on-Desktop Transport Bar */}
        <div className="relative flex flex-col lg:min-h-0 lg:flex-1">
          <div className="relative h-[46dvh] min-h-[260px] max-h-[440px] w-full sm:h-[450px] sm:max-h-none lg:h-full lg:flex-1">
            <Canvas shadows dpr={[1, 2]} camera={{ position: [1.5, 3.1, 7.6], fov: 42 }}>
              <StudioRig
                preset={cameraPreset}
                presetVersion={presetVersion}
                target={[3.4, 0.9, 0]}
                distance={7.8}
                isDark={theme === 'dark'}
              />
              <PowerHoistScene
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
                <MathFormula latex="d =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {simState.x.toFixed(2)} m
                </span>
              </span>
              <span className="flex items-center gap-1">
                <MathFormula latex="v =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-cyan-400">
                  {simState.v.toFixed(2)} m/s
                </span>
              </span>
              <span className="flex items-center gap-1">
                <MathFormula latex="W_{\text{app}} =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-amber-300">
                  {simState.wApplied.toFixed(1)} J
                </span>
              </span>
              <span className="flex items-center gap-1">
                <MathFormula latex="P_{\text{inst}} =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-emerald-400">
                  {derived.pInst.toFixed(1)} W
                </span>
              </span>
              <span className="flex items-center gap-1">
                <MathFormula latex="P_{\text{avg}} =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-sky-400">
                  {derived.pAvg.toFixed(1)} W
                </span>
              </span>
            </div>
          </div>

          {/* Playback Bar */}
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
                onClick={handleReset}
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
                title="Work Input vs. Energy Transfer"
                bars={workBars}
                maxScale={workChartMaxScale}
              />

              <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                    Real-Time Physical Parameters
                  </span>
                  <span className="text-[10px] text-emerald-400">Live updates active</span>
                </div>

                <ParamControl
                  id="hoist-mass"
                  label="Sled / Load Mass"
                  symbolLatex="m"
                  value={params.mass}
                  min={1}
                  max={25}
                  step={0.5}
                  unit="kg"
                  cedTag="3.2.A.4"
                  onChange={(v) => updateParam('mass', v)}
                />
                <ParamControl
                  id="hoist-force"
                  label="Applied Force"
                  symbolLatex="F_{\text{app}}"
                  value={params.appliedForce}
                  min={0}
                  max={200}
                  step={2}
                  unit="N"
                  cedTag="3.2.A.3"
                  onChange={(v) => updateParam('appliedForce', v)}
                />

                {params.mode !== 'power-winch' ? (
                  <ParamControl
                    id="forceAngle"
                    label="Rope Pull Angle"
                    symbolLatex="\theta"
                    value={params.forceAngleDeg}
                    min={0}
                    max={75}
                    step={1}
                    unit="deg"
                    unitLatex="^\circ"
                    cedTag="3.2.A.3"
                    onChange={(v) => updateParam('forceAngleDeg', v)}
                  />
                ) : (
                  <ParamControl
                    id="inclineDeg"
                    label="Hoist Incline Angle"
                    symbolLatex="\phi"
                    value={params.inclineDeg}
                    min={0}
                    max={60}
                    step={1}
                    unit="deg"
                    unitLatex="^\circ"
                    cedTag="3.5.A.1"
                    onChange={(v) => updateParam('inclineDeg', v)}
                  />
                )}
              </div>

              <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="font-display text-xs font-bold text-[var(--text-primary)]">
                  Real-World Effects &amp; Idealizations
                </div>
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
                    id="hoist-muK"
                    label="Friction Coefficient"
                    symbolLatex="\mu_k"
                    value={params.muK}
                    min={0.02}
                    max={0.45}
                    step={0.01}
                    unit="—"
                    cedTag="3.2.A.1.iv"
                    onChange={(v) => updateParam('muK', v)}
                  />
                )}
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
                    id="hoist-drag"
                    label="Drag Coefficient"
                    symbolLatex="c_d"
                    value={params.dragCoeff}
                    min={0.02}
                    max={0.5}
                    step={0.02}
                    unit="kg/m"
                    unitLatex="\text{kg/m}"
                    cedTag="3.2.A.1.iv"
                    onChange={(v) => updateParam('dragCoeff', v)}
                  />
                )}
                <ul className="list-disc space-y-1 pl-4 pt-1 text-[11px] text-[var(--text-muted)]">
                  {lab.idealizations.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="font-display text-xs font-bold text-[var(--text-primary)]">
                  Saved Parameter Presets
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="Name this setup (e.g. 60° Pull Test)"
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
                              ...DEFAULT_POWER_HOIST_PARAMS,
                              ...(pre.params as Partial<PowerHoistParams>),
                            };
                            setParams(loaded);
                            handleReset();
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
              <LiveCanvasGraph
                title="Force vs. Displacement — Shaded Area = Work (3.2.A.5)"
                xLabel="Displacement x (m)"
                yLabel="Parallel Force (N)"
                xRange={[0, HOIST_TRACK_LENGTH]}
                traces={[
                  {
                    label: 'F_par',
                    latex: 'F_{\\parallel}',
                    color: '#FACC15',
                    unit: 'N',
                    fillArea: true,
                    values: samples.map((s) => ({ x: s.x, y: s.fParallel })),
                  },
                ]}
              />

              <LiveCanvasGraph
                title="Instantaneous vs. Average Power (3.5.A)"
                xLabel="Time t (s)"
                yLabel="Power (W)"
                traces={[
                  {
                    label: 'P_inst',
                    latex: 'P_{\\text{inst}}',
                    color: '#34D399',
                    unit: 'W',
                    values: samples.map((s) => ({ x: s.t, y: s.pInst })),
                  },
                  {
                    label: 'P_avg',
                    latex: 'P_{\\text{avg}}',
                    color: '#38BDF8',
                    unit: 'W',
                    values: samples.map((s) => ({ x: s.t, y: s.pAvg })),
                  },
                ]}
              />
            </>
          )}

          {activeTab === 'equations' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-amber-400">
                  Topic 3.2 · Work Done by Applied Force
                </div>
                <MathFormula
                  displayMode
                  latex={`F_{\\parallel} = F\\cos\\theta = (${derived.fAppliedMag.toFixed(1)})\\cos(${(
                    (derived.forceAngleRad * 180) /
                    Math.PI
                  ).toFixed(0)}^\\circ) = ${derived.fParallel.toFixed(2)}\\text{ N}`}
                />
                <MathFormula
                  displayMode
                  latex={`W_{\\text{app}} = \\text{Area}(F_{\\parallel}\\text{ vs. }x) = ${simState.wApplied.toFixed(2)}\\text{ J}`}
                />
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-sky-400">
                  Topic 3.2 · Work–Energy Theorem
                </div>
                <MathFormula
                  displayMode
                  latex={`\\Delta K = \\sum W \\implies \\frac{1}{2}(${params.mass.toFixed(1)})(${simState.v.toFixed(2)})^2 = ${derived.kEnergy.toFixed(2)}\\text{ J} \\approx ${simState.wNet.toFixed(2)}\\text{ J}`}
                />
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="mb-1 text-[11px] font-semibold text-emerald-400">
                  Topic 3.5 · Average &amp; Instantaneous Power
                </div>
                <MathFormula
                  displayMode
                  latex={`P_{\\text{avg}} = \\frac{W}{\\Delta t} = \\frac{${simState.wApplied.toFixed(1)}}{${Math.max(simState.t, 0.01).toFixed(2)}} = ${derived.pAvg.toFixed(2)}\\text{ W}`}
                />
                <MathFormula
                  displayMode
                  latex={`P_{\\text{inst}} = F_{\\parallel} v = (${derived.fParallel.toFixed(1)})(${simState.v.toFixed(2)}) = ${derived.pInst.toFixed(2)}\\text{ W}`}
                />
              </div>
            </div>
          )}

          {activeTab === 'prompts' && <LabPromptsPanel labId="lab-3-2" prompts={lab.prompts} />}
        </div>
      </aside>
    </div>
  );
}
