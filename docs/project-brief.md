# Exposure Review Desk — Build Brief

Status: approved for local implementation and Render Free preparation. Manual workflow review is required before publication.

Target: Sentra, Senior Full Stack Engineer.
Selected proposal: Exposure Review Desk.
Proposed repository: `~/repos/showcases/sentra-exposure-review-desk`.
Coding agent: Codex CLI.

## Finished outcome

Build a publicly accessible security investigation workspace backed by exactly 50,000 deterministic synthetic cloud assets across two fictional organizations. A reviewer can identify exposed sensitive data, inspect why an asset ranks highly, compare scoring policies, and inspect real operational measurements. Deliver one finished work sample, a GitHub repository, and a live demo.

Aim for roughly an hour of agent implementation. Correctness, manual workflow approval, and a functioning deployment determine completion; time is not a hard stop.

## Primary user workflow

1. Open a populated dashboard with a persistent “Synthetic demo data” label.
2. Filter by sensitivity, cloud provider, exposure type, and owner. Reflect filters in the URL so a reviewer can share the same investigation.
3. Browse stable server-side pagination and open an asset detail drawer without losing filters or scroll position.
4. Inspect sensitivity, owner, access exposure, and the additive factors behind the asset’s risk score.
5. Switch between two documented scoring policies and inspect the changed score explanation.
6. View measured API latency, request/error counts, service health, and an indexed-versus-unindexed query comparison.

## Technology and architecture

- React, TypeScript, Vite, and TanStack Query for the interface and API state.
- Express and Node.js for REST endpoints.
- SQLite with better-sqlite3 for relational asset, owner, and exposure data.
- An independently runnable HTTP scoring service with a shared TypeScript contract.
- Vitest and Supertest for domain and API tests; Playwright for the main browser workflow.
- Dockerfiles and Compose configuration for reproducible local deployment; retain native npm commands because Docker is not currently installed on this computer.
- GitHub Actions for type checks, tests, and production builds.

Suggested layout: `apps/web`, `apps/api`, `apps/scoring`, `packages/contracts`, `scripts`, and `docs`.

The API serves the production frontend and owns database access. The scorer receives only synthetic scoring inputs, implements the two policies, and exposes a health endpoint. No service performs cloud discovery or reads real customer data.

Precompute scores for both policies during deterministic dataset generation using the same scoring library as the scoring service. Indexed list queries use those scores; detail and policy previews call the scoring service. Tests establish consistency. Do not make 50,000 network calls to populate one table.

## Data and API behavior

Use relational organizations, owners, assets, and exposure records. Seed 25,000 assets per organization, with deterministic identifiers and enough variety to exercise every filter. Synthetic names must not include real personal information.

Implement endpoints for asset listing, summary counts, asset details, score previews, session organization selection, health, and diagnostics. Document them with request and response examples.

Validate filters and policy identifiers; bound page size and sorting options. Use parameterized SQL. Cursor pagination includes a deterministic tie-breaker. Changing a filter or policy resets the cursor. Aggregate counts reflect the current filters.

Use an anonymous server-issued demo session. Organization switching is an explicit demo feature; every asset query must still enforce the session’s current organization. Reject direct access to another organization’s asset. Clearly distinguish this demonstration of tenant scoping from production authentication.

## Scoring and performance evidence

Define two simple additive formulas with factors such as sensitivity, public access, and external sharing. Make every factor visible and ensure their sum equals the displayed score. Identify the formulas as illustrative, not Sentra’s proprietary model.

Compare the same bounded query with and without the selected index, without changing the shared database schema for each visitor. Display measured durations, sample count, result counts, and SQLite query plans. Do not promise a speedup or fabricate benchmark numbers. Label the 50,000-row comparison as a query-design demonstration, not enterprise-scale performance evidence.

Track actual request counts, errors, and latency. Explain that in-memory counters reset on restart. If the scoring service is unavailable, show an explicit error and retry action; never label cached values as a successful live response.

## Interface direction

Use a clean, readable security dashboard: restrained colors, clear risk labels, a searchable/filterable inventory, and a focused detail drawer. Prioritize the investigation workflow over decorative charts. Include accessible labels, keyboard interaction, mobile layouts, and loading, empty, and error states.

Keep the landing screen focused on the problem. Put service diagnostics and engineering details in a secondary view. Include GitHub and demo-explanation links without requiring reviewer registration.

## Deployment

The selected proposal targets two Render Free web services: the API/frontend and scoring service. Build the immutable SQLite seed into the application artifact so instance restarts do not lose required demo data. Configure the scoring-service URL through environment variables. Protect or bound public diagnostics to prevent expensive repeated queries.

Render’s published free-service limits were checked on December 17, 2026: idle services spin down after 15 minutes, restarting can take about one minute, and the workspace shares 750 free instance-hours monthly. Two services can therefore add first-visit latency. This plan does not promise an instant cold start. No paid upgrades or usage charges are authorized.

Before publication, confirm the account can deploy within those free limits and test a cold visit. If the deployment cannot meet the free-hosting constraint, report the concrete blocker and propose an alternative before changing architecture or spending money.

Source: https://render.com/docs/free

## Verification and manual review

Automated checks must cover:

- Exactly 50,000 reproducible records and relational integrity.
- Combined filters, accurate totals, and stable pagination without duplicates.
- Score boundaries, both policies, and factor sums.
- API validation, tenant isolation, and scoring-service failure handling.
- A browser workflow covering filtering, asset inspection, and policy comparison.

Provide a local preview and ask the candidate to test:

1. Filter to public payment-related assets and inspect the highest-ranked result.
2. Change policies and confirm the explanation changes correctly.
3. Switch organizations; verify data changes and filters behave predictably.
4. Share/reopen a filtered URL and inspect diagnostics.
5. Try the main workflow at mobile width.

Resolve reported issues and obtain manual approval before publication. After deployment, verify the public URL, its cold-start behavior, and the primary workflow again.

## Repository and delivery requirements

Create the separate repository only after this brief is approved. Never overwrite an existing project directory. Place project-specific working rules in `AGENTS.md`, this brief in `docs/project-brief.md`, acceptance criteria in `docs/acceptance.md`, and resumable build state in `docs/progress.md`.

The public README explains the problem, technology decisions, setup, synthetic data, limitations, AI assistance, two-minute demo, and live/GitHub links. Include an architecture decision record covering service boundaries, tenant scoping, score precomputation, and indexing.

Keep the candidate’s private profile, original job-posting records, factory logs, credentials, and local agent traces outside the public repository. Use existing GitHub authentication; do not embed tokens in files or prompts.

Explicitly out of scope: real cloud integrations, production authentication, proprietary risk scoring, payments, a production security scanner, and a roadmap of future showcase versions.
