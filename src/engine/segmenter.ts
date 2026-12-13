import type { ReqCategory, ReqStatus } from './types';

export interface Segment {
  text: string;
  category: ReqCategory;
  status: ReqStatus;
}

interface Rule {
  category: ReqCategory;
  /** Matches a clause/sentence containing a requirement of this category. */
  pattern: RegExp;
  /** Extra confidence: treat as unclear when these hedge words appear in the same clause. */
  hedges?: RegExp;
}

const HEDGE = /\b(maybe|perhaps|possibly|probably|not sure|unsure|tbd|to be decided|might|could (?:be|have|include)|something like|around \d|roughly|ideally|preferably|if possible|kind of|sort of|or so|some kind|later on|eventually|as needed|probably)\b/i;

const RULES: Rule[] = [
  // Objectives
  { category: 'objective', pattern: /\b(objective[s]?|goal[s]?|purpose|aim[s]?|we want to|we need to|the site should|the (?:app|website) (?:is )?(?:meant|supposed) to|i want (?:to|a)|looking for (?:a|someone to))\b/i },
  // Deadlines
  { category: 'deadline', pattern: /\b(deadline|due (?:by|date)|launch(?:ing)? (?:by|date)|go[- ]?live|ship (?:by|date)|deliver(?:y)? (?:by|date)|by (?:end of )?(?:january|february|march|april|may|june|july|august|september|october|november|december)\s?\d{0,2}|\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b|asap|as soon as possible|in \d+ (?:days|weeks|months)|next \d+ (?:days|weeks|months)|within \d+ (?:days|weeks|months))\b/i },
  // Pages
  { category: 'pages', pattern: /\b(\d+\s*(?:or|to|\+|plus)?\s*\d*\s*pages?|page count|number of pages|home page|homepage|landing page|about (?:us |)page|contact (?:us |)page|services page|pricing page|blog page|faq page|portfolio page|product page|checkout page|login page|dashboard page|menu page|gallery page|booking page)\b/i },
  // Features
  { category: 'feature', pattern: /\b(contact form|booking (?:system|form)|payment[s]?(?: gateway| integration)?|stripe|paypal|login|sign[- ]?up|registration|user account[s]?|newsletter|email subscription|search (?:bar|function|filter)|shopping cart|cart|chat(?:bot)?|notifications?|dark mode|multi[- ]?language|translations?|admin (?:panel|dashboard)|cms|map|calendar|gallery|video|testimonials|reviews|ratings?|downloads?|pdf|report(?:s|ing)?|analytics|seo|responsive|mobile[- ]friendly|social media (?:integration|links)|api integration)\b/i },
  // Design
  { category: 'design', pattern: /\b(design|redesign|brand(?:ing)?|logo|colou?rs?|palette|typography|fonts?|style|look (?:and|&) feel|aesthetic|layout|modern|minimal(?:ist)?|clean|professional|attractive|eye[- ]?catching|beautiful|sleek|premium|playful|bold|theme|mockups?|wireframes?)\b/i },
  // Technical constraints
  { category: 'technical', pattern: /\b(react|vue|angular|next\.?js|node(?:\.?js)?|express|wordpress|shopify|webflow|wix|squarespace|html|css|javascript|typescript|python|php|laravel|django|hosting|domain|server|database|api|ssl|https|browser support|internet explorer|accessibility|wcag|page ?speed|performance|load time|gdpr|privacy policy)\b/i },
  // Content responsibility
  { category: 'content', pattern: /\b(content|copy(?:writing)?|text|images?|photos?|videos?|logo files?|brand assets?|we (?:will|'ll|can) provide|you (?:will|'ll) provide|provided by (?:us|the client)|writing the copy|photography)\b/i },
  // Client responsibilities
  { category: 'client_responsibility', pattern: /\b(client will|we will provide|the client (?:will|is responsible|i will|i'm responsible|will be responsible for|provides)|feedback|approv(?:e|al)s?|sign[- ]?off)\b/i },
  // Developer responsibilities
  { category: 'developer_responsibility', pattern: /\b(developer will|you will (?:build|create|design|handle|provide)|freelancer will|we (?:will|handle|take care of) (?:the )?(?:build|development|design|coding|testing|deployment)|development of|building the|maintenance|hosting setup|ongoing support)\b/i },
  // Acceptance criteria
  { category: 'acceptance_criteria', pattern: /\b(acceptance criteri|done when|definition of done|complete when|finished when|sign[- ]?off when|ready (?:to )?launch when|until we(?:'re| are) happy|must pass|approved when|final approval)\b/i },
  // Deliverables
  { category: 'deliverable', pattern: /\b(deliverables?|we need|must (?:include|have)|should include|including|will need|package|scope of work|milestones?|phases?)\b/i },
];

/** Clauses that only mention the topic without committing to anything. */
const AMBIGUOUS_ONLY = /\b(maybe|not sure|tbd|to be decided|discuss|talk about|up to you|whatever you think|your choice|as you see fit|flexible|open to suggestions|probably|something like|some sort of)\b/i;

function cleanText(raw: string): string {
  return raw.replace(/\r\n/g, '\n').trim();
}

/** Split into sentences, keeping original characters so evidence matches the source. */
function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function normalize(sentence: string): string {
  return sentence.toLowerCase().replace(/[^a-z0-9\s'-]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Categories that are more specific than a generic "objective" statement. */
const SPECIFIC = new Set<ReqCategory>(['deadline', 'pages', 'acceptance_criteria', 'client_responsibility', 'developer_responsibility', 'content']);

function classifySentence(sentence: string): Segment[] {
  const norm = normalize(sentence);
  const segments: Segment[] = [];
  const matched = new Set<ReqCategory>();

  for (const rule of RULES) {
    if (!rule.pattern.test(norm) || matched.has(rule.category)) continue;
    matched.add(rule.category);
    const status: ReqStatus = HEDGE.test(norm) || AMBIGUOUS_ONLY.test(norm) ? 'unclear' : 'confirmed';
    segments.push({ text: sentence, category: rule.category, status });
  }

  // "We need to go live by March" is a deadline, not an objective: drop the
  // generic objective label when a specific category matched the same sentence.
  if (matched.has('objective') && [...matched].some((c) => SPECIFIC.has(c))) {
    const idx = segments.findIndex((s) => s.category === 'objective');
    if (idx !== -1) segments.splice(idx, 1);
  }

  // Likewise, "go live before X" states a deadline, not a deliverable.
  if (matched.has('deadline') && matched.has('deliverable') && /\b(go[- ]?live|launch(?:ing)?|ship(?:ping)?|deliver(?:y)?)\b/i.test(norm)) {
    const idx = segments.findIndex((s) => s.category === 'deliverable');
    if (idx !== -1) segments.splice(idx, 1);
  }

  return segments;
}

export function segmentRequest(rawRequest: string): Segment[] {
  const text = cleanText(rawRequest);
  const segments: Segment[] = [];

  for (const sentence of splitSentences(text)) {
    segments.push(...classifySentence(sentence));
  }

  return segments;
}
