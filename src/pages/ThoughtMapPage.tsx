import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  CheckCircle2,
  Circle,
  Clock,
  Expand,
  Minimize2,
  RotateCcw,
  Search,
} from 'lucide-react';
import { CED_UNITS, CONCEPT_LINKS, LAB_DEFINITIONS } from '../curriculum/cedData';
import type { CourseId, ProgressStatus } from '../curriculum/types';
import { MathFormula } from '../components/MathFormula';
import { useProgress } from '../store/progressStore';

interface ThoughtMapPageProps {
  initialCourseFilter?: 'all' | CourseId;
  onOpenLab: (labId: string) => void;
}

type NodeKind = 'course' | 'unit' | 'topic' | 'lab';

interface GraphNode {
  id: string;
  kind: NodeKind;
  label: string;
  sublabel: string;
  courseId: CourseId;
  unitNumber?: number;
  labId?: string;
  implemented?: boolean;
  governingLaw: string;
  equationLatex: string;
  status: ProgressStatus;
  x: number;
  y: number;
  r: number;
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
  kind: 'hierarchy' | 'concept';
  label?: string;
  description?: string;
}

export function ThoughtMapPage({ initialCourseFilter = 'all', onOpenLab }: ThoughtMapPageProps) {
  const { getLabStatus } = useProgress();
  const [courseFilter, setCourseFilter] = useState<'all' | CourseId>(initialCourseFilter);
  const [unitFilter, setUnitFilter] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedUnits, setExpandedUnits] = useState<Set<number>>(() => new Set([3]));
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<GraphEdge | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const gRef = useRef<SVGGElement | null>(null);

  const query = searchQuery.trim().toLowerCase();

  // Compute unit progress roll-up
  const getUnitStatus = (unitNumber: number): ProgressStatus => {
    const unit = CED_UNITS.find((u) => u.unitNumber === unitNumber);
    if (!unit) return 'not_started';
    const statuses = unit.labIds.map((id) => getLabStatus(id));
    if (statuses.length > 0 && statuses.every((s) => s === 'completed')) return 'completed';
    if (statuses.some((s) => s === 'in_progress' || s === 'completed')) return 'in_progress';
    return 'not_started';
  };

  // Build clean deterministic layered coordinates so the graph never collapses into a hairball
  const { nodes, edges } = useMemo(() => {
    const visibleUnits = CED_UNITS.filter((u) => {
      if (courseFilter !== 'all' && u.courseId !== courseFilter) return false;
      if (unitFilter !== 'all' && u.unitNumber !== unitFilter) return false;
      if (query) {
        const unitMatch =
          u.title.toLowerCase().includes(query) ||
          `unit ${u.unitNumber}`.includes(query) ||
          u.governingLaw.toLowerCase().includes(query);
        const topicMatch = u.topics.some(
          (t) =>
            t.title.toLowerCase().includes(query) ||
            t.code.toLowerCase().includes(query) ||
            t.governingLaw.toLowerCase().includes(query),
        );
        const labMatch = u.labIds.some((id) => {
          const l = LAB_DEFINITIONS.find((x) => x.id === id);
          return l?.title.toLowerCase().includes(query);
        });
        return unitMatch || topicMatch || labMatch;
      }
      return true;
    });

    const nodeList: GraphNode[] = [];
    const edgeList: GraphEdge[] = [];

    const ap1Units = visibleUnits.filter((u) => u.courseId === 'ap1');
    const ap2Units = visibleUnits.filter((u) => u.courseId === 'ap2');

    // Course root hubs positioned left (AP1) and right (AP2)
    if (ap1Units.length > 0) {
      nodeList.push({
        id: 'course-ap1',
        kind: 'course',
        label: 'AP Physics 1',
        sublabel: 'Units 1–8 · Mechanics & Fluids',
        courseId: 'ap1',
        governingLaw: 'Newtonian Mechanics, Energy, Rotation, SHM & Ideal Fluids',
        equationLatex: '\\vec{a}_{\\text{sys}} = \\frac{\\sum\\vec{F}}{m_{\\text{sys}}},\\quad \\Delta E = W',
        status: ap1Units.every((u) => getUnitStatus(u.unitNumber) === 'completed')
          ? 'completed'
          : ap1Units.some((u) => getUnitStatus(u.unitNumber) !== 'not_started')
            ? 'in_progress'
            : 'not_started',
        x: -360,
        y: 0,
        r: 44,
      });
    }

    if (ap2Units.length > 0) {
      nodeList.push({
        id: 'course-ap2',
        kind: 'course',
        label: 'AP Physics 2',
        sublabel: 'Units 9–15 · Thermo, E&M, Optics & Modern',
        courseId: 'ap2',
        governingLaw: 'Thermodynamics, Electromagnetism, Optics & Quantum Physics',
        equationLatex: 'PV = nRT,\\quad \\vec{E} = \\frac{\\vec{F}_E}{q},\\quad E = hf',
        status: ap2Units.every((u) => getUnitStatus(u.unitNumber) === 'completed')
          ? 'completed'
          : ap2Units.some((u) => getUnitStatus(u.unitNumber) !== 'not_started')
            ? 'in_progress'
            : 'not_started',
        x: 360,
        y: 0,
        r: 44,
      });
    }

    const placeUnitsOnArc = (units: typeof visibleUnits, side: -1 | 1) => {
      const count = units.length;
      const cx = side * 360;
      const radiusX = 270;
      const radiusY = 300;
      units.forEach((u, idx) => {
        const t = count === 1 ? 0.5 : idx / (count - 1);
        // Arc sweeping cleanly outward on left (AP1) and right (AP2)
        const angle = side === -1 ? Math.PI * (0.62 + t * 0.76) : Math.PI * (-0.38 + t * 0.76);
        const ux = cx + Math.cos(angle) * radiusX;
        const uy = Math.sin(angle) * radiusY;
        const unitId = `unit-${u.unitNumber}`;
        const uStatus = getUnitStatus(u.unitNumber);

        nodeList.push({
          id: unitId,
          kind: 'unit',
          label: `Unit ${u.unitNumber}: ${u.title}`,
          sublabel: `${u.topics.length} topics · ${u.examWeight} exam`,
          courseId: u.courseId,
          unitNumber: u.unitNumber,
          governingLaw: u.governingLaw,
          equationLatex: u.equationLatex,
          status: uStatus,
          x: ux,
          y: uy,
          r: 26,
        });

        edgeList.push({
          id: `e-course-${u.unitNumber}`,
          source: `course-${u.courseId}`,
          target: unitId,
          kind: 'hierarchy',
        });

        const isExpanded = expandedUnits.has(u.unitNumber) || Boolean(query);
        if (isExpanded) {
          const outwardAngle = Math.atan2(uy, ux - cx);
          // Place Labs along an outer ring beyond the unit, and Topics between Unit and Lab
          const labs = u.labIds
            .map((id) => LAB_DEFINITIONS.find((l) => l.id === id))
            .filter((l): l is NonNullable<typeof l> => Boolean(l));

          labs.forEach((lab, lIdx) => {
            const spread = labs.length === 1 ? 0 : (lIdx - (labs.length - 1) / 2) * 0.34;
            const lAngle = outwardAngle + spread;
            const lx = ux + Math.cos(lAngle) * 205;
            const ly = uy + Math.sin(lAngle) * 205;
            const labNodeId = `lab-${lab.id}`;

            nodeList.push({
              id: labNodeId,
              kind: 'lab',
              label: lab.title,
              sublabel: lab.implemented ? 'Interactive 3D Lab Ready' : 'CED Spec & Preview',
              courseId: u.courseId,
              unitNumber: u.unitNumber,
              labId: lab.id,
              implemented: lab.implemented,
              governingLaw: lab.governingLaw,
              equationLatex: lab.equationLatex,
              status: getLabStatus(lab.id),
              x: lx,
              y: ly,
              r: 18,
            });

            const labTopics = u.topics.filter((t) => t.labId === lab.id);
            labTopics.forEach((topic, tIdx) => {
              const tSpread =
                labTopics.length === 1 ? 0 : (tIdx - (labTopics.length - 1) / 2) * 0.16;
              const tAngle = lAngle + tSpread;
              const tx = ux + Math.cos(tAngle) * 108;
              const ty = uy + Math.sin(tAngle) * 108;
              const topicNodeId = `topic-${topic.code}`;

              nodeList.push({
                id: topicNodeId,
                kind: 'topic',
                label: `${topic.code} ${topic.title}`,
                sublabel: `LO: ${topic.loCodes.join(', ')}`,
                courseId: u.courseId,
                unitNumber: u.unitNumber,
                labId: topic.labId,
                implemented: lab.implemented,
                governingLaw: topic.governingLaw,
                equationLatex: topic.equationLatex,
                status: getLabStatus(lab.id),
                x: tx,
                y: ty,
                r: 10,
              });

              edgeList.push({
                id: `e-u-${u.unitNumber}-t-${topic.code}`,
                source: unitId,
                target: topicNodeId,
                kind: 'hierarchy',
              });
              edgeList.push({
                id: `e-t-${topic.code}-l-${lab.id}`,
                source: topicNodeId,
                target: labNodeId,
                kind: 'hierarchy',
              });
            });
          });
        }
      });
    };

    placeUnitsOnArc(ap1Units, -1);
    placeUnitsOnArc(ap2Units, 1);

    const visibleUnitNums = new Set(visibleUnits.map((u) => u.unitNumber));
    for (const link of CONCEPT_LINKS) {
      if (visibleUnitNums.has(link.sourceUnit) && visibleUnitNums.has(link.targetUnit)) {
        edgeList.push({
          id: link.id,
          source: `unit-${link.sourceUnit}`,
          target: `unit-${link.targetUnit}`,
          kind: 'concept',
          label: link.label,
          description: link.description,
        });
      }
    }

    return { nodes: nodeList, edges: edgeList };
  }, [courseFilter, unitFilter, query, expandedUnits, getLabStatus]);

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  // Attach D3 zoom & pan to SVG
  useEffect(() => {
    const svgEl = svgRef.current;
    const gEl = gRef.current;
    if (!svgEl || !gEl) return;

    const svg = d3.select(svgEl);
    const g = d3.select(gEl);

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.35, 3.2])
      .on('zoom', (event) => {
        g.attr('transform', event.transform.toString());
      });

    zoomBehaviorRef.current = zoom;
    svg.call(zoom);

    // Center initial view
    const { width, height } = svgEl.getBoundingClientRect();
    const initialTransform = d3.zoomIdentity
      .translate(width / 2, height / 2)
      .scale(Math.min(width / 1520, height / 840, 0.92));
    svg.call(zoom.transform, initialTransform);

    return () => {
      svg.on('.zoom', null);
    };
  }, []);

  const resetZoom = () => {
    const svgEl = svgRef.current;
    const zoom = zoomBehaviorRef.current;
    if (!svgEl || !zoom) return;
    const { width, height } = svgEl.getBoundingClientRect();
    d3.select(svgEl)
      .transition()
      .duration(450)
      .call(
        zoom.transform,
        d3.zoomIdentity
          .translate(width / 2, height / 2)
          .scale(Math.min(width / 1520, height / 840, 0.92)),
      );
  };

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

  const completedLabs = LAB_DEFINITIONS.filter((l) => getLabStatus(l.id) === 'completed').length;
  const inProgressLabs = LAB_DEFINITIONS.filter((l) => getLabStatus(l.id) === 'in_progress').length;

  return (
    <div className="relative flex h-[calc(100vh-3.5rem)] flex-col overflow-hidden bg-[var(--bg-canvas)]">
      {/* Top Filter Toolbar */}
      <div className="z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 py-2.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-xs">
            {(['all', 'ap1', 'ap2'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setCourseFilter(c);
                  setUnitFilter('all');
                }}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  courseFilter === c
                    ? c === 'ap2'
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-sky-500/20 text-sky-400'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {c === 'all' ? 'All Courses (15 Units)' : c === 'ap1' ? 'AP Physics 1' : 'AP Physics 2'}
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
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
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

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic, law, or lab..."
              className="w-52 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:w-64"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="hidden items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[var(--text-secondary)] lg:flex">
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

          <button
            type="button"
            onClick={expandAll}
            className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            title="Expand all 15 unit clusters"
          >
            <Expand className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Expand All</span>
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            title="Collapse to Course → Unit overview"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Overview</span>
          </button>
          <button
            type="button"
            onClick={resetZoom}
            className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            title="Reset zoom & pan"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main D3 Interactive SVG Canvas */}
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
            {/* Edges */}
            {edges.map((edge) => {
              const s = nodeById.get(edge.source);
              const t = nodeById.get(edge.target);
              if (!s || !t) return null;

              const mx = (s.x + t.x) / 2;
              const my = (s.y + t.y) / 2;
              const dx = t.x - s.x;
              const dy = t.y - s.y;
              const curveOffset = edge.kind === 'concept' ? 0.16 : 0.04;
              const cx = mx - dy * curveOffset;
              const cy = my + dx * curveOffset;
              const pathD = `M ${s.x} ${s.y} Q ${cx} ${cy} ${t.x} ${t.y}`;
              const isHighlighted =
                hoveredEdge?.id === edge.id ||
                hoveredNode?.id === edge.source ||
                hoveredNode?.id === edge.target;

              return (
                <g
                  key={edge.id}
                  onMouseEnter={() => edge.kind === 'concept' && setHoveredEdge(edge)}
                  onMouseLeave={() => setHoveredEdge(null)}
                >
                  <path
                    d={pathD}
                    fill="none"
                    stroke={
                      edge.kind === 'concept'
                        ? isHighlighted
                          ? '#38BDF8'
                          : '#475569'
                        : '#334155'
                    }
                    strokeWidth={edge.kind === 'concept' ? (isHighlighted ? 2.4 : 1.3) : 1.1}
                    strokeDasharray={edge.kind === 'concept' ? '5 4' : undefined}
                    opacity={edge.kind === 'concept' ? (isHighlighted ? 0.95 : 0.42) : 0.55}
                  />
                  {edge.kind === 'concept' && edge.label && (
                    <text
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      fontSize={isHighlighted ? 10.5 : 8.5}
                      fontWeight={isHighlighted ? 600 : 500}
                      fill={isHighlighted ? '#EEF2F7' : '#8FA0B5'}
                      className="pointer-events-none select-none"
                    >
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Nodes */}
            {nodes.map((node) => {
              const accent = node.courseId === 'ap1' ? '#38BDF8' : '#F59E0B';
              const statusColor =
                node.status === 'completed'
                  ? '#34D399'
                  : node.status === 'in_progress'
                    ? '#38BDF8'
                    : '#475569';
              const isExpandedUnit =
                node.kind === 'unit' && node.unitNumber && expandedUnits.has(node.unitNumber);

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredNode(node)}
                  onMouseLeave={() => setHoveredNode(null)}
                  onClick={() => {
                    if (node.kind === 'unit' && node.unitNumber) {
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

                  {/* Main node body */}
                  <circle
                    r={node.r}
                    fill={
                      node.kind === 'course'
                        ? accent
                        : node.kind === 'unit'
                          ? isExpandedUnit
                            ? accent
                            : '#151B23'
                          : node.kind === 'lab'
                            ? node.implemented
                              ? '#0C2A3E'
                              : '#151B23'
                            : '#1B2330'
                    }
                    stroke={node.kind === 'lab' && node.implemented ? '#34D399' : accent}
                    strokeWidth={node.kind === 'course' ? 2.5 : node.kind === 'unit' ? 2.2 : 1.5}
                  />

                  {/* Center badge inside node */}
                  {node.kind === 'course' && (
                    <text
                      textAnchor="middle"
                      dy="0.35em"
                      fontSize={12}
                      fontWeight={700}
                      fill="#0D1117"
                      className="pointer-events-none select-none font-display"
                    >
                      {node.courseId === 'ap1' ? 'AP 1' : 'AP 2'}
                    </text>
                  )}

                  {node.kind === 'unit' && (
                    <text
                      textAnchor="middle"
                      dy="0.35em"
                      fontSize={12}
                      fontWeight={700}
                      fill={isExpandedUnit ? '#0D1117' : '#EEF2F7'}
                      className="pointer-events-none select-none font-display"
                    >
                      U{node.unitNumber}
                    </text>
                  )}

                  {node.kind === 'lab' && (
                    <text
                      textAnchor="middle"
                      dy="0.35em"
                      fontSize={9}
                      fontWeight={700}
                      fill={node.implemented ? '#34D399' : '#CBD5E1'}
                      className="pointer-events-none select-none"
                    >
                      {node.implemented ? '3D' : 'LAB'}
                    </text>
                  )}

                  {/* Label under node */}
                  <text
                    y={node.r + 14}
                    textAnchor="middle"
                    fontSize={node.kind === 'course' ? 13 : node.kind === 'unit' ? 10.5 : 9}
                    fontWeight={node.kind === 'course' || node.kind === 'unit' ? 600 : 500}
                    fill="var(--text-primary)"
                    className="pointer-events-none select-none"
                  >
                    {node.label.length > 28 ? `${node.label.slice(0, 27)}…` : node.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Bottom-Left Legend */}
        <div className="studio-surface pointer-events-none absolute bottom-4 left-4 hidden max-w-xs rounded-xl p-3 text-xs shadow-lg md:block">
          <div className="font-display mb-2 font-semibold text-[var(--text-primary)]">
            Concept Navigator Guide
          </div>
          <div className="space-y-1.5 text-[var(--text-secondary)]">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
              <span>AP Physics 1 (Units 1–8)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span>AP Physics 2 (Units 9–15)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-emerald-400" />
              <span>Completed / Live 3D Lab Ready</span>
            </div>
            <p className="pt-1 text-[11px] text-[var(--text-muted)]">
              Scroll to zoom, drag to pan. Click a Unit node to expand Topics → Labs; click any
              Topic or Lab node to launch it.
            </p>
          </div>
        </div>

        {/* Floating Hover Equation & Law Inspector */}
        {(hoveredNode || hoveredEdge) && (
          <div className="studio-surface absolute bottom-4 right-4 z-30 w-80 rounded-xl p-4 shadow-2xl sm:w-96">
            {hoveredNode ? (
              <>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                      hoveredNode.courseId === 'ap1'
                        ? 'bg-sky-500/15 text-sky-400'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}
                  >
                    {hoveredNode.kind === 'course'
                      ? 'Course Hub'
                      : hoveredNode.kind === 'unit'
                        ? `Unit ${hoveredNode.unitNumber} · Click to ${
                            expandedUnits.has(hoveredNode.unitNumber ?? -1) ? 'collapse' : 'expand'
                          }`
                        : hoveredNode.kind === 'lab'
                          ? 'Click to launch Lab'
                          : 'CED Topic · Click to launch Lab'}
                  </span>
                  <span className="text-[11px] capitalize text-[var(--text-muted)]">
                    {hoveredNode.status.replace('_', ' ')}
                  </span>
                </div>
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {hoveredNode.label}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">{hoveredNode.sublabel}</p>
                <div className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5">
                  <div className="mb-1 text-[11px] font-medium text-[var(--text-secondary)]">
                    {hoveredNode.governingLaw}
                  </div>
                  <div className="overflow-x-auto text-sm text-[var(--text-primary)]">
                    <MathFormula latex={hoveredNode.equationLatex} />
                  </div>
                </div>
              </>
            ) : hoveredEdge ? (
              <>
                <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-400">
                  Cross-Concept Link
                </span>
                <h3 className="font-display mt-1.5 text-sm font-bold text-[var(--text-primary)]">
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
    </div>
  );
}
