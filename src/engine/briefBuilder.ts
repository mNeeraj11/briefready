import type { BriefSection, ClientQuestion, Requirement, VagueTerm } from './types';
import { CATEGORY_LABELS } from './types';

function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function deriveTitle(request: string): string {
  const firstLine = request.split('\n').map((l) => l.trim()).find((l) => l.length > 0) ?? 'Untitled Project';
  const cleaned = firstLine.replace(/^(hi|hello|hey|dear)[^\n,]*[,!]?\s*/i, '');
  const subject = cleaned.match(/\b(?:website|web ?app|app|site|landing page|e-?commerce|online store|portfolio|blog|dashboard|platform)\b/i);
  // Quoted phrases like "To be confirmed" are status markers, not project names.
  const MARKER_PHRASES = /^(?:to be confirmed|tbd|to be decided|n\/?a|untitled(?: project)?)$/i;
  const namedQuote = [...request.matchAll(/"([^"]{3,60})"/g)]
    .map((m) => m[1])
    .find((q) => !MARKER_PHRASES.test(q.trim()));
  const namedByWord = request.match(/\b(?:called|named|titled)\s+([A-Z][\w-]+(?:\s+[A-Z][\w-]+)?)/);
  const projectNameMatch: string | null | undefined = namedQuote ?? namedByWord?.[1];

  if (projectNameMatch) return titleCase(projectNameMatch.trim());
  if (subject) return `${titleCase(subject[0])} Project`;
  const words = cleaned.split(/\s+/).slice(0, 6).join(' ').replace(/[,.;:!?]+$/, '');
  return words.length > 2 ? titleCase(words) : 'Untitled Project';
}

export function deriveOverview(request: string, requirements: Requirement[]): string {
  const objectives = requirements.filter((r) => r.category === 'objective' && r.status !== 'missing');
  const sentences: string[] = [];

  if (objectives.length > 0) {
    sentences.push(`The project's stated purpose: ${objectives[0].evidence ?? objectives[0].description}`);
  }

  const confirmed = requirements.filter((r) => r.status === 'confirmed').length;
  const unclear = requirements.filter((r) => r.status === 'unclear').length;
  const missing = requirements.filter((r) => r.status === 'missing').length;

  sentences.push(
    `This brief was generated from the client's original request. It contains ${confirmed} confirmed requirement${confirmed === 1 ? '' : 's'}, ` +
      `${unclear} unclear item${unclear === 1 ? '' : 's'}, and ${missing} missing information gap${missing === 1 ? '' : 's'} that must be resolved before development starts.`
  );

  if (unclear + missing > 0) {
    sentences.push('Items marked "To be confirmed" still need client input; they are NOT yet agreed facts.');
  }

  return sentences.join(' ');
}

const BRIEF_PLAN: Array<{ heading: string; category: Requirement['category'] }> = [
  { heading: 'Project Objectives', category: 'objective' },
  { heading: 'Confirmed Deliverables', category: 'deliverable' },
  { heading: 'Required Features', category: 'feature' },
  { heading: 'Pages', category: 'pages' },
  { heading: 'Design Requirements', category: 'design' },
  { heading: 'Technical Requirements', category: 'technical' },
  { heading: 'Timeline and Deadlines', category: 'deadline' },
  { heading: 'Content Responsibilities', category: 'content' },
  { heading: 'Client Responsibilities', category: 'client_responsibility' },
  { heading: 'Developer Responsibilities', category: 'developer_responsibility' },
  { heading: 'Acceptance Criteria', category: 'acceptance_criteria' },
  { heading: 'Other Requirements', category: 'other' },
];

export function buildBriefSections(requirements: Requirement[], vagueTerms: VagueTerm[]): BriefSection[] {
  const sections: BriefSection[] = [];

  for (const plan of BRIEF_PLAN) {
    const items: string[] = [];

    for (const req of requirements.filter((r) => r.category === plan.category)) {
      if (req.status === 'missing') {
        items.push(`To be confirmed: ${req.description}`);
      } else if (req.status === 'unclear') {
        items.push(`To be confirmed: ${req.description} (stated as "${req.evidence ?? req.description}")`);
      } else {
        items.push(req.description);
      }
    }

    if (plan.category === 'design' && vagueTerms.length > 0) {
      for (const vt of vagueTerms) {
        items.push(`To be confirmed: the request says "${vt.term}" — needs concrete definition before design work starts`);
      }
    }

    if (items.length > 0) sections.push({ heading: plan.heading, items });
  }

  // Always-present sections the generator owns even when nothing was extracted.
  ensureSection(sections, 'Unresolved Requirements', () => {
    const items: string[] = [];
    for (const req of requirements.filter((r) => r.status === 'missing')) {
      items.push(`To be confirmed: ${req.description}`);
    }
    for (const req of requirements.filter((r) => r.status === 'unclear')) {
      items.push(`To be confirmed: clarify "${req.evidence ?? req.description}"`);
    }
    for (const vt of vagueTerms) {
      items.push(`To be confirmed: define what "${vt.term}" means for this project`);
    }
    return items;
  });

  return sections;
}

function ensureSection(sections: BriefSection[], heading: string, buildItems: () => string[]): void {
  const existing = sections.find((s) => s.heading === heading);
  if (existing) return;
  const items = buildItems();
  if (items.length > 0) sections.push({ heading, items });
}

export function buildQuestions(requirements: Requirement[], vagueTerms: VagueTerm[]): ClientQuestion[] {
  const questions: ClientQuestion[] = [];
  let n = 0;
  const push = (text: string, priority: ClientQuestion['priority']) => {
    questions.push({ id: `q-${++n}`, text, priority });
  };

  for (const req of requirements.filter((r) => r.status === 'missing')) {
    if (req.category === 'deadline') {
      push('What is the firm deadline for launching this project, and are there intermediate milestones?', 'high');
    } else if (req.category === 'pages') {
      push('How many pages should the project include, and what should each page contain?', 'high');
    } else if (req.category === 'content') {
      push('Who will provide the content (text, images, videos) — you, or should we arrange it?', 'high');
    } else if (req.category === 'client_responsibility') {
      push('What exactly will you provide, and by when?', 'medium');
    } else if (req.category === 'developer_responsibility') {
      push('Which parts of the work do you expect us to handle end-to-end?', 'medium');
    } else if (req.category === 'acceptance_criteria') {
      push('How will we jointly decide that the project is complete and accepted?', 'high');
    } else if (req.category === 'deliverable') {
      push('What exact deliverables do you expect at handover?', 'high');
    } else if (req.category === 'objective') {
      push('What is the primary goal the project must achieve?', 'high');
    } else if (req.category === 'feature') {
      push(`Which features are must-have for launch? (mentioned: ${req.description})`, 'medium');
    } else {
      push(`Can you clarify this requirement: ${req.description}?`, 'medium');
    }
  }

  for (const req of requirements.filter((r) => r.status === 'unclear')) {
    const label = CATEGORY_LABELS[req.category];
    push(`You said: "${req.evidence ?? req.description}". What exactly does this mean for the ${label.toLowerCase()}?`, 'medium');
  }

  for (const vt of vagueTerms) {
    push(`You described the project as "${vt.term}". What does that mean to you concretely?`, vt.unresolved.length > 2 ? 'medium' : 'low');
  }

  // Deduplicate near-identical questions.
  const seen = new Set<string>();
  return questions.filter((q) => {
    const key = q.text.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
