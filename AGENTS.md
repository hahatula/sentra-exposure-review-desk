# Repository Guidelines

## Project purpose
Build Exposure Review Desk, a synthetic cloud data exposure investigation demo. Follow `docs/project-brief.md` for scope and acceptance requirements. This repository is separate from the Showcase Factory application.

## Structure and development
Use TypeScript throughout: `apps/web` for React, `apps/api` for Express and SQLite, `apps/scoring` for the independent scoring service, and `packages/contracts` for shared schemas and scoring logic. Keep scripts in `scripts` and design and operation notes in `docs`.

Use npm workspaces and a committed lockfile. Provide root commands for development, type checking, testing, production builds, and browser testing. Document exact commands in README once implemented. Use two-space indentation and descriptive names. Validate all external input and parameterize SQL queries.

## Verification
Test deterministic seeding, all filters, stable pagination, scoring factors, tenant isolation, and service failures with Vitest and Supertest. Use Playwright for the main investigation workflow and mobile layout. Run checks before declaring readiness; record commands and results in `docs/progress.md`.

## Delivery
Deliver one complete work sample. Make synthetic data and illustrative scoring explicit. Never include credentials, personal candidate data, original job records, or agent logs in tracked files. Keep progress notes resumable and concise. Use clear imperative commit messages; no prior commit convention exists.

Prepare Docker and Render Free configuration without publishing, pushing, creating remote resources, or enabling paid services. The candidate must test the local main workflows before publication. Leave a working local preview and a short manual checklist in `docs/acceptance.md`. Do not modify sibling repositories or start additional coding agents.
