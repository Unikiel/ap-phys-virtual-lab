import { lazy, Suspense, type ReactNode } from 'react';
import { ArrowLeft, FlaskConical, Sparkles } from 'lucide-react';
import { getLabById, getUnitByNumber } from '../curriculum/cedData';
import { MathFormula } from '../components/MathFormula';
import { UnitPreviewCanvas } from '../components/UnitPreviewCanvas';
import { LabPromptsPanel } from '../components/LabPromptsPanel';

const Unit1Kinematics1DLab = lazy(() =>
  import('./Unit1Kinematics1DLab').then((m) => ({ default: m.Unit1Kinematics1DLab })),
);
const Unit1Projectile2DLab = lazy(() =>
  import('./Unit1Projectile2DLab').then((m) => ({ default: m.Unit1Projectile2DLab })),
);
const Unit2DynamicsBenchLab = lazy(() =>
  import('./Unit2DynamicsBenchLab').then((m) => ({ default: m.Unit2DynamicsBenchLab })),
);
const Unit2CircularGravityLab = lazy(() =>
  import('./Unit2CircularGravityLab').then((m) => ({ default: m.Unit2CircularGravityLab })),
);
const Unit3SpringRampLab = lazy(() =>
  import('./Unit3SpringRampLab').then((m) => ({ default: m.Unit3SpringRampLab })),
);
const Unit3PowerHoistLab = lazy(() =>
  import('./Unit3PowerHoistLab').then((m) => ({ default: m.Unit3PowerHoistLab })),
);
const Unit4ImpulseBumperLab = lazy(() =>
  import('./Unit4ImpulseBumperLab').then((m) => ({ default: m.Unit4ImpulseBumperLab })),
);
const Unit4CollisionTableLab = lazy(() =>
  import('./Unit4CollisionTableLab').then((m) => ({ default: m.Unit4CollisionTableLab })),
);
const Unit5FlywheelLab = lazy(() =>
  import('./Unit5FlywheelLab').then((m) => ({ default: m.Unit5FlywheelLab })),
);
const Unit5TorqueInertiaLab = lazy(() =>
  import('./Unit5TorqueInertiaLab').then((m) => ({ default: m.Unit5TorqueInertiaLab })),
);
const Unit6RollingRaceLab = lazy(() =>
  import('./Unit6RollingRaceLab').then((m) => ({ default: m.Unit6RollingRaceLab })),
);
const Unit6AngularMomentumLab = lazy(() =>
  import('./Unit6AngularMomentumLab').then((m) => ({ default: m.Unit6AngularMomentumLab })),
);
const Unit7ShmLab = lazy(() =>
  import('./Unit7ShmLab').then((m) => ({ default: m.Unit7ShmLab })),
);
const Unit7ShmEnergyLab = lazy(() =>
  import('./Unit7ShmEnergyLab').then((m) => ({ default: m.Unit7ShmEnergyLab })),
);
const Unit8BuoyancyLab = lazy(() =>
  import('./Unit8BuoyancyLab').then((m) => ({ default: m.Unit8BuoyancyLab })),
);
const Unit8BernoulliLab = lazy(() =>
  import('./Unit8BernoulliLab').then((m) => ({ default: m.Unit8BernoulliLab })),
);
const Unit9IdealGasLab = lazy(() =>
  import('./Unit9IdealGasLab').then((m) => ({ default: m.Unit9IdealGasLab })),
);
const Unit9ThermalBridgeLab = lazy(() =>
  import('./Unit9ThermalBridgeLab').then((m) => ({ default: m.Unit9ThermalBridgeLab })),
);
const Unit9EntropyLab = lazy(() =>
  import('./Unit9EntropyLab').then((m) => ({ default: m.Unit9EntropyLab })),
);
const Unit10CoulombLab = lazy(() =>
  import('./Unit10CoulombLab').then((m) => ({ default: m.Unit10CoulombLab })),
);
const Unit10PotentialLab = lazy(() =>
  import('./Unit10PotentialLab').then((m) => ({ default: m.Unit10PotentialLab })),
);
const Unit10CapacitorLab = lazy(() =>
  import('./Unit10CapacitorLab').then((m) => ({ default: m.Unit10CapacitorLab })),
);
const Unit11OhmBatteryLab = lazy(() =>
  import('./Unit11OhmBatteryLab').then((m) => ({ default: m.Unit11OhmBatteryLab })),
);
const Unit11KirchhoffLab = lazy(() =>
  import('./Unit11KirchhoffLab').then((m) => ({ default: m.Unit11KirchhoffLab })),
);
const Unit11RcCircuitLab = lazy(() =>
  import('./Unit11RcCircuitLab').then((m) => ({ default: m.Unit11RcCircuitLab })),
);
const Unit12LorentzLab = lazy(() =>
  import('./Unit12LorentzLab').then((m) => ({ default: m.Unit12LorentzLab })),
);
const Unit12FaradayLab = lazy(() =>
  import('./Unit12FaradayLab').then((m) => ({ default: m.Unit12FaradayLab })),
);
const Unit13MirrorLab = lazy(() =>
  import('./Unit13MirrorLab').then((m) => ({ default: m.Unit13MirrorLab })),
);
const Unit13SnellLensLab = lazy(() =>
  import('./Unit13SnellLensLab').then((m) => ({ default: m.Unit13SnellLensLab })),
);
const Unit14StandingWaveLab = lazy(() =>
  import('./Unit14StandingWaveLab').then((m) => ({ default: m.Unit14StandingWaveLab })),
);
const Unit14DopplerPolarLab = lazy(() =>
  import('./Unit14DopplerPolarLab').then((m) => ({ default: m.Unit14DopplerPolarLab })),
);
const Unit14DoubleSlitLab = lazy(() =>
  import('./Unit14DoubleSlitLab').then((m) => ({ default: m.Unit14DoubleSlitLab })),
);
const Unit14ThinFilmLab = lazy(() =>
  import('./Unit14ThinFilmLab').then((m) => ({ default: m.Unit14ThinFilmLab })),
);
const Unit15BohrLab = lazy(() =>
  import('./Unit15BohrLab').then((m) => ({ default: m.Unit15BohrLab })),
);
const Unit15PhotoComptonLab = lazy(() =>
  import('./Unit15PhotoComptonLab').then((m) => ({ default: m.Unit15PhotoComptonLab })),
);
const Unit15NuclearLab = lazy(() =>
  import('./Unit15NuclearLab').then((m) => ({ default: m.Unit15NuclearLab })),
);

