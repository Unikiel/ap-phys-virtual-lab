import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FlaskConical,
  Magnet,
  Orbit,
  Sparkles,
  Waves,
} from 'lucide-react';
import { CED_UNITS, getLabById } from '../curriculum/cedData';
import type { CourseId } from '../curriculum/types';
import {
  HeroScene3D,
  type HeroInteractionState,
  type HeroPhysicsMode,
} from '../scenes/HeroScene3D';
import { UnitPreviewCanvas } from '../components/UnitPreviewCanvas';
import { MathFormula } from '../components/MathFormula';
import { useProgress } from '../store/progressStore';

interface HomePageProps {
  onOpenCourseMap: (course: CourseId) => void;
  onOpenThoughtMap: () => void;
  onOpenLab: (labId: string) => void;
}

const HERO_MODES: {
  id: HeroPhysicsMode;
  label: string;
  equation: string;
  hint: string;
}[] = [
  {
    id: 'spacetime',
    label: 'Spacetime & Orbits',
    equation: 'U_g = -G\\frac{m_1 m_2}{r}',
    hint: 'Move cursor to warp spacetime · Click to launch an orbiting probe',
  },
  {
    id: 'waves',
    label: 'Wave Interference',
    equation: 'v = f\\lambda,\\quad d\\sin\\theta = m\\lambda',
    hint: 'Sweep cursor to stir wakes · Click to drop an interference pulse',
  },
  {
    id: 'dipole',
    label: '3D Dipole Field',
    equation: '\\vec{E} = \\frac{1}{4\\pi\\varepsilon_0}\\frac{q}{r^2}\\hat{r}',
    hint: 'Move cursor to steer test charge · Click to flip polarity (+q / −q)',
  },
];

