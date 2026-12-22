import { CED_UNITS, CONCEPT_LINKS, LAB_DEFINITIONS } from '../curriculum/cedData';
import type { CedUnit, CourseId, ProgressStatus } from '../curriculum/types';

export type NodeKind = 'course' | 'unit' | 'topic' | 'lab';
export type LabelPlacement = 'below' | 'outward';

export interface GraphNode {
  id: string;
  kind: NodeKind;
  side: -1 | 1;
  labelPlacement: LabelPlacement;
  label: string;
  /** Wrapped display lines rendered cleanly with zero truncation */
  lines: string[];
  badgeText: string;
  sublabel: string;
  courseId: CourseId;
  unitNumber?: number;
  topicCode?: string;
  labId?: string;
  implemented?: boolean;
  governingLaw: string;
  equationLatex: string;
  status: ProgressStatus;
  /** Circle center X in SVG world space */
  x: number;
  /** Circle center Y in SVG world space */
  y: number;
  /** Circle radius in SVG px */
  r: number;
  /** Conservative rendered visual footprint including circle + wrapped label */
  bbox: {
    left: number;
    right: number;
    top: number;
    bottom: number;
  };
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  kind: 'hierarchy' | 'concept';
  label?: string;
  description?: string;
  sameSide?: boolean;
}

export interface ThoughtMapLayoutOptions {
  courseFilter: 'all' | CourseId;
  unitFilter: number | 'all';
  query: string;
  expandedUnits: Set<number>;
  getLabStatus: (labId: string) => ProgressStatus;
}

export interface ThoughtMapLayoutResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

export const CIRCLE_METRICS = {
  course: { r: 44, fontSize: 16.5, lineHeight: 19, charWidth: 9.2, maxChars: 18, labelGap: 17 },
  unit: { r: 27, fontSize: 14.5, lineHeight: 17.5, charWidth: 8.1, maxChars: 22, labelGap: 16 },
  topic: { r: 15, fontSize: 12.5, lineHeight: 15.5, charWidth: 7.2, maxChars: 30, labelGap: 14 },
  lab: { r: 15, fontSize: 13.5, lineHeight: 16.5, charWidth: 7.5, maxChars: 25, labelGap: 8 },
} as const;

// Concentric crescent geometry tuned to fill vertical & horizontal viewport symmetrically
const HUB_HALF_SEPARATION = 200;
const UNIT_POLE_OFFSET = 185;
const UNIT_ARC_BOW = 135;

const COL_UNIT_TO_LAB_COLLAPSED = 175;
const LAB_ARC_BOW_COLLAPSED = 175;

const COL_UNIT_TO_TOPIC = 305;
const TOPIC_ARC_BOW = 160;
const COL_TOPIC_TO_LAB = 255;
const LAB_ARC_BOW_EXPANDED = 200;

const ARC_MAX_ANGLE = 1.08; // ~62° half-angle => smooth elliptical crescent

const LAB_ROW_GAP = 16;
const TOPIC_GAP = 18;
const LAB_GROUP_GAP = 28;
const UNIT_GAP_COLLAPSED = 30;
const UNIT_GAP_EXPANDED = 42;

/**
 * Smooth true-elliptical arc factor in [0, 1] as a function of normalized Y in [-1, 1].
 * Returns 1 at the equator (y = 0) and 0 at the top/bottom poles (|y| = halfH).
 */
export function concentricArcFactor(normY: number): number {
  const clamped = Math.max(-1, Math.min(1, normY));
  const cosMax = Math.cos(ARC_MAX_ANGLE);
  return (Math.cos(clamped * ARC_MAX_ANGLE) - cosMax) / (1 - cosMax);
}

/**
 * Word-wraps a title without ever dropping words or truncating with an ellipsis.
 */
