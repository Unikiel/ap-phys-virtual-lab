import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CATHODE_METALS,
  computePhotoComptonDerived,
  DEFAULT_PHOTO_COMPTON_PARAMS,
  H_EV_PER_PHZ,
  type CathodeMetalId,
  type PhotoComptonMode,
  type PhotoComptonParams,
} from '../physics/unit15/photoelectricCompton';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { PhotoComptonScene } from '../scenes/unit15/PhotoComptonScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

export function Unit15PhotoComptonLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-15-2')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<PhotoComptonParams>(DEFAULT_PHOTO_COMPTON_PARAMS);
  const [simTime, setSimTime] = useState(0);
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  useEffect(() => {
    markLabInProgress('lab-15-2');
  }, [markLabInProgress]);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;
      setSimTime((t) => t + dt);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const updateParam = useCallback(
    <K extends keyof PhotoComptonParams>(key: K, value: PhotoComptonParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const derived = useMemo(() => computePhotoComptonDerived(params), [params]);

  const kMaxCurve = useMemo(() => {
    const phi = CATHODE_METALS[params.metal].phiEV;
    const pts: { x: number; y: number }[] = [];
    for (let f = 0.3; f <= 1.85; f += 0.05) {
      pts.push({ x: f, y: Math.max(0, H_EV_PER_PHZ * f - phi) });
    }
    return pts;
  }, [params.metal]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-15-3', label: 'Next: Lab 15.3 (Nuclear Decay)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(modeId) => setParams((p) => ({ ...p, mode: modeId as PhotoComptonMode }))}
      driftIsWarning={params.mode === 'photoelectric' && !derived.reachesAnode}
      driftBadge={
        params.mode === 'photoelectric' ? (
          derived.reachesAnode ? (
            <span>Photocurrent Flowing ({derived.photocurrentMicroA.toFixed(0)} µA)</span>
          ) : derived.emitsElectrons ? (
            <span>Halted by Stopping Voltage</span>
          ) : (
            <span>Below Threshold Frequency (f &lt; f₀)</span>
          )
        ) : (
          <span className="flex items-center gap-1">
            <MathFormula latex="\Delta\lambda =" />
            <span className="font-mono-num">{derived.deltaLambdaPm.toFixed(2)} pm</span>
          </span>
        )
      }
      cameraPosition={params.mode === 'compton' ? [0.1, 2.2, 6.8] : [0.2, 2.4, 6.6]}
      cameraTarget={[0, params.mode === 'compton' ? 1.55 : 1.15, 0]}
      cameraDistance={7.0}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={() => {
        setRunning(false);
        setSimTime((t) => t + 0.1);
      }}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => {
        setSimTime(0);
        setParams((p) => ({ ...DEFAULT_PHOTO_COMPTON_PARAMS, mode: p.mode }));
      }}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors((v) => !v)}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams({ ...DEFAULT_PHOTO_COMPTON_PARAMS, ...(loaded as Partial<PhotoComptonParams>) })
      }
      telemetryHud={
        params.mode === 'photoelectric' ? (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="hf =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold" style={{ color: derived.beamHex }}>
                {derived.photonEnergyEV.toFixed(2)} eV
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="K_{\max} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                {derived.kMaxEV.toFixed(2)} eV
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="V_{\text{stop}} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.stoppingVoltageV.toFixed(2)} V
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="I =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.photocurrentMicroA.toFixed(1)} µA
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="\Delta\lambda =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.deltaLambdaPm.toFixed(2)} pm
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="E' =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-violet-300">
                {derived.scatteredXrayKeV.toFixed(1)} keV
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="K_e =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                {derived.recoilElectronKeV.toFixed(1)} keV
              </span>
            </span>
          </>
        )
      }
      sceneContent={
        <PhotoComptonScene
          params={params}
          derived={derived}
          simTime={simTime}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        params.mode === 'photoelectric' ? (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Cathode Metal &amp; Incident Light Beam
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(CATHODE_METALS) as CathodeMetalId[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateParam('metal', m)}
                  className={`rounded-md py-1.5 text-[11px] font-semibold ${
                    params.metal === m
                      ? 'bg-sky-400 text-slate-950'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  }`}
                >
                  {CATHODE_METALS[m].label}
                </button>
              ))}
            </div>
            <ParamControl
              id="u15p-f"
              label="Light Frequency"
              symbolLatex="f"
              value={params.photonFreqPHz}
              min={0.35}
              max={1.85}
              step={0.05}
              unit="PHz"
              cedTag="15.5.A"
              onChange={(v) => updateParam('photonFreqPHz', v)}
            />
            <ParamControl
              id="u15p-i"
              label="Beam Intensity"
              symbolLatex="I_{\text{beam}}"
              value={params.intensityPct}
              min={10}
              max={100}
              step={5}
              unit="%"
              cedTag="15.5.A"
              onChange={(v) => updateParam('intensityPct', v)}
            />
            <ParamControl
              id="u15p-v"
              label="Reverse Stopping Voltage"
              symbolLatex="V_{\text{ret}}"
              value={params.retardingVoltageV}
              min={0}
              max={5.0}
              step={0.1}
              unit="V"
              cedTag="15.5.A"
              onChange={(v) => updateParam('retardingVoltageV', v)}
            />
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Compton X-Ray Scattering Geometry
            </div>
            <ParamControl
              id="u15c-phi"
              label="Scattering Angle"
              symbolLatex="\phi"
              value={params.scatterAngleDeg}
              min={0}
              max={180}
              step={5}
              unit="°"
              cedTag="15.6.A"
              onChange={(v) => updateParam('scatterAngleDeg', v)}
            />
            <ParamControl
              id="u15c-lam"
              label="Incident X-Ray Wavelength"
              symbolLatex="\lambda_0"
              value={params.xrayLambdaPm}
              min={5}
              max={40}
              step={1}
              unit="pm"
              cedTag="15.6.A"
              onChange={(v) => updateParam('xrayLambdaPm', v)}
            />
          </div>
        )
      }
      graphsTab={
        <LiveCanvasGraph
          title="Einstein Photoelectric Line Kₘₐₓ(f) = hf − φ"
          xLabel="Frequency f (PHz)"
          yLabel="Max Kinetic Energy (eV)"
          xRange={[0.3, 1.85]}
          traces={[
            {
              label: 'Kmax',
              latex: 'K_{\\max}(f)',
              color: '#38BDF8',
              unit: 'eV',
              values: kMaxCurve,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Photoelectric Effect &amp; Compton Shift [15.5.A, 15.6.A]
            </div>
            <MathFormula
              latex="K_{\max} = hf - \phi = eV_{\text{stop}}, \quad \Delta\lambda = \frac{h}{m_e c}(1 - \cos\phi)"
              displayMode
            />
          </div>
        </div>
      }
    />
  );
}
