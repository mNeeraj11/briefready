# Project memory

## Product intent & audience

- BriefReady: full-stack web app (Vite + React) that turns vague/unclear project requests into structured outputs: project briefs, checklists, and clarifying client questions.
- Target audience: people receiving unclear project requests (freelancers, agencies, product folks) who need to formalize them quickly.
- Feature-complete as of this turn; production build and type checks pass.

## Brand personality & voice

- Professional assistant feel: converting ambiguity into clarity; concise, structured, actionable tone for generated outputs.

## Visual design & UX direction

- Tailwind CSS, React hooks, lucide-react icons (per `.bolt/prompt`); no extra UI/icon packages unless requested.
- Home page: hero, features, how-it-works, trust sections.
- Workspace: request textarea with validation, four example requests, list of recent saved analyses with delete.
- Analysis results: five tabs — Overview (original request preserved verbatim, vague-term explanations), Requirements (color-coded Confirmed/Unclear/Missing with evidence quotes and filters), Project Brief (editable, copy, PDF export), Deliverables Checklist (checkboxes, progress bar, add/edit/delete), Client Questions (High/Medium/Low priority, editable, copyable).

## Decisions, constraints & rationale

- Stack: vite-react template, JSX, Tailwind, lucide-react; `@/` path alias.
- White-labeling: no "Made in Bolt" or builder-detection traces in the published site. Removed bolt.new social-sharing metadata links; audited files/configs. Any new metadata, OG tags, or page titles must avoid builder references.
- Floating "Made in Bolt" badge: confirmed it is injected by Bolt's hosting platform, not app code — not removable via the codebase. It disappears on any paid plan; user informed (support link: bolt.new plans/hosting docs). Codebase remains clean.
- Title generation bug fixed: engine previously used the first quoted phrase from a request as project title, so the marker phrase "To be confirmed" leaked into titles. Titles now skip status markers; the two affected saved projects were corrected; regression test covers both cases.
- Persistence: analyses auto-save to a database; save/load, editing checklist items/questions/brief, deletion, and cascade cleanup verified end to end against the live database.
- GitHub integration: user connects GitHub at account level in Bolt (assistant cannot); repo creation via Bolt's GitHub dialog (suggested name: `briefready`, private initially).
- No credentials stored in memory; auth/secure-storage references stay high-level only.

## Open questions & assumptions

- Repo connection details for GitHub still to be provided once user connects GitHub in Bolt.
- Whether repo stays private long-term; deployment target not yet discussed.
- Whether user will upgrade to a paid Bolt plan to remove the hosting badge.