export function wrapLabelLines(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function measureBelowFootprint(kind: Exclude<NodeKind, 'lab'>, lines: string[]) {
  const m = CIRCLE_METRICS[kind];
  const maxLineLen = Math.max(1, ...lines.map((l) => l.length));
  const halfW = Math.max(m.r + 4, (maxLineLen * m.charWidth) / 2 + 6);
  const topExtent = m.r + 4;
  const bottomExtent = m.r + m.labelGap + (lines.length - 1) * m.lineHeight + 6;
  return {
    r: m.r,
    leftExtent: halfW,
    rightExtent: halfW,
    topExtent,
    bottomExtent,
    totalH: topExtent + bottomExtent,
  };
}

function measureOutwardLabFootprint(side: -1 | 1, lines: string[]) {
  const m = CIRCLE_METRICS.lab;
  const maxLineLen = Math.max(1, ...lines.map((l) => l.length));
  const labelW = maxLineLen * m.charWidth + 8;
  const textH = lines.length * m.lineHeight + 6;
  const halfH = Math.max(m.r + 3, textH / 2);

  const innerExtent = m.r + 4;
  const outerExtent = m.r + m.labelGap + labelW;

  return {
    r: m.r,
    leftExtent: side === -1 ? outerExtent : innerExtent,
    rightExtent: side === 1 ? outerExtent : innerExtent,
    topExtent: halfH,
    bottomExtent: halfH,
    totalH: halfH * 2,
  };
}

function getUnitStatus(
  unit: CedUnit,
  getLabStatus: (labId: string) => ProgressStatus,
): ProgressStatus {
  const statuses = unit.labIds.map((id) => getLabStatus(id));
  if (statuses.length > 0 && statuses.every((s) => s === 'completed')) return 'completed';
  if (statuses.some((s) => s === 'in_progress' || s === 'completed')) return 'in_progress';
  return 'not_started';
}

export function computeThoughtMapLayout(options: ThoughtMapLayoutOptions): ThoughtMapLayoutResult {
  const { courseFilter, unitFilter, expandedUnits, getLabStatus } = options;
  const query = options.query.trim().toLowerCase();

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

  const ap1Units = visibleUnits.filter((u) => u.courseId === 'ap1');
  const ap2Units = visibleUnits.filter((u) => u.courseId === 'ap2');
  const bilateral = ap1Units.length > 0 && ap2Units.length > 0;

  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];

  const placeCourseTree = (courseId: CourseId, units: CedUnit[], side: -1 | 1) => {
    if (units.length === 0) return;

    const anyExpandedOnSide = units.some(
      (u) => expandedUnits.has(u.unitNumber) || Boolean(query),
    );
    const singleUnitView = units.length === 1;

    const hubOffset = bilateral ? HUB_HALF_SEPARATION : 0;
    const courseX = side * hubOffset;

    interface MeasuredTopic {
      topic: CedUnit['topics'][number];
      lines: string[];
      fp: ReturnType<typeof measureBelowFootprint>;
    }
    interface MeasuredLabGroup {
      lab: (typeof LAB_DEFINITIONS)[number];
      labLines: string[];
      labFp: ReturnType<typeof measureOutwardLabFootprint>;
      topics: MeasuredTopic[];
      topicsStackH: number;
      groupH: number;
    }
    interface MeasuredUnit {
      unit: CedUnit;
      isExpanded: boolean;
      unitLines: string[];
      unitFp: ReturnType<typeof measureBelowFootprint>;
      groups: MeasuredLabGroup[];
      labsTotalH: number;
      slotH: number;
    }

    const measuredUnits: MeasuredUnit[] = units.map((unit) => {
      const unitLines = wrapLabelLines(unit.title, CIRCLE_METRICS.unit.maxChars);
      const unitFp = measureBelowFootprint('unit', unitLines);
      const isExpanded = expandedUnits.has(unit.unitNumber) || Boolean(query);

      const labs = unit.labIds
        .map((id) => LAB_DEFINITIONS.find((l) => l.id === id))
        .filter((l): l is NonNullable<typeof l> => Boolean(l));

      const groups: MeasuredLabGroup[] = labs.map((lab) => {
        const labLines = wrapLabelLines(lab.title, CIRCLE_METRICS.lab.maxChars);
        const labFp = measureOutwardLabFootprint(side, labLines);

        if (!isExpanded) {
          return {
            lab,
            labLines,
            labFp,
            topics: [],
            topicsStackH: 0,
            groupH: labFp.totalH,
          };
        }

        const labTopics = unit.topics.filter((t) => t.labId === lab.id);
        const measuredTopics: MeasuredTopic[] = labTopics.map((topic) => {
          const lines = wrapLabelLines(topic.title, CIRCLE_METRICS.topic.maxChars);
          return { topic, lines, fp: measureBelowFootprint('topic', lines) };
        });

        const topicsStackH =
          measuredTopics.reduce((sum, t) => sum + t.fp.totalH, 0) +
          Math.max(0, measuredTopics.length - 1) * TOPIC_GAP;

        const groupH = Math.max(topicsStackH, labFp.totalH);
        return { lab, labLines, labFp, topics: measuredTopics, topicsStackH, groupH };
      });

      const gap = isExpanded ? LAB_GROUP_GAP : LAB_ROW_GAP;
      const labsTotalH =
        groups.reduce((sum, g) => sum + g.groupH, 0) + Math.max(0, groups.length - 1) * gap;

      return {
        unit,
        isExpanded,
        unitLines,
        unitFp,
        groups,
        labsTotalH,
        slotH: Math.max(unitFp.totalH, labsTotalH),
      };
    });

    const gapsAfter: number[] = measuredUnits.map((m, idx) => {
      if (idx === measuredUnits.length - 1) return 0;
      const next = measuredUnits[idx + 1];
      return m.isExpanded || next.isExpanded ? UNIT_GAP_EXPANDED : UNIT_GAP_COLLAPSED;
    });

    const totalHeight =
      measuredUnits.reduce((sum, m) => sum + m.slotH, 0) +
      gapsAfter.reduce((sum, g) => sum + g, 0);
    const halfH = Math.max(1, totalHeight / 2);

    // Concentric arc radial calculators (every ring bends smoothly outward as a function of Y)
    const unitArcX = (y: number) => {
      const f = singleUnitView ? 1 : concentricArcFactor(y / halfH);
      return courseX + side * (UNIT_POLE_OFFSET + f * UNIT_ARC_BOW);
    };
    const topicArcX = (y: number) => {
      const f = singleUnitView ? concentricArcFactor((y / halfH) * 0.7) : concentricArcFactor(y / halfH);
      return courseX + side * (UNIT_POLE_OFFSET + COL_UNIT_TO_TOPIC + f * TOPIC_ARC_BOW);
    };
    const labArcX = (y: number) => {
      const f = singleUnitView ? concentricArcFactor((y / halfH) * 0.75) : concentricArcFactor(y / halfH);
      if (anyExpandedOnSide) {
        return (
          courseX +
          side * (UNIT_POLE_OFFSET + COL_UNIT_TO_TOPIC + COL_TOPIC_TO_LAB + f * LAB_ARC_BOW_EXPANDED)
        );
      }
      return courseX + side * (UNIT_POLE_OFFSET + COL_UNIT_TO_LAB_COLLAPSED + f * LAB_ARC_BOW_COLLAPSED);
    };

    const courseNodeId = `course-${courseId}`;
    const courseLines = [courseId === 'ap1' ? 'AP Physics 1' : 'AP Physics 2'];
    const courseFp = measureBelowFootprint('course', courseLines);
    const courseStatus: ProgressStatus = units.every(
      (u) => getUnitStatus(u, getLabStatus) === 'completed',
    )
      ? 'completed'
      : units.some((u) => getUnitStatus(u, getLabStatus) !== 'not_started')
        ? 'in_progress'
        : 'not_started';

    nodes.push({
      id: courseNodeId,
      kind: 'course',
      side,
      labelPlacement: 'below',
      label: courseLines[0],
      lines: courseLines,
      badgeText: courseId === 'ap1' ? 'AP 1' : 'AP 2',
      sublabel:
        courseId === 'ap1'
          ? 'Units 1–8 · Mechanics & Fluids'
          : 'Units 9–15 · Thermo, E&M, Optics & Modern',
      courseId,
      governingLaw:
        courseId === 'ap1'
          ? 'Newtonian Mechanics, Energy, Rotation, SHM & Ideal Fluids'
          : 'Thermodynamics, Electromagnetism, Optics & Quantum Physics',
      equationLatex:
        courseId === 'ap1'
          ? '\\vec{a}_{\\text{sys}} = \\frac{\\sum\\vec{F}}{m_{\\text{sys}}},\\quad \\Delta E = W'
          : 'PV = nRT,\\quad \\vec{E} = \\frac{\\vec{F}_E}{q},\\quad E = hf',
      status: courseStatus,
      x: courseX,
      y: 0,
      r: courseFp.r,
      bbox: {
        left: courseX - courseFp.leftExtent,
        right: courseX + courseFp.rightExtent,
        top: -courseFp.topExtent,
        bottom: courseFp.bottomExtent,
      },
    });

    let cursorY = -totalHeight / 2;

    measuredUnits.forEach((m, uIdx) => {
      const { unit, isExpanded, unitLines, unitFp, groups, labsTotalH, slotH } = m;
      const unitBandMidY = cursorY + slotH / 2;
      const unitY = unitBandMidY - (unitFp.bottomExtent - unitFp.topExtent) / 2;
      const unitX = unitArcX(unitY);

      const unitNodeId = `unit-${unit.unitNumber}`;
      const uStatus = getUnitStatus(unit, getLabStatus);

      nodes.push({
        id: unitNodeId,
        kind: 'unit',
        side,
        labelPlacement: 'below',
        label: `Unit ${unit.unitNumber}: ${unit.title}`,
        lines: unitLines,
        badgeText: `U${unit.unitNumber}`,
        sublabel: `${unit.topics.length} topics · ${unit.labIds.length} labs · ${unit.examWeight}`,
        courseId: unit.courseId,
        unitNumber: unit.unitNumber,
        governingLaw: unit.governingLaw,
        equationLatex: unit.equationLatex,
        status: uStatus,
        x: unitX,
        y: unitY,
        r: unitFp.r,
        bbox: {
          left: unitX - unitFp.leftExtent,
          right: unitX + unitFp.rightExtent,
          top: unitY - unitFp.topExtent,
          bottom: unitY + unitFp.bottomExtent,
        },
      });

      edges.push({
        id: `e-course-${unit.unitNumber}`,
        source: courseNodeId,
        target: unitNodeId,
        kind: 'hierarchy',
      });

      // Render every unit's green 3D Lab circles along the sweeping outer concentric arc
      const groupGap = isExpanded ? LAB_GROUP_GAP : LAB_ROW_GAP;
      let groupCursorY = unitBandMidY - labsTotalH / 2;

      groups.forEach((group) => {
        const groupBandMidY = groupCursorY + group.groupH / 2;
        const labY = groupBandMidY;
        const labX = labArcX(labY);
        const labNodeId = `lab-${group.lab.id}`;

        nodes.push({
          id: labNodeId,
          kind: 'lab',
          side,
          labelPlacement: 'outward',
          label: group.lab.title,
          lines: group.labLines,
          badgeText: group.lab.implemented ? '3D' : 'LAB',
          sublabel: group.lab.implemented ? 'Interactive 3D Lab · Click to launch' : 'CED Spec & Preview',
          courseId: unit.courseId,
          unitNumber: unit.unitNumber,
          labId: group.lab.id,
          implemented: group.lab.implemented,
          governingLaw: group.lab.governingLaw,
          equationLatex: group.lab.equationLatex,
          status: getLabStatus(group.lab.id),
          x: labX,
          y: labY,
          r: group.labFp.r,
          bbox: {
            left: labX - group.labFp.leftExtent,
            right: labX + group.labFp.rightExtent,
            top: labY - group.labFp.topExtent,
            bottom: labY + group.labFp.bottomExtent,
          },
        });

        if (isExpanded && group.topics.length > 0) {
          let topicCursorY = groupBandMidY - group.topicsStackH / 2;
          group.topics.forEach(({ topic, lines, fp }) => {
            const topicY = topicCursorY + fp.topExtent;
            const topicX = topicArcX(topicY);
            const topicNodeId = `topic-${topic.code}`;

            nodes.push({
              id: topicNodeId,
              kind: 'topic',
              side,
              labelPlacement: 'below',
              label: `${topic.code} ${topic.title}`,
              lines,
              badgeText: topic.code,
              sublabel: `LO: ${topic.loCodes.join(', ')}`,
              courseId: unit.courseId,
              unitNumber: unit.unitNumber,
              topicCode: topic.code,
              labId: topic.labId,
              implemented: group.lab.implemented,
              governingLaw: topic.governingLaw,
              equationLatex: topic.equationLatex,
              status: getLabStatus(group.lab.id),
              x: topicX,
              y: topicY,
              r: fp.r,
              bbox: {
                left: topicX - fp.leftExtent,
                right: topicX + fp.rightExtent,
                top: topicY - fp.topExtent,
                bottom: topicY + fp.bottomExtent,
              },
            });

            edges.push({
              id: `e-u-${unit.unitNumber}-t-${topic.code}`,
              source: unitNodeId,
              target: topicNodeId,
              kind: 'hierarchy',
            });
            edges.push({
              id: `e-t-${topic.code}-l-${group.lab.id}`,
              source: topicNodeId,
              target: labNodeId,
              kind: 'hierarchy',
            });

            topicCursorY += fp.totalH + TOPIC_GAP;
          });
        } else {
          edges.push({
            id: `e-u-${unit.unitNumber}-l-${group.lab.id}`,
            source: unitNodeId,
            target: labNodeId,
            kind: 'hierarchy',
          });
        }

        groupCursorY += group.groupH + groupGap;
      });

      cursorY += slotH + gapsAfter[uIdx];
    });
  };

  if (bilateral) {
    placeCourseTree('ap1', ap1Units, -1);
    placeCourseTree('ap2', ap2Units, 1);
  } else if (ap1Units.length > 0) {
    placeCourseTree('ap1', ap1Units, 1);
  } else if (ap2Units.length > 0) {
    placeCourseTree('ap2', ap2Units, 1);
  }

  const visibleUnitMap = new Map(visibleUnits.map((u) => [u.unitNumber, u]));
  for (const link of CONCEPT_LINKS) {
    const srcUnit = visibleUnitMap.get(link.sourceUnit);
    const tgtUnit = visibleUnitMap.get(link.targetUnit);
    if (srcUnit && tgtUnit) {
      edges.push({
        id: link.id,
        source: `unit-${link.sourceUnit}`,
        target: `unit-${link.targetUnit}`,
        kind: 'concept',
        label: link.label,
        description: link.description,
        sameSide: srcUnit.courseId === tgtUnit.courseId,
      });
    }
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const n of nodes) {
    minX = Math.min(minX, n.bbox.left);
    maxX = Math.max(maxX, n.bbox.right);
    minY = Math.min(minY, n.bbox.top);
    maxY = Math.max(maxY, n.bbox.bottom);
  }

  if (!Number.isFinite(minX)) {
    minX = -400;
    maxX = 400;
    minY = -250;
    maxY = 250;
  }

  return { nodes, edges, bounds: { minX, maxX, minY, maxY } };
}
