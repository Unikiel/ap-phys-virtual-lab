import { describe, expect, it } from 'vitest';
import { CED_UNITS } from '../curriculum/cedData';
import {
  CIRCLE_METRICS,
  computeThoughtMapLayout,
  wrapLabelLines,
  type GraphNode,
} from './thoughtMapLayout';

function assertNoNodeOrLabelOverlaps(nodes: GraphNode[], minPadding = 4) {
  for (let i = 0; i < nodes.length; i += 1) {
    const a = nodes[i];
    for (let j = i + 1; j < nodes.length; j += 1) {
      const b = nodes[j];
      const overlapX = a.bbox.left - minPadding < b.bbox.right && a.bbox.right + minPadding > b.bbox.left;
      const overlapY = a.bbox.top - minPadding < b.bbox.bottom && a.bbox.bottom + minPadding > b.bbox.top;
      if (overlapX && overlapY) {
        throw new Error(
          `Nodes "${a.id}" (${JSON.stringify(a.bbox)}) and "${b.id}" (${JSON.stringify(b.bbox)}) overlap!`,
        );
      }
    }
  }
}

describe('Thought Map circular-node layout & non-clipping labels', () => {
  const notStarted = () => 'not_started' as const;

  it('shows all 40 green 3D lab circles along concentric outer arcs with zero overlaps', () => {
    const { nodes } = computeThoughtMapLayout({
      courseFilter: 'all',
      unitFilter: 'all',
      query: '',
      expandedUnits: new Set(),
      getLabStatus: notStarted,
    });
    const ap1Units = nodes.filter((n) => n.kind === 'unit' && n.courseId === 'ap1');
    const ap2Units = nodes.filter((n) => n.kind === 'unit' && n.courseId === 'ap2');
    const ap1Labs = nodes.filter((n) => n.kind === 'lab' && n.courseId === 'ap1');
    const ap2Labs = nodes.filter((n) => n.kind === 'lab' && n.courseId === 'ap2');

    expect(nodes.filter((n) => n.kind === 'course')).toHaveLength(2);
    expect(ap1Units).toHaveLength(8);
    expect(ap2Units).toHaveLength(7);
    expect(ap1Labs).toHaveLength(20);
    expect(ap2Labs).toHaveLength(20);
    expect(nodes.filter((n) => n.kind === 'topic')).toHaveLength(0);

    // Verify genuine pronounced arc curvature (>100px bow) on both Unit arcs and Lab arcs
    const ap1UnitSpread = Math.max(...ap1Units.map((n) => n.x)) - Math.min(...ap1Units.map((n) => n.x));
    const ap2UnitSpread = Math.max(...ap2Units.map((n) => n.x)) - Math.min(...ap2Units.map((n) => n.x));
    const ap1LabSpread = Math.max(...ap1Labs.map((n) => n.x)) - Math.min(...ap1Labs.map((n) => n.x));
    const ap2LabSpread = Math.max(...ap2Labs.map((n) => n.x)) - Math.min(...ap2Labs.map((n) => n.x));

    expect(ap1UnitSpread).toBeGreaterThan(100);
    expect(ap2UnitSpread).toBeGreaterThan(100);
    expect(ap1LabSpread).toBeGreaterThan(140);
    expect(ap2LabSpread).toBeGreaterThan(140);

    assertNoNodeOrLabelOverlaps(nodes, 4);
  });

  it('guarantees zero circle/label overlaps with Unit 3 expanded', () => {
    const { nodes } = computeThoughtMapLayout({
      courseFilter: 'all',
      unitFilter: 'all',
      query: '',
      expandedUnits: new Set([3]),
      getLabStatus: notStarted,
    });
    expect(nodes.filter((n) => n.kind === 'topic')).toHaveLength(5);
    assertNoNodeOrLabelOverlaps(nodes, 4);
  });

  it('guarantees zero circle/label overlaps with largest units (Unit 2 & Unit 14) expanded', () => {
    const { nodes } = computeThoughtMapLayout({
      courseFilter: 'all',
      unitFilter: 'all',
      query: '',
      expandedUnits: new Set([2, 14]),
      getLabStatus: notStarted,
    });
    assertNoNodeOrLabelOverlaps(nodes, 4);
  });

  it('guarantees zero circle/label overlaps when ALL 15 units, 89 topics, and 40 labs are expanded', () => {
    const allUnits = new Set(CED_UNITS.map((u) => u.unitNumber));
    const { nodes } = computeThoughtMapLayout({
      courseFilter: 'all',
      unitFilter: 'all',
      query: '',
      expandedUnits: allUnits,
      getLabStatus: notStarted,
    });
    expect(nodes.filter((n) => n.kind === 'unit')).toHaveLength(15);
    expect(nodes.filter((n) => n.kind === 'topic')).toHaveLength(89);
    expect(nodes.filter((n) => n.kind === 'lab')).toHaveLength(40);
    assertNoNodeOrLabelOverlaps(nodes, 4);
  });

  it('wraps every single label losslessly without ellipsis clipping', () => {
    const allUnits = new Set(CED_UNITS.map((u) => u.unitNumber));
    const { nodes } = computeThoughtMapLayout({
      courseFilter: 'all',
      unitFilter: 'all',
      query: '',
      expandedUnits: allUnits,
      getLabStatus: notStarted,
    });

    for (const node of nodes) {
      const joined = node.lines.join(' ');
      expect(joined).not.toContain('…');
      const maxChars = CIRCLE_METRICS[node.kind].maxChars;
      for (const line of node.lines) {
        expect(line.length).toBeLessThanOrEqual(maxChars);
      }
      if (node.kind === 'topic') {
        expect(`${node.badgeText} ${joined}`).toBe(node.label);
      } else if (node.kind === 'unit') {
        expect(`Unit ${node.unitNumber}: ${joined}`).toBe(node.label);
      } else {
        expect(joined).toBe(node.label);
      }
    }
  });

  it('preserves every word cleanly in wrapLabelLines', () => {
    const input = 'Rotational Equilibrium and Newton’s First Law in Rotational Form';
    const lines = wrapLabelLines(input, 34);
    expect(lines.join(' ')).toBe(input);
    expect(lines.every((l) => l.length <= 34)).toBe(true);
  });
});
