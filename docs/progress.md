# Build status

Local implementation and the three requested candidate workflow checks are complete. The candidate authorized GitHub publication and Render Free deployment. The public GitHub repository is https://github.com/hahatula/sentra-exposure-review-desk. Render deployment is live at https://exposure-review-desk-jgjm.onrender.com.

## Implemented

- Four TypeScript workspaces: React interface, Express API, independent HTTP scorer and shared contracts.
- Reproducible 50,000-asset relational dataset, tenant-scoped queries, policy indexes and cursor pagination.
- Shareable filters, responsive inventory, accessible detail dialogs, live policy explanations and measured diagnostics.
- Dockerfiles, Compose, CI and a Blueprint specifying two public Render Free web services.

## Verified on December 17, 2026

- Clean install simulation: npm ci, deterministic seed byte comparison, production build, tests and production dependency pruning passed.
- Final npm test: 22 tests passed across two files.
- Final npm run e2e: all four checks passed, including desktop and mobile investigation, real service connectivity and scoring failure/retry.
- Type checking and production build passed. A separate production server served the filtered UI and live scores without browser errors.
- Desktop inventory and mobile detail panel visually inspected.
- npm audit reported zero vulnerabilities during implementation.
- Preview started in the main session at http://127.0.0.1:5180/ with API on 8100 and scoring on 8101.

Browser launch was blocked inside the coding sandbox; the main session completed the browser checks successfully. Docker is not installed locally. GitHub Actions successfully built both containers and verified their health and live scoring.

## Public deployment verification

Both services deployed commit `d09ae720466cd84d00a9965f921aaec8b8c771cf` successfully on December 17, 2026, in Frankfurt on the Free plan. Blueprint automatic syncing and service automatic deployments are off.

- App: https://exposure-review-desk-jgjm.onrender.com
- Scorer: https://exposure-review-scorer-jgjm.onrender.com
- Blueprint: `exs-dchqnggn74is73anqijg`
- App service/deploy: `srv-dchqpbhksfps73a6119g` / `dep-dchqpbpksfps73a61210`
- Scorer service/deploy: `srv-dchqok9ksfps73a5ujvg` / `dep-dchqokpksfps73a5unag`
- All four browser checks passed against the public URL, covering desktop/mobile investigation, policy switching, organization changes, pagination, URL reload, diagnostics and scoring failure/retry.
- Public health, live scorer connectivity and 1,211 Payment + Public assets verified.
- No paid compute, disks or databases were created. Workspace billing controls were not exposed by the connector; account-wide overage settings remain unverified.

## Remaining hosting check

Actual wake-up timing after 15 idle minutes has not been measured. Render documents around one minute; the demo exposes an explicit retry if the scorer is still waking. Manual checks and publication authorization are recorded in docs/acceptance.md.
