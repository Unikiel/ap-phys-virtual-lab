import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ProgressStatus } from '../curriculum/types';

export interface LabProgressRecord {
  status: ProgressStatus;
  promptAnswers: Record<string, string>;
  promptChecked: Record<string, boolean>;
  updatedAt: string;
}

export interface SavedLabPreset {
  id: string;
  labId: string;
  presetName: string;
  modeId: string;
  params: Record<string, number | boolean | string>;
  createdAt: string;
}

export type SyncState = 'checking' | 'local-only' | 'neon-synced' | 'syncing' | 'error';

interface ProgressContextValue {
  sessionId: string;
  syncState: SyncState;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  records: Record<string, LabProgressRecord>;
  presets: SavedLabPreset[];
  getLabStatus: (labId: string) => ProgressStatus;
  markLabInProgress: (labId: string) => void;
  markLabCompleted: (labId: string) => void;
  savePromptResponse: (labId: string, promptId: string, answer: string, checked?: boolean) => void;
  togglePromptChecked: (labId: string, promptId: string, totalPrompts: number) => void;
  savePreset: (labId: string, presetName: string, modeId: string, params: Record<string, number | boolean | string>) => Promise<void>;
  deletePreset: (presetId: string) => Promise<void>;
  switchSessionId: (newSessionId: string) => Promise<void>;
  resetAllProgress: () => Promise<void>;
}

const SESSION_KEY = 'ap_phys_lab_session_id_v1';
const PROGRESS_KEY = 'ap_phys_lab_progress_v1';
const PRESETS_KEY = 'ap_phys_lab_presets_v1';
const THEME_KEY = 'ap_phys_lab_theme_v1';