export function HomePage({ onOpenCourseMap, onOpenThoughtMap, onOpenLab }: HomePageProps) {
  const { getLabStatus } = useProgress();
  const [heroMode, setHeroMode] = useState<HeroPhysicsMode>('spacetime');
  const [chargeSign, setChargeSign] = useState<1 | -1>(1);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const interactionRef = useRef<HeroInteractionState>({
    ndcX: 0.2,
    ndcY: 0,
    pointerActive: false,
    scrollProgress: 0,
    clickSeq: 0,
    clickNdcX: 0.2,
    clickNdcY: 0,
    cursorChargeSign: 1,
  });

  useEffect(() => {
    const onScroll = () => {
      const heroH = heroSectionRef.current?.offsetHeight || window.innerHeight || 720;
      interactionRef.current.scrollProgress = Math.max(0, Math.min(1, window.scrollY / heroH));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    interactionRef.current.ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    interactionRef.current.ndcY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    interactionRef.current.pointerActive = true;
  };

  const handleHeroPointerLeave = () => {
    interactionRef.current.pointerActive = false;
  };

  const handleHeroClick = (e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    interactionRef.current.clickNdcX = nx;
    interactionRef.current.clickNdcY = ny;
    interactionRef.current.clickSeq += 1;

    if (heroMode === 'dipole') {
      const nextSign = chargeSign === 1 ? -1 : 1;
      setChargeSign(nextSign);
      interactionRef.current.cursorChargeSign = nextSign;
    }
  };

  const activeHeroMeta = HERO_MODES.find((m) => m.id === heroMode) ?? HERO_MODES[0];
  const ap1Units = CED_UNITS.filter((u) => u.courseId === 'ap1');
  const ap2Units = CED_UNITS.filter((u) => u.courseId === 'ap2');

  const scrollToCourse = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const renderUnitGrid = (units: typeof CED_UNITS, courseId: CourseId) => {
    const accent = courseId === 'ap1' ? '#38BDF8' : '#F59E0B';
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {units.map((unit) => {
          const primaryLab = getLabById(unit.labIds[0]);
          const hasLive3D = unit.labIds.some((id) => getLabById(id)?.implemented);
          const statuses = unit.labIds.map((id) => getLabStatus(id));
          const completedCount = statuses.filter((s) => s === 'completed').length;
          const isCompleted = statuses.length > 0 && completedCount === statuses.length;
          const isInProgress = !isCompleted && statuses.some((s) => s !== 'not_started');

          return (
            <article
              key={unit.unitNumber}
              className="studio-surface group flex min-w-0 flex-col justify-between rounded-2xl p-4 transition-colors hover:border-[var(--border-strong)]"
            >
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                      courseId === 'ap1'
                        ? 'bg-sky-500/15 text-sky-400'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}
                  >
                    Unit {unit.unitNumber}
                  </span>
                  <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                    {hasLive3D ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-400">
                        <Sparkles className="h-3 w-3" />
                        3D Live
                      </span>
                    ) : (
                      <span>{unit.examWeight} exam</span>
                    )}
                  </span>
                </div>

                <UnitPreviewCanvas
                  previewType={unit.previewType}
                  accent={accent}
                  label={`Unit ${unit.unitNumber}: ${unit.title}`}
                />

                <h3 className="font-display mt-3 text-base font-bold text-[var(--text-primary)]">
                  {unit.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {unit.summary}
                </p>

                <div className="mt-3 overflow-x-auto overflow-y-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs leading-relaxed text-[var(--text-primary)]">
                  <MathFormula latex={unit.equationLatex} />
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex flex-col gap-1.5">
                  {unit.labIds.map((labId, idx) => {
                    const labItem = getLabById(labId);
                    if (!labItem) return null;
                    return (
                      <button
                        key={labId}
                        type="button"
                        onClick={() => onOpenLab(labId)}
                        className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                          labItem.implemented
                            ? 'bg-sky-500/15 text-sky-300 hover:bg-sky-500 hover:text-slate-950'
                            : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="truncate">
                          <span className="font-mono-num mr-1.5 opacity-75">
                            {unit.unitNumber}.{idx + 1}
                          </span>
                          {labItem.title}
                        </span>
                        <ArrowRight className="h-3 w-3 shrink-0" />
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-0.5 text-[11px] text-[var(--text-muted)]">
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> You completed {completedCount}/
                      {unit.labIds.length}
                    </span>
                  ) : isInProgress ? (
                    <span className="text-sky-400">
                      Started · {completedCount}/{unit.labIds.length} completed
                    </span>
                  ) : (
                    <span>
                      {unit.topics.length} topics · {unit.labIds.length} labs
                    </span>
                  )}
                  {primaryLab && !hasLive3D && <span>Spec ready</span>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <div className="bg-[var(--bg-canvas)]">
      {/* Full-Screen Interactive 3D Physics Sandbox Hero */}
      <section
        ref={heroSectionRef}
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
        onClick={handleHeroClick}
        className="relative flex min-h-[calc(100dvh-3.5rem)] cursor-crosshair flex-col justify-between overflow-hidden border-b border-[var(--border-subtle)] select-none sm:min-h-[86vh]"
      >
        <HeroScene3D mode={heroMode} interactionRef={interactionRef} />

        {/* Soft directional scrim — keeps the 3D field vivid across center and right while preserving mobile contrast */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[var(--bg-canvas)]/92 via-[var(--bg-canvas)]/68 to-[var(--bg-canvas)]/20 md:via-[var(--bg-canvas)]/42 md:to-transparent"
          aria-hidden="true"
        />

        {/* Editorial Hero Content (flex-1 centered vertically, never collides with bottom mode dock) */}
        <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 items-center px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="max-w-xl">
            <h1 className="font-display text-3xl font-bold leading-[1.06] tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-[64px]">
              Every equation is an experiment.
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)] sm:mt-5 sm:text-base lg:text-lg">
              Step inside a real-time 3D virtual physics laboratory for AP Physics 1 &amp; 2. Warp
              fields, compress springs, collide masses, and tune parameters mid-flight—zero
              pre-baked animations, only physical laws computing every meter, force, and joule.
            </p>

            {/* Primary Course Entry Points */}
            <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3">
              <button
                type="button"
                onClick={() => scrollToCourse('ap-physics-1')}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-sky-500/20 transition-colors hover:bg-sky-300 sm:px-5 sm:py-3 sm:text-sm"
              >
                AP Physics 1
                <span className="rounded bg-slate-950/15 px-1.5 py-0.5 text-[10px] font-medium sm:text-[11px]">
                  Units 1–8
                </span>
              </button>

              <button
                type="button"
                onClick={() => scrollToCourse('ap-physics-2')}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition-colors hover:bg-amber-300 sm:px-5 sm:py-3 sm:text-sm"
              >
                AP Physics 2
                <span className="rounded bg-slate-950/15 px-1.5 py-0.5 text-[10px] font-medium sm:text-[11px]">
                  Units 9–15
                </span>
              </button>
            </div>

            {/* Direct Secondary Links */}
            <div className="pointer-events-auto mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[var(--text-secondary)] sm:mt-5">
              <button
                type="button"
                onClick={() => onOpenLab('lab-3-1')}
                className="inline-flex items-center gap-1.5 text-emerald-400 transition-colors hover:text-emerald-300"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                Enter Live 3D Lab Bench
              </button>
              <button
                type="button"
                onClick={onOpenThoughtMap}
                className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                <Compass className="h-3.5 w-3.5 text-sky-400" />
                Open Concept Thought Map
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Interactive Physics Mode Dock (in-flow so it never overlaps hero content on any screen height) */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 pb-4 pt-2 sm:px-6 sm:pb-5 lg:px-8">
          <div className="pointer-events-none hidden items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 px-3 py-1.5 text-[11px] text-[var(--text-secondary)] backdrop-blur-md lg:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>{activeHeroMeta.hint}</span>
            {heroMode === 'dipole' && (
              <span
                className={`ml-1 rounded px-1.5 py-0.5 font-mono-num text-[10px] font-semibold ${
                  chargeSign > 0
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-cyan-500/20 text-cyan-300'
                }`}
              >
                {chargeSign > 0 ? '+q' : '−q'}
              </span>
            )}
          </div>

          <div className="ml-auto flex max-w-full flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/88 p-1.5 shadow-xl backdrop-blur-md">
            <div className="hidden items-center px-2.5 text-xs text-[var(--text-primary)] md:flex">
              <MathFormula latex={activeHeroMeta.equation} />
            </div>
            <div className="hidden h-4 w-px bg-[var(--border-strong)] md:block" />
            <div className="flex flex-wrap items-center gap-1">
              {HERO_MODES.map((m) => {
                const active = heroMode === m.id;
                const Icon = m.id === 'spacetime' ? Orbit : m.id === 'waves' ? Waves : Magnet;
                const shortLabel =
                  m.id === 'spacetime' ? 'Orbits' : m.id === 'waves' ? 'Waves' : 'Dipole';
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setHeroMode(m.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-sky-400 font-semibold text-slate-950'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="sm:hidden">{shortLabel}</span>
                    <span className="hidden sm:inline">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* AP Physics 1 Scroll Section */}
      <section
        id="ap-physics-1"
        className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              AP Physics 1 — Mechanics, Rotation, SHM &amp; Fluids
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Units 1 through 8 — Kinematics, Forces, Energy, Momentum, Rotation, Oscillations &amp;
              Fluids. Each preview computes live from its governing equation.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenCourseMap('ap1')}
            className="text-xs font-semibold text-sky-400 hover:underline"
          >
            Explore AP Physics 1 in Thought Map
          </button>
        </div>

        {renderUnitGrid(ap1Units, 'ap1')}
      </section>

      {/* AP Physics 2 Scroll Section */}
      <section
        id="ap-physics-2"
        className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/30"
      >
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                AP Physics 2 — Thermodynamics, E&amp;M, Optics &amp; Modern Physics
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Units 9 through 15 — Thermodynamics, Electrostatics, Circuits, Magnetism, Optics,
                Waves &amp; Modern Physics.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenCourseMap('ap2')}
              className="text-xs font-semibold text-amber-400 hover:underline"
            >
              Explore AP Physics 2 in Thought Map
            </button>
          </div>

          {renderUnitGrid(ap2Units, 'ap2')}
        </div>
      </section>
    </div>
  );
}
