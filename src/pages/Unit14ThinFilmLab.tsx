import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeThinFilmDerived,
  DEFAULT_THIN_FILM_PARAMS,
  evaluateThinFilmReflectance,
  THIN_FILM_PRESETS,
  type ThinFilmParams,
  type ThinFilmPresetId,
} from '../physics/unit14/thinFilm';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { ThinFilmScene } from '../scenes/unit14/ThinFilmScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

export function Unit14ThinFilmLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-14-4')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<ThinFilmParams>(DEFAULT_THIN_FILM_PARAMS);
  const [wavePhase, setWavePhase] = useState(0);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectorLabels, setShowVectorLabels] = useState(true);
  const sweepDirRef = useRef<1 | -1>(1);

  useEffect(() => {
    markLabInProgress('lab-14-4');
  }, [markLabInProgress]);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;
      setWavePhase((ph) => (ph + dt * 1.4) % 1);
      setParams((prev) => {
        let nextT = prev.thicknessNm + sweepDirRef.current * 85 * dt;
        if (nextT >= 550) {
          nextT = 550;
          sweepDirRef.current = -1;
        } else if (nextT <= 15) {
          nextT = 15;
          sweepDirRef.current = 1;
        }
        return { ...prev, thicknessNm: Math.round(nextT) };
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const updateParam = useCallback(
    <K extends keyof ThinFilmParams>(key: K, value: ThinFilmParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const applyPreset = useCallback((id: ThinFilmPresetId) => {
    const preset = THIN_FILM_PRESETS[id];
    setParams((prev) => ({
      ...prev,
      preset: id,
      n1: preset.n1,
      n2: preset.n2,
      n3: preset.n3,
      thicknessNm: preset.thicknessNm,
    }));
  }, []);

  const derived = useMemo(() => computeThinFilmDerived(params), [params]);

  const spectrumCurve = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let lam = 380; lam <= 700; lam += 4) {
      pts.push({ x: lam, y: evaluateThinFilmReflectance(lam, params) * 100 });
    }
    return pts;
  }, [params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-14-1', label: 'Back to Lab 14.1 (Standing Waves)' }}
      onSwitchLab={onSwitchLab}
      activeMode="thin-film"
      onModeChange={() => {}}
      driftIsWarning={derived.reflectance <= 0.15}
      driftBadge={<span>{derived.interferenceState}</span>}
      cameraPosition={[0.2, 2.6, 6.8]}
      cameraTarget={[0, 1.25, 0]}
      cameraDistance={7.2}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={() => {
        setRunning(false);
        setWavePhase((ph) => (ph + 0.12) % 1);
        updateParam('thicknessNm', Math.min(550, params.thicknessNm + 15));
      }}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => {
        setRunning(false);
        sweepDirRef.current = 1;
        setParams(DEFAULT_THIN_FILM_PARAMS);
      }}
      showVectors={true}
      onToggleVectors={() => {}}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams({ ...DEFAULT_THIN_FILM_PARAMS, ...(loaded as Partial<ThinFilmParams>) })
      }
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="2n_2 t =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {derived.opticalPathDiffNm.toFixed(0)} nm
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="R(\lambda) =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {(derived.reflectance * 100).toFixed(0)}%
            </span>
          </span>
          <span className="flex items-center gap-1">
            <span>Net Phase Flips:</span>
            <span className="font-mono-num font-semibold text-rose-400">
              {derived.netPhaseFlips}π
            </span>
          </span>
        </>
      }
      sceneContent={
        <ThinFilmScene
          params={params}
          derived={derived}
          wavePhase={wavePhase}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <div className="font-display text-xs font-bold text-[var(--text-primary)]">
            Thin-Film Coating &amp; Thickness
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(Object.keys(THIN_FILM_PRESETS) as ThinFilmPresetId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => applyPreset(id)}
                className={`rounded-md px-1.5 py-1.5 text-[10px] font-semibold ${
                  params.preset === id
                    ? 'bg-amber-400 text-slate-950'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                {id === 'soap' ? 'Soap Film' : id === 'ar-coating' ? 'AR Lens' : 'Oil/Water'}
              </button>
            ))}
          </div>
          <ParamControl
            id="u14tf-t"
            label="Film Thickness"
            symbolLatex="t"
            value={params.thicknessNm}
            min={10}
            max={600}
            step={5}
            unit="nm"
            cedTag="14.9.A"
            onChange={(v) => updateParam('thicknessNm', v)}
          />
          <ParamControl
            id="u14tf-lam"
            label="Probe Wavelength"
            symbolLatex="\lambda"
            value={params.wavelengthNm}
            min={380}
            max={700}
            step={4}
            unit="nm"
            cedTag="14.9.A"
            onChange={(v) => updateParam('wavelengthNm', v)}
          />
          <ParamControl
            id="u14tf-n2"
            label="Film Index"
            symbolLatex="n_2"
            value={params.n2}
            min={1.2}
            max={1.8}
            step={0.01}
            unit=""
            cedTag="14.9.A"
            onChange={(v) => updateParam('n2', v)}
          />
          <ParamControl
            id="u14tf-n3"
            label="Substrate Index"
            symbolLatex="n_3"
            value={params.n3}
            min={1.0}
            max={1.8}
            step={0.01}
            unit=""
            cedTag="14.9.A"
            onChange={(v) => updateParam('n3', v)}
          />
        </div>
      }
      graphsTab={
        <LiveCanvasGraph
          title="Spectral Reflectance R(λ) Across Visible Light"
          xLabel="Wavelength λ (nm)"
          yLabel="Reflectance (%)"
          xRange={[380, 700]}
          traces={[
            {
              label: 'R',
              latex: 'R(\\lambda)',
              color: derived.probeHex,
              unit: '%',
              values: spectrumCurve,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Thin-Film Path &amp; Phase Conditions [14.9.A]
            </div>
            <MathFormula
              latex={
                derived.netPhaseFlips === 1
                  ? '2n_2 t = \\left(m + \\frac{1}{2}\\right)\\lambda \\;(\\text{Constructive}), \\quad 2n_2 t = m\\lambda \\;(\\text{Destructive})'
                  : '2n_2 t = m\\lambda \\;(\\text{Constructive}), \\quad 2n_2 t = \\left(m + \\frac{1}{2}\\right)\\lambda \\;(\\text{Destructive})'
              }
              displayMode
            />
          </div>
        </div>
      }
    />
  );
}
