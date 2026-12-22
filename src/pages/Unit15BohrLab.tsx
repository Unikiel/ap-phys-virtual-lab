import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  bohrEnergyEV,
  computeBohrBlackbodyDerived,
  DEFAULT_BOHR_PARAMS,
  evaluateNormalizedPlanck,
  type BohrBlackbodyParams,
  type BohrMode,
} from '../physics/unit15/bohrBlackbody';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { BohrBlackbodyScene } from '../scenes/unit15/BohrBlackbodyScene';
import { LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

export function Unit15BohrLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-15-1')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<BohrBlackbodyParams>(DEFAULT_BOHR_PARAMS);
  const [simTime, setSimTime] = useState(0);
  const [jumpProgress, setJumpProgress] = useState(0);
  const [running, setRunning] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const tempDirRef = useRef<1 | -1>(1);

  useEffect(() => {
    markLabInProgress('lab-15-1');
  }, [markLabInProgress]);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05) * (slowMo ? 0.25 : 1.0);
      last = now;
      setSimTime((t) => t + dt);
      setJumpProgress((p) => (p + dt * 0.34) % 1);
      setParams((prev) => {
        if (prev.mode !== 'blackbody') return prev;
        let nextT = prev.blackbodyTempK + tempDirRef.current * 950 * dt;
        if (nextT >= 10000) {
          nextT = 10000;
          tempDirRef.current = -1;
        } else if (nextT <= 2000) {
          nextT = 2000;
          tempDirRef.current = 1;
        }
        return { ...prev, blackbodyTempK: Math.round(nextT) };
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const updateParam = useCallback(
    <K extends keyof BohrBlackbodyParams>(key: K, value: BohrBlackbodyParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const derived = useMemo(() => computeBohrBlackbodyDerived(params), [params]);

  const planckCurve = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let lam = 150; lam <= 2000; lam += 25) {
      pts.push({ x: lam, y: evaluateNormalizedPlanck(lam, params.blackbodyTempK) });
    }
    return pts;
  }, [params.blackbodyTempK]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-15-2', label: 'Next: Lab 15.2 (Photoelectric & Compton)' }}
      onSwitchLab={onSwitchLab}
      activeMode={params.mode}
      onModeChange={(modeId) => setParams((p) => ({ ...p, mode: modeId as BohrMode }))}
      driftBadge={
        params.mode === 'bohr-spectra' ? (
          <span>
            {derived.isEmission ? 'Emission' : 'Absorption'} · {derived.seriesLabel}
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <MathFormula latex="\lambda_{\max} =" />
            <span className="font-mono-num">{derived.wienPeakNm.toFixed(0)} nm</span>
          </span>
        )
      }
      cameraPosition={params.mode === 'bohr-spectra' ? [0.4, 5.2, 5.8] : [0.4, 2.5, 5.2]}
      cameraTarget={[0, 1.15, 0]}
      cameraDistance={6.8}
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={() => {
        setRunning(false);
        setSimTime((t) => t + 0.12);
        setJumpProgress((p) => (p + 0.12) % 1);
      }}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => {
        setSimTime(0);
        setJumpProgress(0);
        setParams((p) => ({ ...DEFAULT_BOHR_PARAMS, mode: p.mode }));
      }}
      showVectors={true}
      onToggleVectors={() => {}}
      showVectorLabels={true}
      onToggleVectorLabels={() => {}}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) =>
        setParams({ ...DEFAULT_BOHR_PARAMS, ...(loaded as Partial<BohrBlackbodyParams>) })
      }
      telemetryHud={
        params.mode === 'bohr-spectra' ? (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="\Delta E =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {derived.deltaEEV.toFixed(2)} eV
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="\lambda =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold" style={{ color: derived.photonHex }}>
                {derived.photonWavelengthNm.toFixed(1)} nm
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="f =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                {derived.photonFreqPHz.toFixed(2)} PHz
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <MathFormula latex="T =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-amber-300">
                {params.blackbodyTempK} K
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="\lambda_{\max} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-sky-400">
                {derived.wienPeakNm.toFixed(0)} nm
              </span>
            </span>
            <span className="flex items-center gap-1">
              <MathFormula latex="P / P_{\odot} =" className="text-[var(--text-muted)]" />
              <span className="font-mono-num font-semibold text-emerald-400">
                {derived.relativeRadiatedPower.toFixed(2)}×
              </span>
            </span>
          </>
        )
      }
      sceneContent={
        <BohrBlackbodyScene
          params={params}
          derived={derived}
          simTime={simTime}
          jumpProgress={jumpProgress}
        />
      }
      controlsTab={
        params.mode === 'bohr-spectra' ? (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Quantized Hydrogen Transition (<MathFormula latex="n_i \to n_f" />)
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] text-[var(--text-secondary)]">
                Initial State (<MathFormula latex={`n_i = ${params.nInitial},\\; E = ${bohrEnergyEV(params.nInitial).toFixed(2)}\\text{ eV}`} />)
              </div>
              <div className="grid grid-cols-5 gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={`ni-${n}`}
                    type="button"
                    onClick={() => {
                      const nextNf = n === params.nFinal ? (n > 1 ? n - 1 : 2) : params.nFinal;
                      setParams((prev) => ({ ...prev, nInitial: n, nFinal: nextNf }));
                      setJumpProgress(0);
                    }}
                    className={`rounded-md py-1 text-xs font-semibold ${
                      params.nInitial === n
                        ? 'bg-sky-400 text-slate-950'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    n={n}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] text-[var(--text-secondary)]">
                Final State (<MathFormula latex={`n_f = ${params.nFinal},\\; E = ${bohrEnergyEV(params.nFinal).toFixed(2)}\\text{ eV}`} />)
              </div>
              <div className="grid grid-cols-5 gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={`nf-${n}`}
                    type="button"
                    disabled={n === params.nInitial}
                    onClick={() => {
                      updateParam('nFinal', n);
                      setJumpProgress(0);
                    }}
                    className={`rounded-md py-1 text-xs font-semibold disabled:opacity-35 ${
                      params.nFinal === n
                        ? 'bg-emerald-400 text-slate-950'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    n={n}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Blackbody Cavity Temperature
            </div>
            <ParamControl
              id="u15b-t"
              label="Blackbody Temperature"
              symbolLatex="T"
              value={params.blackbodyTempK}
              min={2000}
              max={10000}
              step={100}
              unit="K"
              cedTag="15.4.A"
              onChange={(v) => {
                setRunning(false);
                updateParam('blackbodyTempK', v);
              }}
            />
          </div>
        )
      }
      graphsTab={
        <LiveCanvasGraph
          title="Normalized Planck Blackbody Spectrum B(λ, T)"
          xLabel="Wavelength λ (nm)"
          yLabel="Relative Radiance"
          xRange={[150, 2000]}
          traces={[
            {
              label: 'B',
              latex: 'B(\\lambda, T)',
              color: derived.blackbodyHex,
              unit: '',
              values: planckCurve,
            },
          ]}
        />
      }
      equationsTab={
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Quantized Spectra, de Broglie &amp; Wien’s Law [15.1–15.4]
            </div>
            <MathFormula
              latex="E_n = -\frac{13.6\text{ eV}}{n^2}, \quad \Delta E = hf = \frac{hc}{\lambda}, \quad \lambda_{\text{dB}} = \frac{h}{p}, \quad \lambda_{\max} = \frac{b}{T}"
              displayMode
            />
          </div>
        </div>
      }
    />
  );
}
