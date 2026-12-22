import { useEffect, useRef, useState } from 'react';
import {
  Atom,
  Check,
  ChevronDown,
  Cloud,
  Copy,
  Database,
  FileSpreadsheet,
  FlaskConical,
  Menu,
  Moon,
  Network,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import { LAB_DEFINITIONS } from '../curriculum/cedData';
import { useProgress } from '../store/progressStore';

export type AppRoute =
  | { view: 'home' }
  | { view: 'thought-map'; filterCourse?: 'all' | 'ap1' | 'ap2' }
  | { view: 'lab'; labId: string }
  | { view: 'audit' };

interface NavbarProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function Navbar({ route, onNavigate }: NavbarProps) {
  const { sessionId, syncState, theme, toggleTheme, records, presets, switchSessionId, resetAllProgress } =
    useProgress();
  const [syncOpen, setSyncOpen] = useState(false);
  const [labsMenuOpen, setLabsMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileLabsOpen, setMobileLabsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importId, setImportId] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

  const liveLabs = LAB_DEFINITIONS.filter((l) => l.implemented);
  const savedItemCount =
    Object.values(records).filter((r) => r.status !== 'not_started').length + presets.length;

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setSyncOpen(false);
        setLabsMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSyncOpen(false);
        setLabsMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const navigateAndClose = (next: AppRoute) => {
    setLabsMenuOpen(false);
    setMobileMenuOpen(false);
    setSyncOpen(false);
    onNavigate(next);
  };

  const handleCopy = () => {
    void navigator.clipboard?.writeText(sessionId);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleImport = async () => {
    if (!importId.trim()) return;
    await switchSessionId(importId.trim());
    setImportId('');
    setSyncOpen(false);
  };

  const handleResetAll = async () => {
    setResetting(true);
    try {
      await resetAllProgress();
      setResetDone(true);
      window.setTimeout(() => {
        setResetDone(false);
        setSyncOpen(false);
      }, 1000);
    } finally {
      setResetting(false);
    }
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/92 backdrop-blur-md"
    >
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-6">
        <button
          type="button"
          onClick={() => navigateAndClose({ view: 'home' })}
          className="flex min-w-0 items-center gap-2 text-left transition-opacity hover:opacity-90 sm:gap-2.5"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-400">
            <Atom className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <span className="font-display block truncate text-xs font-bold leading-tight text-[var(--text-primary)] sm:text-sm">
              AP Physics Virtual Lab
            </span>
            <span className="hidden text-[11px] leading-tight text-[var(--text-muted)] sm:block">
              AP Physics 1 &amp; 2 · 3D Studio
            </span>
          </div>
        </button>

        {/* Desktop Primary Nav */}
        <nav className="hidden items-center gap-1 md:flex lg:gap-2" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => navigateAndClose({ view: 'thought-map' })}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              route.view === 'thought-map'
                ? 'bg-sky-500/15 text-sky-400'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            <span>Thought Map</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setSyncOpen(false);
                setLabsMenuOpen((o) => !o);
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                route.view === 'lab'
                  ? 'bg-sky-500/15 text-sky-400'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>3D Labs</span>
              <ChevronDown className="h-3 w-3 opacity-75" />
            </button>

            {labsMenuOpen && (
              <div className="studio-surface absolute left-1/2 top-11 z-50 w-72 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 rounded-xl p-2 shadow-2xl">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Live Interactive 3D Labs ({liveLabs.length})
                </div>
                <div className="mt-1 max-h-[68dvh] space-y-0.5 overflow-y-auto pr-0.5">
                  {liveLabs.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => navigateAndClose({ view: 'lab', labId: l.id })}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                        route.view === 'lab' && route.labId === l.id
                          ? 'bg-sky-500/20 font-semibold text-sky-300'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="truncate">{l.title}</span>
                      <span className="font-mono-num shrink-0 text-[10px] text-[var(--text-muted)]">
                        U{l.unitNumber}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigateAndClose({ view: 'audit' })}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              route.view === 'audit'
                ? 'bg-amber-500/15 text-amber-400'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>CED Audit</span>
          </button>
        </nav>

        {/* Right Controls + Mobile Menu Toggle */}
        <div className="relative flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setLabsMenuOpen(false);
              setMobileMenuOpen(false);
              setSyncOpen((o) => !o);
            }}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:px-2.5"
            title="Student Sync & Neon Persistence Status"
            aria-label="Student Sync Status"
          >
            {syncState === 'neon-synced' ? (
              <Cloud className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Database className="h-3.5 w-3.5 text-sky-400" />
            )}
            <span className="hidden lg:inline">
              {syncState === 'neon-synced' ? 'Neon Synced' : 'Local Mode'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light studio mode' : 'Switch to dark studio mode'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setSyncOpen(false);
              setMobileMenuOpen((o) => !o);
            }}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          {syncOpen && (
            <div className="studio-surface absolute right-0 top-11 z-50 w-[min(20rem,calc(100vw-1.5rem))] rounded-xl p-4 shadow-2xl">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-display text-xs font-semibold text-[var(--text-primary)]">
                  Student Progress Sync
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    syncState === 'neon-synced'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-sky-500/15 text-sky-400'
                  }`}
                >
                  {syncState === 'neon-synced' ? 'Neon Postgres Active' : 'Local-First Cache'}
                </span>
              </div>
              <p className="mb-3 text-xs leading-relaxed text-[var(--text-muted)]">
                Progress, AP prompt predictions, and presets save instantly in this browser and sync
                to Neon Postgres automatically when deployed on Vercel with{' '}
                <code className="font-mono-num text-[11px]">DATABASE_URL</code>.
              </p>

              <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                Your Anonymous Sync ID
              </label>
              <div className="mb-3 flex items-center gap-1.5">
                <code className="font-mono-num min-w-0 flex-1 truncate rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)]">
                  {sessionId}
                </code>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex shrink-0 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-primary)] hover:border-sky-400/50"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                Restore Sync ID from another device
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={importId}
                  onChange={(e) => setImportId(e.target.value)}
                  placeholder="stu_..."
                  className="font-mono-num min-w-0 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={handleImport}
                  className="shrink-0 rounded-md bg-sky-500 px-2.5 py-1 text-xs font-medium text-slate-950 hover:bg-sky-400"
                >
                  Load
                </button>
              </div>

              <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  disabled={resetting || (savedItemCount === 0 && !resetDone)}
                  onClick={handleResetAll}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-400 transition-colors hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {resetDone ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-400">All Progress Cleared</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className={`h-3.5 w-3.5 ${resetting ? 'animate-spin' : ''}`} />
                      <span>
                        {resetting
                          ? 'Clearing...'
                          : savedItemCount > 0
                            ? `Reset All Progress (${savedItemCount})`
                            : 'Reset All Progress'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer (< md) */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => navigateAndClose({ view: 'thought-map' })}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                route.view === 'thought-map'
                  ? 'bg-sky-500/15 text-sky-400'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Network className="h-4 w-4" />
              <span>Thought Map</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileLabsOpen((o) => !o)}
              className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                route.view === 'lab'
                  ? 'bg-sky-500/15 text-sky-400'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4" />
                <span>3D Labs ({liveLabs.length})</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${mobileLabsOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {mobileLabsOpen && (
              <div className="ml-2 max-h-[45dvh] space-y-0.5 overflow-y-auto border-l border-[var(--border-subtle)] pl-2.5">
                {liveLabs.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => navigateAndClose({ view: 'lab', labId: l.id })}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      route.view === 'lab' && route.labId === l.id
                        ? 'bg-sky-500/20 font-semibold text-sky-300'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="truncate">{l.title}</span>
                    <span className="font-mono-num shrink-0 text-[10px] text-[var(--text-muted)]">
                      U{l.unitNumber}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => navigateAndClose({ view: 'audit' })}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                route.view === 'audit'
                  ? 'bg-amber-500/15 text-amber-400'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>CED Audit</span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
