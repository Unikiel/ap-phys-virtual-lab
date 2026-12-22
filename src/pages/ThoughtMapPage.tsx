import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  Expand,
  GitBranch,
  List,
  Minimize2,
  Network,
  RotateCcw,
  Search,
} from 'lucide-react';
import { CED_UNITS, getLabById, LAB_DEFINITIONS } from '../curriculum/cedData';
import type { CourseId } from '../curriculum/types';
import { MathFormula } from '../components/MathFormula';
import { useProgress } from '../store/progressStore';
import {
  CIRCLE_METRICS,
  computeThoughtMapLayout,
  type GraphEdge,
  type GraphNode,
} from './thoughtMapLayout';

interface ThoughtMapPageProps {
  initialCourseFilter?: 'all' | CourseId;
  onOpenLab: (labId: string) => void;
}

function computeHierarchyPath(source: GraphNode, target: GraphNode): string {
  const dir = target.x >= source.x ? 1 : -1;
  const sx = source.x + dir * source.r;
  const sy = source.y;
  const tx = target.x - dir * target.r;
  const ty = target.y;
  const midX = (sx + tx) / 2;
  return `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`;
}

function computeConceptPath(
  source: GraphNode,
  target: GraphNode,
  sameSide: boolean,
): string {
  // Attach on the inner side of each Unit circle so concept arcs never cross Topics/Labs
  const sx = source.x - source.side * source.r;
  const sy = source.y;
  const tx = target.x - target.side * target.r;
  const ty = target.y;

  if (!sameSide) {
    const midX = (sx + tx) / 2;
    return `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`;
  }

  const spanY = Math.abs(ty - sy);
  const bow = Math.min(82, 24 + spanY * 0.09);
  const anchorX = source.side === -1 ? Math.max(sx, tx) : Math.min(sx, tx);
  const ctrlX = anchorX - source.side * bow;
  const midY = (sy + ty) / 2;
  return `M ${sx} ${sy} Q ${ctrlX} ${midY} ${tx} ${ty}`;
}

