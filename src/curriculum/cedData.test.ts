import { describe, expect, it } from 'vitest';
import {
  buildAlignmentTable,
  CED_UNITS,
  getAllTopics,
  getLabById,
  LAB_DEFINITIONS,
} from './cedData';

describe('AP Physics 1 & 2 CED Curriculum Integrity', () => {
  it('contains all 15 official CED units (Units 1–8 AP1, Units 9–15 AP2)', () => {
    expect(CED_UNITS).toHaveLength(15);
    expect(CED_UNITS.map((u) => u.unitNumber)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
    ]);
    expect(CED_UNITS.filter((u) => u.courseId === 'ap1')).toHaveLength(8);
    expect(CED_UNITS.filter((u) => u.courseId === 'ap2')).toHaveLength(7);
  });

  it('maps every single CED topic (89 topics) to an existing lab with 3 AP prompts', () => {
    const topics = getAllTopics();
    expect(topics.length).toBe(89);

    const seenTopics = new Set<string>();
    for (const topic of topics) {
      expect(seenTopics.has(topic.code)).toBe(false);
      seenTopics.add(topic.code);
      const lab = getLabById(topic.labId);
      expect(lab).toBeDefined();
      expect(lab?.prompts).toHaveLength(3);
    }
  });

  it('builds a non-empty auditable alignment table covering labs, controls, and prompts', () => {
    const rows = buildAlignmentTable();
    expect(rows.length).toBeGreaterThan(200);
    expect(rows.some((r) => r.itemType === 'lab')).toBe(true);
    expect(rows.some((r) => r.itemType === 'control')).toBe(true);
    expect(rows.some((r) => r.itemType === 'prompt')).toBe(true);
    expect(LAB_DEFINITIONS.length).toBe(40);
    expect(LAB_DEFINITIONS.filter((l) => l.implemented)).toHaveLength(40);
    // Verify variable topic-driven lab counts (no artificial fixed-2 constraint)
    const counts = new Set(CED_UNITS.map((u) => u.labIds.length));
    expect(counts.has(2)).toBe(true);
    expect(counts.has(3)).toBe(true);
    expect(counts.has(4)).toBe(true);
  });
});
