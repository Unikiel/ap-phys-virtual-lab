import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeFaradayDerived,
  createInitialFaradayState,
  DEFAULT_FARADAY_PARAMS,
  stepFaradayRail,
  type FaradayRailParams,
  type FaradayRailState,
} from '../physics/unit12/faradayRail';
import { getLabById } from '../curriculum/cedData';
import { LabStudioShell } from '../components/LabStudioShell';
import { FaradayRailScene } from '../scenes/unit12/FaradayRailScene';
import { EnergyBarChart, LiveCanvasGraph } from '../components/LiveCharts';
import { MathFormula } from '../components/MathFormula';
import { ParamControl } from '../components/ParamControl';
import { useProgress } from '../store/progressStore';

interface FaradaySample {
  t: number;
  flux: number;
  emf: number;
  v: number;
  pElec: number;
}

const FIXED_DT = 1 / 240;

export function Unit12FaradayLab({ onSwitchLab }: { onSwitchLab: (labId: string) => void }) {
  const lab = getLabById('lab-12-2')!;
  const { markLabInProgress } = useProgress();

  const [params, setParams] = useState<FaradayRailParams>(DEFAULT_FARADAY_PARAMS);
  const [simState, setSimState] = useState<FaradayRailState>(() =>
    createInitialFaradayState(DEFAULT_FARADAY_PARAMS),
  );
  const [carrierPhase, setCarrierPhase] = useState(0);
  const [samples, setSamples] = useState<FaradaySample[]>([]);
  const [running, setRunning] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showVectorLabels, setShowVectorLabels] = useState(true);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef(simState);
  stateRef.current = simState;

  useEffect(() => {
    markLabInProgress('lab-12-2');
  }, [markLabInProgress]);

  const handleReset = useCallback((override?: FaradayRailParams) => {
    const p = override ?? paramsRef.current;
    const fresh = createInitialFaradayState(p);
    stateRef.current = fresh;
    setSimState(fresh);
    setSamples([]);
    setRunning(false);
  }, []);

  const updateParam = useCallback(
    <K extends keyof FaradayRailParams>(key: K, value: FaradayRailParams[K]) => {
      setParams((prev) => {
        const next = { ...prev, [key]: value };
        paramsRef.current = next;
        if (stateRef.current.t === 0 || key === 'constantSpeed') {
          const fresh = createInitialFaradayState(next);
          stateRef.current = fresh;
          setSimState(fresh);
          setSamples([]);
        }
        return next;
      });
    },
    [],
  );

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let last = performance.now();
    let acc = 0;

    const tick = (now: number) => {
      const frameDt = Math.min((now - last) * 0.001, 0.05);
      last = now;
      acc += frameDt * (slowMo ? 0.25 : 1.0);
      let curr = stateRef.current;
      const p = paramsRef.current;
      let stepped = false;

      while (acc >= FIXED_DT) {
        curr = stepFaradayRail(curr, p, FIXED_DT);
        acc -= FIXED_DT;
        stepped = true;
      }

      if (stepped) {
        stateRef.current = curr;
        setSimState(curr);
        const d = computeFaradayDerived(curr, p);
        setCarrierPhase((ph) => (ph + frameDt * Math.min(2.2, d.currentA * 0.28)) % 1);
        setSamples((prev) => [
          ...prev.slice(-319),
          { t: curr.t, flux: Math.abs(d.fluxWb), emf: d.emfV, v: curr.v, pElec: d.powerElecW },
        ]);
        if (curr.reachedEnd) {
          setRunning(false);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, slowMo]);

  const handleStep = () => {
    setRunning(false);
    let curr = stateRef.current;
    const p = paramsRef.current;
    for (let i = 0; i < 8; i++) curr = stepFaradayRail(curr, p, FIXED_DT);
    stateRef.current = curr;
    setSimState(curr);
    const d = computeFaradayDerived(curr, p);
    setSamples((prev) => [
      ...prev.slice(-319),
      { t: curr.t, flux: Math.abs(d.fluxWb), emf: d.emfV, v: curr.v, pElec: d.powerElecW },
    ]);
  };

  const derived = useMemo(() => computeFaradayDerived(simState, params), [simState, params]);

  return (
    <LabStudioShell
      lab={lab}
      siblingLab={{ id: 'lab-12-1', label: 'Back to Lab 12.1 (Lorentz Force)' }}
      onSwitchLab={onSwitchLab}
      activeMode="rail-gen"
      onModeChange={() => {}}
      driftBadge={
        params.constantSpeed ? (
          <span className="flex items-center gap-1">
            <MathFormula latex="P_{\text{mech}} = P_{\text{elec}} =" />
            <span className="font-mono-num">{derived.powerElecW.toFixed(2)} W</span>
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <span>Energy Drift:</span>
            <span className="font-mono-num">{derived.energyDriftPct.toFixed(3)}%</span>
          </span>
        )
      }
      cameraPosition={[0.5, 3.8, 5.2]}
      cameraTarget={[0, 0.45, 0]}
      cameraDistance={6.0}
      running={running}
      onToggleRun={() => {
        if (simState.reachedEnd) {
          handleReset();
          setRunning(true);
        } else {
          setRunning((r) => !r);
        }
      }}
      onStep={handleStep}
      slowMo={slowMo}
      onToggleSlowMo={() => setSlowMo((s) => !s)}
      onReset={() => handleReset()}
      showVectors={showVectors}
      onToggleVectors={() => setShowVectors((v) => !v)}
      showVectorLabels={showVectorLabels}
      onToggleVectorLabels={() => setShowVectorLabels((l) => !l)}
      currentParams={{ ...params }}
      onLoadPreset={(loaded) => {
        const merged = { ...DEFAULT_FARADAY_PARAMS, ...(loaded as Partial<FaradayRailParams>) };
        setParams(merged);
        handleReset(merged);
      }}
      telemetryHud={
        <>
          <span className="flex items-center gap-1">
            <MathFormula latex="\Phi_B =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-indigo-300">
              {derived.fluxWb.toFixed(2)} Wb
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="|\mathcal{E}| =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-amber-300">
              {derived.emfV.toFixed(2)} V
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="I =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-emerald-400">
              {derived.currentA.toFixed(2)} A
            </span>
          </span>
          <span className="flex items-center gap-1">
            <MathFormula latex="F_B =" className="text-[var(--text-muted)]" />
            <span className="font-mono-num font-semibold text-rose-400">
              {derived.brakingForceN.toFixed(2)} N
            </span>
          </span>
        </>
      }
      sceneContent={
        <FaradayRailScene
          params={params}
          state={simState}
          derived={derived}
          carrierPhase={carrierPhase}
          showVectors={showVectors}
          showVectorLabels={showVectorLabels}
        />
      }
      controlsTab={
        <div className="space-y-3">
          {!params.constantSpeed ? (
            <EnergyBarChart
              title="Lenz Magnetic Braking Energy Partition"
              maxScale={Math.max(10, simState.initialKJ * 1.05)}
              bars={[
                { label: 'K_bar', latex: 'K_{\\text{bar}}', value: derived.kineticEnergyJ, color: '#38BDF8' },
                { label: 'E_heat', latex: 'E_{\\text{heat}}', value: simState.heatJ, color: '#F59E0B' },
                { label: 'E_tot', latex: 'E_{\\text{tot}}', value: derived.totalEnergyJ, color: '#E2E8F0' },
              ]}
            />
          ) : (
            <EnergyBarChart
              title="Power Balance: Mechanical Input vs. Joule Heat"
              unitLabel="Watts (W)"
              maxScale={Math.max(
                10,
                ((params.magneticB * params.railWidthM * 4.5) ** 2) /
                  Math.max(params.resistanceOhm, 1),
              )}
              bars={[
                { label: 'P_mech', latex: 'P_{\\text{mech}}', value: derived.powerMechW, color: '#34D399' },
                { label: 'P_elec', latex: 'P_{\\text{elec}}', value: derived.powerElecW, color: '#F59E0B' },
              ]}
            />
          )}

          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display text-xs font-bold text-[var(--text-primary)]">
              Drive Mode &amp; Rail Generator
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => updateParam('constantSpeed', true)}
                className={`rounded-lg py-1.5 text-xs font-semibold ${
                  params.constantSpeed
                    ? 'bg-emerald-400 text-slate-950'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-emerald-400/50'
                }`}
              >
                Constant-Speed Push
              </button>
              <button
                type="button"
                onClick={() => updateParam('constantSpeed', false)}
                className={`rounded-lg py-1.5 text-xs font-semibold ${
                  !params.constantSpeed
                    ? 'bg-amber-400 text-slate-950'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-amber-400/50'
                }`}
              >
                Free-Coast Braking
              </button>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Magnetic Field <MathFormula latex="\vec{B}" /> Polarity
              </span>
              <button
                type="button"
                onClick={() => updateParam('bDirection', params.bDirection === 1 ? -1 : 1)}
                className="rounded-md border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-300"
              >
                {params.bDirection === 1 ? 'Up (+y) · I CW' : 'Down (−y) · I CCW'}
              </button>
            </div>

            <ParamControl
              id="u12f-b"
              label="Magnetic Field"
              symbolLatex="B"
              value={params.magneticB}
              min={0.2}
              max={2.5}
              step={0.1}
              unit="T"
              cedTag="12.4.A"
              onChange={(v) => updateParam('magneticB', v)}
            />
            <ParamControl
              id="u12f-l"
              label="Rail Width (Bar Length)"
              symbolLatex="\ell"
              value={params.railWidthM}
              min={0.6}
              max={2.2}
              step={0.1}
              unit="m"
              cedTag="12.4.B"
              onChange={(v) => updateParam('railWidthM', v)}
            />
            <ParamControl
              id="u12f-v"
              label={params.constantSpeed ? 'Push Speed' : 'Initial Coast Speed'}
              symbolLatex="v_0"
              value={params.initialSpeedMS}
              min={0.4}
              max={4.5}
              step={0.1}
              unit="m/s"
              cedTag="12.4.B"
              onChange={(v) => updateParam('initialSpeedMS', v)}
            />
            <ParamControl
              id="u12f-r"
              label="Load Resistance"
              symbolLatex="R"
              value={params.resistanceOhm}
              min={0.5}
              max={10.0}
              step={0.5}
              unit="Ω"
              cedTag="12.4.B"
              onChange={(v) => updateParam('resistanceOhm', v)}
            />
            {!params.constantSpeed && (
              <ParamControl
                id="u12f-m"
                label="Sliding Bar Mass"
                symbolLatex="m"
                value={params.barMassKg}
                min={0.2}
                max={2.0}
                step={0.1}
                unit="kg"
                cedTag="12.4.B"
                onChange={(v) => updateParam('barMassKg', v)}
              />
            )}
          </div>
        </div>
      }
      graphsTab={
        <div className="space-y-3">
          <LiveCanvasGraph
            title="Magnetic Flux & Motional EMF vs. Time"
            yLabel="Wb · V"
            xLabel="Time t (s)"
            traces={[
              {
                label: 'Flux',
                latex: '|\\Phi_B(t)|',
                color: '#818CF8',
                unit: 'Wb',
                values: samples.map((s) => ({ x: s.t, y: s.flux })),
              },
              {
                label: 'EMF',
                latex: '|\\mathcal{E}(t)|',
                color: '#FBBF24',
                unit: 'V',
                values: samples.map((s) => ({ x: s.t, y: s.emf })),
              },
            ]}
          />
          <LiveCanvasGraph
            title="Bar Speed & Electrical Power vs. Time"
            yLabel="m/s · W"
            xLabel="Time t (s)"
            traces={[
              {
                label: 'v(t)',
                latex: 'v(t)',
                color: '#38BDF8',
                unit: 'm/s',
                values: samples.map((s) => ({ x: s.t, y: s.v })),
              },
              {
                label: 'P_elec',
                latex: 'P_{\\text{elec}}(t)',
                color: '#34D399',
                unit: 'W',
                values: samples.map((s) => ({ x: s.t, y: s.pElec })),
              },
            ]}
          />
        </div>
      }
      equationsTab={
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Faraday’s Law &amp; Motional EMF [12.4.A, 12.4.B]
            </div>
            <MathFormula
              latex="\Phi_B = \vec{B}\cdot\vec{A} = B\ell x, \quad |\mathcal{E}| = \left|-\frac{\Delta \Phi_B}{\Delta t}\right| = B\ell v"
              displayMode
            />
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-display mb-1.5 font-bold text-[var(--text-primary)]">
              Lenz Braking Force &amp; Energy Balance [12.4.B]
            </div>
            <MathFormula
              latex="I = \frac{B\ell v}{R}, \quad F_B = I\ell B = \frac{B^2\ell^2 v}{R}, \quad P_{\text{mech}} = F_B v = I^2 R = P_{\text{elec}}"
              displayMode
            />
          </div>
        </div>
      }
    />
  );
}
