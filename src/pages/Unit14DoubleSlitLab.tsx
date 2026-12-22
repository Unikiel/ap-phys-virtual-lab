import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  computeDoubleSlitDerived,
  DEFAULT_DOUBLE_SLIT_PARAMS,
  evaluateFraunhoferIntensity,
  type DoubleSlitParams,
  type SlitApertureType,
} from '../physics/unit14/doubleSlit';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { DoubleSlitScene } from '../scenes/unit14/DoubleSlitScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

export function Unit14DoubleSlitLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-14-3')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<DoubleSlitParams>(DEFAULT_DOUBLE_SLIT_PARAMS);
  const [wavePhase, setWavePhase] = useState(0);
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);

  useEffect(() => {
    markLabInProgress('lab-14-3');
  }, [markLabInProgress]);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;
      setWavePhase((ph) => (ph + dt * 0.45) % 1);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const updateParam = useCallback(
    <K extends keyof DoubleSlitParams>(key: K, value: DoubleSlitParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const derived = useMemo(() => computeDoubleSlitDerived(params), [params]);

  const intensityProfile = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let y = -120; y <= 120; y += 2) {
      pts.push({ x: y, y: evaluateFraunhoferIntensity(y, params) });
    }
    return pts;
  }, [params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-14-4', label: 'Next: Lab 14.4 (Thin-Film Chamber)' }}
      onSwitchLab={onSwitchLab}
      activeMode="double-slit"
      onModeChange={() => {}}
      driftBadge={
        params.apertureType === 'double-slit' ? (
          <span className="flex items-center gap-1">
            <MathFormula latex="\Delta y =" />
            <span className="font-mono-num">{derived.fringeSpacingMm.toFixed(1)} mm</span>
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <MathFormula latex="w_0 =" />
            <span className="font-mono-num">{derived.centralWidthMm.toFixed(1)} mm</span>
          </span>
        )
      }
      cameraPosition={[-1.8, 3.4, 6.4]}
      cameraTarget={[0, 1.25, 0]}
      cameraDistance={7.4}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={() => {
        setRunning(false);
        setWavePhase((ph) => (ph + 0.08) % 1);
      }}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => setParams(DEFAULT_DOUBLE_SLIT_PARAMS)}
      showVectors={true}
      onToggleVectors={() => {}}
      showVectorLabels={true}
      onToggleVectorLabels={() => {}}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams(() => {
          const next = { ...DEFAULT_DOUBLE_SLIT_PARAMS, ...(loaded as Partial<DoubleSlitParams>) };
          if (next.apertureType === 'double-slit') {
            next.slitWidthUm = Math.min(next.slitWidthUm, Math.min(18, next.slitSepUm - 2));
          }
          return next;
        })
      }
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="\lambda =" className="text-[var(--text-muted)]" />
            <span
              className="font-mono-num font-semibold"
              style={{ color: derived.spectralHex }}
            >
              {params.wavelengthNm} nm
            </span>
          </span>
          {params.apertureType === 'double-slit' ? (
            <>
              <span className="flex items-center gap-1">
                <MathFormula latex="\Delta y =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-sky-400">
                  {derived.fringeSpacingMm.toFixed(1)} mm
                </span>
              </span>
              <span className="flex items-center gap-1">
                <MathFormula latex="\theta_1 =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-amber-300">
                  {derived.firstOrderAngleDeg.toFixed(2)}°
                </span>
              </span>
            </>
          ) : (
            <>
              <span className="flex items-center gap-1">
                <MathFormula latex="w_0 =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-sky-400">
                  {derived.centralWidthMm.toFixed(1)} mm
                </span>
              </span>
              <span className="flex items-center gap-1">
                <MathFormula latex="\theta_1 =" className="text-[var(--text-muted)]" />
                <span className="font-mono-num font-semibold text-amber-300">
                  {derived.singleSlitFirstMinAngleDeg.toFixed(2)}°
                </span>
              </span>
            </>
          )}
        </>
      }
      sceneContent={
        <DoubleSlitScene params={params} derived={derived} wavePhase={wavePhase} />
      }
      controlsTab={
        <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <div className="font-display text-xs font-bold text-[var(--text-primary)]">
            Aperture Geometry &amp; Laser Wavelength
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['double-slit', 'Young’s Double Slit'],
                ['single-slit', 'Single Slit'],
              ] as [SlitApertureType, string][]
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() =>
                  setParams((prev) => ({
                    ...prev,
                    apertureType: t,
                    slitWidthUm:
                      t === 'double-slit'
                        ? Math.min(prev.slitWidthUm, Math.min(18, prev.slitSepUm - 2))
                        : prev.slitWidthUm,
                  }))
                }
                className={`rounded-lg py-1.5 text-xs font-semibold ${
                  params.apertureType === t
                    ? 'bg-emerald-400 text-slate-950'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <ParamControl
            id="u14ds-lam"
            label="Laser Wavelength"
            symbolLatex="\lambda"
            value={params.wavelengthNm}
            min={380}
            max={700}
            step={4}
            unit="nm"
            cedTag="14.4.A"
            onChange={(v) => updateParam('wavelengthNm', v)}
          />
          {params.apertureType === 'double-slit' && (
            <ParamControl
              id="u14ds-d"
              label="Slit Separation"
              symbolLatex="d"
              value={params.slitSepUm}
              min={15}
              max={80}
              step={1}
              unit="μm"
              unitLatex="\mu\text{m}"
              cedTag="14.8.A"
              onChange={(v) =>
                setParams((prev) => ({
                  ...prev,
                  slitSepUm: v,
                  slitWidthUm: Math.min(prev.slitWidthUm, Math.min(18, v - 2)),
                }))
              }
            />
          )}
          <ParamControl
            id="u14ds-a"
            label="Single-Slit Width"
            symbolLatex="a"
            value={params.slitWidthUm}
            min={3}
            max={params.apertureType === 'double-slit' ? Math.min(18, params.slitSepUm - 2) : 18}
            step={1}
            unit="μm"
            unitLatex="\mu\text{m}"
            cedTag="14.7.A"
            onChange={(v) => updateParam('slitWidthUm', v)}
          />
          <ParamControl
            id="u14ds-l"
            label="Screen Distance"
            symbolLatex="L"
            value={params.screenDistM}
            min={1.0}
            max={3.5}
            step={0.1}
            unit="m"
            cedTag="14.8.A"
            onChange={(v) => updateParam('screenDistM', v)}
          />
          {params.apertureType === 'double-slit' && (
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Single-Slit Diffraction Envelope
              </span>
              <button
                type="button"
                onClick={() => updateParam('envelopeEnabled', !params.envelopeEnabled)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  params.envelopeEnabled
                    ? 'bg-sky-400 text-slate-950'
                    : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {params.envelopeEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          )}
        </div>
      }
      graphsTab={
        <LiveCanvasGraph
          title="Far-Field Screen Intensity I(y)"
          xLabel="Screen Position y (mm)"
          yLabel="Relative Intensity I / I₀"
          xRange={[-120, 120]}
          traces={[
            {
              label: 'I',
              latex: 'I(y)/I_0',
              color: derived.spectralHex,
              unit: '',
              values: intensityProfile,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Double-Slit Maxima &amp; Single-Slit Minima [14.7.A, 14.8.A]
            </div>
            <MathFormula
              latex="d\sin\theta = m\lambda, \quad \Delta y \approx \frac{\lambda L}{d}, \quad a\sin\theta = m\lambda"
              displayMode
            />
          </div>
        </div>
      }
    />
  );
}
