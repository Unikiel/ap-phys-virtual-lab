import { describe, expect, it } from 'vitest';
import { CED_UNITS } from '../curriculum/cedData';
import {
  CIRCLE_METRICS,
  computeThoughtMapLayout,
  wrapLabelLines,
  type GraphNode,
} from './thoughtMapLayout';

function assertNoNodeOrLabelOverlaps(nodes: GraphNode[], minPadding = 6) {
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

  it('guarantees zero circle/label overlaps in clean initial overview (no units pre-expanded)', () => {
    const { nodes } = computeThoughtMapLayout({
      courseFilter: 'all',
      unitFilter: 'all',
      query: '',
      expandedUnits: new Set(),
      getLabStatus: notStarted,
    });
    expect(nodes).toHaveLength(17); // 2 course hubs + 15 units
    assertNoNodeOrLabelOverlaps(nodes, 6);
  });

  it('guarantees zero circle/label overlaps with Unit 3 expanded', () => {
    const { nodes } = computeThoughtMapLayout({
      courseFilter: 'all',
      unitFilter: 'all',
      query: '',
      expandedUnits: new Set([3]),
      getLabStatus: notStarted,
    });
    expect(nodes.length).toBeGreaterThan(20);
    assertNoNodeOrLabelOverlaps(nodes, 6);
  });

  it('guarantees zero circle/label overlaps with largest units (Unit 2 & Unit 14) expanded', () => {
    const { nodes } = computeThoughtMapLayout({
      courseFilter: 'all',
      unitFilter: 'all',
      query: '',
      expandedUnits: new Set([2, 14]),
      getLabStatus: notStarted,
    });
    assertNoNodeOrLabelOverlaps(nodes, 6);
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
    assertNoNodeOrLabelOverlaps(nodes, 6);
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
