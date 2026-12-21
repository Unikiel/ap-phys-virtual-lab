import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight, Eye, EyeOff, Sparkles } from 'lucide-react';
import type { LabPromptItem } from '../curriculum/types';
import { useProgress } from '../store/progressStore';
import { RichPhysicsText } from './MathFormula';

interface LabPromptsPanelProps {
  labId: string;
  prompts: LabPromptItem[];
}

export function LabPromptsPanel({ labId, prompts }: LabPromptsPanelProps) {
  const { records, savePromptResponse, togglePromptChecked, markLabCompleted } = useProgress();
  const [expanded, setExpanded] = useState(true);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const record = records[labId];
  const checkedCount = prompts.filter((p) => record?.promptChecked?.[p.id]).length;
  const isLabComplete = record?.status === 'completed';

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="flex w-full items-center justify-between px-3.5 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
          )}
          <div>
            <span className="font-display text-xs font-bold text-[var(--text-primary)]">
              AP Science Practice Lab Prompts
            </span>
            <span className="ml-2 text-[11px] text-[var(--text-muted)]">
              {checkedCount}/{prompts.length} verified
            </span>
          </div>
        </div>
        {isLabComplete && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            Lab Completed
          </span>
        )}
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-[var(--border-subtle)] p-3.5">
          {prompts.map((prompt, index) => {
            const answer = record?.promptAnswers?.[prompt.id] ?? '';
            const isChecked = Boolean(record?.promptChecked?.[prompt.id]);
            const isRubricOpen = Boolean(revealed[prompt.id]);

            return (
              <div
                key={prompt.id}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
              >
                <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-400">
                    Prompt {index + 1} · {prompt.sciencePractice}
                  </span>
                  <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                    CED: {prompt.cedCodes.join(', ')}
                  </span>
                </div>

                <h4 className="font-display text-xs font-bold text-[var(--text-primary)]">
                  <RichPhysicsText text={prompt.title} />
                </h4>

                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">Predict:</strong>{' '}
                  <RichPhysicsText text={prompt.predictionQuestion} />
                </p>

                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  <strong className="text-[var(--text-secondary)]">Observe:</strong>{' '}
                  <RichPhysicsText text={prompt.observationTask} />
                </p>

                <textarea
                  rows={2}
                  value={answer}
                  onChange={(e) => savePromptResponse(labId, prompt.id, e.target.value)}
                  placeholder="Write your prediction & observed evidence here (saved automatically)..."
                  className="mt-2 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealed((prev) => ({ ...prev, [prompt.id]: !prev[prompt.id] }))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-sky-400/50 hover:text-[var(--text-primary)]"
                  >
                    {isRubricOpen ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    {isRubricOpen ? 'Hide AP Rubric' : 'Check AP Rubric'}
                  </button>

                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => togglePromptChecked(labId, prompt.id, prompts.length)}
                      className="h-3.5 w-3.5 accent-emerald-400"
                    />
                    Verified with sim
                  </label>
                </div>

                {isRubricOpen && (
                  <div className="mt-2.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs leading-relaxed text-[var(--text-primary)]">
                    <div className="mb-0.5 flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                      <Sparkles className="h-3 w-3" />
                      AP Scoring Explanation
                    </div>
                    <RichPhysicsText text={prompt.rubricExplanation} />
                  </div>
                )}
              </div>
            );
          })}

          {!isLabComplete && (
            <button
              type="button"
              onClick={() => markLabCompleted(labId)}
              className="w-full rounded-lg border border-emerald-500/40 bg-emerald-500/15 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25"
            >
              Mark Lab Completed on Thought Map
            </button>
          )}
        </div>
      )}
    </div>
  );
}
