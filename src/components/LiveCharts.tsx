import { useEffect, useRef } from 'react';
import { useProgress } from '../store/progressStore';
import { MathFormula } from './MathFormula';

export interface EnergyBarItem {
  label: string;
  latex?: string;
  value: number;
  color: string;
}

export function EnergyBarChart({
  title = 'Live Energy Bar Chart (LOL)',
  unitLabel = 'Joules (J)',
  bars,
  maxScale,
  scaleResetKey,
  signed,
}: {
  title?: string;
  unitLabel?: string;
  bars: EnergyBarItem[];
  /** Explicit fixed full-scale magnitude so variable bars never self-normalize to 100% */
  maxScale?: number;
  /** Resets the automatic high-water-mark scale when parameters or modes change */
  scaleResetKey?: string | number;
  /** Force symmetric (+ / -) zero-centered axis for signed potential wells */
  signed?: boolean;
}) {
  const currentMax = Math.max(0, ...bars.map((b) => Math.abs(b.value)));
  const hasNegativeNow = Boolean(signed) || bars.some((b) => b.value < -0.05);

  // High-water-mark scale tracking for dynamic/signed charts without an explicit maxScale
  const peakRef = useRef<{ key: string | number | undefined; max: number; wasSigned: boolean }>({
    key: scaleResetKey,
    max: Math.max(10, currentMax),
    wasSigned: hasNegativeNow,
  });

  if (peakRef.current.key !== scaleResetKey) {
    peakRef.current = {
      key: scaleResetKey,
      max: Math.max(10, currentMax),
      wasSigned: hasNegativeNow,
    };
  } else {
    if (hasNegativeNow) peakRef.current.wasSigned = true;
    if (currentMax > peakRef.current.max) peakRef.current.max = currentMax;
  }

  const hasNegative = Boolean(signed) || peakRef.current.wasSigned || hasNegativeNow;
  const maxAbs =
    maxScale !== undefined && maxScale > 0
      ? Math.max(maxScale, currentMax)
      : scaleResetKey !== undefined || hasNegative
        ? Math.max(10, peakRef.current.max)
        : Math.max(10, currentMax);

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--text-primary)]">{title}</span>
        <span className="font-mono-num text-[10px] font-medium text-[var(--text-secondary)]">
          {hasNegative ? `±${maxAbs.toFixed(0)} ` : ''}
          {unitLabel}
        </span>
      </div>
      <div className="flex h-36 items-end gap-2.5 pt-2">
        {bars.map((bar) => {
          const pct = Math.min(100, (Math.abs(bar.value) / maxAbs) * 100);
          const isNeg = bar.value < 0;
          return (
            <div key={bar.label} className="flex h-full flex-1 flex-col items-center justify-end">
              <span className="font-mono-num mb-1 text-[10px] text-[var(--text-secondary)]">
                {bar.value.toFixed(1)}
              </span>
              <div className="relative flex h-full w-full items-end justify-center rounded-md bg-[var(--bg-elevated)]/60 p-0.5">
                {hasNegative && (
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-[var(--border-strong)]" />
                )}
                {hasNegative ? (
                  <div
                    className="w-full rounded-sm transition-[height] duration-75"
                    style={{
                      height: `${pct * 0.48}%`,
                      backgroundColor: bar.color,
                      position: 'absolute',
                      top: isNeg ? '50%' : undefined,
                      bottom: isNeg ? undefined : '50%',
                    }}
                  />
                ) : (
                  <div
                    className="w-full rounded-sm transition-[height] duration-75"
                    style={{
                      height: `${Math.max(2, pct)}%`,
                      backgroundColor: bar.color,
                    }}
                  />
                )}
              </div>
              <span className="mt-1.5 text-xs font-medium text-[var(--text-primary)]">
                {bar.latex ? <MathFormula latex={bar.latex} /> : bar.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface SeriesTrace {
  label: string;
  latex?: string;
  color: string;
  unit: string;
  values: { x: number; y: number }[];
  fillArea?: boolean;
}

export function LiveCanvasGraph({
  title,
  xLabel,
  yLabel,
  traces,
  xRange,
}: {
  title: string;
  xLabel: string;
  yLabel: string;
  traces: SeriesTrace[];
  xRange?: [number, number];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useProgress();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const w = rect.width;
      const h = rect.height;
      const padL = 38;
      const padR = 10;
      const padT = 10;
      const padB = 22;
      const pw = w - padL - padR;
      const ph = h - padT - padB;

      const isDark = theme === 'dark';
      ctx.fillStyle = isDark ? '#0B1017' : '#F8FAFC';
      ctx.fillRect(0, 0, w, h);

      const allPts = traces.flatMap((tr) => tr.values);
      let xMin = xRange ? xRange[0] : 0;
      let xMax = xRange ? xRange[1] : Math.max(4, ...allPts.map((p) => p.x));
      if (!xRange && allPts.length > 0) {
        const latest = allPts[allPts.length - 1].x;
        if (latest > 10) {
          xMin = latest - 10;
          xMax = latest;
        }
      }

      let yMin = Math.min(0, ...allPts.map((p) => p.y));
      let yMax = Math.max(1, ...allPts.map((p) => p.y));
      const yPad = (yMax - yMin) * 0.12 || 1;
      yMin -= yPad * 0.5;
      yMax += yPad;

      const mapX = (x: number) => padL + ((x - xMin) / Math.max(xMax - xMin, 1e-4)) * pw;
      const mapY = (y: number) => padT + ph - ((y - yMin) / Math.max(yMax - yMin, 1e-4)) * ph;

      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.1)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const gy = padT + (ph * i) / 4;
        ctx.beginPath();
        ctx.moveTo(padL, gy);
        ctx.lineTo(w - padR, gy);
        ctx.stroke();

        const val = yMax - ((yMax - yMin) * i) / 4;
        ctx.fillStyle = '#64748B';
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(val.toFixed(1), padL - 4, gy + 3);
      }

      if (yMin < 0 && yMax > 0) {
        const y0 = mapY(0);
        ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.3)' : 'rgba(15,23,42,0.28)';
        ctx.beginPath();
        ctx.moveTo(padL, y0);
        ctx.lineTo(w - padR, y0);
        ctx.stroke();
      }

      for (const tr of traces) {
        if (tr.values.length < 2) continue;

        if (tr.fillArea) {
          const y0 = mapY(0);
          ctx.fillStyle = `${tr.color}2A`;
          ctx.beginPath();
          ctx.moveTo(mapX(tr.values[0].x), y0);
          for (const p of tr.values) {
            ctx.lineTo(mapX(p.x), mapY(p.y));
          }
          ctx.lineTo(mapX(tr.values[tr.values.length - 1].x), y0);
          ctx.closePath();
          ctx.fill();
        }

        ctx.strokeStyle = tr.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        tr.values.forEach((p, idx) => {
          const px = mapX(p.x);
          const py = mapY(p.y);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      ctx.fillStyle = isDark ? '#8FA0B5' : '#475569';
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(xLabel, w - padR, h - 5);
      ctx.textAlign = 'left';
      ctx.fillText(yLabel, padL + 4, padT + 10);
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [traces, xLabel, yLabel, xRange, theme]);

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--text-primary)]">{title}</span>
        <div className="flex items-center gap-2.5 text-[11px]">
          {traces.map((tr) => {
            const latest = tr.values[tr.values.length - 1]?.y ?? 0;
            return (
              <span key={tr.label} className="flex items-center gap-1 text-[var(--text-secondary)]">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tr.color }} />
                {tr.latex ? <MathFormula latex={tr.latex} /> : tr.label}:{' '}
                <strong className="font-mono-num text-[var(--text-primary)]">{latest.toFixed(2)}</strong>{' '}
                <span className="text-[10px]">{tr.unit}</span>
              </span>
            );
          })}
        </div>
      </div>
      <canvas ref={canvasRef} className="h-32 w-full rounded-md" />
    </div>
  );
}
