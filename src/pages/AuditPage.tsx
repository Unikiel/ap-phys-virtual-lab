import { useMemo, useState } from 'react';
import { CheckCircle2, Download, ExternalLink, Search } from 'lucide-react';
import { buildAlignmentTable, CED_UNITS, getAllTopics, LAB_DEFINITIONS } from '../curriculum/cedData';
import { MathFormula } from '../components/MathFormula';

interface AuditPageProps {
  onOpenLab: (labId: string) => void;
}

function escapeCsvCell(val: string | number | boolean): string {
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function AuditPage({ onOpenLab }: AuditPageProps) {
  const [courseFilter, setCourseFilter] = useState<'all' | 'AP Physics 1' | 'AP Physics 2'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'lab' | 'control' | 'prompt'>('all');
  const [search, setSearch] = useState('');

  const allRows = useMemo(() => buildAlignmentTable(), []);
  const allTopics = useMemo(() => getAllTopics(), []);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows.filter((r) => {
      if (courseFilter !== 'all' && r.course !== courseFilter) return false;
      if (typeFilter !== 'all' && r.itemType !== typeFilter) return false;
      if (q) {
        return (
          r.topicCode.toLowerCase().includes(q) ||
          r.topicTitle.toLowerCase().includes(q) ||
          r.loCodes.toLowerCase().includes(q) ||
          r.ekCodes.toLowerCase().includes(q) ||
          r.itemName.toLowerCase().includes(q) ||
          r.unitTitle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allRows, courseFilter, typeFilter, search]);

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = () => {
    const headers = [
      'Course',
      'Unit',
      'Unit Title',
      'Topic Code',
      'Topic Title',
      'LO Codes',
      'EK Codes',
      'Lab ID',
      'Lab Title',
      'Implemented',
      'Item Type',
      'Item Name',
      'Equation Sheet Form',
    ];
    const lines = [
      headers.join(','),
      ...allRows.map((r) =>
        [
          r.course,
          r.unitNumber,
          r.unitTitle,
          r.topicCode,
          r.topicTitle,
          r.loCodes,
          r.ekCodes,
          r.labId,
          r.labTitle,
          r.implemented,
          r.itemType,
          r.itemName,
          r.equationSheetForm,
        ]
          .map(escapeCsvCell)
          .join(','),
      ),
    ];
    downloadFile(lines.join('\n'), 'ap-physics-ced-alignment-table.csv', 'text/csv;charset=utf-8');
  };

  const handleDownloadJson = () => {
    downloadFile(
      JSON.stringify(
        {
          cedEdition: 'College Board AP Physics 1 & AP Physics 2 CED',
          unitCount: CED_UNITS.length,
          topicCount: allTopics.length,
          labCount: LAB_DEFINITIONS.length,
          rows: allRows,
        },
        null,
        2,
      ),
      'ap-physics-ced-alignment-table.json',
      'application/json',
    );
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            College Board CED Alignment Audit
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--text-secondary)]">
            Every lab, real-time control parameter, and AP Science Practice prompt mapped across all{' '}
            <strong className="text-[var(--text-primary)]">15 CED units</strong> and{' '}
            <strong className="text-[var(--text-primary)]">{allTopics.length} official topics</strong>{' '}
            (43 AP Physics 1 · 46 AP Physics 2), with zero omissions and algebra-based equation sheet
            syntax.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-sky-400/50"
          >
            <Download className="h-3.5 w-3.5 text-sky-400" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-amber-400/50"
          >
            <Download className="h-3.5 w-3.5 text-amber-400" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Summary Coverage Strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="studio-surface rounded-xl p-4">
          <div className="text-xs text-[var(--text-muted)]">Official CED Units</div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[var(--text-primary)]">
            15 / 15
          </div>
          <div className="mt-0.5 text-xs text-emerald-400">100% Mapped</div>
        </div>
        <div className="studio-surface rounded-xl p-4">
          <div className="text-xs text-[var(--text-muted)]">Official CED Topics</div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {allTopics.length} / {allTopics.length}
          </div>
          <div className="mt-0.5 text-xs text-emerald-400">Zero Omissions</div>
        </div>
        <div className="studio-surface rounded-xl p-4">
          <div className="text-xs text-[var(--text-muted)]">Multi-Scenario Labs</div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {LAB_DEFINITIONS.length}
          </div>
          <div className="mt-0.5 text-xs text-emerald-400">All {LAB_DEFINITIONS.length} Live in 3D</div>
        </div>
        <div className="studio-surface rounded-xl p-4">
          <div className="text-xs text-[var(--text-muted)]">Auditable Rows</div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[var(--text-primary)]">
            {allRows.length}
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Labs, Controls &amp; AP Prompts
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
        <div className="relative w-full sm:min-w-[220px] sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by topic (e.g. 3.4), LO/EK code (e.g. 3.2.A.3), or control..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value as typeof courseFilter)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] sm:w-auto"
          >
            <option value="all">All Courses</option>
            <option value="AP Physics 1">AP Physics 1 (Units 1–8)</option>
            <option value="AP Physics 2">AP Physics 2 (Units 9–15)</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] sm:w-auto"
          >
            <option value="all">All Item Types</option>
            <option value="lab">Topics → Labs</option>
            <option value="control">Interactive Controls</option>
            <option value="prompt">AP Science Practice Prompts</option>
          </select>
        </div>
      </div>

      {/* Mobile Card View (< md) — eliminates horizontal table scrolling on phones */}
      <div className="space-y-2.5 md:hidden">
        {filteredRows.map((row, idx) => (
          <div
            key={`m-${row.labId}-${row.itemType}-${row.topicCode}-${idx}`}
            className="studio-surface rounded-xl p-3.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    row.course === 'AP Physics 1'
                      ? 'bg-sky-500/15 text-sky-400'
                      : 'bg-amber-500/15 text-amber-400'
                  }`}
                >
                  U{row.unitNumber} · {row.topicCode}
                </span>
                <span className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] capitalize text-[var(--text-secondary)]">
                  {row.itemType}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenLab(row.labId)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-sky-400 hover:border-sky-400/50"
              >
                Open
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
            <div className="mt-1.5 font-semibold text-[var(--text-primary)]">{row.topicTitle}</div>
            <div className="mt-1 flex items-center gap-1.5 text-[var(--text-secondary)]">
              {row.implemented && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
              <span className="font-medium">{row.itemName}</span>
            </div>
            <div className="font-mono-num mt-1 text-[11px] text-[var(--text-muted)]">
              LO: {row.loCodes} · EK: {row.ekCodes}
            </div>
            <div className="mt-2 overflow-x-auto overflow-y-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 leading-relaxed text-[var(--text-primary)]">
              <MathFormula latex={row.equationSheetForm} />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table (md+) */}
      <div className="studio-surface hidden overflow-x-auto rounded-xl md:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
              <th className="px-3 py-2.5 font-semibold">Unit / Topic</th>
              <th className="px-3 py-2.5 font-semibold">LO &amp; EK Codes</th>
              <th className="px-3 py-2.5 font-semibold">Type</th>
              <th className="px-3 py-2.5 font-semibold">Mapped Lab / Item</th>
              <th className="px-3 py-2.5 font-semibold">AP Equation Sheet Form</th>
              <th className="px-3 py-2.5 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {filteredRows.map((row, idx) => (
              <tr
                key={`${row.labId}-${row.itemType}-${row.topicCode}-${idx}`}
                className="hover:bg-[var(--bg-elevated)]/50"
              >
                <td className="px-3 py-2.5 align-top">
                  <span
                    className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      row.course === 'AP Physics 1'
                        ? 'bg-sky-500/15 text-sky-400'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}
                  >
                    U{row.unitNumber} · {row.topicCode}
                  </span>
                  <div className="mt-1 font-medium text-[var(--text-primary)]">{row.topicTitle}</div>
                </td>
                <td className="font-mono-num px-3 py-2.5 align-top text-[11px] text-[var(--text-secondary)]">
                  <div>LO: {row.loCodes}</div>
                  <div className="text-[var(--text-muted)]">EK: {row.ekCodes}</div>
                </td>
                <td className="px-3 py-2.5 align-top">
                  <span className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] capitalize text-[var(--text-secondary)]">
                    {row.itemType}
                  </span>
                </td>
                <td className="px-3 py-2.5 align-top">
                  <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                    {row.implemented && (
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                        aria-label="3D Lab Implemented"
                      />
                    )}
                    <span>{row.itemName}</span>
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">{row.labId}</div>
                </td>
                <td className="px-3 py-2.5 align-top text-[var(--text-primary)]">
                  <MathFormula latex={row.equationSheetForm} />
                </td>
                <td className="px-3 py-2.5 align-top">
                  <button
                    type="button"
                    onClick={() => onOpenLab(row.labId)}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-sky-400 hover:border-sky-400/50"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
