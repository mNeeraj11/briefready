import { buildBriefSections, buildQuestions, deriveOverview, deriveTitle } from './briefBuilder';
import { segmentRequest } from './segmenter';
import type { AnalysisResult, ChecklistItem, Requirement, ReqCategory } from './types';
import { detectVagueTerms } from './vagueTerms';

let idCounter = 0;
function nextId(prefix: string): string {
  idCounter = (idCounter + 1) % 1_000_000;
  return `${prefix}-${Date.now()}-${idCounter}`;
}

/**
 * Missing-information probes: standard gaps every freelance project must close.
 * A probe is "missing" only when no confirmed/unclear requirement in the same
 * category exists — never when the request already covered that category.
 */
const GAPS: Array<{ category: ReqCategory; description: string }> = [
  { category: 'deadline', description: 'No project deadline or launch date was provided' },
  { category: 'pages', description: 'The number and list of pages were not specified' },
  { category: 'content', description: 'It is not stated who provides text, images and other content' },
  { category: 'client_responsibility', description: 'Client responsibilities (feedback, approvals, materials) are not defined' },
  { category: 'developer_responsibility', description: 'Developer responsibilities are not explicitly separated from client responsibilities' },
  { category: 'acceptance_criteria', description: 'No definition of project completion or acceptance criteria was given' },
  { category: 'technical', description: 'No technical constraints were stated (hosting, platform, browser support)' },
  { category: 'deliverable', description: 'A concrete deliverables list was not provided' },
];

function dedupeRequirements(requirements: Requirement[]): Requirement[] {
  const seen = new Set<string>();
  return requirements.filter((req) => {
    const key = `${req.category}:${req.description.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function analyzeRequest(rawRequest: string): AnalysisResult {
  const request = rawRequest.trim();
  const segments = segmentRequest(request);
  const vagueTerms = detectVagueTerms(request);

  const requirements: Requirement[] = segments.map((seg) => ({
    id: nextId('req'),
    description: summarize(seg.text),
    category: seg.category,
    status: seg.status,
    evidence: seg.text,
  }));

  for (const gap of GAPS) {
    const covered = requirements.some((r) => r.category === gap.category && r.status !== 'missing');
    if (!covered) {
      requirements.push({ id: nextId('req'), description: gap.description, category: gap.category, status: 'missing', evidence: null });
    }
  }

  const deduped = dedupeRequirements(requirements);
  const checklist = buildChecklist(deduped);
  const questions = buildQuestions(deduped, vagueTerms);
  const brief = buildBriefSections(deduped, vagueTerms);

  return {
    title: deriveTitle(request),
    overview: deriveOverview(request, deduped),
    requirements: deduped,
    vagueTerms,
    checklist,
    questions,
    brief,
  };
}

function summarize(sentence: string): string {
  let s = sentence.trim().replace(/\s+/g, ' ');
  s = s.replace(/^(hi|hello|hey|dear)[^,.;]*[,.;]\s*/i, '');
  s = s.replace(/^(thanks|thank you)[^,.;]*[,.;]\s*/i, '');
  s = s.replace(/\s+/g, ' ');
  if (s.length > 240) s = `${s.slice(0, 237).trim()}...`;
  return s;
}

function buildChecklist(requirements: Requirement[]): ChecklistItem[] {
  const items: ChecklistItem[] = requirements
    .filter((r) => r.status === 'confirmed' && r.category !== 'objective')
    .map((r) => ({
      id: nextId('chk'),
      description: r.description,
      completed: false,
      needsConfirmation: false,
    }));

  const unconfirmed = requirements.filter((r) => r.status !== 'confirmed');
  for (const r of unconfirmed) {
    items.push({
      id: nextId('chk'),
      description: r.status === 'unclear'
        ? `Clarify with client: ${r.description}`
        : `Obtain from client: ${r.description}`,
      completed: false,
      needsConfirmation: true,
    });
  }

  if (items.length === 0) {
    items.push({ id: nextId('chk'), description: 'No confirmed deliverables yet — resolve open questions with the client first', completed: false, needsConfirmation: true });
  }

  return items;
}