export function ThoughtMapPage({ initialCourseFilter = 'all', onOpenLab }: ThoughtMapPageProps) {
  const { getLabStatus } = useProgress();
  const [courseFilter, setCourseFilter] = useState<'all' | CourseId>(initialCourseFilter);
  const [unitFilter, setUnitFilter] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedUnits, setExpandedUnits] = useState<Set<number>>(() => new Set());
  const [showConceptLinks, setShowConceptLinks] = useState(true);
  const [viewMode, setViewMode] = useState<'graph' | 'list'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 'list' : 'graph',
  );
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<GraphEdge | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const gRef = useRef<SVGGElement | null>(null);
  const boundsRef = useRef({ minX: -400, maxX: 400, minY: -250, maxY: 250 });

  const { nodes, edges, bounds } = useMemo(
    () =>
      computeThoughtMapLayout({
        courseFilter,
        unitFilter,
        query: searchQuery,
        expandedUnits,
        getLabStatus,
      }),
    [courseFilter, unitFilter, searchQuery, expandedUnits, getLabStatus],
  );

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  boundsRef.current = bounds;

  const fitToBounds = useCallback(
    (
      targetBounds: { minX: number; maxX: number; minY: number; maxY: number },
      animate = true,
      maxScale = 1.05,
    ) => {
      const svgEl = svgRef.current;
      const zoom = zoomBehaviorRef.current;
      if (!svgEl || !zoom) return;

      const { width, height } = svgEl.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;

      const padX = width < 500 ? 12 : 28;
      const padTop = width < 500 ? 14 : 24;
      const padBottom = width < 500 ? 20 : 38;
      const boxW = Math.max(1, targetBounds.maxX - targetBounds.minX);
      const boxH = Math.max(1, targetBounds.maxY - targetBounds.minY);
      const scale = Math.max(
        0.12,
        Math.min((width - padX * 2) / boxW, (height - padTop - padBottom) / boxH, maxScale),
      );

      const cx = (targetBounds.minX + targetBounds.maxX) / 2;
      const cy = (targetBounds.minY + targetBounds.maxY) / 2;
      const usableCenterY = padTop + (height - padTop - padBottom) / 2;
      const transform = d3.zoomIdentity
        .translate(width / 2 - cx * scale, usableCenterY - cy * scale)
        .scale(scale);

      const selection = d3.select(svgEl);
      if (animate) {
        selection.transition().duration(420).call(zoom.transform, transform);
      } else {
        selection.call(zoom.transform, transform);
      }
    },
    [],
  );

  // Attach D3 zoom & pan + ResizeObserver to SVG whenever Graph view is active
  useEffect(() => {
    if (viewMode !== 'graph') return;
    const svgEl = svgRef.current;
    const gEl = gRef.current;
    if (!svgEl || !gEl) return;

    const svg = d3.select(svgEl);
    const g = d3.select(gEl);

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 2.8])
      .on('zoom', (event) => {
        g.attr('transform', event.transform.toString());
      });

    zoomBehaviorRef.current = zoom;
    svg.call(zoom);
    fitToBounds(boundsRef.current, false);

    let rafId = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        fitToBounds(boundsRef.current, false);
      });
    });
    ro.observe(svgEl);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      svg.on('.zoom', null);
    };
  }, [viewMode, fitToBounds]);

  // Auto-fit smoothly whenever visible graph footprint changes
  const hasFittedRef = useRef(false);
  useEffect(() => {
    if (viewMode !== 'graph') return;
    const animate = hasFittedRef.current;
    hasFittedRef.current = true;
    fitToBounds(bounds, animate);
  }, [bounds, fitToBounds, viewMode]);

  const filteredMobileUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CED_UNITS.filter((u) => {
      if (courseFilter !== 'all' && u.courseId !== courseFilter) return false;
      if (unitFilter !== 'all' && u.unitNumber !== unitFilter) return false;
      if (!q) return true;
      return (
        u.title.toLowerCase().includes(q) ||
        `unit ${u.unitNumber}`.includes(q) ||
        u.governingLaw.toLowerCase().includes(q) ||
        u.topics.some(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.code.toLowerCase().includes(q) ||
            t.governingLaw.toLowerCase().includes(q),
        ) ||
        u.labIds.some((id) => getLabById(id)?.title.toLowerCase().includes(q))
      );
    });
  }, [courseFilter, unitFilter, searchQuery]);

  const resetZoom = () => fitToBounds(bounds, true);

  const toggleUnitExpand = (unitNumber: number) => {
    setExpandedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(unitNumber)) next.delete(unitNumber);
      else next.add(unitNumber);
      return next;
    });
  };

  const expandAll = () => setExpandedUnits(new Set(CED_UNITS.map((u) => u.unitNumber)));
  const collapseAll = () => setExpandedUnits(new Set());

  const highlightedEdgeIds = useMemo(() => {
    const ids = new Set<string>();
    if (hoveredEdge) {
      ids.add(hoveredEdge.id);
      return ids;
    }
    if (!hoveredNode) return ids;

    for (const edge of edges) {
      if (edge.source === hoveredNode.id || edge.target === hoveredNode.id) {
        ids.add(edge.id);
      }
      if (hoveredNode.kind === 'lab' && edge.kind === 'hierarchy') {
        const src = nodeById.get(edge.source);
        const tgt = nodeById.get(edge.target);
        if (src?.kind === 'unit' && tgt?.kind === 'topic' && tgt.labId === hoveredNode.labId) {
          ids.add(edge.id);
        }
      }
    }
    return ids;
  }, [edges, hoveredEdge, hoveredNode, nodeById]);

  const completedLabs = LAB_DEFINITIONS.filter((l) => getLabStatus(l.id) === 'completed').length;
  const inProgressLabs = LAB_DEFINITIONS.filter((l) => getLabStatus(l.id) === 'in_progress').length;

  const hierarchyEdges = useMemo(() => edges.filter((e) => e.kind === 'hierarchy'), [edges]);
  const conceptEdges = useMemo(
    () => (showConceptLinks ? edges.filter((e) => e.kind === 'concept') : []),
    [edges, showConceptLinks],
  );

  const hoveredUnitConceptLinks = useMemo(() => {
    if (!hoveredNode || hoveredNode.kind !== 'unit') return [];
    return conceptEdges
      .filter((e) => e.source === hoveredNode.id || e.target === hoveredNode.id)
      .map((e) => {
        const otherId = e.source === hoveredNode.id ? e.target : e.source;
        const other = nodeById.get(otherId);
        return {
          id: e.id,
          otherBadge: other?.badgeText ?? otherId,
          label: e.label ?? '',
        };
      });
  }, [conceptEdges, hoveredNode, nodeById]);

  return (
    <div className="relative flex h-[calc(100dvh-3.5rem)] flex-col overflow-hidden bg-[var(--bg-canvas)]">
      {/* Top Filter Toolbar */}
      <div className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 py-2 backdrop-blur-md sm:gap-3 sm:px-4 sm:py-2.5">
        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
          <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-xs">
            {(['all', 'ap1', 'ap2'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setCourseFilter(c);
                  setUnitFilter('all');
                }}
                className={`rounded-md px-2 py-1 font-medium transition-colors sm:px-2.5 ${
                  courseFilter === c
                    ? c === 'ap2'
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-sky-500/20 text-sky-400'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="sm:hidden">
                  {c === 'all' ? 'All (15)' : c === 'ap1' ? 'AP 1' : 'AP 2'}
                </span>
                <span className="hidden sm:inline">
                  {c === 'all' ? 'All Courses (15 Units)' : c === 'ap1' ? 'AP Physics 1' : 'AP Physics 2'}
                </span>
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by Unit"
            value={unitFilter}
            onChange={(e) => {
              const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
              setUnitFilter(val);
              if (val !== 'all') setExpandedUnits(new Set([val]));
            }}
            className="min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] sm:max-w-[230px] sm:flex-none"
          >
            <option value="all">All Units</option>
            {CED_UNITS.filter((u) => courseFilter === 'all' || u.courseId === courseFilter).map(
              (u) => (
                <option key={u.unitNumber} value={u.unitNumber}>
                  Unit {u.unitNumber}: {u.title}
                </option>
              ),
            )}
          </select>

          <div className="relative min-w-[160px] flex-1 sm:flex-none">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic, law, or lab..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:w-56 lg:w-64"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs sm:gap-2">
          <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 md:hidden">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
                viewMode === 'list'
                  ? 'bg-sky-500/20 text-sky-400'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <List className="h-3 w-3" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('graph')}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
                viewMode === 'graph'
                  ? 'bg-sky-500/20 text-sky-400'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Network className="h-3 w-3" />
              Graph
            </button>
          </div>

          <span className="hidden items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[var(--text-secondary)] xl:flex">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <strong className="font-mono-num text-[var(--text-primary)]">{completedLabs}</strong>{' '}
              Done
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-sky-400" />
              <strong className="font-mono-num text-[var(--text-primary)]">{inProgressLabs}</strong>{' '}
              In Progress
            </span>
            <span className="flex items-center gap-1">
              <Circle className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <strong className="font-mono-num text-[var(--text-primary)]">
                {LAB_DEFINITIONS.length - completedLabs - inProgressLabs}
              </strong>{' '}
              Remaining
            </span>
          </span>

          {viewMode === 'graph' && (
            <button
              type="button"
              onClick={() => setShowConceptLinks((v) => !v)}
              className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 transition-colors sm:px-2.5 ${
                showConceptLinks
                  ? 'border-sky-500/40 bg-sky-500/10 text-sky-400'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title="Toggle cross-unit physics concept links"
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Links</span>
            </button>
          )}

          <button
            type="button"
            onClick={expandAll}
            className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:px-2.5"
            title="Expand all 15 unit clusters"
          >
            <Expand className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Expand All</span>
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:px-2.5"
            title="Collapse to Course → Unit overview"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Overview</span>
          </button>
          {viewMode === 'graph' && (
            <button
              type="button"
              onClick={resetZoom}
              className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:px-2.5"
              title="Fit graph to view"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Touch-Friendly List Explorer (default on mobile < 640px, toggleable on < md) */}
      {viewMode === 'list' ? (
        <div className="flex-1 overflow-y-auto px-3 py-3 sm:px-4">
          <div className="mx-auto max-w-2xl space-y-3 pb-6">
            {filteredMobileUnits.map((u) => {
              const isExpanded = expandedUnits.has(u.unitNumber) || Boolean(searchQuery.trim());
              const isAp1 = u.courseId === 'ap1';
              return (
                <div
                  key={u.unitNumber}
                  className="studio-surface overflow-hidden rounded-xl"
                >
                  <button
                    type="button"
                    onClick={() => toggleUnitExpand(u.unitNumber)}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold ${
                          isAp1
                            ? isExpanded
                              ? 'border-sky-400 bg-sky-400 text-slate-950'
                              : 'border-sky-400 text-sky-400'
                            : isExpanded
                              ? 'border-amber-400 bg-amber-400 text-slate-950'
                              : 'border-amber-400 text-amber-400'
                        }`}
                      >
                        U{u.unitNumber}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[var(--text-primary)]">
                          {u.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {u.topics.length} topics · {u.labIds.length} 3D labs · {u.examWeight}
                        </div>
                      </div>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-3.5 py-2.5">
                    <div className="mb-2 overflow-x-auto overflow-y-hidden text-xs leading-relaxed text-[var(--text-primary)]">
                      <MathFormula latex={u.equationLatex} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {u.labIds.map((labId) => {
                        const lab = getLabById(labId);
                        if (!lab) return null;
                        return (
                          <button
                            key={labId}
                            type="button"
                            onClick={() => onOpenLab(labId)}
                            className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-2 text-left text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20"
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-emerald-400 text-[9px] font-bold text-emerald-300">
                                3D
                              </span>
                              <span className="truncate">{lab.title}</span>
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                          </button>
                        );
                      })}
                    </div>

                    {isExpanded && (
                      <div className="mt-2.5 space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          CED Topics
                        </div>
                        {u.topics.map((t) => (
                          <button
                            key={t.code}
                            type="button"
                            onClick={() => onOpenLab(t.labId)}
                            className="flex w-full items-center justify-between gap-2 rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5 text-left text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          >
                            <span className="min-w-0">
                              <span
                                className={`font-mono-num mr-1.5 font-semibold ${
                                  isAp1 ? 'text-sky-400' : 'text-amber-400'
                                }`}
                              >
                                {t.code}
                              </span>
                              <span>{t.title}</span>
                            </span>
                            <ArrowRight className="h-3 w-3 shrink-0 opacity-60" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Main D3 Interactive SVG Canvas */
        <div className="relative flex-1 overflow-hidden">
        <svg
          ref={svgRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          role="img"
          aria-label="AP Physics 1 and 2 Interactive Thought Map"
        >
          <defs>
            <pattern id="thought-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="1" fill="currentColor" opacity="0.09" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#thought-grid)" />

          <g ref={gRef}>
            {/* Cross-unit concept links (underneath hierarchy & circles) */}
            {conceptEdges.map((edge) => {
              const s = nodeById.get(edge.source);
              const t = nodeById.get(edge.target);
              if (!s || !t) return null;

              const d = computeConceptPath(s, t, Boolean(edge.sameSide));
              const isHighlighted = highlightedEdgeIds.has(edge.id);

              return (
                <g
                  key={edge.id}
                  onMouseEnter={() => setHoveredEdge(edge)}
                  onMouseLeave={() => setHoveredEdge(null)}
                  className="cursor-pointer"
                >
                  <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                  <path
                    d={d}
                    fill="none"
                    stroke={isHighlighted ? '#38BDF8' : '#64748B'}
                    strokeWidth={isHighlighted ? 2.4 : 1.25}
                    strokeDasharray="5 4"
                    opacity={isHighlighted ? 0.95 : hoveredNode || hoveredEdge ? 0.14 : 0.34}
                  />
                </g>
              );
            })}

            {/* Smooth cubic Bézier hierarchy edges */}
            {hierarchyEdges.map((edge) => {
              const s = nodeById.get(edge.source);
              const t = nodeById.get(edge.target);
              if (!s || !t) return null;

              const d = computeHierarchyPath(s, t);
              const isHighlighted = highlightedEdgeIds.has(edge.id);
              const accent = t.courseId === 'ap1' ? '#38BDF8' : '#F59E0B';

              return (
                <path
                  key={edge.id}
                  d={d}
                  fill="none"
                  stroke={isHighlighted ? accent : '#475569'}
                  strokeWidth={isHighlighted ? 2.2 : 1.3}
                  opacity={isHighlighted ? 0.95 : 0.52}
                />
              );
            })}

            {/* Circular Nodes */}
            {nodes.map((node) => {
              const accent = node.courseId === 'ap1' ? '#38BDF8' : '#F59E0B';
              const statusColor =
                node.status === 'completed'
                  ? '#34D399'
                  : node.status === 'in_progress'
                    ? '#38BDF8'
                    : '#475569';
              const isHovered = hoveredNode?.id === node.id;
              const isExpandedUnit =
                node.kind === 'unit' &&
                node.unitNumber !== undefined &&
                expandedUnits.has(node.unitNumber);
              const metrics = CIRCLE_METRICS[node.kind];

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredNode(node)}
                  onMouseLeave={() => setHoveredNode(null)}
                  onClick={() => {
                    if (node.kind === 'unit' && node.unitNumber !== undefined) {
                      toggleUnitExpand(node.unitNumber);
                    } else if (node.labId) {
                      onOpenLab(node.labId);
                    }
                  }}
                >
                  {/* Progress status outer halo */}
                  {node.status !== 'not_started' && (
                    <circle
                      r={node.r + 5}
                      fill="none"
                      stroke={statusColor}
                      strokeWidth={2}
                      strokeDasharray={node.status === 'in_progress' ? '4 3' : undefined}
                      opacity={0.85}
                    />
                  )}

                  {/* Subtle hover ring */}
                  {isHovered && (
                    <circle
                      r={node.r + 4}
                      fill="none"
                      stroke={node.kind === 'lab' && node.implemented ? '#34D399' : accent}
                      strokeWidth={1.5}
                      opacity={0.65}
                    />
                  )}

                  {/* Main circular node body */}
                  <circle
                    r={node.r}
                    fill={
                      node.kind === 'course'
                        ? accent
                        : node.kind === 'unit'
                          ? isExpandedUnit
                            ? accent
                            : 'var(--bg-surface)'
                          : node.kind === 'lab'
                            ? 'var(--bg-surface)'
                            : 'var(--bg-elevated)'
                    }
                    stroke={node.kind === 'lab' && node.implemented ? '#34D399' : accent}
                    strokeWidth={
                      node.kind === 'course'
                        ? 2.5
                        : node.kind === 'unit'
                          ? 2.2
                          : node.kind === 'lab'
                            ? 1.8
                            : 1.5
                    }
                  />

                  {/* Center badge inside circle */}
                  {node.kind === 'course' && (
                    <text
                      textAnchor="middle"
                      dy="0.35em"
                      fontSize={14}
                      fontWeight={700}
                      fill="#0D1117"
                      className="pointer-events-none select-none font-display"
                    >
                      {node.badgeText}
                    </text>
                  )}

                  {node.kind === 'unit' && (
                    <text
                      textAnchor="middle"
                      dy="0.35em"
                      fontSize={13.5}
                      fontWeight={700}
                      fill={isExpandedUnit ? '#0D1117' : 'var(--text-primary)'}
                      className="pointer-events-none select-none font-display"
                    >
                      {node.badgeText}
                    </text>
                  )}

                  {node.kind === 'topic' && (
                    <text
                      textAnchor="middle"
                      dy="0.35em"
                      fontSize={10}
                      fontWeight={700}
                      fill={accent}
                      className="pointer-events-none select-none font-mono-num"
                    >
                      {node.badgeText}
                    </text>
                  )}

                  {node.kind === 'lab' && (
                    <text
                      textAnchor="middle"
                      dy="0.35em"
                      fontSize={10}
                      fontWeight={700}
                      fill={node.implemented ? '#34D399' : 'var(--text-secondary)'}
                      className="pointer-events-none select-none"
                    >
                      {node.badgeText}
                    </text>
                  )}

                  {/* Non-clipped wrapped label: outward beside green 3D circles, centered below others */}
                  {node.labelPlacement === 'outward' ? (
                    <text
                      x={node.side * (node.r + metrics.labelGap)}
                      y={-((node.lines.length - 1) * metrics.lineHeight) / 2}
                      dy="0.35em"
                      textAnchor={node.side === -1 ? 'end' : 'start'}
                      fontSize={metrics.fontSize}
                      fontWeight={500}
                      fill="var(--text-primary)"
                      stroke="var(--bg-canvas)"
                      strokeWidth={3.5}
                      paintOrder="stroke"
                      strokeLinejoin="round"
                      className="pointer-events-none select-none"
                    >
                      {node.lines.map((line, idx) => (
                        <tspan
                          key={idx}
                          x={node.side * (node.r + metrics.labelGap)}
                          dy={idx === 0 ? 0 : metrics.lineHeight}
                        >
                          {line}
                        </tspan>
                      ))}
                    </text>
                  ) : (
                    <text
                      y={node.r + metrics.labelGap}
                      textAnchor="middle"
                      fontSize={metrics.fontSize}
                      fontWeight={node.kind === 'course' || node.kind === 'unit' ? 600 : 500}
                      fill="var(--text-primary)"
                      stroke="var(--bg-canvas)"
                      strokeWidth={3.5}
                      paintOrder="stroke"
                      strokeLinejoin="round"
                      className="pointer-events-none select-none"
                    >
                      {node.lines.map((line, idx) => (
                        <tspan key={idx} x={0} dy={idx === 0 ? 0 : metrics.lineHeight}>
                          {line}
                        </tspan>
                      ))}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Compact Bottom-Left Legend */}
        <div className="studio-surface pointer-events-none absolute bottom-3 left-3 hidden items-center gap-3 rounded-lg px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)] shadow-lg lg:flex">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            <span>AP 1</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span>AP 2</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full border border-emerald-400" />
            <span>3D Lab</span>
          </span>
          <span className="border-l border-[var(--border-subtle)] pl-2.5 text-[var(--text-muted)]">
            Click Unit for Topics · Click 3D to Launch
          </span>
        </div>

        {/* Bottom-Center Hover Equation & Law Inspector (docked in open central corridor, never covers circles) */}
        {(hoveredNode || hoveredEdge) && (
          <div className="studio-surface pointer-events-none absolute bottom-3 left-1/2 z-30 w-[min(420px,calc(100vw-1.5rem))] -translate-x-1/2 rounded-xl px-4 py-2.5 shadow-2xl">
            {hoveredNode ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                        hoveredNode.kind === 'lab'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : hoveredNode.courseId === 'ap1'
                            ? 'bg-sky-500/15 text-sky-400'
                            : 'bg-amber-500/15 text-amber-400'
                      }`}
                    >
                      {hoveredNode.kind === 'course'
                        ? 'Course Hub'
                        : hoveredNode.kind === 'unit'
                          ? `Unit ${hoveredNode.unitNumber} · Click to ${
                              expandedUnits.has(hoveredNode.unitNumber ?? -1)
                                ? 'collapse topics'
                                : 'expand topics'
                            }`
                          : hoveredNode.kind === 'lab'
                            ? '3D Lab · Click to launch'
                            : `Topic ${hoveredNode.topicCode} · Click to launch`}
                    </span>
                    <span className="truncate text-[11px] text-[var(--text-muted)]">
                      {hoveredNode.sublabel}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] capitalize text-[var(--text-muted)]">
                    {hoveredNode.status.replace('_', ' ')}
                  </span>
                </div>

                <h3 className="font-display mt-1 text-sm font-bold text-[var(--text-primary)]">
                  {hoveredNode.label}
                </h3>

                <div className="mt-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2">
                  <div className="mb-1 text-[11px] font-medium text-[var(--text-secondary)]">
                    {hoveredNode.governingLaw}
                  </div>
                  <div className="overflow-x-auto overflow-y-hidden py-1 text-xs leading-relaxed text-[var(--text-primary)]">
                    <MathFormula latex={hoveredNode.equationLatex} />
                  </div>
                </div>

                {hoveredUnitConceptLinks.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Links:
                    </span>
                    {hoveredUnitConceptLinks.map((link) => (
                      <span
                        key={link.id}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]"
                      >
                        <strong className="font-mono-num text-sky-400">{link.otherBadge}</strong>
                        <span>{link.label}</span>
                      </span>
                    ))}
                  </div>
                )}
              </>
            ) : hoveredEdge ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-400">
                    Cross-Concept Link
                  </span>
                  <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                    {nodeById.get(hoveredEdge.source)?.badgeText} ↔{' '}
                    {nodeById.get(hoveredEdge.target)?.badgeText}
                  </span>
                </div>
                <h3 className="font-display mt-1 text-sm font-bold text-[var(--text-primary)]">
                  {hoveredEdge.label}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {hoveredEdge.description}
                </p>
              </>
            ) : null}
          </div>
        )}
      </div>
      )}
    </div>
  );
}
