export type ReqStatus = 'confirmed' | 'unclear' | 'missing';

export type ReqCategory =
  | 'objective'
  | 'deliverable'
  | 'feature'
  | 'pages'
  | 'design'
  | 'technical'
  | 'deadline'
  | 'content'
  | 'client_responsibility'
  | 'developer_responsibility'
  | 'acceptance_criteria'
  | 'other';

export interface Requirement {
  id: string;
  description: string;
  category: ReqCategory;
  status: ReqStatus;
  evidence: string | null;
}

export interface VagueTerm {
  id: string;
  term: string;
  evidence: string;
  why: string;
  unresolved: string[];
}

export interface ChecklistItem {
  id: string;
  description: string;
  completed: boolean;
  needsConfirmation: boolean;
}

export interface ClientQuestion {
  id: string;
  text: string;
  priority: 'high' | 'medium' | 'low';
}

export interface BriefSection {
  heading: string;
  /** Each paragraph is an item; "To be confirmed" items are prefixed with the marker. */
  items: string[];
}

export interface AnalysisResult {
  title: string;
  overview: string;
  requirements: Requirement[];
  vagueTerms: VagueTerm[];
  checklist: ChecklistItem[];
  questions: ClientQuestion[];
  brief: BriefSection[];
}

export interface StoredProject {
  id: string;
  original_request: string;
  project_title: string;
  created_at: string;
  updated_at: string;
}

export interface StoredChildRows {
  requirements: Array<{
    id: string;
    project_id: string;
    description: string;
    category: string;
    status: string;
    evidence: string | null;
    position: number;
  }>;
  deliverables: Array<{
    id: string;
    project_id: string;
    description: string;
    completed: boolean;
    needs_confirmation: boolean;
    position: number;
  }>;
  questions: Array<{
    id: string;
    project_id: string;
    text: string;
    priority: string;
    position: number;
  }>;
  project_briefs: Array<{ id: string; project_id: string; sections: BriefSection[] }>;
}

export const CATEGORY_LABELS: Record<ReqCategory, string> = {
  objective: 'Project Objective',
  deliverable: 'Deliverable',
  feature: 'Required Feature',
  pages: 'Pages',
  design: 'Design Requirement',
  technical: 'Technical Constraint',
  deadline: 'Deadline',
  content: 'Content Responsibility',
  client_responsibility: 'Client Responsibility',
  developer_responsibility: 'Developer Responsibility',
  acceptance_criteria: 'Acceptance Criteria',
  other: 'Other Requirement',
};

export const STATUS_LABELS: Record<ReqStatus, string> = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
  missing: 'Missing',
};
