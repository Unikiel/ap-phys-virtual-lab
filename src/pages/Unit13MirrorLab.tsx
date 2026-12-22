import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeMirrorDerived,
  DEFAULT_MIRROR_PARAMS,
  type MirrorType,
  type SphericalMirrorParams,
} from '../physics/unit13/sphericalMirror';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { SphericalMirrorScene } from '../scenes/unit13/SphericalMirrorScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

export function Unit13MirrorLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-13-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<SphericalMirrorParams>(DEFAULT_MIRROR_PARAMS);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);
  const sweepDirRef = useRef<1 | -1>(-1);

  useEffect(() => {
    markLabInProgress('lab-13-1');
  }, [markLabInProgress]);

  // Dynamic object-distance sweep across C=2f and F=f when Play is active
  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;
      setParams((prev) => {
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
    <K extends keyof SphericalMirrorParams>(key: K, value: SphericalMirrorParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const derived = useMemo(() => computeMirrorDerived(params), [params]);

  // Analytical image-distance s_i vs object-distance s_o curve
  const siCurve = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    const f = derived.signedFocalM;
    let insertedAsymptoteBreak = false;
    for (let so = 0.32; so <= 4.5; so += 0.06) {
      if (f > 0 && Number.isFinite(f) && !insertedAsymptoteBreak && so >= f) {
        pts.push({ x: f, y: Number.NaN });
        insertedAsymptoteBreak = true;
      }
      const d = computeMirrorDerived({ ...params, objectDistM: so });
      if (!d.isAtFocalPoint && Math.abs(d.imageDistM) <= 6) {
        pts.push({ x: so, y: d.imageDistM });
      }
    }
    return pts;
  }, [params, derived.signedFocalM]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-13-2', label: 'Next: Lab 13.2 (Snell & Thin Lens)' }}
      onSwitchLab={onSwitchLab}
      activeMode="mirror-bench"
      onModeChange={() => {}}
      driftIsWarning={!derived.isReal}
      driftBadge={<span>{derived.natureLabel}</span>}
      cameraPosition={[0, 2.5, 7.6]}
      cameraTarget={[-0.4, 1.3, 0]}
      cameraDistance={8.0}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={handleStep}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => {
        setRunning(false);
        sweepDirRef.current = -1;
        setParams(DEFAULT_MIRROR_PARAMS);
      }}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors((v) => !v)}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams({ ...DEFAULT_MIRROR_PARAMS, ...(loaded as Partial<SphericalMirrorParams>) })
      }
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="f =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {Number.isFinite(derived.signedFocalM)
                ? `${derived.signedFocalM >= 0 ? '+' : ''}${derived.signedFocalM.toFixed(2)} m`
                : '∞'}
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
      }
      sceneContent={
        <SphericalMirrorScene
          params={params}
          derived={derived}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <div className="font-display text-xs font-bold text-[var(--text-primary)]">
            Mirror Geometry &amp; Object Position
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['concave', 'Concave (+f)'],
                ['convex', 'Convex (−f)'],
                ['plane', 'Plane (∞)'],
              ] as [MirrorType, string][]
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => updateParam('mirrorType', t)}
                className={`rounded-lg py-1.5 text-[11px] font-semibold ${
                  params.mirrorType === t
                    ? 'bg-sky-400 text-slate-950'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-sky-400/50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {params.mirrorType !== 'plane' && (
            <ParamControl
              id="u13m-f"
              label="Focal Length Magnitude"
              symbolLatex="|f|"
              value={params.focalMagM}
              min={0.5}
              max={1.6}
              step={0.05}
              unit="m"
              cedTag="13.2.A"
              onChange={(v) => updateParam('focalMagM', v)}
            />
          )}
          <ParamControl
            id="u13m-so"
            label="Object Distance"
            symbolLatex="s_o"
            value={params.objectDistM}
            min={0.4}
            max={3.3}
            step={0.05}
            unit="m"
            cedTag="13.2.A"
            onChange={(v) => updateParam('objectDistM', v)}
          />
          <ParamControl
            id="u13m-ho"
            label="Object Height"
            symbolLatex="h_o"
            value={params.objectHeightM}
            min={0.25}
            max={0.85}
            step={0.05}
            unit="m"
            cedTag="13.2.A"
            onChange={(v) => updateParam('objectHeightM', v)}
          />
        </div>
      }
      graphsTab={
        <LiveCanvasGraph
          title="Image Distance vs. Object Distance"
          xLabel="Object Distance sₒ (m)"
          yLabel="Image Distance sᵢ (m)"
          xRange={[0.3, 4.5]}
          traces={[
            {
              label: 'si',
              latex: 's_i(s_o)',
              color: '#34D399',
              unit: 'm',
              values: siCurve,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Law of Reflection &amp; Mirror Equation [13.1.A, 13.2.A]
            </div>
            <MathFormula
              latex="\theta_i = \theta_r, \quad \frac{1}{s_i} + \frac{1}{s_o} = \frac{1}{f}, \quad M = \frac{h_i}{h_o} = -\frac{s_i}{s_o}"
              displayMode
            />
            {!derived.isAtFocalPoint && Number.isFinite(derived.signedFocalM) && (
              <MathFormula
                latex={`\\frac{1}{${derived.imageDistM.toFixed(2)}} + \\frac{1}{${params.objectDistM.toFixed(2)}} = \\frac{1}{${derived.signedFocalM.toFixed(2)}}`}
                displayMode
              />
            )}
          </div>
        </div>
      }
    />
  );
}
