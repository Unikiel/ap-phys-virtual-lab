import { CED_UNITS, CONCEPT_LINKS, LAB_DEFINITIONS } from '../curriculum/cedData';
import type { CedUnit, CourseId, ProgressStatus } from '../curriculum/types';

export type NodeKind = 'course' | 'unit' | 'topic' | 'lab';

export interface GraphNode {
  id: string;
  kind: NodeKind;
  side: -1 | 1;
  label: string;
  /** Wrapped display lines rendered cleanly under the circular node (never truncated) */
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
  /** Conservative rendered visual footprint including circle + wrapped label below */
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
  course: { r: 42, fontSize: 14.5, lineHeight: 17, charWidth: 8.2, maxChars: 18, labelGap: 16 },
  unit: { r: 26, fontSize: 12.5, lineHeight: 15.5, charWidth: 7.2, maxChars: 24, labelGap: 15 },
  topic: { r: 14, fontSize: 11.5, lineHeight: 14.5, charWidth: 6.6, maxChars: 34, labelGap: 14 },
  lab: { r: 19, fontSize: 12, lineHeight: 15, charWidth: 6.9, maxChars: 28, labelGap: 15 },
} as const;

const COL_COURSE_TO_UNIT = 285;
const UNIT_ARC_BOW = 42;
const COL_UNIT_TO_TOPIC = 305;
const COL_TOPIC_TO_LAB = 315;

const TOPIC_GAP = 18;
const LAB_GROUP_GAP = 28;
const UNIT_GAP_COLLAPSED = 22;
const UNIT_GAP_EXPANDED = 40;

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