function renderLiveLab(labId: string, onSwitchLab: (id: string) => void): ReactNode | null {
  switch (labId) {
    case 'lab-1-1':
      return <Unit1Kinematics1DLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-1-2':
      return <Unit1Projectile2DLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-2-1':
      return (
        <Unit2DynamicsBenchLab
          key={labId}
          labId="lab-2-1"
          initialMode="classic-atwood"
          siblingLab={{ id: 'lab-2-2', label: 'Next: Lab 2.2 (Incline & Spring)' }}
          onSwitchLab={onSwitchLab}
        />
      );
    case 'lab-2-2':
      return (
        <Unit2DynamicsBenchLab
          key={labId}
          labId="lab-2-2"
          initialMode="incline-spring"
          siblingLab={{ id: 'lab-2-3', label: 'Next: Lab 2.3 (Circular Motion)' }}
          onSwitchLab={onSwitchLab}
        />
      );
    case 'lab-2-3':
      return (
        <Unit2CircularGravityLab
          key={labId}
          labId="lab-2-3"
          initialMode="vertical-loop"
          siblingLab={{ id: 'lab-2-4', label: 'Next: Lab 2.4 (Gravitation & Orbits)' }}
          onSwitchLab={onSwitchLab}
        />
      );
    case 'lab-2-4':
      return (
        <Unit2CircularGravityLab
          key={labId}
          labId="lab-2-4"
          initialMode="orbit"
          siblingLab={{ id: 'lab-2-3', label: 'Switch to Lab 2.3 (Circular Motion)' }}
          onSwitchLab={onSwitchLab}
        />
      );
    case 'lab-3-1':
      return <Unit3SpringRampLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-3-2':
      return <Unit3PowerHoistLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-4-1':
      return <Unit4ImpulseBumperLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-4-2':
      return <Unit4CollisionTableLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-5-1':
      return <Unit5FlywheelLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-5-2':
      return (
        <Unit5TorqueInertiaLab
          key={labId}
          labId="lab-5-2"
          initialMode="beam-balance"
          siblingLab={{ id: 'lab-5-3', label: 'Next: Lab 5.3 (Massive Pulley)' }}
          onSwitchLab={onSwitchLab}
        />
      );
    case 'lab-5-3':
      return (
        <Unit5TorqueInertiaLab
          key={labId}
          labId="lab-5-3"
          initialMode="massive-pulley"
          siblingLab={{ id: 'lab-5-2', label: 'Switch to Lab 5.2 (Torque Beam)' }}
          onSwitchLab={onSwitchLab}
        />
      );
    case 'lab-6-1':
      return <Unit6RollingRaceLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-6-2':
      return (
        <Unit6AngularMomentumLab
          key={labId}
          labId="lab-6-2"
          initialMode="turntable"
          siblingLab={{ id: 'lab-6-3', label: 'Next: Lab 6.3 (Kepler Orbits)' }}
          onSwitchLab={onSwitchLab}
        />
      );
    case 'lab-6-3':
      return (
        <Unit6AngularMomentumLab
          key={labId}
          labId="lab-6-3"
          initialMode="kepler-orbit"
          siblingLab={{ id: 'lab-6-2', label: 'Switch to Lab 6.2 (Turntable)' }}
          onSwitchLab={onSwitchLab}
        />
      );
    case 'lab-7-1':
      return <Unit7ShmLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-7-2':
      return <Unit7ShmEnergyLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-8-1':
      return <Unit8BuoyancyLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-8-2':
      return <Unit8BernoulliLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-9-1':
      return <Unit9IdealGasLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-9-2':
      return <Unit9ThermalBridgeLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-9-3':
      return <Unit9EntropyLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-10-1':
      return <Unit10CoulombLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-10-2':
      return <Unit10PotentialLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-10-3':
      return <Unit10CapacitorLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-11-1':
      return <Unit11OhmBatteryLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-11-2':
      return <Unit11KirchhoffLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-11-3':
      return <Unit11RcCircuitLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-12-1':
      return <Unit12LorentzLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-12-2':
      return <Unit12FaradayLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-13-1':
      return <Unit13MirrorLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-13-2':
      return <Unit13SnellLensLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-14-1':
      return <Unit14StandingWaveLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-14-2':
      return <Unit14DopplerPolarLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-14-3':
      return <Unit14DoubleSlitLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-14-4':
      return <Unit14ThinFilmLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-15-1':
      return <Unit15BohrLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-15-2':
      return <Unit15PhotoComptonLab key={labId} onSwitchLab={onSwitchLab} />;
    case 'lab-15-3':
      return <Unit15NuclearLab key={labId} onSwitchLab={onSwitchLab} />;
    default:
      return null;
  }
}

