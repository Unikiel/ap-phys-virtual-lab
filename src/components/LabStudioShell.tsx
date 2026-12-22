import { useMemo, useState, type ReactNode } from 'react';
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
import type { LabDefinition } from '../curriculum/types';
import { StudioRig, type CameraPreset } from '../scenes/StudioRig';
import { LabPromptsPanel } from './LabPromptsPanel';
import { useProgress } from '../store/progressStore';

interface LabStudioShellProps {
  lab: LabDefinition;
  siblingLab?: { id: string; label: string };
  onSwitchLab: (labId: string) => void;
  activeMode: string;
  onModeChange: (modeId: string) => void;
  driftBadge: ReactNode;
  driftIsWarning?: boolean;
  telemetryHud: ReactNode;
  cameraPosition?: [number, number, number];
  cameraTarget?: [number, number, number];
  cameraDistance?: number;
  running: boolean;
  onToggleRun: () => void;
  onStep: () => void;
  slowMo: boolean;
  onToggleSlowMo: () => void;
  onReset: () => void;
  showVectors: boolean;
  onToggleVectors: () => void;
  showVectorLabels: boolean;
  onToggleVectorLabels: () => void;
  sceneContent: ReactNode;
  controlsTab: ReactNode;
  graphsTab: ReactNode;
  equationsTab: ReactNode;
  currentParams: Record<string, number | boolean | string>;
  onLoadPreset: (params: Record<string, number | boolean | string>) => void;
}

export function LabStudioShell({
  lab,
  siblingLab,
  onSwitchLab,
  activeMode,
  onModeChange,
  driftBadge,
  driftIsWarning = false,
  telemetryHud,
  cameraPosition = [0.8, 3.0, 6.8],
  cameraTarget = [2.2, 0.85, 0],
  cameraDistance = 6.8,
  running,
  onToggleRun,
  onStep,
  slowMo,
  onToggleSlowMo,
  onReset,
  showVectors,
  onToggleVectors,
  showVectorLabels,
  onToggleVectorLabels,
  sceneContent,
  controlsTab,
  graphsTab,
  equationsTab,
  currentParams,
  onLoadPreset,
}: LabStudioShellProps) {
  const { theme, presets, savePreset, deletePreset } = useProgress();
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('orbit');
  const [presetVersion, setPresetVersion] = useState(0);
  const [activeTab, setActiveTab] = useState<'controls' | 'graphs' | 'equations' | 'prompts'>(
    'controls',
  );
  const [presetName, setPresetName] = useState('');

  const labPresets = useMemo(() => presets.filter((p) => p.labId === lab.id), [presets, lab.id]);

  const handleSavePreset = async () => {
    const label = presetName.trim() || `${activeMode} preset`;
    await savePreset(lab.id, label, activeMode, currentParams);
    setPresetName('');
  };

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col bg-[var(--bg-canvas)] lg:h-[calc(100dvh-3.5rem)] lg:flex-row lg:overflow-hidden">
      {/* Left 3D Viewport Area */}
      <div className="relative flex min-w-0 flex-1 flex-col lg:min-h-0">
        {/* Header */}
        <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 py-2 sm:px-4 sm:py-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span
                className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                  lab.courseId === 'ap1'
                    ? 'bg-sky-500/15 text-sky-400'
                    : 'bg-amber-500/15 text-amber-400'
                }`}
              >
                Unit {lab.unitNumber} · Topics {lab.topicCodes.join(', ')}
              </span>
              <span className="font-mono-num hidden text-[11px] text-[var(--text-muted)] sm:inline">
                LO: {lab.loCodes.join(', ')}
              </span>
            </div>
            <h1 className="font-display mt-0.5 text-sm font-bold text-[var(--text-primary)] sm:text-lg">
              {lab.title}
            </h1>
          </div>

          {siblingLab && (
            <button
              type="button"
              onClick={() => onSwitchLab(siblingLab.id)}
              className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-sky-400/50 hover:text-[var(--text-primary)] sm:text-xs"
            >
              {siblingLab.label}
            </button>
          )}
        </div>

        {/* Mode Selector & Drift Pill */}
        <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-3 py-2 sm:px-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {lab.modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onModeChange(m.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  activeMode === m.id
                    ? 'bg-sky-500 font-semibold text-slate-950'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div
            className={`flex min-h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] ${
              driftIsWarning
                ? 'border-amber-500/35 bg-amber-500/10 text-amber-300'
                : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            {driftBadge}
          </div>
        </div>

        {/* Responsive 3D Canvas Container + Docked-on-Mobile / Floating-on-Desktop Transport Bar */}
        <div className="relative flex flex-col lg:min-h-0 lg:flex-1">
          <div className="relative h-[46dvh] min-h-[260px] max-h-[440px] w-full sm:h-[450px] sm:max-h-none lg:h-full lg:flex-1">
            <Canvas shadows dpr={[1, 2]} camera={{ position: cameraPosition, fov: 42 }}>
              <StudioRig
                preset={cameraPreset}
                presetVersion={presetVersion}
                target={cameraTarget}
                distance={cameraDistance}
                isDark={theme === 'dark'}
              />
              {sceneContent}
            </Canvas>

            {/* Compact Telemetry HUD */}
            <div className="pointer-events-none absolute left-2.5 right-2.5 top-2.5 flex max-w-[calc(100%-1.25rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/82 px-2.5 py-1.5 text-[11px] backdrop-blur-md sm:left-3 sm:right-auto sm:top-3 sm:max-w-[calc(100%-1.5rem)] sm:gap-x-4 sm:px-3 sm:text-xs [&>*]:min-h-5 [&>*]:whitespace-nowrap">
              {telemetryHud}
            </div>
          </div>

          {/* Playback & Camera Transport Bar (docked below canvas on mobile so it never hides the 3D rig; floating on md+) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 py-2 md:absolute md:bottom-3 md:left-3 md:right-3 md:rounded-xl md:border md:shadow-xl md:backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleRun}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-300"
              >
                {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {running ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={onStep}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] hover:border-sky-400/50"
                title="Advance one fixed frame"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Step
              </button>
              <button
                type="button"
                onClick={onToggleSlowMo}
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
                onClick={onReset}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] hover:border-sky-400/50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleVectors}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs sm:px-2.5 ${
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
                  onClick={onToggleVectorLabels}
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
              {controlsTab}

              {/* Idealizations */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="font-display mb-1.5 text-xs font-bold text-[var(--text-primary)]">
                  Stated Idealizations
                </div>
                <ul className="list-disc space-y-1 pl-4 text-[11px] text-[var(--text-muted)]">
                  {lab.idealizations.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              {/* Save / Load Presets (Local + Neon) */}
              <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="font-display text-xs font-bold text-[var(--text-primary)]">
                  Saved Parameter Presets
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="Name this experiment setup..."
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
                          onClick={() => onLoadPreset(pre.params)}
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

          {activeTab === 'graphs' && graphsTab}
          {activeTab === 'equations' && equationsTab}
          {activeTab === 'prompts' && <LabPromptsPanel labId={lab.id} prompts={lab.prompts} />}
        </div>
      </aside>
    </div>
  );
}