function measureCircleFootprint(kind: NodeKind, lines: string[]) {
  const m = CIRCLE_METRICS[kind];
  const maxLineLen = Math.max(1, ...lines.map((l) => l.length));
  const halfW = Math.max(m.r + 4, (maxLineLen * m.charWidth) / 2 + 6);
  const topExtent = m.r + 4;
  const bottomExtent = m.r + m.labelGap + (lines.length - 1) * m.lineHeight + 6;
  return {
    r: m.r,
    halfW,
    topExtent,
    bottomExtent,
    totalH: topExtent + bottomExtent,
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

    const hubOffset = bilateral ? 210 : 0;
    const courseX = side * hubOffset;
    const unitBaseX = courseX + side * COL_COURSE_TO_UNIT;
    const topicX = unitBaseX + side * (UNIT_ARC_BOW + COL_UNIT_TO_TOPIC);
    const labX = topicX + side * COL_TOPIC_TO_LAB;

    interface MeasuredTopic {
      topic: CedUnit['topics'][number];
      lines: string[];
      fp: ReturnType<typeof measureCircleFootprint>;
    }
    interface MeasuredLabGroup {
      lab: (typeof LAB_DEFINITIONS)[number];
      labLines: string[];
      labFp: ReturnType<typeof measureCircleFootprint>;
      topics: MeasuredTopic[];
      topicsStackH: number;
      groupH: number;
    }
    interface MeasuredUnit {
      unit: CedUnit;
      isExpanded: boolean;
      unitLines: string[];
      unitFp: ReturnType<typeof measureCircleFootprint>;
      groups: MeasuredLabGroup[];
      slotH: number;
    }

    const measuredUnits: MeasuredUnit[] = units.map((unit) => {
      const unitLines = wrapLabelLines(unit.title, CIRCLE_METRICS.unit.maxChars);
      const unitFp = measureCircleFootprint('unit', unitLines);
      const isExpanded = expandedUnits.has(unit.unitNumber) || Boolean(query);

      if (!isExpanded) {
        return { unit, isExpanded, unitLines, unitFp, groups: [], slotH: unitFp.totalH };
      }

      const labs = unit.labIds
        .map((id) => LAB_DEFINITIONS.find((l) => l.id === id))
        .filter((l): l is NonNullable<typeof l> => Boolean(l));

      const groups: MeasuredLabGroup[] = labs.map((lab) => {
        const labLines = wrapLabelLines(lab.title, CIRCLE_METRICS.lab.maxChars);
        const labFp = measureCircleFootprint('lab', labLines);
        const labTopics = unit.topics.filter((t) => t.labId === lab.id);
        const measuredTopics: MeasuredTopic[] = labTopics.map((topic) => {
          const lines = wrapLabelLines(topic.title, CIRCLE_METRICS.topic.maxChars);
          return { topic, lines, fp: measureCircleFootprint('topic', lines) };
        });

        const topicsStackH =
          measuredTopics.reduce((sum, t) => sum + t.fp.totalH, 0) +
          Math.max(0, measuredTopics.length - 1) * TOPIC_GAP;

        const groupH = Math.max(topicsStackH, labFp.totalH);
        return { lab, labLines, labFp, topics: measuredTopics, topicsStackH, groupH };
      });

      const expandedH =
        groups.reduce((sum, g) => sum + g.groupH, 0) +
        Math.max(0, groups.length - 1) * LAB_GROUP_GAP;

      return {
        unit,
        isExpanded,
        unitLines,
        unitFp,
        groups,
        slotH: Math.max(unitFp.totalH, expandedH),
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

    const courseNodeId = `course-${courseId}`;
    const courseLines = [courseId === 'ap1' ? 'AP Physics 1' : 'AP Physics 2'];
    const courseFp = measureCircleFootprint('course', courseLines);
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
        left: courseX - courseFp.halfW,
        right: courseX + courseFp.halfW,
        top: -courseFp.topExtent,
        bottom: courseFp.bottomExtent,
      },
    });

    let cursorY = -totalHeight / 2;

    measuredUnits.forEach((m, uIdx) => {
      const { unit, isExpanded, unitLines, unitFp, groups, slotH } = m;
      // Place circle so its vertical visual footprint [y - topExtent, y + bottomExtent] is centered cleanly inside the band
      const unitBandMidY = cursorY + slotH / 2;
      const unitY = unitBandMidY - (unitFp.bottomExtent - unitFp.topExtent) / 2;

      // Gentle outward constellation curve along the unit column
      const norm = units.length === 1 ? 0 : (uIdx / (units.length - 1)) * 2 - 1; // -1..+1
      const arcDx = (1 - norm * norm) * UNIT_ARC_BOW;
      const unitX = unitBaseX + side * arcDx;

      const unitNodeId = `unit-${unit.unitNumber}`;
      const uStatus = getUnitStatus(unit, getLabStatus);

      nodes.push({
        id: unitNodeId,
        kind: 'unit',
        side,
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
          left: unitX - unitFp.halfW,
          right: unitX + unitFp.halfW,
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

      if (isExpanded && groups.length > 0) {
        const expandedH =
          groups.reduce((sum, g) => sum + g.groupH, 0) +
          Math.max(0, groups.length - 1) * LAB_GROUP_GAP;
        let groupCursorY = unitBandMidY - expandedH / 2;

        groups.forEach((group) => {
          const groupBandMidY = groupCursorY + group.groupH / 2;
          const labY = groupBandMidY - (group.labFp.bottomExtent - group.labFp.topExtent) / 2;
          const labNodeId = `lab-${group.lab.id}`;

          nodes.push({
            id: labNodeId,
            kind: 'lab',
            side,
            label: group.lab.title,
            lines: group.labLines,
            badgeText: group.lab.implemented ? '3D' : 'LAB',
            sublabel: group.lab.implemented ? 'Interactive 3D Lab Ready' : 'CED Spec & Preview',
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
              left: labX - group.labFp.halfW,
              right: labX + group.labFp.halfW,
              top: labY - group.labFp.topExtent,
              bottom: labY + group.labFp.bottomExtent,
            },
          });

          let topicCursorY = groupBandMidY - group.topicsStackH / 2;
          group.topics.forEach(({ topic, lines, fp }) => {
            const topicY = topicCursorY + fp.topExtent;
            const topicNodeId = `topic-${topic.code}`;

            nodes.push({
              id: topicNodeId,
              kind: 'topic',
              side,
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
                left: topicX - fp.halfW,
                right: topicX + fp.halfW,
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

          groupCursorY += group.groupH + LAB_GROUP_GAP;
        });
      }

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
