export type CourseId = 'ap1' | 'ap2';

export type ProgressStatus = 'not_started' | 'in_progress' | 'completed';

export interface CedTopic {
  code: string; // e.g. "3.1"
  title: string;
  unitNumber: number;
  loCodes: string[]; // e.g. ["3.1.A"]
  ekCodes: string[]; // e.g. ["3.1.A.1", "3.1.A.2", "3.1.A.3"]
  governingLaw: string;
  equationLatex: string; // Strictly AP Physics 1/2 algebra-based equation sheet form
  labId: string;
}

export interface LabControlAlignment {
  id: string;
  label: string;
  unit: string;
  range: string;
  cedCodes: string[]; // LO/EK codes audited by this control
}

export interface LabPromptItem {
  id: string;
  sciencePractice: string; // e.g. "SP 3.B — Claim & Evidence"
  title: string;
  predictionQuestion: string;
  observationTask: string;
  rubricExplanation: string;
  cedCodes: string[];
}

export interface LabDefinition {
  id: string;
  unitNumber: number;
  courseId: CourseId;
  title: string;
  subtitle: string;
  implemented: boolean;
  topicCodes: string[];
  loCodes: string[];
  ekCodes: string[];
  governingLaw: string;
  equationLatex: string;
  modes: { id: string; label: string; description: string }[];
  idealizations: string[];
  realWorldToggles: string[];
  controls: LabControlAlignment[];
  prompts: LabPromptItem[];
}

export interface CedUnit {
  unitNumber: number;
  courseId: CourseId;
  title: string;
  examWeight: string;
  summary: string;
  governingLaw: string;
  equationLatex: string;
  previewType: string;
  topics: CedTopic[];
  labIds: string[];
}

export interface ConceptLink {
  id: string;
  sourceUnit: number;
  targetUnit: number;
  label: string;
  description: string;
}

export interface AlignmentRow {
  course: string;
  unitNumber: number;
  unitTitle: string;
  topicCode: string;
  topicTitle: string;
  loCodes: string;
  ekCodes: string;
  labId: string;
  labTitle: string;
  implemented: boolean;
  itemType: 'lab' | 'control' | 'prompt';
  itemName: string;
  equationSheetForm: string;
}
