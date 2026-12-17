# ADR 001 — Read-only inventory and live scoring

**Decision** · Use two HTTP services and an immutable SQLite snapshot. The API owns session state, SQL, diagnostics and the production UI. The scorer receives only sensitivity, exposure, an unmanaged-access flag and policy. It does not receive asset or organization identifiers. Both services use the same strict Zod input schema and pure TypeScript formula.

## Scoring

Add one sensitivity weight, one access weight and the optional unmanaged increment. Public, External and Internal are mutually exclusive. A zero remains visible in the explanation for every inactive access factor. These are synthetic examples, independent of any proprietary model.

| Factor | Balanced | Access first |
| --- | ---: | ---: |
| Payment | 50 | 30 |
| Credentials | 45 | 28 |
| Personal | 35 | 20 |
| Internal data | 10 | 5 |
| Public access | 35 | 60 |
| External sharing | 20 | 35 |
| Internal access | 0 | 0 |
| Unmanaged access | 10 | 10 |

Critical starts at 85, High at 65, Medium at 40, and Low covers lower values. An asset can score at most 95 or 100 respectively. The seed computes both totals synchronously. Detail and preview calls require a live response matching every factor and the stored rank. A mismatch, timeout after six seconds or failed response returns 503. Lists remain available. Rebuild the database and both services together after formula changes.

## Scope and state

An opaque random HTTP-only SameSite=Lax cookie selects an in-memory session. HTTPS via the deployment proxy sets Secure. The API retains at most 10,000 sessions, evicting the oldest inserted session first. New sessions start in organization 0. A validated session POST changes the active organization. Every asset lookup includes the session organization. A composite foreign key prevents assigning an asset to another tenant's owner. The UI also sends X-Organization to detect stale tabs. Organization is part of every inventory query key. No personal identities or authorization claims are involved.

## Storage and performance

The generator uses a fixed 32-bit linear congruential sequence, deterministic IDs and a single transaction. Each of 50,000 assets has one exposure and one owner. Seed replacement is atomic. The runtime opens the database read-only.

Two indexes order assets by organization, policy score and unique ID. A tuple comparison resumes after the last score and ID, reversing both for ascending order. Cursors carry a hash of the query scope to detect accidental reuse. They confer no access rights. Search uses literal case-insensitive ASCII substring matching. Narrow filters and summary counts can still scan a tenant's data.

Diagnostics time seven executions after one warm-up per plan using the monotonic clock, including SQLite row materialization. Both queries select the same top 50 IDs and Balanced scores for the current organization. INDEXED BY and NOT INDEXED select plans without schema mutation. A per-organization 60-second cache bounds synchronous work. The results are sensitive to cache state, order and competing activity. Completed /api responses contribute to process-wide mean latency, request count and 4xx/5xx count. The current diagnostics request enters the next sample.
