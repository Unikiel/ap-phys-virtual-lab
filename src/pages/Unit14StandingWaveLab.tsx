import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeStandingWaveDerived,
  DEFAULT_STANDING_WAVE_PARAMS,
  evaluateBeatDisplacement,
  type StandingWaveParams,
  type WaveLabMode,
} from '../physics/unit14/standingWaves';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { StandingWaveScene } from '../scenes/unit14/StandingWaveScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

export function Unit14StandingWaveLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-14-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<StandingWaveParams>(DEFAULT_STANDING_WAVE_PARAMS);
  const [simTime, setSimTime] = useState(0);
  const [visualPhaseRad, setVisualPhaseRad] = useState(0);
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);

  const derived = useMemo(() => computeStandingWaveDerived(params), [params]);
  const freqRef = useRef(derived.frequencyHz);
  freqRef.current = derived.frequencyHz;

  useEffect(() => {
    markLabInProgress('lab-14-1');
  }, [markLabInProgress]);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;
      setSimTime((t) => t + dt);
      // Visual oscillation frequency scales proportionally to f_n while remaining smooth at 60 FPS
      const visualOmega = Math.min(18, Math.max(2.5, freqRef.current * 0.14));
      setVisualPhaseRad((ph) => (ph + dt * visualOmega) % (Math.PI * 200));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const updateParam = useCallback(
    <K extends keyof StandingWaveParams>(key: K, value: StandingWaveParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  // Live time-domain beat trace at center microphone x = 3.0 m
  const beatCurve = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 360; i++) {
      const t = (i / 360) * 2.0;
      pts.push({ x: t, y: evaluateBeatDisplacement(3.0, t, params) });
    }
    return pts;
  }, [params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-14-2', label: 'Next: Lab 14.2 (Doppler & Polarization)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(modeId) => setParams((p) => ({ ...p, mode: modeId as WaveLabMode }))}
      driftBadge={
        params.mode === 'standing-string' ? (
          <span className="flex items-center gap-1">
            <span>Nodes: {derived.nodeCount} · Antinodes: {derived.antinodeCount}</span>
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <MathFormula latex="f_{\text{beat}} = |f_1 - f_2| =" />
            <span className="font-mono-num">{derived.beatFreqHz.toFixed(2)} Hz</span>
          </span>
        )
      }
      cameraPosition={[0.1, 2.2, 6.4]}
      cameraTarget={[0, 1.2, 0]}
      cameraDistance={6.8}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={() => {
        setRunning(false);
        setSimTime((t) => t + 0.05);
        setVisualPhaseRad((ph) => ph + 0.35);
      }}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => {
        setSimTime(0);
        setVisualPhaseRad(0);
        setParams((p) => ({ ...DEFAULT_STANDING_WAVE_PARAMS, mode: p.mode }));
      }}
      showVectors={true}
      onToggleVectors={() => {}}
      showVectorLabels={true}
      onToggleVectorLabels={() => {}}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams({ ...DEFAULT_STANDING_WAVE_PARAMS, ...(loaded as Partial<StandingWaveParams>) })
      }
      telemetryHud={
        params.mode === 'standing-string' ? (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="v =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                {derived.waveSpeedMS.toFixed(1)} m/s
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="\lambda_n =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.wavelengthM.toFixed(2)} m
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="f_n =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.frequencyHz.toFixed(1)} Hz
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="f_1 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                {params.freq1Hz.toFixed(1)} Hz
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="f_2 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {params.freq2Hz.toFixed(1)} Hz
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="f_{\text{beat}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.beatFreqHz.toFixed(2)} Hz
              </span>
            </span>
          </>
        )
      }
      sceneContent={
        <StandingWaveScene params={params} simTime={simTime} visualPhaseRad={visualPhaseRad} />
      }
      controlsTab={
        params.mode === 'standing-string' ? (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Harmonic Mode &amp; String Parameters
            </div>
            <div className="grid grid-cols-6 gap-1">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => updateParam('harmonicN', n)}
                  className={`rounded-md py-1.5 text-xs font-semibold ${
                    params.harmonicN === n
                      ? 'bg-sky-400 text-slate-950'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  }`}
                >
                  n={n}
                </button>
              ))}
            </div>
            <ParamControl
              id="u14w-ft"
              label="String Tension"
              symbolLatex="F_T"
              value={params.tensionN}
              min={4}
              max={100}
              step={2}
              unit="N"
              cedTag="14.2.A"
              onChange={(v) => updateParam('tensionN', v)}
            />
            <ParamControl
              id="u14w-mu"
              label="Linear Mass Density"
              symbolLatex="\mu"
              value={params.linearDensityKgPerM}
              min={0.005}
              max={0.05}
              step={0.005}
              unit="kg/m"
              cedTag="14.2.A"
              onChange={(v) => updateParam('linearDensityKgPerM', v)}
            />
            <ParamControl
              id="u14w-l"
              label="String Length"
              symbolLatex="L"
              value={params.stringLengthM}
              min={1.2}
              max={3.0}
              step={0.1}
              unit="m"
              cedTag="14.6.A"
              onChange={(v) => updateParam('stringLengthM', v)}
            />
            <ParamControl
              id="u14w-a"
              label="Wave Amplitude"
              symbolLatex="A"
              value={params.amplitudeM}
              min={0.12}
              max={0.45}
              step={0.02}
              unit="m"
              cedTag="14.1.A"
              onChange={(v) => updateParam('amplitudeM', v)}
            />
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Two-Source Acoustic Beats
            </div>
            <ParamControl
              id="u14b-f1"
              label="Source 1 Frequency"
              symbolLatex="f_1"
              value={params.freq1Hz}
              min={4.0}
              max={12.0}
              step={0.5}
              unit="Hz"
              cedTag="14.6.B"
              onChange={(v) => updateParam('freq1Hz', v)}
            />
            <ParamControl
              id="u14b-f2"
              label="Source 2 Frequency"
              symbolLatex="f_2"
              value={params.freq2Hz}
              min={4.0}
              max={12.0}
              step={0.5}
              unit="Hz"
              cedTag="14.6.B"
              onChange={(v) => updateParam('freq2Hz', v)}
            />
          </div>
        )
      }
      graphsTab={
        <LiveCanvasGraph
          title="Acoustic Superposition & Beat Envelope"
          xLabel="Time t (s)"
          yLabel="Amplitude"
          xRange={[0, 2]}
          traces={[
            {
              label: 'y(t)',
              latex: 'y_1(t) + y_2(t)',
              color: '#34D399',
              unit: 'm',
              values: beatCurve,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              String Wave Speed &amp; Standing Harmonics [14.2.A, 14.6.A]
            </div>
            <MathFormula
              latex="v = f\lambda = \sqrt{\frac{F_T}{m/\ell}}, \quad \lambda_n = \frac{2L}{n}, \quad f_n = n\frac{v}{2L}"
              displayMode
            />
            <MathFormula latex="f_{\text{beat}} = |f_1 - f_2|" displayMode />
          </div>
        </div>
      }
    />
  );
}