interface LabPageProps {
  labId: string;
  onOpenLab: (labId: string) => void;
  onOpenThoughtMap: () => void;
}

export function LabPage({ labId, onOpenLab, onOpenThoughtMap }: LabPageProps) {
  const liveNode = renderLiveLab(labId, onOpenLab);
  if (liveNode) {
    return (
      <Suspense
        fallback={
          <div className="flex h-[70vh] items-center justify-center text-sm text-[var(--text-secondary)]">
            Loading 3D Physics Workbench…
          </div>
        }
      >
        {liveNode}
      </Suspense>
    );
  }

  const lab = getLabById(labId);
  const unit = lab ? getUnitByNumber(lab.unitNumber) : undefined;

  if (!lab || !unit) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold">Lab not found</h1>
        <button
          type="button"
          onClick={onOpenThoughtMap}
          className="mt-4 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950"
        >
          Return to Thought Map
        </button>
      </div>
    );
  }

  const accent = unit.courseId === 'ap1' ? '#38BDF8' : '#F59E0B';

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <button
        type="button"
        onClick={onOpenThoughtMap}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Thought Map
      </button>

      <div className="studio-surface rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                unit.courseId === 'ap1'
                  ? 'bg-sky-500/15 text-sky-400'
                  : 'bg-amber-500/15 text-amber-400'
              }`}
            >
              Unit {unit.unitNumber}: {unit.title}
            </span>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              Topics: {lab.topicCodes.join(', ')} · LO: {lab.loCodes.join(', ')}
            </span>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-300">
            Scheduled for Stage 5 (Optics, Waves &amp; Modern)
          </span>
        </div>

        <h1 className="font-display mt-3 text-2xl font-bold text-[var(--text-primary)]">
          {lab.title}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{lab.subtitle}</p>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <div className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
              Live Real-Equation Physics Preview
            </div>
            <UnitPreviewCanvas previewType={unit.previewType} accent={accent} label={lab.title} />
            <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="mb-1 text-[11px] font-medium text-[var(--text-muted)]">
                Official AP Equation Sheet Form — {lab.governingLaw}
              </div>
              <MathFormula displayMode latex={lab.equationLatex} />
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="font-display mb-2 text-xs font-bold text-[var(--text-primary)]">
                Planned Real-Time Controls &amp; Scenarios
              </div>
              <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                {lab.controls.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2">
                    <span>{c.label}</span>
                    <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                      {c.range}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                31 Interactive 3D Labs Live Across Units 1–12
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                All 20 AP Physics 1 labs (Units 1–8) plus 11 AP Physics 2 labs (Thermodynamics,
                Electrostatics, DC/RC Circuits, and Magnetism &amp; Faraday Induction) are live in 3D!
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  ['lab-9-1', 'Unit 9: P–V Gas Engine'],
                  ['lab-9-3', 'Unit 9: Entropy Box'],
                  ['lab-10-2', 'Unit 10: Potential Map'],
                  ['lab-10-3', 'Unit 10: Capacitor'],
                  ['lab-11-2', 'Unit 11: Kirchhoff DC'],
                  ['lab-12-1', 'Unit 12: Lorentz Rig'],
                  ['lab-12-2', 'Unit 12: Faraday Rails'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onOpenLab(id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-sky-400/50"
                  >
                    <FlaskConical className="h-3 w-3 text-sky-400" />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <LabPromptsPanel labId={lab.id} prompts={lab.prompts} />
        </div>
      </div>
    </div>
  );
}
