# Exposure Review Desk

Which cloud assets expose payment data, and why should a reviewer investigate one first? This interactive work sample ranks 50,000 deterministic synthetic assets across Northstar Labs and Cobalt Systems. It performs no cloud discovery and contains no customer data. Scores are illustrative and independent of Sentra’s model.

[Live demo](https://exposure-review-desk-jgjm.onrender.com) · [Public payment investigation](https://exposure-review-desk-jgjm.onrender.com/?sensitivity=Payment&exposure=Public) · [GitHub repository](https://github.com/hahatula/sentra-exposure-review-desk)

The demo runs on two Render Free services. After 15 idle minutes, services sleep; the next visit can take around a minute to wake, and a scoring explanation may need a retry. `VITE_GITHUB_URL` can override the repository link when building a fork.

## Run locally

Use Node 24 and npm 11. A native toolchain (Python 3, make and C++ compiler) may be needed if better-sqlite3 has no prebuilt binary for your system.

```sh
npm ci
npm run dev
```

Development rebuilds the seed, starts Vite on [5180](http://127.0.0.1:5180/), proxies /api to Express on [8100](http://127.0.0.1:8100/health), and starts the [scorer on 8101](http://127.0.0.1:8101/health). Run from the repository root. Stop with Ctrl+C.

## Two-minute investigation

1. Start in Northstar Labs. Filter Sensitivity to Payment and Exposure to Public. The total should be 1,211.
2. Open the first asset. Balanced gives 95 from 50 for payment data, 35 for public access and 10 for unmanaged access.
3. Select Access first. The live score becomes 100. Close with Escape and use Next to browse. Change a filter to return to the first page.
4. Copy the URL and switch organizations. Filters persist, while the organization comes from the current session. A fresh browser starts with Northstar Labs.
5. Open Diagnostics to compare the query plans, check service health and inspect request timings.

## Verification and production

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run e2e
```

The browser suite starts development services when needed. It can reuse an existing local preview. CI also builds and smoke-tests both containers. For native production, stop development, run `npm run seed` and `npm run build`, then run `npm run scorer` and `npm start` in separate terminals. Browse [the production server](http://127.0.0.1:8100/). Each process honors PORT. SCORING_URL defaults to http://127.0.0.1:8101.

With Docker Compose, run `docker compose up --build` instead. The desk image includes the SQLite file and serves the UI on both 5180 and 8100. Stop with `docker compose down`. No persistent volume is required.

## Design and limits

React, TypeScript, Vite and TanStack Query keep filtered server data separate from local navigation. Express serves the compiled UI and reads SQLite. A second Express process scores individual assets over HTTP. The same library precomputes both rankings at build time. Anonymous sessions demonstrate tenant boundaries. Anyone can select either fictional organization. A restart clears sessions and measurements. The benchmark illustrates one bounded query on modest synthetic data.

[Architecture and formulas](docs/architecture.md) · [HTTP examples](docs/api.md) · [Render Free preparation](docs/deployment.md) · [Manual acceptance](docs/acceptance.md) · [Verification log](docs/progress.md)

AI assistance was used to implement the application, generate synthetic fixtures, write tests and prepare documentation. The candidate completed the requested manual workflow review before publication.
