# HTTP reference

Use the same cookie jar for all calls to the desk. JSON bodies require Content-Type application/json. Examples start in organization 0. For example, run `curl -c .cache/cookies http://127.0.0.1:8100/api/session` then `curl -b .cache/cookies 'http://127.0.0.1:8100/api/summary?sensitivity=Payment&exposure=Public'`. The browser manages the cookie automatically.

- GET /health on either service returns `{"ok":true}` when healthy. The desk checks the local asset table independently of scorer availability.
- GET /api/session returns `{"org":0,"organizations":["Northstar Labs","Cobalt Systems"]}`.
- POST /api/session with `{"org":1}` returns `{"org":1,"organizations":["Northstar Labs","Cobalt Systems"]}`. Send 0 to switch back.

## Inventory

GET /api/assets?sensitivity=Payment&exposure=Public&limit=1

```json
{"items":[{"id":"0-24938","name":"invoices-backup-staging-24938","kind":"SQL database","provider":"Azure","sensitivity":"Payment","owner":"Data Platform","exposure":"Public","unmanaged":true,"risk":95}],"next":"c643e67deaf907d4.95.0-24938"}
```

Pass the returned next value as cursor with unchanged query parameters. Null ends the list. Default limit is 20, range 1–100. Sort accepts desc (default) or asc. The optional q is a literal name fragment up to 80 characters. Use URL encoding for spaces.

| Query | Choices |
| --- | --- |
| sensitivity | Payment, Credentials, Personal, Internal |
| exposure | Public, External, Internal |
| provider | AWS, Azure, GCP |
| owner | Data Platform, Finance, Infrastructure, Security, Product, Analytics |
| policy | Balanced (default), Access first |

GET /api/summary?sensitivity=Payment&exposure=Public returns `{"total":1211,"critical":1211,"publicCount":1211,"external":0}` across the entire filtered set.

## Live scoring

GET /api/assets/0-24938 returns an object with asset (the row above) and score (the live result below). GET /api/assets/0-24938/preview returns the score alone. Both accept ?policy=Access%20first for comparison.

POST /score on the scorer with `{"sensitivity":"Payment","exposure":"Public","unmanaged":true,"policy":"Balanced"}` returns

```json
{"policy":"Balanced","factors":[{"label":"Payment data","points":50},{"label":"Public access","points":35},{"label":"External sharing","points":0},{"label":"Unmanaged access","points":10}],"total":95}
```

## Operations

GET /api/diagnostics returns a snapshot. This local example shows one measurement, with durations rounded for readability. Actual values vary.

```json
{"requests":13,"errors":0,"averageMs":8.063,"scorer":true,"benchmark":{"samples":7,"indexed":{"plan":["SEARCH assets USING COVERING INDEX by_balanced (org=?)"],"count":50,"ms":0.027},"scan":{"plan":["SCAN assets","USE TEMP B-TREE FOR ORDER BY"],"count":50,"ms":2.040},"at":"2026-12-17T08:20:20.174Z"}}
```

Errors use a JSON error string, for example `{"error":"Asset not found"}`. Invalid inputs return 400, missing or out-of-scope assets 404, stale X-Organization assertions 409 and unavailable live scores 503.
