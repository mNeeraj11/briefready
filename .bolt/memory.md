# Project memory

## Product intent & audience

- BriefReady: full-stack web app (Vite + React) that turns vague/unclear project requests into structured outputs: project briefs, checklists, and clarifying client questions.
- Target audience: people receiving unclear project requests (freelancers, agencies, product folks) who need to quickly formalize them.
- Has an analysis engine that classifies requirements from sample requests; verified working as of this turn.

## Brand personality & voice

- Product feels like a professional assistant: converting ambiguity into clarity; concise, structured, actionable tone for generated outputs.

## Visual design & UX direction

- Built with Tailwind CSS, React hooks, lucide-react icons (per `.bolt/prompt` tooling constraints); no extra UI/icon packages unless requested.
- Production-quality, non-cookie-cutter design expected (per `.bolt/prompt` aesthetic instruction; specifics still to be shaped).

## Decisions, constraints & rationale

- Stack: vite-react template, JSX, Tailwind, lucide-react; `@/` path alias for imports.
- Production build verified passing; analysis engine verified against sample requests.
- GitHub integration: user must connect GitHub at account level in Bolt (assistant cannot do it); repo creation handled via Bolt's GitHub dialog (suggested repo name: `briefready`, private initially).
- No actual credentials may be stored in memory; any auth/secure-storage references stay high-level.

## Open questions & assumptions

- End-to-end persistence test was pending at last turn — confirm completion and result.
- Persistence/storage mechanism for briefs not yet documented here (backend/DB details unconfirmed).
- Whether user wants repo public or private long-term; deployment target not yet discussed.