import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  computeDopplerPolarDerived,
  DEFAULT_DOPPLER_POLAR_PARAMS,
  type DopplerPolarMode,
  type DopplerPolarParams,
} from '../physics/unit14/dopplerPolarization';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { DopplerPolarScene } from '../scenes/unit14/DopplerPolarScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

export function Unit14DopplerPolarLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-14-2')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<DopplerPolarParams>(DEFAULT_DOPPLER_POLAR_PARAMS);
  const [simTime, setSimTime] = useState(0);
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  useEffect(() => {
    markLabInProgress('lab-14-2');
  }, [markLabInProgress]);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;
      setSimTime((t) => t + dt);
      setParams((prev) => {
        if (prev.mode !== 'polarization') return prev;
        return {
          ...prev,
          analyzerAngleDeg: Number(((prev.analyzerAngleDeg + dt * 28) % 360).toFixed(1)),
        };
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const updateParam = useCallback(
    <K extends keyof DopplerPolarParams>(key: K, value: DopplerPolarParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const derived = useMemo(() => computeDopplerPolarDerived(params), [params]);

  const malusCurve = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let deg = 0; deg <= 360; deg += 5) {
      const d = computeDopplerPolarDerived({ ...params, analyzerAngleDeg: deg });
      pts.push({ x: deg, y: d.iAfterAnalyzer });
    }
    return pts;
  }, [params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-14-3', label: 'Next: Lab 14.3 (Double-Slit Optics)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(modeId) => setParams((p) => ({ ...p, mode: modeId as DopplerPolarMode }))}
      driftIsWarning={params.mode === 'doppler' && derived.isSupersonic}
      driftBadge={
        params.mode === 'doppler' ? (
          <span>
            Mach {derived.machNumber.toFixed(2)} {derived.isSupersonic ? '(Sonic Boom)' : '(Subsonic)'}
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <MathFormula latex="I_2/I_0 =" />
            <span className="font-mono-num">{(derived.transmissionFraction * 100).toFixed(1)}%</span>
          </span>
        )
      }
      cameraPosition={params.mode === 'doppler' ? [0, 6.2, 5.4] : [0.3, 2.5, 7.0]}
      cameraTarget={[0, params.mode === 'doppler' ? 0.35 : 1.15, 0]}
      cameraDistance={7.6}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={() => {
        setRunning(false);
        setSimTime((t) => t + 0.08);
        if (params.mode === 'polarization') {
          updateParam('analyzerAngleDeg', (params.analyzerAngleDeg + 15) % 360);
        }
      }}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => {
        setSimTime(0);
        setParams((p) => ({ ...DEFAULT_DOPPLER_POLAR_PARAMS, mode: p.mode }));
      }}
      showVectors={true}
      onToggleVectors={() => {}}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams({ ...DEFAULT_DOPPLER_POLAR_PARAMS, ...(loaded as Partial<DopplerPolarParams>) })
      }
      telemetryHud={
        params.mode === 'doppler' ? (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="f_s =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {params.sourceFreqHz.toFixed(0)} Hz
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="f_{\text{front}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.freqFrontHz !== null ? `${derived.freqFrontHz.toFixed(0)} Hz` : 'Shock'}
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="f_{\text{back}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-indigo-300">
                {derived.freqBackHz.toFixed(0)} Hz
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="I_0 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                {params.incidentIntensity.toFixed(0)} W/m²
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="I_1 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.iAfterPolarizer1.toFixed(1)} W/m²
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="I_2 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.iAfterAnalyzer.toFixed(1)} W/m²
              </span>
            </span>
          </>
        )
      }
      sceneContent={
        <DopplerPolarScene
          params={params}
          derived={derived}
          simTime={simTime}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        params.mode === 'doppler' ? (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Moving Acoustic Emitter
            </div>
            <ParamControl
              id="u14d-vs"
              label="Source Speed"
              symbolLatex="v_s"
              value={params.sourceSpeedMS}
              min={0}
              max={360}
              step={10}
              unit="m/s"
              cedTag="14.5.A"
              onChange={(v) => updateParam('sourceSpeedMS', v)}
            />
            <ParamControl
              id="u14d-fs"
              label="Emitted Frequency"
              symbolLatex="f_s"
              value={params.sourceFreqHz}
              min={200}
              max={800}
              step={20}
              unit="Hz"
              cedTag="14.5.A"
              onChange={(v) => updateParam('sourceFreqHz', v)}
            />
          </div>
        ) : (
          <div className="space-y-3">
            <EnergyBarChart
              title="Polarizer Stage Intensity"
              unitLabel="W/m²"
              maxScale={200}
              bars={[
                { label: 'I0', latex: 'I_0', value: params.incidentIntensity, color: '#38BDF8' },
                { label: 'I1', latex: 'I_1', value: derived.iAfterPolarizer1, color: '#FBBF24' },
                { label: 'I2', latex: 'I_2', value: derived.iAfterAnalyzer, color: '#34D399' },
              ]}
            />
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="font-display text-xs font-bold text-[var(--text-primary)]">
                Malus Polarizer &amp; Analyzer
              </div>
              <ParamControl
                id="u14p-th"
                label="Analyzer Angle"
                symbolLatex="\theta"
                value={params.analyzerAngleDeg}
                min={0}
                max={360}
                step={5}
                unit="°"
                cedTag="14.3.B"
                onChange={(v) => {
                  setRunning(false);
                  updateParam('analyzerAngleDeg', v);
                }}
              />
              <ParamControl
                id="u14p-i0"
                label="Incident Intensity"
                symbolLatex="I_0"
                value={params.incidentIntensity}
                min={20}
                max={200}
                step={10}
                unit="W/m²"
                cedTag="14.3.A"
                onChange={(v) => updateParam('incidentIntensity', v)}
              />
            </div>
          </div>
        )
      }
      graphsTab={
        <LiveCanvasGraph
          title="Malus’s Law Transmitted Intensity I₂(θ)"
          xLabel="Analyzer Angle θ (°)"
          yLabel="Intensity (W/m²)"
          xRange={[0, 360]}
          traces={[
            {
              label: 'I2',
              latex: 'I_2(\\theta)',
              color: '#34D399',
              unit: 'W/m²',
              values: malusCurve,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Doppler Effect &amp; Malus’s Law [14.3.B, 14.5.A]
            </div>
            <MathFormula
              latex="f_{\text{obs}} = f_s\frac{v \pm v_o}{v \mp v_s}, \quad I_1 = \frac{1}{2}I_0, \quad I_2 = I_1\cos^2\theta"
              displayMode
            />
          </div>
        </div>
      }
    />
  );
}
