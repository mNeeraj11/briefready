import type { VagueTerm } from './types';

interface VagueDef {
  term: string;
  pattern: RegExp;
  why: string;
  unresolved: string[];
}

const DEFINITIONS: VagueDef[] = [
  {
    term: 'modern',
    pattern: /\bmodern\b/i,
    why: '"Modern" means different things to different people — it could refer to a specific design trend, a technology choice, or a general aesthetic. Without examples, the designer must guess.',
    unresolved: ['Which visual style does the client consider modern?', 'Are there reference sites the client likes?', 'Which colours and typography fit the brand?'],
  },
  {
    term: 'simple',
    pattern: /\bsimple\b/i,
    why: '"Simple" can mean few pages, minimal design, easy navigation, or a short build. Each interpretation leads to a different scope and price.',
    unresolved: ['What does "simple" mean in terms of pages and features?', 'Which elements are essential vs. optional?'],
  },
  {
    term: 'user-friendly',
    pattern: /\buser[- ]?friendly\b/i,
    why: 'Everyone wants a user-friendly product, but it is not measurable on its own. It hides concrete decisions about navigation, accessibility and content structure.',
    unresolved: ['Who are the primary users and what tasks must be effortless?', 'Are there accessibility standards to meet?'],
  },
  {
    term: 'attractive',
    pattern: /\battractive\b/i,
    why: '"Attractive" is subjective. Without visual references the designer risks several rounds of rejected concepts.',
    unresolved: ['What existing designs does the client find attractive?', 'What must the design avoid?'],
  },
  {
    term: 'fast',
    pattern: /\bfast\b/i,
    why: '"Fast" needs a number. Performance work is scoped very differently for "loads in under 2 seconds" versus a vague speed request.',
    unresolved: ['What load time is acceptable, and on what connection?', 'Is there a performance budget or testing method?'],
  },
  {
    term: 'professional',
    pattern: /\bprofessional\b/i,
    why: '"Professional" is one of the most common but least specific design words. It does not define tone, colour, or layout.',
    unresolved: ['What industry standard or competitor sets the bar for "professional"?', 'Should the tone be formal or approachable?'],
  },
  {
    term: 'asap',
    pattern: /\b(?:asap|as soon as possible)\b/i,
    why: '"ASAP" is not a deadline. It does not say whether the project needs days or months, and it makes planning and pricing impossible.',
    unresolved: ['What is the real date the project must go live?', 'What happens if the date slips — is there a hard launch event?'],
  },
  {
    term: 'high quality',
    pattern: /\bhigh[- ]?quality\b/i,
    why: '"High quality" has no definition. It affects budget, timeline and acceptance, so it must be turned into measurable criteria.',
    unresolved: ['What measurable criteria define "high quality" for this project?', 'How will quality be reviewed and approved?'],
  },
  {
    term: 'clean design',
    pattern: /\bclean\b/i,
    why: '"Clean" could mean minimal, uncluttered, or technically tidy. These lead to different designs and different work.',
    unresolved: ['What should "clean" look like concretely?', 'Are there layouts the client already likes?'],
  },
  {
    term: 'responsive',
    pattern: /\bresponsive\b/i,
    why: 'Responsive is standard practice today, but the request does not say which devices matter most or how far back browser support must go.',
    unresolved: ['Which devices and browsers must be supported?', 'Are there specific mobile features or restrictions?'],
  },
  {
    term: 'eye-catching',
    pattern: /\beye[- ]?catching\b/i,
    why: '"Eye-catching" is a stylistic direction that can pull in many visual directions; without references it is a guess.',
    unresolved: ['What should draw the visitor\'s eye first?', 'Are there brand guidelines limiting the style?'],
  },
  {
    term: 'soon',
    pattern: /\bsoon\b/i,
    why: '"Soon" is not a date. Like "ASAP", it prevents realistic scheduling.',
    unresolved: ['What calendar date does "soon" mean?', 'Which milestones matter along the way?'],
  },
];

export function detectVagueTerms(text: string): VagueTerm[] {
  const found: VagueTerm[] = [];
  const seen = new Set<string>();

  for (const def of DEFINITIONS) {
    if (seen.has(def.term)) continue;
    const match = text.match(def.pattern);
    if (!match) continue;

    const sentence = findSentence(text, match.index ?? 0);
    seen.add(def.term);
    found.push({
      id: `vague-${def.term.replace(/\s+/g, '-')}`,
      term: match[0],
      evidence: sentence,
      why: def.why,
      unresolved: def.unresolved,
    });
  }

  return found;
}

function findSentence(text: string, matchIndex: number): string {
  const before = text.slice(0, matchIndex);
  const start = Math.max(before.lastIndexOf('.'), before.lastIndexOf('!'), before.lastIndexOf('?'), before.lastIndexOf('\n')) + 1;
  const after = text.slice(matchIndex);
  const endMatch = after.search(/[.!?]|\n/);
  const end = endMatch === -1 ? after.length : endMatch + 1;
  return text.slice(start, matchIndex + end).trim();
}
