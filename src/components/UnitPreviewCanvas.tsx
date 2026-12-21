import { useEffect, useRef } from 'react';
import { renderUnitPreview } from '../physics/previewSolvers';
import { useProgress } from '../store/progressStore';

interface UnitPreviewCanvasProps {
  previewType: string;
  accent: string;
  label: string;
}

export function UnitPreviewCanvas({ previewType, accent, label }: UnitPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useProgress();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let visible = false;
    const start = performance.now();

    const drawFrame = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const targetW = Math.round(rect.width * dpr);
        const targetH = Math.round(rect.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        ctx.save();
        ctx.scale(dpr, dpr);
        const elapsed = prefersReduced ? 0.6 : (now - start) * 0.001;
        renderUnitPreview(ctx, rect.width, rect.height, previewType, elapsed, accent, theme === 'dark');
        ctx.restore();
      }
      if (visible && !prefersReduced) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const isIntersecting = entries[0]?.isIntersecting ?? false;
        visible = isIntersecting;
        if (visible) {
          cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(drawFrame);
        } else {
          cancelAnimationFrame(rafId);
        }
      },
      { threshold: 0.05 },
    );

    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [previewType, accent, theme]);

  return (
    <canvas
      ref={canvasRef}
      className="h-32 w-full rounded-lg border border-[var(--border-subtle)]"
      aria-label={`Live physics preview for ${label}`}
    />
  );
}
