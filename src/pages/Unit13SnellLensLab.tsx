import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeSnellLensDerived,
  DEFAULT_SNELL_LENS_PARAMS,
  type LensType,
  type SnellLensMode,
  type SnellLensParams,
} from '../physics/unit13/snellLens';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { SnellLensScene } from '../scenes/unit13/SnellLensScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

const MEDIA = [
  { label: 'Air (1.00)', n: 1.0 },
  { label: 'Water (1.33)', n: 1.33 },
  { label: 'Glass (1.50)', n: 1.5 },
  { label: 'Diamond (2.42)', n: 2.42 },
];

export function Unit13SnellLensLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-13-2')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<SnellLensParams>(DEFAULT_SNELL_LENS_PARAMS);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);
  const sweepDirRef = useRef<1 | -1>(1);

  useEffect(() => {
    markLabInProgress('lab-13-2');
  }, [markLabInProgress]);

  // Dynamic Play sweep: sweeps θ_1 across θ_c in Snell mode, or sweeps s_o across F in Thin-Lens mode
  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;
      setParams((prev) => {
        if (prev.mode === 'snell-tank') {
          let nextAng = prev.incidentAngleDeg + sweepDirRef.current * 18 * dt;
          if (nextAng >= 80) {
            nextAng = 80;
            sweepDirRef.current = -1;
          } else if (nextAng <= 5) {
            nextAng = 5;
            sweepDirRef.current = 1;
          }
          return { ...prev, incidentAngleDeg: Number(nextAng.toFixed(1)) };
        }
        let nextSo = prev.objectDistM + sweepDirRef.current * 0.65 * dt;
        if (nextSo >= 3.2) {
          nextSo = 3.2;
          sweepDirRef.current = -1;
        } else if (nextSo <= 0.45) {
          nextSo = 0.45;
          sweepDirRef.current = 1;
        }
        return { ...prev, objectDistM: Number(nextSo.toFixed(2)) };
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const handleStep = useCallback(() => {
    setRunning(false);
    setParams((prev) => {
      if (prev.mode === 'snell-tank') {
        let nextAng = prev.incidentAngleDeg + sweepDirRef.current * 4;
        if (nextAng >= 80) {
          nextAng = 80;
          sweepDirRef.current = -1;
        } else if (nextAng <= 5) {
          nextAng = 5;
          sweepDirRef.current = 1;
        }
        return { ...prev, incidentAngleDeg: Number(nextAng.toFixed(1)) };
      }
      let nextSo = prev.objectDistM + sweepDirRef.current * 0.15;
      if (nextSo >= 3.2) {
        nextSo = 3.2;
        sweepDirRef.current = -1;
      } else if (nextSo <= 0.45) {
        nextSo = 0.45;
        sweepDirRef.current = 1;
      }
      return { ...prev, objectDistM: Number(nextSo.toFixed(2)) };
    });
  }, []);

  const updateParam = useCallback(
    <K extends keyof SnellLensParams>(key: K, value: SnellLensParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const derived = useMemo(() => computeSnellLensDerived(params), [params]);

  const snellCurve = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let deg = 0; deg <= 85; deg += 2) {
      const d = computeSnellLensDerived({ ...params, incidentAngleDeg: deg });
      if (!d.isTIR && d.refractedAngleDeg !== null) {
        pts.push({ x: deg, y: d.refractedAngleDeg });
      }
    }
    return pts;
  }, [params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-13-1', label: 'Back to Lab 13.1 (Spherical Mirrors)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(modeId) => {
        setRunning(false);
        setParams((prev) => ({ ...prev, mode: modeId as SnellLensMode }));
      }}
      driftIsWarning={params.mode === 'snell-tank' ? derived.isTIR : !derived.isReal}
      driftBadge={
        params.mode === 'snell-tank' ? (
          derived.isTIR ? (
            <span>Total Internal Reflection (TIR)</span>
          ) : derived.criticalAngleDeg !== null ? (
            <span className="flex items-center gap-1">
              <MathFormula latex="\theta_c =" />
              <span className="font-mono-num">{derived.criticalAngleDeg.toFixed(1)}°</span>
            </span>
          ) : (
            <span>Refraction (No Critical Angle)</span>
          )
        ) : (
          <span>{derived.natureLabel}</span>
        )
      }
      cameraPosition={params.mode === 'snell-tank' ? [0.2, 2.4, 7.0] : [0.2, 2.5, 7.6]}
      cameraTarget={[0, 1.45, 0]}
      cameraDistance={7.6}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={handleStep}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => {
        setRunning(false);
        sweepDirRef.current = 1;
        setParams((prev) => ({ ...DEFAULT_SNELL_LENS_PARAMS, mode: prev.mode }));
      }}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors((v) => !v)}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams({ ...DEFAULT_SNELL_LENS_PARAMS, ...(loaded as Partial<SnellLensParams>) })
      }
      telemetryHud={
        params.mode === 'snell-tank' ? (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="\theta_1 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                {params.incidentAngleDeg.toFixed(1)}°
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="\theta_2 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.isTIR ? 'TIR' : `${derived.refractedAngleDeg!.toFixed(1)}°`}
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="v_2/v_1 =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.speedRatioV2OverV1.toFixed(2)}×
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="f =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.signedFocalM >= 0 ? '+' : ''}
                {derived.signedFocalM.toFixed(2)} m
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="s_o =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                {params.objectDistM.toFixed(2)} m
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="s_i =" className="text-[var(--text-muted)]" />
              <span
                className={`font-mono-num font-semibold ${
                  derived.isReal ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {derived.isAtFocalPoint ? '∞' : `${derived.imageDistM.toFixed(2)} m`}
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="M =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-violet-300">
                {derived.isAtFocalPoint ? '∞' : `${derived.magnification.toFixed(2)}×`}
              </span>
            </span>
          </>
        )
      }
      sceneContent={
        <SnellLensScene
          params={params}
          derived={derived}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        params.mode === 'snell-tank' ? (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Snell’s Law Boundary &amp; Critical Angle
            </div>
            <ParamControl
              id="u13s-th1"
              label="Incident Angle"
              symbolLatex="\theta_1"
              value={params.incidentAngleDeg}
              min={2}
              max={85}
              step={1}
              unit="°"
              cedTag="13.3.A"
              onChange={(v) => updateParam('incidentAngleDeg', v)}
            />
            <ParamControl
              id="u13s-n1"
              label="Upper Medium Index"
              symbolLatex="n_1"
              value={params.n1}
              min={1.0}
              max={2.42}
              step={0.01}
              unit=""
              cedTag="13.3.A"
              onChange={(v) => updateParam('n1', v)}
            />
            <div className="grid grid-cols-4 gap-1">
              {MEDIA.map((m) => (
                <button
                  key={`n1-${m.label}`}
                  type="button"
                  onClick={() => updateParam('n1', m.n)}
                  className={`rounded-md py-1 text-[10px] font-semibold ${
                    Math.abs(params.n1 - m.n) < 0.02
                      ? 'bg-sky-400 text-slate-950'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {m.label.split(' ')[0]}
                </button>
              ))}
            </div>
            <ParamControl
              id="u13s-n2"
              label="Lower Medium Index"
              symbolLatex="n_2"
              value={params.n2}
              min={1.0}
              max={2.42}
              step={0.01}
              unit=""
              cedTag="13.3.A"
              onChange={(v) => updateParam('n2', v)}
            />
            <div className="grid grid-cols-4 gap-1">
              {MEDIA.map((m) => (
                <button
                  key={`n2-${m.label}`}
                  type="button"
                  onClick={() => updateParam('n2', m.n)}
                  className={`rounded-md py-1 text-[10px] font-semibold ${
                    Math.abs(params.n2 - m.n) < 0.02
                      ? 'bg-indigo-400 text-slate-950'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {m.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Thin-Lens Geometry &amp; Object Distance
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['converging', 'Converging (+f)'],
                  ['diverging', 'Diverging (−f)'],
                ] as [LensType, string][]
              ).map(([t, label]) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => updateParam('lensType', t)}
                  className={`rounded-lg py-1.5 text-xs font-semibold ${
                    params.lensType === t
                      ? 'bg-sky-400 text-slate-950'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <ParamControl
              id="u13l-f"
              label="Focal Length Magnitude"
              symbolLatex="|f|"
              value={params.lensFocalMagM}
              min={0.5}
              max={1.6}
              step={0.05}
              unit="m"
              cedTag="13.4.A"
              onChange={(v) => updateParam('lensFocalMagM', v)}
            />
            <ParamControl
              id="u13l-so"
              label="Object Distance"
              symbolLatex="s_o"
              value={params.objectDistM}
              min={0.4}
              max={3.3}
              step={0.05}
              unit="m"
              cedTag="13.4.A"
              onChange={(v) => updateParam('objectDistM', v)}
            />
            <ParamControl
              id="u13l-ho"
              label="Object Height"
              symbolLatex="h_o"
              value={params.objectHeightM}
              min={0.25}
              max={0.85}
              step={0.05}
              unit="m"
              cedTag="13.4.A"
              onChange={(v) => updateParam('objectHeightM', v)}
            />
          </div>
        )
      }
      graphsTab={
        <LiveCanvasGraph
          title="Snell Refraction Angle θ₂ vs. Incident Angle θ₁"
          xLabel="Incident Angle θ₁ (°)"
          yLabel="Refracted Angle θ₂ (°)"
          xRange={[0, 85]}
          traces={[
            {
              label: 'theta2',
              latex: '\\theta_2(\\theta_1)',
              color: '#34D399',
              unit: '°',
              values: snellCurve,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Snell’s Law &amp; Critical Angle [13.3.A]
            </div>
            <MathFormula
              latex="n_1\sin\theta_1 = n_2\sin\theta_2, \quad \sin\theta_c = \frac{n_2}{n_1} \;(n_1 > n_2)"
              displayMode
            />
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Thin-Lens Equation &amp; Magnification [13.4.A]
            </div>
            <MathFormula
              latex="\frac{1}{s_i} + \frac{1}{s_o} = \frac{1}{f}, \quad M = -\frac{s_i}{s_o}"
              displayMode
            />
          </div>
        </div>
      }
    />
  );
}
