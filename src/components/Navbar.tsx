import { useState } from 'react';
import {
  Atom,
  Check,
  ChevronDown,
  Cloud,
  Copy,
  Database,
  FileSpreadsheet,
  FlaskConical,
  Moon,
  Network,
  RotateCcw,
  Sun,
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
  const { sessionId, syncState, theme, toggleTheme, records, presets, switchSessionId, resetAllProgress } = useProgress();
  const [syncOpen, setSyncOpen] = useState(false);
  const [labsMenuOpen, setLabsMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importId, setImportId] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const liveLabs = LAB_DEFINITIONS.filter((l) => l.implemented);
  const savedItemCount =
    Object.values(records).filter((r) => r.status !== 'not_started').length + presets.length;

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
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate({ view: 'home' })}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-90"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-400">
            <Atom className="h-4 w-4" />
          </span>
          <div>
            <span className="font-display block text-sm font-bold leading-tight text-[var(--text-primary)]">
              AP Physics Virtual Lab
            </span>
            <span className="block text-[11px] leading-tight text-[var(--text-muted)]">
              AP Physics 1 &amp; 2 · 3D Studio
            </span>
          </div>
        </button>

        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'thought-map' })}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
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
              onClick={() => setLabsMenuOpen((o) => !o)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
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
              <div className="studio-surface absolute left-0 top-10 z-50 w-72 rounded-xl p-2 shadow-2xl">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Live Interactive 3D Labs ({liveLabs.length})
                </div>
                <div className="mt-1 max-h-[70vh] space-y-0.5 overflow-y-auto pr-0.5">
                  {liveLabs.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        setLabsMenuOpen(false);
                        onNavigate({ view: 'lab', labId: l.id });
                      }}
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
            onClick={() => onNavigate({ view: 'audit' })}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
              route.view === 'audit'
                ? 'bg-amber-500/15 text-amber-400'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">CED Audit</span>
          </button>
        </nav>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSyncOpen((o) => !o)}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            title="Student Sync & Neon Persistence Status"
          >
            {syncState === 'neon-synced' ? (
              <Cloud className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Database className="h-3.5 w-3.5 text-sky-400" />
            )}
            <span className="hidden md:inline">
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

          {syncOpen && (
            <div className="studio-surface absolute right-0 top-11 z-50 w-80 rounded-xl p-4 shadow-2xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-display text-xs font-semibold text-[var(--text-primary)]">
                  Student Progress Sync
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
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
                <code className="font-mono-num flex-1 truncate rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)]">
                  {sessionId}
                </code>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-primary)] hover:border-sky-400/50"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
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
                  className="font-mono-num flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={handleImport}
                  className="rounded-md bg-sky-500 px-2.5 py-1 text-xs font-medium text-slate-950 hover:bg-sky-400"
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
    </header>
  );
}
