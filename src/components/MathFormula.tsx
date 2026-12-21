import { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function MathFormula({ latex, displayMode = false, className = '' }: MathFormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return latex;
    }
  }, [latex, displayMode]);

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
      aria-label={latex}
    />
  );
}

/**
 * Renders prose containing inline `$...$` LaTeX math segments cleanly with KaTeX.
 */
export function RichPhysicsText({ text, className = '' }: { text: string; className?: string }) {
  const parts = useMemo(() => {
    const tokens: { isMath: boolean; content: string }[] = [];
    const regex = /\$([^$]+)\$/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ isMath: false, content: text.slice(lastIndex, match.index) });
      }
      tokens.push({ isMath: true, content: match[1] });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      tokens.push({ isMath: false, content: text.slice(lastIndex) });
    }
    return tokens;
  }, [text]);

  return (
    <span className={className}>
      {parts.map((part, idx) =>
        part.isMath ? (
          <MathFormula key={idx} latex={part.content} />
        ) : (
          <span key={idx}>{part.content}</span>
        ),
      )}
    </span>
  );
}
