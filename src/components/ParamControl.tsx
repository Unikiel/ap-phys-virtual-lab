import { useState } from 'react';
import { MathFormula } from './MathFormula';

interface ParamControlProps {
  id: string;
  label: string;
  symbolLatex?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unitLatex?: string;
  unit: string;
  cedTag?: string;
  onChange: (value: number) => void;
}

export function ParamControl({
  id,
  label,
  symbolLatex,
  value,
  min,
  max,
  step,
  unitLatex,
  unit,
  cedTag,
  onChange,
}: ParamControlProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const formattedValue = String(Number(value.toFixed(2)));

  const handleNumericChange = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === '' || raw === '-' || raw === '.' || raw === '-.') return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    if (parsed >= min && parsed <= max) {
      onChange(parsed);
    }
  };

  const commitDraft = () => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed === '') return;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return;
    onChange(Math.max(min, Math.min(max, parsed)));
  };

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <label
          htmlFor={id}
          className="flex min-w-0 flex-wrap items-center gap-1 text-xs font-medium text-[var(--text-secondary)]"
        >
          <span>{label}</span>
          {symbolLatex && (
            <span className="text-[var(--text-primary)]">
              (<MathFormula latex={symbolLatex} />)
            </span>
          )}
          {cedTag && (
            <span className="font-mono-num ml-1 text-[10px] text-[var(--text-muted)]">
              [{cedTag}]
            </span>
          )}
        </label>
        <div className="flex shrink-0 items-center gap-1.5">
          <input
            type="number"
            aria-label={`${label} numeric input`}
            value={editing ? draft : formattedValue}
            min={min}
            max={max}
            step={step}
            onFocus={() => {
              setEditing(true);
              setDraft(formattedValue);
            }}
            onChange={(e) => handleNumericChange(e.target.value)}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitDraft();
                (e.target as HTMLInputElement).blur();
              } else if (e.key === 'Escape') {
                setEditing(false);
                (e.target as HTMLInputElement).blur();
              }
            }}
            className="font-mono-num w-16 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-right text-xs text-[var(--text-primary)]"
          />
          <span className="w-11 shrink-0 text-[11px] font-medium text-[var(--text-secondary)]">
            {unitLatex ? <MathFormula latex={unitLatex} /> : unit}
          </span>
        </div>
      </div>
      <input
        id={id}
        type="range"
        className="lab-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