const LEGACY_KEYS = [
  'equilibrium_student_session_id',
  'equilibrium_lab_progress_v1',
  'equilibrium_lab_presets_v1',
  'equilibrium_theme',
];

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    // Full 128-bit cryptographic entropy so anonymous student sessions are unguessable at scale
    return `stu_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  return `stu_${Math.random().toString(36).slice(2, 18)}${Date.now().toString(36)}`;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [sessionId, setSessionId] = useState<string>(() => {
    try {
      for (const legacy of LEGACY_KEYS) {
        localStorage.removeItem(legacy);
      }
    } catch {
      // Ignore storage cleanup errors
    }
    const existing = localStorage.getItem(SESSION_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    const created = generateSessionId();
    localStorage.setItem(SESSION_KEY, created);
    return created;
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });

  const [records, setRecords] = useState<Record<string, LabProgressRecord>>(() =>
    safeReadJson<Record<string, LabProgressRecord>>(PROGRESS_KEY, {}),
  );

  const [presets, setPresets] = useState<SavedLabPreset[]>(() =>
    safeReadJson<SavedLabPreset[]>(PRESETS_KEY, []),
  );

  const [syncState, setSyncState] = useState<SyncState>('checking');
  const syncTimerRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
      root.classList.remove('light');
    }
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const hydrateFromCloud = useCallback(async (sid: string) => {
    setSyncState('checking');
    try {
      const [progRes, presetRes] = await Promise.all([
        fetch(`/api/progress?sessionId=${encodeURIComponent(sid)}`),
        fetch(`/api/presets?sessionId=${encodeURIComponent(sid)}`),
      ]);
      if (!progRes.ok) {
        setSyncState('local-only');
        return;
      }
      const progData = (await progRes.json()) as {
        mode?: string;
        records?: Record<string, LabProgressRecord>;
      };
      if (progData.mode === 'neon-postgres') {
        setSyncState('neon-synced');
        if (progData.records && Object.keys(progData.records).length > 0) {
          setRecords((local) => {
            const merged = { ...local, ...progData.records };
            localStorage.setItem(PROGRESS_KEY, JSON.stringify(merged));
            return merged;
          });
        }
        if (presetRes.ok) {
          const presetData = (await presetRes.json()) as { presets?: SavedLabPreset[] };
          if (presetData.presets && presetData.presets.length > 0) {
            setPresets(presetData.presets);
            localStorage.setItem(PRESETS_KEY, JSON.stringify(presetData.presets));
          }
        }
      } else {
        setSyncState('local-only');
      }
    } catch {
      setSyncState('local-only');
    }
  }, []);

  useEffect(() => {
    void hydrateFromCloud(sessionId);
  }, [hydrateFromCloud, sessionId]);

  const pushLabRecord = useCallback(
    (sid: string, labId: string, record: LabProgressRecord) => {
      if (syncTimerRef.current[labId]) {
        window.clearTimeout(syncTimerRef.current[labId]);
      }
      syncTimerRef.current[labId] = window.setTimeout(async () => {
        try {
          const res = await fetch('/api/progress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sessionId: sid,
              labId,
              status: record.status,
              promptAnswers: record.promptAnswers,
              promptChecked: record.promptChecked,
            }),
          });
          if (res.ok) {
            const json = (await res.json()) as { mode?: string };
            setSyncState(json.mode === 'neon-postgres' ? 'neon-synced' : 'local-only');
          }
        } catch {
          // Local-only fallback when running pure Vite dev server without Vercel API
        }
      }, 350);
    },
    [],
  );

  const mutateRecord = useCallback(
    (labId: string, updater: (prev: LabProgressRecord) => LabProgressRecord) => {
      setRecords((prevAll) => {
        const current: LabProgressRecord = prevAll[labId] ?? {
          status: 'not_started',
          promptAnswers: {},
          promptChecked: {},
          updatedAt: new Date().toISOString(),
        };
        const next = updater(current);
        const updatedAll = { ...prevAll, [labId]: next };
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(updatedAll));
        pushLabRecord(sessionId, labId, next);
        return updatedAll;
      });
    },
    [pushLabRecord, sessionId],
  );

  const getLabStatus = useCallback(
    (labId: string): ProgressStatus => records[labId]?.status ?? 'not_started',
    [records],
  );

  const markLabInProgress = useCallback(
    (labId: string) => {
      mutateRecord(labId, (prev) => ({
        ...prev,
        status: prev.status === 'completed' ? 'completed' : 'in_progress',
        updatedAt: new Date().toISOString(),
      }));
    },
    [mutateRecord],
  );

  const markLabCompleted = useCallback(
    (labId: string) => {
      mutateRecord(labId, (prev) => ({
        ...prev,
        status: 'completed',
        updatedAt: new Date().toISOString(),
      }));
    },
    [mutateRecord],
  );

  const savePromptResponse = useCallback(
    (labId: string, promptId: string, answer: string, checked?: boolean) => {
      mutateRecord(labId, (prev) => ({
        ...prev,
        status: prev.status === 'not_started' ? 'in_progress' : prev.status,
        promptAnswers: { ...prev.promptAnswers, [promptId]: answer },
        promptChecked:
          typeof checked === 'boolean'
            ? { ...prev.promptChecked, [promptId]: checked }
            : prev.promptChecked,
        updatedAt: new Date().toISOString(),
      }));
    },
    [mutateRecord],
  );

  const togglePromptChecked = useCallback(
    (labId: string, promptId: string, totalPrompts: number) => {
      mutateRecord(labId, (prev) => {
        const nextChecked = {
          ...prev.promptChecked,
          [promptId]: !prev.promptChecked[promptId],
        };
        const checkedCount = Object.values(nextChecked).filter(Boolean).length;
        const nextStatus: ProgressStatus =
          checkedCount >= totalPrompts ? 'completed' : 'in_progress';
        return {
          ...prev,
          status: nextStatus,
          promptChecked: nextChecked,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [mutateRecord],
  );

  const savePreset = useCallback(
    async (
      labId: string,
      presetName: string,
      modeId: string,
      params: Record<string, number | boolean | string>,
    ) => {
      const preset: SavedLabPreset = {
        id: `pre_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        labId,
        presetName: presetName.trim(),
        modeId,
        params,
        createdAt: new Date().toISOString(),
      };
      setPresets((prev) => {
        const next = [preset, ...prev];
        localStorage.setItem(PRESETS_KEY, JSON.stringify(next));
        return next;
      });
      try {
        await fetch('/api/presets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...preset, sessionId }),
        });
      } catch {
        // Local-first fallback
      }
    },
    [sessionId],
  );

  const deletePreset = useCallback(
    async (presetId: string) => {
      setPresets((prev) => {
        const next = prev.filter((p) => p.id !== presetId);
        localStorage.setItem(PRESETS_KEY, JSON.stringify(next));
        return next;
      });
      try {
        await fetch(
          `/api/presets?sessionId=${encodeURIComponent(sessionId)}&id=${encodeURIComponent(presetId)}`,
          { method: 'DELETE' },
        );
      } catch {
        // Local-first fallback
      }
    },
    [sessionId],
  );

  const switchSessionId = useCallback(
    async (newSessionId: string) => {
      const cleaned = newSessionId.trim();
      if (!/^[a-zA-Z0-9_-]{8,64}$/.test(cleaned)) return;
      localStorage.setItem(SESSION_KEY, cleaned);
      setSessionId(cleaned);
      await hydrateFromCloud(cleaned);
    },
    [hydrateFromCloud],
  );

  const resetAllProgress = useCallback(async () => {
    for (const timer of Object.values(syncTimerRef.current)) {
      window.clearTimeout(timer);
    }
    syncTimerRef.current = {};
    setRecords({});
    setPresets([]);
    localStorage.removeItem(PROGRESS_KEY);
    localStorage.removeItem(PRESETS_KEY);
    try {
      await fetch(`/api/progress?sessionId=${encodeURIComponent(sessionId)}`, {
        method: 'DELETE',
      });
    } catch {
      // Local-first fallback
    }
  }, [sessionId]);

  const value = useMemo<ProgressContextValue>(
    () => ({
      sessionId,
      syncState,
      theme,
      toggleTheme,
      records,
      presets,
      getLabStatus,
      markLabInProgress,
      markLabCompleted,
      savePromptResponse,
      togglePromptChecked,
      savePreset,
      deletePreset,
      switchSessionId,
      resetAllProgress,
    }),
    [
      sessionId,
      syncState,
      theme,
      toggleTheme,
      records,
      presets,
      getLabStatus,
      markLabInProgress,
      markLabCompleted,
      savePromptResponse,
      togglePromptChecked,
      savePreset,
      deletePreset,
      switchSessionId,
      resetAllProgress,
    ],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}
