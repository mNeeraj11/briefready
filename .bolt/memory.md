# Project memory

## Product intent & audience

- BriefReady: full-stack web app (Vite + React) that turns vague/unclear project requests into structured outputs: project briefs, checklists, and clarifying client questions.
- Target audience: people receiving unclear project requests (freelancers, agencies, product folks) who need to quickly formalize them.
- Has an analysis engine that classifies requirements from sample requests; verified working as of this turn.

## Brand personality & voice

- Professional assistant feel: converting ambiguity into clarity; concise, structured, actionable tone for generated outputs.

## Visual design & UX direction

- Tailwind CSS, React hooks, lucide-react icons (tooling per `.bolt/prompt`); no extra UI/icon packages unless requested.
- Production-quality, non-cookie-cutter design expected (aesthetic per `.bolt/prompt`; specifics still to be shaped).

## Decisions, constraints & rationale

- Stack: vite-react template, JSX, Tailwind, lucide-react; `@/` path alias for imports.
- **White-labeling requirement (user request):** the published site must not display "Made in Bolt" or any other builder-detection traces. Done: removed two social-sharing metadata image links pointing at bolt.new; audited all app files and configs to confirm no other builder references remain. App presents purely as BriefReady.
- Note for future changes: any new metadata, OG tags, or page titles should avoid builder references.
- GitHub integration: user connects GitHub at account level in Bolt (assistant cannot); repo creation via Bolt's GitHub dialog (suggested name: `briefready`, private initially).
- Production build verified passing; analysis engine verified against sample requests.
- No actual credentials stored in memory; auth/secure-storage references stay high-level only.

## Open questions & assumptions

- End-to-end persistence test was pending at last turn — confirm completion and result.
- Persistence/storage mechanism for briefs not yet documented (backend/DB details unconfirmed).
- Whether user wants repo public or private long-term; deployment target not yet discussed.